$ErrorActionPreference = 'Stop'
# Static inventory only. No LoadPercentage, free-memory, process or GPU counter query.
$uuid = [string](Get-CimInstance Win32_ComputerSystemProduct).UUID
$normalized = $uuid.Trim().ToLowerInvariant()
if ($normalized -notmatch '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$' -or $normalized -match '^(0|-)+$|^(f|-)+$') { throw 'HOST_ID_UNQUALIFIED:PHYSICAL_ANCHOR' }
$sha = [Security.Cryptography.SHA256]::Create()
try { $anchor = -join ($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes('EV14-PHYSICAL-ANCHOR-1:' + $normalized)) | ForEach-Object { $_.ToString('x2') }) } finally { $sha.Dispose() }
$uuid = $null; $normalized = $null # Never emitted or persisted.
$machine = Get-CimInstance Win32_ComputerSystem
$os = Get-CimInstance Win32_OperatingSystem
$cpu = @((Get-CimInstance Win32_Processor) | ForEach-Object { $_.Name.Trim() }) -join '; '
$gpu = @((Get-CimInstance Win32_VideoController) | ForEach-Object { $_.Name.Trim() + ' / ' + $_.DriverVersion })
$display = @((Get-CimInstance Win32_VideoController) | Where-Object { $_.CurrentHorizontalResolution -and $_.CurrentVerticalResolution } | ForEach-Object { [string]$_.CurrentHorizontalResolution + 'x' + [string]$_.CurrentVerticalResolution }) -join '; '
if (-not $display) { throw 'HOST_ID_UNQUALIFIED:DISPLAY_UNAVAILABLE' }
@{physicalAnchorDigest=$anchor; os=($os.Caption + ' / ' + $os.Version + ' / ' + $os.BuildNumber); cpu=$cpu; ramBytes=[long]$machine.TotalPhysicalMemory; gpus=$gpu; display=$display} | ConvertTo-Json -Compress
