# =====================================================================
#  RDM STM by M. Lemsyeh - recompilation des trois executables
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

New-Item -ItemType Directory -Force -Path $PortDir, $SetupDir | Out-Null

$Common = @(
    "/nologo", "/target:winexe", "/platform:x64", "/optimize+", "/codepage:65001",
    "/win32icon:$BuildDir\app.ico",
    "/win32manifest:$BuildDir\app.manifest"
)

function Invoke-Csc([string[]] $Arguments) {
    & $Csc @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Echec de compilation (code $LASTEXITCODE)" }
}

# ---------------------------------------------------------------------
# 1. Version portable : RDM-STM.exe
# ---------------------------------------------------------------------
Write-Host "[1/3] Compilation de la version portable..."
$PortableExe = Join-Path $PortDir "RDM-STM.exe"
$PortableArgs = $Common + @(
    "/out:$PortableExe",
    "/reference:System.dll", "/reference:System.Core.dll",
    "/reference:System.Drawing.dll", "/reference:System.Windows.Forms.dll",
    "/reference:$BuildDir\webview2\lib\net462\Microsoft.Web.WebView2.Core.dll",
    "/reference:$BuildDir\webview2\lib\net462\Microsoft.Web.WebView2.WinForms.dll",
    "/resource:$WebDir\index.html,index.html",
    "/resource:$WebDir\css\styles.css,styles.css",
    "/resource:$WebDir\js\data.js,data.js",
    "/resource:$WebDir\js\calc.js,calc.js",
    "/resource:$WebDir\js\draw.js,draw.js",
    "/resource:$WebDir\js\views.js,views.js",
    "/resource:$WebDir\js\results.js,results.js",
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
    "/reference:System.dll", "/reference:System.Core.dll",
    "/reference:System.Drawing.dll", "/reference:System.Windows.Forms.dll",
    "/resource:$BuildDir\app.ico,app.ico",
    "$BuildDir\Uninstall.cs",
    "$BuildDir\InstallerCommon.cs"
)
Invoke-Csc $UninstallerArgs
Write-Host "      OK -> $UninstallerExe"

# ---------------------------------------------------------------------
# 3. Installateur : RDM-STM-Setup.exe
# ---------------------------------------------------------------------
Write-Host "[3/3] Compilation de l'installateur..."
$SetupExe = Join-Path $SetupDir "RDM-STM-Setup.exe"
$SetupArgs = $Common + @(
    "/out:$SetupExe",
    "/reference:System.dll", "/reference:System.Core.dll",
    "/reference:System.Drawing.dll", "/reference:System.Windows.Forms.dll",
    "/resource:$PortableExe,RDM-STM.exe",
    "/resource:$UninstallerExe,Desinstaller.exe",
    "/resource:$BuildDir\app.ico,app.ico",
    "/resource:$Root\README.md,README.md",
    "$BuildDir\Setup.cs",
    "$BuildDir\InstallerCommon.cs"
)
Invoke-Csc $SetupArgs
Write-Host "      OK -> $SetupExe"

Write-Host ""
Write-Host "Compilation terminee."
Get-Item $PortableExe, $SetupExe |
    Select-Object Name, @{ n = "Ko"; e = { [math]::Round($_.Length / 1KB, 1) } } |
    Format-Table -AutoSize
