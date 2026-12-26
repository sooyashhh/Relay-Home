// Rectangular minimum-cost assignment. Each observation has its own spare
// column so dropping a bad match never forces a second bad match.
export function associate(cost:number[][],unmatched:number){
  const n=cost.length, real=cost[0]?.length??0, m=real+n;
  const u=Array(n+1).fill(0),v=Array(m+1).fill(0);
  const row=Array(m+1).fill(0),prev=Array(m+1).fill(0);
  for(let i=1;i<=n;i++){
    row[0]=i;
    let col=0;
    const best=Array(m+1).fill(Infinity),used=Array(m+1).fill(false);
    do{
      used[col]=true;
      const r=row[col];
      let delta=Infinity,next=0;
      for(let j=1;j<=m;j++){
        if(used[j])continue;
        const c=(j<=real?cost[r-1][j-1]:unmatched)-u[r]-v[j];
        if(c<best[j]){best[j]=c;prev[j]=col;}
        if(best[j]<delta){delta=best[j];next=j;}
      }
      for(let j=0;j<=m;j++){
        if(used[j]){u[row[j]]+=delta;v[j]-=delta;}
        else best[j]-=delta;
      }
      col=next;
    }while(row[col]);
    do{
      const previous=prev[col];
      row[col]=row[previous];
      col=previous;
    }while(col);
  }
  const result:number[]=Array(n).fill(-1);
  for(let j=1;j<=real;j++)if(row[j])result[row[j]-1]=j-1;
  return result;
}
