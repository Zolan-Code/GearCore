<#
  Restaura un respaldo de GearCore sobre la base configurada en backend/.env.

  ATENCIÓN: reemplaza los datos actuales de la base por los del respaldo.
  Antes de hacerlo pide escribir RESTAURAR para confirmar.

  Uso:
    powershell -ExecutionPolicy Bypass -File backend\scripts\restaurar.ps1 -Archivo "C:\...\gearcore-2026-11-30_2100.dump"
#>
param(
  [Parameter(Mandatory = $true)][string]$Archivo
)

$ErrorActionPreference = 'Stop'

if (-not (Test-Path $Archivo)) { Write-Output "No existe el archivo $Archivo"; exit 1 }

$envPath = Join-Path $PSScriptRoot '..\.env'
$lineaUrl = Get-Content $envPath | Where-Object { $_ -match '^\s*DATABASE_URL\s*=' } | Select-Object -First 1
if (-not $lineaUrl) { Write-Output 'No hay DATABASE_URL en backend/.env'; exit 1 }
$url = (($lineaUrl -replace '^\s*DATABASE_URL\s*=\s*', '').Trim().Trim('"').Trim("'")).Split('?')[0]
$baseDestino = ([uri]$url).AbsolutePath.TrimStart('/')
$hostDestino = ([uri]$url).Host

$pgRestore = (Get-Command pg_restore -ErrorAction SilentlyContinue).Source
if (-not $pgRestore) {
  $pgRestore = Get-ChildItem 'C:\Program Files\PostgreSQL\*\bin\pg_restore.exe' -ErrorAction SilentlyContinue |
    Sort-Object { [int]$_.Directory.Parent.Name } -Descending | Select-Object -First 1 -ExpandProperty FullName
}
if (-not $pgRestore) { Write-Output 'No se encontró pg_restore (¿PostgreSQL instalado?)'; exit 1 }

Write-Output ''
Write-Output "Se van a REEMPLAZAR los datos de la base '$baseDestino' en '$hostDestino'"
Write-Output "con el respaldo: $([IO.Path]::GetFileName($Archivo))"
Write-Output 'Lo que se haya registrado después de ese respaldo se perderá.'
$respuesta = Read-Host 'Escribe RESTAURAR para continuar'
if ($respuesta -ne 'RESTAURAR') { Write-Output 'Cancelado. No se cambió nada.'; exit 0 }

& $pgRestore --dbname=$url --clean --if-exists --no-owner --single-transaction $Archivo
if ($LASTEXITCODE -ne 0) { Write-Output "pg_restore terminó con errores (código $LASTEXITCODE)."; exit 1 }
Write-Output 'Restauración terminada.'
