export type Circuit={voltage:number;amps:number;frequency:number;phase:number};
export const referenceCircuit:Circuit={voltage:230,amps:5,frequency:50,phase:60};
export const limits={low:190,high:255,current:10,voltageDelay:500,currentDelay:300};
export const perCycle=128,cycles=4;
export function measureCircuit({voltage,amps,frequency,phase}:Circuit){
  if(![voltage,amps,frequency,phase].every(Number.isFinite)||voltage<0||amps<0||frequency<=0)
    throw Error('Invalid circuit values');
  const samples=perCycle*cycles,rate=frequency*perCycle;
  let vv=0,ii=0,vi=0;
  const waves=Array.from({length:samples},(_,i)=>{
    const t=i/rate,theta=2*Math.PI*frequency*t;
    const v=Math.SQRT2*voltage*Math.sin(theta);
    const a=Math.SQRT2*amps*Math.sin(theta-phase*Math.PI/180);
    vv+=v*v;ii+=a*a;vi+=v*a;
    return {t,v,a};
  });
  const vrms=Math.sqrt(vv/samples),irms=Math.sqrt(ii/samples),watts=vi/samples;
  const va=vrms*irms;
  return {vrms,irms,watts,va,pf:va>0?Math.max(-1,Math.min(1,watts/va)):null,waves,rate};
}
export type Trip='Overvoltage'|'Undervoltage'|'Overcurrent';
export type Breaker={cause?:Trip;pending?:Trip;elapsed:number;current:number};
export const closedBreaker:Breaker={elapsed:0,current:0};
export function stepBreaker(b:Breaker,reading:{vrms:number;irms:number},dtMs:number,reset=false):Breaker{
  if(![reading.vrms,reading.irms,dtMs].every(Number.isFinite)||dtMs<0)throw Error('Missing measurement');
  const voltage=reading.vrms>limits.high+1e-8?'Overvoltage':reading.vrms<limits.low-1e-8?'Undervoltage':undefined;
  const overload=reading.irms>limits.current+1e-8;
  if(reset&&!voltage&&!overload)return closedBreaker;
  if(b.cause)return b;
  const elapsed=voltage?(voltage===b.pending?b.elapsed:0)+dtMs:0;
  const current=overload?b.current+dtMs:0;
  const cause=current>=limits.currentDelay?'Overcurrent':elapsed>=limits.voltageDelay?voltage:undefined;
  return {cause,pending:voltage,elapsed,current};
}
