$ErrorActionPreference='Stop'
Import-Module (Join-Path $PSScriptRoot 'ev14-d-process-provenance.psm1') -Force
Import-Module (Join-Path $PSScriptRoot 'ev14-d-host-gate-policy.psm1') -Force
$checks=0
function Assert([bool]$Value,[string]$Name){if(-not $Value){throw "FAILED:$Name"};$script:checks++}
function Row($Id,$Name,$Cpu,$Ticks){[pscustomobject]@{Id=$Id;Name=$Name;CpuSeconds=$Cpu;StartTicks=$Ticks}}
$time=[datetime]::new(2026,1,1)
$parent=[pscustomobject]@{ProcessId=9;ParentProcessId=1;Name='parent.exe';CreationDate=$time.AddSeconds(-1);ExecutablePath='C:\Users\secret-user\private\parent.exe'}
$meta=[pscustomobject]@{ProcessId=1;ParentProcessId=9;Name='node.exe';CreationDate=$time;ExecutablePath='C:\Users\secret-user\private\node.exe';CommandLine='TOKEN_SECRET --browser-profile private';Environment='TOKEN_SECRET'}
$a=@((Row 1 node 1 $time.Ticks));$b=@((Row 2 node 2 $time.AddSeconds(1).Ticks))
$map=[pscustomobject]@{Rows=@($parent,$meta);Reason=$null;QueriedAt=$time.ToString('o')}
$a=Add-Ev14SnapshotProvenance $a $map A 'C:\Nodus' '^(node)$' 999
$metaB=[pscustomobject]@{ProcessId=2;ParentProcessId=9;Name='node.exe';CreationDate=$time.AddSeconds(1);ExecutablePath='C:\Users\secret-user\private\node.exe'}
$mapB=[pscustomobject]@{Rows=@($parent,$metaB);Reason=$null;QueriedAt=$time.AddSeconds(2).ToString('o')}
$b=Add-Ev14SnapshotProvenance $b $mapB B 'C:\Nodus' '^(node)$' 999
$d=Get-Ev14ProcessDeltas $a $b 3 4 '^(node)$' 999
$events=Get-Ev14ChurnProvenance $a $b $d
Assert (@($events|Where-Object {$_.EVENT_TYPE -eq 'EXITED' -and $_.SOURCE_SNAPSHOT -eq 'A' -and $_.PARENT_PID -eq 9}).Count -eq 1) 'A_EXIT_RETENTION'
Assert (@($events|Where-Object {$_.EVENT_TYPE -eq 'STARTED' -and $_.SOURCE_SNAPSHOT -eq 'B'}).Count -eq 1) 'B_START_CAPTURE'
Assert ($a[0].Provenance.PARENT_NAME -eq 'parent') 'C_PARENT_RESOLUTION'
$partial=New-Ev14ProcessProvenance $a[0] $meta @($meta) A 'now' 'C:\Nodus' 999
Assert ($partial.PROVENANCE_STATUS -eq 'PARTIAL' -and $partial.REASON) 'D_PARENT_UNAVAILABLE'
Assert ($a[0].Provenance.EXECUTABLE_PATH_SAFE -like '%PATH_SHA256_*%\node.exe' -and $a[0].Provenance.EXECUTABLE_PATH_SAFE -notmatch 'secret-user|private') 'E_PATH_REDACTION'
$denied=New-Ev14ProcessProvenance $a[0] $null @() A 'now' 'C:\Nodus' 999 'ACCESS_DENIED'
Assert ($denied.PROVENANCE_STATUS -eq 'UNAVAILABLE' -and $denied.REASON -eq 'ACCESS_DENIED') 'F_ACCESS_DENIED'
Assert (($a|ConvertTo-Json -Depth 8) -notmatch 'TOKEN_SECRET|CommandLine|Environment|browser-profile') 'G_ALLOWLIST_PRIVACY'
$rawA=@((Row 1 node 1 $time.Ticks));$rawB=@((Row 2 node 2 $time.AddSeconds(1).Ticks))
$plain=Get-Ev14ProcessDeltas $rawA $rawB 3 4 '^(node)$' 999
Assert (($plain|ConvertTo-Json -Depth 8) -eq ($d|ConvertTo-Json -Depth 8)) 'H_CPU_METADATA_INDEPENDENCE'
$decision=Get-Ev14HostGateDecision 0 9999 0 $d NONE
Assert ($decision.validity -eq 'INVALID' -and $decision.status -eq 'BLOCKED_BY_METHOD') 'I_NO_VALIDITY_RELAXATION'
$replaced=@((Row 1 node 2 $time.AddSeconds(2).Ticks));$rep=Get-Ev14ProcessDeltas $rawA $replaced 3 4 '^(node)$' 999
Assert ($rep.issues -contains 'PROCESS_REPLACED:1') 'J_PID_START_TIME_NAME_IDENTITY'
Assert-Ev14ProcessProvenance $denied;Assert ($true) 'SCHEMA_UNAVAILABLE_VALID'
$bad=$a[0].Provenance.PSObject.Copy();$bad|Add-Member -NotePropertyName CommandLine -NotePropertyValue 'secret'
$reject=$false;try{Assert-Ev14ProcessProvenance $bad}catch{$reject=$true};Assert $reject 'SCHEMA_REJECTS_EXTRA_SECRET_FIELD'
$stableA=@((Row 1 node 1 $time.Ticks));$stableB=@((Row 1 node 1.4 $time.Ticks))
$old=Get-Ev14ProcessDeltas $stableA $stableB 2 4 '^(node)$' 999
$stableA=Add-Ev14SnapshotProvenance $stableA $map A 'C:\Nodus' '^(node)$' 999
$stableB=Add-Ev14SnapshotProvenance $stableB $map B 'C:\Nodus' '^(node)$' 999
$new=Get-Ev14ProcessDeltas $stableA $stableB 2 4 '^(node)$' 999
Assert ($old.combinedPercent -eq $new.combinedPercent -and $new.combinedPercent -eq 5) 'STABLE_CPU_IDENTICAL'
$noPath=$meta.PSObject.Copy();$noPath.ExecutablePath=$null
$p=New-Ev14ProcessProvenance $a[0] $noPath @($parent) A 'now' 'C:\Nodus' 999
Assert ($p.PROVENANCE_STATUS -eq 'UNAVAILABLE' -and $p.REASON -eq 'EXECUTABLE_PATH_DENIED_OR_UNAVAILABLE') 'PATH_DENIED_EXPLICIT'
Write-Output "PASS provenance $checks checks A-J + schema + stable CPU + path denial"
