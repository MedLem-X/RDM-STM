using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("SimulAPI")]
[assembly: AssemblyDescription("Simulateur pedagogique d'automates Zelio Logic - Proprietaire : Med Lemsyeh - https://www.joussour.ma")]
[assembly: AssemblyProduct("SimulAPI")]
[assembly: AssemblyCompany("Med Lemsyeh")]
[assembly: AssemblyCopyright("© 2026 Med Lemsyeh - https://www.joussour.ma")]
[assembly: AssemblyVersion("2.0.0.0")]
[assembly: AssemblyFileVersion("2.0.0.0")]

namespace SimulApi
{
    internal static class Program
    {
        private const string AppTitle = "SimulAPI";
        private const string VirtualHost = "simulapi.local";

        [STAThread]
        private static int Main(string[] args)
        {
            bool selftest = false;
            string screenshot = null;

            for (int i = 0; i < args.Length; i++)
            {
                string arg = args[i];
                if (string.Equals(arg, "--selftest", StringComparison.OrdinalIgnoreCase))
                {
                    selftest = true;
                }
                else if (string.Equals(arg, "--screenshot", StringComparison.OrdinalIgnoreCase))
                {
                    if (i + 1 < args.Length) screenshot = args[++i];
                }
                else if (arg.StartsWith("--screenshot=", StringComparison.OrdinalIgnoreCase))
                {
                    screenshot = arg.Substring("--screenshot=".Length).Trim('"');
                }
            }

            AppDomain.CurrentDomain.AssemblyResolve += ResolveManaged;

            try
            {
                Launch(selftest, screenshot);
                return Environment.ExitCode;
            }
            catch (Exception ex)
            {
                string log = Path.Combine(Path.GetTempPath(), "simulapi-error.log");
                try { File.WriteAllText(log, ex.ToString()); } catch { }
                try
                {
                    MessageBox.Show("Impossible de démarrer SimulAPI.\n\n" + ex.Message +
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

        private static void Launch(bool selftest, string screenshotPath)
        {
            string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            string appDir = Path.Combine(local, "SimulAPI", "app");
            string nativeDir = Path.Combine(local, "SimulAPI", "native");
            string dataDir = Path.Combine(local, "SimulAPI", "WebView2");

            ExtractAssets(appDir);
            string loader = ExtractResource("WebView2Loader.dll", Path.Combine(nativeDir, "WebView2Loader.dll"));
            LoadLibrary(loader);

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            // Fenêtre centrée et dimensionnée pour tenir dans l'écran, même en 1366x768.
            Rectangle work = Screen.PrimaryScreen.WorkingArea;
            int width = Math.Min(1440, (int)(work.Width * 0.92));
            int height = Math.Min(900, (int)(work.Height * 0.92));
            if (width > work.Width - 24) width = work.Width - 24;
            if (height > work.Height - 24) height = work.Height - 24;
            if (width < 900) width = Math.Min(900, work.Width);
            if (height < 600) height = Math.Min(600, work.Height);

            Form form = new Form();
            form.Text = AppTitle;
            form.StartPosition = FormStartPosition.CenterScreen;
            form.ClientSize = new Size(width, height);
            form.MinimumSize = new Size(900, 600);
            form.BackColor = Color.FromArgb(7, 13, 24);
            form.AutoScaleMode = AutoScaleMode.Dpi;
            try { form.Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }

            WebView2 view = new WebView2();
            view.Dock = DockStyle.Fill;
            form.Controls.Add(view);

            CoreWebView2 core = null;
            Timer watchdog = new Timer();
            watchdog.Interval = 40000;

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
                else if (e.KeyCode == Keys.F11)
                {
                    form.FormBorderStyle = form.FormBorderStyle == FormBorderStyle.None
                        ? FormBorderStyle.Sizable
                        : FormBorderStyle.None;
                    form.WindowState = form.FormBorderStyle == FormBorderStyle.None
                        ? FormWindowState.Maximized
                        : FormWindowState.Normal;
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
                            watchdog.Stop();
                            WriteSelfTest("TIMEOUT");
                            Environment.ExitCode = 2;
                            form.Close();
                        };
                        watchdog.Start();
                    }

                    CoreWebView2Environment environment = await CoreWebView2Environment.CreateAsync(null, dataDir, null);
                    await view.EnsureCoreWebView2Async(environment);
                    core = view.CoreWebView2;

                    core.SetVirtualHostNameToFolderMapping(VirtualHost, appDir, CoreWebView2HostResourceAccessKind.Allow);

                    core.NewWindowRequested += delegate(object sender, CoreWebView2NewWindowRequestedEventArgs e)
                    {
                        e.Handled = true;
                        try { Process.Start(new ProcessStartInfo(e.Uri) { UseShellExecute = true }); } catch { }
                    };

                    core.NavigationCompleted += async delegate(object sender, CoreWebView2NavigationCompletedEventArgs e)
                    {
                        if (!string.IsNullOrEmpty(screenshotPath) && e.IsSuccess)
                        {
                            try
                            {
                                await Task.Delay(700);
                                using (FileStream file = new FileStream(screenshotPath, FileMode.Create, FileAccess.Write, FileShare.Read))
                                {
                                    await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, file);
                                }
                                WriteSelfTestLine("SCREENSHOT=" + screenshotPath);
                            }
                            catch (Exception ex)
                            {
                                WriteSelfTestLine("SCREENSHOT_FAILED: " + ex.Message);
                            }
                        }

                        if (!selftest)
                        {
                            if (!string.IsNullOrEmpty(screenshotPath)) form.Close();
                            return;
                        }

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
                            string script = @"
(function () {
  function count(selector) { return document.querySelectorAll(selector).length; }
  var result = { title: document.title };
  result.version = (document.querySelector('.version') || {}).innerText || '';
  result.tabs = count('.tab');
  result.inputs = count('#input-grid .io-button');
  result.outputs = count('#output-list .io-output');
  result.memories = count('#memory-grid .memory-button');
  result.timers = count('#timer-list .timer-card');
  result.examples = (function () { var s = document.getElementById('example-select'); return s ? s.options.length - 1 : -1; })();
  result.exercises = count('.exercise-card');
  result.rungs = count('#rung-list .rung-card');
  result.svg = count('#ladder-container svg');
  result.impulse = !!document.getElementById('btn-impulse');
  result.parseOk = false;
  result.parsed = '';
  try {
    result.parsed = window.SimulAPI.Ladder.describe(window.SimulAPI.Ladder.parse('(I1.I2 + I3.I4).!Q1'));
    result.parseOk = result.parsed === '(((I1.I2)+(I3.I4)).!Q1)';
  } catch (err) { result.parsed = String(err); }
  var shell = document.querySelector('.app-shell');
  var rect = shell ? shell.getBoundingClientRect() : null;
  result.centered = !!rect && Math.abs((rect.left + rect.right) / 2 - window.innerWidth / 2) <= 90;
  result.noOverflow = !!rect && document.documentElement.scrollWidth <= window.innerWidth + 2 && rect.left >= -1 && rect.right <= window.innerWidth + 1;
  result.owner = 'Med Lemsyeh';
  result.website = 'https://www.joussour.ma';
  return result;
})();
";
                            string result = await view.ExecuteScriptAsync(script);
                            WriteSelfTest(result);

                            bool ok = result.IndexOf("\"parseOk\":true", StringComparison.Ordinal) >= 0
                                && result.IndexOf("\"noOverflow\":true", StringComparison.Ordinal) >= 0
                                && result.IndexOf("\"impulse\":true", StringComparison.Ordinal) >= 0
                                && result.IndexOf("\"examples\":8", StringComparison.Ordinal) >= 0
                                && result.IndexOf("\"tabs\":4", StringComparison.Ordinal) >= 0;

                            Environment.ExitCode = ok ? 0 : 4;
                        }
                        catch (Exception ex)
                        {
                            WriteSelfTest("SCRIPT_FAILED: " + ex.Message);
                            Environment.ExitCode = 5;
                        }

                        form.Close();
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
            ExtractResource("ladder.js", Path.Combine(directory, "js", "ladder.js"));
            ExtractResource("engine.js", Path.Combine(directory, "js", "engine.js"));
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
                File.WriteAllText(Path.Combine(Path.GetTempPath(), "simulapi-selftest.log"), content);
            }
            catch { }
        }

        private static void WriteSelfTestLine(string content)
        {
            try
            {
                File.AppendAllText(Path.Combine(Path.GetTempPath(), "simulapi-selftest.log"), Environment.NewLine + content);
            }
            catch { }
        }

        [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        private static extern IntPtr LoadLibrary(string fileName);
    }
}
