using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Microsoft.Win32;

namespace RdmStmInstaller
{
    internal static class InstallerCommon
    {
        public const string AppDisplayName = "RDM STM by M. Lemsyeh";
        public const string AppExeName = "RDM-STM.exe";
        public const string UninstallerExeName = "Desinstaller.exe";
        public const string DesktopShortcutName = "RDM STM by M. Lemsyeh.lnk";
        public const string StartMenuFolderName = "RDM STM by M. Lemsyeh";
        public const string UninstallShortcutName = "Désinstaller RDM STM.lnk";
        public const string UninstallKey = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\RDMSTM";
        public const string Version = "2.0.0";
        public const string Publisher = "Med Lemsyeh";
        public const string Website = "https://www.joussour.ma";

        public static string LastInstallDir;

        public static string DefaultInstallDir
        {
            get
            {
                return Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    Path.Combine("Programs", "RDM STM"));
            }
        }

        public static void Log(string message)
        {
            try
            {
                File.AppendAllText(
                    Path.Combine(Path.GetTempPath(), "rdm-stm-setup.log"),
                    DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + "  " + message + Environment.NewLine);
            }
            catch { }
        }

        public static void ExtractResource(string resourceName, string destination)
        {
            Assembly assembly = Assembly.GetExecutingAssembly();
            using (Stream stream = assembly.GetManifestResourceStream(resourceName))
            {
                if (stream == null) throw new InvalidOperationException("Ressource introuvable : " + resourceName);
                string parent = Path.GetDirectoryName(destination);
                if (!string.IsNullOrEmpty(parent)) Directory.CreateDirectory(parent);
                using (FileStream file = new FileStream(destination, FileMode.Create, FileAccess.Write, FileShare.Read))
                {
                    byte[] buffer = new byte[81920];
                    int read;
                    while ((read = stream.Read(buffer, 0, buffer.Length)) > 0)
                    {
                        file.Write(buffer, 0, read);
                    }
                }
            }
        }

        public static void CreateShortcut(string shortcutPath, string targetPath, string workingDirectory,
                                          string description, string iconLocation)
        {
            string parent = Path.GetDirectoryName(shortcutPath);
            if (!string.IsNullOrEmpty(parent)) Directory.CreateDirectory(parent);

            Type shellType = Type.GetTypeFromProgID("WScript.Shell");
            if (shellType == null) throw new InvalidOperationException("Le composant WScript.Shell est indisponible.");

            object shell = null;
            object shortcut = null;
            try
            {
                shell = Activator.CreateInstance(shellType);
                shortcut = shellType.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, shell,
                                                  new object[] { shortcutPath });
                Type shortcutType = shortcut.GetType();
                shortcutType.InvokeMember("TargetPath", BindingFlags.SetProperty, null, shortcut, new object[] { targetPath });
                shortcutType.InvokeMember("WorkingDirectory", BindingFlags.SetProperty, null, shortcut, new object[] { workingDirectory });
                shortcutType.InvokeMember("Description", BindingFlags.SetProperty, null, shortcut, new object[] { description });
                shortcutType.InvokeMember("IconLocation", BindingFlags.SetProperty, null, shortcut, new object[] { iconLocation });
                shortcutType.InvokeMember("Save", BindingFlags.InvokeMethod, null, shortcut, null);
            }
            finally
            {
                if (shortcut != null && Marshal.IsComObject(shortcut)) Marshal.ReleaseComObject(shortcut);
                if (shell != null && Marshal.IsComObject(shell)) Marshal.ReleaseComObject(shell);
            }
        }

        public static bool CloseRunningApp(bool silent)
        {
            Process[] processes = Process.GetProcessesByName("RDM-STM");
            if (processes.Length == 0) return true;

            if (!silent)
            {
                DialogResult answer = MessageBox.Show(
                    "RDM STM est actuellement ouvert.\n\nFermer l'application pour continuer ?",
                    AppDisplayName, MessageBoxButtons.YesNo, MessageBoxIcon.Question);
                if (answer != DialogResult.Yes) return false;
            }

            foreach (Process process in processes)
            {
                try { if (!process.HasExited) process.CloseMainWindow(); } catch { }
            }
            foreach (Process process in processes)
            {
                try { if (!process.WaitForExit(4000)) process.Kill(); } catch { }
            }
            return true;
        }

        public static string GetInstalledDir()
        {
            try
            {
                using (RegistryKey key = Registry.CurrentUser.OpenSubKey(UninstallKey))
                {
                    if (key != null)
                    {
                        object value = key.GetValue("InstallLocation");
                        if (value != null) return Convert.ToString(value);
                    }
                }
            }
            catch { }
            return null;
        }

        public static string Install(string installDir, bool desktopShortcut, bool startMenuShortcut, bool silent)
        {
            if (!CloseRunningApp(silent)) throw new OperationCanceledException("Installation annulée.");

            installDir = Path.GetFullPath(installDir);
            if (installDir.Length <= 3) throw new InvalidOperationException("Dossier d'installation invalide.");

            Directory.CreateDirectory(installDir);
            string appPath = Path.Combine(installDir, AppExeName);
            string uninstallerPath = Path.Combine(installDir, UninstallerExeName);

            Log("Installation dans " + installDir);
            ExtractResource(AppExeName, appPath);
            ExtractResource(UninstallerExeName, uninstallerPath);
            try { ExtractResource("README.md", Path.Combine(installDir, "README.md")); } catch { }

            string desktopLink = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), DesktopShortcutName);
            if (desktopShortcut)
            {
                CreateShortcut(desktopLink, appPath, installDir, AppDisplayName, appPath + ",0");
                Log("Raccourci Bureau créé.");
            }
            else
            {
                TryDeleteFile(desktopLink);
            }

            string startFolder = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.Programs), StartMenuFolderName);
            if (startMenuShortcut)
            {
                Directory.CreateDirectory(startFolder);
                CreateShortcut(Path.Combine(startFolder, DesktopShortcutName), appPath, installDir,
                               AppDisplayName, appPath + ",0");
                CreateShortcut(Path.Combine(startFolder, UninstallShortcutName), uninstallerPath, installDir,
                               "Désinstaller " + AppDisplayName, uninstallerPath + ",0");
                Log("Raccourcis du menu Démarrer créés.");
            }
            else
            {
                TryDeleteDirectory(startFolder);
            }

            long totalBytes = 0;
            try
            {
                foreach (string file in Directory.GetFiles(installDir))
                {
                    totalBytes += new FileInfo(file).Length;
                }
            }
            catch { }
            int estimatedKb = (int)Math.Max(1, totalBytes / 1024);

            using (RegistryKey key = Registry.CurrentUser.CreateSubKey(UninstallKey))
            {
                key.SetValue("DisplayName", AppDisplayName);
                key.SetValue("DisplayVersion", Version);
                key.SetValue("Publisher", Publisher);
                key.SetValue("DisplayIcon", appPath + ",0");
                key.SetValue("InstallLocation", installDir);
                key.SetValue("UninstallString", "\"" + uninstallerPath + "\"");
                key.SetValue("QuietUninstallString", "\"" + uninstallerPath + "\" /S");
                key.SetValue("URLInfoAbout", Website);
                key.SetValue("HelpLink", Website);
                key.SetValue("Comments", "Calculateur de Résistance des Matériaux pour le 2e Bac STM (Maroc)");
                key.SetValue("InstallDate", DateTime.Now.ToString("yyyyMMdd"));
                key.SetValue("EstimatedSize", estimatedKb, RegistryValueKind.DWord);
                key.SetValue("NoModify", 1, RegistryValueKind.DWord);
                key.SetValue("NoRepair", 1, RegistryValueKind.DWord);
            }

            Log("Installation terminée.");
            return installDir;
        }

        public static void StartApp(string installDir)
        {
            try
            {
                string appPath = Path.Combine(installDir, AppExeName);
                ProcessStartInfo info = new ProcessStartInfo(appPath);
                info.WorkingDirectory = installDir;
                info.UseShellExecute = true;
                Process.Start(info);
            }
            catch (Exception ex)
            {
                Log("Impossible de lancer l'application : " + ex.Message);
            }
        }

        public static void Uninstall(bool silent, bool removeUserData)
        {
            if (!CloseRunningApp(silent)) throw new OperationCanceledException("Désinstallation annulée.");

            string installDir = GetInstalledDir();
            if (string.IsNullOrEmpty(installDir)) installDir = Path.GetDirectoryName(Application.ExecutablePath);
            if (string.IsNullOrEmpty(installDir)) installDir = DefaultInstallDir;
            LastInstallDir = installDir;
            Log("Désinstallation depuis " + installDir);

            TryDeleteFile(Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), DesktopShortcutName));
            TryDeleteDirectory(Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.Programs), StartMenuFolderName));

            try { Registry.CurrentUser.DeleteSubKeyTree(UninstallKey, false); } catch { }

            string localData = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "RDMSTM");
            TryDeleteDirectory(Path.Combine(localData, "app"));
            TryDeleteDirectory(Path.Combine(localData, "native"));
            if (removeUserData) TryDeleteDirectory(localData);

            string self = Application.ExecutablePath;
            TryDeleteFile(Path.Combine(installDir, AppExeName));
            TryDeleteFile(Path.Combine(installDir, "README.md"));
            string uninstallerInDir = Path.Combine(installDir, UninstallerExeName);
            if (!PathsEqual(self, uninstallerInDir)) TryDeleteFile(uninstallerInDir);
            TryRemoveEmptyDir(installDir);
            Log("Désinstallation terminée.");
        }

        public static void ScheduleSelfDelete()
        {
            try
            {
                string self = Application.ExecutablePath;
                string installDir = LastInstallDir;
                if (string.IsNullOrEmpty(installDir)) installDir = Path.GetDirectoryName(self);

                string comspec = Environment.GetEnvironmentVariable("ComSpec");
                if (string.IsNullOrEmpty(comspec)) comspec = "cmd.exe";

                string command = "/c ping 127.0.0.1 -n 3 >nul & del /f /q \"" + self + "\"";
                string uninstallerInDir = Path.Combine(installDir, UninstallerExeName);
                if (!PathsEqual(self, uninstallerInDir))
                {
                    command += " & del /f /q \"" + uninstallerInDir + "\"";
                }
                command += " & rmdir \"" + installDir + "\"";

                ProcessStartInfo info = new ProcessStartInfo(comspec, command);
                info.CreateNoWindow = true;
                info.UseShellExecute = false;
                info.WindowStyle = ProcessWindowStyle.Hidden;
                info.WorkingDirectory = Path.GetTempPath();
                Process.Start(info);
            }
            catch (Exception ex)
            {
                Log("Suppression différée impossible : " + ex.Message);
            }
        }

        public static bool PathsEqual(string a, string b)
        {
            try
            {
                return string.Equals(Path.GetFullPath(a).TrimEnd('\\'), Path.GetFullPath(b).TrimEnd('\\'),
                                     StringComparison.OrdinalIgnoreCase);
            }
            catch
            {
                return false;
            }
        }

        public static void TryDeleteFile(string path)
        {
            try { if (File.Exists(path)) File.Delete(path); } catch { }
        }

        public static void TryDeleteDirectory(string path)
        {
            try { if (Directory.Exists(path)) Directory.Delete(path, true); } catch { }
        }

        public static void TryRemoveEmptyDir(string path)
        {
            try
            {
                if (Directory.Exists(path) && Directory.GetFileSystemEntries(path).Length == 0)
                {
                    Directory.Delete(path, false);
                }
            }
            catch { }
        }
    }
}
