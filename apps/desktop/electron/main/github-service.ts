import { randomUUID } from 'node:crypto'
import { GitHubActivityService } from './github-activity-service.js'
import { z } from 'zod'
import type { CreateSourceInput } from '@nodus/domain'
import { repositoryNameSchema, githubProjectSchema, githubQuerySchema, githubRepositoryQuerySchema, githubSourceSchema, parseGitHubRemote, type GitHubAccount, type GitHubErrorCode, type GitHubObject, type GitHubProjectContext, type GitHubRepository, type GitHubRepositoryContext, type GitHubStatus } from '../shared/github.js'

export interface GitHubCredentialStore { available(): boolean; configured(): boolean; read(): string | null; save(secret: string): void; remove(): void }
const text = z.string().max(100_000)
const sha = z.string().regex(/^[a-f0-9]{40}$/u)
const accountSchema = z.object({ login: z.string().regex(/^[A-Za-z0-9-]+$/u), name: text.nullable(), avatar_url: text, html_url: text })
const repositorySchema = z.object({ name: text, full_name: text, owner: z.object({ login: text }), private: z.boolean(), default_branch: text, updated_at: text, html_url: text })
const branchSchema = z.object({ name: text, commit: z.object({ sha }) })
const commitSchema = z.object({ sha, html_url: text, commit: z.object({ message: text, author: z.object({ name: text, date: text }).nullable() }) })
const issueSchema = z.object({ number: z.number().int().positive(), title: text, body: text.nullable(), html_url: text, state: text, pull_request: z.unknown().optional() })
const pullSchema = issueSchema.extend({ head: z.object({ ref: text }), base: z.object({ ref: text }) })
const codeSet = new Set<GitHubErrorCode>(['AUTH_FAILED', 'SCOPE_DENIED', 'NETWORK_ERROR', 'RATE_LIMIT', 'REPO_NOT_FOUND', 'REPO_ACCESS_DENIED', 'REMOTE_UNAVAILABLE', 'CONFIG_ERROR'])
const safeCode = (error: unknown): GitHubErrorCode => error instanceof Error && codeSet.has(error.message as GitHubErrorCode) ? error.message as GitHubErrorCode : 'REMOTE_UNAVAILABLE'
const safeUrl = (value: string, host: string) => { try { const url = new URL(value); return url.protocol === 'https:' && url.hostname === host && !url.username && !url.password && !url.port ? url.href : '' } catch { return '' } }
const repositoryValue = (input: unknown): GitHubRepository => { const value = repositorySchema.parse(input); return { name: value.name, fullName: value.full_name, owner: value.owner.login, visibility: value.private ? 'private' : 'public', defaultBranch: value.default_branch, updatedAt: value.updated_at, url: safeUrl(value.html_url, 'github.com') } }

export class GitHubService {
  private state: GitHubStatus['state'] = 'NOT_CONNECTED'
  private account: GitHubAccount | null = null
  private checkedAt: string | null = null
  private error: GitHubErrorCode | null = null
  private generation = 0
  private initialized = false
  private pending: Promise<GitHubStatus> | null = null
  private authPrior: GitHubStatus | null = null
  private readonly controllers = new Set<AbortController>()
  private readonly objects = new Map<string, GitHubObject>()
  private readonly yearlyActivity: GitHubActivityService
  constructor(private readonly dependencies: {
    openExternal?(url: string): Promise<void>; credentials: GitHubCredentialStore; cliCredential(signal: AbortSignal): Promise<string>; fetch: typeof fetch
    localProject(id: string): Promise<{ branch: string | null; revision: string | null; remotes: { name: string; url: string }[]; remotesAvailable?: boolean }>
    createSource(input: CreateSourceInput): Promise<{ id: string }>
  }) { this.yearlyActivity = new GitHubActivityService({ fetch: dependencies.fetch, authenticate: async () => { await this.status(); if (this.state !== 'CONNECTED' || !this.account) throw new Error(this.error ?? 'AUTH_FAILED'); return { login: this.account.login, token: this.token() } } }) }
  async activity(input: unknown) { try { return await this.yearlyActivity.activity(input) } catch (error) { if (error instanceof Error && error.message === 'AUTH_FAILED') this.fail(error); throw error } }
  cancelActivity(): void { this.yearlyActivity.cancel() }
  private snapshot(): GitHubStatus { return { state: this.state, account: this.account, checkedAt: this.checkedAt, stale: this.state !== 'CONNECTED', secureStorageAvailable: this.dependencies.credentials.available(), error: this.error, strategy: 'GITHUB_CLI_OAUTH' } }
  status(): Promise<GitHubStatus> {
    if (this.pending) return this.pending
    if (!this.initialized) { this.initialized = true; if (this.dependencies.credentials.configured()) return this.refresh() }
    return Promise.resolve(this.snapshot())
  }
  private fail(error: unknown): void {
    this.error = safeCode(error)
    this.state = this.error === 'AUTH_FAILED' ? 'REAUTH_REQUIRED' : ['NETWORK_ERROR', 'REMOTE_UNAVAILABLE'].includes(this.error) ? 'UNAVAILABLE' : 'ERROR'
    if (this.error === 'AUTH_FAILED') { this.account = null; this.objects.clear() }
  }
  private current(generation: number): void { if (generation !== this.generation) throw new Error('Cancelled GitHub operation') }
  private async request(path: string, token: string, generation: number): Promise<{ data: unknown; next: boolean }> {
    this.current(generation)
    const controller = new AbortController(); this.controllers.add(controller)
    const timeout = setTimeout(() => controller.abort(), 15_000)
    try {
      const response = await this.dependencies.fetch(`https://api.github.com${path}`, { method: 'GET', redirect: 'error', signal: controller.signal, headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'Nodus-Read-Connector' } })
      this.current(generation)
      if (!response.ok) {
        const code: GitHubErrorCode = response.status === 401 ? 'AUTH_FAILED' : response.status === 429 || (response.status === 403 && (response.headers.get('x-ratelimit-remaining') === '0' || response.headers.has('retry-after'))) ? 'RATE_LIMIT' : response.status === 403 ? path === '/user' ? 'SCOPE_DENIED' : 'REPO_ACCESS_DENIED' : response.status === 404 ? 'REPO_NOT_FOUND' : 'REMOTE_UNAVAILABLE'
        void response.body?.cancel(); throw new Error(code)
      }
      const reader = response.body?.getReader(); if (!reader) throw new Error('REMOTE_UNAVAILABLE')
      const chunks: Uint8Array[] = []; let size = 0
      for (;;) { const part = await reader.read(); if (part.done) break; size += part.value.byteLength; if (size > 2_000_000) { await reader.cancel(); throw new Error('REMOTE_UNAVAILABLE') } chunks.push(part.value) }
      this.current(generation)
      return { data: JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown, next: /rel="next"/u.test(response.headers.get('link') ?? '') }
    // eslint-disable-next-line preserve-caught-error -- Upstream causes may contain credentials; only safe taxonomy crosses IPC.
    } catch (error) { this.current(generation); if (error instanceof Error && codeSet.has(error.message as GitHubErrorCode)) throw error; throw new Error('NETWORK_ERROR') }
    finally { clearTimeout(timeout); this.controllers.delete(controller) }
  }
  private token(): string { const token = this.dependencies.credentials.read(); if (!token) throw new Error('AUTH_FAILED'); return token }
  private async avatar(url: string, generation: number): Promise<string> {
    const target = safeUrl(url, 'avatars.githubusercontent.com'); if (!target) return ''
    const controller = new AbortController(); this.controllers.add(controller); const timeout = setTimeout(() => controller.abort(), 8000)
    try {
      // No Authorization header on the separate image host. Renderer CSP stays unchanged.
      const response = await this.dependencies.fetch(target, { method: 'GET', redirect: 'error', signal: controller.signal })
      const type = response.headers.get('content-type')?.split(';')[0]
      if (!response.ok || !['image/png', 'image/jpeg', 'image/webp'].includes(type ?? '')) { void response.body?.cancel(); return '' }
      const reader = response.body?.getReader(); if (!reader) return ''
      const chunks: Uint8Array[] = []; let size = 0
      for (;;) { const part = await reader.read(); if (part.done) break; size += part.value.byteLength; if (size > 256_000) { await reader.cancel(); return '' } chunks.push(part.value) }
      this.current(generation); return `data:${type};base64,${Buffer.concat(chunks).toString('base64')}`
    } catch { return '' } finally { clearTimeout(timeout); this.controllers.delete(controller) }
  }
  private async identity(token: string, generation: number): Promise<void> {
    const value = accountSchema.parse((await this.request('/user', token, generation)).data)
    const avatarUrl = await this.avatar(value.avatar_url, generation)
    this.current(generation)
    this.account = { login: value.login, name: value.name, avatarUrl, url: safeUrl(value.html_url, 'github.com') }
    this.checkedAt = new Date().toISOString(); this.state = 'CONNECTED'; this.error = null
  }
  connect(): Promise<GitHubStatus> {
    if (this.pending) return this.pending
    this.authPrior = this.snapshot()
    this.initialized = true; this.state = 'AUTH_IN_PROGRESS'; this.error = null
    const generation = ++this.generation, controller = new AbortController(); this.controllers.add(controller)
    this.pending = (async () => {
      try {
        if (!this.dependencies.credentials.available()) throw new Error('CONFIG_ERROR')
        const token = await this.dependencies.cliCredential(controller.signal); this.current(generation)
        await this.identity(token, generation); this.dependencies.credentials.save(token); this.objects.clear(); this.yearlyActivity.clear()
      } catch (error) { if (generation === this.generation) { this.account = null; this.fail(error) } }
      finally { this.controllers.delete(controller); if (generation === this.generation) { this.pending = null; this.authPrior = null } }
      return this.snapshot()
    })()
    return this.pending
  }
  refresh(): Promise<GitHubStatus> {
    if (this.pending) return this.pending
    const generation = this.generation
    this.initialized = true
    this.pending = (async () => { try { await this.identity(this.token(), generation) } catch (error) { if (generation === this.generation) this.fail(error) } finally { if (generation === this.generation) this.pending = null } return this.snapshot() })()
    return this.pending
  }
  cancel(): GitHubStatus { const prior = this.authPrior; this.shutdown(); if (prior) { this.state = prior.state; this.account = prior.account; this.checkedAt = prior.checkedAt; this.error = prior.error } else { this.state = this.dependencies.credentials.configured() ? 'REAUTH_REQUIRED' : 'NOT_CONNECTED'; this.account = null; this.error = null } this.authPrior = null; return this.snapshot() }
  disconnect(): GitHubStatus { this.shutdown(); this.dependencies.credentials.remove(); this.initialized = true; this.authPrior = null; this.state = 'NOT_CONNECTED'; this.account = null; this.checkedAt = null; this.error = null; this.objects.clear(); return this.snapshot() }
  shutdown(): void { this.generation++; for (const controller of this.controllers) controller.abort(); this.controllers.clear(); this.pending = null; this.yearlyActivity.clear() }
  private async authenticated<T>(operation: (token: string, generation: number) => Promise<T>): Promise<T> {
    await this.status()
    if (this.state !== 'CONNECTED' || !this.account) throw new Error(this.error ?? 'AUTH_FAILED')
    const generation = this.generation
    // eslint-disable-next-line preserve-caught-error -- Do not attach secret-bearing network/parser causes to renderer errors.
    try { return await operation(this.token(), generation) } catch (error) { if (generation === this.generation && !['REPO_NOT_FOUND', 'REPO_ACCESS_DENIED'].includes(safeCode(error))) this.fail(error); throw new Error(safeCode(error)) }
  }
  async repositories(input: unknown): Promise<{ repositories: GitHubRepository[]; nextPage: number | null; checkedAt: string }> {
    const { page } = githubQuerySchema.parse(input)
    return this.authenticated(async (token, generation) => {
      const response = await this.request(`/user/repos?per_page=30&page=${page}&sort=updated&affiliation=owner,collaborator,organization_member`, token, generation)
      const values = z.array(z.unknown()).max(30).parse(response.data)
      return { repositories: values.map(repositoryValue), nextPage: response.next && page < 20 ? page + 1 : null, checkedAt: new Date().toISOString() }
    })
  }
  private remember(repository: string, kind: GitHubObject['kind'], objectId: string, title: string, content: string, url: string): GitHubObject {
    const object = { id: randomUUID(), repository, kind, objectId, title, content, url: safeUrl(url, 'github.com'), retrievedAt: new Date().toISOString(), account: this.account!.login }
    if (this.objects.size >= 200) this.objects.delete(this.objects.keys().next().value!)
    this.objects.set(object.id, object); return object
  }
  async repository(input: unknown): Promise<GitHubRepositoryContext> {
    const parsed = githubRepositoryQuerySchema.parse(input)
    return this.authenticated(async (token, generation) => {
      const path = `/repos/${parsed.repository}`
      const repository = repositoryValue((await this.request(path, token, generation)).data)
      const branch = parsed.branch ?? repository.defaultBranch
      const branchesResponse = await this.request(`${path}/branches?per_page=100`, token, generation)
      const branches = z.array(branchSchema).max(100).parse(branchesResponse.data).map(value => ({ name: value.name, sha: value.commit.sha }))
      const commitsResponse = await this.request(`${path}/commits?per_page=10&sha=${encodeURIComponent(branch)}`, token, generation)
      const commits = z.array(commitSchema).max(10).parse(commitsResponse.data).map(value => this.remember(parsed.repository, 'COMMIT', value.sha, value.commit.message.split('\n')[0]!, `${value.sha}\n${value.commit.message}\nAuthor: ${value.commit.author?.name ?? 'Unknown'}\nDate: ${value.commit.author?.date ?? 'Unknown'}`, value.html_url))
      const objects: GitHubObject[] = []
      const notices: GitHubErrorCode[] = []
      const optionalFailure = (error: unknown) => { this.current(generation); if (safeCode(error) === 'AUTH_FAILED') throw error; if (safeCode(error) !== 'REPO_NOT_FOUND') notices.push(safeCode(error)) }
      // Optional bounded read-only context. Missing README is normal, not connection failure.
      try { const readme = z.object({ content: z.string().max(1_000_000), encoding: z.literal('base64'), sha, html_url: text }).parse((await this.request(`${path}/readme?ref=${encodeURIComponent(branch)}`, token, generation)).data); objects.push(this.remember(parsed.repository, 'README', readme.sha, 'README', Buffer.from(readme.content, 'base64').toString('utf8'), readme.html_url)) } catch (error) { optionalFailure(error) }
      if (!notices.length) try { const issues = z.array(issueSchema).max(10).parse((await this.request(`${path}/issues?state=open&per_page=10`, token, generation)).data); for (const value of issues.filter(value => !value.pull_request)) objects.push(this.remember(parsed.repository, 'ISSUE', String(value.number), value.title, `${value.title}\nState: ${value.state}\n${value.body ?? ''}`, value.html_url)) } catch (error) { optionalFailure(error) }
      if (!notices.length) try { const pulls = z.array(pullSchema).max(10).parse((await this.request(`${path}/pulls?state=open&per_page=10`, token, generation)).data); for (const value of pulls) objects.push(this.remember(parsed.repository, 'PULL_REQUEST', String(value.number), value.title, `${value.title}\nState: ${value.state}\n${value.head.ref} → ${value.base.ref}\n${value.body ?? ''}`, value.html_url)) } catch (error) { optionalFailure(error) }
      return { repository, branches, branch, commits, objects, checkedAt: new Date().toISOString(), limited: branchesResponse.next, readmeFound: objects.some(object => object.kind === 'README'), notices }
    })
  }
  async project(input: unknown): Promise<GitHubProjectContext> {
    const { projectId } = githubProjectSchema.parse(input)
    const local = await this.dependencies.localProject(projectId)
    const remotes = local.remotes.map(remote => ({ name: remote.name, repository: parseGitHubRemote(remote.url) }))
    const result: GitHubProjectContext = { remotes, repository: null, relation: 'UNKNOWN', ahead: null, behind: null, checkedAt: new Date().toISOString(), error: local.remotesAvailable === false ? 'REMOTE_UNAVAILABLE' : null }
    const mapping = remotes.find(remote => remote.name === 'origin' && remote.repository) ?? remotes.find(remote => remote.repository)
    if (!mapping?.repository) return result
    try {
      return await this.authenticated(async (token, generation) => {
        const path = `/repos/${mapping.repository}`
        result.repository = repositoryValue((await this.request(path, token, generation)).data)
        if (local.branch && local.revision) {
          try {
            // Compare the current remote branch (base) against this exact local HEAD (head).
            const comparison = z.object({ ahead_by: z.number().int().nonnegative(), behind_by: z.number().int().nonnegative() }).parse((await this.request(`${path}/compare/${encodeURIComponent(local.branch)}...${encodeURIComponent(local.revision)}`, token, generation)).data)
            result.ahead = comparison.ahead_by; result.behind = comparison.behind_by
            result.relation = result.ahead && result.behind ? 'DIVERGED' : result.ahead ? 'AHEAD' : result.behind ? 'BEHIND' : 'UP_TO_DATE'
          } catch (error) { if (!(error instanceof Error && error.message === 'REPO_NOT_FOUND')) throw error }
        }
        return result
      })
    } catch (error) { result.error = safeCode(error); return result }
  }
  async open(input: unknown): Promise<void> {
    const value = z.object({ repository: repositoryNameSchema.optional() }).strict().parse(input)
    await this.status()
    if (!this.account || this.state !== 'CONNECTED' || !this.dependencies.openExternal) throw new Error('AUTH_FAILED')
    const path = value.repository ?? this.account.login
    await this.dependencies.openExternal('https://github.com/' + path.split('/').map(encodeURIComponent).join('/'))
  }
  async source(input: unknown): Promise<{ id: string }> {
    const { projectId, objectId } = githubSourceSchema.parse(input)
    const object = this.objects.get(objectId)
    if (!object || object.account !== this.account?.login || this.state !== 'CONNECTED') throw new Error('GitHub context expired; refresh before capturing')
    return this.dependencies.createSource({ projectId, type: 'WEB_SOURCE', origin: 'browser', locator: { url: object.url, reference: object.objectId }, metadata: { title: object.title, service: 'github', account: object.account, repository: object.repository, objectType: object.kind, objectId: object.objectId, retrievedAt: object.retrievedAt, captureMethod: 'EXPLICIT_GITHUB_SOURCE' }, content: object.content, selected: false })
  }
}
