<#
  Detiene GearCore: cierra los procesos de Node que escuchan en los puertos
  3000 (frontend) y 3001 (backend). PostgreSQL sigue corriendo.

  Uso: doble clic en "Detener GearCore.bat"
#>
$detenidos = 0
foreach ($puerto in 3000, 3001) {
  $conexiones = Get-NetTCPConnection -State Listen -LocalPort $puerto -ErrorAction SilentlyContinue
  foreach ($idProceso in ($conexiones.OwningProcess | Select-Object -Unique)) {
    $proceso = Get-Process -Id $idProceso -ErrorAction SilentlyContinue
    # Solo Node: si otro programa usa el puerto, no se toca
    if ($proceso -and $proceso.ProcessName -eq 'node') {
      Stop-Process -Id $idProceso -Force
      $detenidos++
    }
  }
}
if ($detenidos -gt 0) { Write-Output 'GearCore detenido.' } else { Write-Output 'GearCore no estaba corriendo.' }
