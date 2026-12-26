import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {mkdir,readFile,readdir,rename,unlink,writeFile} from 'node:fs/promises';
import {protect} from './sealed';
import {shouldCapture,type CaptureChoice,type Profile} from '../../packages/core/src/protection';

export function incidentPhotos(data:string,links?:{
  evidence:(watch:string,kind:string,ref:string)=>Promise<void>;removeEvidence:(ref:string)=>Promise<void>;
}){
  const dir=join(data,'incident-photos');
  const files=async()=>{
    await mkdir(dir,{recursive:true});
    return (await readdir(dir)).filter(f=>/^\d{13}-[a-f0-9-]{36}\.sealed$/.test(f)).sort().reverse();
  };
  let chain=Promise.resolve(),message='';
  const done=new Set<string>();
  function save(id:string,kind:string,profile:Profile,pictures:CaptureChoice,raw:string){
    const key=id+'/'+kind;
    if(!shouldCapture(pictures,kind)||done.has(key))return;
    if(!raw.startsWith('data:image/jpeg;base64,')||raw.length>1100000){message='Snapshot unavailable';return;}
    if(done.size>=200)done.clear();
    done.add(key);
    const at=Date.now();
    const ref=at+'-'+randomUUID()+'.sealed',target=join(dir,ref);
    message='Encrypting snapshot…';
    chain=chain.then(async()=>{
      await mkdir(dir,{recursive:true});
      const bytes=await protect(Buffer.from(JSON.stringify({at,kind,profile,image:raw})),true);
      await writeFile(target+'.tmp',bytes,{flag:'wx'});
      await rename(target+'.tmp',target);
      for(const old of (await files()).slice(20)){
        await unlink(join(dir,old));await links?.removeEvidence(old).catch(()=>undefined);
      }
      await links?.evidence(id,kind,ref);
      message='Snapshot saved on this laptop';
    }).catch(()=>{message='Snapshot unavailable · Check storage';});
  }
  async function access(action:string,id:string){
    const items=await files();
    if(action==='list')return {items,message};
    if(!items.includes(id))throw Error('Snapshot unavailable');
    if(action==='remove'){await unlink(join(dir,id));await links?.removeEvidence(id);message='';return {items:await files()};}
    if(action!=='view')throw Error('Unknown action');
    const bytes=await readFile(join(dir,id));
    return {photo:JSON.parse((await protect(bytes,false)).toString('utf8'))};
  }
  return {access,save,flush:()=>chain,status:()=>message,missed:()=>{message='Snapshot missed · Camera unavailable';}};
}
