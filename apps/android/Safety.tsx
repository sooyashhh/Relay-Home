import React,{useEffect,useRef,useState} from 'react';
import {Alert,AppState,Image,Modal,NativeModules,Pressable,ScrollView,Text,View} from 'react-native';
import {watchLabels,type WatchSignal} from '../../packages/core/src/watch';
import {profiles,captureChoices,captureNames,protectionHelp,type Profile,type CaptureChoice} from '../../packages/core/src/protection';

type Photo={kind:WatchSignal|'familySeen';at:number;profile:string;image:string};
type Internet={enabled:boolean;unavailable:boolean;report:string;draft?:string};
const bridge=NativeModules.RelayGuard as {
  internet(command:string):Promise<Internet>;
  emergency(action:'status'):Promise<{ringing:boolean;received:number}>;
  emergency(action:'loud'|'silent'|'stop'):Promise<string>;
  photos(action:'list',id:string):Promise<string[]>;
  photos(action:'view',id:string):Promise<string>;
  photos(action:'remove',id:string):Promise<boolean>;
};
type Colors={ink:string;quiet:string;paper:string};
function control(title:string,press:()=>void,colors:Colors,chosen=false,danger=false,disabled=false){
  return <Pressable key={title} accessibilityRole="button" accessibilityState={{selected:chosen,disabled}}
    disabled={disabled} onPress={press}
    style={{flexGrow:1,alignItems:'center',justifyContent:'center',minHeight:44,padding:10,
      borderWidth:1,borderColor:danger?'#ae3235':chosen?'#17604f':colors.quiet,borderRadius:12,
      backgroundColor:danger?'#ae3235':chosen?'#17604f':colors.paper,opacity:disabled?.55:1}}>
    <Text style={{color:chosen||danger?'white':colors.ink,fontWeight:'700'}}>{title}</Text>
  </Pressable>;
}
const row={flexDirection:'row' as const,gap:7,flexWrap:'wrap' as const};
function InternetSettings(colors:Colors){
  const [status,set]=useState<Internet>(),[expanded,open]=useState(false),[draft,show]=useState('');
  const [working,wait]=useState(false),[problem,tell]=useState('');
  const version=useRef(0);
  useEffect(()=>{
    let live=true;
    const read=async()=>{
      if(AppState.currentState!=='active')return;
      const at=version.current;
      try{const s=await bridge.internet('status');if(live&&at===version.current)set(s);}
      catch{if(live&&at===version.current)set(undefined);}
    };
    void read();const timer=setInterval(()=>void read(),4000);
    const sub=AppState.addEventListener('change',s=>{if(s==='active')void read();else show('');});
    return ()=>{live=false;clearInterval(timer);sub.remove();};
  },[]);
  useEffect(()=>{
    if(!draft)return;
    const expiry=setTimeout(()=>{show('');tell('Setup expired. Create another topic.');},600000);
    return ()=>clearTimeout(expiry);
  },[draft]);
  const act=async(command:string)=>{
    if(working)return;
    wait(true);tell('');version.current++;
    try{
      const {draft:created,...result}=await bridge.internet(command);
      set(result);show(AppState.currentState==='active'&&created?created:'');
    }catch{tell('Unable to save settings. Start a new setup.');show('');}
    finally{wait(false);version.current++;}
  };
  const style={color:colors.quiet,lineHeight:20};
  return <View style={{gap:8}}>
    <Pressable accessibilityRole="button" accessibilityState={{expanded}} disabled={working} style={{minHeight:40,justifyContent:'center'}}
      onPress={()=>{if(draft)void act('cancel');show('');tell('');open(!expanded);}}>
      <Text style={{fontWeight:'700',color:colors.ink}}>Internet alerts · {!status?'Unavailable':status.enabled?'On':status.unavailable?'Check setup':'Off'} {expanded?'−':'+'}</Text>
    </Pressable>
    {expanded&&<>
      <Text style={style}>Send only “Please check the app.” for camera warnings on this phone. No images, names, incident details or SOS. The service sees the topic, connection and time. Anyone with this topic can read or send messages.</Text>
      {!!status?.report&&<Text style={style}>{status.report}</Text>}
      {status&&(status.enabled||status.unavailable)?control('Turn off and forget topic',()=>Alert.alert('Forget topic?','New camera warnings will stay local or use the paired connection.',[
        {text:'Cancel',style:'cancel'},{text:'Forget',style:'destructive',onPress:()=>void act('remove')}]),colors,false,false,working):status&&<>
        <Text style={style}>Subscribe to this topic in ntfy on the receiving device using ntfy.sh. Keep it private. Leave this screen open until subscribed.</Text>
        {draft?<><Text selectable style={{color:colors.ink,fontFamily:'monospace',fontSize:16}}>{draft}</Text>
          <Text style={style}>Expires in ten minutes. Setup sends no alert.</Text>
          {control("I've subscribed · Enable",()=>void act('enable'),colors,true,false,working)}
          {control('Cancel',()=>void act('cancel'),colors,false,false,working)}
        </>:control('Create random topic',()=>void act('create'),colors,false,false,working)}
      </>}
      {!!problem&&<Text style={style}>{problem}</Text>}
    </>}
  </View>;
}
export function ProtectionSettings(props:Colors&{profile:Profile;choose:(p:Profile)=>void;pictures:CaptureChoice;
  capture:(p:CaptureChoice)=>void;people:boolean;busy:boolean;fallWatch:boolean;checkFalls:(b:boolean)=>void}){
  const {profile,choose,pictures,capture,people,busy,ink,quiet}=props;
  return <View style={{gap:9}}>
    <Text style={{color:ink,fontSize:17,fontWeight:'700'}}>Protection mode</Text>
    <View style={row}>{profiles.map(p=>control(p,()=>choose(p),props,p===profile,false,busy))}</View>
    <Text style={{color:quiet,lineHeight:20}}>{people?protectionHelp(profile):'Enable Detect people to check for visits and lingering. Door and window activity checks still run.'}</Text>
    <Text style={{color:ink,fontSize:16,fontWeight:'700'}}>Encrypted snapshots</Text>
    <Text style={{color:quiet}}>Only for a blocked or moved camera, suspected replay or repeated entry attempts. Keep up to 20 stills on this phone with permission.</Text>
    <View style={row}>{captureChoices.map(c=>control(captureNames[c],()=>capture(c),props,pictures===c,false,busy))}</View>
    {people&&control('Possible fall alerts · '+(props.fallWatch?'On':'Off'),()=>props.checkFalls(!props.fallWatch),props,props.fallWatch,false,busy)}
    {people&&props.fallWatch&&<Text style={{color:quiet,lineHeight:20}}>Experimental. Use a fixed, full-body view of one person. Can miss falls or mistake lying down for a fall. No automatic calls.</Text>}
  </View>;
}

export function Safety(colors:Colors){
  const {ink,quiet,paper}=colors;
  const [ringing,ring]=useState(false),[message,tell]=useState(''),[working,wait]=useState(false);
  const [incoming,receive]=useState(0),[album,open]=useState(false);
  const [items,list]=useState<string[]>([]),[photo,show]=useState<Photo>(),[selected,select]=useState('');
  const [problem,error]=useState('');
  const request=useRef(0);
  const hide=()=>{request.current++;show(undefined);open(false);list([]);};
  useEffect(()=>{
    let live=true;
    const check=()=>void bridge.emergency('status').then(s=>{
      if(live){ring(s.ringing);receive(Date.now()-s.received<120000?s.received:0);}
    }).catch(()=>{});
    check();const timer=setInterval(check,1100);
    const listener=AppState.addEventListener('change',s=>{if(s!=='active')hide();});
    return ()=>{live=false;clearInterval(timer);listener.remove();};
  },[]);
  async function send(action:'loud'|'silent'|'stop'){
    if(action!=='stop'&&working)return;
    if(action!=='stop')wait(true);
    tell(action==='stop'?'Stopping sound…':'Checking paired laptop…');
    try{tell(await bridge.emergency(action));}
    catch{tell('SOS delivery unconfirmed. Check your connection.');}
    finally{if(action!=='stop')wait(false);}
  }
  async function photos(id?:string,remove=false){
    const version=++request.current;
    show(undefined);open(true);error('');
    try{
      if(remove&&id)await bridge.photos('remove',id);
      if(!id||remove){
        const result=await bridge.photos('list','');
        if(version===request.current)list(result);
      }else{
        const result=JSON.parse(await bridge.photos('view',id));
        if(version===request.current){select(id);show(result);}
      }
    }catch{if(version===request.current)error('Snapshot unavailable. Check storage and try again.');}
  }
  return <View style={{marginVertical:12,gap:9}}>
    <View style={row}>
      {control('Emergency SOS',()=>Alert.alert('Ask for help','Send an SOS to your paired laptop. The loud option also sounds on this phone for 20 seconds. No emergency services are called.',[
        {text:'Cancel',style:'cancel'},{text:'Silent here',onPress:()=>void send('silent')},
        {text:'Alarm and send',onPress:()=>void send('loud')}]),colors,false,true,working)}
      {control('Snapshots',()=>void photos(),colors)}
    </View>
    {ringing&&control('Stop SOS tone',()=>void send('stop'),colors)}
    <InternetSettings {...colors}/>
    {!!message&&<Text accessibilityLiveRegion="polite" style={{color:ink}}>{message}</Text>}
    {!!incoming&&<Text accessibilityRole="alert" style={{color:ink,fontWeight:'700'}}>SOS from paired laptop · {new Date(incoming).toLocaleTimeString()}</Text>}
    <Modal visible={album} onRequestClose={hide} animationType="slide">
      <ScrollView style={{backgroundColor:paper}} contentContainerStyle={{padding:22,paddingTop:50,gap:14,paddingBottom:52}}>
        <View style={row}>{control('Close',hide,colors)}{control('Refresh',()=>void photos(),colors)}</View>
        <Text style={{fontSize:23,fontWeight:'700',color:ink}}>Private snapshots</Text>
        <Text style={{color:quiet}}>On this phone · {items.length} of 20. Enable encrypted snapshots before arming.</Text>
        {!!problem&&<Text style={{color:ink}}>{problem}</Text>}
        {photo?<><Image source={{uri:'data:image/jpeg;base64,'+photo.image}} resizeMode="contain" style={{width:'100%',height:300}}/>
          <Text style={{color:ink,fontWeight:'700'}}>{watchLabels[photo.kind]} · {photo.profile}</Text>
          <Text style={{color:quiet}}>{new Date(photo.at).toLocaleString()}</Text>
          {control('Back to snapshots',()=>show(undefined),colors)}
          {control('Delete snapshot',()=>Alert.alert('Delete this snapshot?','This cannot be undone.',[
            {text:'Cancel',style:'cancel'},{text:'Delete',style:'destructive',onPress:()=>void photos(selected,true)}]),colors,false,true)}
        </>:items.map((id,i)=>control((i+1)+' · '+new Date(Number(id.split('-')[0])).toLocaleString(),()=>void photos(id),colors))}
      </ScrollView>
    </Modal>
  </View>;
}
