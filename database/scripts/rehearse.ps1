if($server -ne '.\SQLEXPRESS' -or $info.instance -ne 'SQLEXPRESS' -or $info.auth -ne 'SQL'){throw 'Only local SQL Express test sessions'}
$run=[guid]::NewGuid().ToString('N')
$source="WebFPS_Test_$run"
$copy="WebFPS_Clone_$run"
$dir=(Invoke-FpsSql master "SELECT SERVERPROPERTY('InstanceDefaultBackupPath') d").d
$bak=Join-Path (Resolve-Path -LiteralPath $dir).Path "fps-$run.bak"
if((Get-FpsDatabase $source) -or (Get-FpsDatabase $copy) -or (Test-Path -LiteralPath $bak)){throw 'Session collision'}
$owned=@{}
$issues=@()
Write-Output "SQL rehearsal $run source=$source clone=$copy file=$bak"
try{
 Invoke-FpsSql master "CREATE DATABASE [$source]"
 $owned[$source]=Get-FpsDatabase $source
 Initialize-FpsSchema $source
 Initialize-FpsSchema $source
 $nick=([string][char]0x110)+'i'+[char]0x1ec7+'n'
 $sample=@{id=[guid]::NewGuid();mode='FFA';arena='Dock';endedAt='2026-01-01T03:00:00.000+07:00';winner=$nick;red=0;blue=1;players=@(@{
 id=[guid]::NewGuid();nickname=$nick;kills=2;deaths=1;assists=1;headshots=1;team=1;weapons=@{'5'=2}
 })}
 $json=$sample | ConvertTo-Json -Depth 6 -Compress
 Write-FpsMatch $source $json
 Write-FpsMatch $source $json
 $sample.id=[guid]::NewGuid()
 $sample.players[0].weapons=@{bad=3}
 $rejected=$false
 try{Write-FpsMatch $source ($sample | ConvertTo-Json -Depth 6 -Compress)}catch{$rejected=$true}
 if(!$rejected){throw 'Invalid stats accepted'}
 Invoke-FpsSql $source "IF (SELECT COUNT(*) FROM dbo.Matches)<>1 OR NOT EXISTS(SELECT 1 FROM dbo.Players WHERE nickname=@n AND kills=2) OR
 (SELECT SUM(kills) FROM dbo.WeaponStats)<>2 OR NOT EXISTS(SELECT 1 FROM dbo.Matches WHERE DATEPART(TZOFFSET,endedAt)=420) THROW 51000,'Result or rollback mismatch',1;" @{n=$nick}
 $previousDb=$env:WEBFPS_SQL_DATABASE
 try{
  $env:WEBFPS_SQL_DATABASE=$source
  node "$root\tests\sql-retry.ts"
  if($LASTEXITCODE -ne 0){throw 'Outbox replay failed'}
 }finally{$env:WEBFPS_SQL_DATABASE=$previousDb}
 Invoke-FpsSql $source "IF (SELECT COUNT(*) FROM dbo.Matches)<>2 OR NOT EXISTS(SELECT 1 FROM dbo.Players WHERE nickname=@n AND kills=1 AND headshots=1) THROW 51000,'UTF8 ingestion failed',1;" @{n=('Vi'+[char]0x1ec7+'t')}
 Backup-FpsData $source $bak
 Restore-FpsData $copy $bak
 $owned[$copy]=Get-FpsDatabase $copy
 if(Compare-Object (Confirm-FpsData $source) (Confirm-FpsData $copy)){throw 'Mismatch'}
 Write-FpsMatch $copy $json
 if(Compare-Object (Get-FpsDigest $source) (Get-FpsDigest $copy)){throw 'Duplicate replay after restore'}
 Write-Output 'Verified migrations, duplicate, rollback, Unicode, offset, COPY_ONLY, VERIFYONLY, restore, CHECKDB and 8 table digests'
}finally{
 foreach($name in @($copy,$source)){
  try{
   $entry=$owned[$name]
   if($entry -and $name.EndsWith($run)){
    Invoke-FpsSql master "IF NOT EXISTS(SELECT 1 FROM sys.databases WHERE name=@n AND database_id=@i AND create_date=@d) OR EXISTS(SELECT 1 FROM sys.dm_exec_sessions WHERE database_id=@i) THROW 51000,'Identity or active use conflict',1; DROP DATABASE [$name];" @{n=$name;i=$entry.dbid;d=$entry.create_date}
   }
   if(Get-FpsDatabase $name){throw 'Still present'}
   Write-Output "Absent $name"
  }catch{$issues+="$name $_"}
 }
 try{
  if((Test-Path -LiteralPath $bak) -and (Split-Path -Leaf $bak) -eq "fps-$run.bak"){Remove-Item -LiteralPath $bak}
  if(Test-Path -LiteralPath $bak){throw 'Backup remains'}
  Write-Output "Absent $bak"
 }catch{$issues+="$bak $_"}
 if($issues.Count){throw ($issues -join ' / ')}
}
