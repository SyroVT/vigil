// Vigil bridge: the small native half of Vigil. One JSON object per line, both ways.
// Runs on the .NET Framework 4.x that ships with Windows 10 and 11, so nothing extra to install.
// If Vigil closes for any reason stdin ends, and the taskbar and screen colours are put back.
using System;
using System.Collections;
using System.Collections.Generic;
using System.Data.OleDb;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using Microsoft.Win32;

static class Program {
  static readonly JavaScriptSerializer J = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };
  static readonly object outLock = new object();
  static readonly Dictionary<string, string> last = new Dictionary<string, string>();
  static TextWriter stdout;
  static int ownerPid;
  static volatile bool quiet, audioWatch, running = true;
  static bool taskbarHidden, warm;

  public static Dictionary<string, object> D(params object[] kv) {
    var d = new Dictionary<string, object>();
    for (int i = 0; i + 1 < kv.Length; i += 2) d[(string)kv[i]] = kv[i + 1];
    return d;
  }
  static void Send(object o) { lock (outLock) { stdout.WriteLine(J.Serialize(o)); stdout.Flush(); } }
  // Only speak up when something changed.
  static void Emit(string t, object data) {
    string s = J.Serialize(data);
    lock (outLock) { string p; if (last.TryGetValue(t, out p) && p == s) return; last[t] = s; }
    Send(D("t", t, "data", data));
  }
  static void Status(string feature, bool ok, string error) { Emit("status." + feature, D("feature", feature, "ok", ok, "error", error)); }

  static void Loop(string feature, Func<int> ms, Action work) {
    var th = new Thread(() => {
      while (running) {
        try { work(); Status(feature, true, null); }
        catch (Exception e) { Status(feature, false, Root(e)); Thread.Sleep(4000); }
        Thread.Sleep(ms());
      }
    });
    th.IsBackground = true; th.Start();
  }
  static string Root(Exception e) { while (e.InnerException != null) e = e.InnerException; return e.GetType().Name + ": " + e.Message; }

  static void Main(string[] args) {
    stdout = new StreamWriter(Console.OpenStandardOutput(), new UTF8Encoding(false));
    if (args.Length > 0) int.TryParse(args[0], out ownerPid);
    try { Native.SetProcessDpiAwarenessContext(new IntPtr(-4)); } catch { }
    Loop("front", () => 300, Front);
    Loop("media", () => quiet ? 3000 : 700, Media.Poll);
    Loop("notifications", () => quiet ? 3000 : 1000, Notifications.Poll);
    Loop("calls", () => 900, PollMic);
    Loop("windows", () => quiet ? 4000 : 900, PollWindows);
    Loop("audio", () => audioWatch ? 700 : 2500, PollAudio);
    Loop("stats", () => quiet ? 6000 : 2000, PollStats);
    Loop("clipboard", () => 500, PollClip);
    var input = new StreamReader(Console.OpenStandardInput(), new UTF8Encoding(false));
    string line;
    while ((line = input.ReadLine()) != null) {
      if (line.Trim().Length == 0) continue;
      Dictionary<string, object> m;
      try { m = J.Deserialize<Dictionary<string, object>>(line); } catch { continue; }
      object id = null; m.TryGetValue("id", out id);
      var work = new Thread(() => {
        try { Send(D("t", "reply", "id", id, "data", Run(m))); }
        catch (Exception e) { Send(D("t", "reply", "id", id, "error", Root(e))); }
      });
      work.SetApartmentState(ApartmentState.STA); work.IsBackground = true; work.Start();
    }
    running = false; WinKey.Want = false; WinKey.Sync(true);
    try { if (taskbarHidden) Taskbar(false); } catch { }
    try { if (warm) Warm(false); } catch { }
  }

  static string S(Dictionary<string, object> m, string k) { object v; return m.TryGetValue(k, out v) && v != null ? v.ToString() : null; }
  static double N(Dictionary<string, object> m, string k) { return Convert.ToDouble(m[k], System.Globalization.CultureInfo.InvariantCulture); }
  static bool B(Dictionary<string, object> m, string k) { object v; return m.TryGetValue(k, out v) && v is bool && (bool)v; }
  static IntPtr H(Dictionary<string, object> m) { return new IntPtr(long.Parse(S(m, "hwnd"))); }

  static object Run(Dictionary<string, object> m) {
    switch (S(m, "c")) {
      case "ping": return "pong";
      case "browsers": Media.Browsers = B(m, "on"); return true;
      case "winkey": WinKey.Want = B(m, "on"); WinKey.Sync(quiet); return true;
      case "media": return Media.Command(S(m, "a"), m.ContainsKey("pos") ? N(m, "pos") : 0);
      case "pin": Pin(H(m)); return true;
      case "taskbar": Taskbar(B(m, "hide")); return true;
      case "warm": Warm(B(m, "on")); return true;
      case "audio.watch": audioWatch = B(m, "on"); return true;
      case "volume": Audio.SetMaster(0, (float)N(m, "v")); PollAudio(); return true;
      case "mute": Audio.MuteMaster(0, B(m, "on")); PollAudio(); return true;
      case "mic": Audio.MuteMaster(1, B(m, "on")); PollAudio(); return true;
      case "app.volume": Audio.SetApp(S(m, "app"), (float)N(m, "v")); return true;
      case "window.show": ShowWin(H(m)); return true;
      case "window.min": Native.ShowWindow(H(m), 6); return true;
      case "window.close": Native.PostMessage(H(m), 0x10, IntPtr.Zero, IntPtr.Zero); return true;
      case "icon": return Icons.Best(S(m, "path"), S(m, "hwnd"), (int)N(m, "size"));
      case "apps": return Apps();
      case "files": return Files(S(m, "q"));
      case "dismiss": Notifications.Remove(uint.Parse(S(m, "nid"))); return true;
      case "press": return Buttons.Press(S(m, "app"), ((IEnumerable)m["names"]).Cast<object>().Select(x => x.ToString()).ToArray());
      case "brightness.get": return Bright.Get();
      case "brightness.set": Bright.Set(N(m, "v")); return true;
      case "keys.copyinfo": return null;
    }
    throw new Exception("Unknown command " + S(m, "c"));
  }

  // ---- What is in front: fullscreen games mean Vigil goes silent.
  static void Front() {
    IntPtr h = Native.GetForegroundWindow();
    string cls = Native.Class(h), title = Native.Title(h);
    uint pid; Native.GetWindowThreadProcessId(h, out pid);
    bool shell = cls == "Progman" || cls == "WorkerW" || cls == "Shell_TrayWnd" || cls == "XamlExplorerHostIslandWindow" || h == IntPtr.Zero;
    bool mine = pid == ownerPid;
    bool full = false, max = false; int bottomGap = 9999;
    if (!shell && !mine) {
      Native.RECT r; Native.GetWindowRect(h, out r);
      IntPtr mon = Native.MonitorFromWindow(h, 2);
      var mi = new Native.MONITORINFO(); mi.cbSize = Marshal.SizeOf(typeof(Native.MONITORINFO));
      Native.GetMonitorInfo(mon, ref mi);
      max = Native.IsZoomed(h);
      bool covers = r.L <= mi.rcMonitor.L && r.T <= mi.rcMonitor.T && r.R >= mi.rcMonitor.R && r.B >= mi.rcMonitor.B;
      // A maximised window with a title bar covers the monitor too once the taskbar is hidden. A game has no caption.
      full = covers && (Native.GetWindowLong(h, -16) & 0xC00000) != 0xC00000;
      bottomGap = mi.rcMonitor.B - r.B;
    }
    int q = 0; try { Native.SHQueryUserNotificationState(out q); } catch { }
    if (q == 3) full = true;
    quiet = full; WinKey.Sync(full);
    // Explorer sometimes brings its taskbar back by itself.
    if (taskbarHidden) { IntPtr bar = Native.FindWindowEx(IntPtr.Zero, IntPtr.Zero, "Shell_TrayWnd", null); if (bar != IntPtr.Zero && Native.IsWindowVisible(bar)) Taskbar(true); }
    Emit("front", D("title", title, "exe", mine ? "vigil" : Native.ProcName(pid), "hwnd", h.ToInt64().ToString(),
      "full", full, "max", max, "low", bottomGap < 90, "shell", shell, "mine", mine));
  }

  // ---- Which apps are using the microphone right now. This is the same record behind the Windows mic icon.
  static void PollMic() {
    var live = new List<object>();
    using (var k = Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\CapabilityAccessManager\ConsentStore\microphone")) {
      if (k != null) {
        foreach (string n in k.GetSubKeyNames()) {
          if (n == "NonPackaged") continue;
          using (var a = k.OpenSubKey(n)) if (InUse(a) && Real(n, Since(a), true)) live.Add(D("id", n, "since", Since(a)));
        }
        using (var np = k.OpenSubKey("NonPackaged")) if (np != null)
          foreach (string n in np.GetSubKeyNames()) using (var a = np.OpenSubKey(n))
            if (InUse(a) && Real(n.Replace('#', '\\'), Since(a), false)) live.Add(D("id", n.Replace('#', '\\'), "since", Since(a)));
      }
    }
    Emit("mic", live);
  }
  // An app that crashed mid-call leaves its record open for ever. Believe one only if that very app is running and was already running when it opened the mic.
  static bool Real(string id, double since, bool packaged) {
    double boot = (DateTime.UtcNow - new DateTime(1970, 1, 1)).TotalMilliseconds - Native.GetTickCount64();
    if (since < boot - 60000) return false;
    foreach (var p in Process.GetProcesses()) using (p) {
      try {
        string path = Native.ProcPath((uint)p.Id); if (path == null) continue;
        bool same = packaged ? (Native.Aumid((uint)p.Id) ?? "").StartsWith(id + "!", StringComparison.OrdinalIgnoreCase) || path.IndexOf("\\" + id.Split('_')[0] + "_", StringComparison.OrdinalIgnoreCase) >= 0 : string.Equals(path, id, StringComparison.OrdinalIgnoreCase);
        if (!same) continue;
        double born; try { born = (p.StartTime.ToUniversalTime() - new DateTime(1970, 1, 1)).TotalMilliseconds; } catch { return true; }
        if (born < since + 5000) return true;
      } catch { }
    }
    return false;
  }
  static bool InUse(RegistryKey a) {
    if (a == null) return false;
    object start = a.GetValue("LastUsedTimeStart"), stop = a.GetValue("LastUsedTimeStop");
    return start != null && stop != null && Convert.ToInt64(start) != 0 && Convert.ToInt64(stop) == 0;
  }
  static double Since(RegistryKey a) {
    try { return (DateTime.FromFileTimeUtc(Convert.ToInt64(a.GetValue("LastUsedTimeStart"))) - new DateTime(1970, 1, 1)).TotalMilliseconds; } catch { return 0; }
  }

  // ---- Open windows, for the dock.
  static void PollWindows() {
    var list = new List<object>(); IntPtr shell = Native.GetShellWindow();
    Native.EnumWindows((h, l) => {
      if (h == shell || !Native.IsWindowVisible(h)) return true;
      int ex = Native.GetWindowLong(h, -20);
      if ((ex & 0x80) != 0) return true;
      if (Native.GetWindow(h, 4) != IntPtr.Zero && (ex & 0x40000) == 0) return true;
      int cloaked = 0; try { Native.DwmGetWindowAttribute(h, 14, out cloaked, 4); } catch { }
      if (cloaked != 0) return true;
      string t = Native.Title(h); if (t.Length == 0) return true;
      uint pid; Native.GetWindowThreadProcessId(h, out pid);
      if (pid == ownerPid) return true;
      string exe = Native.ProcPath(pid);
      if (exe != null && exe.EndsWith("ApplicationFrameHost.exe", StringComparison.OrdinalIgnoreCase)) {
        IntPtr c = Native.FindWindowEx(h, IntPtr.Zero, "Windows.UI.Core.CoreWindow", null);
        if (c != IntPtr.Zero) { Native.GetWindowThreadProcessId(c, out pid); exe = Native.ProcPath(pid); }
      }
      list.Add(D("hwnd", h.ToInt64().ToString(), "title", t, "exe", exe, "name", exe != null && exe.EndsWith("ApplicationFrameHost.exe", StringComparison.OrdinalIgnoreCase) ? t : FileName(exe), "aumid", Native.Aumid(pid) ?? Native.WindowAppId(h), "min", Native.IsIconic(h)));
      return true;
    }, IntPtr.Zero);
    Emit("windows", list.OrderBy(x => (string)((Dictionary<string, object>)x)["hwnd"]).ToList());
  }

  static readonly Dictionary<string, string> names = new Dictionary<string, string>();
  static string FileName(string exe) {
    if (exe == null) return null; string n;
    lock (names) { if (names.TryGetValue(exe, out n)) return n; try { n = FileVersionInfo.GetVersionInfo(exe).FileDescription; } catch { n = null; } names[exe] = n = string.IsNullOrWhiteSpace(n) ? null : n.Trim(); return n; }
  }

  static void PollAudio() {
    Emit("audio", D("volume", Audio.GetMaster(0), "muted", Audio.Muted(0), "micMuted", TryMic(), "apps", audioWatch ? Audio.Apps() : null));
  }
  static object TryMic() { try { return Audio.Muted(1); } catch { return null; } }

  static long pIdle, pTotal;
  static void PollStats() {
    long i, k, u; Native.GetSystemTimes(out i, out k, out u);
    long total = k + u; double cpu = pTotal == 0 ? 0 : 1.0 - (double)(i - pIdle) / Math.Max(1, total - pTotal);
    pIdle = i; pTotal = total;
    var ms = new Native.MEMORYSTATUSEX(); ms.dwLength = (uint)Marshal.SizeOf(typeof(Native.MEMORYSTATUSEX));
    Native.GlobalMemoryStatusEx(ref ms);
    var c = new DriveInfo("C");
    Emit("stats", D("cpu", Math.Round(cpu * 100), "ram", (int)ms.dwMemoryLoad, "disk", Math.Round(100.0 * (c.TotalSize - c.AvailableFreeSpace) / c.TotalSize)));
  }

  // ---- Clipboard: only says that it changed, and whether a password manager asked for it to be left alone.
  static readonly uint fmtSkip = Reg("ExcludeClipboardContentFromMonitorProcessing"), fmtIgnore = Reg("Clipboard Viewer Ignore"), fmtHist = Reg("CanIncludeInClipboardHistory");
  static uint Reg(string s) { try { return Native.RegisterClipboardFormat(s); } catch { return 0; } }
  static uint seq;
  static void PollClip() {
    uint s = Native.GetClipboardSequenceNumber();
    if (s == seq) return;
    bool first = seq == 0; seq = s; if (first) return;
    bool secret = Native.IsClipboardFormatAvailable(fmtSkip) || Native.IsClipboardFormatAvailable(fmtIgnore) || Native.IsClipboardFormatAvailable(fmtHist);
    Emit("clip", D("seq", (long)s, "secret", secret));
  }

  // ---- Desktop layer, taskbar, screen warmth.
  static void Pin(IntPtr h) {
    IntPtr prog = Native.FindWindowEx(IntPtr.Zero, IntPtr.Zero, "Progman", null);
    // Owned by the desktop, so it survives Win+D and never rises above an app.
    if (prog != IntPtr.Zero) Native.SetOwner(h, prog);
    Native.SetWindowLong(h, -20, Native.GetWindowLong(h, -20) | 0x08000000 | 0x80);
    Native.SetWindowPos(h, new IntPtr(1), 0, 0, 0, 0, 0x1 | 0x2 | 0x10);
  }
  static void Taskbar(bool hide) {
    foreach (string cls in new[] { "Shell_TrayWnd", "Shell_SecondaryTrayWnd" }) {
      IntPtr h = IntPtr.Zero;
      while ((h = Native.FindWindowEx(IntPtr.Zero, h, cls, null)) != IntPtr.Zero) {
        var d = new Native.APPBARDATA(); d.cbSize = (uint)Marshal.SizeOf(typeof(Native.APPBARDATA)); d.hWnd = h; d.lParam = new IntPtr(hide ? 1 : 2);
        if (cls == "Shell_TrayWnd") Native.SHAppBarMessage(10, ref d);   // auto-hide frees the space it reserved
        Native.ShowWindow(h, hide ? 0 : 5);
      }
    }
    taskbarHidden = hide;
  }
  static void Warm(bool on) {
    var ramp = new ushort[768];
    for (int i = 0; i < 256; i++) { int v = i * 257; ramp[i] = (ushort)v; ramp[256 + i] = (ushort)(v * (on ? .88 : 1)); ramp[512 + i] = (ushort)(v * (on ? .70 : 1)); }
    IntPtr dc = Native.GetDC(IntPtr.Zero);
    bool ok = Native.SetDeviceGammaRamp(dc, ramp); Native.ReleaseDC(IntPtr.Zero, dc);
    if (!ok) throw new Exception("This screen does not allow colour changes (HDR usually blocks it)");
    warm = on;
  }
  static void ShowWin(IntPtr h) {
    if (Native.IsIconic(h)) Native.ShowWindow(h, 9);
    Native.SwitchToThisWindow(h, true); Native.SetForegroundWindow(h);
  }

  static object Apps() {
    dynamic shell = Activator.CreateInstance(Type.GetTypeFromProgID("Shell.Application"));
    var list = new List<object>();
    foreach (dynamic it in shell.NameSpace("shell:AppsFolder").Items()) list.Add(D("name", (string)it.Name, "id", (string)it.Path));
    return list;
  }
  static object Files(string q) {
    q = new string((q ?? "").Where(c => char.IsLetterOrDigit(c) || c == ' ' || c == '.' || c == '-' || c == '_').ToArray()).Trim();
    var list = new List<object>(); if (q.Length < 2) return list;
    using (var c = new OleDbConnection("Provider=Search.CollatorDSO;Extended Properties='Application=Windows';")) {
      c.Open();
      string sql = "SELECT TOP 24 System.ItemNameDisplay, System.ItemPathDisplay FROM SystemIndex WHERE SCOPE='file:' AND System.FileName LIKE '%" + q + "%' ORDER BY System.DateModified DESC";
      using (var cmd = new OleDbCommand(sql, c)) using (var r = cmd.ExecuteReader())
        while (r.Read()) list.Add(D("name", r[0].ToString(), "path", r[1].ToString()));
    }
    return list;
  }
  public static void Out(string t, object d) { Emit(t, d); }
  public static int Owner { get { return ownerPid; } }
}

// ---- WinRT through reflection, so this compiles without the Windows SDK.
static class W {
  static readonly Dictionary<string, Type> types = new Dictionary<string, Type>();
  public static Type T(string name) {
    Type t; if (types.TryGetValue(name, out t)) return t;
    string ns = name.Substring(0, name.LastIndexOf('.'));
    t = Type.GetType(name + ", " + ns + ", ContentType=WindowsRuntime", false) ?? Type.GetType(name + ", Windows, ContentType=WindowsRuntime", true);
    types[name] = t; return t;
  }
  static Assembly rt; static Assembly RT { get { return rt ?? (rt = Assembly.Load("System.Runtime.WindowsRuntime, Version=4.0.0.0, Culture=neutral, PublicKeyToken=b77a5c561934e089")); } }
  public static object Await(object op, Type result) {
    var ext = RT.GetType("System.WindowsRuntimeSystemExtensions", true);
    var m = ext.GetMethods().First(x => x.Name == "AsTask" && x.IsGenericMethod && x.GetGenericArguments().Length == 1 && x.GetParameters().Length == 1 && x.GetParameters()[0].ParameterType.Name == "IAsyncOperation`1");
    var task = (Task)m.MakeGenericMethod(result).Invoke(null, new[] { op });
    if (!task.Wait(5000)) throw new TimeoutException("Windows took too long to answer");
    return task.GetType().GetProperty("Result").GetValue(task, null);
  }
  public static object Get(object o, string p) {
    if (o == null) return null;
    var pi = o.GetType().GetProperty(p) ?? o.GetType().GetInterfaces().Select(i => i.GetProperty(p)).FirstOrDefault(x => x != null);
    return pi == null ? null : pi.GetValue(o, null);
  }
  public static object Call(object o, string name, params object[] a) {
    var mi = o.GetType().GetMethods().Concat(o.GetType().GetInterfaces().SelectMany(i => i.GetMethods())).First(x => x.Name == name && x.GetParameters().Length == a.Length);
    return mi.Invoke(o, a);
  }
  public static object Static(string type, string name, params object[] a) {
    return T(type).GetMethods(BindingFlags.Public | BindingFlags.Static).First(x => x.Name == name && x.GetParameters().Length == a.Length).Invoke(null, a);
  }
  public static byte[] Read(object streamRef) {
    object s = Await(Call(streamRef, "OpenReadAsync"), T("Windows.Storage.Streams.IRandomAccessStreamWithContentType"));
    var ext = RT.GetType("System.IO.WindowsRuntimeStreamExtensions", true);
    var m = ext.GetMethods().First(x => x.Name == "AsStreamForRead" && x.GetParameters().Length == 1);
    using (var st = (Stream)m.Invoke(null, new[] { s })) using (var ms = new MemoryStream()) { st.CopyTo(ms); return ms.ToArray(); }
  }
}

// ---- The Windows key. A tap on its own opens Vigil's Start; Win+E, Win+L and the rest are left exactly as they are.
// The hook is taken out completely while a game is full screen.
static class WinKey {
  public static volatile bool Want; static Thread th; static uint tid; static bool down, lone; static Native.HookProc keep; static readonly object gate = new object();
  public static void Sync(bool gaming) {
    lock (gate) {
      bool on = Want && !gaming;
      if (on && th == null) { th = new Thread(Run); th.IsBackground = true; th.Priority = ThreadPriority.Highest; th.Start(); }
      else if (!on && th != null) { Native.PostThreadMessage(tid, 0x12, IntPtr.Zero, IntPtr.Zero); th = null; }
    }
  }
  static void Run() {
    tid = Native.GetCurrentThreadId(); down = lone = false; keep = Hook; IntPtr h = Native.SetWindowsHookEx(13, keep, Native.GetModuleHandle(null), 0); Native.MSG m;
    while (Native.GetMessage(out m, IntPtr.Zero, 0, 0) > 0) { }
    if (h != IntPtr.Zero) Native.UnhookWindowsHookEx(h);
  }
  static IntPtr Hook(int n, IntPtr w, IntPtr l) {
    if (n >= 0) {
      int vk = Marshal.ReadInt32(l), flags = Marshal.ReadInt32(l, 8); bool up = (flags & 0x80) != 0, ours = (flags & 0x10) != 0;
      if (!ours) {
        if (vk == 0x5B || vk == 0x5C) {
          if (!up) { if (!down) { down = lone = true; } }
          else { bool open = lone; down = lone = false; if (open) {
            // Slip an unused key in before the release, so Windows sees a combination and leaves its own Start shut.
            Native.keybd_event(0xE8, 0, 0, IntPtr.Zero); Native.keybd_event(0xE8, 0, 2, IntPtr.Zero); Native.keybd_event((byte)vk, 0, 3, IntPtr.Zero);
            Native.AllowSetForegroundWindow(Program.Owner);
            ThreadPool.QueueUserWorkItem(_ => Program.Out("winkey", Native.GetTickCount64().ToString())); return new IntPtr(1); } }
        } else if (!up) lone = false;
      }
    }
    return Native.CallNextHookEx(IntPtr.Zero, n, w, l);
  }
}

static class Media {
  const string NS = "Windows.Media.Control.GlobalSystemMediaTransportControls";
  static object manager; static string artKey, art;
  public static volatile bool Browsers;
  static bool Has(string s, params string[] any) { return any.Any(x => s.IndexOf(x, StringComparison.OrdinalIgnoreCase) >= 0); }
  static object Session() {
    if (manager == null) manager = W.Await(W.Static(NS + "SessionManager", "RequestAsync"), W.T(NS + "SessionManager"));
    object best = null; int top = 0;
    foreach (object s in (IEnumerable)W.Call(manager, "GetSessions")) {
      string id = ((string)W.Get(s, "SourceAppUserModelId") ?? "");
      bool web = Has(id, "chrome", "msedge", "firefox", "308046B0AF4A39CB", "brave", "opera", "vivaldi") && !Has(id, "_crx_");
      int score = Has(id, "spotify", "applemusic", "itunes", "tidal", "deezer", "foobar", "musicbee", "winamp", "vlc", "zunemusic", "_crx_") ? 100 : web ? (Browsers ? 20 : 0) : 40;
      if (score == 0) continue;
      try { if (W.Get(W.Call(s, "GetPlaybackInfo"), "PlaybackStatus").ToString() == "Playing") score += 30; } catch { }
      if (score > top) { top = score; best = s; }
    }
    return best;
  }
  public static void Poll() {
    object s = Session();
    if (s == null) { Program.Out("media", null); return; }
    object p = W.Await(W.Call(s, "TryGetMediaPropertiesAsync"), W.T(NS + "SessionMediaProperties"));
    object info = W.Call(s, "GetPlaybackInfo"), tl = W.Call(s, "GetTimelineProperties");
    string title = (string)W.Get(p, "Title"), artist = (string)W.Get(p, "Artist"), key = title + "|" + artist;
    object th = W.Get(p, "Thumbnail");
    if (key != artKey || art == null) {
      artKey = key; art = null;
      try { if (th != null) art = "data:image/png;base64," + Convert.ToBase64String(W.Read(th)); } catch { }
    }
    var pos = (TimeSpan)W.Get(tl, "Position"); var end = (TimeSpan)W.Get(tl, "EndTime"); var at = (DateTimeOffset)W.Get(tl, "LastUpdatedTime");
    Program.Out("media", Program.D("title", title, "artist", artist, "album", W.Get(p, "AlbumTitle"), "art", art,
      "playing", W.Get(info, "PlaybackStatus").ToString() == "Playing", "pos", Math.Round(pos.TotalSeconds, 2), "len", Math.Round(end.TotalSeconds, 2),
      "at", (at.UtcDateTime - new DateTime(1970, 1, 1)).TotalMilliseconds, "app", W.Get(s, "SourceAppUserModelId")));
  }
  public static object Command(string a, double pos) {
    object s = Session(); if (s == null) return false;
    string m = a == "next" ? "TrySkipNextAsync" : a == "prev" ? "TrySkipPreviousAsync" : a == "seek" ? "TryChangePlaybackPositionAsync" : "TryTogglePlayPauseAsync";
    object op = a == "seek" ? W.Call(s, m, (long)(pos * 1e7)) : W.Call(s, m);
    return W.Await(op, typeof(bool));
  }
}

static class Notifications {
  const string L = "Windows.UI.Notifications.Management.UserNotificationListener";
  static object listener; static bool allowed;
  public static void Poll() {
    if (listener == null) listener = W.T(L).GetProperty("Current").GetValue(null, null);
    if (!allowed) {
      string st = W.Await(W.Call(listener, "RequestAccessAsync"), W.T(L + "AccessStatus")).ToString();
      if (st != "Allowed") throw new Exception("Windows has notification access turned off. Settings, Privacy & security, Notifications.");
      allowed = true;
    }
    var kinds = Enum.ToObject(W.T("Windows.UI.Notifications.NotificationKinds"), 1);
    var item = W.T("Windows.UI.Notifications.UserNotification");
    object res = W.Await(W.Call(listener, "GetNotificationsAsync", kinds), typeof(IReadOnlyList<>).MakeGenericType(item));
    var list = new List<object>();
    foreach (object n in (IEnumerable)res) {
      try {
        object app = W.Get(n, "AppInfo"); string name = null, aumid = null;
        try { name = (string)W.Get(W.Get(app, "DisplayInfo"), "DisplayName"); aumid = (string)W.Get(app, "AppUserModelId"); } catch { }
        var texts = new List<string>();
        object b = W.Call(W.Get(W.Get(n, "Notification"), "Visual"), "GetBinding", "ToastGeneric");
        if (b != null) foreach (object t in (IEnumerable)W.Call(b, "GetTextElements")) texts.Add((string)W.Get(t, "Text"));
        var at = (DateTimeOffset)W.Get(n, "CreationTime");
        list.Add(Program.D("id", Convert.ToInt64(W.Get(n, "Id")), "app", name, "aumid", aumid, "texts", texts, "at", (at.UtcDateTime - new DateTime(1970, 1, 1)).TotalMilliseconds));
      } catch { }
    }
    Program.Out("notifications", list);
  }
  public static void Remove(uint id) { if (listener != null) W.Call(listener, "RemoveNotification", id); }
}

// ---- Presses a named button in an app's own window or in its pop-up, the way a screen reader does.
static class Buttons {
  public static object Press(string app, string[] names) {
    var asm = Assembly.Load("UIAutomationClient, Version=4.0.0.0, Culture=neutral, PublicKeyToken=31bf3856ad364e35");
    var ty = Assembly.Load("UIAutomationTypes, Version=4.0.0.0, Culture=neutral, PublicKeyToken=31bf3856ad364e35");
    Type AE = asm.GetType("System.Windows.Automation.AutomationElement"), scope = ty.GetType("System.Windows.Automation.TreeScope");
    Type PC = asm.GetType("System.Windows.Automation.PropertyCondition"), CT = ty.GetType("System.Windows.Automation.ControlType"), IP = asm.GetType("System.Windows.Automation.InvokePattern");
    dynamic root = AE.GetProperty("RootElement").GetValue(null, null);
    dynamic all = asm.GetType("System.Windows.Automation.Condition").GetField("TrueCondition").GetValue(null);
    dynamic btn = Activator.CreateInstance(PC, AE.GetField("ControlTypeProperty").GetValue(null), CT.GetField("Button").GetValue(null));
    dynamic kids = Enum.ToObject(scope, 2), deep = Enum.ToObject(scope, 4);
    foreach (dynamic w in root.FindAll(kids, all)) {
      string cls, exe, title;
      try { cls = w.Current.ClassName; title = w.Current.Name ?? ""; exe = Native.ProcName((uint)(int)w.Current.ProcessId) ?? ""; } catch { continue; }
      bool own = exe.IndexOf(app, StringComparison.OrdinalIgnoreCase) >= 0 || title.IndexOf(app, StringComparison.OrdinalIgnoreCase) >= 0;
      bool toast = cls == "Windows.UI.Core.CoreWindow" && exe.IndexOf("ShellExperienceHost", StringComparison.OrdinalIgnoreCase) >= 0;
      if (!own && !toast) continue;
      if (toast) {
        // Only press a pop-up button when the pop-up is clearly from the app we mean.
        bool named = false;
        foreach (dynamic e in w.FindAll(deep, all)) { try { if (((string)e.Current.Name ?? "").IndexOf(app, StringComparison.OrdinalIgnoreCase) >= 0) { named = true; break; } } catch { } }
        if (!named) continue;
      }
      foreach (dynamic b in w.FindAll(deep, btn)) {
        try {
          string n = ((string)b.Current.Name ?? "").Trim();
          if (!names.Any(x => string.Equals(n, x, StringComparison.OrdinalIgnoreCase))) continue;
          dynamic p = b.GetCurrentPattern((dynamic)IP.GetField("Pattern").GetValue(null)); p.Invoke(); return n;
        } catch { }
      }
    }
    return null;
  }
}

static class Icons {
  // Some apps draw their window from a helper program with no picture of its own. Use the program a person would recognise.
  static string Owner(string path) {
    if (path.EndsWith("steamwebhelper.exe", StringComparison.OrdinalIgnoreCase))
      for (var d = Directory.GetParent(path); d != null; d = d.Parent) { string s = Path.Combine(d.FullName, "steam.exe"); if (File.Exists(s)) return s; }
    return path;
  }
  public static string Best(string path, string hwnd, int size) {
    string first = null;
    if (path != null) { try { return Get(Owner(path), size); } catch (Exception e) { first = e.Message; } }
    if (hwnd != null) {
      IntPtr h = new IntPtr(long.Parse(hwnd)), i = IntPtr.Zero;
      foreach (int k in new[] { 1, 2, 0 }) if (i == IntPtr.Zero) Native.SendMessageTimeout(h, 0x7F, new IntPtr(k), IntPtr.Zero, 2, 400, out i);
      if (i == IntPtr.Zero) i = Native.GetClassLongPtr(h, -14); if (i == IntPtr.Zero) i = Native.GetClassLongPtr(h, -34);
      if (i != IntPtr.Zero) using (var ic = Icon.FromHandle(i)) using (var b = ic.ToBitmap()) using (var ms = new MemoryStream()) { b.Save(ms, ImageFormat.Png); return "data:image/png;base64," + Convert.ToBase64String(ms.ToArray()); }
    }
    if (path != null && path.IndexOf(":\\") == 1) using (var ic = Icon.ExtractAssociatedIcon(path)) using (var b = ic.ToBitmap()) using (var ms = new MemoryStream()) { b.Save(ms, ImageFormat.Png); return "data:image/png;base64," + Convert.ToBase64String(ms.ToArray()); }
    throw new Exception(first ?? "No icon");
  }
  public static string Get(string path, int size) {
    Guid iid = new Guid("bcc18b79-ba16-442f-80c4-8a59c30c463b"); object o;
    Marshal.ThrowExceptionForHR(Native.SHCreateItemFromParsingName(path, IntPtr.Zero, ref iid, out o));
    IntPtr hbm = IntPtr.Zero; int hr = 0;
    for (int i = 0; i < 12; i++) { hr = ((Native.IShellItemImageFactory)o).GetImage(new Native.SIZE { cx = size, cy = size }, 0x4 | 0x1, out hbm); if (hr == 0) break; Thread.Sleep(150 + i * 100); }
    Marshal.ThrowExceptionForHR(hr);
    try {
      var ds = new Native.DIBSECTION(); Native.GetObject(hbm, Marshal.SizeOf(typeof(Native.DIBSECTION)), ref ds);
      using (var view = new Bitmap(ds.bmWidth, ds.bmHeight, ds.bmWidthBytes, PixelFormat.Format32bppPArgb, ds.bmBits)) using (var copy = new Bitmap(view)) using (var ms = new MemoryStream()) {
        if (ds.biHeight > 0) copy.RotateFlip(RotateFlipType.RotateNoneFlipY);
        copy.Save(ms, ImageFormat.Png); return "data:image/png;base64," + Convert.ToBase64String(ms.ToArray());
      }
    } finally { Native.DeleteObject(hbm); }
  }
}

static class Bright {
  static void With(Action<IntPtr> f) {
    IntPtr mon = Native.MonitorFromWindow(Native.GetDesktopWindow(), 1); uint n;
    if (!Native.GetNumberOfPhysicalMonitorsFromHMONITOR(mon, out n) || n == 0) throw new Exception("No adjustable screen found");
    var a = new Native.PHYSICAL_MONITOR[n]; Native.GetPhysicalMonitorsFromHMONITOR(mon, n, a);
    try { f(a[0].h); } finally { Native.DestroyPhysicalMonitors(n, a); }
  }
  public static object Get() {
    object r = null;
    With(h => { uint lo, cur, hi; if (!Native.GetMonitorBrightness(h, out lo, out cur, out hi)) throw new Exception("This screen does not accept brightness from Windows (check DDC/CI in the screen's own menu)"); r = Math.Round((cur - lo) / (double)Math.Max(1, hi - lo), 2); });
    return r;
  }
  public static void Set(double v) { With(h => { uint lo, cur, hi; Native.GetMonitorBrightness(h, out lo, out cur, out hi); Native.SetMonitorBrightness(h, (uint)(lo + v * (hi - lo))); }); }
}

static class Audio {
  static Guid none = Guid.Empty;
  static object Activate(int flow, string iid) {
    var en = (Native.IMMDeviceEnumerator)Activator.CreateInstance(Type.GetTypeFromCLSID(new Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")));
    Native.IMMDevice dev; Marshal.ThrowExceptionForHR(en.GetDefaultAudioEndpoint(flow, flow == 1 ? 2 : 1, out dev));
    Guid g = new Guid(iid); object o; Marshal.ThrowExceptionForHR(dev.Activate(ref g, 23, IntPtr.Zero, out o)); return o;
  }
  static Native.IAudioEndpointVolume End(int flow) { return (Native.IAudioEndpointVolume)Activate(flow, "5CDF2C82-841E-4546-9722-0CF74078229A"); }
  public static double GetMaster(int f) { float v; End(f).GetMasterVolumeLevelScalar(out v); return Math.Round(v, 2); }
  public static void SetMaster(int f, float v) { End(f).SetMasterVolumeLevelScalar(Math.Max(0, Math.Min(1, v)), ref none); }
  public static bool Muted(int f) { bool m; End(f).GetMute(out m); return m; }
  public static void MuteMaster(int f, bool on) { End(f).SetMute(on, ref none); }
  static IEnumerable<KeyValuePair<string, Native.IAudioSessionControl2>> Sessions() {
    var mgr = (Native.IAudioSessionManager2)Activate(0, "77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F");
    Native.IAudioSessionEnumerator en; mgr.GetSessionEnumerator(out en); int n; en.GetCount(out n);
    for (int i = 0; i < n; i++) {
      object o; en.GetSession(i, out o); var c = o as Native.IAudioSessionControl2; if (c == null) continue;
      uint pid; c.GetProcessId(out pid); int st; c.GetState(out st); if (st == 2) continue;
      string path = pid == 0 ? "System sounds" : Native.ProcPath(pid);
      if (path != null) yield return new KeyValuePair<string, Native.IAudioSessionControl2>(path, c);
    }
  }
  public static List<object> Apps() {
    var seen = new Dictionary<string, object>();
    foreach (var s in Sessions()) { if (seen.ContainsKey(s.Key)) continue; float v; ((Native.ISimpleAudioVolume)s.Value).GetMasterVolume(out v); seen[s.Key] = Program.D("app", s.Key, "v", Math.Round(v, 2)); }
    return seen.Values.ToList();
  }
  public static void SetApp(string app, float v) { foreach (var s in Sessions()) if (s.Key == app) ((Native.ISimpleAudioVolume)s.Value).SetMasterVolume(Math.Max(0, Math.Min(1, v)), ref none); }
}

static class Native {
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  [StructLayout(LayoutKind.Sequential)] public struct SIZE { public int cx, cy; }
  [StructLayout(LayoutKind.Sequential)] public struct MONITORINFO { public int cbSize; public RECT rcMonitor, rcWork; public uint flags; }
  [StructLayout(LayoutKind.Sequential)] public struct APPBARDATA { public uint cbSize; public IntPtr hWnd; public uint uCallbackMessage, uEdge; public RECT rc; public IntPtr lParam; }
  [StructLayout(LayoutKind.Sequential)] public struct MEMORYSTATUSEX { public uint dwLength, dwMemoryLoad; public ulong a, b, c, d, e, f, g; }
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] public struct PHYSICAL_MONITOR { public IntPtr h; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string name; }
  [StructLayout(LayoutKind.Sequential)] public struct DIBSECTION {
    public int bmType, bmWidth, bmHeight, bmWidthBytes; public ushort bmPlanes, bmBitsPixel; public IntPtr bmBits;
    public uint biSize; public int biWidth, biHeight; public ushort biPlanes, biBitCount; public uint biCompression, biSizeImage; public int biX, biY; public uint biUsed, biImportant;
    public uint m0, m1, m2; public IntPtr dshSection; public uint dsOffset;
  }
  public delegate IntPtr HookProc(int n, IntPtr w, IntPtr l);
  [StructLayout(LayoutKind.Sequential)] public struct MSG { public IntPtr h; public uint m; public IntPtr w, l; public uint t; public int x, y; }
  [DllImport("user32")] public static extern IntPtr SetWindowsHookEx(int id, HookProc p, IntPtr mod, uint thread);
  [DllImport("user32")] public static extern bool UnhookWindowsHookEx(IntPtr h);
  [DllImport("user32")] public static extern IntPtr CallNextHookEx(IntPtr h, int n, IntPtr w, IntPtr l);
  [DllImport("user32")] public static extern int GetMessage(out MSG m, IntPtr h, uint a, uint b);
  [DllImport("user32")] public static extern bool PostThreadMessage(uint t, uint m, IntPtr w, IntPtr l);
  [DllImport("user32")] public static extern void keybd_event(byte vk, byte scan, uint f, IntPtr x);
  [DllImport("user32")] public static extern bool AllowSetForegroundWindow(int pid);
  [DllImport("kernel32")] public static extern uint GetCurrentThreadId();
  [DllImport("kernel32", CharSet = CharSet.Unicode)] public static extern IntPtr GetModuleHandle(string n);
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32")] public static extern IntPtr GetShellWindow();
  [DllImport("user32")] public static extern IntPtr GetDesktopWindow();
  [DllImport("user32")] public static extern bool SetProcessDpiAwarenessContext(IntPtr c);
  [DllImport("user32", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32")] public static extern IntPtr MonitorFromWindow(IntPtr h, uint f);
  [DllImport("user32", CharSet = CharSet.Unicode, EntryPoint = "GetMonitorInfoW")] public static extern bool GetMonitorInfo(IntPtr h, ref MONITORINFO m);
  [DllImport("user32")] public static extern bool IsZoomed(IntPtr h);
  [DllImport("user32")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32", EntryPoint = "GetWindowLongW")] public static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("user32", EntryPoint = "SetWindowLongW")] public static extern int SetWindowLong(IntPtr h, int i, int v);
  [DllImport("user32", EntryPoint = "SetWindowLongPtrW")] static extern IntPtr SetWindowLongPtr(IntPtr h, int i, IntPtr v);
  public static void SetOwner(IntPtr h, IntPtr o) { if (IntPtr.Size == 8) SetWindowLongPtr(h, -8, o); else SetWindowLong(h, -8, o.ToInt32()); }
  [DllImport("user32")] public static extern IntPtr GetWindow(IntPtr h, uint c);
  [DllImport("user32")] public static extern bool EnumWindows(EnumProc p, IntPtr l);
  [DllImport("user32", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindowEx(IntPtr p, IntPtr a, string c, string t);
  [DllImport("user32")] public static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int w, int hh, uint f);
  [DllImport("user32")] public static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32")] public static extern void SwitchToThisWindow(IntPtr h, bool alt);
  [DllImport("user32")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32")] public static extern IntPtr GetDC(IntPtr h);
  [DllImport("user32")] public static extern int ReleaseDC(IntPtr h, IntPtr d);
  [DllImport("user32")] public static extern uint GetClipboardSequenceNumber();
  [DllImport("user32")] public static extern bool IsClipboardFormatAvailable(uint f);
  [DllImport("user32", CharSet = CharSet.Unicode)] public static extern uint RegisterClipboardFormat(string s);
  [DllImport("user32", EntryPoint = "SendMessageTimeoutW")] public static extern IntPtr SendMessageTimeout(IntPtr h, uint m, IntPtr w, IntPtr l, uint f, uint ms, out IntPtr r);
  [DllImport("user32", EntryPoint = "GetClassLongPtrW")] public static extern IntPtr GetClassLongPtr(IntPtr h, int i);
  [DllImport("gdi32")] public static extern bool SetDeviceGammaRamp(IntPtr dc, ushort[] r);
  [DllImport("gdi32")] public static extern bool DeleteObject(IntPtr h);
  [DllImport("gdi32", EntryPoint = "GetObjectW")] public static extern int GetObject(IntPtr h, int n, ref DIBSECTION d);
  [DllImport("dwmapi")] public static extern int DwmGetWindowAttribute(IntPtr h, int a, out int v, int s);
  [DllImport("shell32")] public static extern int SHQueryUserNotificationState(out int s);
  [DllImport("shell32")] public static extern IntPtr SHAppBarMessage(uint m, ref APPBARDATA d);
  [DllImport("shell32", CharSet = CharSet.Unicode)] public static extern int SHCreateItemFromParsingName(string p, IntPtr c, ref Guid g, [MarshalAs(UnmanagedType.Interface)] out object o);
  [DllImport("kernel32")] public static extern ulong GetTickCount64();
  [DllImport("kernel32")] public static extern bool GetSystemTimes(out long i, out long k, out long u);
  [DllImport("kernel32")] public static extern bool GlobalMemoryStatusEx(ref MEMORYSTATUSEX m);
  [DllImport("kernel32")] static extern IntPtr OpenProcess(uint a, bool i, uint pid);
  [DllImport("kernel32")] static extern bool CloseHandle(IntPtr h);
  [DllImport("kernel32", CharSet = CharSet.Unicode)] static extern bool QueryFullProcessImageName(IntPtr h, uint f, StringBuilder s, ref int n);
  [DllImport("kernel32", CharSet = CharSet.Unicode)] static extern int GetApplicationUserModelId(IntPtr h, ref uint n, StringBuilder s);
  [DllImport("dxva2")] public static extern bool GetNumberOfPhysicalMonitorsFromHMONITOR(IntPtr h, out uint n);
  [DllImport("dxva2", CharSet = CharSet.Unicode)] public static extern bool GetPhysicalMonitorsFromHMONITOR(IntPtr h, uint n, [Out] PHYSICAL_MONITOR[] a);
  [DllImport("dxva2", CharSet = CharSet.Unicode)] public static extern bool DestroyPhysicalMonitors(uint n, PHYSICAL_MONITOR[] a);
  [DllImport("dxva2")] public static extern bool GetMonitorBrightness(IntPtr h, out uint lo, out uint cur, out uint hi);
  [DllImport("dxva2")] public static extern bool SetMonitorBrightness(IntPtr h, uint v);

  public static string Class(IntPtr h) { var s = new StringBuilder(256); GetClassName(h, s, 256); return s.ToString(); }
  public static string Title(IntPtr h) { var s = new StringBuilder(512); GetWindowText(h, s, 512); return s.ToString(); }
  static T Open<T>(uint pid, Func<IntPtr, T> f) { IntPtr h = OpenProcess(0x1000, false, pid); if (h == IntPtr.Zero) return default(T); try { return f(h); } finally { CloseHandle(h); } }
  public static string ProcPath(uint pid) { return Open(pid, h => { var s = new StringBuilder(1024); int n = 1024; return QueryFullProcessImageName(h, 0, s, ref n) ? s.ToString() : null; }); }
  public static string ProcName(uint pid) { string p = ProcPath(pid); return p == null ? null : p.Substring(p.LastIndexOf('\\') + 1); }
  public static string Aumid(uint pid) { return Open(pid, h => { var s = new StringBuilder(256); uint n = 256; return GetApplicationUserModelId(h, ref n, s) == 0 ? s.ToString() : null; }); }

  [StructLayout(LayoutKind.Sequential, Pack = 4)] public struct PROPKEY { public Guid g; public uint id; }
  [StructLayout(LayoutKind.Explicit, Size = 24)] public struct PROPVAR { [FieldOffset(0)] public ushort vt; [FieldOffset(8)] public IntPtr p; }
  [ComImport, Guid("886d8eeb-8cf2-4446-8d02-cdba1dbdcf99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IPropertyStore { [PreserveSig] int GetCount(out uint n); [PreserveSig] int GetAt(uint i, out PROPKEY k); [PreserveSig] int GetValue(ref PROPKEY k, out PROPVAR v); }
  [DllImport("shell32")] static extern int SHGetPropertyStoreForWindow(IntPtr h, ref Guid g, [MarshalAs(UnmanagedType.Interface)] out IPropertyStore s);
  [DllImport("ole32")] static extern int PropVariantClear(ref PROPVAR v);
  // Only Store apps (their id holds a "!") can be opened by this id, so ignore the rest.
  public static string WindowAppId(IntPtr h) {
    try {
      Guid g = new Guid("886d8eeb-8cf2-4446-8d02-cdba1dbdcf99"); IPropertyStore s; if (SHGetPropertyStoreForWindow(h, ref g, out s) != 0) return null;
      var k = new PROPKEY { g = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"), id = 5 }; PROPVAR v; if (s.GetValue(ref k, out v) != 0) return null;
      string r = v.vt == 31 ? Marshal.PtrToStringUni(v.p) : null; PropVariantClear(ref v); Marshal.ReleaseComObject(s); return r != null && r.Contains("!") ? r : null;
    } catch { return null; }
  }

  [ComImport, Guid("bcc18b79-ba16-442f-80c4-8a59c30c463b"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IShellItemImageFactory { [PreserveSig] int GetImage(SIZE s, int f, out IntPtr h); }
  [ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IMMDeviceEnumerator { [PreserveSig] int EnumAudioEndpoints(int f, int m, out IntPtr o); [PreserveSig] int GetDefaultAudioEndpoint(int f, int r, out IMMDevice d); }
  [ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IMMDevice { [PreserveSig] int Activate(ref Guid g, int c, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o); }
  [ComImport, Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IAudioEndpointVolume {
    [PreserveSig] int a(IntPtr p); [PreserveSig] int b(IntPtr p); [PreserveSig] int GetChannelCount(out uint n); [PreserveSig] int SetMasterVolumeLevel(float v, ref Guid g);
    [PreserveSig] int SetMasterVolumeLevelScalar(float v, ref Guid g); [PreserveSig] int GetMasterVolumeLevel(out float v); [PreserveSig] int GetMasterVolumeLevelScalar(out float v);
    [PreserveSig] int c(uint n, float v, ref Guid g); [PreserveSig] int d(uint n, float v, ref Guid g); [PreserveSig] int e(uint n, out float v); [PreserveSig] int f(uint n, out float v);
    [PreserveSig] int SetMute([MarshalAs(UnmanagedType.Bool)] bool m, ref Guid g); [PreserveSig] int GetMute([MarshalAs(UnmanagedType.Bool)] out bool m);
  }
  [ComImport, Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IAudioSessionManager2 { [PreserveSig] int a(IntPtr g, int f, out IntPtr o); [PreserveSig] int b(IntPtr g, int f, out IntPtr o); [PreserveSig] int GetSessionEnumerator(out IAudioSessionEnumerator e); }
  [ComImport, Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IAudioSessionEnumerator { [PreserveSig] int GetCount(out int n); [PreserveSig] int GetSession(int i, [MarshalAs(UnmanagedType.IUnknown)] out object o); }
  [ComImport, Guid("bfb7ff88-7239-4fc9-8fa2-07c950be9c6d"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IAudioSessionControl2 {
    [PreserveSig] int GetState(out int s); [PreserveSig] int b(out IntPtr p); [PreserveSig] int c(IntPtr p, IntPtr g); [PreserveSig] int d(out IntPtr p); [PreserveSig] int e(IntPtr p, IntPtr g);
    [PreserveSig] int f(out Guid g); [PreserveSig] int g(IntPtr p, IntPtr q); [PreserveSig] int h(IntPtr p); [PreserveSig] int i(IntPtr p);
    [PreserveSig] int j(out IntPtr p); [PreserveSig] int k(out IntPtr p); [PreserveSig] int GetProcessId(out uint pid);
  }
  [ComImport, Guid("87CE5498-68D6-44E5-9215-6DA47EF883D8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface ISimpleAudioVolume { [PreserveSig] int SetMasterVolume(float v, ref Guid g); [PreserveSig] int GetMasterVolume(out float v); }
}
