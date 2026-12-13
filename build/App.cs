using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("RDM STM by M. Lemsyeh")]
[assembly: AssemblyDescription("Propriétaire : Med Lemsyeh - Calculateur de Résistance des Matériaux pour le 2e Bac STM (Maroc) - https://www.joussour.ma")]
[assembly: AssemblyProduct("RDM STM by M. Lemsyeh")]
[assembly: AssemblyCompany("Med Lemsyeh")]
[assembly: AssemblyCopyright("© 2026 Med Lemsyeh - https://www.joussour.ma")]
[assembly: AssemblyVersion("2.0.0.0")]
[assembly: AssemblyFileVersion("2.0.0.0")]

namespace RdmStm
{
    internal static class Program
    {
        private const string AppTitle = "RDM STM by M. Lemsyeh";
        private const string VirtualHost = "rdmstm.local";

        [STAThread]
        private static int Main(string[] args)
        {
            bool selftest = false;
            for (int i = 0; i < args.Length; i++)
            {
                if (string.Equals(args[i], "--selftest", StringComparison.OrdinalIgnoreCase)) selftest = true;
            }

            AppDomain.CurrentDomain.AssemblyResolve += ResolveManaged;

            try
            {
                Launch(selftest);
                return Environment.ExitCode;
            }
            catch (Exception ex)
            {
                string log = Path.Combine(Path.GetTempPath(), "rdm-stm-error.log");
                try { File.WriteAllText(log, ex.ToString()); } catch { }
                try
                {
                    MessageBox.Show("Impossible de démarrer RDM STM.\n\n" + ex.Message +
                        "\n\nDétail : " + log, AppTitle, MessageBoxButtons.OK, MessageBoxIcon.Error);
                }
                catch { }
                return 1;
            }
        }

        private static Assembly ResolveManaged(object sender, ResolveEventArgs args)
        {
            string resourceName = new AssemblyName(args.Name).Name + ".dll";
            Assembly current = Assembly.GetExecutingAssembly();
            using (Stream stream = current.GetManifestResourceStream(resourceName))
            {
                if (stream == null) return null;
                byte[] buffer = new byte[stream.Length];
                int offset = 0;
                while (offset < buffer.Length)
                {
                    int read = stream.Read(buffer, offset, buffer.Length - offset);
                    if (read <= 0) break;
                    offset += read;
                }
                return Assembly.Load(buffer);
            }
        }

        private static void Launch(bool selftest)
        {
            string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            string appDir = Path.Combine(local, "RDMSTM", "app");
            string nativeDir = Path.Combine(local, "RDMSTM", "native");
            string dataDir = Path.Combine(local, "RDMSTM", "WebView2");

            ExtractAssets(appDir);
            string loader = ExtractResource("WebView2Loader.dll", Path.Combine(nativeDir, "WebView2Loader.dll"));
            LoadLibrary(loader);

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            Form form = new Form();
            form.Text = AppTitle;

            /* Fenêtre dimensionnée pour tenir dans le bureau, puis centrée dans sa zone de travail. */
            Rectangle workArea = Screen.PrimaryScreen != null
                ? Screen.PrimaryScreen.WorkingArea
                : new Rectangle(0, 0, 1440, 900);
            int windowWidth = Math.Min(1440, Math.Max(900, workArea.Width - 60));
            int windowHeight = Math.Min(900, Math.Max(560, workArea.Height - 60));
            form.ClientSize = new Size(windowWidth, windowHeight);
            form.MinimumSize = new Size(Math.Min(980, workArea.Width), Math.Min(640, workArea.Height));
            form.StartPosition = FormStartPosition.Manual;
            form.Load += delegate
            {
                int left = workArea.Left + Math.Max(0, (workArea.Width - form.Width) / 2);
                int top = workArea.Top + Math.Max(0, (workArea.Height - form.Height) / 2);
                form.Location = new Point(left, top);
            };
            form.BackColor = Color.FromArgb(7, 13, 24);
            try { form.Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }

            WebView2 view = new WebView2();
            view.Dock = DockStyle.Fill;
            form.Controls.Add(view);

            CoreWebView2 core = null;
            Timer watchdog = new Timer();
            watchdog.Interval = 30000;
            Timer quitWatchdog = new Timer();
            quitWatchdog.Interval = 5000;

            form.KeyPreview = true;
            form.KeyDown += delegate(object sender, KeyEventArgs e)
            {
                if (e.Control && e.KeyCode == Keys.Q)
                {
                    form.Close();
                    e.Handled = true;
                    return;
                }
                if (core == null) return;
                if (e.KeyCode == Keys.F5)
                {
                    core.Reload();
                    e.Handled = true;
                }
                else if (e.Control && e.KeyCode == Keys.P)
                {
                    core.ExecuteScriptAsync("window.print()");
                    e.Handled = true;
                }
            };

            form.Shown += async delegate
            {
                try
                {
                    if (selftest)
                    {
                        watchdog.Tick += delegate
                        {
                            WriteSelfTest("TIMEOUT");
                            Environment.ExitCode = 2;
                            form.Close();
                        };
                        watchdog.Start();
                    }

                    CoreWebView2Environment environment = await CoreWebView2Environment.CreateAsync(null, dataDir, null);
                    await view.EnsureCoreWebView2Async(environment);
                    core = view.CoreWebView2;

                    /* Clic droit désactivé : aucun menu contextuel du navigateur. */
                    core.Settings.AreDefaultContextMenusEnabled = false;

                    core.SetVirtualHostNameToFolderMapping(VirtualHost, appDir, CoreWebView2HostResourceAccessKind.Allow);

                    core.NewWindowRequested += delegate(object sender, CoreWebView2NewWindowRequestedEventArgs e)
                    {
                        e.Handled = true;
                        try { Process.Start(new ProcessStartInfo(e.Uri) { UseShellExecute = true }); } catch { }
                    };

                    core.WebMessageReceived += delegate(object sender, CoreWebView2WebMessageReceivedEventArgs e)
                    {
                        string message = null;
                        try { message = e.WebMessageAsJson; } catch { }
                        if (message != null && message.IndexOf("quit", StringComparison.OrdinalIgnoreCase) >= 0)
                        {
                            quitWatchdog.Stop();
                            form.Close();
                        }
                    };

                    core.NavigationCompleted += async delegate(object sender, CoreWebView2NavigationCompletedEventArgs e)
                    {
                        if (!selftest) return;
                        watchdog.Stop();
                        if (!e.IsSuccess)
                        {
                            WriteSelfTest("NAVIGATION_FAILED: " + e.WebErrorStatus.ToString());
                            Environment.ExitCode = 3;
                            form.Close();
                            return;
                        }
                        try
                        {
                            string script =
                                "JSON.stringify({" +
                                "title:document.title," +
                                "tabs:document.querySelectorAll('.tab').length," +
                                "inputs:document.querySelectorAll('#traction-inputs input, #traction-inputs select').length," +
                                "result:((document.querySelector('#traction-results')||{}).innerText||'')," +
                                "svg:document.querySelectorAll('#traction-viz svg').length," +
                                "owner:((document.querySelector('[data-panel=\"infos\"] .owner-name')||{}).innerText||'')," +
                                "desc:((document.querySelector('[data-panel=\"infos\"] .owner-desc')||{}).innerText||'')," +
                                "quit:!!document.getElementById('btn-quit')," +
                                "href:((document.querySelector('a.owner-link')||{}).href||'')" +
                                "})";
                            string result = await view.ExecuteScriptAsync(script);
                            WriteSelfTest(result);
                            Environment.ExitCode = 0;
                        }
                        catch (Exception ex)
                        {
                            WriteSelfTest("SCRIPT_FAILED: " + ex.Message);
                            Environment.ExitCode = 4;
                            form.Close();
                            return;
                        }

                        // Test de bout en bout du bouton Quitter (message JS -> hôte).
                        quitWatchdog.Tick += delegate
                        {
                            quitWatchdog.Stop();
                            WriteSelfTest("QUIT_FAILED");
                            Environment.ExitCode = 6;
                            form.Close();
                        };
                        quitWatchdog.Start();
                        try
                        {
                            view.ExecuteScriptAsync("(function(){var b=document.getElementById('btn-quit');if(!b)return 'missing';b.click();return 'clicked';})()");
                        }
                        catch (Exception ex)
                        {
                            quitWatchdog.Stop();
                            WriteSelfTest("QUIT_SCRIPT_FAILED: " + ex.Message);
                            Environment.ExitCode = 6;
                            form.Close();
                        }
                    };

                    core.Navigate("https://" + VirtualHost + "/index.html");
                }
                catch (Exception ex)
                {
                    watchdog.Stop();
                    if (selftest)
                    {
                        WriteSelfTest("INIT_FAILED: " + ex.Message);
                        Environment.ExitCode = 5;
                        form.Close();
                        return;
                    }

                    DialogResult answer = MessageBox.Show(
                        "Le moteur d'affichage WebView2 (Microsoft Edge) n'a pas pu démarrer.\n\n" + ex.Message +
                        "\n\nVoulez-vous ouvrir la version navigateur ?",
                        AppTitle, MessageBoxButtons.YesNo, MessageBoxIcon.Warning);
                    if (answer == DialogResult.Yes)
                    {
                        try
                        {
                            Process.Start(new ProcessStartInfo(Path.Combine(appDir, "index.html")) { UseShellExecute = true });
                        }
                        catch { }
                    }
                    form.Close();
                }
            };

            Application.Run(form);
        }

        private static void ExtractAssets(string directory)
        {
            Directory.CreateDirectory(directory);
            Directory.CreateDirectory(Path.Combine(directory, "css"));
            Directory.CreateDirectory(Path.Combine(directory, "js"));

            ExtractResource("index.html", Path.Combine(directory, "index.html"));
            ExtractResource("styles.css", Path.Combine(directory, "css", "styles.css"));
            ExtractResource("data.js", Path.Combine(directory, "js", "data.js"));
            ExtractResource("calc.js", Path.Combine(directory, "js", "calc.js"));
            ExtractResource("draw.js", Path.Combine(directory, "js", "draw.js"));
            ExtractResource("views.js", Path.Combine(directory, "js", "views.js"));
            ExtractResource("results.js", Path.Combine(directory, "js", "results.js"));
            ExtractResource("app.js", Path.Combine(directory, "js", "app.js"));
        }

        private static string ExtractResource(string resourceName, string destination)
        {
            Assembly current = Assembly.GetExecutingAssembly();
            using (Stream stream = current.GetManifestResourceStream(resourceName))
            {
                if (stream == null) throw new InvalidOperationException("Ressource introuvable : " + resourceName);
                string parent = Path.GetDirectoryName(destination);
                if (!string.IsNullOrEmpty(parent)) Directory.CreateDirectory(parent);
                using (FileStream file = new FileStream(destination, FileMode.Create, FileAccess.Write, FileShare.Read))
                {
                    byte[] buffer = new byte[81920];
                    int read;
                    while ((read = stream.Read(buffer, 0, buffer.Length)) > 0) file.Write(buffer, 0, read);
                }
            }
            return destination;
        }

        private static void WriteSelfTest(string content)
        {
            try
            {
                File.WriteAllText(Path.Combine(Path.GetTempPath(), "rdm-stm-selftest.log"), content);
            }
            catch { }
        }

        [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        private static extern IntPtr LoadLibrary(string fileName);
    }
}
