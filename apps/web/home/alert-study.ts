import {smokeDecision} from '@relay/core';

// Minimal, non-identifying projection of evidence/rehearsal20. The regression
// test checks each value and device link against the archived drill.
export const drill={
  firstChangeSeq:6, intervalMs:1000, readings:[23,33,45,56],
  receipts:[{device:'Android emulator',ms:259},{device:'Test browser',ms:423}]
} as const;

export function replaySmoke(last:number|null){
  const samples=drill.readings.map((smokeIndex,i)=>({
    seq:drill.firstChangeSeq+i,smokeIndex:i===drill.readings.length-1?last:smokeIndex
  }));
  const index=samples.findIndex((now,i)=>smokeDecision(samples[i-1],now));
  const original=last===drill.readings.at(-1);
  return {samples,original,delayMs:index<0?null:index*drill.intervalMs,
    receipts:original&&index>=0?drill.receipts:[]};
}
