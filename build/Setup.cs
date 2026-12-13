using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Reflection;
using System.Windows.Forms;

[assembly: AssemblyTitle("RDM STM by M. Lemsyeh - Installation")]
[assembly: AssemblyDescription("Programme d'installation de RDM STM by M. Lemsyeh - Propriétaire : Med Lemsyeh - https://www.joussour.ma")]
[assembly: AssemblyProduct("RDM STM by M. Lemsyeh")]
[assembly: AssemblyCompany("Med Lemsyeh")]
[assembly: AssemblyCopyright("© 2026 Med Lemsyeh - https://www.joussour.ma")]
[assembly: AssemblyVersion("2.0.0.0")]
[assembly: AssemblyFileVersion("2.0.0.0")]

namespace RdmStmInstaller
{
    internal static class Program
    {
        [STAThread]
        private static int Main(string[] args)
        {
            bool silent = false;
            bool desktop = true;
            bool startMenu = true;
            bool launch = false;
            string installDir = InstallerCommon.DefaultInstallDir;

            for (int i = 0; i < args.Length; i++)
            {
                string arg = args[i];
                if (arg == "/S" || arg == "--silent" || arg == "/silent")
                {
                    silent = true;
                }
                else if (arg.StartsWith("/DIR=", StringComparison.OrdinalIgnoreCase))
                {
                    installDir = arg.Substring(5).Trim('"');
                }
                else if (arg == "/NODESKTOP")
                {
                    desktop = false;
                }
                else if (arg == "/NOSTARTMENU")
                {
                    startMenu = false;
                }
                else if (arg == "/LAUNCH")
                {
                    launch = true;
                }
            }

            if (silent)
            {
                try
                {
                    string dir = InstallerCommon.Install(installDir, desktop, startMenu, true);
                    if (launch) InstallerCommon.StartApp(dir);
                    return 0;
                }
                catch (Exception ex)
                {
                    InstallerCommon.Log("ECHEC INSTALLATION SILENCIEUSE : " + ex);
                    return 1;
                }
            }

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            using (SetupForm form = new SetupForm(installDir, desktop, startMenu, launch))
            {
                Application.Run(form);
                return form.ExitCode;
            }
        }
    }

    internal sealed class SetupForm : Form
    {
        private static readonly Color Bg = Color.FromArgb(7, 13, 24);
        private static readonly Color Surface = Color.FromArgb(15, 26, 43);
        private static readonly Color TextColor = Color.FromArgb(226, 232, 240);
        private static readonly Color Muted = Color.FromArgb(148, 163, 184);
        private static readonly Color Primary = Color.FromArgb(37, 99, 235);
        private static readonly Color PrimaryHover = Color.FromArgb(59, 130, 246);
        private static readonly Color Secondary = Color.FromArgb(30, 41, 59);
        private static readonly Color SecondaryHover = Color.FromArgb(51, 65, 85);

        private readonly Icon _appIcon;
        private readonly bool _launchAfter;
        private readonly TextBox _txtDir;
        private readonly CheckBox _chkDesktop;
        private readonly CheckBox _chkStartMenu;
        private readonly CheckBox _chkLaunch;
        private readonly Button _btnInstall;
        private readonly Button _btnCancel;
        private readonly Button _btnBrowse;
        private readonly ProgressBar _progress;
        private readonly Label _status;
        private readonly Panel _pageOptions;
        private readonly Panel _pageDone;
        private readonly Label _lblDonePath;
        private readonly Label _lblDoneNote;
        private string _installedDir;
        private bool _busy;

        public int ExitCode;

        public SetupForm(string installDir, bool desktop, bool startMenu, bool launch)
        {
            _launchAfter = launch;
            _appIcon = LoadAppIcon();

            Text = "Installation de RDM STM by M. Lemsyeh";
            ClientSize = new Size(660, 520);
            StartPosition = FormStartPosition.CenterScreen;
            FormBorderStyle = FormBorderStyle.FixedDialog;
            MaximizeBox = false;
            MinimizeBox = false;
            ControlBox = false;
            BackColor = Bg;
            ForeColor = TextColor;
            Font = new Font("Segoe UI", 9f);
            AutoScaleDimensions = new SizeF(96f, 96f);
            AutoScaleMode = AutoScaleMode.Dpi;
            if (_appIcon != null) Icon = _appIcon;

            Panel header = new Panel();
            header.Dock = DockStyle.Top;
            header.Height = 132;
            header.Paint += OnHeaderPaint;
            Controls.Add(header);

            _pageOptions = new Panel();
            _pageOptions.Dock = DockStyle.Fill;
            _pageOptions.BackColor = Bg;
            Controls.Add(_pageOptions);

            Panel card = new Panel();
            card.Bounds = new Rectangle(26, 18, 608, 252);
            card.BackColor = Surface;
            _pageOptions.Controls.Add(card);

            Label lblDir = MakeLabel("Dossier d'installation", 8.5f, FontStyle.Bold, Muted,
                                     new Rectangle(18, 16, 300, 20));
            card.Controls.Add(lblDir);

            _txtDir = new TextBox();
            _txtDir.Bounds = new Rectangle(18, 40, 474, 26);
            _txtDir.BackColor = Color.FromArgb(7, 13, 24);
            _txtDir.ForeColor = TextColor;
            _txtDir.BorderStyle = BorderStyle.FixedSingle;
            _txtDir.Font = new Font("Segoe UI", 9.5f);
            _txtDir.Text = installDir;
            card.Controls.Add(_txtDir);

            _btnBrowse = MakeButton("Parcourir…", false, 502, 39, 84, 29);
            _btnBrowse.Click += OnBrowse;
            card.Controls.Add(_btnBrowse);

            _chkDesktop = MakeCheckBox("Créer un raccourci sur le Bureau", 18, 84, desktop);
            _chkStartMenu = MakeCheckBox("Créer un raccourci dans le menu Démarrer", 18, 114, startMenu);
            _chkLaunch = MakeCheckBox("Lancer RDM STM après l'installation", 18, 144, launch);
            card.Controls.Add(_chkDesktop);
            card.Controls.Add(_chkStartMenu);
            card.Controls.Add(_chkLaunch);

            Label lblNote = MakeLabel(
                "Installation pour l'utilisateur courant — aucune autorisation administrateur requise.\n" +
                "L'application pourra être désinstallée depuis les Paramètres de Windows.",
                8.5f, FontStyle.Regular, Muted, new Rectangle(18, 186, 570, 44));
            card.Controls.Add(lblNote);

            _progress = new ProgressBar();
            _progress.Bounds = new Rectangle(26, 284, 608, 6);
            _progress.Minimum = 0;
            _progress.Maximum = 100;
            _progress.Visible = false;
            _pageOptions.Controls.Add(_progress);

            _status = MakeLabel("", 8.5f, FontStyle.Regular, Color.FromArgb(147, 197, 253),
                                new Rectangle(26, 294, 608, 20));
            _pageOptions.Controls.Add(_status);

            _btnInstall = MakeButton("Installer", true, 438, 330, 96, 38);
            _btnInstall.Click += OnInstall;
            _pageOptions.Controls.Add(_btnInstall);

            _btnCancel = MakeButton("Annuler", false, 544, 330, 90, 38);
            _btnCancel.Click += delegate { ExitCode = 2; Close(); };
            _pageOptions.Controls.Add(_btnCancel);

            _pageDone = new Panel();
            _pageDone.Dock = DockStyle.Fill;
            _pageDone.BackColor = Bg;
            _pageDone.Visible = false;
            Controls.Add(_pageDone);

            Panel successIcon = new Panel();
            successIcon.Bounds = new Rectangle(26, 40, 64, 64);
            successIcon.BackColor = Bg;
            successIcon.Paint += OnSuccessIconPaint;
            _pageDone.Controls.Add(successIcon);

            Label lblDoneTitle = MakeLabel("Installation terminée", 17f, FontStyle.Bold, TextColor,
                                           new Rectangle(108, 40, 500, 32));
            _pageDone.Controls.Add(lblDoneTitle);

            Label lblDoneText = MakeLabel("RDM STM by M. Lemsyeh a été installé avec succès.",
                                          10f, FontStyle.Regular, TextColor,
                                          new Rectangle(110, 78, 500, 24));
            _pageDone.Controls.Add(lblDoneText);

            _lblDonePath = MakeLabel("", 8.5f, FontStyle.Regular, Muted,
                                     new Rectangle(110, 104, 500, 24));
            _pageDone.Controls.Add(_lblDonePath);

            _lblDoneNote = MakeLabel("", 9f, FontStyle.Regular, Muted,
                                     new Rectangle(110, 148, 500, 80));
            _pageDone.Controls.Add(_lblDoneNote);

            Button btnFinish = MakeButton("Terminer", true, 514, 330, 120, 38);
            btnFinish.Click += OnFinish;
            _pageDone.Controls.Add(btnFinish);

            FormClosing += delegate(object sender, FormClosingEventArgs e)
            {
                if (_busy) e.Cancel = true;
            };
            FormClosed += delegate
            {
                if (_appIcon != null) _appIcon.Dispose();
            };
        }

        private static Icon LoadAppIcon()
        {
            try
            {
                using (Stream stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("app.ico"))
                {
                    if (stream != null) return new Icon(stream, 64, 64);
                }
            }
            catch { }
            return null;
        }

        private static Label MakeLabel(string text, float size, FontStyle style, Color color, Rectangle bounds)
        {
            Label label = new Label();
            label.Text = text;
            label.Font = new Font("Segoe UI", size, style);
            label.ForeColor = color;
            label.BackColor = Color.Transparent;
            label.Bounds = bounds;
            label.AutoSize = false;
            return label;
        }

        private static CheckBox MakeCheckBox(string text, int x, int y, bool isChecked)
        {
            CheckBox box = new CheckBox();
            box.Text = text;
            box.Font = new Font("Segoe UI", 9.5f);
            box.ForeColor = TextColor;
            box.BackColor = Surface;
            box.Bounds = new Rectangle(x, y, 570, 24);
            box.Checked = isChecked;
            box.Cursor = Cursors.Hand;
            return box;
        }

        private static Button MakeButton(string text, bool primary, int x, int y, int width, int height)
        {
            Button button = new Button();
            button.Text = text;
            button.Bounds = new Rectangle(x, y, width, height);
            button.FlatStyle = FlatStyle.Flat;
            button.FlatAppearance.BorderSize = 0;
            button.Font = new Font("Segoe UI", 9.5f, FontStyle.Bold);
            button.Cursor = Cursors.Hand;
            button.UseVisualStyleBackColor = false;
            if (primary)
            {
                button.BackColor = Primary;
                button.ForeColor = Color.White;
                button.MouseEnter += delegate { button.BackColor = PrimaryHover; };
                button.MouseLeave += delegate { button.BackColor = Primary; };
            }
            else
            {
                button.BackColor = Secondary;
                button.ForeColor = Color.FromArgb(203, 213, 225);
                button.MouseEnter += delegate { button.BackColor = SecondaryHover; };
                button.MouseLeave += delegate { button.BackColor = Secondary; };
            }
            return button;
        }

        private void OnHeaderPaint(object sender, PaintEventArgs e)
        {
            Panel header = (Panel)sender;
            using (LinearGradientBrush brush = new LinearGradientBrush(
                header.ClientRectangle, Color.FromArgb(30, 58, 138), Color.FromArgb(8, 15, 28), 0f))
            {
                e.Graphics.FillRectangle(brush, header.ClientRectangle);
            }
            using (Pen line = new Pen(Color.FromArgb(37, 99, 235), 1))
            {
                e.Graphics.DrawLine(line, 0, header.Height - 1, header.Width, header.Height - 1);
            }
            e.Graphics.SmoothingMode = SmoothingMode.AntiAlias;
            if (_appIcon != null)
            {
                e.Graphics.DrawIcon(_appIcon, new Rectangle(26, 34, 64, 64));
            }
            using (Font titleFont = new Font("Segoe UI", 17f, FontStyle.Bold))
            using (Font subtitleFont = new Font("Segoe UI", 9.5f))
            using (Font smallFont = new Font("Segoe UI", 8.5f))
            {
                TextRenderer.DrawText(e.Graphics, "RDM STM by M. Lemsyeh", titleFont,
                    new Point(108, 30), Color.White, TextFormatFlags.NoPadding);
                TextRenderer.DrawText(e.Graphics, "Installation de l'application — 2e Bac STM · Maroc",
                    subtitleFont, new Point(110, 68), Color.FromArgb(203, 213, 225), TextFormatFlags.NoPadding);
                TextRenderer.DrawText(e.Graphics, "Version 2.0.0 · Med Lemsyeh · www.joussour.ma",
                    smallFont, new Point(110, 92), Color.FromArgb(148, 163, 184), TextFormatFlags.NoPadding);
            }
        }

        private void OnSuccessIconPaint(object sender, PaintEventArgs e)
        {
            e.Graphics.SmoothingMode = SmoothingMode.AntiAlias;
            using (SolidBrush circle = new SolidBrush(Color.FromArgb(34, 197, 94)))
            {
                e.Graphics.FillEllipse(circle, 4, 4, 56, 56);
            }
            using (Pen check = new Pen(Color.White, 5f))
            {
                check.StartCap = LineCap.Round;
                check.EndCap = LineCap.Round;
                e.Graphics.DrawLines(check, new Point[]
                {
                    new Point(18, 34), new Point(28, 44), new Point(46, 22)
                });
            }
        }

        private void OnBrowse(object sender, EventArgs e)
        {
            using (FolderBrowserDialog dialog = new FolderBrowserDialog())
            {
                dialog.Description = "Choisissez le dossier d'installation de RDM STM";
                dialog.ShowNewFolderButton = true;
                if (Directory.Exists(_txtDir.Text)) dialog.SelectedPath = _txtDir.Text;
                if (dialog.ShowDialog(this) == DialogResult.OK)
                {
                    _txtDir.Text = Path.Combine(dialog.SelectedPath, "RDM STM");
                }
            }
        }

        private void OnInstall(object sender, EventArgs e)
        {
            string dir = (_txtDir.Text ?? "").Trim();
            if (dir.Length == 0)
            {
                MessageBox.Show(this, "Veuillez choisir un dossier d'installation.",
                    "RDM STM by M. Lemsyeh", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return;
            }

            _busy = true;
            _btnInstall.Enabled = false;
            _btnCancel.Enabled = false;
            _btnBrowse.Enabled = false;
            _chkDesktop.Enabled = false;
            _chkStartMenu.Enabled = false;
            _chkLaunch.Enabled = false;
            _txtDir.Enabled = false;
            _progress.Visible = true;
            _progress.Style = ProgressBarStyle.Marquee;
            _status.Text = "Installation en cours…";
            Application.DoEvents();

            try
            {
                _installedDir = InstallerCommon.Install(dir, _chkDesktop.Checked, _chkStartMenu.Checked, false);
                _progress.Style = ProgressBarStyle.Continuous;
                _progress.Value = 100;
                _status.Text = "Installation terminée.";
                ShowSuccessPage();
            }
            catch (OperationCanceledException)
            {
                _status.Text = "Installation annulée.";
                ResetOptions();
            }
            catch (Exception ex)
            {
                InstallerCommon.Log("ECHEC INSTALLATION : " + ex);
                MessageBox.Show(this,
                    "L'installation a échoué.\n\n" + ex.Message +
                    "\n\nJournal : " + Path.Combine(Path.GetTempPath(), "rdm-stm-setup.log"),
                    "RDM STM by M. Lemsyeh", MessageBoxButtons.OK, MessageBoxIcon.Error);
                _status.Text = "Échec de l'installation.";
                ResetOptions();
            }
            finally
            {
                _busy = false;
            }
        }

        private void ResetOptions()
        {
            _btnInstall.Enabled = true;
            _btnCancel.Enabled = true;
            _btnBrowse.Enabled = true;
            _chkDesktop.Enabled = true;
            _chkStartMenu.Enabled = true;
            _chkLaunch.Enabled = true;
            _txtDir.Enabled = true;
            _progress.Visible = false;
            _progress.Style = ProgressBarStyle.Continuous;
            _progress.Value = 0;
        }

        private void ShowSuccessPage()
        {
            _lblDonePath.Text = "Dossier : " + _installedDir;
            string note = "";
            if (_chkDesktop.Checked) note += "Un raccourci a été créé sur le Bureau.\n";
            if (_chkStartMenu.Checked) note += "L'application est disponible dans le menu Démarrer.\n";
            note += "Désinstallation : Paramètres de Windows > Applications > RDM STM by M. Lemsyeh.";
            _lblDoneNote.Text = note;

            _pageOptions.Visible = false;
            _pageDone.Visible = true;
            _pageDone.BringToFront();
        }

        private void OnFinish(object sender, EventArgs e)
        {
            if (_chkLaunch.Checked && !string.IsNullOrEmpty(_installedDir))
            {
                InstallerCommon.StartApp(_installedDir);
            }
            ExitCode = 0;
            Close();
        }
    }
}
