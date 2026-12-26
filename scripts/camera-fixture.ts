import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
export async function videoSource(dir:string){
  // A looping YUV camera target, no physical device access. An object disappears every other interval.
  const w=320,h=180;
  const data=[Buffer.from('YUV4MPEG2 W320 H180 F10:1 Ip A1:1 C420jpeg\n')];
  for(let n=0;n<150;n++){
    const frame=Buffer.alloc(w*h*1.5,128);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const item=n<75&&x>100&&x<220&&y>59&&y<120;
      frame[y*w+x]=item?48+((x+y)%15):140+((x>>3)%4)*13;
    }
    data.push(Buffer.from('FRAME\n'),frame);
  }
  const file=resolve(dir,'desk.y4m');
  await writeFile(file,Buffer.concat(data));
  return file;
}
