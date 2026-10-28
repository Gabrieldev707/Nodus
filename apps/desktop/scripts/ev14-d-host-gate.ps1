param(
  [Parameter(Mandatory = $true)]
  [ValidatePattern('^ev14-d-host-[a-z0-9-]+$')]
  [string]$CampaignId,
  [Parameter(Mandatory = $true)]
  [ValidateSet('METHOD_QUALIFICATION', 'FORMAL', 'TOOLING_QUALIFICATION')]
  [string]$Mode,
  [switch]$EnvironmentOnly
)

$ErrorActionPreference = 'Stop'
if (($Mode -eq 'TOOLING_QUALIFICATION') -ne [bool]$EnvironmentOnly) { throw 'INVALID_ENVIRONMENT_QUALIFICATION_MODE' }
Import-Module (Join-Path $PSScriptRoot 'ev14-d-host-gate-policy.psm1') -Force
Import-Module (Join-Path $PSScriptRoot 'ev14-d-process-provenance.psm1') -Force
$repo = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../../..')).Path
if (-not $env:NODUS_EV14_SERIES_BINDING) { throw 'BLOCKED_BY_METHOD:HOST_ID_UNQUALIFIED' }
$bound = $env:NODUS_EV14_SERIES_BINDING | ConvertFrom-Json
$bindingFields = @('FORMAL_SERIES_ID','HOST_ID','HOST_METADATA_DIGEST','TOOLING_MANIFEST_HASH','HEAD_COMMIT','BOUND_AT','BINDING_VERSION')
if ($bound.HOST_ID -notmatch '^ev14-host-[a-f0-9]{64}$' -or $bound.BINDING_VERSION -ne 'EV14-HOST-BINDING-1' -or $CampaignId -ne ('ev14-d-host-' + $bound.FORMAL_SERIES_ID)) { throw 'HOST_ID_UNQUALIFIED:SERIES_CONTEXT' }
$bindingPath = [IO.Path]::GetFullPath((Join-Path $repo $bound.BINDING_LOCATION))
if (-not $bindingPath.StartsWith($repo + '\', [StringComparison]::OrdinalIgnoreCase)) { throw 'HOST_ID_UNQUALIFIED:BINDING_PATH' }
if ((Get-FileHash -LiteralPath $bindingPath -Algorithm SHA256).Hash.ToLowerInvariant() -ne $bound.BINDING_SHA256) { throw 'HOST_ID_UNQUALIFIED:BINDING_HASH' }
$persisted = Get-Content -LiteralPath $bindingPath -Raw -Encoding UTF8 | ConvertFrom-Json
foreach ($key in $bindingFields) { if (-not $bound.$key -or $persisted.$key -ne $bound.$key) { throw 'HOST_ID_UNQUALIFIED:BINDING_MISMATCH' } }
$base = Join-Path $repo 'docs/evidence/ev14/performance'
$directory = Join-Path $base $CampaignId
New-Item -ItemType Directory -Path $base -Force | Out-Null
if (Test-Path -LiteralPath $directory) { throw 'DUPLICATE_CAMPAIGN_ID' }
New-Item -ItemType Directory -Path $directory -ErrorAction Stop | Out-Null

function Write-DurableJson([string]$Name, [object]$Value) {
  foreach ($key in $bindingFields) {
    if ($Value -is [System.Collections.IDictionary]) {
      if ($Value.Contains($key) -and $Value[$key] -ne $bound.$key) { throw 'HOST_ID_UNQUALIFIED:RECORD_MISMATCH' }
      $Value[$key] = $bound.$key
    } else {
      if ($Value.PSObject.Properties[$key]) { if ($Value.$key -ne $bound.$key) { throw 'HOST_ID_UNQUALIFIED:RECORD_MISMATCH' } }
      else { $Value | Add-Member -NotePropertyName $key -NotePropertyValue $bound.$key }
    }
  }
  $path = Join-Path $directory $Name
  $json = $Value | ConvertTo-Json -Depth 15
  $bytes = [System.Text.UTF8Encoding]::new($false).GetBytes($json + "`n")
  $stream = [System.IO.FileStream]::new($path, [System.IO.FileMode]::CreateNew, [System.IO.FileAccess]::Write, [System.IO.FileShare]::None)
  try { $stream.Write($bytes, 0, $bytes.Length); $stream.Flush($true) }
  finally { $stream.Dispose() }
}

function Get-ProcessSnapshot {
  $rows = [System.Collections.Generic.List[object]]::new()
  foreach ($item in (Get-Process)) {
    $cpuSeconds = $null
    $startTicks = $null
    try { $cpuSeconds = [double]$item.CPU } catch {}
    try { $startTicks = [long]$item.StartTime.Ticks } catch {}
    $rows.Add([pscustomobject]@{ Id = [int]$item.Id; Name = [string]$item.ProcessName; CpuSeconds = $cpuSeconds; StartTicks = $startTicks })
  }
  return ,$rows.ToArray()
}

function Get-ConcurrentWork {
  param([int]$CollectorPid)
  try {
    $rows = @(Get-CimInstance Win32_Process -ErrorAction Stop)
    $detected = @($rows | Where-Object {
      $_.ProcessId -ne $CollectorPid -and (
        $_.Name -match '^(procmon|procmon64|wpr|perfview|xperf)\.exe$' -or
        ($_.Name -match '^(node|pnpm|npm|yarn|bun|pwsh|powershell)\.exe$' -and
          $_.CommandLine -match '(?i)(?:\b(?:vitest|jest|eslint|tsc|webpack|profiler|playwright\s+test)\b|\b(?:pnpm|npm|yarn|bun)\s+(?:run\s+)?(?:build|test|typecheck|lint)\b)')
      )
    } | ForEach-Object { [pscustomobject]@{ id = [int]$_.ProcessId; name = [string]$_.Name } })
    return [pscustomobject]@{ state = if ($detected.Count) { 'DETECTED' } else { 'NONE' }; processIdsAndNames = $detected }
  } catch { return [pscustomobject]@{ state = 'UNAVAILABLE'; processIdsAndNames = @() } }
}

# Same oracle, executable identities and environment as the pre-series runner.
$environmentJson = & (Join-Path $PSScriptRoot 'ev14-d-environment-oracle.ps1') -Repo $repo -ExpectedBranch 'codex/ev14-full-regression-product-audit'
$environment = $environmentJson | ConvertFrom-Json
if ($environment.head -ne $bound.HEAD_COMMIT) { throw 'HOST_ID_UNQUALIFIED:HEAD_DRIFT' }
if ($environment.status -ne 'QUALIFIED') { throw 'CHILD_ENVIRONMENT_UNQUALIFIED' }
$canonicalGit = ($env:NODUS_EV14_ENV_IDENTITY | ConvertFrom-Json).git.path
if ($EnvironmentOnly) {
  $environment | Add-Member -NotePropertyName EVIDENCE_PURPOSE -NotePropertyValue 'TOOLING_QUALIFICATION'
  $environment | Add-Member -NotePropertyName CLASSIFICATION -NotePropertyValue 'NON_ACCEPTANCE'
  $environment | Add-Member -NotePropertyName preHostBoundaryReached -NotePropertyValue $true
  Write-DurableJson 'environment-summary.json' $environment
  return # Never enters the CPU/process sampling loop.
}

# Freeze classifications and thresholds before any real sample. No process
# command lines or arguments are written to evidence.
$processPattern = '^(chrome|msedge|firefox|brave|opera|code|code - insiders|cursor|codex|chatgpt|node|electron|dllhost|pwsh|powershell)$'
$plan = [ordered]@{
  campaignId = $CampaignId
  EVIDENCE_PURPOSE = $Mode
  CLASSIFICATION = if ($Mode -eq 'METHOD_QUALIFICATION') { 'NON_ACCEPTANCE' } else { 'FORMAL_HOST_GATE' }
  protocol = 'EV14-PERFORMANCE-V1; EV13-E BENCHMARK_PROTOCOL stability gate'
  expectedSamples = 2
  minimumSampleSeparationSeconds = 20
  processCpuIntervalSeconds = 3
  processClassifierPattern = $processPattern
  collectorPidExcludedFromUnrelatedCpu = $PID
  processExitOrStartPolicy = 'BLOCKED_BY_METHOD; no incomplete process CPU aggregate promoted'
  gpuUnavailablePolicy = 'UNAVAILABLE; no fabricated zero'
  limits = [ordered]@{ totalCpuMaxPercent = 20; freePhysicalMemoryMinMiB = 2048; singleUnrelatedCpuMaxPercent = 5; combinedUnrelatedCpuMaxPercent = 15; gpuEngineMaxPercentWhenAvailable = 10 }
  sourceHead = (& $canonicalGit -C $repo rev-parse HEAD).Trim()
  collectorSha256 = (Get-FileHash -Algorithm SHA256 -LiteralPath $PSCommandPath).Hash.ToLowerInvariant()
  policySha256 = (Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $PSScriptRoot 'ev14-d-host-gate-policy.psm1')).Hash.ToLowerInvariant()
  createdAt = (Get-Date).ToString('o')
}
Write-DurableJson 'preflight-plan.json' $plan

$samples = [System.Collections.Generic.List[object]]::new()
try {
  for ($sampleId = 1; $sampleId -le 2; $sampleId++) {
    if ($sampleId -eq 2) { Start-Sleep -Seconds 20 }
    $machine = Get-CimInstance Win32_ComputerSystem
    $logical = [int]$machine.NumberOfLogicalProcessors
    if ($logical -le 0) { throw 'LOGICAL_PROCESSOR_COUNT_UNAVAILABLE' }
    # A metadata is queried before its original CPU endpoint; B metadata after
    # its original CPU endpoint. No CIM query is inserted into the stopwatch
    # interval, and the existing CPU endpoint/counter statements stay in order.
    $metadataA = Get-Ev14ProvenanceMap
    $before = Get-ProcessSnapshot
    $clock = [System.Diagnostics.Stopwatch]::StartNew()
    Start-Sleep -Seconds 3
    $clock.Stop()
    $after = Get-ProcessSnapshot
    $metadataB = Get-Ev14ProvenanceMap
    $before = Add-Ev14SnapshotProvenance -Rows $before -MetadataMap $metadataA -Snapshot 'A' -Repo $repo -ClassifierPattern $processPattern -CollectorPid $PID
    $after = Add-Ev14SnapshotProvenance -Rows $after -MetadataMap $metadataB -Snapshot 'B' -Repo $repo -ClassifierPattern $processPattern -CollectorPid $PID
    Write-DurableJson "host-sample-$sampleId-snapshot-a.json" ([ordered]@{ snapshot = 'A'; metadataQueriedAt = $metadataA.QueriedAt; metadataRelationToCpuEndpoint = 'BEFORE'; rows = @($before | Where-Object { $_.PSObject.Properties['Provenance'] }) })
    Write-DurableJson "host-sample-$sampleId-snapshot-b.json" ([ordered]@{ snapshot = 'B'; metadataQueriedAt = $metadataB.QueriedAt; metadataRelationToCpuEndpoint = 'AFTER'; rows = @($after | Where-Object { $_.PSObject.Properties['Provenance'] }) })
    $process = Get-Ev14ProcessDeltas -Before $before -After $after -ElapsedSeconds $clock.Elapsed.TotalSeconds -LogicalProcessors $logical -ClassifierPattern $processPattern -CollectorPid $PID
    $churnProvenance = Get-Ev14ChurnProvenance -Before $before -After $after -ProcessResult $process
    $os = Get-CimInstance Win32_OperatingSystem
    $cpuRaw = (Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average
    if ($null -eq $cpuRaw -or $null -eq $os.FreePhysicalMemory) { throw 'WINDOWS_CPU_OR_MEMORY_TELEMETRY_UNAVAILABLE' }
    $totalCpu = [double]$cpuRaw
    $freeMiB = [math]::Round([double]$os.FreePhysicalMemory / 1024, 6)
    $gpu = $null
    try {
      $counter = Get-Counter '\GPU Engine(*)\Utilization Percentage' -ErrorAction Stop
      if ($counter.CounterSamples.Count -gt 0) { $gpu = [double](($counter.CounterSamples | Measure-Object CookedValue -Maximum).Maximum) }
    } catch { $gpu = $null }
    $concurrent = Get-ConcurrentWork -CollectorPid $PID
    $power = 'UNAVAILABLE'
    try { $power = ((powercfg /GETACTIVESCHEME) -join ' ').Trim() } catch {}
    $battery = 'UNAVAILABLE'
    try {
      $b = @(Get-CimInstance Win32_Battery -ErrorAction Stop)
      if ($b.Count -eq 0) { $battery = 'NO_BATTERY_REPORTED' }
      else { $battery = @($b | ForEach-Object { @{ status = $_.BatteryStatus; remainingPercent = $_.EstimatedChargeRemaining } }) }
    } catch {}
    $capture = [ordered]@{
      campaignId = $CampaignId
      sampleId = $sampleId
      captureStatus = 'CAPTURED_NOT_VALIDATED'
      capturedAt = (Get-Date).ToString('o')
      durationSeconds = $clock.Elapsed.TotalSeconds
      logicalProcessors = $logical
      totalCpu = $totalCpu
      freeMiB = $freeMiB
      gpuMax = $gpu
      gpuStatus = if ($null -eq $gpu) { 'UNAVAILABLE' } else { 'AVAILABLE' }
      process = $process
      churnProvenance = $churnProvenance
      concurrentWork = $concurrent
      powerScheme = $power
      battery = $battery
    }
    Write-DurableJson "host-sample-$sampleId-capture.json" $capture
    $decision = Get-Ev14HostGateDecision -TotalCpu $totalCpu -FreeMiB $freeMiB -GpuMax $gpu -ProcessResult $process -ConcurrentWorkState $concurrent.state
    $sample = [ordered]@{
      campaignId = $CampaignId
      sampleId = $sampleId
      EVIDENCE_PURPOSE = $Mode
      CLASSIFICATION = $plan.CLASSIFICATION
      capturedAt = $capture.capturedAt
      totalCpu = $totalCpu
      freeMiB = $freeMiB
      gpuMax = $gpu
      gpuStatus = $capture.gpuStatus
      largestUnrelatedProcessCpu = $process.largestPercent
      combinedUnrelatedProcessCpu = $process.combinedPercent
      classifiedProcessCount = @($process.rows).Count
      processIssues = @($process.issues)
      churnProvenance = $churnProvenance
      processClassification = @($process.classifications | ForEach-Object { [pscustomobject]@{ id = $_.id; name = $_.name; startTicks = $_.startTicks; status = $_.status } })
      concurrentBuildTestProfiler = $concurrent.state
      concurrentProcessIdsAndNames = @($concurrent.processIdsAndNames)
      result = $decision.status
      SAMPLE_VALIDITY = $decision.validity
      reasons = @($decision.reasons)
    }
    Write-DurableJson "host-sample-$sampleId.json" $sample
    $samples.Add($sample)
    if ($decision.status -eq 'BLOCKED_BY_METHOD') { break }
    if ($Mode -eq 'FORMAL' -and $decision.status -eq 'FAIL') { break }
  }
  $collected = @($samples)
  $methodQualified = $collected.Count -eq 2 -and @($collected | Where-Object { $_.result -notin @('PASS', 'FAIL') }).Count -eq 0
  $hostEligible = $methodQualified -and @($collected | Where-Object { $_.result -eq 'PASS' }).Count -eq 2
  $status = if ($Mode -eq 'METHOD_QUALIFICATION') {
    if ($methodQualified) { 'COLLECTOR_QUALIFIED' } else { 'BLOCKED_BY_METHOD' }
  } elseif ($collected.Count -gt 0 -and $collected[-1].result -eq 'FAIL') { 'FORMAL_HOST_GATE_FAIL' }
  elseif ($hostEligible) { 'FORMAL_HOST_GATE_PASS' }
  else { 'BLOCKED_BY_METHOD' }
  $summary = [ordered]@{ campaignId = $CampaignId; EVIDENCE_PURPOSE = $Mode; CLASSIFICATION = $plan.CLASSIFICATION; status = $status; collectorWorks = $methodQualified; hostEnvironmentCurrentlyEligible = $hostEligible; samplesCollected = $collected.Count; sampleIds = @($collected | ForEach-Object { $_.sampleId }); formalPerformanceAttempts = 0 }
  Write-DurableJson 'summary.json' $summary
  $summary | ConvertTo-Json -Compress
} catch {
  if (-not (Test-Path -LiteralPath (Join-Path $directory 'summary.json'))) {
    Write-DurableJson 'summary.json' ([ordered]@{ campaignId = $CampaignId; EVIDENCE_PURPOSE = $Mode; CLASSIFICATION = $plan.CLASSIFICATION; status = 'BLOCKED_BY_METHOD'; SAMPLE_VALIDITY = 'INVALID'; collectorWorks = $false; samplesCollected = $samples.Count; formalPerformanceAttempts = 0; errorType = $_.Exception.GetType().Name; errorMessage = $_.Exception.Message })
  }
  throw
}
