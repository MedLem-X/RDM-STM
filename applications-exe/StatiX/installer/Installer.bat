@echo off
chcp 65001 >nul
title Installation de StatiX
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0StatiX-Setup.ps1"
echo.
pause
