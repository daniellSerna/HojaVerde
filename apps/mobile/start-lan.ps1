param(
  [switch]$Android,
  [switch]$BuildApk
)

$ErrorActionPreference = 'Stop'

$profile = Get-NetConnectionProfile |
  Where-Object {
    $_.IPv4Connectivity -in @('Internet', 'LocalNetwork', 'Subnet') -and
    $_.InterfaceAlias -notmatch 'VPN|Radmin|Virtual|Bluetooth|Loopback|TAP|WireGuard|Tailscale'
  } |
  Sort-Object @{
    Expression = {
      if ($_.InterfaceAlias -match 'Wi-Fi|WLAN') { 0 } else { 1 }
    }
  }, InterfaceIndex |
  Select-Object -First 1

if (-not $profile) {
  throw 'No active Wi-Fi or Ethernet network was found. Connect the computer to the same local network as the device and retry.'
}

$lanAddress = Get-NetIPAddress `
  -InterfaceIndex $profile.InterfaceIndex `
  -AddressFamily IPv4 `
  -AddressState Preferred |
  Where-Object {
    $_.IPAddress -match '^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)'
  } |
  Select-Object -First 1 -ExpandProperty IPAddress

if (-not $lanAddress) {
  throw "No private IPv4 address was found on $($profile.InterfaceAlias)."
}

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$apiAddress = "http://${lanAddress}:3000"
$apiProbeUrl = "${apiAddress}/menu/public"
$apiListener = Get-NetTCPConnection `
  -LocalPort 3000 `
  -State Listen `
  -ErrorAction SilentlyContinue |
  Select-Object -First 1
$apiProcess = $null

if (-not $apiListener) {
  if (-not (Test-NetConnection -ComputerName 127.0.0.1 -Port 5432 -InformationLevel Quiet)) {
    throw 'PostgreSQL no esta aceptando conexiones en 127.0.0.1:5432. Inicia el servicio PostgreSQL y vuelve a intentarlo.'
  }

  $apiOutput = Join-Path $env:TEMP 'hojaverde-api-startup.log'
  $apiError = Join-Path $env:TEMP 'hojaverde-api-startup-error.log'
  Remove-Item -LiteralPath $apiOutput, $apiError -Force -ErrorAction SilentlyContinue

  $apiProcess = Start-Process `
    -FilePath $env:ComSpec `
    -ArgumentList @('/d', '/c', 'npm.cmd run start:dev') `
    -WorkingDirectory (Join-Path $repoRoot 'apps\api') `
    -PassThru `
    -WindowStyle Hidden `
    -RedirectStandardOutput $apiOutput `
    -RedirectStandardError $apiError
  Write-Host "Iniciando API y conexion a PostgreSQL (PID $($apiProcess.Id))..."
}

$apiReady = $false
$deadline = (Get-Date).AddSeconds(120)
do {
  try {
    $menu = Invoke-RestMethod -Uri $apiProbeUrl -TimeoutSec 3
    if ($menu -is [array]) {
      $apiReady = $true
      break
    }
  } catch {
    if ($apiProcess -and $apiProcess.HasExited) {
      break
    }
    Start-Sleep -Seconds 2
  }
} while ((Get-Date) -lt $deadline)

if (-not $apiReady) {
  $details = @()
  foreach ($logPath in @($apiOutput, $apiError)) {
    if ($logPath -and (Test-Path -LiteralPath $logPath)) {
      $details += Get-Content -LiteralPath $logPath -Tail 25
    }
  }
  $detailText = ''
  if ($details.Count) {
    $detailText = [Environment]::NewLine + ($details -join [Environment]::NewLine)
  }
  throw ('La API no respondio con el menu de PostgreSQL en 120 segundos. Revisa la conexion y las credenciales de la base de datos.{0}' -f $detailText)
}

$env:REACT_NATIVE_PACKAGER_HOSTNAME = $lanAddress
$env:EXPO_PUBLIC_API_URL = $apiAddress
Set-Location $PSScriptRoot
Write-Host ('API PostgreSQL: {0}, platos disponibles: {1}' -f $apiAddress, $menu.Count)

if ($BuildApk) {
  Set-Location $PSScriptRoot
  Write-Host "Actualizando EXPO_PUBLIC_API_URL solo en el entorno EAS preview..."
  & npx.cmd --yes eas-cli@latest env:set `
    --environment preview `
    --name EXPO_PUBLIC_API_URL `
    --value $apiAddress `
    --visibility plaintext `
    --non-interactive
  if ($LASTEXITCODE -ne 0) {
    throw 'No se pudo actualizar la URL LAN en el entorno EAS preview.'
  }

  & npx.cmd --yes eas-cli@latest build `
    --profile preview-lan `
    --platform android `
    --non-interactive `
    --wait
  exit $LASTEXITCODE
}

Write-Host ('Expo Go URL: exp://{0}:8081' -f $lanAddress)
if ($Android) {
  & npm.cmd run android -- --host lan
} else {
  & npm.cmd run start -- --host lan
}

exit $LASTEXITCODE
