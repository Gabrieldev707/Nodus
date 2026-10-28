$ErrorActionPreference = 'Stop'
Import-Module (Join-Path $PSScriptRoot 'ev14-d-host-gate-policy.psm1') -Force
$checks = 0
function Assert-True([bool]$Condition, [string]$Name) {
  if (-not $Condition) { throw "FAILED:$Name" }
  $script:checks++
}
function Row([int]$Id, [string]$Name, $CpuSeconds, $StartTicks) {
  [pscustomobject]@{ Id = $Id; Name = $Name; CpuSeconds = $CpuSeconds; StartTicks = $StartTicks }
}
$pattern = '^(chrome|code)$'
$before = @((Row 1 chrome 1.0 100), (Row 2 code 2.0 200))
$after = @((Row 1 chrome 1.4 100), (Row 2 code 2.2 200))
$normal = Get-Ev14ProcessDeltas -Before $before -After $after -ElapsedSeconds 2 -LogicalProcessors 4 -ClassifierPattern $pattern -CollectorPid 999
Assert-True ($normal.rows.Count -eq 2 -and $normal.largestPercent -eq 5 -and $normal.combinedPercent -eq 7.5 -and $normal.issues.Count -eq 0) 'NORMALIZED_MAX_AND_SUM'
Assert-True ($normal.classifications.Count -eq 2 -and @($normal.classifications | Where-Object status -eq 'STABLE').Count -eq 2) 'STABLE_IDENTITY_CLASSIFIED'
$none = Get-Ev14ProcessDeltas -Before @() -After @() -ElapsedSeconds 2 -LogicalProcessors 4 -ClassifierPattern $pattern -CollectorPid 999
Assert-True ($none.rows.Count -eq 0 -and $none.largestPercent -eq 0 -and $none.combinedPercent -eq 0 -and $none.issues.Count -eq 0) 'EMPTY_PROCESS_SET'
$excluded = Get-Ev14ProcessDeltas -Before @((Row 999 chrome 1 1)) -After @((Row 999 chrome 2 1)) -ElapsedSeconds 2 -LogicalProcessors 4 -ClassifierPattern $pattern -CollectorPid 999
Assert-True ($excluded.rows.Count -eq 0 -and $excluded.combinedPercent -eq 0) 'COLLECTOR_EXCLUDED'
$duplicate = Get-Ev14ProcessDeltas -Before @((Row 1 chrome 1 100),(Row 1 chrome 1 100)) -After @((Row 1 chrome 2 100)) -ElapsedSeconds 2 -LogicalProcessors 4 -ClassifierPattern $pattern -CollectorPid 999
Assert-True (@($duplicate.issues | Where-Object { $_ -like 'DUPLICATE_START_PID*' }).Count -eq 1 -and $duplicate.rows.Count -eq 1) 'DUPLICATE_DETECTED_NOT_DOUBLE_COUNTED'
$exit = Get-Ev14ProcessDeltas -Before @((Row 1 chrome 1 100)) -After @() -ElapsedSeconds 2 -LogicalProcessors 4 -ClassifierPattern $pattern -CollectorPid 999
Assert-True (@($exit.issues | Where-Object { $_ -like 'PROCESS_EXITED*' }).Count -eq 1) 'EXIT_RECORDED'
Assert-True ($exit.largestPercent -eq $null -and $exit.combinedPercent -eq $null -and $exit.classifications[0].status -eq 'EXITED_DURING_SAMPLE') 'EXIT_HAS_NO_PARTIAL_AGGREGATE'
$started = Get-Ev14ProcessDeltas -Before @() -After @((Row 1 chrome 1 100)) -ElapsedSeconds 2 -LogicalProcessors 4 -ClassifierPattern $pattern -CollectorPid 999
Assert-True (@($started.issues | Where-Object { $_ -like 'PROCESS_STARTED*' }).Count -eq 1) 'START_RECORDED'
Assert-True ($started.classifications[0].status -eq 'STARTED_DURING_SAMPLE' -and $started.combinedPercent -eq $null) 'START_EXPLICIT_AND_UNQUALIFIED'
$reused = Get-Ev14ProcessDeltas -Before @((Row 1 chrome 1 100)) -After @((Row 1 chrome 2 101)) -ElapsedSeconds 2 -LogicalProcessors 4 -ClassifierPattern $pattern -CollectorPid 999
Assert-True (@($reused.issues | Where-Object { $_ -like 'PROCESS_REPLACED*' }).Count -eq 1 -and $reused.rows.Count -eq 0) 'PID_REUSE_NOT_COUNTED'
Assert-True ($reused.classifications[0].status -eq 'REPLACED_DURING_SAMPLE') 'PID_REUSE_CLASSIFIED'
$sameNameNewPid = Get-Ev14ProcessDeltas -Before @((Row 1 chrome 1 100)) -After @((Row 3 chrome 2 300)) -ElapsedSeconds 2 -LogicalProcessors 4 -ClassifierPattern $pattern -CollectorPid 999
Assert-True ($sameNameNewPid.issues.Count -eq 2 -and $sameNameNewPid.classifications.Count -eq 2 -and $sameNameNewPid.combinedPercent -eq $null) 'SAME_NAME_NEW_PID_NOT_MERGED'
$partial = Get-Ev14ProcessDeltas -Before @((Row 1 chrome 1 100),(Row 2 code 1 200)) -After @((Row 1 chrome 1.4 100)) -ElapsedSeconds 2 -LogicalProcessors 4 -ClassifierPattern $pattern -CollectorPid 999
Assert-True ($partial.rows.Count -eq 1 -and $partial.largestPercent -eq $null -and $partial.combinedPercent -eq $null) 'ONE_EXIT_BLOCKS_PARTIAL_SUM'
$missing = Get-Ev14ProcessDeltas -Before @((Row 1 chrome $null 100)) -After @((Row 1 chrome 2 100)) -ElapsedSeconds 2 -LogicalProcessors 4 -ClassifierPattern $pattern -CollectorPid 999
Assert-True (@($missing.issues | Where-Object { $_ -like 'PROCESS_CPU_UNAVAILABLE*' }).Count -eq 1) 'MISSING_CPU_UNQUALIFIED'
$decision = Get-Ev14HostGateDecision -TotalCpu 20 -FreeMiB 2048 -GpuMax $null -ProcessResult $normal -ConcurrentWorkState NONE
Assert-True ($decision.status -eq 'PASS' -and $decision.reasons.Count -eq 0) 'INCLUSIVE_THRESHOLDS_AND_OPTIONAL_GPU'
Assert-True ($decision.validity -eq 'VALID') 'PASS_SAMPLE_VALID'
$failure = Get-Ev14HostGateDecision -TotalCpu 20.01 -FreeMiB 2047.99 -GpuMax 10.01 -ProcessResult $normal -ConcurrentWorkState DETECTED
Assert-True ($failure.status -eq 'FAIL' -and $failure.reasons.Count -eq 4) 'FROZEN_THRESHOLDS_AND_CONCURRENT_WORK'
Assert-True ($failure.validity -eq 'VALID') 'FAIL_SAMPLE_VALID'
$locale = Get-Ev14HostGateDecision -TotalCpu '19,5' -FreeMiB 2048 -GpuMax $null -ProcessResult $normal -ConcurrentWorkState NONE
Assert-True ($locale.status -eq 'BLOCKED_BY_METHOD') 'LOCALE_STRING_REJECTED'
$exitDecision = Get-Ev14HostGateDecision -TotalCpu 10 -FreeMiB 4096 -GpuMax $null -ProcessResult $exit -ConcurrentWorkState NONE
Assert-True ($exitDecision.status -eq 'BLOCKED_BY_METHOD') 'EXIT_CANNOT_PASS_GATE'
Assert-True ($exitDecision.validity -eq 'INVALID') 'EXIT_SAMPLE_INVALID'
$missingTelemetry = Get-Ev14HostGateDecision -TotalCpu 10 -FreeMiB 4096 -GpuMax $null -ProcessResult $null -ConcurrentWorkState NONE
Assert-True ($missingTelemetry.status -eq 'BLOCKED_BY_METHOD' -and $missingTelemetry.validity -eq 'INVALID') 'QUERY_FAILURE_CANNOT_BECOME_VALID'
$unknown = Get-Ev14HostGateDecision -TotalCpu 10 -FreeMiB 4096 -GpuMax $null -ProcessResult $none -ConcurrentWorkState UNAVAILABLE
Assert-True ($unknown.status -eq 'BLOCKED_BY_METHOD') 'CONCURRENT_WORK_UNAVAILABLE'
"HOST_POLICY_TESTS_PASS=$checks"
