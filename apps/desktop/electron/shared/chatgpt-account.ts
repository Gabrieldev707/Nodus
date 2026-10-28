export interface ChatGPTAccountStatus {
  state: 'DISCONNECTED' | 'SIGNING_IN' | 'CONNECTED' | 'ERROR'
  error: 'BROWSER_OPEN_FAILED' | 'SIGN_IN_FAILED' | 'SIGN_IN_TIMEOUT' | 'SECURE_STORAGE_UNAVAILABLE' | 'ACCESS_DENIED' | 'IDENTITY_INVALID' | 'LOGIN_REQUIRED' | 'MODEL_UNAVAILABLE' | 'ACCOUNT_CHANGED' | 'PLAN_NOT_AUTHORIZED' | 'REQUEST_FAILED' | null
  secureStorageAvailable: boolean
  activeAccountId: string | null
  planUse: boolean
  accounts: { id: string; label: string; connected: boolean }[]
  models: { id: string; name: string }[]
  model: string | null
}
