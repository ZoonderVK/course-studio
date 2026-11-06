$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
node scripts/init.mjs
if ($LASTEXITCODE -ne 0) { throw 'Configuration initialization failed' }
