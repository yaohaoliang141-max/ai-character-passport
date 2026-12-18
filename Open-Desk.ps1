param([switch]$CheckOnly)
$ErrorActionPreference = 'Stop'
$uri = 'http://127.0.0.1:3017'
function Get-Desk {
  try {
    $r = Invoke-WebRequest -UseBasicParsing -Uri $uri -TimeoutSec 2
    if ($r.Content -match 'CHARACTER PASSPORT') { return 'desk' }
    return 'other'
  } catch { return 'unreachable' }
}
if ($CheckOnly) { Get-Desk; exit 0 }
$state = Get-Desk
if ($state -eq 'other') { throw 'Port 3017 is occupied by another service.' }
if ($state -ne 'desk') {
  if (!(Test-Path -LiteralPath (Join-Path $PSScriptRoot '.next/BUILD_ID'))) {
    throw 'Run npm ci and npm run build from the project folder first.'
  }
  $node = (Get-Command node.exe).Source
  $log = Join-Path $PSScriptRoot 'qa'
  New-Item -Path $log -ItemType Directory -Force | Out-Null
  $env:NEXT_TELEMETRY_DISABLED = '1'
  $proc = Start-Process -FilePath $node -ArgumentList 'node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port','3017' -WorkingDirectory $PSScriptRoot -RedirectStandardOutput (Join-Path $log 'launcher.stdout.log') -RedirectStandardError (Join-Path $log 'launcher.stderr.log') -WindowStyle Hidden -PassThru
  for ($i=0; $i -lt 12; $i++) {
    if ((Get-Desk) -eq 'desk') { break }
    if ($proc.HasExited) { throw 'Local server did not start. See qa/launcher.stderr.log.' }
    Start-Sleep -Milliseconds 500
  }
  if ((Get-Desk) -ne 'desk') { throw 'Local server did not respond. See qa/launcher.stderr.log.' }
}
Start-Process $uri
