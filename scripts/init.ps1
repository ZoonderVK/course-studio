$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
if (-not (Test-Path '.env')) {
  $b=New-Object byte[] 24
  $rng=[Security.Cryptography.RandomNumberGenerator]::Create()
  $rng.GetBytes($b)
  $rng.Dispose()
  $secret=-join ($b|ForEach-Object {$_.ToString('x2')})
  $text=[IO.File]::ReadAllText((Join-Path $PWD '.env.example')) -replace '(?m)^SETUP_TOKEN=\r?$',"SETUP_TOKEN=$secret"
  [IO.File]::WriteAllText((Join-Path $PWD '.env'),$text,(New-Object Text.UTF8Encoding($false)))
}
