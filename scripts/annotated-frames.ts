// Source indices follow the labelled grid even on fractional-rate clips.
// Group sums to stay below FFmpeg's expression nesting limit.
export function selectFrames(indices:number[]){
  if(!indices.length||indices.some((i,j)=>!Number.isSafeInteger(i)||i<0||j>0&&i<=indices[j-1]))
    throw Error('Expected increasing source frame indices');
  return Array.from({length:Math.ceil(indices.length/16)},(_,j)=>
    '('+indices.slice(j*16,j*16+16).map(i=>'eq(n\\,'+i+')').join('+')+')').join('+');
}
