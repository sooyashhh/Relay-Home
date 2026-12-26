import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join, isAbsolute } from 'node:path';
import { promisify } from 'node:util';

const run=promisify(execFile);
export async function bridge(adb:string,serial:string,port:number) {
  const call=async(...args:string[])=>(await run(adb,['-s',serial,'reverse',...args],{windowsHide:true,timeout:8000})).stdout;
  const endpoint='tcp:'+port;
  async function match(){
    const rule=(await call('--list')).split(/\r?\n/).map(row=>row.trim().split(/\s+/)).find(r=>r.at(-2)===endpoint);
    if(rule&&rule.at(-1)!==endpoint)throw Error('Port in use');
    return !!rule;
  }
  const existing=await match();
  if(!existing)await call('--no-rebind',endpoint,endpoint);
  return async()=>{if(!existing&&await match())await call('--remove',endpoint);};
}

export async function connectUsb(data:string,port:number){
  const configured=await readFile(join(data,'platform-tools.txt'),'utf8').catch(()=>'');
  const sdk=process.env.ANDROID_HOME||join(process.env.LOCALAPPDATA!,'Android','Sdk');
  const adb=configured.trim()||join(sdk,'platform-tools','adb.exe');
  if(!isAbsolute(adb)||!/[\\/]platform-tools[\\/]adb\.exe$/i.test(adb))throw Error('Missing Android SDK');
  // -d requires one USB device. Pin this mapping to that serial for cleanup.
  const {stdout}=await run(adb,['-d','get-serialno'],{windowsHide:true,timeout:8000});
  const serial=stdout.trim();
  if(!serial||serial==='unknown'||serial.startsWith('emulator-'))throw Error('Connect one phone');
  return bridge(adb,serial,port);
}
