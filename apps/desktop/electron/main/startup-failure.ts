/** Classify only stable error codes. Never put exception text or local paths in the UI. */
export function startupFailureMessage(error: unknown, locale: string): string {
  const value = error && typeof error === 'object' ? error as { code?: unknown; errcode?: unknown } : {}
  const code = typeof value.code === 'string' ? value.code : ''
  const sqlite = typeof value.errcode === 'number' ? value.errcode & 255 : null
  const pt = locale.toLowerCase().startsWith('pt')
  let message: string
  if (['SQLITE_BUSY', 'SQLITE_LOCKED'].includes(code) || sqlite === 5 || sqlite === 6)
    message = pt ? 'Os dados do Nodus estão em uso. Feche outras instâncias do Nodus e tente novamente.' : 'Nodus data is in use. Close other Nodus instances and try again.'
  else if (code === 'ENOSPC' || code === 'SQLITE_FULL' || sqlite === 13)
    message = pt ? 'Não há espaço livre suficiente para abrir o Nodus. Libere espaço no disco e tente novamente.' : 'There is not enough free space to open Nodus. Free some disk space and try again.'
  else if (['EACCES', 'EPERM', 'SQLITE_READONLY', 'SQLITE_PERM'].includes(code) || sqlite === 3 || sqlite === 8)
    message = pt ? 'O Nodus não tem permissão para acessar seus dados locais. Verifique as permissões da pasta de dados.' : 'Nodus cannot access its local data. Check the data folder permissions.'
  else if (['SQLITE_CORRUPT', 'SQLITE_NOTADB'].includes(code) || sqlite === 11 || sqlite === 26)
    message = pt ? 'O armazenamento local não pôde ser validado. Preserve a pasta de dados e use um backup verificado para recuperar o perfil.' : 'Local storage could not be validated. Preserve the data folder and use a verified backup to recover the profile.'
  else if (code === 'SQLITE_CANTOPEN' || sqlite === 14)
    message = pt ? 'Não foi possível abrir o armazenamento local. Verifique a pasta de dados e tente novamente.' : 'Local storage could not be opened. Check the data folder and try again.'
  else message = pt ? 'Não foi possível iniciar o Nodus. Tente abrir o aplicativo novamente.' : 'Nodus could not start. Try opening the app again.'
  return `${message}\n\n${pt ? 'Seus dados não foram redefinidos.' : 'Your data has not been reset.'}`
}
