import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {X509Certificate,createHash,randomUUID} from 'node:crypto';
import {mkdir,writeFile,readFile,rename,unlink} from 'node:fs/promises';
import {join} from 'node:path';
import {networkInterfaces} from 'node:os';
import {BlockList,isIPv4} from 'node:net';
import {startHomeListener} from './home-listener';
import {interfaces} from './wireless';
import {protect} from './sealed';

type Home=Parameters<typeof startHomeListener>[0];
type Identity={root:string;key:string;cert:string;id:string};

// Generate the issuing key in a short-lived process. Only the public root,
// public server certificate and server key may leave that process.
async function issue(ip:string,id:string):Promise<Identity>{
  if(!isIPv4(ip))throw Error('Choose a home adapter');
  const script=String.raw`
using namespace System.Security.Cryptography
using namespace System.Security.Cryptography.X509Certificates
$ErrorActionPreference='Stop'
$ip='${ip}'
$now=[DateTimeOffset]::UtcNow
$issuer=[RSACng]::new(2048)
$server=[RSACng]::new(2048)
try {
  $request=[CertificateRequest]::new(('CN=Relay Home '+[guid]::NewGuid().ToString('N').Substring(0,12)),$issuer,[HashAlgorithmName]::SHA256,[RSASignaturePadding]::Pkcs1)
  $request.CertificateExtensions.Add([X509BasicConstraintsExtension]::new($true,$true,0,$true))
  $request.CertificateExtensions.Add([X509KeyUsageExtension]::new([X509KeyUsageFlags]::KeyCertSign -bor [X509KeyUsageFlags]::CrlSign,$true))
  $request.CertificateExtensions.Add([X509SubjectKeyIdentifierExtension]::new($request.PublicKey,$false))
  $root=$request.CreateSelfSigned($now.AddMinutes(-15),$now.AddDays(366))
  $req=[CertificateRequest]::new("CN=$ip",$server,[HashAlgorithmName]::SHA256,[RSASignaturePadding]::Pkcs1)
  $req.CertificateExtensions.Add([X509BasicConstraintsExtension]::new($false,$false,0,$true))
  $req.CertificateExtensions.Add([X509KeyUsageExtension]::new([X509KeyUsageFlags]::DigitalSignature -bor [X509KeyUsageFlags]::KeyEncipherment,$true))
  $san=[SubjectAlternativeNameBuilder]::new()
  $san.AddIpAddress([Net.IPAddress]::Parse($ip))
  $req.CertificateExtensions.Add($san.Build())
  $eku=[OidCollection]::new()
  [void]$eku.Add([Oid]::new('1.3.6.1.5.5.7.3.1'))
  $req.CertificateExtensions.Add([X509EnhancedKeyUsageExtension]::new($eku,$false))
  $leaf=$req.Create($root,$now.AddMinutes(-10),$now.AddDays(365),[guid]::NewGuid().ToByteArray())
  [PSCustomObject]@{root=[Convert]::ToBase64String($root.RawData);cert=[Convert]::ToBase64String($leaf.RawData);key=[Convert]::ToBase64String($server.Key.Export([CngKeyBlobFormat]::Pkcs8PrivateBlob))} | ConvertTo-Json -Compress
} finally {
  if($root){$root.Dispose()}
  $issuer.Dispose()
  $server.Dispose()
}
`;
  const {stdout}=await promisify(execFile)(join(process.env.SystemRoot!,'System32/WindowsPowerShell/v1.0/powershell.exe'),
    ['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,timeout:25000});
  return {...JSON.parse(stdout),id};
}

function adapters(){
  const all=networkInterfaces();
  return interfaces().flatMap(({name,address})=>{
    const match=all[name]?.find(a=>a.address===address);
    if(!match?.cidr)return [];
    const prefix=Number(match.cidr.split('/')[1]);
    const id=createHash('sha256').update([name,match.mac,address,prefix].join('|')).digest('hex');
    return [{name,address,id,prefix}];
  });
}
type Adapter=ReturnType<typeof adapters>[number];
export function onNetwork(ip:string,prefix:number){
  const list=new BlockList();
  list.addSubnet(ip,prefix);
  return (from:string)=>isIPv4(from)&&list.check(from);
}

export function lanPhone(home:Home,dir:string,fixturePort?:number,fixtureOnline=()=>true){
  const choices=()=>fixturePort===undefined?adapters():!fixtureOnline()?[]:[{name:'Home Wi-Fi',address:'127.0.0.1',prefix:32,id:'test'}];
  const file=join(dir,'home-wifi.dpapi');
  let link:Awaited<ReturnType<typeof startHomeListener>>;
  let active:{name:string;fingerprint:string;expires:string;file:string;issuer:string}|undefined;
  let unavailable=false,activeId='',savedOrigin='';
  const disconnected=()=>!!link&&!choices().some(a=>a.id===activeId);
  async function start(adapter:Adapter,identity:Identity,save:boolean){
    const ca=new X509Certificate(Buffer.from(identity.root,'base64'));
    const leaf=new X509Certificate(Buffer.from(identity.cert,'base64'));
    if(!ca.ca||leaf.ca||!leaf.verify(ca.publicKey)||!leaf.checkIP(adapter.address))throw Error('Check Wi-Fi certificate');
    const folder=join(dir,'Phone setup');
    const filename=join(folder,'Relay-Home-'+ca.fingerprint256.replaceAll(':','').slice(0,12)+'.cer');
    await mkdir(folder,{recursive:true});
    await writeFile(filename,ca.raw);
    const allowed=onNetwork(adapter.address,adapter.prefix);
    const next=await startHomeListener(home,adapter.address,adapter.address,fixturePort??4319,
      {cert:Buffer.from(leaf.toString()),key:Buffer.from('-----BEGIN PRIVATE KEY-----\n'+identity.key+'\n-----END PRIVATE KEY-----\n')},
      from=>allowed(from)&&choices().some(a=>a.id===adapter.id));
    if(!next)throw Error('Wi-Fi unavailable');
    try{
      if(save){
        const tmp=file+'.'+randomUUID();
        await writeFile(tmp,await protect(Buffer.from(JSON.stringify(identity)),true),{flag:'wx'});
        await rename(tmp,file);
      }
    }catch(e){await next.close();throw e;}
    link=next;
    activeId=adapter.id;
    savedOrigin=next.origin;
    active={name:adapter.name,fingerprint:ca.fingerprint256,expires:leaf.validTo,file:filename,issuer:ca.subject.slice(3)};
    unavailable=false;
  }
  async function close(){
    await link?.close();
    active=link=undefined;
  }
  const control={
    get enabled(){return !!active;},
    get savedOrigin(){return savedOrigin;},
    status:()=>({choices:choices().map(({name,id})=>({name,id})),active,unavailable}),
    async enable(id:string){
      const adapter=choices().find(a=>a.id===id);
      if(!adapter||link)throw Error('Select your home network');
      await start(adapter,await issue(adapter.address,id),true);
    },
    async disable(){
      await unlink(file).catch(e=>{if(e.code!=='ENOENT')throw e;});
      await close();
      savedOrigin='';
      unavailable=false;
    },
    reveal(){
      if(!active||fixturePort!==undefined)return;
      execFile(join(process.env.SystemRoot!,'explorer.exe'),['/select,',active.file],{windowsHide:true},()=>{});
    },
  };
  home.setLan(control);
  return {...control,close,get needsRestore(){return unavailable||disconnected();},get origin(){return link?.origin;},async restore(){
    if(disconnected()){
      unavailable=true;
      await close();
    }
    if(link)return;
    try{
      const state=JSON.parse((await protect(await readFile(file),false)).toString()) as Identity;
      // Only a protected, previously saved numeric origin may be revoked
      // while its adapter is offline. Never transfer a grant to another IP.
      const ip=new X509Certificate(Buffer.from(state.cert,'base64')).subject.slice(3);
      if(!savedOrigin&&isIPv4(ip))savedOrigin='https://'+ip+':'+(fixturePort??4319);
      const adapter=choices().find(a=>a.id===state.id);
      if(!adapter)throw Error('Restore the original home connection');
      await start(adapter,state,false);
    }catch(e){unavailable=(e as NodeJS.ErrnoException).code!=='ENOENT';}
  }};
}
