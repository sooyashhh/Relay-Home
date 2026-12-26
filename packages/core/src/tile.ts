export type Tile={side:number;index:number};
export const fullFeed:Tile={side:1,index:0};
export const gridSizes=[1,2,3,4] as const;
export const tileName=({side,index}:Tile)=>side===1?'Single feed':'Tile '+(index+1)+' of '+(side*side);

