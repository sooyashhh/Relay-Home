import React,{useEffect,useState} from 'react';
import {Alert,DeviceEventEmitter,NativeModules,Pressable,Switch,Text,TextInput,View} from 'react-native';

export type VisionMode='off'|'people'|'family';
type Result={signal:string;session:string;detail:string;ready:boolean};
const guard=NativeModules.RelayGuard as {family:(action:string,name:string)=>Promise<string[]>};

export function PeopleSettings({mode,change,preview,ink,quiet,armed='',busy=false,adding,enroll}:{
  mode:VisionMode;change:(v:VisionMode)=>void;preview:boolean;ink:string;quiet:string;armed?:string;busy?:boolean;
  adding:boolean;enroll:(value:boolean)=>void;
}){
  const [view,show]=useState<Result>(),[names,setNames]=useState<string[]>([]);
  const [alias,name]=useState(''),[problem,report]=useState(''),[saving,save]=useState(false);
  const session=adding&&!armed&&mode==='family'?'enroll':mode+(armed?':'+armed:'');
  useEffect(()=>{
    if(!preview||mode!=='family'||armed)enroll(false);
    name('');report('');
  },[preview,mode,armed,enroll,adding]);
  useEffect(()=>{
    show(undefined);
    if(!preview||mode==='off')return;
    let expiry:ReturnType<typeof setTimeout>|undefined;
    const subscription=DeviceEventEmitter.addListener('relayVision',(event:Result)=>{
      if(event.session!==session)return;
      if(expiry!==undefined)clearTimeout(expiry);
      show(event);
      expiry=setTimeout(()=>show({session,detail:'Waiting for a fresh camera check…',signal:'',ready:false}),3000);
    });
    return ()=>{if(expiry!==undefined)clearTimeout(expiry);subscription.remove();};
  },[preview,mode,session]);
  async function edit(action:string,value=''){
    save(true);report('');
    try{setNames(await guard.family(action,value));name('');if(action!=='list')enroll(false);}
    catch(e){report(e instanceof Error?e.message:'Profiles unavailable');}
    finally{save(false);}
  }
  useEffect(()=>{
    if(!armed&&mode==='family')void edit('list');
    else {name('');setNames([]);report('');}
  },[mode,armed]);
  const disabled=busy||saving;
  const button=(label:string,press:()=>void,blocked=false)=>
    <Pressable onPress={press} accessibilityRole="button" disabled={disabled||blocked}
      style={{padding:11,minHeight:44,alignItems:'center',justifyContent:'center',borderWidth:1,borderRadius:10,borderColor:quiet,opacity:(disabled||blocked)?.45:1}}>
      <Text style={{color:ink,fontWeight:'600'}}>{label}</Text>
    </Pressable>;
  const row=(label:string,on:boolean,press:(v:boolean)=>void)=>
    <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8}}>
      <Text style={{color:ink,fontSize:16,fontWeight:'600',flex:1}}>{label}</Text>
      <Switch accessibilityLabel={label} value={on} disabled={disabled} onValueChange={press}/>
    </View>;
  return <View style={{gap:8}}>
    {!armed&&row('Detect people',mode!=='off',on=>change(on?'people':'off'))}
    {mode!=='off'&&<>
      {!armed&&<Text style={{color:quiet}}>Checks the whole view. A person can trigger an alert even outside the box.</Text>}
      {preview&&<Text accessibilityLiveRegion="polite" style={{color:ink,fontWeight:'600'}}>{view?.detail??'Starting person detection…'}</Text>}
      {!armed&&row('Match family faces',mode==='family',on=>{
        if(!on)return change('people');
        Alert.alert('Use face matching on this phone?','Only use it with permission. Faces are compared locally. Saved profiles stay encrypted on this phone. A match never disarms the watch.',[
          {text:'Cancel',style:'cancel'},{text:'Enable',onPress:()=>change('family')}]);
      })}
    </>}
    {!armed&&mode==='family'&&<>
      <Text style={{color:quiet}}>{adding?view?.ready?'Check complete. Save now with permission.':'Enter a nickname. Face the camera alone and follow the three prompts.':'Recognition is automatic. Only adding a profile needs head movements.'}</Text>
      {!preview&&<Text style={{color:quiet}}>Open the preview to add a family member.</Text>}
      {preview&&!adding&&button('Add family member',()=>enroll(true),names.length>=12)}
      {preview&&adding&&<>
        <TextInput placeholder="Family nickname" accessibilityLabel="Family nickname" placeholderTextColor={quiet}
          value={alias} onChangeText={name} autoCorrect={false} maxLength={24} editable={!disabled}
          style={{color:ink,borderWidth:1,borderColor:quiet,borderRadius:10,padding:12}}/>
        {button('Save with permission',()=>void edit('add',alias.trim()),!alias.trim()||!view?.ready||names.length>=12)}
        {button('Cancel',()=>enroll(false))}
      </>}
      {names.map(n=><View key={n} style={{flexDirection:'row',alignItems:'center',gap:10}}>
        <Text style={{color:ink,flex:1}}>{n}</Text>
        {button('Remove',()=>Alert.alert('Remove '+n+'?','Their saved face profile will be deleted from this phone.',[
          {text:'Cancel',style:'cancel'},{text:'Remove',style:'destructive',onPress:()=>void edit('remove',n)}]))}
      </View>)}
      {!!problem&&<Text accessibilityRole="alert" style={{color:ink}}>{problem}</Text>}
      {!!problem&&button('Clear saved profiles',()=>Alert.alert('Delete all profiles?','This cannot be undone.',[
        {text:'Cancel',style:'cancel'},{text:'Delete all',style:'destructive',onPress:()=>void edit('clear')}]))}
    </>}
  </View>;
}
