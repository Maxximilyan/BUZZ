using System;
using System.IO;
using System.Diagnostics;
using System.Security.Cryptography;
using System.Threading;
using System.Windows.Forms;

// Windows locks the portable launcher until both Electron and its NSIS wrapper exit.
internal static class BuzzUpdate {
    static void Verify(string file, string expected) {
        using (var input = File.OpenRead(file))
        using (var digest = SHA256.Create()) {
            var actual = BitConverter.ToString(digest.ComputeHash(input)).Replace("-", "");
            if (!actual.Equals(expected, StringComparison.OrdinalIgnoreCase))
                throw new InvalidDataException("BUZZ download verification failed.");
        }
    }

    [STAThread]
    static int Main(string[] args) {
        if (args.Length != 4) return 1;
        string target = args[0], staged = args[1], backup = staged + ".bak";
        bool ready = false;
        try {
            using (var parent = Process.GetProcessById(int.Parse(args[3]))) {
                Verify(staged, args[2]);
                Console.WriteLine("READY");
                Console.Out.Flush();
                ready = true;
                if (!parent.WaitForExit(45000)) throw new IOException("BUZZ is still running.");
            }
            for (int i = 0; ; i++) {
                try {
                    using (File.Open(target, FileMode.Open, FileAccess.ReadWrite, FileShare.None)) {}
                    break;
                } catch (IOException) {
                    if (i >= 100) throw;
                    Thread.Sleep(250);
                }
            }
            Verify(staged, args[2]);
            File.Replace(staged, target, backup);
            try {
                Process.Start(new ProcessStartInfo(target) {
                    WorkingDirectory = Path.GetDirectoryName(target),
                    UseShellExecute = false
                });
            } catch {
                File.Replace(backup, target, null);
                throw;
            }
            File.Delete(backup);
            return 0;
        } catch (Exception e) {
            if (ready) MessageBox.Show(e.Message, "BUZZ Update", MessageBoxButtons.OK, MessageBoxIcon.Error);
            else Console.WriteLine(e.Message);
            return 1;
        }
    }
}
