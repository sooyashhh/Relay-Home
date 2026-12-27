using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Win32;
using System.Runtime.InteropServices;

[assembly: AssemblyTitle("Relay Home")]
[assembly: AssemblyProduct("Smart Home Security and Emergency Alert System")]
[assembly: AssemblyVersion("1.14.0.0")]

internal static class Launcher {
    static bool check;
    static bool automatic;
    static EventWaitHandle reopen;
    static string guard="off";
    static bool nightActive;
    const string RunKey=@"Software\Microsoft\Windows\CurrentVersion\Run";
    const string RunName="Relay Home Guard";
    internal static string AutoCommand { get { return "\""+Application.ExecutablePath+"\" --auto"; } }
    internal static string RuntimeArgs(bool checkMode,bool edge,bool signIn) {
        return "demo.cjs"+(checkMode?" --check":"")+(edge?" --edge":"")+(signIn?" --auto":"");
    }
    [DllImport("kernel32.dll")]
    static extern uint SetThreadExecutionState(uint state);
    static void UpdatePower() {
        if(SetThreadExecutionState(guard!="off"||nightActive?0x80000001u:0x80000000u)==0 && nightActive)
            Notify("Could not prevent idle sleep. Keep the laptop awake during the check.",true);
    }
    static void Notify(string body, bool danger=false) {
        if (tray!=null && !quitting) tray.ShowBalloonTip(6000,"Relay Home",body,danger?ToolTipIcon.Warning:ToolTipIcon.Info);
    }
    static void Guard(string state) {
        guard=state;
        bool active=state!="off";
        UpdatePower();
        string text=state=="lost"?"Camera feed interrupted":
            state=="detailChange"?"Local detail changed near opening":
            state=="intrusion"?"Person entered the protected area":
            state=="personSeen"?"Person detected - Identity unconfirmed":
            state=="unmatched"?"Face not matched - Check the visitor":
            state=="groupSeen"?"Multiple people - Check everyone":
            state=="visionLost"?"Person or face analysis unavailable":
            state=="replayRisk"?"Possible photo or video replay":
            state=="loitering"?"Person lingering in camera view":
            state=="possibleFall"?"Possible fall - check on the person":
            state=="returnVisits"?"Repeated visits within 90 seconds":
            state=="repeatAttempts"?"Repeated activity at the opening":
            state=="doorPass"?"Motion across doorway":state=="windowPass"?"Motion across window":
            state=="secondPass"?"Another crossing detected":state=="sceneShift"?"Camera view shifted or obstructed":
            state=="doorChange"?"Door view changed for 5 seconds":state=="windowChange"?"Window view changed for 5 seconds":
            state=="disturbance"?"Repeated movement near opening":state=="sustained"?"Sustained movement near opening":
            state=="changed"?"Item area changed":state=="movement"?"Motion in watched area":
            state=="obscured"?"View obscured":state=="background"?"Tray camera armed":
            state=="phone"?"Android camera armed":state=="laptop"?"Laptop camera armed":"Camera off";
        tray.Text="Relay Home | "+text;
        if(active) Notify(text+". Open Relay Home to check.",state!="background"&&state!="phone"&&state!="laptop");
    }
    static string root;
    static Form splash;
    static Label status;
    static NotifyIcon tray;
    static Process runtime;
    static volatile bool quitting;
    static volatile bool ready;
    static bool recovering;
    static string failure = "";
    static readonly object logLock = new object();

    static void Log(string message) {
        lock(logLock) {
            File.AppendAllText(Path.Combine(root, "launcher.log"), DateTime.Now.ToString("s") + " " + message + Environment.NewLine);
        }
    }
    static void UI(Action action) {
        if (!check && !splash.IsDisposed) splash.BeginInvoke(action);
    }
    static void Status(string message) {
        Log(message);
        UI(delegate { status.Text = message; });
    }
    static string Extract() {
        using (Stream stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("payload"))
        using (SHA256 hash = SHA256.Create()) {
            string id = BitConverter.ToString(hash.ComputeHash(stream)).Replace("-", "").Substring(0, 20);
            string path = Path.Combine(root, "runtime-" + id);
            string marker = Path.Combine(path, "ready");
            if (File.Exists(marker) && File.Exists(Path.Combine(path,"node.exe")) &&
                File.Exists(Path.Combine(path,"decoder","ffmpeg.exe")) &&
                Directory.GetFiles(Path.Combine(path,"decoder"),"*.dll").Length == 7 &&
                File.Exists(Path.Combine(path,"mongodb","mongod.exe")) && File.Exists(Path.Combine(path,"demo.cjs"))) {
                Log("Using prepared runtime " + id);
                return path;
            }
            Status("Preparing your first launch");
            stream.Position = 0;
            Directory.CreateDirectory(path);
            using (ZipArchive zip = new ZipArchive(stream, ZipArchiveMode.Read)) {
                foreach (ZipArchiveEntry entry in zip.Entries) {
                    string file = Path.GetFullPath(Path.Combine(path,entry.FullName));
                    if (!file.StartsWith(path + Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase))
                        throw new InvalidDataException("Unexpected file in local application package.");
                    Directory.CreateDirectory(Path.GetDirectoryName(file));
                    entry.ExtractToFile(file,true);
                }
            }
            File.WriteAllText(marker,id);
            return path;
        }
    }
    static void Send(string command) {
        try {
            if (runtime != null && !runtime.HasExited) runtime.StandardInput.WriteLine(command);
        } catch (InvalidOperationException) {} catch (IOException) {}
    }
    static void Stop() {
        if((guard!="off"||nightActive) && MessageBox.Show("A watch or connection check is active. Exiting stops monitoring and the Wi-Fi link. Exit anyway?",
            "Relay Home",MessageBoxButtons.YesNo,MessageBoxIcon.Warning,MessageBoxDefaultButton.Button2)!=DialogResult.Yes)return;
        quitting = true;
        Send("quit");
        status.Text = "Closing the local session";
        splash.Show();
    }
    static System.Windows.Forms.Timer siren;
    static System.Windows.Forms.Timer supply;
    static void Alarm(bool on) {
        if(siren!=null){siren.Stop();siren.Dispose();siren=null;}
        if(!on)return;
        var end=DateTime.UtcNow.AddSeconds(20);
        siren=new System.Windows.Forms.Timer { Interval=1100 };
        siren.Tick+=delegate {
            if(DateTime.UtcNow>=end)Alarm(false);
            else System.Media.SystemSounds.Hand.Play();
        };
        System.Media.SystemSounds.Hand.Play();
        siren.Start();
    }
    static void Output(string line) {
        if (line == null) return;
        if (line.StartsWith("WIFI ")) {
            string[] parts=line.Split(' ');
            if(parts.Length==4 && parts[3].Length==24) UI(delegate {
                string id="";
                for(int n=0;n<24;n+=4) id+=parts[3].Substring(n,4)+" ";
                MessageBox.Show("On Android open Pair over Wi-Fi.\n\nLaptop IP address     "+parts[1]+
                    "\n\nLaptop identity\n"+id+"\n\nOnly continue if every group matches.\nWi-Fi code     "+parts[2]+
                    "\n\nValid for five minutes. Pairing replaces the prior receiver. For a linked camera use Theft watch > Link Android camera after pairing.",
                    "Relay Home | Wi-Fi pairing",MessageBoxButtons.OK,MessageBoxIcon.Information);
            });
        } else if(line=="WIFI_ERROR") UI(delegate { Notify("Wi-Fi unavailable. Check your trusted network, address and port 4318, then pair again.",true); });
        else if(line=="WIFI_OFF") UI(delegate { Notify("Wi-Fi access disabled. The saved receiver has been removed."); });
        else if(line=="VIEW_ERROR") UI(delegate { Notify("Unable to reopen the windows. Check Chrome or Edge.",true); });
        else if(line=="TRAY") UI(delegate { Notify("Still running. Double-click this icon to reopen Relay Home."); });
        else if(line=="TONE") UI(delegate { System.Media.SystemSounds.Exclamation.Play(); });
        else if(line=="PHONE_SOS") UI(delegate { Notify("SOS from your paired Android phone. Check on the household.",true); Alarm(true); });
        else if(line=="SOS_ON") UI(delegate { Alarm(true); });
        else if(line=="SOS_OFF") UI(delegate { Alarm(false); });
        else if(line.StartsWith("GUARD ")) UI(delegate { Guard(line.Substring(6)); });
        else if(line=="NIGHT_ON"||line=="NIGHT_OFF") UI(delegate {
            nightActive=line=="NIGHT_ON";
            UpdatePower();
            Notify(nightActive?"Checking phone connection for 8 hours. Leave the laptop powered with its lid open.":"Connection check ended. Open Relay Home for the result.");
        });
        else if (line.StartsWith("PAIR ")) {
            string[] parts = line.Split(' ');
            if (parts.Length == 3) UI(delegate {
                MessageBox.Show("Laptop endpoint   " + parts[1] + "\n\nViewer code   " + parts[2] +
                    "\n\nFor alerts, enter this viewer code in Pair resident device within five minutes.\n\nFor a phone camera, use Theft watch > Link Android camera on the laptop for a separate code.",
                    "Relay Home | Pair Android", MessageBoxButtons.OK, MessageBoxIcon.Information);
            });
        } else if (line=="USB_ERROR") {
            UI(delegate { MessageBox.Show("Connect one unlocked Android phone by USB. Authorize debugging only on your trusted PC. Check Android SDK Platform-Tools and try again. The phone camera also works on its own.", "Relay Home | USB connection"); });
        } else if (line.StartsWith("STATUS ")) Status(line.Substring(7));
        else if (line == "READY") {
            ready=true;
            Log(automatic?"Tray ready":"Security home ready");
            UI(delegate { if (!quitting) { tray.Visible=true; splash.Hide();
                if(recovering) Notify("Hub restarted. Monitoring is off. Open Relay Home and arm your camera again.",true);
                else if(automatic)Notify("Started at sign-in. Double-click to open and arm a camera.");
            } });
        } else if (line.StartsWith("BROWSER ") || line.StartsWith("PASS ") || line.StartsWith("RESTORED ")) Log(line);
    }
    static int Run(bool edge) {
        try {
            string path = Extract();
            var start = new ProcessStartInfo(Path.Combine(path,"node.exe"),
                RuntimeArgs(check,edge,automatic));
            start.WorkingDirectory = path;
            start.UseShellExecute = false;
            start.CreateNoWindow = true;
            start.RedirectStandardInput = true;
            start.RedirectStandardOutput = true;
            start.RedirectStandardError = true;
            start.EnvironmentVariables["RELAY_HOME_DATA"] = root;
            foreach (string key in new [] {"NODE_OPTIONS","NODE_PATH","RELAY_ENTRY_MODEL","DEBUG","PWDEBUG"})
                start.EnvironmentVariables.Remove(key);
            using (var process = new Process()) {
                process.StartInfo = start;
                process.OutputDataReceived += (s,e) => Output(e.Data);
                process.ErrorDataReceived += (s,e) => {
                    if (!String.IsNullOrWhiteSpace(e.Data)) {
                        if (failure.Length==0) failure = e.Data;
                        Log(e.Data);
                    }
                };
                process.Start();
                using(var job=HubJob.Attach(process)) {
                if(!job.Attached)Log("Child process cleanup unavailable under current Windows job policy");
                runtime=process;
                process.BeginOutputReadLine();
                process.BeginErrorReadLine();
                if (quitting) Send("quit");
                process.WaitForExit();
                runtime=null;
                Log("Stopped " + process.ExitCode);
                return process.ExitCode;
                }
            }
        } catch(Exception ex) {
            failure = ex.Message;
            try {Log(failure);} catch (IOException) {}
            return 1;
        }
    }

    static void MakeControls() {
        supply=new System.Windows.Forms.Timer {Interval=1500};
        supply.Tick+=delegate {
            var mode=SystemInformation.PowerStatus.PowerLineStatus;
            Send("supply "+(mode==PowerLineStatus.Online?"ac":mode==PowerLineStatus.Offline?"battery":"unknown"));
        };
        supply.Start();
        splash = new Form { Text="Relay Home", StartPosition=FormStartPosition.CenterScreen,
            FormBorderStyle=FormBorderStyle.FixedDialog, ControlBox=false, ClientSize=new Size(386,128),
            BackColor=Color.FromArgb(248,247,240), AutoScaleMode=AutoScaleMode.Dpi };
        splash.Controls.Add(new Label {Text="Relay Home",AutoSize=true,Location=new Point(22,17),
            Font=new Font("Segoe UI",16,FontStyle.Bold),ForeColor=Color.FromArgb(28,70,61)});
        status = new Label { Text="Opening Relay Home", Location=new Point(24,57), Size=new Size(350,26),
            Font=new Font("Segoe UI",10),ForeColor=Color.FromArgb(32,53,50)};
        splash.Controls.Add(status);
        splash.Controls.Add(new ProgressBar {Location=new Point(26,94),Size=new Size(332,6), Style=ProgressBarStyle.Marquee});
        var menu=new ContextMenuStrip();
        menu.Items.Add("Show Relay Home",null,(s,e)=>Send("show"));
        var startup=new ToolStripMenuItem("Start at Windows sign-in");
        using(var key=Registry.CurrentUser.OpenSubKey(RunKey))
            startup.Checked=key!=null && (string)key.GetValue(RunName)==AutoCommand;
        startup.Click+=(s,e)=>{
            try {
                using(var key=Registry.CurrentUser.CreateSubKey(RunKey)) {
                    string saved=key.GetValue(RunName) as string;
                    if(saved!=null && saved!=AutoCommand)throw new InvalidOperationException();
                    if(saved==null)key.SetValue(RunName,AutoCommand); else key.DeleteValue(RunName);
                    startup.Checked=saved==null;
                    Notify(startup.Checked?"Relay Home will start in the tray at sign-in. Cameras require arming.":"Sign-in startup disabled.");
                }
            }catch(Exception){Notify("Could not change startup. Check the existing startup entry.",true);}
        };
        menu.Items.Add(startup);
        menu.Items.Add("Pair Android over Wi-Fi",null,(s,e)=>{
            if(MessageBox.Show("Use only on a trusted home network. Enable the encrypted phone listener on TCP port 4318 and restore it on future launches at this address? You can turn it off from this menu.",
                "Relay Home | Wi-Fi",MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)==DialogResult.Yes) Send("wifi");
        });
        menu.Items.Add("Disable Wi-Fi and forget phone",null,(s,e)=>{
            if(MessageBox.Show("Disconnect the Wi-Fi receiver and stop linked phone reports? Disarm linked watches first.",
                "Relay Home",MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)==DialogResult.Yes)Send("forget");
        });
        menu.Items.Add("Connect Android by USB",null,(s,e)=>Send("usb"));
        menu.Items.Add("Pair Android emulator",null,(s,e)=>Send("viewer"));
        menu.Items.Add("Exit Relay Home",null,(s,e)=>Stop());
        tray = new NotifyIcon {Text="Relay Home",Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath), ContextMenuStrip=menu};
        tray.DoubleClick += (s,e)=>Send("show");
    }
    [STAThread]
    static int Main(string[] args) {
        check=Array.IndexOf(args,"--check")>=0;
        automatic=Array.IndexOf(args,"--auto")>=0;
        bool edge=check && Array.IndexOf(args,"--edge")>=0;
        root=check ? Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"check data") :
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Relay Home");
        Application.EnableVisualStyles();
        try {
            Directory.CreateDirectory(root);
            bool first;
            using (var single = new Mutex(true, "Local\\RelayHomeViva"+(check?"Check":""),out first)) {
                if (!first) {
                    if (!check&&!automatic) {
                        try { using(var ev=EventWaitHandle.OpenExisting("Local\\RelayHomeShow13")) { ev.Set();return 0; } }
                        catch(WaitHandleCannotBeOpenedException){MessageBox.Show("Relay Home is already starting. Use the tray icon to show the windows.","Relay Home");}
                    }
                    return 2;
                }
                if (check) return Run(edge);
                MakeControls();
                reopen=new EventWaitHandle(false,EventResetMode.AutoReset,"Local\\RelayHomeShow13");
                var response=ThreadPool.RegisterWaitForSingleObject(reopen,(s,t)=>UI(delegate{Send("show");}),null,Timeout.Infinite,false);
                int code=1;
                splash.Shown += async delegate {
                    code=await Task.Run(()=>HubRecovery.Supervise(
                        delegate { ready=false; failure=""; return Run(false); },
                        ()=>ready,()=>quitting,
                        delegate(int attempt) {
                            automatic=true;
                            recovering=true;
                            Log("Hub interrupted. Restart attempt "+attempt);
                            UI(delegate {
                                Alarm(false);
                                nightActive=false;
                                Guard("off");
                                Notify("Hub interrupted. Monitoring stopped. Restarting without camera access.",true);
                            });
                        }));
                    tray.Visible=false;
                    if(code!=0&&!quitting) MessageBox.Show(splash,"Relay Home stopped. Monitoring is off.\n\n"+failure+"\n\nDetails in "+Path.Combine(root,"launcher.log"),"Relay Home",MessageBoxButtons.OK,MessageBoxIcon.Error);
                    splash.Close();
                };
                Application.Run(splash);
                response.Unregister(null);
                reopen.Dispose();
                SetThreadExecutionState(0x80000000u);
                tray.Dispose();
                return code;
            }
        } catch(Exception ex) {
            if(!check) MessageBox.Show(ex.Message,"Relay Home",MessageBoxButtons.OK,MessageBoxIcon.Error);
            return 1;
        }
    }
}

// A planned exit or a first-start configuration error is never a crash loop.
internal static class HubRecovery {
    internal static int Supervise(Func<int> launch, Func<bool> ready, Func<bool> stopping, Action<int> retry) {
        for(int attempt=0;;attempt++) {
            if(stopping())return 0;
            int code=launch();
            if(code==0||stopping()||attempt>=3||(!ready()&&attempt==0))return code;
            retry(attempt+1);
            for(int i=0;i<(10<<attempt)&&!stopping();i++)Thread.Sleep(100);
        }
    }
}

// Keep private Mongo, inference workers and decoders with their owning runtime.
// Only this unnamed job and its descendants are affected on unexpected exit.
internal sealed class HubJob : IDisposable {
    [StructLayout(LayoutKind.Sequential)]
    struct Limits {
        public long ProcessTime, JobTime;
        public uint Flags;
        public UIntPtr MinSet, MaxSet;
        public uint MaxProcesses;
        public UIntPtr Affinity;
        public uint Priority, Scheduling;
        public ulong ReadOps, WriteOps, OtherOps, ReadBytes, WriteBytes, OtherBytes;
        public UIntPtr ProcessMemory, JobMemory, PeakProcess, PeakJob;
    }
    [DllImport("kernel32.dll")] static extern IntPtr CreateJobObject(IntPtr attributes, string name);
    [DllImport("kernel32.dll")] static extern bool SetInformationJobObject(IntPtr job, int kind, ref Limits info, int size);
    [DllImport("kernel32.dll")] static extern bool AssignProcessToJobObject(IntPtr job, IntPtr process);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr handle);
    IntPtr handle;
    internal bool Attached {get; private set;}
    internal static HubJob Attach(Process process) {
        var job=new HubJob {handle=CreateJobObject(IntPtr.Zero,null)};
        if(job.handle!=IntPtr.Zero) {
            var limits=new Limits {Flags=0x2000};
            job.Attached=SetInformationJobObject(job.handle,9,ref limits,Marshal.SizeOf(typeof(Limits))) &&
                AssignProcessToJobObject(job.handle,process.Handle);
        }
        return job;
    }
    public void Dispose() {
        if(handle!=IntPtr.Zero)CloseHandle(handle);
        handle=IntPtr.Zero;
    }
}
