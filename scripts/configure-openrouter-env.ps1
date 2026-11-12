# Run from the repository: .\scripts\configure-openrouter-env.ps1
# The key is read without echo and is never accepted as a plaintext argument.
[CmdletBinding()]
param(
    [System.Security.SecureString]$ApiKey,
    [switch]$Check
)

$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$envPath = Join-Path $projectRoot '.env.local'

if (-not (Test-Path -LiteralPath (Join-Path $projectRoot 'package.json') -PathType Leaf)) {
    throw 'Execute este script a partir da copia do projeto Nodus.'
}
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    throw 'Git nao encontrado. Instale o Git antes de salvar a credencial.'
}
& git -C $projectRoot check-ignore --quiet -- .env.local
if ($LASTEXITCODE -ne 0) {
    throw '.env.local precisa estar ignorado pelo Git e fora dos arquivos rastreados.'
}

if (Test-Path -LiteralPath $envPath) {
    $existing = Get-Item -LiteralPath $envPath -Force
    if ($existing.PSIsContainer -or ($existing.Attributes -band [System.IO.FileAttributes]::ReparsePoint)) {
        throw '.env.local deve ser um arquivo local comum, sem links.'
    }
    if ($existing.Length -gt 1MB) { throw '.env.local excede o tamanho esperado; revise o arquivo localmente.' }
}

if ($Check) {
    Write-Host ('Destino: ' + $envPath)
    Write-Host 'Protecao Git: ignorado e nao rastreado.'
    Write-Host ('Arquivo existente: ' + (Test-Path -LiteralPath $envPath -PathType Leaf))
    Write-Host 'Este arquivo prepara a env local; o Builder usa a credencial protegida salva no aplicativo.'
    return
}

if ($null -eq $ApiKey) {
    $ApiKey = Read-Host 'Cole a chave da OpenRouter (entrada oculta; Enter para salvar)' -AsSecureString
}
$secretPointer = [IntPtr]::Zero
$plainSecret = $null
$temporaryPath = $null
$lines = $null
try {
    $secretPointer = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($ApiKey)
    $plainSecret = [System.Runtime.InteropServices.Marshal]::PtrToStringBSTR($secretPointer).Trim()
    if ($plainSecret -notmatch '^sk-or-v1-[a-f0-9]{64}$') {
        throw 'Formato de chave incompativel com o validador OpenRouter atual do Nodus. Nenhum arquivo foi alterado.'
    }
    $lines = [System.Collections.Generic.List[string]]::new()
    if (Test-Path -LiteralPath $envPath -PathType Leaf) {
        foreach ($line in [System.IO.File]::ReadAllLines($envPath)) {
            if ($line -notmatch '^\s*(?:export\s+)?OPENROUTER_API_KEY\s*=') { $lines.Add($line) }
        }
    } else {
        $lines.Add('# Configuracao local privada. Nao adicionar ao Git nem copiar para o chat.')
    }
    $lines.Add('OPENROUTER_API_KEY=' + $plainSecret)
    $temporaryPath = Join-Path $projectRoot ('.env.local.' + [Guid]::NewGuid().ToString('N') + '.tmp')
    [System.IO.File]::WriteAllLines($temporaryPath, $lines, [System.Text.UTF8Encoding]::new($false))
    if (Test-Path -LiteralPath $envPath -PathType Leaf) {
        [System.IO.File]::Replace($temporaryPath, $envPath, [NullString]::Value)
    } else {
        [System.IO.File]::Move($temporaryPath, $envPath)
    }
    Write-Host ('Chave salva em ' + $envPath + ' (ignorado pelo Git).')
    Write-Host 'A chave nao foi enviada a nenhum provedor.'
    Write-Host 'Para conectar o Builder, use a configuracao OpenRouter do Nodus e seu armazenamento protegido.'
} finally {
    if ($secretPointer -ne [IntPtr]::Zero) { [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($secretPointer) }
    $plainSecret = $null
    if ($null -ne $lines) { $lines.Clear() }
    if ($temporaryPath -and (Test-Path -LiteralPath $temporaryPath -PathType Leaf)) {
        Remove-Item -LiteralPath $temporaryPath -Force
    }
}
