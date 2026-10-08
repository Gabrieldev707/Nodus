import { z } from 'zod'
import { githubActivityQuerySchema, type GitHubErrorCode, type GitHubYearlyActivity } from '../shared/github.js'

const count = z.number().int().nonnegative()
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/u)
const identity = z.object({ login: z.string(), id: z.string() })
const calendarSchema = z.object({ contributionYears: z.array(z.number().int()), contributionCalendar: z.object({ totalContributions: count, weeks: z.array(z.object({ contributionDays: z.array(z.object({ date: day, contributionCount: count })).max(7) })).max(54) }) })
const historySchema = z.object({ nodes: z.array(z.object({ oid: z.string().regex(/^[a-f0-9]{40}$/u), committedDate: z.string().datetime({ offset: true }) })).max(100), pageInfo: z.object({ hasNextPage: z.boolean(), endCursor: z.string().max(1000).nullable() }) })
const rateSchema = z.object({ remaining: count, resetAt: z.string().datetime() })
const rateQuery = 'rateLimit { remaining resetAt }'
const accountQuery = `query AccountActivity($from: DateTime!, $to: DateTime!) { viewer { login id contributionsCollection(from: $from, to: $to) { contributionYears contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } } } } ${rateQuery} }`
const repositoryQuery = `query ActivityRepository($owner: String!, $name: String!, $cursor: String) { viewer { login id } repository(owner: $owner, name: $name) { refs(refPrefix: "refs/heads/", first: 100, after: $cursor) { nodes { target { oid } } pageInfo { hasNextPage endCursor } } } ${rateQuery} }`
const historyQuery = `query RepositoryActivity($owner: String!, $name: String!, $oid: GitObjectID!, $author: ID!, $from: GitTimestamp!, $to: GitTimestamp!, $cursor: String) { repository(owner: $owner, name: $name) { object(oid: $oid) { ... on Commit { history(first: 100, after: $cursor, author: {id: $author}, since: $from, until: $to) { nodes { oid committedDate } pageInfo { hasNextPage endCursor } } } } } ${rateQuery} }`
const safeCodes: GitHubErrorCode[] = ['AUTH_FAILED', 'SCOPE_DENIED', 'RATE_LIMIT', 'REPO_NOT_FOUND', 'REPO_ACCESS_DENIED', 'NETWORK_ERROR', 'REMOTE_UNAVAILABLE']

/** Only fixed read-only GraphQL queries. No raw query, credential or private repo detail crosses IPC. */
export class GitHubActivityService {
  private generation = 0
  private readonly controllers = new Set<AbortController>()
  private readonly cache = new Map<string, GitHubYearlyActivity>()
  private retryAt = 0
  constructor(private readonly dependencies: { authenticate(): Promise<{ login: string; token: string }>; fetch: typeof fetch; now?: () => number }) {}
  private now() { return this.dependencies.now?.() ?? Date.now() }
  cancel() { this.generation++; for (const c of this.controllers) c.abort(); this.controllers.clear() }
  clear() { this.cancel(); this.cache.clear(); this.retryAt = 0 }
  private current(generation: number) { if (generation !== this.generation) throw new Error('Cancelled activity request') }
  private async query(query: string, variables: Record<string, unknown>, token: string, generation: number): Promise<Record<string, unknown>> {
    this.current(generation)
    if (this.now() < this.retryAt) throw new Error('RATE_LIMIT')
    const controller = new AbortController(); this.controllers.add(controller); const timer = setTimeout(() => controller.abort(), 15_000)
    try {
      const response = await this.dependencies.fetch('https://api.github.com/graphql', { method: 'POST', redirect: 'error', signal: controller.signal, headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'Nodus-Read-Connector' }, body: JSON.stringify({ query, variables }) })
      this.current(generation)
      if (!response.ok) {
        const limited = response.status === 429 || response.status === 403 && (response.headers.get('x-ratelimit-remaining') === '0' || response.headers.has('retry-after'))
        if (limited) { const reset = Number(response.headers.get('x-ratelimit-reset')) * 1000, delay = Number(response.headers.get('retry-after')) * 1000; this.retryAt = Math.max(this.now() + 60_000, Number.isFinite(reset) ? reset : 0, this.now() + (Number.isFinite(delay) ? delay : 0)) }
        void response.body?.cancel(); throw new Error(limited ? 'RATE_LIMIT' : response.status === 401 ? 'AUTH_FAILED' : response.status === 403 ? 'SCOPE_DENIED' : 'REMOTE_UNAVAILABLE')
      }
      const reader = response.body?.getReader(); if (!reader) throw new Error('REMOTE_UNAVAILABLE')
      const chunks: Uint8Array[] = []; let size = 0
      for (;;) { const part = await reader.read(); if (part.done) break; size += part.value.byteLength; if (size > 2_000_000) { await reader.cancel(); throw new Error('REMOTE_UNAVAILABLE') } chunks.push(part.value) }
      this.current(generation)
      const result = z.object({ data: z.record(z.string(), z.unknown()).nullable().optional(), errors: z.array(z.object({ type: z.string().optional() })).optional() }).parse(JSON.parse(Buffer.concat(chunks).toString('utf8')))
      if (result.errors?.length) { const types = result.errors.map(e => e.type); if (types.includes('RATE_LIMITED')) { this.retryAt = this.now() + 60_000; throw new Error('RATE_LIMIT') } throw new Error(types.includes('FORBIDDEN') ? 'SCOPE_DENIED' : types.includes('NOT_FOUND') ? 'REPO_NOT_FOUND' : 'REMOTE_UNAVAILABLE') }
      if (!result.data) throw new Error('REMOTE_UNAVAILABLE')
      const rate = rateSchema.parse(result.data.rateLimit); if (rate.remaining <= 10) this.retryAt = Date.parse(rate.resetAt)
      return result.data
    // eslint-disable-next-line preserve-caught-error -- Never forward secret-bearing fetch/parser errors.
    } catch (error) { this.current(generation); throw new Error(error instanceof Error && safeCodes.includes(error.message as GitHubErrorCode) ? error.message : 'NETWORK_ERROR') }
    finally { clearTimeout(timer); this.controllers.delete(controller) }
  }
  async activity(input: unknown): Promise<GitHubYearlyActivity> {
    const parsed = githubActivityQuerySchema.parse(input); this.cancel(); const generation = this.generation
    let account: { login: string; token: string }
    try { account = await this.dependencies.authenticate() } catch (error) { this.current(generation); throw error }
    this.current(generation)
    const key = JSON.stringify([account.login, parsed.repository, parsed.year]), prior = this.cache.get(key)
    if (!parsed.refresh && prior && this.now() - Date.parse(prior.checkedAt) < 300_000 && prior.complete) return { ...prior, counts: { ...prior.counts }, cached: true }
    const from = `${parsed.year}-01-01T00:00:00Z`, to = `${parsed.year}-12-31T23:59:59Z`
    const value: GitHubYearlyActivity = { account: account.login, repository: parsed.repository, branch: null, year: parsed.year, semantics: parsed.repository ? 'COMMITS' : 'CONTRIBUTIONS', counts: {}, total: 0, complete: false, pages: 0, checkedAt: new Date(this.now()).toISOString(), cached: false, stale: false, error: null, retryAt: null, years: [new Date(this.now()).getUTCFullYear(), new Date(this.now()).getUTCFullYear() - 1, new Date(this.now()).getUTCFullYear() - 2] }
    try {
      if (!parsed.repository) {
        const data = await this.query(accountQuery, { from, to }, account.token, generation)
        const viewer = identity.extend({ contributionsCollection: calendarSchema }).parse(data.viewer)
        if (viewer.login !== account.login) throw new Error('AUTH_FAILED')
        const collection = viewer.contributionsCollection, days = collection.contributionCalendar.weeks.flatMap(w => w.contributionDays).filter(d => d.date.startsWith(`${parsed.year}-`))
        for (const d of days) { if (!Number.isFinite(Date.parse(d.date)) || new Date(d.date).toISOString().slice(0, 10) !== d.date || d.date in value.counts) throw new Error('REMOTE_UNAVAILABLE'); value.counts[d.date] = d.contributionCount }
        value.total = collection.contributionCalendar.totalContributions; value.pages = 1
        value.complete = days.length === (Date.UTC(parsed.year + 1, 0, 1) - Date.UTC(parsed.year, 0, 1)) / 86400000 && days.reduce((n, d) => n + d.contributionCount, 0) === value.total
        value.years = [...new Set([new Date(this.now()).getUTCFullYear(), ...collection.contributionYears])].filter(y => y >= 2008 && y <= new Date(this.now()).getUTCFullYear()).sort((a,b) => b-a)
        if (!value.complete) value.error = 'REMOTE_UNAVAILABLE'
      } else {
        const [owner, name] = parsed.repository.split('/'), roots = new Set<string>(), refCursors = new Set<string>()
        let author = '', refsComplete = false, refCursor: string | null = null, requests = 0, branches = 0
        const refsSchema = z.object({ nodes: z.array(z.object({ target: z.object({ oid: z.string().regex(/^[a-f0-9]{40}$/u) }) })).max(100), pageInfo: z.object({ hasNextPage:z.boolean(), endCursor:z.string().max(1000).nullable() }) })
        for (let page=0;page<20;page++) {
          const meta = await this.query(repositoryQuery,{owner,name,cursor:refCursor},account.token,generation); requests++
          const viewer=identity.parse(meta.viewer); if(viewer.login !== account.login) throw new Error('AUTH_FAILED'); author=viewer.id
          if(!meta.repository) throw new Error('REPO_NOT_FOUND')
          const refs=refsSchema.parse(z.object({refs:z.unknown()}).parse(meta.repository).refs)
          for(const ref of refs.nodes) { roots.add(ref.target.oid); branches++ }
          if(!refs.pageInfo.hasNextPage) { refsComplete=true; break }
          refCursor=refs.pageInfo.endCursor
          if(!refCursor || refCursors.has(refCursor) || !refs.nodes.length) throw new Error('REMOTE_UNAVAILABLE')
          refCursors.add(refCursor)
        }
        value.branches=branches
        const seen=new Set<string>(); let historiesComplete=true
        roots: for(const oid of roots) {
          let cursor:string|null=null; const cursors=new Set<string>()
          for(;;) {
            if(requests>=100) { historiesComplete=false; value.error='PAGE_LIMIT'; break roots }
            const data=await this.query(historyQuery,{owner,name,oid,author,from,to,cursor},account.token,generation); requests++
            const history=historySchema.parse(z.object({object:z.object({history:z.unknown()})}).parse(data.repository).object.history)
            for(const commit of history.nodes) { if(seen.has(commit.oid))continue;seen.add(commit.oid);const date=new Date(commit.committedDate).toISOString().slice(0,10);if(!date.startsWith(parsed.year+'-'))throw new Error('REMOTE_UNAVAILABLE');value.counts[date]=(value.counts[date]??0)+1;value.total++ }
            value.pages++
            if(!history.pageInfo.hasNextPage)break
            cursor=history.pageInfo.endCursor
            if(!cursor || cursors.has(cursor) || !history.nodes.length)throw new Error('REMOTE_UNAVAILABLE')
            cursors.add(cursor)
          }
        }
        value.complete=refsComplete && historiesComplete
        if(!value.complete)value.error='PAGE_LIMIT'
      }
    } catch (error) {
      this.current(generation); const code = error instanceof Error && safeCodes.includes(error.message as GitHubErrorCode) ? error.message as GitHubErrorCode : 'REMOTE_UNAVAILABLE'
      // eslint-disable-next-line preserve-caught-error -- Raw upstream errors may carry credentials; forward only this safe code.
      if (code === 'AUTH_FAILED') { this.cache.clear(); throw new Error(code) }
      value.error = code
      if (!value.pages && prior) return { ...prior, counts: { ...prior.counts }, cached: true, stale: true, error: code, retryAt: this.retryAt > this.now() ? new Date(this.retryAt).toISOString() : null }
    }
    this.current(generation); value.checkedAt = new Date(this.now()).toISOString(); value.retryAt = this.retryAt > this.now() ? new Date(this.retryAt).toISOString() : null
    if (value.complete) { if (this.cache.size >= 12) this.cache.delete(this.cache.keys().next().value!); this.cache.set(key, { ...value, counts: { ...value.counts } }) }
    return value
  }
}
