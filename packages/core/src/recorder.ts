export type Tile={side:number;index:number};
export const fullFeed:Tile={side:1,index:0};
export const gridSizes=[1,2,3,4] as const;
export const tileName=({side,index}:Tile)=>side===1?'Single feed':'Tile '+(index+1)+' of '+(side*side);

// Used as a standalone browser function in the Windows tray. Crop before
// resizing so that even the incident JPEG never starts from a full mosaic.
export function tileSource(tile:Tile,video?:HTMLVideoElement){
  const v=video??document.querySelector('video')!;
  if(!v||v.readyState<2||!v.videoWidth||!v.videoHeight||
     !(v.srcObject instanceof MediaStream)||!v.srcObject.active||v.srcObject.getVideoTracks()[0]?.muted)
    throw Error('Camera unavailable');
  const {side,index}=tile;
  if(!Number.isInteger(side)||side<1||side>4||!Number.isInteger(index)||index<0||index>=side*side)
    throw Error('Invalid recorder tile');
  if(side===1)return v;
  const col=index%side,row=Math.floor(index/side);
  const w=v.videoWidth/side,h=v.videoHeight/side;
  const left=Math.ceil(w*col)+1,top=Math.ceil(h*row)+1;
  const width=Math.floor(w*(col+1))-1-left,height=Math.floor(h*(row+1))-1-top;
  if(width<32||height<24)throw Error('Recorder tile too small');
  const c=document.createElement('canvas');
  c.width=width;c.height=height;
  c.getContext('2d')!.drawImage(v,left,top,width,height,0,0,width,height);
  return c;
}
