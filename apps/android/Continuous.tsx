import React,{useEffect,useRef,useState} from 'react';
import {BackHandler,Keyboard,NativeModules,PermissionsAndroid,Pressable,ScrollView,StyleSheet,Text,TextInput,View,DeviceEventEmitter} from 'react-native';
import {allowNotices,Preview} from './PhoneWatch';
import {ExternalCamera,RecorderLayout} from './ExternalCamera';
import {fullFeed,tileName,type Tile} from '../../packages/core/src/recorder';
import {describeEvent} from '../../packages/core/src/incident-review';
import {PeopleSettings,type VisionMode} from './PeopleSettings';
import {ProtectionSettings,Safety} from './Safety';
import type {Profile,CaptureChoice} from '../../packages/core/src/protection';
import {modeHelp,modeNames,watchLabels,type WatchMode,type WatchReading} from '../../packages/core/src/watch';

type Status={ip:string;listen:boolean;camera:string;link:string;receiver:string;frames:number;interrupted:boolean;
  mode:WatchMode|'';allowSeconds:number;admitted:boolean;localEvents:string;analysis:string;profile:Profile;pictures:CaptureChoice;photoStatus:string;tileLabel:string};
const guard=NativeModules.RelayGuard as {
  state():Promise<Status>;
  showCheck(on:boolean):void;
  inspect(ip:string):Promise<string>;
  pair(ip:string,hash:string,code:string):Promise<void>;
  arm(pin:string,front:boolean,mode:WatchMode,code:string,vision:VisionMode,profile:Profile,pictures:CaptureChoice,external:string,fallWatch:boolean,tileCode:number):Promise<void>;
  visitor(pin:string):Promise<void>;
  disarm(pin:string):Promise<void>;
  listening(value:boolean):Promise<void>;
  forget():Promise<void>;
};
function CameraPreview({front,external,fault,vision,tile}:{front:boolean;external:string;fault:(reason:string)=>void;vision:VisionMode|'enroll';tile:Tile}){
  useEffect(()=>{const listener=DeviceEventEmitter.addListener('relayCameraFault',fault);return ()=>listener.remove();},[fault]);
  return <View style={{height:260,width:'100%',backgroundColor:'#0d2424'}}>
    <Preview front={front} tile={tile} external={external} vision={vision} style={StyleSheet.absoluteFill}/>
    <View pointerEvents="none" style={{position:'absolute',left:'20%',top:'20%',height:'60%',width:'60%',
      borderColor:'#a4ffda',borderWidth:2,borderRadius:6}}/>
  </View>;
}
// Use the preview registered by PhoneWatch. Only one lens session can be open.
export function Continuous({dark,back,theme}:{dark:boolean;back:()=>void;theme:()=>void}){
  const [screen,show]=useState<'home'|'wifi'|'camera'>('home');
  const [state,setState]=useState<Status>();
  const page=useRef<ScrollView>(null);
  const [ip,setIp]=useState(''),[hash,setHash]=useState(''),[code,setCode]=useState('');
  const [pin,setPin]=useState(''),[remote,setRemote]=useState(''),[link,setLink]=useState(false);
  const [front,setFront]=useState(false),[mode,setMode]=useState<WatchMode>('item'),[preview,setPreview]=useState(false);
  const [external,selectInput]=useState('');
  const [tile,pickTile]=useState<Tile>(fullFeed);
  const [fallWatch,checkFalls]=useState(false);
  const [history,showHistory]=useState(false);
  const [expanded,explain]=useState('');
  const [activity,filterActivity]=useState<'all'|'alerts'|'family'>('all');
  const entries=(state?.localEvents??'').split('\n').filter(Boolean).filter(row=>{
    const kind=row.split('|')[2];
    return activity==='all'||(activity==='family'?kind==='familySeen':kind!=='familySeen'&&kind!=='expected');
  });
  const [vision,setVision]=useState<VisionMode>('people');
  const [profile,choose]=useState<Profile>('Away'),[pictures,capture]=useState<CaptureChoice>('off');
  const [adding,enroll]=useState(false);
  const [problem,setProblem]=useState(''),[busy,setBusy]=useState(false),[wifi,setWifi]=useState(false);
  const [error,setError]=useState('');
  const active=!!state&&state.camera!=='Off';
  useEffect(()=>{
    if(!active||screen!=='camera')return;
    guard.showCheck(true);
    const timer=setInterval(()=>guard.showCheck(true),650);
    return ()=>{clearInterval(timer);guard.showCheck(false);};
  },[screen,active]);
  const leave=()=>{
    if(busy)return;
    Keyboard.dismiss();setPreview(false);enroll(false);setRemoving(false);setWifi(false);setProblem('');setLink(false);
    setCode('');setPin('');setRemote('');setHash('');show('home');
  };
  useEffect(()=>{
    let live=true;
    const read=()=>guard.state().then(s=>{if(live){setState(s);setError('');}}).catch(()=>setError('Status unavailable'));
    void read();
    const timer=setInterval(read,1200);
    return ()=>{live=false;clearInterval(timer);};
  },[]);
  const bg=dark?'#101d20':'#f3f6f1',paper=dark?'#192e30':'#ffffff',ink=dark?'#eef7ee':'#153934';
  const quiet=dark?'#bed2cb':'#49665f',accent=dark?'#94e2c9':'#136853';
  const panel=[s.panel,{backgroundColor:paper,borderColor:dark?'#304f4c':'#d5e4db'}];
  const action=async(fn:()=>Promise<void>)=>{
    Keyboard.dismiss();setBusy(true);setProblem('');
    try{await fn();setState(await guard.state());}
    catch(e){setProblem(e instanceof Error?e.message:'Could not complete this step.');page.current?.scrollTo({y:0});}
    finally{setBusy(false);}
  };
  const button=(label:string,press:()=>void,primary=false,disabled=false)=>
    <Pressable accessibilityRole="button" onPress={press} disabled={disabled||busy}
      style={[s.button,{backgroundColor:primary?'#14634f':paper,borderColor:accent,opacity:(disabled||busy) ? .57 : 1}]}>
      <Text style={{fontWeight:'700',color:primary?'#ffffff':accent}}>{label}</Text>
    </Pressable>;
  const field=(label:string,value:string,change:(v:string)=>void,address=false)=>
    <View style={{gap:6}}>
      <Text style={{fontWeight:'600',color:ink}}>{label}</Text>
      <TextInput accessibilityLabel={label} value={value} autoCorrect={false} editable={!busy} secureTextEntry={!address}
        autoCapitalize="none" underlineColorAndroid="transparent" maxLength={address?15:6}
        placeholder={address?'e.g. 192.168.1.10':'6 digits'} placeholderTextColor={quiet} keyboardType={address?'default':'number-pad'}
        style={[s.field,{color:ink}]} onChangeText={v=>change(v.replace(address?/[^\d.]/g:/\D/g,''))}/>
    </View>;
  const auth=async()=>{
    if(!await allowNotices())throw Error('Allow notifications to keep watch status visible.');
  };
  const lens=async()=>{
    if(await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA)!=='granted')
      throw Error('Allow camera access to watch this area.');
  };
  const start=()=>action(async()=>{
    await auth();await lens();
    setPreview(false);
    await guard.arm(pin,front,mode,link?remote:'',vision,profile,pictures,external,fallWatch&&vision!=='off',tile.side*100+tile.index);
    setPin('');setRemote('');setLink(false);
    await new Promise<void>(r=>setTimeout(r,600));
    page.current?.scrollTo({y:0});
  });
  const receiver=state?.receiver==='Off'&&state.listen?'Reconnect to restore alerts':state?.receiver;
  const alerts=state?.ip?(state.listen?receiver:'Alerts paused'):'No laptop paired';
  const paired=!!state?.ip;
  const cameraLabel=error||(!state?'Checking…':active?state.camera:state.interrupted?'Watch interrupted':'Camera off');
  const attention=!!error||!!state?.interrupted||(active&&!cameraLabel.startsWith('Watch armed'));
  const [removing,setRemoving]=useState(false);
  const [checking,setChecking]=useState(false);
  const openWifi=()=>{setRemoving(false);show('wifi');setWifi(!paired);};
  const openCamera=()=>{setProblem('');show('camera');};
  const backStep=()=>{
    if(busy)return;
    if(removing){setRemoving(false);return;}
    if(hash){setHash('');setCode('');setProblem('');return;}
    leave();
  };
  useEffect(()=>{
    if(screen==='home')return;
    const subscription=BackHandler.addEventListener('hardwareBackPress',()=>{backStep();return true;});
    return ()=>subscription.remove();
  },[screen,busy,hash,removing]);
  const option=(title:string,select:()=>void,chosen:boolean)=>
    <Pressable accessibilityRole="button" accessibilityState={{selected:chosen}} disabled={busy}
        onPress={select} style={[s.option,{backgroundColor:chosen?paper:'transparent',borderColor:chosen?accent:'transparent'}]}>
      <Text style={{fontWeight:'700',color:chosen?accent:quiet}}>{title}</Text>
    </Pressable>;
  const text=[s.detail,{color:quiet}];
  const heading=[s.heading,{color:ink}];
  const addressValid=ip.split('.').length===4&&ip.split('.').every(v=>/^\d{1,3}$/.test(v)&&Number(v)<=255);
  const missing=!!error||!state;
  const listening=state?.listen&&state.receiver!=='Off';
  const issue=!!state?.ip&&state.listen&&receiver!=='Connected';
  const soft=dark?'#214941':'#def2eb';
  const caution=dark?'#ffcda1':'#99441f';
  if(screen==='home')return <ScrollView key="home" style={{backgroundColor:bg}} contentContainerStyle={s.home}>
    <View style={s.row}>
      <View style={s.brandRow}><View style={s.badge}><View style={s.logoRoof}/><View style={s.logoDoor}/></View>
        <Text style={[s.brand,{color:ink}]}>Relay Home</Text></View>
      <Pressable accessibilityRole="button" onPress={theme} style={[s.theme,{backgroundColor:paper}]}>
        <Text style={{color:accent,fontWeight:'700'}}>{dark?'Light':'Dark'}</Text>
      </Pressable>
    </View>
    <View style={[s.hero,attention&&{backgroundColor:'#77391f'}]}>
      <View style={s.ring}/><View style={[s.ring,{width:162,height:162,top:-10,right:-35}]}/>
      <View style={s.emblem}><View style={s.optic}><View style={s.glint}/></View></View>
      <Text style={s.overline}>PHONE CAMERA</Text>
      <Text accessibilityRole={attention?'alert':'header'} style={s.big}>{cameraLabel}</Text>
      <Text style={s.caption}>{error?'Waiting for the camera service.':active?state.link||'Watching on this phone':attention?'Check your camera before restarting.':'Watch a door, window or valuable with the screen locked.'}</Text>
      <Pressable accessibilityRole="button" style={[s.cta,missing&&{opacity:.6}]} disabled={missing} onPress={openCamera}>
        <Text style={s.ctaText}>{active?'Manage watch':'Set up camera'}</Text>
      </Pressable>
    </View>
    <Safety ink={ink} quiet={quiet} paper={paper}/>
    <Text style={[s.section,{color:ink}]}>Laptop alerts</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={paired?'Wi-Fi alerts':'Pair over Wi-Fi'} disabled={missing}
        accessibilityHint={alerts} style={[s.tile,{backgroundColor:paper}]} onPress={openWifi}>
      <View style={[s.icon,{backgroundColor:soft}]}>
        <View style={{borderColor:accent,borderWidth:2,borderRadius:3,width:21,height:14}}/>
        <View style={{width:26,height:2,borderRadius:3,backgroundColor:accent,marginTop:2}}/>
      </View>
      <View style={{flex:1,gap:4}}>
        <Text style={[s.line,{color:ink}]}>{missing?'Checking laptop…':paired?'Wi-Fi alerts':'Pair over Wi-Fi'}</Text>
        <Text style={[s.detail,{color:issue?caution:quiet}]}>{missing?'Waiting for status':paired?alerts:'Get alerts from your laptop camera'}</Text>
      </View><Text style={{fontSize:26,color:accent}}>›</Text>
    </Pressable>
    {!paired&&<Text style={[s.note,{color:quiet}]}>You can use the phone camera without a laptop.</Text>}
    {!!state?.localEvents&&<View style={{gap:10,marginTop:18}}>
      {button(history?'Hide camera activity':'Recent camera activity',()=>showHistory(!history))}
      {history&&<View style={[s.options,{backgroundColor:paper}]}>
        {option('All',()=>filterActivity('all'),activity==='all')}
        {option('Alerts',()=>filterActivity('alerts'),activity==='alerts')}
        {option('Family',()=>filterActivity('family'),activity==='family')}
      </View>}
      {history&&!entries.length&&<Text style={text}>{activity==='family'?'No recent family matches. Names stay out of history.':'No recent camera alerts.'}</Text>}
      {history&&entries.map((row,i)=>{
        const [time,area,kind]=row.split('|');
        const detail=describeEvent(kind as WatchReading);
        return <Pressable key={row+i} accessibilityRole="button" accessibilityState={{expanded:expanded===row}}
          onPress={()=>explain(expanded===row?'':row)} style={{backgroundColor:paper,borderRadius:14,padding:14,gap:6}}>
          <Text style={[s.line,{color:ink}]}>{watchLabels[kind as WatchReading]??'Watch event'}</Text>
          <Text style={text}>{modeNames[area as WatchMode]} · {new Date(Number(time)).toLocaleString()}</Text>
          {expanded===row?<><Text style={text}>{detail.reason}</Text><Text style={text}>{detail.policy}</Text></>:
            <Text style={{color:accent,fontWeight:'600'}}>Why was this recorded?</Text>}
        </Pressable>;
      })}
    </View>}
    <Pressable accessibilityRole="button" accessibilityLabel="Open simulation" onPress={back} style={[s.demo,{borderTopColor:dark?'#365252':'#d7e4dd'}]}>
      <View style={{flex:1,gap:3}}><Text style={[s.line,{color:ink}]}>Open simulation</Text>
        <Text style={text}>Practice drills and USB viewer</Text></View>
      <Text style={{fontSize:26,color:accent}}>›</Text>
    </Pressable>
  </ScrollView>;
  return <ScrollView key={screen} ref={page} style={{backgroundColor:bg}} contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
    <View style={s.row}>{button('Back',backStep)}<Text style={[s.line,{color:quiet}]}>Relay Home</Text></View>
    {!!(error||problem)&&<Text accessibilityRole="alert" style={[s.detail,{color:caution}]}>{error||problem}</Text>}
    <Safety ink={ink} quiet={quiet} paper={paper}/>
    {screen==='wifi'?<View style={panel}>
      {state?.ip?removing?<><Text style={heading}>Forget this laptop?</Text>
        <Text style={text}>Alerts from this laptop will stop. To get them again, you’ll need a new pairing code.</Text>
        {button('Cancel',()=>setRemoving(false),true)}
        {button('Forget laptop',()=>action(async()=>{
          await guard.forget();setRemoving(false);setLink(false);setHash('');setIp('');setWifi(false);
        }),false,active)}
      </>:<>
        <Text style={[s.kicker,{color:accent}]}>LAPTOP ALERTS</Text>
        <Text accessibilityLiveRegion="polite" style={[heading,issue&&{color:caution}]}>{alerts}</Text>
        <Text style={text}>{state.ip.startsWith('100.')?'Private VPN · Keep Tailscale connected · ':''}{state.ip}</Text>
        <Text style={text}>{!listening?'Resume alerts to receive notifications on your lock screen.':receiver==='Connected'?'Lock your phone and choose Send test alert on the laptop.':receiver==='Access revoked'?'Remove this connection, then pair again on Windows.':'Keep the laptop on and connect both devices to the same Wi-Fi.'}</Text>
        {button(listening?'Pause alerts':'Resume alerts',()=>action(async()=>{
          const enable=!listening;if(enable)await auth();await guard.listening(enable);
        }),!listening)}
        {button(active?'Manage watch':'Set up camera',openCamera)}
        <Pressable accessibilityRole="button" disabled={busy||active} style={s.remove} onPress={()=>setRemoving(true)}>
          <Text style={{color:active?quiet:caution,fontWeight:'600'}}>Remove connection</Text>
        </Pressable>
        {active&&<Text style={text}>Disarm the camera before removing the laptop.</Text>}
      </>:!wifi?<>{button('Pair over Wi-Fi',()=>setWifi(true),true)}
        <Text style={text}>Your phone camera also works on its own.</Text></>:<>
        <Text style={[s.kicker,{color:accent}]}>{hash?'STEP 2 OF 2':'STEP 1 OF 2'}</Text>
        <View style={s.steps}><View style={[s.step,{backgroundColor:accent}]}/><View style={[s.step,{backgroundColor:hash?accent:soft}]}/></View>
        {!hash?<><Text style={heading}>Find your laptop</Text>
          <Text style={text}>Use the same trusted Wi-Fi and choose Pair Android on Windows. For alerts away from home, connect both devices to Tailscale and choose Pair through Tailscale instead.</Text>
          {field('Laptop IP address',ip,v=>{setIp(v);setCode('');},true)}
          {!!ip&&!addressValid&&<Text style={text}>Enter four numbers with dots between them.</Text>}
          {button(checking?'Looking for laptop…':'Check laptop',()=>action(async()=>{
            setChecking(true);
            try{setHash(await guard.inspect(ip));}finally{setChecking(false);}
          }),true,!addressValid)}
        </>:<>
          <Text style={heading}>Is this your laptop?</Text>
          <Text style={text}>Compare all six groups with the identity on Windows. If any group differs, cancel pairing.</Text>
          <View style={[s.fingerprint,{backgroundColor:soft}]}>
            <Text selectable style={[s.identity,{color:ink}]}>{hash.slice(0,24).toUpperCase().match(/.{4}/g)?.join(' ')}</Text>
          </View>
          {field('Wi-Fi code',code,setCode)}
          {button('Match and pair',()=>action(async()=>{
            await auth();
            try{await guard.pair(ip,hash,code);setWifi(false);}
            finally{setCode('');setHash('');}
          }),true,code.length!==6)}
        </>}
        {button('Cancel pairing',leave)}
      </>}
    </View>:<View style={panel}>
      <Text style={heading}>Background camera</Text>
      {active?<><Text accessibilityRole="alert" style={[s.status,{color:'#163c37',backgroundColor:state.camera.startsWith('Watch armed')?'#c1e9db':'#ffe1cd'}]}>{state.camera}</Text>
        <Text style={text}>{state.link||'Phone only'} · {state.frames} frames</Text>
        <Text style={text}>{state.profile} mode · Snapshots {state.pictures==='off'?'off':'enabled'}</Text>
        {!!state.tileLabel&&<Text style={text}>{state.tileLabel} · Recorder input</Text>}
        {!!state.photoStatus&&<Text style={text}>{state.photoStatus}</Text>}
        {!!state.analysis&&<Text accessibilityLiveRegion="polite" style={[s.line,{color:ink}]}>{state.analysis}</Text>}
        {state.camera.startsWith('Camera feed')&&<Text style={text}>Disarm, check the lens and restart monitoring.</Text>}
        {state.mode==='door'&&state.allowSeconds>0&&<Text style={text}>One expected crossing · {state.allowSeconds} s left</Text>}
        {field('Disarm PIN',pin,setPin)}
        {button('Disarm camera',()=>action(async()=>{await guard.disarm(pin);setPin('');setLink(false);setRemote('');}),true,pin.length!==6)}
        {state.mode==='door'&&!state.admitted&&state.allowSeconds===0&&state.camera.startsWith('Watch armed')&&<>
          <Text style={text}>Expecting someone? Confirm who it is, then enter your watch PIN. Only the next crossing within 30 seconds is allowed. Other alerts stay on.</Text>
          {button('Allow one visitor',()=>action(async()=>{await guard.visitor(pin);setPin('');}),false,pin.length!==6)}
        </>}
      </>:<>
        {state?.interrupted&&<Text style={[s.detail,{color:caution}]}>Previous watch stopped. Check the view before restarting.</Text>}
        <Text style={[s.line,{color:ink}]}>What are you watching?</Text>
        <View style={[s.options,{backgroundColor:bg}]}>
          {option('Door',()=>setMode('door'),mode==='door')}{option('Window',()=>setMode('window'),mode==='window')}
        </View>
        <View style={[s.options,{backgroundColor:bg}]}>
          {option('Valuable',()=>setMode('item'),mode==='item')}{option('Entrance',()=>setMode('motion'),mode==='motion')}
        </View>
        <Text style={text}>{modeHelp[mode]} Keep the subject centred and the phone still.</Text>
        <View style={s.row}>
          {!external&&button(front?'Front lens':'Rear lens',()=>setFront(!front),false,preview)}
          {button(preview?'Close preview':'Preview lens',()=>action(async()=>{if(!preview)await lens();setPreview(!preview);}))}
        </View>
        {!preview&&<ExternalCamera id={external} choose={v=>{setFront(false);selectInput(v);pickTile(fullFeed);}} disabled={busy} ink={ink} quiet={quiet}/>}
        {!preview&&!!external&&<RecorderLayout tile={tile} select={pickTile} disabled={busy} ink={ink} quiet={quiet}/>}
        {preview&&tile.side>1&&<Text style={text}>{tileName(tile)} · Only this tile is monitored when armed.</Text>}
        {preview&&<><CameraPreview tile={tile} front={front} external={external} vision={adding&&vision==='family'?'enroll':vision} fault={reason=>{setPreview(false);setProblem(reason);}}/>
          <Text style={text}>The box is an aiming guide. Monitoring uses the middle 60% of the sensor. The preview may be cropped.</Text></>}
        <PeopleSettings mode={vision} change={setVision} preview={preview} ink={ink} quiet={quiet} busy={busy} adding={adding} enroll={enroll}/>
        <ProtectionSettings {...{ink,quiet,paper,profile,choose,pictures,capture,busy,fallWatch,checkFalls}} people={vision!=='off'}/>
        {!!state?.ip&&<>
          {button(link?'Share with laptop · On':'Share with laptop · Off',()=>{setLink(!link);setRemote('');},link)}
          {link&&<><Text style={text}>On Windows, choose Set up camera, then Link Android camera. Only event details are shared.</Text>{field('Camera code',remote,setRemote)}</>}
        </>}
        {field('Six-digit watch PIN',pin,setPin)}
        <Text style={text}>Remember this PIN to stop monitoring. History saves event details without images or names.</Text>
        {button('Start background watch',start,true,missing||pin.length!==6||(link&&remote.length!==6)||(tile.side>1&&!preview))}
      </>}
      <Text style={text}>You can lock the screen. Keep the phone powered and restart the watch after a reboot or force stop.</Text>
    </View>}
  </ScrollView>;
}
const s=StyleSheet.create({
  home:{paddingHorizontal:20,paddingTop:16,paddingBottom:32},brand:{fontWeight:'800',fontSize:24,letterSpacing:-.75},
  theme:{minWidth:70,padding:12,alignItems:'center',borderRadius:24},hero:{marginTop:21,backgroundColor:'#0b5049',borderRadius:26,overflow:'hidden',padding:22},
  ring:{width:222,height:222,borderRadius:160,borderColor:'#ffffff1a',borderWidth:1,position:'absolute',right:-65,top:-40},
  emblem:{alignItems:'center',justifyContent:'center',position:'absolute',right:14,top:30,width:66,height:66,borderRadius:33,backgroundColor:'#ffffff15'},
  optic:{width:46,height:46,borderWidth:6,borderColor:'#b7edda',borderRadius:23,backgroundColor:'#102f36',alignItems:'center',justifyContent:'center'},
  glint:{width:13,height:13,borderRadius:7,backgroundColor:'#88ccbe',marginRight:8,marginBottom:8},
  badge:{width:32,height:32,borderRadius:10,backgroundColor:'#116253',alignItems:'center',justifyContent:'center'},
  brandRow:{flexDirection:'row',gap:9,alignItems:'center'},
  logoRoof:{position:'absolute',top:9,width:14,height:14,borderTopWidth:2,borderLeftWidth:2,transform:[{rotate:'45deg'}],borderColor:'white'},
  logoDoor:{width:15,height:9,borderWidth:2,borderTopWidth:0,borderColor:'white',marginTop:5},
  steps:{flexDirection:'row',gap:6},step:{flex:1,height:4,borderRadius:4},
  fingerprint:{padding:14,borderRadius:14},remove:{minHeight:48,justifyContent:'center',alignItems:'center'},
  options:{flexDirection:'row',gap:4,padding:4,borderRadius:15},
  option:{flex:1,borderWidth:1,borderRadius:11,alignItems:'center',justifyContent:'center',minHeight:44},
  overline:{fontSize:11,color:'#c5f1e1',fontWeight:'700',letterSpacing:1.9},big:{fontSize:29,fontWeight:'700',color:'white',letterSpacing:-.8,marginTop:8,marginRight:52},
  caption:{marginTop:19,fontSize:15,color:'#e1f3ef',lineHeight:21},cta:{backgroundColor:'#aff1d3',borderRadius:14,padding:15,alignItems:'center',marginTop:20},
  ctaText:{color:'#0a4037',fontSize:16,fontWeight:'700'},section:{fontWeight:'700',fontSize:19,marginTop:26,marginBottom:12},
  tile:{flexDirection:'row',gap:13,alignItems:'center',padding:16,borderRadius:19},icon:{height:46,width:46,borderRadius:15,alignItems:'center',justifyContent:'center'},
  line:{fontSize:16,fontWeight:'700'},detail:{fontSize:14,lineHeight:20},note:{fontSize:13,lineHeight:19,marginTop:12,marginHorizontal:4},
  demo:{flexDirection:'row',borderTopWidth:1,marginTop:24,paddingTop:18,paddingBottom:10,alignItems:'center',gap:4},
  page:{padding:16,gap:12,paddingBottom:40},title:{fontSize:26,fontWeight:'700'},heading:{fontSize:23,fontWeight:'700'},
  row:{flexDirection:'row',gap:8,alignItems:'center',justifyContent:'space-between',flexWrap:'wrap'},
  panel:{borderWidth:1,padding:16,borderRadius:19,gap:12},kicker:{fontSize:11,fontWeight:'700',letterSpacing:1.6},
  button:{borderWidth:1,borderRadius:11,minHeight:48,paddingHorizontal:14,justifyContent:'center',alignItems:'center'},
  field:{borderColor:'#8eaca0',borderWidth:1,borderRadius:11,minHeight:46,padding:12},
  status:{padding:14,borderRadius:12,fontWeight:'700',fontSize:17},
  identity:{fontFamily:'monospace',fontSize:15,fontWeight:'700'},
});
