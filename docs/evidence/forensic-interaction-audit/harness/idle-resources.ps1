# AUDIT ONLY. Launch an existing package with a new local profile. No personal DB or command payload capture.
param([Parameter(Mandatory=$true)][string]$PackageRoot,[Parameter(Mandatory=$true)][string]$AuditRoot)
$ErrorActionPreference = 'Stop'
$auditAbsolute = [IO.Path]::GetFullPath($AuditRoot)
New-Item -ItemType Directory -Path $auditAbsolute -Force | Out-Null
$env:NODUS_DATA_PATH = Join-Path $auditAbsolute 'nodus.sqlite'
$env:VITE_DEV_SERVER_URL = ''
$env:NODUS_SMOKE_TEST = ''
$env:NODUS_CANVAS_FIXTURE = ''
$env:NODUS_EV12_FIXTURE = ''
$auditExe = Join-Path $PackageRoot 'Nodus.exe'
# Visible because the user explicitly requested visible packaged Electron.
$auditApp = Start-Process -FilePath $auditExe -ArgumentList @('--user-data-dir="' + (Join-Path $auditAbsolute 'profile') + '"') -WorkingDirectory $auditAbsolute -PassThru
$auditStarted = Get-Date
$auditSamples = @()
$auditSamplesPath = Join-Path $auditAbsolute 'IDLE.local.json'
for ($auditSampleIndex = 0; $auditSampleIndex -le 30; $auditSampleIndex++) {
  $auditAll = @(Get-CimInstance Win32_Process)
  $auditOwned = [Collections.Generic.HashSet[int]]::new()
  [void]$auditOwned.Add($auditApp.Id)
  do {
    $auditAdded = $false
    foreach ($auditProcess in $auditAll) {
      if ($auditOwned.Contains([int]$auditProcess.ParentProcessId) -and -not $auditOwned.Contains([int]$auditProcess.ProcessId)) { [void]$auditOwned.Add([int]$auditProcess.ProcessId); $auditAdded = $true }
    }
  } while ($auditAdded)
  $auditRows = @($auditAll | Where-Object { $auditOwned.Contains([int]$_.ProcessId) } | ForEach-Object {
    $auditHostProcess = Get-Process -Id $_.ProcessId -ErrorAction SilentlyContinue
    if ($null -ne $auditHostProcess) {
      $auditRole = if ($_.ProcessId -eq $auditApp.Id) {'MAIN'} elseif ($_.CommandLine -match '--type=renderer') {'RENDERER'} elseif ($_.CommandLine -match '--type=gpu-process') {'GPU'} elseif ($_.CommandLine -match '--type=utility') {'UTILITY'} else {'CHILD'}
      [pscustomobject]@{ pid=[int]$_.ProcessId; parent=[int]$_.ParentProcessId; name=$_.Name; role=$auditRole; workingSetBytes=$auditHostProcess.WorkingSet64; privateBytes=$auditHostProcess.PrivateMemorySize64; handles=$auditHostProcess.HandleCount; cpuSeconds=$auditHostProcess.CPU }
    }
  })
  $auditTcp = @(Get-NetTCPConnection -ErrorAction SilentlyContinue | Where-Object { $auditOwned.Contains([int]$_.OwningProcess) } | ForEach-Object { [pscustomobject]@{pid=$_.OwningProcess;state=[string]$_.State;category=if($_.RemoteAddress -in @('127.0.0.1','::1','0.0.0.0','::')){'LOCAL_OR_UNBOUND'}else{'EXTERNAL_UNCLASSIFIED'};remotePort=$_.RemotePort} })
  $auditDb = Get-Item -LiteralPath $env:NODUS_DATA_PATH -ErrorAction SilentlyContinue
  $auditSamples += [pscustomobject]@{ utc=(Get-Date).ToUniversalTime().ToString('o'); elapsedSeconds=[math]::Round(((Get-Date)-$auditStarted).TotalSeconds,1); processes=$auditRows; processCount=$auditRows.Count; workingSetBytes=($auditRows | Measure-Object -Property workingSetBytes -Sum).Sum; connections=$auditTcp; dbLastWriteUtc=if($auditDb){$auditDb.LastWriteTimeUtc.ToString('o')}else{$null}; dbBytes=if($auditDb){$auditDb.Length}else{$null} }
  [pscustomobject]@{ method='EXTERNAL_HOST_SAMPLING_NO_UI_VERIFICATION'; rootPid=$auditApp.Id; phase='PACKAGED_FRESH_IDLE_NO_PROJECT_UI'; status=if($auditSampleIndex -eq 30){'OBSERVED_15_MINUTES'}else{'RUNNING'}; samples=$auditSamples } | ConvertTo-Json -Depth 9 | Set-Content -LiteralPath $auditSamplesPath -Encoding utf8
  if ($auditSampleIndex -eq 0 -or $auditSampleIndex -eq 30) { Write-Output "Idle sample $auditSampleIndex processes=$($auditRows.Count) workingSet=$(($auditRows | Measure-Object -Property workingSetBytes -Sum).Sum)" }
  if ($auditSampleIndex -lt 30) { Start-Sleep -Seconds 30 }
}
