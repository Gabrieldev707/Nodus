/** Renderer-safe mirror of the Core profile backup records. */
export interface BackupPreview {
  readonly path: string
  readonly createdAt: string
  readonly appVersion: string
  readonly projects: number
  readonly files: number
  readonly bytes: number
  readonly excluded: readonly string[]
}

export interface BackupState {
  readonly lastBackup: { readonly at: string; readonly path: string } | null
  readonly lastRestore: { readonly at: string; readonly backupCreatedAt: string; readonly previousDataPath: string } | null
  readonly pendingRestore: { readonly backupCreatedAt: string } | null
  readonly failedRestore: { readonly at: string; readonly reason: string } | null
}

export interface BackupBridge {
  state(): Promise<BackupState>
  create(): Promise<BackupPreview | null>
  previewRestore(): Promise<BackupPreview | null>
  scheduleRestore(): Promise<BackupPreview>
  cancelRestore(): Promise<BackupState>
  restart(): Promise<void>
}
