<#
  Respaldo de la base de datos de GearCore.

  Genera una copia completa (formato de pg_dump, comprimida) con fecha y hora,
  conserva las últimas N y, si se indica, copia la más reciente a otra carpeta
  (por ejemplo OneDrive o un pendrive) para tener una copia fuera del PC.

  La conexión se toma de DATABASE_URL en backend/.env; la contraseña no se muestra.

  Uso:
    powershell -ExecutionPolicy Bypass -File backend\scripts\respaldo.ps1
    powershell -ExecutionPolicy Bypass -File backend\scripts\respaldo.ps1 -CopiaExtra "D:\Respaldos"
#>
param(
  [string]$Destino = (Join-Path $env:USERPROFILE 'Documents\GearCore-respaldos'),
  [int]$Conservar = 14,
  [string]$CopiaExtra = ''
)

$ErrorActionPreference = 'Stop'

function Escribir-Registro([string]$texto) {
  $linea = "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')  $texto"
  Write-Output $linea
  Add-Content -Path (Join-Path $Destino 'respaldo.log') -Value $linea -Encoding utf8
}

New-Item -ItemType Directory -Force -Path $Destino | Out-Null

# 1. Conexión desde backend/.env (sin los parámetros ?schema=... que pg_dump no acepta)
$envPath = Join-Path $PSScriptRoot '..\.env'
$lineaUrl = Get-Content $envPath | Where-Object { $_ -match '^\s*DATABASE_URL\s*=' } | Select-Object -First 1
if (-not $lineaUrl) { Escribir-Registro 'ERROR: no hay DATABASE_URL en backend/.env'; exit 1 }
$url = ($lineaUrl -replace '^\s*DATABASE_URL\s*=\s*', '').Trim().Trim('"').Trim("'")
$url = $url.Split('?')[0]

# 2. pg_dump: el del PATH o la versión más nueva instalada
$pgDump = (Get-Command pg_dump -ErrorAction SilentlyContinue).Source
if (-not $pgDump) {
  $pgDump = Get-ChildItem 'C:\Program Files\PostgreSQL\*\bin\pg_dump.exe' -ErrorAction SilentlyContinue |
    Sort-Object { [int]$_.Directory.Parent.Name } -Descending | Select-Object -First 1 -ExpandProperty FullName
}
if (-not $pgDump) { Escribir-Registro 'ERROR: no se encontró pg_dump (¿PostgreSQL instalado?)'; exit 1 }

# 3. Respaldo
$archivo = Join-Path $Destino ("gearcore-{0}.dump" -f (Get-Date -Format 'yyyy-MM-dd_HHmm'))
& $pgDump --dbname=$url --format=custom --no-owner --file=$archivo
if ($LASTEXITCODE -ne 0 -or -not (Test-Path $archivo) -or (Get-Item $archivo).Length -eq 0) {
  Escribir-Registro "ERROR: pg_dump falló (código $LASTEXITCODE)"
  if (Test-Path $archivo) { Remove-Item $archivo -Force }
  exit 1
}
$kb = [math]::Round((Get-Item $archivo).Length / 1KB)
Escribir-Registro "OK: $([IO.Path]::GetFileName($archivo)) ($kb KB)"

# 4. Copia fuera del PC (opcional)
if ($CopiaExtra) {
  try {
    New-Item -ItemType Directory -Force -Path $CopiaExtra | Out-Null
    Copy-Item $archivo -Destination $CopiaExtra -Force
    Escribir-Registro "Copia extra en $CopiaExtra"
  } catch {
    Escribir-Registro "AVISO: no se pudo copiar a $CopiaExtra ($($_.Exception.Message))"
  }
}

# 5. Conservar solo las últimas N copias locales
$viejos = Get-ChildItem $Destino -Filter 'gearcore-*.dump' | Sort-Object LastWriteTime -Descending | Select-Object -Skip $Conservar
foreach ($v in $viejos) { Remove-Item $v.FullName -Force; Escribir-Registro "Borrado respaldo antiguo $($v.Name)" }
