Set-StrictMode -Version Latest

function Test-FiniteNumber($Value) {
  if ($null -eq $Value -or $Value -is [string] -or $Value -is [bool]) { return $false }
  try {
    $number = [double]$Value
    return -not ([double]::IsNaN($number) -or [double]::IsInfinity($number))
  } catch { return $false }
}

function Get-Ev14ProcessDeltas {
  param(
    [object[]]$Before,
    [object[]]$After,
    [double]$ElapsedSeconds,
    [int]$LogicalProcessors,
    [string]$ClassifierPattern,
    [int]$CollectorPid
  )
  if (-not (Test-FiniteNumber $ElapsedSeconds) -or $ElapsedSeconds -le 0 -or $LogicalProcessors -le 0) { throw 'INVALID_CPU_SAMPLE_INTERVAL_OR_PROCESSOR_COUNT' }
  $beforeById = @{}
  $afterById = @{}
  $issues = [System.Collections.Generic.List[string]]::new()
  $classifications = [System.Collections.Generic.List[object]]::new()
  foreach ($row in $Before) {
    if ($row.Id -eq $CollectorPid -or $row.Name -notmatch $ClassifierPattern) { continue }
    $key = [string]$row.Id
    if ($beforeById.ContainsKey($key)) {
      $issues.Add("DUPLICATE_START_PID:$key")
      $classifications.Add([pscustomobject]@{ id = [int]$row.Id; name = [string]$row.Name; startTicks = $row.StartTicks; status = 'UNQUALIFIED_DUPLICATE_IDENTITY' })
      continue
    }
    $beforeById[$key] = $row
  }
  foreach ($row in $After) {
    if ($row.Id -eq $CollectorPid -or $row.Name -notmatch $ClassifierPattern) { continue }
    $key = [string]$row.Id
    if ($afterById.ContainsKey($key)) {
      $issues.Add("DUPLICATE_END_PID:$key")
      $classifications.Add([pscustomobject]@{ id = [int]$row.Id; name = [string]$row.Name; startTicks = $row.StartTicks; status = 'UNQUALIFIED_DUPLICATE_IDENTITY' })
      continue
    }
    $afterById[$key] = $row
  }
  $deltas = [System.Collections.Generic.List[object]]::new()
  foreach ($key in $beforeById.Keys) {
    $first = $beforeById[$key]
    if (-not $afterById.ContainsKey($key)) {
      $issues.Add("PROCESS_EXITED:$key")
      $classifications.Add([pscustomobject]@{ id = [int]$first.Id; name = [string]$first.Name; startTicks = $first.StartTicks; status = 'EXITED_DURING_SAMPLE' })
      continue
    }
    $last = $afterById[$key]
    if ($null -eq $first.StartTicks -or $null -eq $last.StartTicks) {
      $issues.Add("PROCESS_IDENTITY_UNAVAILABLE:$key")
      $classifications.Add([pscustomobject]@{ id = [int]$first.Id; name = [string]$first.Name; startTicks = $first.StartTicks; status = 'UNQUALIFIED_IDENTITY' })
      continue
    }
    if ($first.Name -ne $last.Name -or $first.StartTicks -ne $last.StartTicks) {
      $issues.Add("PROCESS_REPLACED:$key")
      $classifications.Add([pscustomobject]@{ id = [int]$first.Id; name = [string]$first.Name; startTicks = $first.StartTicks; status = 'REPLACED_DURING_SAMPLE'; replacementStartTicks = $last.StartTicks; replacementName = [string]$last.Name })
      continue
    }
    if (-not (Test-FiniteNumber $first.CpuSeconds) -or -not (Test-FiniteNumber $last.CpuSeconds)) {
      $issues.Add("PROCESS_CPU_UNAVAILABLE:$key")
      $classifications.Add([pscustomobject]@{ id = [int]$first.Id; name = [string]$first.Name; startTicks = $first.StartTicks; status = 'UNQUALIFIED_CPU' })
      continue
    }
    $delta = [double]$last.CpuSeconds - [double]$first.CpuSeconds
    if ($delta -lt 0) {
      $issues.Add("PROCESS_CPU_REVERSED:$key")
      $classifications.Add([pscustomobject]@{ id = [int]$first.Id; name = [string]$first.Name; startTicks = $first.StartTicks; status = 'UNQUALIFIED_CPU' })
      continue
    }
    $deltas.Add([pscustomobject][ordered]@{
      id = [int]$first.Id
      name = [string]$first.Name
      startTicks = [long]$first.StartTicks
      cpuDeltaSeconds = [math]::Round($delta, 6)
      wholeMachineCpuPercent = [math]::Round(100 * $delta / ($ElapsedSeconds * $LogicalProcessors), 6)
    })
    $classifications.Add([pscustomobject]@{ id = [int]$first.Id; name = [string]$first.Name; startTicks = $first.StartTicks; status = 'STABLE' })
  }
  foreach ($key in $afterById.Keys) {
    if (-not $beforeById.ContainsKey($key)) {
      $issues.Add("PROCESS_STARTED:$key")
      $last = $afterById[$key]
      $classifications.Add([pscustomobject]@{ id = [int]$last.Id; name = [string]$last.Name; startTicks = $last.StartTicks; status = 'STARTED_DURING_SAMPLE' })
    }
  }
  $values = @($deltas | ForEach-Object { [double]$_.wholeMachineCpuPercent })
  $single = if ($issues.Count) { $null } elseif ($values.Count) { [double](($values | Measure-Object -Maximum).Maximum) } else { 0.0 }
  $combined = if ($issues.Count) { $null } elseif ($values.Count) { [math]::Round([double](($values | Measure-Object -Sum).Sum), 6) } else { 0.0 }
  return [pscustomobject][ordered]@{
    rows = @($deltas | Sort-Object id)
    largestPercent = $single
    combinedPercent = $combined
    issues = @($issues | Sort-Object)
    classifications = @($classifications | Sort-Object id, status)
    classifiedStartCount = $beforeById.Count
    classifiedEndCount = $afterById.Count
  }
}

function Get-Ev14HostGateDecision {
  param(
    $TotalCpu,
    $FreeMiB,
    $GpuMax,
    $ProcessResult,
    [string]$ConcurrentWorkState
  )
  if ($null -eq $ProcessResult) { return [pscustomobject]@{ validity = 'INVALID'; status = 'BLOCKED_BY_METHOD'; reasons = @('PROCESS_QUERY_UNAVAILABLE') } }
  if (@($ProcessResult.issues).Count -gt 0) { return [pscustomobject]@{ validity = 'INVALID'; status = 'BLOCKED_BY_METHOD'; reasons = @($ProcessResult.issues) } }
  foreach ($value in @($TotalCpu, $FreeMiB, $ProcessResult.largestPercent, $ProcessResult.combinedPercent)) {
    if (-not (Test-FiniteNumber $value)) { return [pscustomobject]@{ validity = 'INVALID'; status = 'BLOCKED_BY_METHOD'; reasons = @('REQUIRED_NUMERIC_TELEMETRY_UNQUALIFIED') } }
  }
  if ($null -ne $GpuMax -and -not (Test-FiniteNumber $GpuMax)) { return [pscustomobject]@{ validity = 'INVALID'; status = 'BLOCKED_BY_METHOD'; reasons = @('GPU_TELEMETRY_MALFORMED') } }
  if ($ConcurrentWorkState -eq 'UNAVAILABLE') { return [pscustomobject]@{ validity = 'INVALID'; status = 'BLOCKED_BY_METHOD'; reasons = @('CONCURRENT_WORK_UNAVAILABLE') } }
  $reasons = [System.Collections.Generic.List[string]]::new()
  if ([double]$TotalCpu -gt 20) { $reasons.Add('TOTAL_CPU_ABOVE_20') }
  if ([double]$FreeMiB -lt 2048) { $reasons.Add('FREE_MEMORY_BELOW_2048_MIB') }
  if ([double]$ProcessResult.largestPercent -gt 5) { $reasons.Add('SINGLE_UNRELATED_PROCESS_ABOVE_5') }
  if ([double]$ProcessResult.combinedPercent -gt 15) { $reasons.Add('COMBINED_UNRELATED_CPU_ABOVE_15') }
  if ($null -ne $GpuMax -and [double]$GpuMax -gt 10) { $reasons.Add('GPU_ENGINE_ABOVE_10') }
  if ($ConcurrentWorkState -eq 'DETECTED') { $reasons.Add('CONCURRENT_BUILD_TEST_PROFILER') }
  if ($ConcurrentWorkState -notin @('NONE', 'DETECTED')) { return [pscustomobject]@{ validity = 'INVALID'; status = 'BLOCKED_BY_METHOD'; reasons = @('CONCURRENT_WORK_STATE_INVALID') } }
  return [pscustomobject]@{ validity = 'VALID'; status = if ($reasons.Count) { 'FAIL' } else { 'PASS' }; reasons = @($reasons) }
}

Export-ModuleMember -Function Get-Ev14ProcessDeltas, Get-Ev14HostGateDecision
