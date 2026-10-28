param([Parameter(Mandatory=$true)][string]$QualificationId,[Parameter(Mandatory=$true)][string]$ApprovedManifestHash)
$ErrorActionPreference='Stop'
if($QualificationId -notmatch '^v4-3-provenance-[a-z0-9-]+$'){throw 'INVALID_QUALIFICATION_ID'}
$repo=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../..'))
$manifestPath=Join-Path $repo 'docs/evidence/ev14/EV14_D_TOOLING_MANIFEST_V4_3.json'
if((Get-FileHash -LiteralPath $manifestPath -Algorithm SHA256).Hash.ToLowerInvariant() -ne $ApprovedManifestHash){throw 'MANIFEST_HASH_MISMATCH'}
$manifest=Get-Content -Raw -LiteralPath $manifestPath|ConvertFrom-Json
foreach($file in $manifest.files){if((Get-FileHash -LiteralPath (Join-Path $repo $file.path) -Algorithm SHA256).Hash.ToLowerInvariant() -ne $file.sha256){throw "TOOLING_MISMATCH:$($file.path)"}}
Import-Module (Join-Path $PSScriptRoot 'ev14-d-process-provenance.psm1') -Force
$directory=Join-Path $repo ('docs/evidence/ev14/v4/provenance/'+$QualificationId)
if(Test-Path -LiteralPath $directory){throw 'DUPLICATE_QUALIFICATION_NO_RETRY'}
$head=(& git -C $repo rev-parse HEAD).Trim();if($LASTEXITCODE -ne 0){throw 'HEAD_UNAVAILABLE'}
New-Item -ItemType Directory -Path $directory|Out-Null
$pattern='^(chrome|msedge|firefox|brave|opera|code|code - insiders|cursor|codex|chatgpt|node|electron|dllhost|pwsh|powershell)$'
function Identities {
 $rows=@();foreach($p in Get-Process){if($p.Id -eq $PID -or $p.ProcessName -notmatch $pattern){continue};$ticks=$null;try{$ticks=$p.StartTime.Ticks}catch{};$rows+=[pscustomobject]@{Id=$p.Id;Name=$p.ProcessName;StartTicks=$ticks}}
 return ,$rows
}
function Durable($Name,$Value){$bytes=[Text.UTF8Encoding]::new($false).GetBytes(($Value|ConvertTo-Json -Depth 12)+"`n");$stream=[IO.FileStream]::new((Join-Path $directory $Name),[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None);try{$stream.Write($bytes,0,$bytes.Length);$stream.Flush($true)}finally{$stream.Dispose()}}
$mapA=Get-Ev14ProvenanceMap;$a=Identities
Start-Sleep -Seconds 3
$b=Identities;$mapB=Get-Ev14ProvenanceMap
$a=Add-Ev14SnapshotProvenance $a $mapA A $repo $pattern $PID
$b=Add-Ev14SnapshotProvenance $b $mapB B $repo $pattern $PID
$as=@{};$bs=@{};foreach($r in $a){$as[[string]$r.Id]=$r};foreach($r in $b){$bs[[string]$r.Id]=$r}
$classifications=@()
foreach($key in $as.Keys){$r=$as[$key];$state=if(!$bs.ContainsKey($key)){'EXITED_DURING_SAMPLE'}elseif($bs[$key].Name -ne $r.Name -or $bs[$key].StartTicks -ne $r.StartTicks){'REPLACED_DURING_SAMPLE'}else{'STABLE'};$classifications+=[pscustomobject]@{id=$r.Id;status=$state}}
foreach($key in $bs.Keys){if(!$as.ContainsKey($key)){$classifications+=[pscustomobject]@{id=$bs[$key].Id;status='STARTED_DURING_SAMPLE'}}}
$events=Get-Ev14ChurnProvenance $a $b ([pscustomobject]@{classifications=$classifications})
foreach($r in @($a)+@($b)){Assert-Ev14ProcessProvenance $r.Provenance}
Durable 'snapshot-a.local.json' ([ordered]@{metadataQueriedAt=$mapA.QueriedAt;metadataRelationToIdentityEndpoint='BEFORE';rows=$a})
Durable 'snapshot-b.local.json' ([ordered]@{metadataQueriedAt=$mapB.QueriedAt;metadataRelationToIdentityEndpoint='AFTER';rows=$b})
Durable 'churn.local.json' $events
$summary=[ordered]@{EVIDENCE_PURPOSE='PROCESS_PROVENANCE_QUALIFICATION';CLASSIFICATION='NON_ACCEPTANCE';QualificationId=$QualificationId;HOST_ID=$manifest.hostId;HEAD_COMMIT=$head;TOOLING_MANIFEST_HASH=$ApprovedManifestHash;status='QUALIFIED';snapshotACount=$a.Count;snapshotBCount=$b.Count;churnCount=@($events).Count;normalWaitSeconds=3;formalSeriesCreated=$false;formalHostPassFailComputed=$false;CPUComputed=$false;thresholdsCompared=$false;D02Started=$false;EV4Started=$false;retry=$false;provenanceStatuses=@(@($a)+@($b)|Group-Object {$_.Provenance.PROVENANCE_STATUS}|Select-Object Name,Count);classificationCounts=@(@($a)+@($b)|Group-Object {$_.Provenance.PROCESS_CLASSIFICATION}|Select-Object Name,Count);schemaValidated=$true;timestamp=[datetimeoffset]::Now.ToString('o')}
Durable 'summary.json' $summary
$summary|ConvertTo-Json -Depth 6 -Compress
