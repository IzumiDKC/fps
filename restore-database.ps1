param([Parameter(Mandatory)][ValidateNotNullOrEmpty()][string]$File,[Parameter(Mandatory)][ValidatePattern('^WebFPS_Clone_[a-zA-Z0-9_]{1,64}$')][string]$Target)
$ErrorActionPreference='Stop'
Push-Location -LiteralPath $PSScriptRoot
try{
 pnpm.cmd db:restore -File $File -Target $Target
 if($LASTEXITCODE -ne 0){throw "WebFPS failed ($LASTEXITCODE)"}
}finally{Pop-Location}
