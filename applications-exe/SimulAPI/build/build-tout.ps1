# =====================================================================
#  SimulAPI 2.0 - recompilation des trois executables Windows
#  Usage : powershell -ExecutionPolicy Bypass -File build\build-tout.ps1
# =====================================================================

$ErrorActionPreference = "Stop"

$BuildDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$Root     = Split-Path -Parent $BuildDir
$WebDir   = Join-Path $Root "2-Version-Web"
$PortDir  = Join-Path $Root "1-Version-Portable"
$SetupDir = Join-Path $Root "3-Version-Installable"
$Csc      = "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"

if (-not (Test-Path $Csc)) { throw "Compilateur introuvable : $Csc" }
if (-not (Test-Path $WebDir)) { throw "Dossier web introuvable : $WebDir" }
if (-not (Test-Path (Join-Path $BuildDir "app.ico"))) { throw "Icone introuvable : build\app.ico" }

New-Item -ItemType Directory -Force -Path $PortDir, $SetupDir | Out-Null

$Common = @(
    "/nologo", "/target:winexe", "/platform:x64", "/optimize+", "/codepage:65001",
    "/win32icon:$BuildDir\app.ico",
    "/win32manifest:$BuildDir\app.manifest",
    "/reference:System.dll", "/reference:System.Core.dll",
    "/reference:System.Drawing.dll", "/reference:System.Windows.Forms.dll"
)

function Invoke-Csc([string[]] $Arguments) {
    & $Csc @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Echec de compilation (code $LASTEXITCODE)" }
}

# ---------------------------------------------------------------------
# 1. Version portable : SimulAPI.exe
# ---------------------------------------------------------------------
Write-Host "[1/3] Compilation de la version portable..."
$PortableExe = Join-Path $PortDir "SimulAPI.exe"
$PortableArgs = $Common + @(
    "/out:$PortableExe",
    "/reference:$BuildDir\webview2\lib\net462\Microsoft.Web.WebView2.Core.dll",
    "/reference:$BuildDir\webview2\lib\net462\Microsoft.Web.WebView2.WinForms.dll",
    "/resource:$WebDir\index.html,index.html",
    "/resource:$WebDir\css\styles.css,styles.css",
    "/resource:$WebDir\js\data.js,data.js",
    "/resource:$WebDir\js\ladder.js,ladder.js",
    "/resource:$WebDir\js\engine.js,engine.js",
    "/resource:$WebDir\js\app.js,app.js",
    "/resource:$BuildDir\webview2\lib\net462\Microsoft.Web.WebView2.Core.dll,Microsoft.Web.WebView2.Core.dll",
    "/resource:$BuildDir\webview2\lib\net462\Microsoft.Web.WebView2.WinForms.dll,Microsoft.Web.WebView2.WinForms.dll",
    "/resource:$BuildDir\webview2\runtimes\win-x64\native\WebView2Loader.dll,WebView2Loader.dll",
    "$BuildDir\App.cs"
)
Invoke-Csc $PortableArgs
Write-Host "      OK -> $PortableExe"

# ---------------------------------------------------------------------
# 2. Desinstallateur : build\Desinstaller.exe
# ---------------------------------------------------------------------
Write-Host "[2/3] Compilation du desinstallateur..."
$UninstallerExe = Join-Path $BuildDir "Desinstaller.exe"
$UninstallerArgs = $Common + @(
    "/out:$UninstallerExe",
    "/resource:$BuildDir\app.ico,app.ico",
    "$BuildDir\Uninstall.cs",
    "$BuildDir\InstallerCommon.cs"
)
Invoke-Csc $UninstallerArgs
Write-Host "      OK -> $UninstallerExe"

# ---------------------------------------------------------------------
# 3. Installateur : 3-Version-Installable\Installer_SimulAPI.exe
# ---------------------------------------------------------------------
Write-Host "[3/3] Compilation de l'installateur..."
$SetupExe = Join-Path $SetupDir "Installer_SimulAPI.exe"
$SetupArgs = $Common + @(
    "/out:$SetupExe",
    "/resource:$PortableExe,SimulAPI.exe",
    "/resource:$UninstallerExe,Desinstaller_SimulAPI.exe",
    "/resource:$BuildDir\app.ico,app.ico",
    "/resource:$Root\README.md,README.md",
    "$BuildDir\Setup.cs",
    "$BuildDir\InstallerCommon.cs"
)
Invoke-Csc $SetupArgs
Write-Host "      OK -> $SetupExe"

# ---------------------------------------------------------------------
# 4. Copie du paquet de distribution a la racine (compatibilite)
# ---------------------------------------------------------------------
Write-Host "[4/4] Mise a jour du paquet racine..."
Copy-Item -Force $PortableExe    (Join-Path $Root "SimulAPI.exe")
Copy-Item -Force $SetupExe       (Join-Path $Root "Installer_SimulAPI.exe")
Copy-Item -Force $UninstallerExe (Join-Path $Root "Desinstaller_SimulAPI.exe")
Write-Host "      OK -> SimulAPI.exe, Installer_SimulAPI.exe, Desinstaller_SimulAPI.exe"

Write-Host ""
Write-Host "Compilation terminee."
Get-Item $PortableExe, $SetupExe, $UninstallerExe |
    Select-Object Name, @{ n = "Ko"; e = { [math]::Round($_.Length / 1KB, 1) } } |
    Format-Table -AutoSize
