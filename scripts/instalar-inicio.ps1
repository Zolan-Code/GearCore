<#
  Hace que GearCore se inicie solo al entrar a Windows: crea un acceso directo
  a "Iniciar GearCore.bat" en la carpeta Inicio del usuario actual.

  Uso:     powershell -ExecutionPolicy Bypass -File scripts\instalar-inicio.ps1
  Quitar:  powershell -ExecutionPolicy Bypass -File scripts\instalar-inicio.ps1 -Quitar
#>
param([switch]$Quitar)

$acceso = Join-Path ([Environment]::GetFolderPath('Startup')) 'GearCore.lnk'

if ($Quitar) {
  if (Test-Path $acceso) { Remove-Item $acceso -Force; Write-Output 'GearCore ya no se inicia solo con Windows.' }
  else { Write-Output 'No había inicio automático configurado.' }
  exit 0
}

$raiz = Split-Path $PSScriptRoot -Parent
$shell = New-Object -ComObject WScript.Shell
$lnk = $shell.CreateShortcut($acceso)
$lnk.TargetPath = Join-Path $raiz 'Iniciar GearCore.bat'
$lnk.WorkingDirectory = $raiz
$lnk.WindowStyle = 7  # minimizada
$lnk.Description = 'Inicia GearCore al entrar a Windows'
$lnk.Save()
Write-Output "Listo: GearCore se iniciará solo al entrar a Windows ($acceso)."
