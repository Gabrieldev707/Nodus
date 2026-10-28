Set-StrictMode -Version Latest

function Get-Ev14SafeExecutablePath {
 param([string]$Path,[string]$Repo,[string]$Profile)
 if(-not $Path){return $null}
 $p=$Path.Replace('/','\').Trim();$base=[IO.Path]::GetFileName($p)
 foreach($item in @(@{Root=$Repo;Label='%NODUS_ROOT%'},@{Root=$env:SystemRoot;Label='%WINDOWS%'},@{Root=$env:ProgramFiles;Label='%PROGRAM_FILES%'})){
  if($item.Root -and $p.StartsWith($item.Root.TrimEnd('\')+'\',[StringComparison]::OrdinalIgnoreCase)){return $item.Label+$p.Substring($item.Root.TrimEnd('\').Length)}
 }
 # Arbitrary user/custom directories are hashed; no username, document or profile path survives.
 $sha=[Security.Cryptography.SHA256]::Create()
 try{$digest=([BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes([IO.Path]::GetDirectoryName($p).ToLowerInvariant())))).Replace('-','').ToLowerInvariant()}finally{$sha.Dispose()}
 return '%PATH_SHA256_'+$digest+'%\'+$base
}

function Get-Ev14ProvenanceMap {
 $at=[datetimeoffset]::Now.ToString('o')
 try {
  $rows=@(Get-CimInstance Win32_Process -ErrorAction Stop | Select-Object ProcessId,ParentProcessId,Name,CreationDate,ExecutablePath)
  return [pscustomobject]@{Status='AVAILABLE';Reason=$null;QueriedAt=$at;Rows=$rows}
 }catch{return [pscustomobject]@{Status='UNAVAILABLE';Reason='PROCESS_METADATA_QUERY_DENIED_OR_UNAVAILABLE';QueriedAt=$at;Rows=@()}}
}

function New-Ev14ProcessProvenance {
 param($Identity,$Metadata,[object[]]$Map,[string]$Snapshot,[string]$QueriedAt,[string]$Repo,[int]$CollectorPid,[string]$UnavailableReason)
 $name=[string]$Identity.Name;$ticks=$Identity.StartTicks
 $result=[ordered]@{PID=[int]$Identity.Id;START_TIME_TICKS=$ticks;NAME=$name;PARENT_PID=$null;PARENT_NAME=$null;PARENT_START_TIME=$null;EXECUTABLE_PATH_SAFE=$null;EXECUTABLE_BASENAME=$null;CREATION_TIME=$null;ARCHITECTURE='NOT_QUERIED';CLASSIFICATION_SOURCE='PID_START_TIME_NAME_AND_SAFE_EXECUTABLE_PARENT';PROCESS_CLASSIFICATION='UNKNOWN';CLASSIFICATION_CONFIDENCE='UNPROVEN';PROVENANCE_STATUS='UNAVAILABLE';REASON=$UnavailableReason;SOURCE_SNAPSHOT=$Snapshot;METADATA_QUERIED_AT=$QueriedAt}
 if(-not $Metadata){if(-not $result.REASON){$result.REASON='IDENTITY_METADATA_NOT_AVAILABLE'};return [pscustomobject]$result}
 $metaName=[IO.Path]::GetFileNameWithoutExtension([string]$Metadata.Name)
 if($null -eq $ticks -or $null -eq $Metadata.CreationDate -or $metaName -ine $name -or [long]$Metadata.CreationDate.Ticks -ne [long]$ticks){$result.REASON='METADATA_IDENTITY_MISMATCH_OR_UNAVAILABLE';return [pscustomobject]$result}
 $result.CREATION_TIME=$Metadata.CreationDate.ToString('o');$result.PARENT_PID=[int]$Metadata.ParentProcessId
 $parent=@($Map|Where-Object {$_.ProcessId -eq $Metadata.ParentProcessId -and $null -ne $_.CreationDate -and $_.CreationDate -le $Metadata.CreationDate})
 if($parent.Count -eq 1){$result.PARENT_NAME=[IO.Path]::GetFileNameWithoutExtension($parent[0].Name);$result.PARENT_START_TIME=$parent[0].CreationDate.ToString('o')}
 $result.EXECUTABLE_PATH_SAFE=Get-Ev14SafeExecutablePath -Path $Metadata.ExecutablePath -Repo $Repo
 if($Metadata.ExecutablePath){$result.EXECUTABLE_BASENAME=[IO.Path]::GetFileName($Metadata.ExecutablePath)}
 if(-not $result.EXECUTABLE_PATH_SAFE){$result.REASON='EXECUTABLE_PATH_DENIED_OR_UNAVAILABLE';$result.PROVENANCE_STATUS='UNAVAILABLE'}
 elseif(-not $result.PARENT_NAME){$result.REASON='PARENT_UNAVAILABLE_OR_REUSED';$result.PROVENANCE_STATUS='PARTIAL'}
 else{$result.REASON=$null;$result.PROVENANCE_STATUS='KNOWN'}
 if($Identity.Id -eq $CollectorPid){$result.PROCESS_CLASSIFICATION='NODUS_TEST_TOOLING';$result.CLASSIFICATION_CONFIDENCE='EXPLICIT_COLLECTOR_PID'}
 elseif($result.EXECUTABLE_PATH_SAFE -like '%WINDOWS%\*' -and $name -ieq 'dllhost'){$result.PROCESS_CLASSIFICATION='WINDOWS_SYSTEM_EXPECTED';$result.CLASSIFICATION_CONFIDENCE='WINDOWS_PATH_AND_BASENAME'}
 elseif($result.EXECUTABLE_PATH_SAFE -like '%PROGRAM_FILES%\Google\Chrome\*' -or $result.EXECUTABLE_PATH_SAFE -like '%PROGRAM_FILES%\Microsoft\Edge\*'){$result.CLASSIFICATION_CONFIDENCE='BROWSER_PATH; TEST_VS_USER_OWNER_UNPROVEN'}
 elseif($name -in @('Code','Code - Insiders','cursor') -and $result.EXECUTABLE_PATH_SAFE){$result.PROCESS_CLASSIFICATION='OPTIONAL_DEVELOPER_TOOL';$result.CLASSIFICATION_CONFIDENCE='EXECUTABLE_BASENAME; PROJECT_RELEVANCE_REQUIRES_REVIEW'}
 # Generic node/powershell/electron do not prove owner. No performance decision uses these labels.
 $record=[pscustomobject]$result
 Assert-Ev14ProcessProvenance $record
 return $record
}

function Assert-Ev14ProcessProvenance {
 param($Record)
 $fields=@('PID','START_TIME_TICKS','NAME','PARENT_PID','PARENT_NAME','PARENT_START_TIME','EXECUTABLE_PATH_SAFE','EXECUTABLE_BASENAME','CREATION_TIME','ARCHITECTURE','CLASSIFICATION_SOURCE','PROCESS_CLASSIFICATION','CLASSIFICATION_CONFIDENCE','PROVENANCE_STATUS','REASON','SOURCE_SNAPSHOT','METADATA_QUERIED_AT')
 if($Record.PID -le 0 -or -not $Record.NAME -or $Record.SOURCE_SNAPSHOT -notin @('A','B') -or $Record.PROVENANCE_STATUS -notin @('KNOWN','PARTIAL','UNAVAILABLE')){throw 'PROVENANCE_SCHEMA_INVALID'}
 if($Record.PROCESS_CLASSIFICATION -notin @('NODUS_PRODUCT_PROCESS','NODUS_TEST_TOOLING','REQUIRED_RUNTIME','USER_WORKLOAD_CONTROLLABLE','OPTIONAL_DEVELOPER_TOOL','WINDOWS_SYSTEM_EXPECTED','SECURITY_SOFTWARE_EXPECTED','EPHEMERAL_BACKGROUND_PROCESS','UNKNOWN')){throw 'PROVENANCE_CLASS_INVALID'}
 if($Record.PROVENANCE_STATUS -ne 'KNOWN' -and -not $Record.REASON){throw 'PROVENANCE_UNAVAILABLE_REASON_REQUIRED'}
 if($Record.PROVENANCE_STATUS -eq 'KNOWN' -and (-not $Record.EXECUTABLE_PATH_SAFE -or -not $Record.PARENT_NAME -or -not $Record.CREATION_TIME)){throw 'PROVENANCE_KNOWN_INCOMPLETE'}
 foreach($p in $Record.PSObject.Properties){if($p.Name -notin $fields){throw 'PROVENANCE_UNSAFE_OR_UNKNOWN_FIELD'}}
 foreach($key in $fields){if(-not $Record.PSObject.Properties[$key]){throw 'PROVENANCE_FIELD_MISSING'}}
}

function Add-Ev14SnapshotProvenance {
 param([object[]]$Rows,$MetadataMap,[string]$Snapshot,[string]$Repo,[string]$ClassifierPattern,[int]$CollectorPid)
 $byId=@{};foreach($r in $MetadataMap.Rows){$byId[[string]$r.ProcessId]=$r}
 foreach($r in $Rows){if($r.Id -eq $CollectorPid -or $r.Name -notmatch $ClassifierPattern){continue};$metadata=$byId[[string]$r.Id]
  $p=New-Ev14ProcessProvenance -Identity $r -Metadata $metadata -Map $MetadataMap.Rows -Snapshot $Snapshot -QueriedAt $MetadataMap.QueriedAt -Repo $Repo -CollectorPid $CollectorPid -UnavailableReason $MetadataMap.Reason
  Assert-Ev14ProcessProvenance $p
  $r|Add-Member -NotePropertyName Provenance -NotePropertyValue $p
 }
 return ,$Rows
}

function Get-Ev14ChurnProvenance {
 param([object[]]$Before,[object[]]$After,$ProcessResult)
 $a=@{};$b=@{};foreach($r in $Before){$a[[string]$r.Id]=$r};foreach($r in $After){$b[[string]$r.Id]=$r}
 $events=@()
 foreach($c in $ProcessResult.classifications){$type=switch($c.status){'EXITED_DURING_SAMPLE'{'EXITED'}'STARTED_DURING_SAMPLE'{'STARTED'}'REPLACED_DURING_SAMPLE'{'REPLACED'}default{$null}}
  if(-not $type){continue};$key=[string]$c.id;$row=if($type -eq 'STARTED'){$b[$key]}else{$a[$key]}
  if(-not $row -or -not $row.PSObject.Properties['Provenance']){throw 'CHURN_SNAPSHOT_PROVENANCE_MISSING'}
  $p=$row.Provenance;$event=[ordered]@{EVENT_TYPE=$type};foreach($prop in $p.PSObject.Properties){$event[$prop.Name]=$prop.Value}
  if($type -eq 'REPLACED'){$event.REPLACEMENT_PROVENANCE=$b[$key].Provenance}
  $events+=[pscustomobject]$event
 }
 return ,$events
}

Export-ModuleMember -Function Get-Ev14SafeExecutablePath,Get-Ev14ProvenanceMap,New-Ev14ProcessProvenance,Add-Ev14SnapshotProvenance,Get-Ev14ChurnProvenance,Assert-Ev14ProcessProvenance
