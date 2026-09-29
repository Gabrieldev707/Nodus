param()

$ErrorActionPreference = 'Stop'

$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$desktop = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$electron = (Resolve-Path (Join-Path $desktop 'node_modules\electron\dist\electron.exe')).Path
$node = (Get-Command node -ErrorAction Stop).Source
$stamp = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH-mm-ss.fffZ')
$evidence = Join-Path $root "docs\evidence\ev12\gpu-intermittency\run-$stamp"
$fixture = Join-Path $evidence 'fixture'
$minimal = Join-Path $fixture 'minimal-electron'
$smokeEvidenceRoot = Join-Path $root 'docs\evidence\ev1'
New-Item -ItemType Directory -Path $minimal -Force | Out-Null

$minimalPackage = '{"name":"ev12-gpu-intermittency-minimal","main":"main.cjs"}'
$minimalMain = @'
const { app, BrowserWindow } = require('electron')
app.on('child-process-gone', (_event, details) => process.stderr.write(`CHILD_PROCESS_GONE ${JSON.stringify(details)}\n`))
app.on('render-process-gone', (_event, _contents, details) => process.stderr.write(`RENDER_PROCESS_GONE ${JSON.stringify(details)}\n`))
app.whenReady().then(async () => {
  const window = new BrowserWindow({ show: false, webPreferences: { sandbox: true } })
  window.webContents.on('did-fail-load', (_event, code, description) => process.stderr.write(`DID_FAIL_LOAD ${JSON.stringify({ code, description })}\n`))
  await window.loadURL('data:text/html,<title>EV12 minimal Electron</title><main>ready</main>')
  process.stdout.write(`${JSON.stringify({ event: 'DIAGNOSTIC_READY', title: window.getTitle(), versions: process.versions })}\n`)
  app.quit()
}).catch(error => {
  process.stderr.write(`MINIMAL_APP_ERROR ${error?.stack ?? String(error)}\n`)
  app.exit(1)
})
'@
Set-Content -LiteralPath (Join-Path $minimal 'package.json') -Value $minimalPackage -Encoding utf8
Set-Content -LiteralPath (Join-Path $minimal 'main.cjs') -Value $minimalMain -Encoding utf8

function Get-Sha256([string]$Value) {
  $sha = [System.Security.Cryptography.SHA256]::Create()
  try {
    return ([BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($Value))) -replace '-', '').ToLowerInvariant()
  } finally {
    $sha.Dispose()
  }
}

function Get-RelevantEnvironment {
  $names = @('PATH', 'PATHEXT', 'TEMP', 'TMP', 'SystemRoot', 'WINDIR', 'PROCESSOR_ARCHITECTURE', 'PROCESSOR_ARCHITEW6432', 'NUMBER_OF_PROCESSORS')
  $result = [ordered]@{}
  foreach ($name in $names) {
    $value = [Environment]::GetEnvironmentVariable($name)
    $result[$name] = $value
  }
  $result['PATH_SHA256'] = Get-Sha256 ([string]$result['PATH'])
  return $result
}

function Get-ScopedProcesses {
  $desktopPattern = [regex]::Escape($desktop)
  return @(Get-CimInstance Win32_Process | Where-Object {
    ($_.Name -eq 'electron.exe' -and $_.CommandLine -match $desktopPattern) -or
    ($_.Name -eq 'electron.exe' -and $_.CommandLine -match 'ev12-gpu-intermittency|minimal-electron|nodus-ev1-smoke-') -or
    ($_.Name -eq 'node.exe' -and $_.CommandLine -match 'smoke-ev1\.mjs')
  } | Select-Object ProcessId, ParentProcessId, Name, ExecutablePath, CommandLine)
}

function Get-StateSnapshot([Nullable[int]]$ParentPid = $null) {
  $os = Get-CimInstance Win32_OperatingSystem
  $commit = Get-CimInstance Win32_PerfFormattedData_PerfOS_Memory -ErrorAction SilentlyContinue
  $processes = @(Get-Process)
  $tempEntries = @(Get-ChildItem -LiteralPath $env:TEMP -Force -ErrorAction SilentlyContinue)
  $parentHandles = $null
  if ($null -ne $ParentPid) {
    $parentProcess = Get-Process -Id $ParentPid -ErrorAction SilentlyContinue
    if ($null -ne $parentProcess) { $parentHandles = $parentProcess.HandleCount }
  }
  return [ordered]@{
    timestamp = (Get-Date).ToUniversalTime().ToString('o')
    totalPhysicalBytes = [int64]$os.TotalVisibleMemorySize * 1024
    freePhysicalBytes = [int64]$os.FreePhysicalMemory * 1024
    committedBytes = if ($null -ne $commit) { [int64]$commit.CommittedBytes } else { $null }
    commitLimitBytes = if ($null -ne $commit) { [int64]$commit.CommitLimit } else { $null }
    processCount = $processes.Count
    nodeProcessCount = @($processes | Where-Object ProcessName -eq 'node').Count
    electronProcessCount = @($processes | Where-Object ProcessName -eq 'electron').Count
    nodusProcessCount = @($processes | Where-Object { $_.ProcessName -match '^Nodus$' }).Count
    totalHandleCount = [int64](($processes | Measure-Object -Property HandleCount -Sum).Sum)
    parentHandleCount = $parentHandles
    temp = [ordered]@{
      path = $env:TEMP
      exists = Test-Path -LiteralPath $env:TEMP
      topLevelEntryCount = $tempEntries.Count
    }
    cwd = $root
    relevantEnvironment = Get-RelevantEnvironment
    scopedProcesses = @(Get-ScopedProcesses)
  }
}

function Test-TrivialProcess {
  $info = [Diagnostics.ProcessStartInfo]::new()
  $info.FileName = Join-Path $env:SystemRoot 'System32\cmd.exe'
  $info.Arguments = '/d /c exit 0'
  $info.UseShellExecute = $false
  $info.CreateNoWindow = $true
  $process = [Diagnostics.Process]::Start($info)
  if (-not $process.WaitForExit(5000)) { return $false }
  return $process.ExitCode -eq 0
}

function New-StartInfo([string]$FileName, [string]$Arguments, [string]$WorkingDirectory, [hashtable]$Overrides) {
  $info = [Diagnostics.ProcessStartInfo]::new()
  $info.FileName = $FileName
  $info.Arguments = $Arguments
  $info.WorkingDirectory = $WorkingDirectory
  $info.UseShellExecute = $false
  $info.CreateNoWindow = $true
  $info.RedirectStandardOutput = $true
  $info.RedirectStandardError = $true
  foreach ($key in $Overrides.Keys) { $info.Environment[$key] = [string]$Overrides[$key] }
  $null = $info.Environment.Remove('ELECTRON_RUN_AS_NODE')
  return $info
}

function Get-Descendants([object[]]$Rows, [int[]]$Roots) {
  $ids = [Collections.Generic.HashSet[int]]::new()
  foreach ($id in $Roots) { $null = $ids.Add($id) }
  $changed = $true
  while ($changed) {
    $changed = $false
    foreach ($row in $Rows) {
      if ($ids.Contains([int]$row.ParentProcessId) -and -not $ids.Contains([int]$row.ProcessId)) {
        $null = $ids.Add([int]$row.ProcessId)
        $changed = $true
      }
    }
  }
  # Unary comma prevents Windows PowerShell from enumerating a one-item HashSet.
  return ,$ids
}

function Get-ApplicationEvents([datetime]$StartedAt) {
  try {
    return @(Get-WinEvent -FilterHashtable @{ LogName = 'Application'; StartTime = $StartedAt.ToLocalTime().AddSeconds(-2) } -ErrorAction Stop |
      Where-Object { $_.ProviderName -match 'Application Error|Windows Error Reporting|SideBySide' -or $_.Message -match 'electron|Nodus|0xc0000135' } |
      Select-Object -First 40 TimeCreated, Id, LevelDisplayName, ProviderName, Message)
  } catch {
    return @([ordered]@{ unavailable = $true; error = $_.Exception.Message })
  }
}

$script:actualLaunchCount = 0
$script:failureCount = 0
$script:launches = [Collections.Generic.List[object]]::new()
$script:previousEndedAt = $null
$script:hostReliable = $true
$script:stopReason = $null
$script:postFailureControlsNeeded = $false
$script:postFailureModes = [Collections.Generic.HashSet[string]]::new()

function Add-LaunchRecord([string]$Mode, [int]$SequencePosition, [datetime]$StartedAt, [datetime]$EndedAt, [int]$ParentPid, [object]$Before, [object]$After, [object[]]$Processes, [string]$Stdout, [string]$Stderr, $ExitCode, [string]$UserData, [string]$Executable, [string]$PriorResult) {
  $gpuRows = @($Processes | Where-Object { $_.Name -eq 'electron.exe' -and $_.CommandLine -match '--type=gpu-process' })
  $rendererRows = @($Processes | Where-Object { $_.Name -eq 'electron.exe' -and $_.CommandLine -match '--type=renderer' })
  $utilityRows = @($Processes | Where-Object { $_.Name -eq 'electron.exe' -and $_.CommandLine -match '--type=utility' })
  $crashpadRows = @($Processes | Where-Object Name -eq 'crashpad_handler.exe')
  $gpuExitCodes = @([regex]::Matches($Stderr, 'GPU process exited unexpectedly: exit_code=(-?\d+)') | ForEach-Object { [int64]$_.Groups[1].Value })
  $dllNotFound = @($gpuExitCodes | Where-Object { $_ -eq -1073741515 }).Count -gt 0
  $ready = if ($Mode -eq 'A_MINIMAL') { $Stdout -match '"event":"DIAGNOSTIC_READY"' } else { $Stdout -match '"event":"NODUS_DESKTOP_READY"' }
  $result = if ($dllNotFound) { 'GPU_0xC0000135' } elseif ($ready -and $ExitCode -eq 0) { 'PASS' } else { 'OTHER_FAILURE' }
  $gpuStateMessages = @([regex]::Matches($Stderr, 'GPU state invalid')).Count
  $elapsed = if ($null -eq $script:previousEndedAt) { $null } else { [int]($StartedAt.ToUniversalTime() - $script:previousEndedAt.ToUniversalTime()).TotalMilliseconds }
  $record = [pscustomobject][ordered]@{
    launch = $SequencePosition
    mode = $Mode
    timestamp = $StartedAt.ToUniversalTime().ToString('o')
    startedAt = $StartedAt.ToUniversalTime().ToString('o')
    endedAt = $EndedAt.ToUniversalTime().ToString('o')
    durationMs = [int]($EndedAt.ToUniversalTime() - $StartedAt.ToUniversalTime()).TotalMilliseconds
    elapsedSincePriorRunMs = $elapsed
    priorRunResult = $PriorResult
    executable = $Executable
    parentPid = $ParentPid
    childPids = @($Processes | Where-Object { $_.ProcessId -ne $ParentPid } | Select-Object -ExpandProperty ProcessId -Unique)
    gpuPids = @($gpuRows | Select-Object -ExpandProperty ProcessId -Unique)
    rendererPids = @($rendererRows | Select-Object -ExpandProperty ProcessId -Unique)
    utilityPids = @($utilityRows | Select-Object -ExpandProperty ProcessId -Unique)
    crashpadPids = @($crashpadRows | Select-Object -ExpandProperty ProcessId -Unique)
    ready = [bool]$ready
    exitCode = $ExitCode
    gpuExitCodes = $gpuExitCodes
    gpuStateInvalidCount = $gpuStateMessages
    rendererObserved = $rendererRows.Count -gt 0
    pageErrors = @([regex]::Matches($Stderr, 'DID_FAIL_LOAD|RENDER_PROCESS_GONE|pageerror', 'IgnoreCase') | ForEach-Object Value)
    userDataPath = $UserData
    before = $Before
    after = $After
    orphanProcessesBefore = @($Before.scopedProcesses | Where-Object {
      $_.ProcessId -ne $ParentPid -and $_.ProcessId -notin @($Processes | Select-Object -ExpandProperty ProcessId)
    })
    orphanProcessesAfter = @($After.scopedProcesses)
    processTree = $Processes
    stdout = $Stdout
    stderr = $Stderr
    result = $result
  }
  $script:launches.Add($record)
  $script:previousEndedAt = $EndedAt
  if ($dllNotFound) {
    $script:failureCount++
    $script:postFailureControlsNeeded = $true
  }
}

function Invoke-SingleElectron([string]$Mode, [bool]$PostFailureControl = $false) {
  if ($script:actualLaunchCount -ge 20 -or -not $script:hostReliable) { return }
  if (-not (Test-TrivialProcess)) {
    $script:hostReliable = $false
    $script:stopReason = 'HOST_BECAME_UNRELIABLE_TRIVIAL_PROCESS_FAILED'
    return
  }
  $orphans = @(Get-ScopedProcesses)
  if ($orphans.Count -gt 0) {
    $script:hostReliable = $false
    $script:stopReason = 'HOST_BECAME_UNRELIABLE_ORPHANS_BEFORE_LAUNCH'
    return
  }
  $script:actualLaunchCount++
  $position = $script:actualLaunchCount
  $profile = Join-Path $fixture "profile-$position"
  New-Item -ItemType Directory -Path $profile -Force | Out-Null
  $target = if ($Mode -eq 'A_MINIMAL') { $minimal } else { $desktop }
  $overrides = @{
    VITE_DEV_SERVER_URL = ''
    NODUS_CANVAS_FIXTURE = ''
    NODUS_EV12_FIXTURE = ''
    NODUS_SMOKE_TEST = if ($Mode -eq 'B_NODUS') { '1' } else { '' }
    NODUS_DATA_PATH = if ($Mode -eq 'B_NODUS') { ':memory:' } else { '' }
  }
  $info = New-StartInfo $electron ('"' + $target + '" --user-data-dir="' + $profile + '"') $profile $overrides
  $before = Get-StateSnapshot ([Nullable[int]]$PID)
  $started = (Get-Date).ToUniversalTime()
  $process = [Diagnostics.Process]::new()
  $process.StartInfo = $info
  if (-not $process.Start()) { throw "Failed to start $Mode" }
  $stdoutTask = $process.StandardOutput.ReadToEndAsync()
  $stderrTask = $process.StandardError.ReadToEndAsync()
  $observed = @{}
  while (-not $process.HasExited) {
    $rows = @(Get-CimInstance Win32_Process | Where-Object { $_.Name -in @('electron.exe', 'crashpad_handler.exe') })
    $ids = Get-Descendants $rows @($process.Id)
    foreach ($row in $rows | Where-Object { $ids.Contains([int]$_.ProcessId) }) {
      if (-not $observed.ContainsKey([string]$row.ProcessId)) {
        $observed[[string]$row.ProcessId] = [pscustomobject][ordered]@{ firstObservedAt=(Get-Date).ToUniversalTime().ToString('o'); processId=[int]$row.ProcessId; parentProcessId=[int]$row.ParentProcessId; name=$row.Name; executablePath=$row.ExecutablePath; commandLine=$row.CommandLine }
      }
    }
    Start-Sleep -Milliseconds 25
  }
  $process.WaitForExit()
  $ended = (Get-Date).ToUniversalTime()
  $stdout = $stdoutTask.GetAwaiter().GetResult()
  $stderr = $stderrTask.GetAwaiter().GetResult()
  Start-Sleep -Milliseconds 300
  $after = Get-StateSnapshot
  $prior = if ($script:launches.Count -eq 0) { $null } else { $script:launches[$script:launches.Count - 1].result }
  Add-LaunchRecord $Mode $position $started $ended $PID $before $after @($observed.Values) $stdout $stderr $process.ExitCode $profile $electron $prior
  if ($PostFailureControl) { $null = $script:postFailureModes.Add($Mode) }
  Start-Sleep -Milliseconds 500
}

function Invoke-CanonicalSmoke {
  if ($script:actualLaunchCount -gt 17 -or -not $script:hostReliable) { return }
  if (-not (Test-TrivialProcess)) {
    $script:hostReliable = $false
    $script:stopReason = 'HOST_BECAME_UNRELIABLE_TRIVIAL_PROCESS_FAILED'
    return
  }
  $orphans = @(Get-ScopedProcesses)
  if ($orphans.Count -gt 0) {
    $script:hostReliable = $false
    $script:stopReason = 'HOST_BECAME_UNRELIABLE_ORPHANS_BEFORE_LAUNCH'
    return
  }
  $smoke = Join-Path $PSScriptRoot 'smoke-ev1.mjs'
  $beforeGroupDirs = @(Get-ChildItem -LiteralPath $smokeEvidenceRoot -Directory -Filter 'smoke-*' | Select-Object -ExpandProperty FullName)
  $info = New-StartInfo $node ('"' + $smoke + '"') $root @{}
  $groupStarted = (Get-Date).ToUniversalTime()
  $parent = [Diagnostics.Process]::new()
  $parent.StartInfo = $info
  if (-not $parent.Start()) { throw 'Failed to start canonical direct smoke' }
  $stdoutTask = $parent.StandardOutput.ReadToEndAsync()
  $stderrTask = $parent.StandardError.ReadToEndAsync()
  $observed = @{}
  $mainStarts = @{}
  $mainBefore = @{}
  while (-not $parent.HasExited) {
    $rows = @(Get-CimInstance Win32_Process | Where-Object { $_.Name -in @('electron.exe', 'crashpad_handler.exe') })
    $ids = Get-Descendants $rows @($parent.Id)
    foreach ($row in $rows | Where-Object { $ids.Contains([int]$_.ProcessId) }) {
      $key = [string]$row.ProcessId
      if (-not $observed.ContainsKey($key)) {
        $observed[$key] = [pscustomobject][ordered]@{ firstObservedAt=(Get-Date).ToUniversalTime().ToString('o'); processId=[int]$row.ProcessId; parentProcessId=[int]$row.ParentProcessId; name=$row.Name; executablePath=$row.ExecutablePath; commandLine=$row.CommandLine }
      }
      if ($row.Name -eq 'electron.exe' -and [int]$row.ParentProcessId -eq $parent.Id -and -not $mainStarts.ContainsKey($key)) {
        $mainStarts[$key] = (Get-Date).ToUniversalTime()
        $mainBefore[$key] = Get-StateSnapshot ([Nullable[int]]$parent.Id)
      }
    }
    Start-Sleep -Milliseconds 25
  }
  $parent.WaitForExit()
  $groupEnded = (Get-Date).ToUniversalTime()
  $parentStdout = $stdoutTask.GetAwaiter().GetResult()
  $parentStderr = $stderrTask.GetAwaiter().GetResult()
  $newDir = @(Get-ChildItem -LiteralPath $smokeEvidenceRoot -Directory -Filter 'smoke-*' | Where-Object { $_.FullName -notin $beforeGroupDirs } | Sort-Object CreationTimeUtc -Descending | Select-Object -First 1)
  $roundtrip = $null
  if ($newDir.Count -eq 1 -and (Test-Path -LiteralPath (Join-Path $newDir[0].FullName 'roundtrip.json'))) {
    $roundtrip = Get-Content -Raw (Join-Path $newDir[0].FullName 'roundtrip.json') | ConvertFrom-Json
  }
  $mains = @($observed.Values | Where-Object { $_.Name -eq 'electron.exe' -and $_.ParentProcessId -eq $parent.Id } | Sort-Object firstObservedAt)
  for ($index = 0; $index -lt $mains.Count; $index++) {
    if ($script:actualLaunchCount -ge 20) { break }
    $main = $mains[$index]
    $mainId = [int]$main.processId
    $allRows = @($observed.Values)
    $descendantIds = Get-Descendants $allRows @($mainId)
    $tree = @($allRows | Where-Object { $descendantIds.Contains([int]$_.processId) })
    $attempt = if ($null -ne $roundtrip -and $index -lt $roundtrip.results.Count) { $roundtrip.results[$index] } else { $null }
    $stdout = if ($null -ne $attempt) { [string]$attempt.stdout } else { $parentStdout }
    $stderr = if ($null -ne $attempt) { [string]$attempt.stderr } else { $parentStderr }
    $exit = if ($null -ne $attempt) { $attempt.code } else { $parent.ExitCode }
    $started = if ($mainStarts.ContainsKey([string]$mainId)) { $mainStarts[[string]$mainId] } else { $groupStarted }
    $ended = if ($index + 1 -lt $mains.Count) { [datetime]$mains[$index + 1].firstObservedAt } else { $groupEnded }
    $before = if ($mainBefore.ContainsKey([string]$mainId)) { $mainBefore[[string]$mainId] } else { Get-StateSnapshot ([Nullable[int]]$parent.Id) }
    Start-Sleep -Milliseconds 300
    $after = Get-StateSnapshot
    $script:actualLaunchCount++
    $position = $script:actualLaunchCount
    $profileMatch = [regex]::Match([string]$main.commandLine, '--user-data-dir=(?:"([^"]+)"|(\S+))')
    $profile = if ($profileMatch.Success) { if ($profileMatch.Groups[1].Success) { $profileMatch.Groups[1].Value } else { $profileMatch.Groups[2].Value } } else { $null }
    $prior = if ($script:launches.Count -eq 0) { $null } else { $script:launches[$script:launches.Count - 1].result }
    Add-LaunchRecord 'C_CANONICAL_DIRECT_SMOKE' $position $started $ended $parent.Id $before $after $tree $stdout $stderr $exit $profile $electron $prior
  }
  if ($null -ne $roundtrip) {
    $groupMetadata = [ordered]@{ startedAt=$groupStarted.ToString('o'); endedAt=$groupEnded.ToString('o'); parentPid=$parent.Id; parentExitCode=$parent.ExitCode; stdout=$parentStdout; stderr=$parentStderr; smokeEvidence=$newDir[0].FullName }
    $groupMetadata | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $evidence "canonical-group-$($groupStarted.ToString('HHmmssfff')).json") -Encoding utf8
  }
  Start-Sleep -Milliseconds 500
}

function Save-FailureSnapshot {
  $failure = @($script:launches | Where-Object { $_.gpuExitCodes -contains -1073741515 } | Select-Object -Last 1)
  if ($failure.Count -eq 0) { return }
  $snapshot = [ordered]@{
    capturedAt = (Get-Date).ToUniversalTime().ToString('o')
    failureLaunch = $failure[0]
    environment = Get-RelevantEnvironment
    currentState = Get-StateSnapshot
    windowsApplicationEvents = @(Get-ApplicationEvents ([datetime]$failure[0].startedAt))
    loadedModules = 'UNAVAILABLE_AFTER_PROCESS_EXIT'
  }
  $snapshot | ConvertTo-Json -Depth 12 | Set-Content -LiteralPath (Join-Path $evidence "failure-snapshot-launch-$($failure[0].launch).json") -Encoding utf8
}

$plannedGroups = @(
  @('A_MINIMAL', 'B_NODUS', 'C_CANONICAL_DIRECT_SMOKE'),
  @('C_CANONICAL_DIRECT_SMOKE', 'B_NODUS', 'A_MINIMAL'),
  @('B_NODUS', 'A_MINIMAL', 'C_CANONICAL_DIRECT_SMOKE'),
  @('C_CANONICAL_DIRECT_SMOKE', 'A_MINIMAL', 'B_NODUS')
)

foreach ($sequence in $plannedGroups) {
  foreach ($mode in $sequence) {
    if (-not $script:hostReliable -or $script:failureCount -ge 3 -or $script:postFailureControlsNeeded) { break }
    if ($mode -eq 'C_CANONICAL_DIRECT_SMOKE') { Invoke-CanonicalSmoke } else { Invoke-SingleElectron $mode }
    if ($script:failureCount -gt 0) {
      Save-FailureSnapshot
      break
    }
  }
  if (-not $script:hostReliable -or $script:failureCount -ge 3 -or $script:postFailureControlsNeeded) { break }
}

if ($script:postFailureControlsNeeded -and $script:hostReliable) {
  if ($script:actualLaunchCount -lt 20) { Invoke-SingleElectron 'A_MINIMAL' $true }
  if ($script:actualLaunchCount -lt 20) { Invoke-SingleElectron 'B_NODUS' $true }
}

if ($null -eq $script:stopReason) {
  if (-not $script:hostReliable) { $script:stopReason = 'HOST_BECAME_UNRELIABLE' }
  elseif ($script:failureCount -ge 3) { $script:stopReason = 'THREE_GPU_FAILURES_REPRODUCED' }
  elseif ($script:failureCount -gt 0) { $script:stopReason = 'GPU_FAILURE_REPRODUCED_THEN_CONTROLS_COMPLETE' }
  elseif ($script:actualLaunchCount -ge 20) { $script:stopReason = 'TWENTY_LAUNCHES_WITHOUT_0xC0000135' }
  else { $script:stopReason = 'EVIDENCE_SUFFICIENT_BEFORE_LIMIT' }
}

$environmentHashes = @($script:launches | ForEach-Object { $_.before.relevantEnvironment.PATH_SHA256 } | Sort-Object -Unique)
$gpuStateLaunches = @($script:launches | Where-Object { $_.gpuStateInvalidCount -gt 0 } | Select-Object -ExpandProperty launch)
$result = [pscustomobject][ordered]@{
  status = 'DIAGNOSTIC_ONLY'
  classification = if (-not $script:hostReliable) { 'D_HOST_BECAME_UNRELIABLE' } elseif ($script:failureCount -eq 0) { 'C_NOT_REPRODUCED' } else { 'B_REPRODUCIBLE_BUT_CONDITION_UNPROVEN' }
  startedAt = $script:launches[0].startedAt
  endedAt = (Get-Date).ToUniversalTime().ToString('o')
  stopReason = $script:stopReason
  launchBudget = 20
  actualElectronLaunches = $script:actualLaunchCount
  failureCount = $script:failureCount
  passCount = @($script:launches | Where-Object result -eq 'PASS').Count
  otherFailureCount = @($script:launches | Where-Object result -eq 'OTHER_FAILURE').Count
  hostReliable = $script:hostReliable
  gpuStateInvalidLaunches = $gpuStateLaunches
  uniquePathHashes = $environmentHashes
  executable = $electron
  cwd = $root
  wrapperUsed = $false
  gpuWorkaroundUsed = $false
  productChanged = $false
  launches = @($script:launches)
  ev12Status = 'FAIL / PENDING CERTIFICATION'
  ev13Started = $false
  ev14Started = $false
}
$result | ConvertTo-Json -Depth 14 | Set-Content -LiteralPath (Join-Path $evidence 'result.json') -Encoding utf8
$result | Select-Object classification,stopReason,actualElectronLaunches,failureCount,passCount,otherFailureCount,hostReliable,gpuStateInvalidLaunches | ConvertTo-Json -Depth 4
