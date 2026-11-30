<#
  Inicia GearCore en este PC (modo producción, sin ventanas de consola):
    1. Comprueba que PostgreSQL esté corriendo.
    2. Compila backend y frontend si falta (o siempre con -Compilar, tras actualizar el código).
    3. Levanta el backend (puerto 3001) y el frontend (puerto 3000) en segundo plano.
    4. Abre el navegador en http://localhost:3000.
  Los registros quedan en la carpeta logs\ del proyecto.

  Uso: doble clic en "Iniciar GearCore.bat"  (o: powershell -ExecutionPolicy Bypass -File scripts\iniciar.ps1 -Compilar)
#>
param([switch]$Compilar)

$ErrorActionPreference = 'Stop'
$raiz = Split-Path $PSScriptRoot -Parent
$back = Join-Path $raiz 'backend'
$front = Join-Path $raiz 'frontend'
$logs = Join-Path $raiz 'logs'
New-Item -ItemType Directory -Force -Path $logs | Out-Null

function Escuchando([int]$puerto) {
  [bool](Get-NetTCPConnection -State Listen -LocalPort $puerto -ErrorAction SilentlyContinue)
}

# 1. Base de datos
$pg = Get-Service 'postgresql*' -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $pg) { Write-Output 'No se encontró PostgreSQL instalado en este PC.'; exit 1 }
if ($pg.Status -ne 'Running') {
  Write-Output 'Iniciando PostgreSQL...'
  try { Start-Service $pg.Name } catch {
    Write-Output "No se pudo iniciar PostgreSQL ($($pg.Name)). Ábrelo como administrador desde Servicios de Windows."
    exit 1
  }
}

# 2. Compilar solo si hace falta
if ($Compilar -or -not (Test-Path (Join-Path $back 'dist\main.js'))) {
  Write-Output 'Compilando el backend (solo la primera vez o tras actualizar)...'
  Push-Location $back; & npm.cmd run build; $ok = $LASTEXITCODE -eq 0; Pop-Location
  if (-not $ok) { Write-Output 'Falló la compilación del backend.'; exit 1 }
}
if ($Compilar -or -not (Test-Path (Join-Path $front '.next\BUILD_ID'))) {
  Write-Output 'Compilando el frontend (puede tardar un par de minutos)...'
  Push-Location $front; & npm.cmd run build; $ok = $LASTEXITCODE -eq 0; Pop-Location
  if (-not $ok) { Write-Output 'Falló la compilación del frontend.'; exit 1 }
}

# 3. Levantar lo que no esté corriendo
if (-not (Escuchando 3001)) {
  Write-Output 'Iniciando el backend...'
  Start-Process -FilePath 'node' -ArgumentList 'dist/main.js' -WorkingDirectory $back -WindowStyle Hidden `
    -RedirectStandardOutput (Join-Path $logs 'backend.log') -RedirectStandardError (Join-Path $logs 'backend-errores.log')
}
if (-not (Escuchando 3000)) {
  Write-Output 'Iniciando el frontend...'
  Start-Process -FilePath 'node' -ArgumentList 'node_modules/next/dist/bin/next', 'start', '-p', '3000' -WorkingDirectory $front -WindowStyle Hidden `
    -RedirectStandardOutput (Join-Path $logs 'frontend.log') -RedirectStandardError (Join-Path $logs 'frontend-errores.log')
}

# 4. Esperar a que respondan (máximo 60 s) y abrir el navegador
for ($i = 0; $i -lt 60 -and -not ((Escuchando 3000) -and (Escuchando 3001)); $i++) { Start-Sleep -Seconds 1 }
if (-not ((Escuchando 3000) -and (Escuchando 3001))) {
  Write-Output "GearCore no respondió a tiempo. Revisa los registros en $logs"
  exit 1
}
Write-Output 'GearCore está listo en http://localhost:3000'
Start-Process 'http://localhost:3000'
