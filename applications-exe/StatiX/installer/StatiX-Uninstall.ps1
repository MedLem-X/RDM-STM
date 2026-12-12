# StatiX — désinstallation propre.
$ErrorActionPreference = 'SilentlyContinue'

$TargetDir = Join-Path $env:LOCALAPPDATA 'StatiX'
$Desktop   = [Environment]::GetFolderPath('Desktop')
$Programs  = [Environment]::GetFolderPath('Programs')

Remove-Item -LiteralPath (Join-Path $Desktop 'StatiX.lnk') -Force
Remove-Item -LiteralPath (Join-Path $Programs 'StatiX') -Recurse -Force
Remove-Item -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\StatiX' -Recurse -Force
Remove-Item -LiteralPath $TargetDir -Recurse -Force

Write-Host "StatiX a ete desinstalle."
