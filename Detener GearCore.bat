@echo off
rem Detiene el backend y el frontend de GearCore (PostgreSQL sigue corriendo).
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\detener.ps1"
timeout /t 3 >nul
