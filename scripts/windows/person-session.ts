import {InferenceSession,Tensor} from 'onnxruntime-node';

export const providerOptions=(device?:number):InferenceSession.SessionOptions=>({
  executionProviders:device===undefined?['cpu']:[{name:'dml',deviceId:device}],
  ...(device===undefined?{}:{enableMemPattern:false,executionMode:'sequential'}),
  // With one CPU thread the idle interval between camera frames does not
  // spin a helper. Leave the DirectML profile unchanged.
  intraOpNumThreads:device===undefined?1:2,interOpNumThreads:1,
});

// Requests to the vision worker are serial. Retry the affected sample once
// and stay on CPU for this worker lifetime if the selected adapter fails.
export function personSession(path:string|Uint8Array,device?:number,retryCPU=true){
  let session:InferenceSession|undefined;
  let failed=false;
  async function close(){
    const old=session;
    session=undefined;
    await old?.release().catch(()=>{});
  }
  async function run(input:Tensor){
    session??=await (typeof path==='string'?InferenceSession.create(path,providerOptions(device)):
      InferenceSession.create(path,providerOptions(device)));
    const result=await session.run({[session.inputNames[0]]:input},['output']);
    try{return (result.output.data as Float32Array).slice();}
    finally{result.output.dispose();}
  }
  return {close,
    get status(){return {provider:device===undefined?'cpu' as const:'dml' as const,device,failed};},
    async infer(input:Tensor){
      try{return await run(input);}
      catch(e){
        if(device===undefined||!retryCPU)throw e;
        failed=true;device=undefined;
        await close();
        return run(input);
      }
    },
  };
}

export function adapter(setting:string|undefined){
  return setting&&/^dml:([0-9]|[12][0-9]|3[01])$/.test(setting)?Number(setting.slice(4)):undefined;
}
