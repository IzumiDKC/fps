param([ValidateRange(1024,65535)][int]$Port=3100)
$ErrorActionPreference='Stop'
$file=Join-Path $PSScriptRoot ".runtime/server-$Port"
if(!(Test-Path -LiteralPath "$file.pid")){Write-Output 'No managed server';return}
$ownerId=[int](Get-Content -LiteralPath "$file.pid" -Raw)
$proc=Get-CimInstance Win32_Process -Filter "ProcessId=$ownerId"
if(!$proc -or $proc.Name -ne 'node.exe' -or $proc.CommandLine -notmatch 'apps/server/main\.ts'){throw 'Cannot verify owner'}
if(!(Get-NetTCPConnection -LocalPort $Port -OwningProcess $ownerId -State Listen -ErrorAction SilentlyContinue)){throw 'Cannot verify port'}
[IO.File]::WriteAllText("$file.stop",[string]$ownerId)
for($i=0;$i -lt 330;$i++){
 if(!(Test-Path -LiteralPath "$file.pid") -and !(Get-Process -Id $ownerId -ErrorAction SilentlyContinue)){Write-Output 'WebFPS stopped';return}
 Start-Sleep -Milliseconds 500
}
throw 'Server did not confirm shutdown'
