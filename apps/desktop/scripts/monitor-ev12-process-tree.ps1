param(
  [Parameter(Mandatory = $true)]
  [int]$RootProcessId,
  [Parameter(Mandatory = $true)]
  [string]$StopFile,
  [Parameter(Mandatory = $true)]
  [string]$OutputFile
)

$ErrorActionPreference = 'Stop'
$observed = @{}
$descendants = @($RootProcessId)
$startedAt = (Get-Date).ToUniversalTime()

while (-not (Test-Path -LiteralPath $StopFile)) {
  $rows = @(Get-CimInstance Win32_Process | Select-Object ProcessId, ParentProcessId, Name, ExecutablePath, CommandLine, CreationDate)
  $changed = $true
  while ($changed) {
    $changed = $false
    foreach ($row in $rows) {
      if ($row.ParentProcessId -in $descendants -and $row.ProcessId -notin $descendants) {
        $descendants += [int]$row.ProcessId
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
        creationDate = if ($row.CreationDate) { $row.CreationDate.ToUniversalTime().ToString('o') } else { $null }
      }
    }
  }
  Start-Sleep -Milliseconds 25
}

Start-Sleep -Milliseconds 250
$finalRows = @(Get-CimInstance Win32_Process | Select-Object ProcessId)
$alive = @($finalRows | ForEach-Object { [int]$_.ProcessId })
$result = [ordered]@{
  startedAt = $startedAt.ToString('o')
  endedAt = (Get-Date).ToUniversalTime().ToString('o')
  rootProcessId = $RootProcessId
  observedProcesses = @($observed.Values | Sort-Object firstObservedAt, processId)
  aliveAfterStop = @($observed.Values | Where-Object { $_.processId -ne $RootProcessId -and $_.processId -in $alive } | ForEach-Object { $_.processId })
  pollingIntervalMs = 25
}
$result | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $OutputFile -Encoding utf8
