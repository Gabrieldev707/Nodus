import { z } from 'zod'
import { entityIdSchema } from '@nodus/domain'

export const repositoryNameSchema = z.string().regex(/^[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+$/u).max(200).refine(value => !['.', '..'].includes(value.split('/')[1]!))
export const githubQuerySchema = z.object({ page: z.number().int().min(1).max(20).default(1) }).strict()
export const githubRepositoryQuerySchema = z.object({ repository: repositoryNameSchema, branch: z.string().min(1).max(255).optional() }).strict()
export const githubSourceSchema = z.object({ projectId: entityIdSchema, objectId: entityIdSchema }).strict()
export const githubProjectSchema = z.object({ projectId: entityIdSchema }).strict()
export const githubActivityQuerySchema = z.object({ year: z.number().int().min(2008).max(new Date().getUTCFullYear()), repository: repositoryNameSchema.nullable(), refresh: z.boolean().default(false) }).strict()
export interface GitHubYearlyActivity {
  account: string; repository: string | null; branch: string | null; year: number; semantics: 'CONTRIBUTIONS' | 'COMMITS'
  branches?: number; counts: Record<string, number>; total: number; complete: boolean; pages: number; checkedAt: string; cached: boolean; stale: boolean
  error: GitHubErrorCode | 'PAGE_LIMIT' | null; retryAt: string | null; years: number[]
}
export type GitHubState = 'NOT_CONNECTED' | 'AUTH_IN_PROGRESS' | 'CONNECTED' | 'REAUTH_REQUIRED' | 'ERROR' | 'UNAVAILABLE'
export type GitHubErrorCode = 'AUTH_FAILED' | 'SCOPE_DENIED' | 'NETWORK_ERROR' | 'RATE_LIMIT' | 'REPO_NOT_FOUND' | 'REPO_ACCESS_DENIED' | 'REMOTE_UNAVAILABLE' | 'CONFIG_ERROR'
export interface GitHubAccount { login: string; name: string | null; avatarUrl: string; url: string }
export interface GitHubStatus { state: GitHubState; account: GitHubAccount | null; checkedAt: string | null; stale: boolean; secureStorageAvailable: boolean; error: GitHubErrorCode | null; strategy: 'GITHUB_CLI_OAUTH'; }
export interface GitHubRepository { name: string; fullName: string; owner: string; visibility: string; defaultBranch: string; updatedAt: string; url: string }
export interface GitHubObject { id: string; kind: 'README' | 'COMMIT' | 'ISSUE' | 'PULL_REQUEST'; repository: string; objectId: string; title: string; content: string; url: string; retrievedAt: string; account: string }
export interface GitHubRepositoryContext { repository: GitHubRepository; branches: { name: string; sha: string }[]; branch: string; commits: GitHubObject[]; objects: GitHubObject[]; checkedAt: string; limited: boolean; readmeFound: boolean; notices: GitHubErrorCode[] }
export interface GitHubProjectContext { remotes: { name: string; repository: string | null }[]; repository: GitHubRepository | null; relation: 'UP_TO_DATE' | 'AHEAD' | 'BEHIND' | 'DIVERGED' | 'UNKNOWN'; ahead: number | null; behind: number | null; checkedAt: string; error: GitHubErrorCode | null }
export interface GitHubBridge {
  open(input: { repository?: string }): Promise<void>
  status(): Promise<GitHubStatus>; connect(): Promise<GitHubStatus>; cancel(): Promise<GitHubStatus>; disconnect(): Promise<GitHubStatus>; refresh(): Promise<GitHubStatus>
  repositories(input: { page: number }): Promise<{ repositories: GitHubRepository[]; nextPage: number | null; checkedAt: string }>
  repository(input: { repository: string; branch?: string }): Promise<GitHubRepositoryContext>
  project(input: { projectId: string }): Promise<GitHubProjectContext>
  source(input: { projectId: string; objectId: string }): Promise<{ id: string }>
  activity(input: { year: number; repository: string | null; refresh?: boolean }): Promise<GitHubYearlyActivity>
  cancelActivity(): Promise<void>
}

/** Only GitHub's exact public host; no credentials, folder-name inference, or enterprise guessing. */
export function parseGitHubRemote(value: string): string | null {
  const scp = /^git@github\.com:([^\s?#]+)$/u.exec(value)
  let path = scp?.[1]
  if (!path) {
    try { const url = new URL(value); if (url.hostname !== 'github.com' || !['https:', 'ssh:'].includes(url.protocol) || url.password || url.search || url.hash || (url.protocol === 'https:' && url.username) || url.port) return null; path = url.pathname.slice(1) } catch { return null }
  }
  const parsed = repositoryNameSchema.safeParse(path.replace(/\.git$/u, ''))
  return parsed.success ? parsed.data : null
}
