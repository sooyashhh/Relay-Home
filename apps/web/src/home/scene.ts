import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import pieces from './pieces.json';

export const day=new URL('./angle-day.png',import.meta.url).href;
export const night=new URL('./angle-night.png',import.meta.url).href;
type Piece = [string,number,number,number,number,number,number,string,string,number,number,number];

function build(scene:T.Scene) {
  // Render the same pieces used for the offline Cycles cameras with instanced geometry.
  const groups=new Map<string,Piece[]>();
  for(const p of pieces as Piece[]){
    // The baked view has a folded door and handle. The orbit view uses the hinge below.
    if((p[1]===.41&&p[2]===3.54)||(p[1]===.8&&p[2]===3.56))continue;
    const key=p[0]+(p[10]?' curved':'')+p[8];
    if(!groups.has(key)) groups.set(key,[]);
    groups.get(key)!.push(p);
  }
  const temp=new T.Object3D();
  for(const rows of groups.values()){
    const [shape,,,,,,,,finish,,round]=rows[0];
    const geometry=shape==='box'?round?new RoundedBoxGeometry(1,1,1,3,.099):new T.BoxGeometry():
      shape==='ball'?new T.SphereGeometry(.5,20,14):new T.CylinderGeometry(.5,shape==='plate'?.31:shape==='pot'?.38:.5,1,28);
    const material=new T.MeshStandardMaterial({roughness:finish==='metal'?.32:.79,
      metalness:finish==='metal'?.42:0,emissive:finish==='lamp'?0xffb453:0,emissiveIntensity:.9});
    const batch=new T.InstancedMesh(geometry,material,rows.length);
    rows.forEach(([,x,z,b,w,d,h,color,,angle,,tilt],i)=>{
      temp.position.set(x,b+h/2,z);
      temp.rotation.set(0,angle,-tilt,'YXZ');
      temp.scale.set(w,h,d);
      temp.updateMatrix();
      batch.setMatrixAt(i,temp.matrix);
      batch.setColorAt(i,new T.Color('#'+color));
    });
    batch.castShadow=true;batch.receiveShadow=true;
    scene.add(batch);
  }
}



import { endpoints, panel, rooms, type DemoSensor, type Sample } from '@relay/core';

export type Room = typeof rooms[number]['id'];
export type Target = Room | DemoSensor | 'home' | 'doorway' | 'window';
type Point = [number,number,number];
const center = new T.Vector3(4.65,.32,3.6);
const offset = new T.Vector3(11.4,14.8,16.5).sub(center);
const up = new T.Vector3(0,1,0);
const anchors: Record<DemoSensor|'doorway'|'window',Point> = {
  doorway:[-.09,1.63,4.02], window:[-.1,1.66,5.88],
  smoke: [6.9,.93,6.76], panel: [panel.x-.14,1,4.78], shelf: [1.32,.91,3.62]
};

function actor(coat:string,skin:string) {
  const root=new T.Group(),body=new T.Group(),upper=new T.Group();
  root.add(body);body.add(upper);
  upper.position.y=.87;
  function mesh(parent:T.Group,geometry:T.BufferGeometry,color:string,x:number,y:number,z:number){
    const part=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.84}));
    part.position.set(x,y,z);parent.add(part);return part;
  }
  function oval(parent:T.Group,color:string,x:number,y:number,z:number,w:number,h:number,d:number){
    const piece=mesh(parent,new T.SphereGeometry(.5,18,14),color,x,y,z);
    piece.scale.set(w,h,d);return piece;
  }
  const seam=new T.Color(coat).multiplyScalar(.61).getStyle();
  const profile=(points:number[][],color:string,depth:number)=>{
    const part=mesh(upper,new T.LatheGeometry(points.map(([y,r])=>new T.Vector2(r,y)),24),color,0,0,0);
    part.scale.z=depth;
  };
  profile([[-.065,0],[-.06,.176],[.08,.185],[.19,.169],[.37,.208],[.47,.209],[.51,.165],[.566,.086],[.56,0]],coat,.695);
  profile([[-.056,.177],[-.024,.183]],seam,.704);
  profile([[.502,.13],[.565,.115],[.582,.086]],seam,.85);
  mesh(upper,new T.CylinderGeometry(.068,.083,.143,16),skin,0,.591,0);
  oval(upper,skin,0,.733,.018,.211,.298,.242);
  oval(upper,'#2a211f',0,.809,-.008,.23,.183,.261);
  oval(upper,'#2a211f',0,.752,-.062,.218,.218,.145);
  oval(upper,skin,0,.711,.136,.037,.053,.036);
  for(const side of [-1,1]){
    oval(upper,skin,.102*side,.715,0,.032,.067,.049);
    oval(upper,'#32211d',.043*side,.747,.128,.015,.012,.01);
    oval(upper,'#2a211f',.098*side,.783,.021,.021,.092,.11);
  }
  const legs:T.Group[]=[],shins:T.Group[]=[],arms:T.Group[]=[],elbows:T.Group[]=[];
  function joint(parent:T.Group,x:number,y:number){
    const part=new T.Group();part.position.set(x,y,0);parent.add(part);return part;
  }
  const limb=(parent:T.Group,color:string,length:number,radius:number)=>{
    mesh(parent,new T.CapsuleGeometry(radius,length-1.32*radius,7,14),color,0,-length/2,0);
  };
  oval(body,'#2a3943',0,.827,0,.351,.22,.264);
  for(const side of [-1,1]){
    const thigh=joint(body,side*.097,.841),shin=joint(thigh,0,-.385);
    legs.push(thigh);shins.push(shin);
    limb(thigh,'#2b3a47',.41,.088);limb(shin,'#25323e',.39,.072);
    mesh(shin,new RoundedBoxGeometry(.138,.11,.261,3,.046),'#302f2e',0,-.384,.042);
    mesh(shin,new RoundedBoxGeometry(.143,.031,.266,2,.012),'#aa9c88',0,-.433,.042);
    const arm=joint(upper,side*.213,.443),elbow=joint(arm,0,-.302);
    arms.push(arm);elbows.push(elbow);
    limb(arm,coat,.315,.075);limb(elbow,coat,.265,.059);
    mesh(elbow,new T.CylinderGeometry(.056,.048,.054,14),seam,0,-.251,0);
    oval(elbow,skin,0,-.323,.012,.082,.139,.09);
  }
  const shadow=mesh(root,new T.CircleGeometry(.275,40),'#0f1c20',0,.049,0);
  shadow.rotation.x=-Math.PI/2;shadow.scale.y=.78;
  shadow.material.transparent=true;shadow.material.opacity=.23;shadow.material.depthWrite=false;
  return {root,pose(posture?:string|null,step=0,crouch=0,reach=0){
    const down=posture==='Horizontal',sit=posture==='Seated';
    body.rotation.z=down?-Math.PI/2:0;
    const bend=crouch*1.07;
    body.position.set(down?-.79:0,down?.26:sit?-.34:-.763*(1-Math.cos(bend))-.05*Math.abs(step),0);
    upper.rotation.x=crouch*.95+.055*Math.abs(step);
    shadow.visible=!down&&!crouch;
    for(let i=0;i<2;i++){
      const side=i?1:-1,swing=step*side;
      legs[i].rotation.x=sit?-1.51:swing-bend;
      shins[i].rotation.x=sit?1.5:2*bend+.51*Math.max(0,swing);
      arms[i].rotation.z=.096*side;
      arms[i].rotation.x=-swing*.72-(i===0?reach*1.32:0)-crouch*1.78;
      elbows[i].rotation.x=-.19-(i===0?reach*.26:0)-Math.max(0,swing)*.42;
    }
  }};
}

function fixtures(scene:T.Scene){
  const box=(group:T.Object3D,color:string,position:Point,size:Point)=>{
    const mesh=new T.Mesh(new RoundedBoxGeometry(...size,2,.014),new T.MeshStandardMaterial({color}));
    mesh.position.set(...position);group.add(mesh);return mesh;
  };
  const door=new T.Group();
  door.position.set(0,0,4.47);scene.add(door);
  box(door,'#69422f',[0,.54,-.48],[.071,1.08,.96]);
  box(door,'#e3c387',[.052,.62,-.805],[.084,.063,.15]);
  box(scene,'#71422e',[1.32,.69,3.595],[.83,.085,.322]);
  const parcel=new T.Group();scene.add(parcel);
  box(parcel,'#e58831',[1.32,.888,3.6],[.449,.31,.312]);
  box(parcel,'#ffda97',[1.32,.889,3.6],[.111,.32,.32]);
  box(scene,'#384549',[.069,.91,4.785],[.235,.556,.443]);
  const indicator=box(scene,'#22f8c0',[.195,1.031,4.785],[.03,.085,.284]);
  // Exterior side of the living room. The existing cutaway wall is the window sill.
  const outside=new T.Group(),sash=new T.Group(),movingPane=new T.Group(),doorTrim=new T.Group();
  scene.add(outside);outside.add(sash);sash.add(movingPane);door.add(doorTrim);
  for(let i=0;i<7;i++)for(let j=0;j<3;j++)
    box(outside,(i+j)%3?'#a6a398':'#b5b2a7',[-.51-j*.74,-.062,2.97+i*.68],[.73,.10,.664]);
  box(outside,'#424c46',[-.56,.015,4.01],[.70,.035,1.01]);
  for(let i=0;i<12;i++)box(outside,'#887255',[-.55,.035,3.58+i*.078],[.64,.009,.031]);
  for(const z of [3.47,4.505]){
    box(outside,'#54382b',[-.014,1.03,z],[.18,2.06,.088]);
    box(outside,'#c19464',[-.112,1.03,z],[.022,2.06,.042]);
  }
  box(outside,'#61412d',[0,2.04,3.99],[.20,.11,1.13]);
  box(doorTrim,'#714931',[0,1.52,-.48],[.071,.93,.96]);
  for(let i=0;i<6;i++)box(doorTrim,i%2?'#946143':'#885538',[-.045,1,-.08-i*.16],[.027,1.93,.153]);
  box(doorTrim,'#292c32',[-.080,1.03,-.79],[.06,.35,.11]);
  box(doorTrim,'#e4c78a',[-.144,.996,-.723],[.067,.048,.205]);
  const latch=box(doorTrim,'#54d6a6',[-.115,1.133,-.79],[.02,.044,.049]);
  const splinters=new T.Group();doorTrim.add(splinters);
  for(let i=0;i<7;i++){
    const shard=box(splinters,i%2?'#3f241a':'#ffd199',[-.093, .77+i*.076,-.902+Math.sin(i)*.03],[.082,.155,.028]);
    shard.rotation.x=Math.sin(i*2)*.68;
  }
  const trim='#354a49';
  for(const z of [5.05,6.77])box(sash,trim,[-.06,1.52,z],[.138,1.29,.06]);
  for(const y of [.926,2.15])box(sash,trim,[-.06,y,5.91],[.15,.077,1.83]);
  const glass=box(movingPane,'#8dcacc',[-.102,1.534,5.488],[.026,1.156,.795]);
  const fixed=box(sash,'#8dcacc',[-.03,1.534,6.33],[.026,1.156,.795]);
  for(const pane of [glass,fixed]){
    pane.material.transparent=true;pane.material.opacity=.44;pane.material.depthWrite=false;pane.material.roughness=.12;
  }
  for(const z of [5.094,5.882])box(movingPane,trim,[-.106,1.537,z],[.066,1.174,.045]);
  box(sash,trim,[-.017,1.537,5.93],[.061,1.174,.045]);
  box(movingPane,'#c0bda7',[-.153,1.43,5.14],[.045,.18,.039]);
  const sensor=box(sash,'#39c595',[-.147,1.949,5.043],[.049,.130,.064]);
  const cracks=new T.Group();movingPane.add(cracks);
  for(let i=0;i<13;i++){
    const a=2*Math.PI*i/13,len=.27+.11*Math.sin(i*7);
    const pts=[new T.Vector3(-.126,1.48,5.48),new T.Vector3(-.126,1.48+.128*Math.sin(a+.14),5.48+.10*Math.cos(a)),
      new T.Vector3(-.128,1.48+len*Math.sin(a)*1.36,5.48+len*Math.cos(a))];
    cracks.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:'#ffffff'})));
  }
  const porchLight=new T.PointLight(0xffc782,1.6,3);porchLight.position.set(-.42,1.62,4.71);outside.add(porchLight);
  box(outside,'#343d40',[-.13,1.33,4.724],[.13,.47,.16]);
  box(outside,'#ffe5a4',[-.208,1.33,4.724],[.056,.315,.12]).material.emissive.set('#ffba65');
  for(const z of [3.02,7.02]){
    box(outside,'#806a59',[-1.38,.235,z],[.69,.47,.61]);
    for(let k=0;k<13;k++){
      const leaf=new T.Mesh(new T.SphereGeometry(1,10,8),new T.MeshStandardMaterial({color:k%2?'#40795b':'#709755'}));
      leaf.position.set(-1.38+.2*Math.cos(k*2),.68+.16*Math.sin(k*1.7),z+.19*Math.sin(k*2));
      leaf.scale.set(.143,.32,.125);leaf.rotation.z=Math.cos(k)*.72;outside.add(leaf);
    }
  }
  const residents=[actor('#008978','#b16d4e'),actor('#355797','#d59566'),actor('#a3622f','#935f46')];
  residents.forEach(r=>scene.add(r.root));
  const hob=box(scene,'#e0521e',[6.9,.907,6.76],[.84,.025,.48]);
  hob.material.transparent=true;hob.material.opacity=0;
  const beacon=new T.PointLight(0xff732b,0,2.65);
  scene.add(beacon);beacon.position.set(6.9,1.34,6.76);
  return {door,parcel,indicator,residents,hob,beacon,doorTrim,outside,sash,movingPane,glass,latch,cracks,sensor,splinters};
}

export type ObjectId='window'|'door'|'parcel'|'hob'|'breaker';
export function apartmentView(el:HTMLElement,dark:boolean,photo:boolean,select:(id:Room|ObjectId)=>void,failed:()=>void){
  const camera=new T.OrthographicCamera(-6,6,5,-5,.1,80);
  camera.position.copy(center).add(offset);camera.lookAt(center);
  const surface=el.querySelector('canvas')!;
  const scene=new T.Scene();
  let renderer:T.WebGLRenderer|undefined,controls:OrbitControls|undefined;
  let key:T.DirectionalLight|undefined,props:ReturnType<typeof fixtures>|undefined;
  let picture:HTMLImageElement|undefined;
  const bulbs:T.PointLight[]=[];
  if(!photo){
    try{renderer=new T.WebGLRenderer({canvas:surface,antialias:true,alpha:true,preserveDrawingBuffer:true});}
    catch{failed();}
    if(renderer){
      renderer.setPixelRatio(Math.min(devicePixelRatio,1.55));
      renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
      renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
      build(scene);
      props=fixtures(scene);
      controls=new OrbitControls(camera,surface);
      controls.target.copy(center);controls.enablePan=false;
      controls.maxPolarAngle=1.23;controls.minPolarAngle=.05;
      controls.minZoom=.75;controls.maxZoom=3.6;controls.update();
      key=new T.DirectionalLight(dark?0xe6edff:0xfff1e1,dark?.94:2.06);
      key.position.set(-3,10,5);key.target.position.copy(center);
      key.castShadow=true;key.shadow.mapSize.set(1536,1536);
      Object.assign(key.shadow.camera,{left:-7,right:7,top:7,bottom:-7});
      key.shadow.normalBias=.015;
      scene.add(key,key.target,new T.HemisphereLight(dark?0xbfd5ff:0xfffbf1,0xf2c9a8,dark?1.13:1.88));
      for(const [x,z] of [[1.5,1],[7.5,1],[2,5],[7.1,5.7]]){
        const bulb=new T.PointLight(0xffc486,dark?4.7:.52,3);
        bulb.position.set(x,1.8,z);scene.add(bulb);bulbs.push(bulb);
      }
    }else{
      picture=new Image();picture.onload=()=>resize();picture.src=dark?night:day;
    }
  }
  let width=0,height=0,frame=0,motion=0;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const vector=new T.Vector3();
  function project(pt:Point){
    vector.set(...pt).project(camera);
    return [(vector.x+1)*width/2,(1-vector.y)*height/2];
  }
  function layout(){
    camera.updateMatrixWorld();
    for(const node of Array.from(el.querySelectorAll<HTMLElement>('[data-anchor]'))){
      const [x,y]=project(anchors[node.dataset.anchor as DemoSensor]);
      node.style.left=x+'px';node.style.top=y+'px';
      const tag=node.classList.contains('probe');
      const below=node.dataset.anchor==='panel';
      const gap=width<480?40:84;
      const short=tag&&(x<gap||x>width-gap);
      node.classList.toggle('compact',short);
      node.style.visibility=(x<4||x>width-4||y<4||y>height-4||
        tag&&(below?y>height-32:y<32))?'hidden':'visible';
    }
    for(const line of Array.from(el.querySelectorAll<SVGPolylineElement>('[data-branch]'))){
      const {x,z}=endpoints[line.dataset.branch as keyof typeof endpoints];
      const path:Point[]=[anchors.panel,[.42,.92,4.04],[x,.92,4.04],[x,.92,z]];
      line.setAttribute('points',path.map(p=>project(p).join(',')).join(' '));
    }
    for(const node of Array.from(el.querySelectorAll<HTMLElement>('[data-position]'))){
      const [x,z]=node.dataset.position!.split(',').map(Number);
      const [left,top]=project([x,.25,z]);node.style.left=left+'px';node.style.top=top+'px';
    }
    for(const path of Array.from(el.querySelectorAll<SVGPolylineElement>('[data-route]'))){
      path.setAttribute('points',path.dataset.route!.split(' ').map(pair=>{
        const [x,z]=pair.split(',').map(Number);return project([x,.18,z]).join(',');
      }).join(' '));
    }
  }
  function draw(){
    layout();
    renderer?.render(scene,camera);
  }
  function resize(){
    width=el.clientWidth;height=el.clientHeight;
    if(!width||!height)return;
    const ratio=width/height;
    const half=renderer?Math.max(4.82,6.14/ratio):Math.max(4.3925,6.275/ratio);
    Object.assign(camera,{left:-half*ratio,right:half*ratio,top:half,bottom:-half});
    camera.updateProjectionMatrix();
    renderer?.setSize(width,height,false);
    if(picture?.naturalWidth){
      surface.width=width;surface.height=height;
      const w=6.275*height/half;
      surface.getContext('2d')?.drawImage(picture,(width-w)/2,(height-w*.7)/2,w,w*.7);
    }
    draw();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(el);resize();
  const cancel=()=>cancelAnimationFrame(frame);
  controls?.addEventListener('change',draw);
  controls?.addEventListener('start',cancel);
  function move(target:T.Vector3,delta:T.Vector3,zoom:number){
    if(!controls)return;
    cancel();
    const start=performance.now(),from=controls.target.clone(),initial=camera.position.clone().sub(from),level=camera.zoom;
    const tick=(now:number)=>{
      const t=reduce.matches?1:Math.min(1,Math.max(0,(now-start)/490));
      const s=t*t*(3-2*t);
      controls!.target.lerpVectors(from,target,s);
      camera.position.lerpVectors(initial,delta,s).add(controls!.target);
      camera.zoom=level+(zoom-level)*s;camera.updateProjectionMatrix();
      controls!.update();
      if(t<1)frame=requestAnimationFrame(tick);
      else draw();
    };
    frame=requestAnimationFrame(tick);
  }
  function focus(id:Target){
    const room=rooms.find(r=>r.id===id);
    if(id==='home')move(center,offset,1);
    else if(id==='panel')move(center,new T.Vector3(1,19,8),1.05);
    else if(id==='smoke')move(new T.Vector3(7.15,.68,5.68),new T.Vector3(-6,14,12),2.03);
    else if(id==='doorway'||id==='window')move(new T.Vector3(-.04,.94,id==='doorway'?4.29:5.61),new T.Vector3(-11,8,8),2.73);
    else if(id==='shelf')move(new T.Vector3(1.08,.64,4.16),new T.Vector3(5,13,15),2.21);
    else if(room)move(new T.Vector3(room.x+room.w/2,.51,room.z+room.d/2),offset,room.w>4?1.54:1.98);
  }
  let down:T.Vector2|undefined;
  const ray=new T.Raycaster();
  function hit(e:PointerEvent){
    const rect=el.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((e.clientX-rect.left)*2/width-1,1-(e.clientY-rect.top)*2/height),camera);
    if(!props)return;
    const {door,parcel,hob,indicator,sash,outside}=props;
    const targets:[ObjectId,T.Object3D][]=[['door',door],['parcel',parcel],['hob',hob],['breaker',indicator]];
    if(outside.visible)targets.push(['window',sash]);
    const first=ray.intersectObjects(targets.filter(([,o])=>o.visible).map(([,o])=>o),true)[0]?.object;
    return targets.find(([,o])=>first===o||first?.parent===o||first?.parent?.parent===o)?.[0];
  }
  const hover=(e:PointerEvent)=>{
    if(e.buttons||e.target!==surface)return;
    const target=hit(e);
    surface.style.cursor=target?'pointer':'grab';
    surface.title=target?{window:'Living room window',door:'Front door',parcel:'Shelf parcel',hob:'Kitchen hotplate',breaker:'Electrical panel'}[target]:'';
  };
  const onStart=(e:PointerEvent)=>{down=e.isPrimary&&!(e.target as Element).closest("button")?new T.Vector2(e.clientX,e.clientY):undefined;};
  const onEnd=(e:PointerEvent)=>{
    if(!down||down.distanceTo(new T.Vector2(e.clientX,e.clientY))>5)return;
    down=undefined;
    const picked=hit(e);
    if(picked){select(picked);return;}
    const point=ray.ray.intersectPlane(new T.Plane(up,-.36),new T.Vector3());
    const room=point&&rooms.find(r=>point.x>=r.x&&point.x<=r.x+r.w&&point.z>=r.z&&point.z<=r.z+r.d);
    if(room)select(room.id);
  };
  el.addEventListener('pointerdown',onStart);
  el.addEventListener('pointermove',hover);
  el.addEventListener('pointerup',onEnd);
  let prev:Sample|undefined;
  return {focus,layout,
    rotate(angle:number){
      if(!controls)return;
      cancel();camera.position.sub(controls.target).applyAxisAngle(up,angle).add(controls.target);controls.update();
    },
    update(sample:Sample|undefined,animate:boolean){
      if(!props){layout();return;}
      cancelAnimationFrame(motion);
      const {door,parcel,residents,indicator,beacon,hob}=props;
      const people=sample?.household?.residents;
      const start=performance.now(),origin=door.rotation.y;
      const p=sample?.perimeter,prior=prev?.perimeter;
      const {outside,doorTrim,movingPane,glass,latch,cracks,sensor,splinters}=props;
      outside.visible=doorTrim.visible=!!p;
      const damaged=p?.lock==='damaged';
      splinters.visible=damaged;
      latch.material.color.set(damaged?'#ff481c':p?.lock==='released'?'#ffca62':'#54d6a6');
      cracks.visible=p?.window==='broken'&&p.entry!=='window';
      glass.visible=p?.window!=='broken'||p.entry!=='window';
      sensor.material.color.set(!p?.contact?'#767879':p.window==='closed'?'#39cd91':'#ff6125');
      const fromPane=movingPane.position.z,toPane=p?.window==='open'?.808:0;
      const open=sample?.household?.doorOpen?p?-1.47:1.5:0;
      const impact=!!p?.impact;
      const windowCross=p?.entry==='window'&&prior?.entry!=='window';
      parcel.visible=sample?.itemPresent===true;
      const hot=(sample?.smokeIndex??0)>=45||(sample?.temperatureC??0)>=48;
      hob.material.opacity=hot?.48:0;
      beacon.intensity=hot?4.5:0;
      const supply=sample?.circuit?.voltageV;
      const outage=supply===0;
      indicator.material.color.set(outage?'#fc4a22':supply==null?'#929ba0':'#39ffb5');
      indicator.material.emissive.copy(indicator.material.color).multiplyScalar(.67);
      bulbs.forEach(b=>b.intensity=outage?0:dark?4.7:.52);
      scene.traverse(o=>{if(o instanceof T.InstancedMesh&&o.material.emissive?.getHex())o.material.emissiveIntensity=outage?0:.8;});
      const initial=residents.map(r=>r.root.position.clone());
      if(p&&prior&&people){
        if(people[1]&&!prev?.household?.residents[1])initial[1].set(-1.96,0,people[1].z);
        if(people[2]&&!prev?.household?.residents[2])initial[2].set(-.95,0,4.02);
      }
      const ease=animate&&!reduce.matches&&sample&&prev&&sample.seq===prev.seq+1&&
        (impact||p?.doorbell||fromPane!==toPane||p?.visitor!==prior?.visitor||origin!==open||people?.some((p,i)=>p.x!==initial[i]?.x||p.z!==initial[i]?.z));
      const prevPeople=prev?.household?.residents;
      prev=sample;
      function step(now:number){
        const t=ease?Math.min(1,(now-start)/(windowCross?1380:p?960:420)):1;
        const smooth=t*t*(3-2*t);
        door.rotation.y=origin+(open-origin)*smooth+(impact?Math.sin(29*t)*(1-t)*.073:0);
        movingPane.position.z=fromPane+(toPane-fromPane)*smooth;
        residents.forEach(({root,pose},i)=>{
          const leaving=!!p&&!!prior&&!!prevPeople?.[i]&&!people?.[i]&&t<1;
          const point=leaving?{x:-1.99,z:initial[i].z}:people?.[i];
          root.visible=!!point;
          if(!point)return;
          const dx=point.x-initial[i].x,dz=point.z-initial[i].z;
          // Clear the sill, step down onto the cushion, then land in the aisle.
          const crossing=i===1&&windowCross;
          const climb=crossing?Math.min(1,t/.26,Math.max(0,(.78-t)/.31)):0;
          const rise=crossing?Math.min(1.01,t*3.9,Math.max(.54,1.01-Math.max(0,t-.53)*2.82),Math.max(0,(1-t)*3.45)):0;
          root.position.set(initial[i].x+dx*smooth,rise,initial[i].z+dz*smooth);
          if(dx||dz)root.rotation.y=ease?Math.atan2(dx,dz):i?-.4:.5;
          if(p&&i===1&&p.visitor!=='inside'&&!leaving)root.rotation.y=Math.PI/2;
          const reach=i===1&&(impact||p?.doorbell||fromPane!==toPane)&&t<1?Math.sin(Math.PI*t):0;
          pose(i?undefined:sample?.activity?.posture,t<1&&(dx||dz)?Math.sin(t*2*Math.PI)*.42:0,climb,reach);
        });
        draw();
        if(t<1)motion=requestAnimationFrame(step);
      }
      step(start);
    },
    dispose(){
      cancel();cancelAnimationFrame(motion);observer.disconnect();
      el.removeEventListener('pointerdown',onStart);el.removeEventListener('pointerup',onEnd);el.removeEventListener('pointermove',hover);
      if(picture)picture.onload=null;
      controls?.dispose();key?.shadow.dispose();
      scene.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.Line){
        o.geometry.dispose();o.material.dispose();if(o instanceof T.InstancedMesh)o.dispose();
      }});
      renderer?.dispose();renderer?.forceContextLoss();
    }
  };
}

