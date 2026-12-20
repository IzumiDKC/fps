$ErrorActionPreference='Stop'
Push-Location -LiteralPath $PSScriptRoot
try{
 if([int](node -p "process.versions.node.split('.')[0]") -lt 24){throw 'Requires Node 24.12 or newer'}
 if(!(Test-Path -LiteralPath apps/server/.env.local)){Copy-Item -LiteralPath apps/server/.env.example -Destination apps/server/.env.local}
 pnpm.cmd install --frozen-lockfile
 if($LASTEXITCODE){throw 'Install failed'}
 pnpm.cmd build
 if($LASTEXITCODE -ne 0){throw "WebFPS failed ($LASTEXITCODE)"}
}finally{Pop-Location}
