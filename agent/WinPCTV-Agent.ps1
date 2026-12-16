# Homebridge WinPC TV - Windows helper agent (v2.1.0)
# Runs in the user session at logon (installed by install.ps1 served by the plugin).
# Reports awake/screen off/asleep state, receives commands (screen off, sleep, hibernate, shutdown, restart,
# lock, volume, mute, media keys, launch apps) and pushes power events to Homebridge.
# This file is ASCII only on purpose (Windows PowerShell 5.1 reads it as ANSI).

param([string]$ConfigPath = (Join-Path $PSScriptRoot 'config.json'))

$ErrorActionPreference = 'Stop'

$createdNew = $false
$mutex = New-Object System.Threading.Mutex($true, 'Global\HomebridgeWinPCTVAgent', [ref]$createdNew)
if (-not $createdNew) { exit }

$cfg = Get-Content -Raw -Encoding UTF8 -Path $ConfigPath | ConvertFrom-Json
$apps = @()
if ($cfg.apps) { foreach ($a in $cfg.apps) { $apps += [string]$a.target } }
$logPath = Join-Path $PSScriptRoot 'agent.log'

$source = @'
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;

namespace WinPCTV
{
    // ---------- Core Audio (volume / mute) ----------
    [ComImport, Guid("BCDE0395-E52F-49CA-8D15-DB4F20D8C6AC")]
    public class MMDeviceEnumeratorComObject { }

    [ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    public interface IMMDeviceEnumerator
    {
        int EnumAudioEndpoints(int dataFlow, int dwStateMask, out IntPtr ppDevices);
        int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice ppDevice);
    }

    [ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    public interface IMMDevice
    {
        int Activate(ref Guid iid, int dwClsCtx, IntPtr pActivationParams,
            [MarshalAs(UnmanagedType.IUnknown)] out object ppInterface);
    }

    [ComImport, Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    public interface IAudioEndpointVolume
    {
        int RegisterControlChangeNotify(IntPtr pNotify);
        int UnregisterControlChangeNotify(IntPtr pNotify);
        int GetChannelCount(out uint pnChannelCount);
        int SetMasterVolumeLevel(float fLevelDB, ref Guid pguidEventContext);
        int SetMasterVolumeLevelScalar(float fLevel, ref Guid pguidEventContext);
        int GetMasterVolumeLevel(out float pfLevelDB);
        int GetMasterVolumeLevelScalar(out float pfLevel);
        int SetChannelVolumeLevel(uint nChannel, float fLevelDB, ref Guid pguidEventContext);
        int SetChannelVolumeLevelScalar(uint nChannel, float fLevel, ref Guid pguidEventContext);
        int GetChannelVolumeLevel(uint nChannel, out float pfLevelDB);
        int GetChannelVolumeLevelScalar(uint nChannel, out float pfLevel);
        int SetMute([MarshalAs(UnmanagedType.Bool)] bool bMute, ref Guid pguidEventContext);
        int GetMute([MarshalAs(UnmanagedType.Bool)] out bool pbMute);
    }

    public static class Audio
    {
        static IAudioEndpointVolume Endpoint()
        {
            IMMDeviceEnumerator en = (IMMDeviceEnumerator)(new MMDeviceEnumeratorComObject());
            IMMDevice dev;
            Marshal.ThrowExceptionForHR(en.GetDefaultAudioEndpoint(0, 1, out dev));
            Guid iid = typeof(IAudioEndpointVolume).GUID;
            object o;
            Marshal.ThrowExceptionForHR(dev.Activate(ref iid, 23, IntPtr.Zero, out o));
            return (IAudioEndpointVolume)o;
        }

        public static float GetVolume()
        {
            float v;
            Marshal.ThrowExceptionForHR(Endpoint().GetMasterVolumeLevelScalar(out v));
            return v;
        }

        public static void SetVolume(float v)
        {
            if (v < 0f) v = 0f;
            if (v > 1f) v = 1f;
            Guid g = Guid.Empty;
            Marshal.ThrowExceptionForHR(Endpoint().SetMasterVolumeLevelScalar(v, ref g));
        }

        public static bool GetMute()
        {
            bool m;
            Marshal.ThrowExceptionForHR(Endpoint().GetMute(out m));
            return m;
        }

        public static void SetMute(bool m)
        {
            Guid g = Guid.Empty;
            Marshal.ThrowExceptionForHR(Endpoint().SetMute(m, ref g));
        }
    }

    // ---------- Win32 ----------
    public static class Native
    {
        [DllImport("user32.dll")]
        public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);

        [DllImport("user32.dll")]
        public static extern void mouse_event(uint dwFlags, int dx, int dy, uint dwData, UIntPtr dwExtraInfo);

        [DllImport("user32.dll")]
        public static extern bool LockWorkStation();

        [DllImport("powrprof.dll")]
        public static extern bool SetSuspendState(bool hibernate, bool forceCritical, bool disableWakeEvent);

        [DllImport("user32.dll")]
        public static extern bool PostMessage(IntPtr hWnd, uint Msg, IntPtr wParam, IntPtr lParam);

        [DllImport("user32.dll", SetLastError = true)]
        public static extern IntPtr RegisterPowerSettingNotification(IntPtr hRecipient, ref Guid PowerSettingGuid, int Flags);
    }

    // ---------- Hidden top-level window: receives power / end-session messages ----------
    public class PowerForm : Form
    {
        static Guid GuidDisplay = new Guid("6FE69556-704A-47A0-8F24-C28D936FDA47");

        public PowerForm()
        {
            this.ShowInTaskbar = false;
            this.FormBorderStyle = FormBorderStyle.None;
            this.Opacity = 0;
            this.Width = 1;
            this.Height = 1;
        }

        protected override void SetVisibleCore(bool value)
        {
            base.SetVisibleCore(false);
        }

        protected override void OnHandleCreated(EventArgs e)
        {
            base.OnHandleCreated(e);
            Guid g = GuidDisplay;
            Native.RegisterPowerSettingNotification(this.Handle, ref g, 0);
        }

        protected override void WndProc(ref Message m)
        {
            try
            {
                if (m.Msg == 0x0218) // WM_POWERBROADCAST
                {
                    int wp = m.WParam.ToInt32();
                    if (wp == 0x0004) { Agent.OnSuspend(); }                      // PBT_APMSUSPEND
                    else if (wp == 0x0012 || wp == 0x0007) { Agent.OnResume(); } // resume automatic / suspend
                    else if (wp == 0x8013)                                       // PBT_POWERSETTINGCHANGE
                    {
                        byte[] gb = new byte[16];
                        Marshal.Copy(m.LParam, gb, 0, 16);
                        if (new Guid(gb) == GuidDisplay)
                        {
                            int state = Marshal.ReadInt32(m.LParam, 20);
                            Agent.OnDisplay(state != 0);
                        }
                    }
                }
                else if (m.Msg == 0x0016 && m.WParam != IntPtr.Zero) // WM_ENDSESSION (ending)
                {
                    long lp = m.LParam.ToInt64();
                    if ((lp & 0x80000000L) == 0) { Agent.OnShutdown(); } // not just a logoff
                }
            }
            catch (Exception ex) { Agent.Log("WndProc error: " + ex.Message); }
            base.WndProc(ref m);
        }
    }

    // ---------- Agent ----------
    public static class Agent
    {
        static int port;
        static string token;
        static string pluginUrl;
        static string[] apps;
        static string version;
        static string logPath;
        static string hostName = Environment.MachineName;
        static bool displayOn = true;
        static readonly object logLock = new object();
        static TcpListener listener;

        public static void Log(string msg)
        {
            try
            {
                lock (logLock)
                {
                    if (logPath == null) return;
                    FileInfo fi = new FileInfo(logPath);
                    if (fi.Exists && fi.Length > 512 * 1024) fi.Delete();
                    File.AppendAllText(logPath, DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + "  " + msg + "\r\n");
                }
            }
            catch { }
        }

        public static void Run(int p, string tok, string url, string[] appTargets, string ver, string log)
        {
            port = p; token = tok; pluginUrl = url.TrimEnd('/'); apps = appTargets; version = ver; logPath = log;
            Log("Agent " + version + " starting on port " + port + ", plugin at " + pluginUrl);

            try
            {
                listener = new TcpListener(IPAddress.Any, port);
                listener.Start();
            }
            catch (Exception ex)
            {
                Log("Cannot listen on port " + port + ": " + ex.Message);
                return;
            }

            Thread t = new Thread(ServerLoop);
            t.IsBackground = true;
            t.Start();

            PushRetry("hello", 40, 3000);

            Application.EnableVisualStyles();
            PowerForm form = new PowerForm();
            IntPtr h = form.Handle; // force handle creation while hidden
            Application.Run(form);
        }

        // ----- events pushed to Homebridge -----
        static bool PushOnce(string ev, int timeoutMs)
        {
            try
            {
                string url = pluginUrl + "/event?key=" + Uri.EscapeDataString(token);
                HttpWebRequest req = (HttpWebRequest)WebRequest.Create(url);
                req.Method = "POST";
                req.Proxy = null;
                req.Timeout = timeoutMs;
                req.ReadWriteTimeout = timeoutMs;
                req.ContentType = "application/json";
                byte[] body = Encoding.UTF8.GetBytes("{\"event\":\"" + ev + "\",\"host\":\"" + Esc(hostName) + "\"}");
                req.ContentLength = body.Length;
                using (Stream s = req.GetRequestStream()) { s.Write(body, 0, body.Length); }
                using (HttpWebResponse r = (HttpWebResponse)req.GetResponse()) { }
                return true;
            }
            catch (Exception ex)
            {
                Log("Push '" + ev + "' failed: " + ex.Message);
                return false;
            }
        }

        static void PushRetry(string ev, int attempts, int delayMs)
        {
            Thread t = new Thread(delegate ()
            {
                for (int i = 0; i < attempts; i++)
                {
                    if (PushOnce(ev, 2500)) return;
                    Thread.Sleep(delayMs);
                }
            });
            t.IsBackground = true;
            t.Start();
        }

        public static void OnSuspend() { Log("Suspend"); PushOnce("sleep", 1500); }
        public static void OnResume() { Log("Resume"); PushRetry("resume", 30, 2000); }
        public static void OnShutdown() { Log("Shutdown / restart"); PushOnce("shutdown", 1500); }

        public static void OnDisplay(bool on)
        {
            if (on == displayOn) return;
            displayOn = on;
            Log("Display " + (on ? "on" : "off"));
            PushRetry(on ? "display-on" : "display-off", 3, 1500);
        }

        // ----- HTTP server -----
        static void ServerLoop()
        {
            while (true)
            {
                TcpClient c = null;
                try { c = listener.AcceptTcpClient(); }
                catch { Thread.Sleep(200); continue; }
                ThreadPool.QueueUserWorkItem(HandleClient, c);
            }
        }

        static string ReadHead(NetworkStream s)
        {
            MemoryStream ms = new MemoryStream();
            byte[] one = new byte[1];
            while (ms.Length < 16384)
            {
                int n = s.Read(one, 0, 1);
                if (n <= 0) break;
                ms.WriteByte(one[0]);
                if (ms.Length >= 4)
                {
                    byte[] b = ms.GetBuffer();
                    long l = ms.Length;
                    if (b[l - 4] == 13 && b[l - 3] == 10 && b[l - 2] == 13 && b[l - 1] == 10) break;
                }
            }
            return Encoding.ASCII.GetString(ms.ToArray());
        }

        static void HandleClient(object o)
        {
            TcpClient c = (TcpClient)o;
            try
            {
                c.ReceiveTimeout = 5000;
                c.SendTimeout = 5000;
                NetworkStream s = c.GetStream();
                string head = ReadHead(s);
                string[] lines = head.Split(new string[] { "\r\n" }, StringSplitOptions.None);
                string[] first = lines[0].Split(' ');
                int status = 400;
                string json = "{\"ok\":false,\"error\":\"bad request\"}";
                if (first.Length >= 2)
                {
                    string target = first[1];
                    string path = target;
                    string qs = "";
                    int qi = target.IndexOf('?');
                    if (qi >= 0) { path = target.Substring(0, qi); qs = target.Substring(qi + 1); }

                    string given = "";
                    for (int i = 1; i < lines.Length; i++)
                    {
                        if (lines[i].StartsWith("X-Token:", StringComparison.OrdinalIgnoreCase))
                            given = lines[i].Substring(8).Trim();
                    }
                    Dictionary<string, string> q = ParseQuery(qs);
                    if (given.Length == 0 && q.ContainsKey("key")) given = q["key"];

                    if (!TokenOk(given)) { status = 403; json = "{\"ok\":false,\"error\":\"forbidden\"}"; }
                    else { json = Route(path, q, out status); }
                }
                byte[] body = Encoding.UTF8.GetBytes(json);
                string resp = "HTTP/1.1 " + status + (status == 200 ? " OK" : " Error") +
                    "\r\nContent-Type: application/json\r\nContent-Length: " + body.Length +
                    "\r\nConnection: close\r\n\r\n";
                byte[] hb = Encoding.ASCII.GetBytes(resp);
                s.Write(hb, 0, hb.Length);
                s.Write(body, 0, body.Length);
                s.Flush();
            }
            catch (Exception ex) { Log("Client error: " + ex.Message); }
            finally { try { c.Close(); } catch { } }
        }

        static bool TokenOk(string given)
        {
            if (given == null || given.Length != token.Length) return false;
            int diff = 0;
            for (int i = 0; i < token.Length; i++) diff |= (given[i] ^ token[i]);
            return diff == 0;
        }

        static Dictionary<string, string> ParseQuery(string qs)
        {
            Dictionary<string, string> d = new Dictionary<string, string>();
            if (qs == null || qs.Length == 0) return d;
            foreach (string pair in qs.Split('&'))
            {
                if (pair.Length == 0) continue;
                int eq = pair.IndexOf('=');
                string k = eq >= 0 ? pair.Substring(0, eq) : pair;
                string v = eq >= 0 ? pair.Substring(eq + 1) : "";
                try { d[Uri.UnescapeDataString(k)] = Uri.UnescapeDataString(v.Replace('+', ' ')); } catch { }
            }
            return d;
        }

        static string Esc(string s)
        {
            if (s == null) return "";
            return s.Replace("\\", "\\\\").Replace("\"", "\\\"");
        }

        static string F(double v)
        {
            return v.ToString("0.###", CultureInfo.InvariantCulture);
        }

        static string StateJson()
        {
            double vol = -1;
            bool muted = false;
            try { vol = Audio.GetVolume(); muted = Audio.GetMute(); } catch { }
            return "{\"ok\":true,\"display\":" + (displayOn ? "true" : "false") +
                ",\"volume\":" + F(vol) + ",\"muted\":" + (muted ? "true" : "false") +
                ",\"host\":\"" + Esc(hostName) + "\",\"version\":\"" + Esc(version) + "\"}";
        }

        static string Route(string path, Dictionary<string, string> q, out int status)
        {
            status = 200;
            try
            {
                if (path == "/state") return StateJson();

                if (path == "/cmd/sleep") { Later(delegate () { PushOnce("sleep", 1500); Native.SetSuspendState(false, false, false); }); return "{\"ok\":true}"; }
                if (path == "/cmd/hibernate") { Later(delegate () { PushOnce("hibernate", 1500); Run("shutdown.exe", "/h"); }); return "{\"ok\":true}"; }
                if (path == "/cmd/shutdown")
                {
                    bool force = q.ContainsKey("force") && q["force"] == "1";
                    Later(delegate () { PushOnce("shutdown", 1500); Run("shutdown.exe", "/s /t 0" + (force ? " /f" : "")); });
                    return "{\"ok\":true}";
                }
                if (path == "/cmd/restart")
                {
                    bool force = q.ContainsKey("force") && q["force"] == "1";
                    Later(delegate () { PushOnce("shutdown", 1500); Run("shutdown.exe", "/r /t 0" + (force ? " /f" : "")); });
                    return "{\"ok\":true}";
                }
                if (path == "/cmd/lock") { Later(delegate () { Native.LockWorkStation(); }); return "{\"ok\":true}"; }
                if (path == "/cmd/wake") { WakeDisplay(); return StateJson(); }
                if (path == "/cmd/screenoff")
                {
                    // WM_SYSCOMMAND / SC_MONITORPOWER / 2 = monitors off. Windows stays awake.
                    Later(delegate () { Native.PostMessage(new IntPtr(0xFFFF), 0x0112, new IntPtr(0xF170), new IntPtr(2)); });
                    return "{\"ok\":true}";
                }

                if (path == "/cmd/volume")
                {
                    double lvl;
                    if (!q.ContainsKey("level") || !double.TryParse(q["level"], NumberStyles.Float, CultureInfo.InvariantCulture, out lvl))
                    { status = 400; return "{\"ok\":false,\"error\":\"level required\"}"; }
                    Audio.SetVolume((float)lvl);
                    return StateJson();
                }
                if (path == "/cmd/volstep")
                {
                    double delta = 0.02;
                    if (q.ContainsKey("delta")) double.TryParse(q["delta"], NumberStyles.Float, CultureInfo.InvariantCulture, out delta);
                    Audio.SetVolume((float)(Audio.GetVolume() + delta));
                    return StateJson();
                }
                if (path == "/cmd/mute")
                {
                    bool on = q.ContainsKey("on") ? q["on"] == "1" : !Audio.GetMute();
                    Audio.SetMute(on);
                    return StateJson();
                }
                if (path == "/cmd/key")
                {
                    if (!q.ContainsKey("name") || !PressKey(q["name"])) { status = 400; return "{\"ok\":false,\"error\":\"unknown key\"}"; }
                    return "{\"ok\":true}";
                }
                if (path == "/cmd/launch")
                {
                    int id;
                    if (!q.ContainsKey("id") || !int.TryParse(q["id"], out id) || id < 0 || id >= apps.Length)
                    { status = 400; return "{\"ok\":false,\"error\":\"unknown app\"}"; }
                    // explorer.exe starts the target de-elevated, as the normal desktop user
                    ProcessStartInfo psi = new ProcessStartInfo("explorer.exe", "\"" + apps[id] + "\"");
                    psi.UseShellExecute = false;
                    Process.Start(psi);
                    Log("Launched app #" + id + ": " + apps[id]);
                    return "{\"ok\":true}";
                }
                status = 404;
                return "{\"ok\":false,\"error\":\"not found\"}";
            }
            catch (Exception ex)
            {
                Log("Route " + path + " error: " + ex.Message);
                status = 500;
                return "{\"ok\":false,\"error\":\"" + Esc(ex.Message) + "\"}";
            }
        }

        static void Later(ThreadStart job)
        {
            Thread t = new Thread(delegate () { Thread.Sleep(300); try { job(); } catch (Exception ex) { Log("Command error: " + ex.Message); } });
            t.IsBackground = true;
            t.Start();
        }

        static void Run(string file, string args)
        {
            ProcessStartInfo psi = new ProcessStartInfo(file, args);
            psi.UseShellExecute = false;
            psi.CreateNoWindow = true;
            Process.Start(psi);
        }

        static void WakeDisplay()
        {
            Native.mouse_event(0x0001, 1, 0, 0, UIntPtr.Zero);
            Thread.Sleep(60);
            Native.mouse_event(0x0001, -1, 0, 0, UIntPtr.Zero);
            if (!displayOn) { displayOn = true; }
        }

        static bool PressKey(string name)
        {
            byte vk = 0;
            bool ext = false;
            switch (name.ToLowerInvariant())
            {
                case "playpause": vk = 0xB3; break;
                case "next": vk = 0xB0; break;
                case "prev": vk = 0xB1; break;
                case "stop": vk = 0xB2; break;
                case "up": vk = 0x26; ext = true; break;
                case "down": vk = 0x28; ext = true; break;
                case "left": vk = 0x25; ext = true; break;
                case "right": vk = 0x27; ext = true; break;
                case "enter": vk = 0x0D; break;
                case "escape": vk = 0x1B; break;
                case "back": vk = 0xA6; break;
                case "space": vk = 0x20; break;
                case "volup": vk = 0xAF; break;
                case "voldown": vk = 0xAE; break;
                case "mute": vk = 0xAD; break;
                default: return false;
            }
            uint flags = ext ? 1u : 0u;
            Native.keybd_event(vk, 0, flags, UIntPtr.Zero);
            Native.keybd_event(vk, 0, flags | 2u, UIntPtr.Zero);
            return true;
        }
    }
}
'@

Add-Type -TypeDefinition $source -ReferencedAssemblies System.Windows.Forms, System.Drawing

[WinPCTV.Agent]::Run([int]$cfg.port, [string]$cfg.token, [string]$cfg.pluginUrl, [string[]]$apps, '2.1.0', $logPath)
