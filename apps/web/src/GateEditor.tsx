import React,{useRef,useState} from 'react';
import {defaultGate,fullHeightGate,isFullHeight,validGate,type Gate,type Point} from '@relay/core';
import './gate.css';

type Editor={gate:Gate;change:(g:Gate)=>void;locked:boolean};
export function GateTools({gate,change,locked}:Editor){
  const previous=useRef<Gate>(defaultGate);
  if(locked)return null;
  const full=isFullHeight(gate),right=gate.a.y<gate.b.y;
  return <div className="gate-tools">
    <button type="button" onClick={()=>change(full?fullHeightGate(!right):{...gate,a:gate.b,b:gate.a})}>Flip direction</button>
    <button type="button" aria-pressed={full} onClick={()=>{
      if(full)change(previous.current);
      else{previous.current=gate;change(fullHeightGate(right));}
    }}>Full height</button>
    <button type="button" onClick={()=>change(defaultGate)}>Reset</button>
    {!validGate(gate)&&<small role="alert">Keep the corners in order and point the arrow into the shaded area.</small>}
  </div>;
}
export function GateEditor({gate,change,locked,points=[],tentative=[]}:Editor&{points?:Point[];tentative?:Point[]}){
  const box=useRef<HTMLDivElement>(null);
  const [polygon,editArea]=useState(false);
  const {a,b,area}=gate;
  const dx=b.y-a.y,dy=a.x-b.x,angle=Math.atan2(dy,dx);
  function move(index:number,x:number,y:number){
    const clamp=(n:number)=>Math.min(.975,Math.max(.025,n));
    const p={x:clamp(x),y:clamp(y)};
    change(polygon?{...gate,area:area.map((v,i)=>i===index?p:v)}:{...gate,[index?'b':'a']:p});
  }
  return <div className="gate-overlay" ref={box}>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <polygon points={area.map(p=>p.x*100+','+p.y*100).join(' ')} fill="#ab9ff24d" stroke="#c6baff" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
      <line x1={a.x*100} x2={b.x*100} y1={a.y*100} y2={b.y*100} stroke="#fff" strokeWidth="3" vectorEffect="non-scaling-stroke"/>
    </svg>
    <span className="gate-arrow" aria-hidden="true" style={{left:(a.x+b.x)*50+'%',top:(a.y+b.y)*50+'%',transform:'translate(-50%,-50%) rotate('+angle+'rad)'}}>→</span>
    {tentative.map((p,i)=><i key={'weak'+i} className="uncertain" aria-hidden="true" style={{left:p.x*100+'%',top:p.y*100+'%'}}/>)}
    {points.map((p,i)=><i key={i} style={{left:p.x*100+'%',top:p.y*100+'%'}}/>)}
    {!locked&&<>
      <div className="gate-switch">
        <button type="button" aria-pressed={!polygon} onClick={()=>editArea(false)}>Entry line</button>
        <button type="button" aria-pressed={polygon} onClick={()=>editArea(true)}>Zone</button>
      </div>
      {(polygon?area:[a,b]).map((p,index)=><button type="button" className="gate-point" key={index}
        aria-label={(polygon?'Zone corner ':'Line endpoint ')+(index+1)}
        style={{left:'clamp(11px,'+p.x*100+'%,100% - 11px)',top:'clamp(11px,'+p.y*100+'%,100% - 11px)'}}
        onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);}}
        onPointerMove={e=>{
          if(!e.currentTarget.hasPointerCapture(e.pointerId))return;
          const r=box.current!.getBoundingClientRect();
          move(index,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
        }}
        onKeyDown={e=>{
          const k=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].indexOf(e.key);
          if(k<0)return;
          e.preventDefault();move(index,p.x+[-.02,.02,0,0][k],p.y+[0,0,-.02,.02][k]);
        }}/>)}
    </>}
  </div>;
}
