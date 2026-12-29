// Local CPU-only offline research. No server, camera access, family matching,
// incident writes, notification routes, sound or copies of the original.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {open,mkdir,writeFile,stat,realpath} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
import {blockSize,maxFrames,parseRecording,type Recording} from '../packages/core/src/recorded-review';

async function run(){
  const arg=process.argv[2];
  if(!arg||!/\.(mp4|mov|m4v)$/i.test(arg)||/^(?:[\\/]{2}|[a-z]+:\/\/)/i.test(arg))
    throw Error('Select one local MP4, MOV or M4V file.');
  const file=await realpath(arg);
  if(/^\\\\/.test(file))throw Error('Use a local drive.');
  const metadata=await stat(file);
  if(!metadata.isFile()||!metadata.size)throw Error('Empty video.');
  const hashes:string[]=[];
  const input=await open(file,'r');
  try{
    const b=Buffer.alloc(blockSize);
    for(let pos=0;pos<metadata.size;pos+=blockSize){
      const n=Math.min(blockSize,metadata.size-pos);
      if((await input.read(b,0,n,pos)).bytesRead!==n)throw Error('Video changed.');
      hashes.push(createHash('sha256').update(b.subarray(0,n)).digest('hex'));
    }
  }finally{await input.close();}
  process.env.RELAY_PERSON_PROVIDER='cpu';
  const {proposals,personBoxes,personProvider}=await import('./windows/models');
  const portable=process.argv.includes('--portable');
  const local=resolve(portable?'decoder/ffmpeg.exe':'.relay-cache/one-click/decoder/ffmpeg.exe');
  if(portable&&(!existsSync(local)||!process.env.LOCALAPPDATA))throw Error('Incomplete offline package');
  const decoder=spawn(existsSync(local)?local:'ffmpeg',['-nostdin','-v','error','-xerror',
    '-protocol_whitelist','file,pipe','-threads','2','-filter_threads','1','-f','mov','-i',file,
    '-map','0:v:0','-an','-sn','-dn','-vf','setpts=PTS-STARTPTS,fps=5:start_time=0,scale=416:416:force_original_aspect_ratio=decrease',
    '-frames:v',String(maxFrames+1),'-c:v','bmp','-pix_fmt','bgr24','-f','image2pipe','pipe:1'],
    {windowsHide:true,stdio:['ignore','pipe','ignore']});
  const closed=once(decoder,'close').then(([code])=>code===0,()=>false);
  const data:Recording={format:'relay-local-nano-1',bytes:metadata.size,hashes,width:0,height:0,frames:[]};
  const rgba=Buffer.alloc(416*416*4,114);
  let pending:Buffer=Buffer.alloc(0);
  const started=performance.now();
  try{
    for await(const chunk of decoder.stdout){
      pending=Buffer.concat([pending,chunk]);
      while(pending.length>=6){
        const size=pending.readUInt32LE(2);
        if(size<54||size>530000)throw Error('Broken image.');
        if(pending.length<size)break;
        const bmp=pending.subarray(0,size);pending=pending.subarray(size);
        const w=bmp.readInt32LE(18),h=bmp.readInt32LE(22),stride=(3*w+3)&~3,offset=bmp.readUInt32LE(10);
        if(Math.max(w,h)!==416||Math.min(w,h)<96||offset+stride*h>size||bmp.readUInt16LE(28)!==24||
          data.width&&(data.width!==w||data.height!==h))throw Error('Unsupported frame geometry.');
        if(data.frames.length>=maxFrames)throw Error('Longer than 30 minutes.');
        data.width=w;data.height=h;
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
          const i=offset+(h-1-y)*stride+3*x,j=(y*416+x)*4;
          rgba[j]=bmp[i+2];rgba[j+1]=bmp[i+1];rgba[j+2]=bmp[i];
        }
        const {bodies,support}=personBoxes(await proposals(rgba,false));
        if(personProvider().provider!=='cpu')throw Error('Expected CPU.');
        data.frames.push([...bodies,...support.filter(b=>b.score<.48)].map(b=>[b.x,b.y,b.h,b.score]));
        if(data.frames.length%150===0)console.log(data.frames.length/5,'seconds of recording analyzed');
      }
    }
    if(!await closed||pending.length||(await stat(file)).mtimeMs!==metadata.mtimeMs)throw Error('Incomplete video.');
    parseRecording(data);
    const folder=portable?resolve(process.env.LOCALAPPDATA!,'Relay Home','Recorded reviews'):resolve('.relay-cache/hall');
    await mkdir(folder,{recursive:true});
    const name='recorded-'+Date.now()+'.relay.json';
    await writeFile(join(folder,name),JSON.stringify(data),{flag:'wx'});
    console.log('RECORDED | No alerts |',data.frames.length,'samples at 5 Hz | processing seconds',((performance.now()-started)/1000).toFixed(1));
    if(portable){
      console.log('In Recording, select the original and this result from %LOCALAPPDATA%/Relay Home/Recorded reviews');
      console.log(name);
    }else console.log('Open Lab > Recording. Select the original video and .relay-cache/hall/'+name);
  }finally{if(decoder.exitCode===null)decoder.kill();}
}
run().catch(()=>{console.error('No analysis saved. Use a readable local MP4 up to 30 minutes with a constant aspect ratio, installed project dependencies and a local decoder.');process.exitCode=1;});
