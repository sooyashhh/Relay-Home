import React,{useState} from 'react';
import {NativeModules,PermissionsAndroid,Pressable,Text,View} from 'react-native';
import {gridSizes,tileName,type Tile} from '../../packages/core/src/recorder';

export function RecorderLayout({tile,select,disabled,ink,quiet}:{
  tile:Tile;select:(v:Tile)=>void;disabled:boolean;ink:string;quiet:string;
}){
  const button=(title:string,chosen:boolean,act:()=>void)=><Pressable key={title} accessibilityRole="button"
    accessibilityState={{selected:chosen,disabled}} onPress={act} disabled={disabled}
    style={{minHeight:44,minWidth:48,paddingHorizontal:7,flex:1,borderWidth:1,borderRadius:10,borderColor:quiet,
      alignItems:'center',justifyContent:'center',backgroundColor:chosen?'#14634f':'transparent'}}>
    <Text style={{fontWeight:'700',color:chosen?'white':ink}}>{title}</Text>
  </Pressable>;
  return <View style={{gap:8}}>
    <Text style={{color:ink,fontWeight:'700'}}>DVR or NVR layout</Text>
    <View style={{flexDirection:'row',gap:5}}>
      {gridSizes.map(n=>button(n===1?'Single':n+' × '+n,n===tile.side,()=>select({side:n,index:0})))}
    </View>
    {tile.side>1&&<>
      {Array.from({length:tile.side},(_,row)=><View key={row} style={{flexDirection:'row',gap:6}}>
        {Array.from({length:tile.side},(_,col)=>{
          const index=row*tile.side+col;
          return button(String(index+1),index===tile.index,()=>select({...tile,index}));
        })}
      </View>)}
      <Text style={{color:quiet}}>{tileName(tile)} · Count across from the top left. Preview the selected camera before arming. Keep the recorder grid fixed.</Text>
    </>}
  </View>;
}

export function ExternalCamera({id,choose,disabled,ink,quiet}:{
  id:string;choose:(id:string)=>void;disabled:boolean;ink:string;quiet:string;
}){
  const [inputs,refresh]=useState<string[]>([]),[info,tell]=useState(''),[loading,wait]=useState(false);
  const check=async()=>{
    wait(true);tell('');
    try{
      if(await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA)!=='granted'){
        tell('Camera permission is required to list attached devices.');return;
      }
      const ids:string[]=await NativeModules.RelayGuard.externalInputs();
      refresh(ids);
      if(!ids.length)tell('No external camera found. Android must list the camera or USB capture adapter as a Camera2 input.');
      else if(id&&!ids.includes(id))tell('Input disconnected. Select an available camera.');
    }catch{tell('Cannot list external cameras. Check the adapter and camera permission.');}
    finally{wait(false);}
  };
  return <View style={{gap:6}}>
    <Pressable accessibilityRole="button" disabled={disabled||loading} onPress={()=>void check()} style={{minHeight:44,justifyContent:'center'}}>
      <Text style={{color:ink,fontWeight:'700'}}>{loading?'Looking for inputs…':id?'External input '+id+' · Refresh':'Find a connected camera or recorder'}</Text>
    </Pressable>
    {!!info&&<Text accessibilityLiveRegion="polite" style={{color:quiet}}>{info}</Text>}
    {(!!id||!!inputs.length)&&<View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
      {['',...inputs].map(source=><Pressable key={source} accessibilityRole="button" disabled={disabled||loading}
        accessibilityState={{selected:id===source}} onPress={()=>choose(source)}
        style={{padding:12,borderRadius:12,borderWidth:1,borderColor:quiet,backgroundColor:id===source?'#14634f':'transparent'}}>
        <Text style={{fontWeight:'600',color:id===source?'white':ink}}>{source?'Input '+source:'Phone lens'}</Text>
      </Pressable>)}
    </View>}
  </View>;
}
