@echo off
chcp 65001 >nul
title Desinstallation de StatiX
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0StatiX-Uninstall.ps1"
echo.
pause
