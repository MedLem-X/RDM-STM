$src = "C:\Users\Med Lemsyeh\Documents\Projet par défaut\rdm-stm\build"
$dst = "C:\Users\Med Lemsyeh\Documents\Projet par défaut\SimulAPI\build"
$utf8 = New-Object System.Text.UTF8Encoding($true)

function Convert-File($name, $pairs) {
    $text = [System.IO.File]::ReadAllText((Join-Path $src $name), [System.Text.Encoding]::UTF8)
    foreach ($pair in $pairs) {
        $text = $text.Replace($pair[0], $pair[1])
    }
    [System.IO.File]::WriteAllText((Join-Path $dst $name), $text, $utf8)
}

$setupPairs = @(
    @("RDM STM by M. Lemsyeh", "SimulAPI"),
    @("RDM STM", "SimulAPI"),
    @("RdmStmInstaller", "SimulApiInstaller"),
    @("Installation de l'application — 2e Bac STM · Maroc", "Simulateur pédagogique d'automates Zelio Logic"),
    @("Version 1.0.0 · Med Lemsyeh", "Version 2.0.0 · Med Lemsyeh"),
    @("1.0.0.0", "2.0.0.0"),
    @("rdm-stm-setup.log", "simulapi-setup.log")
)

$commonPairs = @(
    @("RdmStmInstaller", "SimulApiInstaller"),
    @("RDM STM by M. Lemsyeh", "SimulAPI"),
    @("Désinstaller RDM STM.lnk", "Désinstaller SimulAPI.lnk"),
    @("RDM-STM.exe", "SimulAPI.exe"),
    @("Desinstaller.exe", "Desinstaller_SimulAPI.exe"),
    @("RDM STM.lnk", "SimulAPI.lnk"),
    @("RDM-STM", "SimulAPI"),
    @("RDM STM", "SimulAPI"),
    @("RDMSTM", "SimulAPI"),
    @("rdm-stm-setup.log", "simulapi-setup.log"),
    @('public const string Version = "1.0.0";', 'public const string Version = "2.0.0";'),
    @("Calculateur de Résistance des Matériaux pour le 2e Bac STM (Maroc)", "Simulateur pédagogique d'automates Zelio Logic (8 entrees / 4 sorties)")
)

$uninstallPairs = @(
    @("RDM STM by M. Lemsyeh", "SimulAPI"),
    @("RDM STM", "SimulAPI"),
    @("RdmStmInstaller", "SimulApiInstaller"),
    @("1.0.0.0", "2.0.0.0"),
    @("rdm-stm-setup.log", "simulapi-setup.log")
)

Convert-File "Setup.cs" $setupPairs
Convert-File "InstallerCommon.cs" $commonPairs
Convert-File "Uninstall.cs" $uninstallPairs

Write-Host "--- restes RDM ---"
Select-String -Path "$dst\Setup.cs", "$dst\InstallerCommon.cs", "$dst\Uninstall.cs" -Pattern "RDM|Bac STM|rdm" -CaseSensitive:$false |
    Select-Object Path, LineNumber, Line | Format-Table -AutoSize -Wrap

Write-Host "--- constantes ---"
Select-String -Path "$dst\InstallerCommon.cs" -Pattern "public const|Process.GetProcessesByName|Programs" |
    Select-Object LineNumber, Line | Format-Table -AutoSize -Wrap

Write-Host "--- textes ---"
Select-String -Path "$dst\Setup.cs", "$dst\Uninstall.cs" -Pattern "SimulAPI|2.0.0" |
    Select-Object Path, LineNumber, Line | Format-Table -AutoSize -Wrap
