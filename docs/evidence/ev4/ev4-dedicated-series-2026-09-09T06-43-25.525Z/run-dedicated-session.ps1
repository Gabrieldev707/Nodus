$ErrorActionPreference = 'Stop'

$seriesId = 'ev4-dedicated-series-2026-09-09T06-43-25.525Z'
$sourceEvidence = 'C:\Users\gabriel\OneDrive\Documents\ChatGPT\Nodus\docs\evidence\ev4\ev4-dedicated-series-2026-09-09T06-43-25.525Z'
$operationalRoot = 'C:\Dev\Nodus'
$operationalEvidence = Join-Path $operationalRoot "docs\evidence\ev4\$seriesId"
$competitorNames = @('claude', 'chrome', 'Code', 'Docker Desktop')

Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class DedicatedSessionWindow {
  [DllImport("user32.dll")]
  public static extern bool IsWindowVisible(IntPtr hWnd);
  [DllImport("user32.dll")]
  public static extern bool ShowWindowAsync(IntPtr hWnd, int nCmdShow);
}
'@

function Get-GraphicalWindows {
  return @(Get-Process | Where-Object {
    $_.MainWindowHandle -ne 0 -and $_.MainWindowTitle -and
    [DedicatedSessionWindow]::IsWindowVisible([IntPtr]$_.MainWindowHandle)
  } | Sort-Object ProcessName, Id | ForEach-Object {
    [ordered]@{
      id = $_.Id
      processName = $_.ProcessName
      hwnd = $_.MainWindowHandle
      title = $_.MainWindowTitle
    }
  })
}

$startedAt = (Get-Date).ToUniversalTime().ToString('o')
$before = Get-GraphicalWindows
$attempts = @()

foreach ($process in @(Get-Process | Where-Object {
  $_.ProcessName -in $competitorNames -and $_.MainWindowHandle -ne 0
})) {
  $attempts += [ordered]@{
    timestamp = (Get-Date).ToUniversalTime().ToString('o')
    id = $process.Id
    processName = $process.ProcessName
    hwnd = $process.MainWindowHandle
    title = $process.MainWindowTitle
    gracefulCloseRequested = $process.CloseMainWindow()
  }
}

Start-Sleep -Seconds 8
$after = Get-GraphicalWindows
$remaining = @($after | Where-Object { $_.processName -in $competitorNames })
$hiddenBeforeMeasurement = @()
foreach ($window in @($remaining | Where-Object { $_.processName -eq 'Code' })) {
  $hidden = [DedicatedSessionWindow]::ShowWindowAsync([IntPtr]$window.hwnd, 0)
  $hiddenBeforeMeasurement += [ordered]@{
    timestamp = (Get-Date).ToUniversalTime().ToString('o')
    id = $window.id
    processName = $window.processName
    hwnd = $window.hwnd
    title = $window.title
    hidden = $hidden
    reason = 'Graceful close did not remove the development UI; preserve the process while removing the foreground competitor before measurement.'
  }
}
if ($hiddenBeforeMeasurement.Count -ne 0) {
  Start-Sleep -Seconds 2
  $after = Get-GraphicalWindows
  $remaining = @($after | Where-Object { $_.processName -in $competitorNames })
}

$preregistrationPath = Join-Path $sourceEvidence 'preregistration.json'
$seal = (Get-FileHash -Algorithm SHA256 -LiteralPath $preregistrationPath).Hash
$expectedSeal = '2FD26DE48F1697EE6A138DA7D16D5E1F8C5812F05698577B13BB5F2DAEBAFD90'
$fingerprints = [ordered]@{
  seriesRunner = (Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $operationalRoot 'apps\desktop\scripts\benchmark-ev4-series.mjs')).Hash
  wrapper = (Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $operationalRoot 'apps\desktop\scripts\benchmark-ev4.mjs')).Hash
  benchmark = (Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $operationalRoot 'apps\desktop\scripts\benchmark-ev3.mjs')).Hash
  observer = (Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $operationalRoot 'apps\desktop\scripts\benchmark-window-observer.mjs')).Hash
  contract = (Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $operationalRoot 'apps\desktop\scripts\benchmark-window-contract.mjs')).Hash
  contractTests = (Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $operationalRoot 'apps\desktop\scripts\benchmark-window-contract.test.mjs')).Hash
}
$fingerprintsValid = (
  $fingerprints.seriesRunner -eq '2725209F0CB60C26964162394083D264888C4C5DA0BBC87F5A0DA740C9005B48' -and
  $fingerprints.wrapper -eq '2DD706086DD964ACD2A69708FEE9F87D415D1A70D43C7B33672D3BF01D0454CD' -and
  $fingerprints.benchmark -eq '36C4D5102B072D29BC1BDA0C34BD3A68292A9A3AB1CC0A6B685F9B62406001A0' -and
  $fingerprints.observer -eq '9B0D6A1DAC0DEB6F374C69D9E54A9E6774FC9E9CD2006E8EAF27A6405490CF72' -and
  $fingerprints.contract -eq 'C4D96F1CB6415CC28C45545278CF192B2200B76D73195EF0347A32F7AFF4774F' -and
  $fingerprints.contractTests -eq 'A6E379AC828B3FCEAA8888ABC4D9AA871E95E27FFF47774B07D8E00DD3E5CCA7'
)

$preparation = [ordered]@{
  seriesId = $seriesId
  startedAt = $startedAt
  preparedAt = (Get-Date).ToUniversalTime().ToString('o')
  before = $before
  gracefulCloseAttempts = $attempts
  hiddenBeforeMeasurement = $hiddenBeforeMeasurement
  after = $after
  remainingKnownForegroundCompetitors = $remaining
  retainedNecessaryGraphicalInterface = @($after | Where-Object { $_.processName -eq 'ChatGPT' })
  preregistrationSeal = $seal
  preregistrationSealVerified = ($seal -eq $expectedSeal)
  frozenFingerprints = $fingerprints
  frozenFingerprintsVerified = $fingerprintsValid
  forcedTermination = $false
  globalWindowsSettingsChanged = $false
  securityMechanismsChanged = $false
  foregroundForcingDuringMeasurement = $false
}
$preparationPath = Join-Path $sourceEvidence 'graphical-environment-preparation-3.json'
$preparation | ConvertTo-Json -Depth 8 | Set-Content -Encoding utf8 $preparationPath
Copy-Item -LiteralPath $preparationPath -Destination (Join-Path $operationalEvidence 'graphical-environment-preparation-3.json') -Force

if ($remaining.Count -ne 0 -or $seal -ne $expectedSeal -or -not $fingerprintsValid) {
  [ordered]@{
    status = 'ENVIRONMENT_PRECONDITION_FAILED'
    benchmarkStarted = $false
    remainingKnownForegroundCompetitors = $remaining
    preregistrationSealVerified = ($seal -eq $expectedSeal)
    frozenFingerprintsVerified = $fingerprintsValid
  } | ConvertTo-Json -Depth 6 | Set-Content -Encoding utf8 (Join-Path $sourceEvidence 'dedicated-session-result-3.json')
  exit 2
}

$existingSeries = @(Get-ChildItem -LiteralPath (Join-Path $operationalRoot 'docs\evidence\ev4') -Directory | Where-Object Name -like 'performance-series-*' | Select-Object -ExpandProperty FullName)
$stdoutPath = Join-Path $sourceEvidence 'series-runner.stdout.log'
$stderrPath = Join-Path $sourceEvidence 'series-runner.stderr.log'
$runner = Start-Process -FilePath (Get-Command node).Source -ArgumentList @('apps/desktop/scripts/benchmark-ev4-series.mjs') -WorkingDirectory $operationalRoot -WindowStyle Hidden -Wait -PassThru -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath
$newSeries = @(Get-ChildItem -LiteralPath (Join-Path $operationalRoot 'docs\evidence\ev4') -Directory | Where-Object Name -like 'performance-series-*' | Where-Object { $_.FullName -notin $existingSeries } | Sort-Object LastWriteTimeUtc)
$result = [ordered]@{
  status = if ($runner.ExitCode -eq 0) { 'RUNNER_COMPLETED' } else { 'RUNNER_NONZERO' }
  benchmarkStarted = $true
  runnerExitCode = $runner.ExitCode
  startedAt = $startedAt
  finishedAt = (Get-Date).ToUniversalTime().ToString('o')
  performanceSeriesDirectories = @($newSeries | Select-Object -ExpandProperty FullName)
  automaticRetry = $false
  replacementRun = $false
}
$result | ConvertTo-Json -Depth 6 | Set-Content -Encoding utf8 (Join-Path $sourceEvidence 'dedicated-session-result-3.json')
