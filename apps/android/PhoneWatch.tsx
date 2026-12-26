import React,{useEffect,useRef,useState} from 'react';
import {AppState, DeviceEventEmitter,Keyboard,NativeModules,PermissionsAndroid,Platform,Pressable,
  ScrollView,StyleSheet,Switch,Text,TextInput,View,requireNativeComponent,type ViewProps} from 'react-native';
import {defaultZone, detector, measureFrame, watchLabels, modeHelp, modeNames, visitorMs,
  type WatchMode, type WatchReading, type WatchSignal,
  type WatchState} from '../../packages/core/src/watch';

import {PeopleSettings,type VisionMode} from './PeopleSettings';
import {ProtectionSettings,Safety} from './Safety';
import {shouldCapture,type Profile,type CaptureChoice} from '../../packages/core/src/protection';
import {ExternalCamera,RecorderLayout} from './ExternalCamera';
import {fullFeed,tileName,type Tile} from '../../packages/core/src/tile';
// Hermes provides a monotonic clock for visitor permits.
declare const performance:{now():number};
const CameraSurface=requireNativeComponent<ViewProps & {front:boolean;external:string;vision:string;tileCode:number}>('RelayCamera');
export function Preview({tile,front,external,vision,style}:{tile:Tile;front:boolean;external:string;vision:string;style:ViewProps['style']}){
  const {side,index}=tile;
  return <View style={[style,{overflow:'hidden'}]}>
    <CameraSurface tileCode={side*100+index} front={front} external={external} vision={vision}
      style={{position:'absolute',width:(side*100+'%') as `${number}%`,height:(side*100+'%') as `${number}%`,
        left:(-(index%side)*100+'%') as `${number}%`,top:(-Math.floor(index/side)*100+'%') as `${number}%`}}/>
  </View>;
}
const bridge=NativeModules.RelayResident as {
  watchNotice(id:string,message:string):Promise<boolean>;
  playOnce(id:string):Promise<void>;
};
export function validEndpoint(value:string){
  return /^https:\/\/[^/\s@]+$/.test(value)||/^http:\/\/(127\.0\.0\.1|10\.0\.2\.2)(:\d+)?$/.test(value);
}
export async function allowNotices(){
  if(Number(Platform.Version)<33)return true;
  return (await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS))==='granted';
}
export async function notice(id:string,signal:WatchSignal,source:string){
  return bridge.watchNotice(id+'-'+signal,source+' · '+watchLabels[signal]);
}
async function request(base:string,path:string,data:object,token?:string){
  if(!validEndpoint(base))throw Error('Use an HTTPS host or USB loopback.');
  const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),6000);
  try{
    const reply=await fetch(base+'/api/phone/'+path,{method:'POST',signal:ctrl.signal,
      headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
      body:JSON.stringify(data)});
    const result=await reply.json();
    if(!reply.ok)throw Error(result.error??'Laptop unavailable');
    return result;
  }finally{clearTimeout(timeout);}
}
type Active={id:string;pin:string;token?:string;base:string};
export function PhoneWatch({back,endpoint,dark}:{back:()=>void;endpoint:string;dark:boolean}){
  const [preview,setPreview]=useState(false),[front,setFront]=useState(false),[ready,setReady]=useState(false);
  const [external,selectInput]=useState('');
  const [tile,pickTile]=useState<Tile>(fullFeed);
  const [fallWatch,checkFalls]=useState(false);
  const [mode,setMode]=useState<WatchMode>('item'),[zone,setZone]=useState(defaultZone);
  const [link,setLink]=useState(false),[code,setCode]=useState(''),[base,setBase]=useState(endpoint);
  const [active,setActive]=useState<Active|null>(null),[pin,setPin]=useState(''),[busy,setBusy]=useState(false);
  const [problem,setProblem]=useState(''),[alarm,setAlarm]=useState<WatchSignal|null>(null);
  const [sound,setSound]=useState(true),[percent,setPercent]=useState(0),[loss,setLoss]=useState(false);
  const [connected,setConnected]=useState(false);
  const [vision,setVision]=useState<VisionMode>('people');
  const [profile,choose]=useState<Profile>('Away'),[pictures,capture]=useState<CaptureChoice>('off');
  const [adding,enroll]=useState(false);
  const frame=useRef<Uint8Array|null>(null),last=useRef(0),evaluate=useRef<ReturnType<typeof detector>|null>(null);
  const attempts=useRef({wrong:0,until:0});
  const pendingEvents=useRef<{signal:WatchReading;percent:number}[]>([]);
  const sent=useRef(new Set<WatchReading>());
  const until=useRef(0);
  const [remaining,seconds]=useState(0),[admitted,confirm]=useState(false);
  function verify(){
    if(!active||attempts.current.until>Date.now())throw Error('Wait 30 seconds before retrying.');
    if(active.pin!==pin){
      if(++attempts.current.wrong>=5)attempts.current={wrong:0,until:Date.now()+30000};
      throw Error('Incorrect watch PIN');
    }
    attempts.current.wrong=0;
  }
  function allow(){
    try{
      verify();
      if(!ready||loss||alarm||[...sent.current].some(s=>s!=='familySeen')||Date.now()-last.current>1250)throw Error('A clear, active door watch is required.');
      until.current=performance.now()+visitorMs;seconds(30);setProblem('');
    }catch(e){setProblem(e instanceof Error?e.message:'Unable to allow a visitor.');}
    finally{setPin('');Keyboard.dismiss();}
  }
  const page=useRef<ScrollView>(null);
  const lastDisplay=useRef(0),latestPercent=useRef(0);
  const zoneSize=useRef({width:1,height:1});
  const signals=useRef({percent,alarm,loss});
  signals.current={percent,alarm,loss};
  const ink=dark?'#eef8f5':'#173732', paper=dark?'#182a2e':'#fff';
  const quiet=dark?'#bdd1d1':'#48635d';
  function stop(){
    frame.current=null;evaluate.current=null;
    setReady(false);setPreview(false);
    if(active)setLoss(true);
  }
  async function enable(){
    setProblem('');
    if(await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA)!=='granted'){
      setProblem('Allow camera access to use this mode.');return;
    }
    await allowNotices().catch(()=>false);
    if(AppState.currentState!=='active'){setProblem('Return to the camera screen and try again.');return;}
    last.current=Date.now();setLoss(false);setPreview(true);
  }
  useEffect(()=>{
    if(!preview)return;
    const fault=(reason:string)=>{stop();setProblem(reason);};
    const onError=DeviceEventEmitter.addListener('relayCameraFault',fault);
    const onVision=DeviceEventEmitter.addListener('relayVision',({session,signal}:{session:string;signal:WatchSignal|'familySeen'|''})=>{
      if(!active||!signal||session!==vision+':'+active.id||sent.current.has(signal))return;
      sent.current.add(signal);
      if(shouldCapture(pictures,signal))NativeModules.RelayGuard.snapshot(active.id,signal);
      if(active.token)pendingEvents.current.push({signal,percent:0});
      if(signal!=='familySeen'){until.current=0;seconds(0);setAlarm(signal);}
    });
    const onFrame=DeviceEventEmitter.addListener('relayWatchFrame',(values:number[])=>{
      if(values.length!==96*54)return;
      const now=Date.now();
      last.current=now;
      const next=new Uint8Array(values);
      frame.current=next;setReady(true);
      if(!evaluate.current)return;
      const result=evaluate.current(next,now);
      latestPercent.current=result.percent;
      // Sample every frame but keep the reading stable long enough to read.
      if(result.signal||now-lastDisplay.current>=2000){
        setPercent(result.percent);lastDisplay.current=now;
      }
      if(until.current)seconds(Math.max(0,Math.ceil((until.current-performance.now())/1000)));
      if(result.signal&&!sent.current.has(result.signal)){
        const expected=result.signal==='doorPass'&&performance.now()<until.current;
        until.current=0;seconds(0);
        const signal=expected?'expected':result.signal;
        sent.current.add(result.signal);
        if(active&&shouldCapture(pictures,signal))NativeModules.RelayGuard.snapshot(active.id,signal);
        if(active?.token)pendingEvents.current.push({signal,percent:result.percent});
        if(expected)confirm(true);else setAlarm(result.signal);
      }
    });
    const check=setInterval(()=>{if(Date.now()-last.current>5000)fault('No fresh camera frames.');},1000);
    return ()=>{clearInterval(check);onFrame.remove();onError.remove();onVision.remove();};
  },[preview,active,vision,pictures]);
  useEffect(()=>{
    if(!active?.token)return;
    let pending=false,live=true;
    const pulse=async()=>{
      if(pending)return;
      pending=true;
      const p=signals.current;
      try{
        const event=pendingEvents.current[0];
        const result:WatchState=await request(active.base,'watch',{action:'pulse',id:active.id,
          signal:p.loss?'lost':event?.signal??null,percent:event?.percent??latestPercent.current},active.token);
        if(!live)return;
        if(!p.loss&&event&&event===pendingEvents.current[0])pendingEvents.current.shift();
        if(!result.id){
          stop();setActive(null);setConnected(false);setLoss(false);setAlarm(null);
          setPin('');setPercent(0);setProblem('Watch disarmed on the laptop.');
          return;
        }
        setConnected(true);
        if(result.feedLost)setLoss(true);
      }catch{if(live)setConnected(false);}
      finally{pending=false;}
    };
    const timer=setInterval(pulse,1000);
    return ()=>{live=false;clearInterval(timer);};
  },[active]);
  useEffect(()=>{
    if(!active||(!alarm&&!loss))return;
    const signal=loss?'lost':alarm!;
    NativeModules.RelayGuard.foregroundWarning();
    void notice(active.id,signal,'Phone camera').catch(()=>false).then(ok=>{
      if(!ok)setProblem('Notifications blocked. Check Android settings.');
    });
    if(sound)void bridge.playOnce('camera-'+active.id+signal).catch(()=>setProblem('Alarm tone unavailable.'));
  },[active,loss,alarm,sound]);
  async function change(){
    Keyboard.dismiss();setProblem('');setBusy(true);
    try{
      if(active){
        verify();
        if(active.token){
          try{await request(active.base,'watch',{action:'disarm',id:active.id,pin},active.token);}
          catch{setProblem('Phone stopped. Check the laptop and disarm there if needed.');}
        }
        stop();setActive(null);setAlarm(null);setLoss(false);setConnected(false);setPercent(0);
      }else{
        const image=frame.current;
        if(!image||Date.now()-last.current>1200)throw Error('Wait for a fresh preview.');
        if(measureFrame(image,image,zone).obscured)throw Error('Aim at a well-lit area with visible detail.');
        let id='phone-'+Date.now(),token:string|undefined;
        const url=base.trim().replace(/\/$/,'');
        if(link){
          token=(await request(url,'pair',{code})).token;
          setCode('');
          const response=await request(url,'watch',{action:'arm',mode,pin},token);
          id=response.id;setConnected(true);
        }
        attempts.current={wrong:0,until:0};
        sent.current.clear();pendingEvents.current=[];until.current=0;confirm(false);seconds(0);
        lastDisplay.current=latestPercent.current=0;
        evaluate.current=detector(image,zone,mode,profile);
        setActive({id,pin,token,base:url});
        if(!frame.current)setLoss(true);
      }
      setPin('');
      requestAnimationFrame(()=>page.current?.scrollTo({y:0,animated:false}));
    }catch(e){setProblem(e instanceof Error?e.message:'Check laptop connection.');}
    finally{setBusy(false);}
  }
  function locate(cx:number,cy:number,size=zone.width){
    const clamp=(v:number)=>Math.max(0,Math.min(1-size,v-size/2));
    setZone({x:clamp(cx),y:clamp(cy),width:size,height:size});
  }
  const button=(label:string,fn:()=>void,selected=false,disabled=false)=>
    <Pressable accessibilityRole="button" disabled={busy||disabled} onPress={fn}
      style={[styles.button,{backgroundColor:selected?'#126654':paper,opacity:(busy||disabled) ? .54 : 1}]}>
      <Text style={{fontWeight:'600',color:selected?'white':ink}}>{label}</Text>
    </Pressable>;
  const inputStyle=[styles.input,{color:ink,backgroundColor:paper}];
  return <ScrollView ref={page} contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled" style={{backgroundColor:dark?'#0e191e':'#f0f5f3'}}>
    <View style={styles.row}><Text style={[styles.title,{color:ink}]}>Phone camera</Text>
      {!active&&button('Back',back)}</View>
    <Text style={{color:quiet}}>Local detection · No video or audio recording</Text>
    <Safety ink={ink} quiet={quiet} paper={paper}/>
    {active&&<View style={[styles.status,{backgroundColor:alarm||loss||(active.token&&!connected)?'#ffe2d3':'#cff0e3'}]}>
      <Text accessibilityRole="alert" style={styles.statusText}>{loss?'Camera feed interrupted':alarm?watchLabels[alarm]:'Watch armed'}</Text>
      <Text style={{color:'#213e3a'}}>{percent}% changed · {active.token?(connected?'Linked to laptop':'Laptop link lost'):'Phone only'}</Text>
    </View>}
    {preview?<View onLayout={e=>{zoneSize.current=e.nativeEvent.layout;}} style={styles.preview}>
      <Preview tile={tile} front={front} external={external} vision={adding&&!active&&vision==='family'?'enroll':vision+(active?':'+active.id+':'+profile+':'+pictures+(fallWatch?':fall':''):'')} style={StyleSheet.absoluteFill} />
      <Pressable accessibilityLabel="Watched area" style={StyleSheet.absoluteFill} disabled={!!active||busy}
        onPress={e=>locate(e.nativeEvent.locationX/zoneSize.current.width,e.nativeEvent.locationY/zoneSize.current.height)}>
        <View pointerEvents="none" style={[styles.box,{left:(zone.x*100+'%') as `${number}%`,top:(zone.y*100+'%') as `${number}%`,
          width:(zone.width*100+'%') as `${number}%`,height:(zone.height*100+'%') as `${number}%`}]}/>
      </Pressable>
    </View>:<View style={styles.empty}>
      <Text style={{color:'white',fontWeight:'700',fontSize:19}}>Camera off</Text>
      <Text style={{color:'#d7eee7',textAlign:'center'}}>Keep the phone still. Monitor only an area you have permission to use.</Text>
    </View>}
    {!!problem&&<Text accessibilityRole="alert" style={{color:dark?'#ffd3b6':'#963918'}}>{problem}</Text>}
    {preview?<View style={styles.row}>
      <Text style={{color:quiet}}>{ready?'Live preview':'Connecting…'}</Text>
      {!active&&button('Smaller',()=>locate(zone.x+zone.width/2,zone.y+zone.height/2,Math.max(.2,zone.width-.1)))}
      {!active&&button('Larger',()=>locate(zone.x+zone.width/2,zone.y+zone.height/2,Math.min(.8,zone.width+.1)))}
      {button('Stop',stop)}
    </View>:!active&&<View style={styles.row}>
      {!external&&button(front?'Front lens':'Rear lens',()=>setFront(!front))}
      {button('Enable camera',enable,true)}
    </View>}
    {!active&&!preview&&<ExternalCamera id={external} choose={v=>{setFront(false);selectInput(v);pickTile(fullFeed);}} disabled={busy} ink={ink} quiet={quiet}/>}
    {!active&&!preview&&!!external&&<RecorderLayout tile={tile} select={v=>{pickTile(v);setZone(defaultZone);}} disabled={busy} ink={ink} quiet={quiet}/>}
    {preview&&tile.side>1&&<Text style={{color:ink}}>{tileName(tile)} · Only this tile is monitored when armed.</Text>}
      <PeopleSettings mode={vision} change={setVision} preview={preview} ink={ink} quiet={quiet} armed={active?.id} busy={busy} adding={adding} enroll={enroll}/>
    {!active&&<ProtectionSettings {...{ink,quiet,paper,profile,choose,pictures,capture,busy,fallWatch,checkFalls}} people={vision!=='off'}/>}
    {active&&<Text style={{color:quiet}}>{profile} mode · Snapshots {pictures==='off'?'off':'enabled'}</Text>}
    {!active&&<>
      <View style={styles.row}>{(['door','window','item','motion'] as const).map(k=>
        <View key={k}>{button(modeNames[k],()=>setMode(k),mode===k)}</View>)}</View>
      <Text style={{color:quiet}}>Tap the preview to place the box. {modeHelp[mode]}</Text>
      <View style={styles.row}><Text style={{color:ink}}>Alert tone</Text><Switch accessibilityLabel="Alert tone" value={sound} onValueChange={setSound}/>
        <Text style={{color:ink}}>Link to laptop</Text><Switch accessibilityLabel="Link to laptop" value={link} onValueChange={setLink}/></View>
      {link&&<>
        <Text style={{color:quiet}}>On the laptop open Theft watch → Link Android camera. Use the camera code, not a viewer code.</Text>
        <TextInput style={inputStyle} accessibilityLabel="Camera endpoint" autoCapitalize="none" value={base} onChangeText={setBase}/>
        <TextInput secureTextEntry style={inputStyle} placeholder="Camera code" placeholderTextColor={quiet} accessibilityLabel="Camera code" keyboardType="number-pad" maxLength={6} value={code} onChangeText={v=>setCode(v.replace(/\D/g,''))}/>
      </>}
    </>}
    {(preview||active)&&<>
      <Text style={{color:ink}}>{active?'Enter watch PIN':'Set a six-digit disarm PIN'}</Text>
      <TextInput secureTextEntry style={inputStyle} accessibilityLabel="Watch PIN" maxLength={6} keyboardType="number-pad" value={pin} onChangeText={v=>setPin(v.replace(/\D/g,''))}/>
      {button(active?'Disarm watch':'Arm watch',change,true,pin.length!==6||(!active&&(!ready||(link&&code.length!==6))))}
      {active&&mode==='door'&&!alarm&&!loss&&<>
        <Text style={{color:quiet}}>{admitted?'Expected passage recorded. Another crossing will alert.':remaining?
          'One expected crossing · '+remaining+' s left':'Confirm your visitor, then enter the watch PIN to allow one crossing for 30 seconds.'}</Text>
        {!admitted&&!remaining&&button('Allow one visitor',allow,false,pin.length!==6)}
      </>}
    </>}
    <Text style={{color:quiet}}>Leave this screen open. Locking the phone or switching apps stops the camera. Visible changes can cause false alarms.</Text>
  </ScrollView>;
}

const styles=StyleSheet.create({
  page:{padding:16,gap:12,paddingBottom:32}, title:{fontSize:25,fontWeight:'700'},
  row:{flexDirection:'row',flexWrap:'wrap',gap:5,justifyContent:'space-between',alignItems:'center'},
  preview:{width:'100%',aspectRatio:1.34,borderRadius:16,overflow:'hidden',backgroundColor:'#172a2d'},
  empty:{alignItems:'center',justifyContent:'center',backgroundColor:'#163b3c',borderRadius:16,padding:28,gap:12},
  box:{position:'absolute',borderWidth:3,borderColor:'#83ffcc',borderRadius:6},
  button:{paddingHorizontal:10,minHeight:44,borderWidth:1,borderColor:'#68988a',justifyContent:'center',alignItems:'center',borderRadius:10},
  input:{borderWidth:1,borderColor:'#8ea7a1',borderRadius:10,padding:10,minHeight:45},
  status:{padding:14,gap:4,borderRadius:12},statusText:{fontSize:19,fontWeight:'700',color:'#244039'},
});
