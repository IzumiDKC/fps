$ErrorActionPreference='Stop'
Push-Location -LiteralPath $PSScriptRoot
try{
 pnpm.cmd verify
 if($LASTEXITCODE -ne 0){throw "WebFPS failed ($LASTEXITCODE)"}
}finally{Pop-Location}
