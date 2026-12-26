import {execFile} from 'node:child_process';
import {join} from 'node:path';
// Hand only base64 bytes over stdin. Names and vectors never appear in argv.
export function protect(data:Buffer,wrap:boolean){
  const script="$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Security; "+
    "$src=[Convert]::FromBase64String([Console]::In.ReadToEnd()); "+
    "$dst=[Security.Cryptography.ProtectedData]::"+(wrap?'Protect':'Unprotect')+
    "($src,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser); "+
    "[Console]::Write([Convert]::ToBase64String($dst))";
  return new Promise<Buffer>((resolve,reject)=>{
    const ps=execFile(join(process.env.SystemRoot!,'System32/WindowsPowerShell/v1.0/powershell.exe'),
      ['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,timeout:6500,maxBuffer:3*1024*1024},
      (error,result)=>error?reject(Error('Profile storage unavailable')):resolve(Buffer.from(result,'base64')));
    ps.stdin!.on('error',()=>reject(Error('Profile storage unavailable')));
    ps.stdin!.end(data.toString('base64'));
  });
}
