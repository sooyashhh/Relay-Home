import {createSocket} from 'node:dgram';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {networkInterfaces} from 'node:os';
import {readFile,writeFile,unlink,rename} from 'node:fs/promises';
import {join} from 'node:path';
import {SaxesParser} from 'saxes';
import {interfaces,localIP} from './wireless';
import {protect} from './sealed';

type Unit={endpoint:string;name:string};
type Login={user:string;password:string};
type Xml={name:string;text:string;token:string;children:Xml[]};
function xml(source:string){
  const root:Xml={name:'',text:'',token:'',children:[]},stack=[root];
  const parser=new SaxesParser({xmlns:true});
  parser.on('doctype',()=>{throw Error('Unexpected document type');});
  parser.on('opentag',t=>{
    if(stack.length>36)throw Error('Invalid document');
    const node:Xml={name:t.local,text:'',token:t.attributes.token?.value??'',children:[]};
    stack[stack.length-1].children.push(node);stack.push(node);
  });
  const add=(s:string)=>{stack[stack.length-1].text+=s;};
  parser.on('text',add);parser.on('cdata',add);
  parser.on('closetag',()=>{stack.pop();});
  parser.write(source).close();
  return root;
}
function nodes(x:Xml,name:string):Xml[]{
  return x.name===name?[x]:x.children.flatMap(c=>nodes(c,name));
}
const field=(x:Xml,name:string)=>nodes(x,name)[0]?.text.trim()??'';
const escape=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function endpoint(address:string,host:string,stream=false){
  const u=new URL(address);
  if(u.hostname!==host||u.username||u.password||u.hash||!(stream?u.protocol==='rtsp:':['http:','https:'].includes(u.protocol)))throw Error('Endpoint mismatch');
  return u;
}
export function readDiscovery(source:string,sender:string,request:string){
  const root=xml(source);
  if(field(root,'RelatesTo')!==request)return [];
  const devices:Unit[]=[];
  for(const item of nodes(root,'ProbeMatch')){
    const names=field(item,'Scopes').split(/\s+/).filter(x=>/^onvif:\/\/www.onvif.org\/(name|hardware)\//i.test(x));
    const name=names.length?decodeURIComponent(names[0].split('/').pop()!).replaceAll('_',' ').slice(0,60):'Camera or recorder';
    for(const url of field(item,'XAddrs').split(/\s+/)){
      try{devices.push({name,endpoint:endpoint(url,sender).href});break;}catch{continue;}
    }
  }
  return devices;
}
const asNumber=(ip:string)=>ip.split('.').reduce((a,v)=>a*256+Number(v),0);
export async function discover(local:string,fixture?:number):Promise<Unit[]>{
  const adapter=Object.values(networkInterfaces()).flat().find(i=>i?.address===local);
  if(!adapter||!(fixture?local==='127.0.0.1':localIP(local)))throw Error('Choose your home network');
  const id='urn:uuid:'+randomUUID();
  const probe='<s:Envelope xmlns:s="http://www.w3.org/2003/05/soap-envelope" xmlns:a="http://schemas.xmlsoap.org/ws/2004/08/addressing" xmlns:d="http://schemas.xmlsoap.org/ws/2005/04/discovery" xmlns:t="http://www.onvif.org/ver10/network/wsdl"><s:Header><a:MessageID>'+id+'</a:MessageID><a:To>urn:schemas-xmlsoap-org:ws:2005:04:discovery</a:To><a:Action>http://schemas.xmlsoap.org/ws/2005/04/discovery/Probe</a:Action></s:Header><s:Body><d:Probe><d:Types>t:NetworkVideoTransmitter</d:Types></d:Probe></s:Body></s:Envelope>';
  const socket=createSocket('udp4'),found=new Map<string,Unit>();
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{socket.close();resolve([...found.values()]);},fixture?550:3000);
    socket.on('error',e=>{clearTimeout(timer);socket.close();reject(e);});
    socket.on('message',(buf,{address})=>{
      if(buf.length>32768||found.size>=32||!(fixture?address===local:localIP(address)))return;
      if(((asNumber(address)^asNumber(local))&asNumber(adapter.netmask))!==0)return;
      try{for(const r of readDiscovery(buf.toString(),address,id))found.set(r.endpoint,r);}catch{/* Ignore unrelated traffic. */}
    });
    socket.bind(0,local,()=>{
      try{
        if(!fixture){socket.setMulticastInterface(local);socket.setMulticastTTL(1);}
        socket.send(probe,fixture??3702,fixture?local:'239.255.255.250');
      }catch(e){clearTimeout(timer);socket.close();reject(e);}
    });
  });
}
const media='http://www.onvif.org/ver10/media/wsdl';
const device='http://www.onvif.org/ver10/device/wsdl';
async function soap(url:string,login:Login,method:string,body='',ns=media){
  const nonce=randomBytes(20),at=new Date().toISOString();
  // ONVIF UsernameToken PasswordDigest, only for a selected recorder.
  const digest=createHash('sha1').update(nonce).update(at).update(login.password).digest('base64');
  const base='http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-';
  const security='<wsse:Security s:mustUnderstand="1"><wsse:UsernameToken><wsse:Username>'+escape(login.user)+'</wsse:Username><wsse:Password Type="'+base+'username-token-profile-1.0#PasswordDigest">'+digest+'</wsse:Password><wsse:Nonce EncodingType="'+base+'soap-message-security-1.0#Base64Binary">'+nonce.toString('base64')+'</wsse:Nonce><wsu:Created>'+at+'</wsu:Created></wsse:UsernameToken></wsse:Security>';
  const envelope='<s:Envelope xmlns:s="http://www.w3.org/2003/05/soap-envelope" xmlns:wsse="'+base+'wssecurity-secext-1.0.xsd" xmlns:wsu="'+base+'wssecurity-utility-1.0.xsd" xmlns:m="'+ns+'" xmlns:t="http://www.onvif.org/ver10/schema"><s:Header>'+security+'</s:Header><s:Body><m:'+method+'>'+body+'</m:'+method+'></s:Body></s:Envelope>';
  const response=await fetch(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(6500),
    headers:{'Content-Type':'application/soap+xml; charset=utf-8; action="'+ns+'/'+method+'"'},body:envelope});
  if(!response.ok||!response.body)throw Error('Camera unavailable');
  const reader=response.body.getReader();
  const chunks:Uint8Array[]=[];let size=0;
  for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    if((size+=value.length)>1048576){await reader.cancel();throw Error('Oversized camera response');}
    chunks.push(value);
  }
  const root=xml(Buffer.concat(chunks).toString());
  if(nodes(root,'Fault').length)throw Error('Recorder rejected request');
  return root;
}
export async function streams(unit:Unit,login:Login){
  const caps=await soap(unit.endpoint,login,'GetCapabilities','<m:Category>Media</m:Category>',device);
  const from=new URL(unit.endpoint);
  const service=endpoint(field(nodes(caps,'Media')[0],'XAddr'),from.hostname);
  if(from.protocol==='https:'&&service.protocol!=='https:')throw Error('Unexpected downgrade');
  const profiles=nodes(await soap(service.href,login,'GetProfiles'),'Profiles').filter(x=>x.token).slice(0,256);
  if(!profiles.length)throw Error('No profiles');
  return {names:profiles.map((p,i)=>field(p,'Name').slice(0,55)||'Channel '+(i+1)),
    async address(index:number){
      const selected=profiles[index];
      if(!selected)throw Error('Choose a channel');
      const args='<m:StreamSetup><t:Stream>RTP-Unicast</t:Stream><t:Transport><t:Protocol>RTSP</t:Protocol></t:Transport></m:StreamSetup><m:ProfileToken>'+escape(selected.token)+'</m:ProfileToken>';
      const uri=field(await soap(service.href,login,'GetStreamUri',args),'Uri');
      const u=endpoint(uri,from.hostname,true);
      u.username=encodeURIComponent(login.user).replaceAll("'","%27");
      u.password=encodeURIComponent(login.password).replaceAll("'","%27");
      return u.href;
    }};
}
export function recorder(dir:string,fixture?:number){
  const path=join(dir,'recorder.sealed');
  let found:Unit[]=[],session:Awaited<ReturnType<typeof streams>>|undefined,timer:NodeJS.Timeout|undefined;
  const clear=()=>{clearTimeout(timer);session=undefined;};
  return {
    clear,
    async options(){return {networks:fixture?[{name:'Test network',address:'127.0.0.1'}]:interfaces(),saved:await readFile(path).then(()=>true,()=>false)};},
    async find(address:string){
      clear();found=[];
      found=await discover(address,fixture);
      return {units:found.map((d,i)=>d.name+' · '+(i+1))};
    },
    async login(index:number,user:string,password:string){
      clear();const unit=found[index];
      if(!unit)throw Error('No recorder');
      session=await streams(unit,{user,password});
      timer=setTimeout(clear,120000);timer.unref();
      return {channels:session.names};
    },
    async select(index:number){
      const current=session;clear();
      if(!current)throw Error('Expired');
      return current.address(index);
    },
    async save(address:string){
      const sealed=await protect(Buffer.from(address),true);
      const tmp=path+'.'+randomUUID()+'.tmp';
      await writeFile(tmp,sealed,{flag:'wx'});await rename(tmp,path);
    },
    async recall(){return (await protect(await readFile(path),false)).toString();},
    async forget(){await unlink(path);}
  };
}
