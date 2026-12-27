import {Tensor} from 'onnxruntime-node';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {personSession} from './person-session';
import {decodeProposals,personBoxes} from './models';

const weights={
  s:'c5c2d13e59ae883e6af3b45daea64af4833a4951c92d116ec270d9ddbe998063',
  m:'21ff6cfdeb53b013bac2249599e55f00bff3cfdfdab37ed7a4620818c1d15b3f',
};

// Use the same top-left letterbox as the hub. Resampling cannot recreate
// detail absent from the camera sample. The decoded coordinates remain in 416 space.
export function wideInput(frame:Buffer,left=0,size=416){
  if(frame.length!==416*416*4||!Number.isInteger(left)||!Number.isInteger(size)||
    size<1||left<0||left+size>416)throw Error('Expected a valid crop of a 416 RGBA sample');
  const n=640,area=n*n,data=new Float32Array(area*3);
  for(let y=0;y<n;y++){
    const v=Math.max(0,(y+.5)*size/n-.5),iy=Math.floor(v),dy=v-iy;
    const row=iy*416+left,next=Math.min(size-1,iy+1)*416+left;
    for(let x=0;x<n;x++){
      const u=Math.max(0,(x+.5)*size/n-.5),ix=Math.floor(u),dx=u-ix;
      const a=4*(row+ix),b=4*(next+ix),step=ix===size-1?0:4;
      for(let c=0;c<3;c++){
        const top=frame[a+c]*(1-dx)+frame[a+c+step]*dx;
        const bottom=frame[b+c]*(1-dx)+frame[b+c+step]*dx;
        data[(2-c)*area+y*n+x]=top*(1-dy)+bottom*dy;
      }
    }
  }
  return new Tensor('float32',data,[1,3,n,n]);
}

export function widePerson(folder:string,model:keyof typeof weights,device?:number){
  const path=join(folder,'yolox_'+model+'.onnx');
  const bytes=readFileSync(path);
  if(createHash('sha256').update(bytes).digest('hex')!==weights[model])
    throw Error('Unexpected research model');
  // Load exactly the verified bytes. On GPU failure the caller retains
  // Nano, rather than running a second, large detector on the CPU.
  const session=personSession(bytes,device,false);
  return {close:session.close,get status(){return session.status;},
    async infer(input:Tensor){
      const output=await session.infer(input);
      if(output.length!==8400*85)throw Error('Unexpected detector output');
      return personBoxes(decodeProposals({output},640,false));
    },
  };
}
