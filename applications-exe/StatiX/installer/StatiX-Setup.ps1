# StatiX — installation simple, sans droits administrateur.
$ErrorActionPreference = 'Stop'

$App        = 'StatiX'
$Source     = Join-Path $PSScriptRoot 'StatiX.exe'
$TargetDir  = Join-Path $env:LOCALAPPDATA $App
$Desktop    = [Environment]::GetFolderPath('Desktop')
$Programs   = [Environment]::GetFolderPath('Programs')
$StartDir   = Join-Path $Programs $App
$Uninstall  = Join-Path $TargetDir 'StatiX-Uninstall.ps1'
$Exe        = Join-Path $TargetDir 'StatiX.exe'

if (-not (Test-Path -LiteralPath $Source)) {
    throw "StatiX.exe est introuvable dans ce dossier : $Source"
}

Write-Host "Installation de StatiX dans $TargetDir ..."

New-Item -ItemType Directory -Force -Path $TargetDir | Out-Null
New-Item -ItemType Directory -Force -Path $StartDir   | Out-Null
Copy-Item -LiteralPath $Source -Destination $Exe -Force
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'StatiX-Uninstall.ps1') -Destination $Uninstall -Force

# Raccourcis Bureau et menu Démarrer.
$shell = New-Object -ComObject WScript.Shell
foreach ($lnk in @((Join-Path $Desktop 'StatiX.lnk'), (Join-Path $StartDir 'StatiX.lnk'))) {
    $s = $shell.CreateShortcut($lnk)
    $s.TargetPath       = $Exe
    $s.WorkingDirectory = $TargetDir
    $s.IconLocation     = $Exe
    $s.Description      = 'StatiX — apprendre la statique'
    $s.Save()
}

# Inscription dans « Paramètres > Applications » pour une désinstallation propre.
$key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\StatiX'
New-Item -Path $key -Force | Out-Null
Set-ItemProperty -Path $key -Name DisplayName    -Value 'StatiX by Med Lemsyeh'
Set-ItemProperty -Path $key -Name DisplayVersion -Value '1.0.0'
Set-ItemProperty -Path $key -Name Publisher      -Value 'Med Lemsyeh'
Set-ItemProperty -Path $key -Name DisplayIcon    -Value $Exe
Set-ItemProperty -Path $key -Name InstallLocation -Value $TargetDir
Set-ItemProperty -Path $key -Name UninstallString -Value "powershell.exe -NoProfile -ExecutionPolicy Bypass -File `"$Uninstall`""

Write-Host "Termine : StatiX est installe. Un raccourci est sur le Bureau."
