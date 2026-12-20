$ErrorActionPreference='Stop'
Push-Location -LiteralPath $PSScriptRoot
try{
 pnpm.cmd cleanup:test
 if($LASTEXITCODE -ne 0){throw "WebFPS failed ($LASTEXITCODE)"}
}finally{Pop-Location}
