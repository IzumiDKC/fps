param(
 [Parameter(Mandatory,Position=0)][ValidateSet('secret','check','status','init','migrate','backup','restore','export','import','compare','verify','migration-test','record')][string]$Action,
 [string]$File, [ValidatePattern('^WebFPS_Clone_[a-zA-Z0-9_]{1,64}$')][string]$Target
)
$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot\..\..").Path
$local="$root\apps\server\.env.local"
if(Test-Path -LiteralPath $local){
 foreach($line in Get-Content -LiteralPath $local -Encoding UTF8){
  if($line -match '^([A-Z_]+)=(.*)$' -and ![Environment]::GetEnvironmentVariable($Matches[1])){
   [Environment]::SetEnvironmentVariable($Matches[1],$Matches[2])
  }
 }
}
$path="$root\.runtime\sql.dpapi"
if($Action -eq 'secret'){
 $value=Read-Host 'SQL password (Windows DPAPI)' -AsSecureString
 try {
  if(!$value.Length){throw 'Empty secret'}
  [void][IO.Directory]::CreateDirectory("$root\.runtime")
  ConvertFrom-SecureString -SecureString $value | Set-Content -LiteralPath $path -NoNewline -Encoding ASCII
 } finally {$value.Dispose()}
 exit 0
}
$server=$env:WEBFPS_SQL_SERVER
$db=$env:WEBFPS_SQL_DATABASE
if(!$server -or !$env:WEBFPS_SQL_USER -or $db -notmatch '^WebFPS(?:_[a-z0-9_]{1,64})?$'){throw 'Check apps/server/.env.local'}
$cs=[System.Data.SqlClient.SqlConnectionStringBuilder]::new()
$cs['Data Source']=$server
$cs['Connect Timeout']=6
$cs['Encrypt']=$true
$cs['TrustServerCertificate']=($env:WEBFPS_SQL_TRUST_LOCAL -eq '1' -and $server -eq '.\SQLEXPRESS')
$cs['Pooling']=$false
$cs['Application Name']='WebFPS'
if($env:WEBFPS_SQL_PASSWORD){$pwdSql=ConvertTo-SecureString -String $env:WEBFPS_SQL_PASSWORD -AsPlainText -Force}
elseif(Test-Path -LiteralPath $path){$pwdSql=Get-Content -LiteralPath $path -Raw | ConvertTo-SecureString}
else {throw 'Use pnpm db:secret locally'}
$pwdSql.MakeReadOnly()
$cred=[System.Data.SqlClient.SqlCredential]::new($env:WEBFPS_SQL_USER,$pwdSql)
function Invoke-FpsSql([string]$catalog,[string]$sql,[hashtable]$bindings=@{}){
 $cs['Initial Catalog']=$catalog
 $conn=[System.Data.SqlClient.SqlConnection]::new($cs.ConnectionString,$cred)
 try {
  $conn.Open()
  $command=$conn.CreateCommand()
  try{
   $command.CommandText=$sql
   $command.CommandTimeout=120
   foreach($key in $bindings.Keys){[void]$command.Parameters.AddWithValue("@$key",$bindings[$key])}
   $adapter=[System.Data.SqlClient.SqlDataAdapter]::new($command)
   try{$rows=[Data.DataTable]::new(); [void]$adapter.Fill($rows); $rows.Rows}finally{$adapter.Dispose()}
  }finally{$command.Dispose()}
 }finally{$conn.Dispose()}
}
function Get-FpsDatabase($name){Invoke-FpsSql master 'SELECT database_id AS dbid,create_date FROM sys.databases WHERE name=@name' @{name=$name}}
function Initialize-FpsSchema($name){
 Invoke-FpsSql $name "IF OBJECT_ID('dbo.SchemaVersions') IS NULL CREATE TABLE dbo.SchemaVersions(version int PRIMARY KEY,digest char(64) NOT NULL,applied datetime2 DEFAULT SYSUTCDATETIME());"
 $i=0
 foreach($migration in Get-ChildItem -LiteralPath "$root\database\migrations" -Filter '*.sql' | Sort-Object Name){
  $i++
  if([int]($migration.BaseName.Split('_')[0]) -ne $i){throw 'Migration order'}
  $digest=(Get-FileHash -LiteralPath $migration.FullName -Algorithm SHA256).Hash
  $sql=Get-Content -Raw -Encoding UTF8 -LiteralPath $migration.FullName
  Invoke-FpsSql $name "SET XACT_ABORT ON; BEGIN TRAN;
   IF NOT EXISTS(SELECT 1 FROM dbo.SchemaVersions WITH(UPDLOCK,HOLDLOCK) WHERE version=@v)
   BEGIN
    EXEC sp_executesql @ddl;
    INSERT dbo.SchemaVersions(version,digest) VALUES(@v,@digest);
   END
   ELSE IF EXISTS(SELECT 1 FROM dbo.SchemaVersions WHERE version=@v AND digest<>@digest)
    THROW 51000,'Applied migration was modified',1;
   COMMIT;" @{v=$i;ddl=$sql;digest=$digest}
 }
}
function Get-FpsDigest($name){
 $tables=@{Players='id';Identities='provider,subjectId';Matches='id';Results='matchId,player';WeaponStats='player,weapon';Bans='id';AdminAudit='id';SchemaVersions='version'}
 foreach($t in $tables.Keys | Sort-Object){
  $row=Invoke-FpsSql $name "SELECT COUNT_BIG(*) n,CONVERT(varchar(64),HASHBYTES('SHA2_256',(SELECT * FROM dbo.[$t] ORDER BY $($tables[$t]) FOR JSON PATH, INCLUDE_NULL_VALUES)),2) h FROM dbo.[$t]"
  "$t $($row.n) $($row.h)"
 }
}
function Confirm-FpsData($name){
 Invoke-FpsSql $name "DBCC CHECKDB WITH NO_INFOMSGS, ALL_ERRORMSGS; IF EXISTS(SELECT 1 FROM sys.foreign_keys WHERE is_disabled=1 OR is_not_trusted=1) THROW 51000,'Bad FK',1;"
 Get-FpsDigest $name
}
function Backup-FpsData($name,$bak){
 if(!$bak -or ![IO.Path]::IsPathRooted($bak) -or $bak -notmatch '\.bak$'){throw 'Use -File absolute.bak'}
 if($server -eq '.\SQLEXPRESS' -and (Test-Path -LiteralPath $bak)){throw 'Choose a new backup filename'}
 $existing=Invoke-FpsSql master "EXEC master.dbo.xp_fileexist @f" @{f=$bak}
 if($existing[0]){throw 'Backup file exists on server'}
 Invoke-FpsSql master "BACKUP DATABASE [$name] TO DISK=@f WITH COPY_ONLY,CHECKSUM,NOINIT; RESTORE VERIFYONLY FROM DISK=@f WITH CHECKSUM;" @{f=$bak}
}
function Restore-FpsData($name,$bak){
 if(!$bak -or !$name -or $name -eq $db -or (Get-FpsDatabase $name)){throw 'Require -File and a NEW -Target WebFPS_Clone_<id>'}
 $files=@(Invoke-FpsSql master 'RESTORE FILELISTONLY FROM DISK=@f' @{f=$bak})
 if($files.Count -ne 2 -or $files[0].Type -ne 'D' -or $files[1].Type -ne 'L'){throw 'Expected one data and one log file'}
 $dir=Invoke-FpsSql master "SELECT SERVERPROPERTY('InstanceDefaultDataPath') d, SERVERPROPERTY('InstanceDefaultLogPath') l"
 Invoke-FpsSql master "RESTORE VERIFYONLY FROM DISK=@f WITH CHECKSUM;
 RESTORE DATABASE [$name] FROM DISK=@f WITH CHECKSUM,MOVE @data TO @mdf,MOVE @log TO @ldf;" @{
 f=$bak;data=$files[0].LogicalName;log=$files[1].LogicalName;mdf="$($dir.d)$name.mdf";ldf="$($dir.l)$name.ldf"}
}
function Write-FpsMatch($name,$json){
 Invoke-FpsSql $name (Get-Content -Raw -Encoding UTF8 "$PSScriptRoot\result.sql") @{payload=$json}
}
try{
 $info=Invoke-FpsSql master "SELECT SERVERPROPERTY('ProductVersion') product,SERVERPROPERTY('InstanceName') instance,
 CONNECTIONPROPERTY('net_transport') protocol,CONNECTIONPROPERTY('auth_scheme') auth,
 IS_SRVROLEMEMBER('sysadmin') isAdmin,HAS_PERMS_BY_NAME(NULL,NULL,'CREATE ANY DATABASE') mayCreate,DB_ID(@db) appId" @{db=$db}
 switch($Action){
  'check' {$info | Format-List product,instance,protocol,auth,isAdmin,mayCreate,appId}
  'init' {if(!(Get-FpsDatabase $db)){Invoke-FpsSql master "CREATE DATABASE [$db]"}}
  'status' {Invoke-FpsSql $db 'SELECT * FROM dbo.SchemaVersions ORDER BY version' | Format-Table version,digest,applied}
  'migrate' {Initialize-FpsSchema $db}
  'verify' {Confirm-FpsData $db}
  {$_ -in 'backup','export'} {Backup-FpsData $db $File}
  {$_ -in 'restore','import'} {Restore-FpsData $Target $File; Confirm-FpsData $Target}
  'compare' {if(!$Target -or (Compare-Object (Get-FpsDigest $db) (Get-FpsDigest $Target))){throw 'Digest mismatch or missing -Target'}}
  'record' {[Console]::InputEncoding=[Text.UTF8Encoding]::new(); Write-FpsMatch $db ([Console]::In.ReadToEnd())}
  'migration-test' { . "$PSScriptRoot\rehearse.ps1" }
 }
}finally{$pwdSql.Dispose()}
