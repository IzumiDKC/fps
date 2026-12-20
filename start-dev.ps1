param([ValidateRange(1024,65535)][int]$Port=3100)
$ErrorActionPreference='Stop'
Push-Location -LiteralPath $PSScriptRoot
try{
 $env:PORT=$Port
 pnpm.cmd dev
 if($LASTEXITCODE -ne 0){throw "WebFPS failed ($LASTEXITCODE)"}
}finally{Pop-Location}
