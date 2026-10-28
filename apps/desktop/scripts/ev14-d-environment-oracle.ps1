param([Parameter(Mandatory=$true)][string]$Repo, [Parameter(Mandatory=$true)][string]$ExpectedBranch)
$ErrorActionPreference = 'Stop'
if (-not $env:PATH) { throw 'BLOCKED_BY_METHOD:PATH_ABSENT' }
if (-not $env:NODUS_EV14_ENV_IDENTITY) { throw 'BLOCKED_BY_METHOD:EXPECTED_IDENTITY_ABSENT' }
$expected = $env:NODUS_EV14_ENV_IDENTITY | ConvertFrom-Json
$requiredCmdlets = @('Get-FileHash','Get-CimInstance','Get-Counter','Get-Process','Get-Command','ConvertTo-Json','Add-Type')
foreach ($required in $requiredCmdlets) { Get-Command $required -ErrorAction Stop | Out-Null }
$actualRoot = (Resolve-Path -LiteralPath $Repo).Path
if ((Get-Location).Path -ne $actualRoot) { throw 'BLOCKED_BY_METHOD:CWD_MISMATCH' }
$executables = [ordered]@{}
foreach ($name in @('git','node','powershell','chrome','electron')) {
  $item = $expected.$name
  if ($name -in @('node','powershell')) {
    $command = Get-Command ($name + '.exe') -CommandType Application -ErrorAction Stop
    $path = $command.Source
    if ($path -ne $item.path) { throw ('TOOLING_MISMATCH:RESOLUTION_' + $name) }
  } else { $path = $item.path }
  $digest = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($digest -ne $item.sha256) { throw ('TOOLING_MISMATCH:IDENTITY_' + $name) }
  $version = (Get-Item -LiteralPath $path).VersionInfo.ProductVersion
  if ($name -eq 'git') { $version = (& $path --version); if ($LASTEXITCODE -ne 0) { throw 'GIT_VERSION_FAILED' }; if ($item.PSObject.Properties['version'] -and $version -ne $item.version) { throw 'TOOLING_OR_ENVIRONMENT_MISMATCH:GIT_VERSION' } }
  if ($name -eq 'node') { $version = (& $path --version); if ($LASTEXITCODE -ne 0) { throw 'NODE_VERSION_FAILED' } }
  if ($name -eq 'electron') { $version = (Get-Content -LiteralPath (Join-Path (Split-Path $path) 'version') -Raw).Trim() }
  $executables[$name] = @{path=$path; sha256=$digest; version=$version; available=$true}
}
$git = $expected.git.path
$gitRoot = (& $git -C $Repo rev-parse --show-toplevel); if ($LASTEXITCODE -ne 0) { throw 'GIT_ROOT_FAILED' }
$branch = (& $git -C $Repo branch --show-current); if ($LASTEXITCODE -ne 0 -or $branch -ne $ExpectedBranch) { throw 'GIT_BRANCH_FAILED' }
$head = (& $git -C $Repo rev-parse HEAD); if ($LASTEXITCODE -ne 0 -or $head -notmatch '^[a-f0-9]{40}$') { throw 'GIT_HEAD_FAILED' }
if ([IO.Path]::GetFullPath($gitRoot) -ne $actualRoot) { throw 'GIT_ROOT_MISMATCH' }
$powercfg = Get-Command powercfg.exe -CommandType Application -ErrorAction Stop
$executables['powercfg'] = @{path=$powercfg.Source; sha256=(Get-FileHash -LiteralPath $powercfg.Source -Algorithm SHA256).Hash.ToLowerInvariant(); version=(Get-Item -LiteralPath $powercfg.Source).VersionInfo.ProductVersion; available=$true}
$sha = [Security.Cryptography.SHA256]::Create()
try {
  $pathHash = -join ($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($env:PATH)) | ForEach-Object { $_.ToString('x2') })
  $modulePathHash = -join ($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($env:PSModulePath)) | ForEach-Object { $_.ToString('x2') })
} finally { $sha.Dispose() }
@{status='QUALIFIED'; cwd=$actualRoot; pathHash=$pathHash; modulePathHash=$modulePathHash; pathNonempty=$true; pathext=$env:PATHEXT; branch=$branch; head=$head; executables=$executables; requiredCmdlets=$requiredCmdlets; hostSampleStarted=$false} | ConvertTo-Json -Depth 8 -Compress
