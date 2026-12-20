param([Parameter(Mandatory)][ValidateNotNullOrEmpty()][string]$File)
$ErrorActionPreference='Stop'
Push-Location -LiteralPath $PSScriptRoot
try{
 pnpm.cmd db:backup -File $File
 if($LASTEXITCODE -ne 0){throw "WebFPS failed ($LASTEXITCODE)"}
}finally{Pop-Location}
