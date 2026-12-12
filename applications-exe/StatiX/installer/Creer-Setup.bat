@echo off
chcp 65001 >nul
title Fabriquer StatiX-Setup.exe
cd /d "%~dp0"

echo recherche de NSIS ...
set "MAKENSIS="
if exist "%ProgramFiles(x86)%\NSIS\makensis.exe" set "MAKENSIS=%ProgramFiles(x86)%\NSIS\makensis.exe"
if not defined MAKENSIS if exist "%ProgramFiles%\NSIS\makensis.exe" set "MAKENSIS=%ProgramFiles%\NSIS\makensis.exe"
if not defined MAKENSIS if exist "%ProgramFiles(x86)%\NSIS\Bin\makensis.exe" set "MAKENSIS=%ProgramFiles(x86)%\NSIS\Bin\makensis.exe"
if not defined MAKENSIS if exist "%ProgramFiles%\NSIS\Bin\makensis.exe" set "MAKENSIS=%ProgramFiles%\NSIS\Bin\makensis.exe"

if not defined MAKENSIS (
  echo.
  echo NSIS n'a pas ete trouve sur cet ordinateur.
  echo Installez NSIS depuis https://nsis.sourceforge.io/Download
  echo puis double-cliquez a nouveau sur ce fichier.
  echo.
  pause
  exit /b 1
)

echo NSIS trouve : %MAKENSIS%
echo Compilation en cours ...
"%MAKENSIS%" /V2 "installer.nsi"

if errorlevel 1 (
  echo.
  echo La compilation a echoue. Regardez le message ci-dessus.
) else (
  echo.
  echo C'est pret : StatiX-Setup.exe se trouve dans ce dossier.
  echo Vous pouvez le distribuer ou l'installer.
)
echo.
pause
