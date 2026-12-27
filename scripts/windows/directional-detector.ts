import {isAbsolute} from 'node:path';
import {wideInput,widePerson} from './wide-person';

// Optional local enhancement for network and Wi-Fi line crossings only.
// An empty result is authoritative. Undefined selects the normal Nano path.
export function directionalDetector(folder?:string){
  let model:ReturnType<typeof widePerson>|undefined;
  let disabled=!folder||!isAbsolute(folder);
  return async(raw:string|Buffer,device?:number)=>{
    if(disabled||device===undefined)return;
    try{
      model??=widePerson(folder!,'m',device);
      const input=wideInput(typeof raw==='string'?Buffer.from(raw,'base64'):raw);
      try{
        const strip=({x,y,h,score}:{x:number;y:number;h:number;score:number})=>({x,y,h,score});
        const result=await model.infer(input);
        return {bodies:result.bodies.map(strip),support:result.support.map(strip)};
      }finally{input.dispose();}
    }catch{
      disabled=true;
      await model?.close().catch(()=>{});
      model=undefined;
      return;
    }
  };
}
