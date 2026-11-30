@echo off
rem Inicia GearCore (base de datos, backend y frontend) y abre el navegador.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\iniciar.ps1" %*
if errorlevel 1 pause
