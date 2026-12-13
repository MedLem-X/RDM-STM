using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Reflection;
using System.Windows.Forms;

[assembly: AssemblyTitle("RDM STM by M. Lemsyeh - Désinstallation")]
[assembly: AssemblyDescription("Programme de désinstallation de RDM STM by M. Lemsyeh - Propriétaire : Med Lemsyeh - https://www.joussour.ma")]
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
            for (int i = 0; i < args.Length; i++)
            {
                if (args[i] == "/S" || args[i] == "--silent" || args[i] == "/silent") silent = true;
            }

            if (silent)
            {
                try
                {
                    InstallerCommon.Uninstall(true, false);
                    InstallerCommon.ScheduleSelfDelete();
                    return 0;
                }
                catch (Exception ex)
                {
                    InstallerCommon.Log("ECHEC DESINSTALLATION SILENCIEUSE : " + ex);
                    return 1;
                }
            }

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            using (UninstallForm form = new UninstallForm())
            {
                Application.Run(form);
                if (form.Success)
                {
                    InstallerCommon.ScheduleSelfDelete();
                    return 0;
                }
                return 2;
            }
        }
    }

    internal sealed class UninstallForm : Form
    {
        private static readonly Color Bg = Color.FromArgb(7, 13, 24);
        private static readonly Color Surface = Color.FromArgb(15, 26, 43);
        private static readonly Color TextColor = Color.FromArgb(226, 232, 240);
        private static readonly Color Muted = Color.FromArgb(148, 163, 184);
        private static readonly Color Danger = Color.FromArgb(220, 38, 38);
        private static readonly Color DangerHover = Color.FromArgb(239, 68, 68);
        private static readonly Color Secondary = Color.FromArgb(30, 41, 59);
        private static readonly Color SecondaryHover = Color.FromArgb(51, 65, 85);

        private readonly Icon _appIcon;
        private readonly CheckBox _chkData;
        private readonly Button _btnUninstall;
        private readonly Button _btnCancel;
        private readonly Label _status;
        private bool _busy;

        public bool Success;

        public UninstallForm()
        {
            _appIcon = LoadAppIcon();

            Text = "Désinstallation de RDM STM by M. Lemsyeh";
            ClientSize = new Size(560, 330);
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
            header.Height = 96;
            header.Paint += OnHeaderPaint;
            Controls.Add(header);

            Label lblQuestion = MakeLabel("Voulez-vous désinstaller RDM STM by M. Lemsyeh ?",
                                          11f, FontStyle.Bold, TextColor,
                                          new Rectangle(26, 112, 508, 26));
            Controls.Add(lblQuestion);

            Label lblNote = MakeLabel(
                "L'application, ses raccourcis et son entrée dans les Paramètres de Windows seront supprimés.",
                9f, FontStyle.Regular, Muted, new Rectangle(26, 144, 508, 44));
            Controls.Add(lblNote);

            _chkData = new CheckBox();
            _chkData.Text = "Supprimer également les projets et préférences enregistrés";
            _chkData.Font = new Font("Segoe UI", 9.5f);
            _chkData.ForeColor = TextColor;
            _chkData.BackColor = Bg;
            _chkData.Bounds = new Rectangle(26, 198, 508, 24);
            _chkData.Cursor = Cursors.Hand;
            Controls.Add(_chkData);

            _status = MakeLabel("", 8.5f, FontStyle.Regular, Color.FromArgb(147, 197, 253),
                                new Rectangle(26, 228, 508, 20));
            Controls.Add(_status);

            _btnUninstall = MakeButton("Désinstaller", true, 404, 260, 130, 38);
            _btnUninstall.Click += OnUninstall;
            Controls.Add(_btnUninstall);

            _btnCancel = MakeButton("Annuler", false, 300, 260, 96, 38);
            _btnCancel.Click += delegate { Close(); };
            Controls.Add(_btnCancel);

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

        private static Button MakeButton(string text, bool danger, int x, int y, int width, int height)
        {
            Button button = new Button();
            button.Text = text;
            button.Bounds = new Rectangle(x, y, width, height);
            button.FlatStyle = FlatStyle.Flat;
            button.FlatAppearance.BorderSize = 0;
            button.Font = new Font("Segoe UI", 9.5f, FontStyle.Bold);
            button.Cursor = Cursors.Hand;
            button.UseVisualStyleBackColor = false;
            if (danger)
            {
                button.BackColor = Danger;
                button.ForeColor = Color.White;
                button.MouseEnter += delegate { button.BackColor = DangerHover; };
                button.MouseLeave += delegate { button.BackColor = Danger; };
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
                header.ClientRectangle, Color.FromArgb(127, 29, 29), Color.FromArgb(8, 15, 28), 0f))
            {
                e.Graphics.FillRectangle(brush, header.ClientRectangle);
            }
            using (Pen line = new Pen(Color.FromArgb(220, 38, 38), 1))
            {
                e.Graphics.DrawLine(line, 0, header.Height - 1, header.Width, header.Height - 1);
            }
            e.Graphics.SmoothingMode = SmoothingMode.AntiAlias;
            if (_appIcon != null)
            {
                e.Graphics.DrawIcon(_appIcon, new Rectangle(26, 18, 56, 56));
            }
            using (Font titleFont = new Font("Segoe UI", 15f, FontStyle.Bold))
            using (Font smallFont = new Font("Segoe UI", 9f))
            {
                TextRenderer.DrawText(e.Graphics, "Désinstallation", titleFont,
                    new Point(100, 22), Color.White, TextFormatFlags.NoPadding);
                TextRenderer.DrawText(e.Graphics, "RDM STM by M. Lemsyeh", smallFont,
                    new Point(102, 54), Color.FromArgb(254, 202, 202), TextFormatFlags.NoPadding);
            }
        }

        private void OnUninstall(object sender, EventArgs e)
        {
            _busy = true;
            _btnUninstall.Enabled = false;
            _btnCancel.Enabled = false;
            _chkData.Enabled = false;
            _status.Text = "Désinstallation en cours…";
            Application.DoEvents();

            try
            {
                InstallerCommon.Uninstall(false, _chkData.Checked);
                Success = true;
                MessageBox.Show(this,
                    "RDM STM by M. Lemsyeh a été désinstallé.\n\n" +
                    (_chkData.Checked
                        ? "Les projets et préférences enregistrés ont également été supprimés."
                        : "Les projets et préférences enregistrés ont été conservés."),
                    "Désinstallation terminée", MessageBoxButtons.OK, MessageBoxIcon.Information);
                Close();
            }
            catch (OperationCanceledException)
            {
                _status.Text = "Désinstallation annulée.";
                ResetOptions();
            }
            catch (Exception ex)
            {
                InstallerCommon.Log("ECHEC DESINSTALLATION : " + ex);
                MessageBox.Show(this,
                    "La désinstallation a échoué.\n\n" + ex.Message +
                    "\n\nJournal : " + Path.Combine(Path.GetTempPath(), "rdm-stm-setup.log"),
                    "RDM STM by M. Lemsyeh", MessageBoxButtons.OK, MessageBoxIcon.Error);
                _status.Text = "Échec de la désinstallation.";
                ResetOptions();
            }
            finally
            {
                _busy = false;
            }
        }

        private void ResetOptions()
        {
            _btnUninstall.Enabled = true;
            _btnCancel.Enabled = true;
            _chkData.Enabled = true;
        }
    }
}
