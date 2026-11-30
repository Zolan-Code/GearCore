<#
  Programa el respaldo diario de GearCore como tarea de Windows.

  Crea (o reemplaza) la tarea "GearCore - Respaldo diario", que corre respaldo.ps1
  todos los días a la hora indicada. Si el PC estaba apagado a esa hora, la tarea
  corre en cuanto se encienda.

  Uso:
    powershell -ExecutionPolicy Bypass -File backend\scripts\programar-respaldo.ps1
    powershell -ExecutionPolicy Bypass -File backend\scripts\programar-respaldo.ps1 -Hora "20:30" -CopiaExtra "D:\Respaldos"

  Para quitarla:  Unregister-ScheduledTask -TaskName "GearCore - Respaldo diario"
#>
param(
  [string]$Hora = '21:00',
  [string]$CopiaExtra = ''
)

$ErrorActionPreference = 'Stop'

$script = Join-Path $PSScriptRoot 'respaldo.ps1'
$argumentos = "-NoProfile -ExecutionPolicy Bypass -File `"$script`""
if ($CopiaExtra) { $argumentos += " -CopiaExtra `"$CopiaExtra`"" }

$accion = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument $argumentos
$disparador = New-ScheduledTaskTrigger -Daily -At $Hora
$opciones = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 30)

Register-ScheduledTask -TaskName 'GearCore - Respaldo diario' -Action $accion -Trigger $disparador -Settings $opciones `
  -Description 'Respaldo diario de la base de datos de GearCore' -Force | Out-Null

Write-Output "Listo: respaldo diario a las $Hora."
