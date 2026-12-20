param([ValidateRange(1024,65535)][int]$Port=3100,[ValidatePattern('^(127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$')][string]$Bind='127.0.0.1')
$ErrorActionPreference='Stop'
Push-Location -LiteralPath $PSScriptRoot
try{
 if(!(Test-Path -LiteralPath 'apps/client/dist/index.html')){throw 'Run setup.ps1 first'}
 $env:PORT=$Port
 $env:WEBFPS_HOST=$Bind
 pnpm.cmd start
 if($LASTEXITCODE -ne 0){throw "WebFPS failed ($LASTEXITCODE)"}
}finally{Pop-Location}
