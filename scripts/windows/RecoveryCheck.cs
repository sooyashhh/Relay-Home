// Development-only entry point. Compile with the real Launcher.cs, no payload.
using System;
using System.Diagnostics;
using System.IO;
using System.Threading;

internal static class RecoveryCheck {
    static Process FixtureDatabase(string dir) {
        string image=Path.Combine(dir,"mongodb","mongod.exe");
        foreach(var p in Process.GetProcessesByName("mongod")) {
            try {
                if(String.Equals(p.MainModule.FileName,image,StringComparison.OrdinalIgnoreCase))return p;
            } catch(System.ComponentModel.Win32Exception) {} catch(InvalidOperationException) {}
            p.Dispose();
        }
        throw new Exception("No database in temporary fixture");
    }
    static int Main(string[] args) {
        string dir=AppDomain.CurrentDomain.BaseDirectory;
        if (!File.Exists(Path.Combine(dir,"isolated.test")) || args.Length!=1)
            throw new Exception("Use recovery-check.ps1");
        var data=Path.Combine(dir,"fixture");
        Directory.CreateDirectory(data);
        bool fresh=args[0]=="--auto";
        var nodePath=fresh?Environment.GetEnvironmentVariable("RELAY_FIXTURE_NODE"):args[0];
        var storage=Path.Combine(data,"database","WiredTiger");
        if(fresh&&(!File.Exists(storage)||String.IsNullOrEmpty(nodePath)))throw new Exception("Missing prior fixture");
        int launches=0, retries=0;
        bool ready=false;
        Func<int> start=delegate {
            launches++;ready=false;
            var info=new ProcessStartInfo(nodePath,Launcher.RuntimeArgs(false,false,true));
            info.WorkingDirectory=dir;
            info.UseShellExecute=false;
            info.CreateNoWindow=true;
            info.RedirectStandardInput=true;
            info.RedirectStandardOutput=true;
            info.RedirectStandardError=true;
            foreach (string key in new[]{"RELAY_HOME_BIND","RELAY_HOME_HOST","RELAY_HOME_CERT","RELAY_HOME_KEY","NODE_PATH","NODE_OPTIONS"})
                info.EnvironmentVariables.Remove(key);
            info.EnvironmentVariables["RELAY_HOME_DATA"]=data;
            using(var node=Process.Start(info))
            using(var job=HubJob.Attach(node))
            using(var started=new ManualResetEvent(false))
            using(var off=new ManualResetEvent(false)){
                if(!job.Attached)throw new Exception("Isolated job not attached");
                node.OutputDataReceived+=(s,e)=>{
                    if(e.Data=="READY")started.Set();
                    if(e.Data=="GUARD off")off.Set();
                };
                node.ErrorDataReceived+=(s,e)=>{ if(!String.IsNullOrEmpty(e.Data))Console.WriteLine("Runtime stderr during launch "+launches); };
                node.BeginOutputReadLine();node.BeginErrorReadLine();
                if(!started.WaitOne(45000)||!off.WaitOne(5000))throw new Exception("No disarmed ready state");
                ready=true;
                Console.WriteLine("Disarmed hub ready "+launches);
                using(var db=FixtureDatabase(dir)){
                    if(!String.Equals(db.MainModule.FileName,Path.Combine(dir,"mongodb","mongod.exe"),StringComparison.OrdinalIgnoreCase))
                        throw new Exception("Unexpected DB image");
                    if(fresh)node.StandardInput.WriteLine("quit");
                    else if(launches==1)node.Kill();
                    else if(launches==2)db.Kill();
                    else node.StandardInput.WriteLine("quit");
                    if(!node.WaitForExit(30000))throw new Exception("Runtime failed to exit");
                    job.Dispose();
                    if(!db.WaitForExit(10000))throw new Exception("Fixture DB survived job cleanup");
                    if((!fresh&&launches<3)==(node.ExitCode==0))throw new Exception("Unexpected runtime exit");
                    return node.ExitCode;
                }
            }
        };
        int exit=HubRecovery.Supervise(start,()=>ready,()=>false,i=>{ retries++;Console.WriteLine("Restart "+i); });
        if(fresh){
            if(launches!=1||exit!=0||retries!=0)throw new Exception("Fresh sign-in failed");
            Console.WriteLine("PASS fresh --auto process with previous fixture, disarmed and clean exit");
            return 0;
        }
        if(launches!=3||exit!=0||retries!=2)throw new Exception("Crash recovery");
        string self=Path.Combine(dir,"check.exe");
        if(!String.Equals(Launcher.AutoCommand,"\""+self+"\" --auto",StringComparison.OrdinalIgnoreCase))
            throw new Exception("Invalid startup command");
        var stamp=File.GetCreationTimeUtc(storage);
        var login=new ProcessStartInfo(self,"--auto");
        login.UseShellExecute=false;
        login.CreateNoWindow=true;
        login.WorkingDirectory=Path.GetTempPath();
        login.EnvironmentVariables["RELAY_FIXTURE_NODE"]=nodePath;
        using(var child=Process.Start(login)){
            if(!child.WaitForExit(90000)||child.ExitCode!=0||stamp!=File.GetCreationTimeUtc(storage))
                throw new Exception("Sign-in relaunch did not preserve storage");
        }
        int calls=0;
        if(HubRecovery.Supervise(()=>{calls++;return 1;},()=>false,()=>false,i=>{})!=1||calls!=1)
            throw new Exception("Unexpected startup retry");
        calls=0;
        if(HubRecovery.Supervise(()=>{calls++;return 1;},()=>true,()=>false,i=>{})!=1||calls!=4)
            throw new Exception("Retry cap");
        calls=0;
        bool stop=false;
        HubRecovery.Supervise(()=>{calls++;return 1;},()=>true,()=>stop,i=>{stop=true;});
        if(calls!=1)throw new Exception("Restart after stop");
        Console.WriteLine("PASS real hub and isolated database crashes, disarmed restarts, normal quit, cap and cancellation");
        return 0;
    }
}
