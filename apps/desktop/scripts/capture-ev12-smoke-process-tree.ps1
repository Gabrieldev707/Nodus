param(
  [Parameter(Mandatory = $true)]
  [ValidateSet('direct', 'wrapper')]
  [string]$Mode
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$entry = if ($Mode -eq 'direct') {
  Join-Path $PSScriptRoot 'smoke-ev1.mjs'
} else {
  Join-Path $PSScriptRoot 'diagnose-ev12-entrypoint.mjs'
}
$node = (Get-Command node -ErrorAction Stop).Source
$stamp = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH-mm-ss.fffZ')
$evidence = Join-Path $root "docs\evidence\ev12\smoke-harness-validity\process-tree-$Mode-$stamp"
New-Item -ItemType Directory -Path $evidence -Force | Out-Null

$startInfo = [System.Diagnostics.ProcessStartInfo]::new()
$startInfo.FileName = $node
$startInfo.Arguments = '"' + $entry + '"'
$startInfo.WorkingDirectory = $root
$startInfo.UseShellExecute = $false
$startInfo.CreateNoWindow = $true
$startInfo.RedirectStandardOutput = $true
$startInfo.RedirectStandardError = $true

$process = [System.Diagnostics.Process]::new()
$process.StartInfo = $startInfo
$startedAt = (Get-Date).ToUniversalTime()
if (-not $process.Start()) { throw 'Failed to start smoke parent Node process' }
$stdoutTask = $process.StandardOutput.ReadToEndAsync()
$stderrTask = $process.StandardError.ReadToEndAsync()
$observed = @{}

while (-not $process.HasExited) {
  $rows = @(Get-CimInstance Win32_Process | Where-Object {
    $_.Name -in @('node.exe', 'electron.exe', 'crashpad_handler.exe')
  })
  $descendants = @($process.Id)
  $changed = $true
  while ($changed) {
    $changed = $false
    foreach ($row in $rows) {
      if ($row.ParentProcessId -in $descendants -and $row.ProcessId -notin $descendants) {
        $descendants += $row.ProcessId
        $changed = $true
      }
    }
  }
  foreach ($row in $rows | Where-Object { $_.ProcessId -in $descendants }) {
    $key = [string]$row.ProcessId
    if (-not $observed.ContainsKey($key)) {
      $observed[$key] = [ordered]@{
        firstObservedAt = (Get-Date).ToUniversalTime().ToString('o')
        processId = [int]$row.ProcessId
        parentProcessId = [int]$row.ParentProcessId
        name = $row.Name
        executablePath = $row.ExecutablePath
        commandLine = $row.CommandLine
      }
    }
  }
  Start-Sleep -Milliseconds 40
}

$process.WaitForExit()
$endedAt = (Get-Date).ToUniversalTime()
$stdout = $stdoutTask.GetAwaiter().GetResult()
$stderr = $stderrTask.GetAwaiter().GetResult()
$result = [ordered]@{
  status = 'DIAGNOSTIC_ONLY'
  mode = $Mode
  entrypoint = $entry
  parentNode = $node
  workingDirectory = $root
  startedAt = $startedAt.ToString('o')
  endedAt = $endedAt.ToString('o')
  durationMs = [int]($endedAt - $startedAt).TotalMilliseconds
  exitCode = $process.ExitCode
  stdout = $stdout
  stderr = $stderr
  observedProcesses = @($observed.Values | Sort-Object firstObservedAt, processId)
  instrumentation = [ordered]@{
    gpuFlagsAdded = @()
    environmentChanged = $false
    childArgumentsChanged = $false
    pollingIntervalMs = 40
  }
}
$result | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $evidence 'result.json') -Encoding utf8
$result | Select-Object mode, entrypoint, durationMs, exitCode, @{Name='observedProcessCount';Expression={$_.observedProcesses.Count}} | ConvertTo-Json
