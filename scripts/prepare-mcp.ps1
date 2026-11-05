[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$scratch = Join-Path $projectRoot '.tmp'
New-Item -ItemType Directory -Path $scratch -Force | Out-Null
if ((Get-Item -LiteralPath $scratch -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'O cache local do MCP nao pode ser um link.' }
$dependencies = Join-Path $scratch 'mcp-build-deps'
$runtimeRoot = Join-Path $scratch 'mcp-node-runtime'
foreach ($directory in @($dependencies, $runtimeRoot)) {
    if (-not ([IO.Path]::GetFullPath($directory).StartsWith($projectRoot + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase))) { throw 'Destino fora do projeto.' }
    New-Item -ItemType Directory -Path $directory -Force | Out-Null
    if ((Get-Item -LiteralPath $directory -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'O destino do MCP nao pode ser um link.' }
}
Copy-Item -LiteralPath (Join-Path $projectRoot 'packages/mcp-server/build-dependencies/package.json') -Destination (Join-Path $dependencies 'package.json')
Copy-Item -LiteralPath (Join-Path $projectRoot 'packages/mcp-server/build-dependencies/pnpm-lock.yaml') -Destination (Join-Path $dependencies 'pnpm-lock.yaml')
& pnpm --dir $dependencies install --ignore-workspace --frozen-lockfile --ignore-scripts
if ($LASTEXITCODE -ne 0) { throw 'Nao foi possivel instalar as dependencias isoladas do MCP.' }
$version = 'v24.19.0'
$archiveName = 'node-v24.19.0-win-x64.zip'
$checksumResponse = Invoke-WebRequest -Uri ('https://nodejs.org/dist/' + $version + '/SHASUMS256.txt') -UseBasicParsing
$checksumText = if ($checksumResponse.Content -is [byte[]]) { [Text.Encoding]::UTF8.GetString($checksumResponse.Content) } else { [string]$checksumResponse.Content }
$checksumLine = @($checksumText -split "`n" | Where-Object { $_ -match ([regex]::Escape($archiveName) + '\s*$') })
if ($checksumLine.Count -ne 1) { throw 'Checksum oficial do runtime nao encontrado.' }
$expected = ($checksumLine[0] -split '\s+')[0]
$archive = Join-Path $runtimeRoot $archiveName
if (-not (Test-Path -LiteralPath $archive) -or (Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash.ToLowerInvariant() -ne $expected) {
    Invoke-WebRequest -Uri ('https://nodejs.org/dist/' + $version + '/' + $archiveName) -OutFile $archive -UseBasicParsing
}
if ((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash.ToLowerInvariant() -ne $expected) { throw 'Checksum do runtime divergente.' }
$runtime = Join-Path $runtimeRoot 'node-v24.19.0-win-x64'
if ((Test-Path -LiteralPath $runtime) -and ((Get-Item -LiteralPath $runtime -Force).Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'A pasta do runtime nao pode ser um link.' }
Expand-Archive -LiteralPath $archive -DestinationPath $runtimeRoot -Force
$output = Join-Path $projectRoot 'apps/desktop/mcp'
if ((Test-Path -LiteralPath $output) -and ((Get-Item -LiteralPath $output -Force).Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'A pasta de saida do MCP nao pode ser um link.' }
& node (Join-Path $projectRoot 'packages/mcp-server/build.mjs') $dependencies $output (Join-Path $runtime 'node.exe') (Join-Path $runtime 'LICENSE')
if ($LASTEXITCODE -ne 0) { throw 'Falha na compilacao do MCP.' }
Write-Host 'MCP e plugin Supervisor preparados. Reinicie o Nodus e ative MCP em Conexoes.'
