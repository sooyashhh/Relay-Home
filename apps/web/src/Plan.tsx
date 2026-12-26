import React, { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ResidentFigure } from './ResidentFigure';
const dayUrl=new URL('./home/day.png',import.meta.url).href;
const nightUrl=new URL('./home/night.png',import.meta.url).href;
import {
  apartment,
  endpoints,
  panel,
  flowRate,
  type Circuit,
  planDepth,
  planWidth,
  rooms,
  type Household,
  type ActivityReading,
} from '@relay/core';

const { width, depth } = apartment;
function oakTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f6eddd';
  ctx.fillRect(0, 0, 1024, 512);
  for (let row = 0; row < 16; row++) {
    const y = row * 32;
    ctx.fillStyle = 'rgba(98,58,32,' + (0.06 + 0.04 * Math.sin(row * 4)) + ')';
    ctx.fillRect(0, y, 1024, 31);
    for (let j = 0; j < 26; j++) {
      ctx.beginPath();
      for (let x = 0; x <= 1024; x += 8) {
        const wave =
          Math.sin(x * 0.019 + row * 2 + j * 0.08) +
          Math.sin(x * 0.061 + j * 0.2) * 0.36;
        ctx.lineTo(x, y + 3 + j + wave);
      }
      ctx.strokeStyle = j % 5 === 0 ? '#80592f24' : '#fff9ee55';
      ctx.stroke();
    }
    ctx.fillStyle = '#73583f66';
    ctx.fillRect(0, y, 1024, 1.3);
    for (let x = (row * 137) % 320; x < 1024; x += 320)
      ctx.fillRect(x, y, 1.4, 32);
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}
const colors = [0xc89f75, 0xa8b8b4, 0xc4a080, 0xd2b491, 0xb7c0b4];
function furnish(scene: T.Scene) {
  const materials = new Map<number, T.MeshStandardMaterial>();
  function box(
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    color: number,
    y = 0,
    radius = 0,
  ) {
    if (!materials.has(color))
      materials.set(
        color,
        new T.MeshStandardMaterial({ color, roughness: 0.86 }),
      );
    const geometry = radius
      ? new RoundedBoxGeometry(w, h, d, 3, radius)
      : new T.BoxGeometry(w, h, d);
    const mesh = new T.Mesh(geometry, materials.get(color));
    mesh.position.set(x + w / 2, y + h / 2, z + d / 2);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    scene.add(mesh);
    return mesh;
  }
  function disc(
    x: number,
    z: number,
    y: number,
    radius: number,
    color: number,
    h = 0.035,
  ) {
    const mesh = new T.Mesh(
      new T.CylinderGeometry(radius, radius, h, 32),
      new T.MeshStandardMaterial({ color, roughness: 0.63 }),
    );
    mesh.position.set(x, y + h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  }
  function plant(x: number, z: number, y: number, size: number) {
    disc(x, z, y, size * 0.58, 0x9b6448, 0.16);
    for (let n = 0; n < 9; n++) {
      const angle = n * 2.4;
      const leaf = disc(
        x + Math.cos(angle) * size * 0.49,
        z + Math.sin(angle) * size * 0.49,
        y + 0.17 + n * 0.012,
        size * 0.59,
        n % 2 ? 0x4b7050 : 0x68815b,
      );
      leaf.scale.z = 0.45;
      leaf.rotation.y = -angle;
      leaf.rotation.z = 0.25;
    }
  }
  const wood = oakTexture();
  rooms.forEach((r, i) => {
    const floor = box(r.x, r.z, r.w, r.d, 0.1, colors[i]);
    if (i === 0 || i === 2 || i === 3) {
      floor.material.map = wood;
    } else {
      for (let x = 0.44; x < r.w; x += 0.44)
        box(r.x + x, r.z, 0.012, r.d, 0.01, 0xe0dfcf, 0.102);
      for (let z = 0.44; z < r.d; z += 0.44)
        box(r.x, r.z + z, r.w, 0.012, 0.01, 0xe0dfcf, 0.102);
    }
  });
  const wall = (x: number, z: number, w: number, d: number) =>
    box(x, z, w, d, 0.54, 0xede7d9, 0.1);
  wall(-0.12, -0.12, width + 0.24, 0.14);
  wall(-0.12, depth, width + 0.24, 0.14);
  wall(-0.12, 0, 0.14, 3.53);
  wall(-0.12, 4.48, 0.14, depth - 4.48);
  box(-0.07, 3.52, 0.9, 0.045, 0.43, 0x8a5f44, 0.12);
  box(0.15, 3.7, 0.58, 0.65, 0.012, 0x775f49, 0.12);
  wall(width, 0, 0.14, depth);
  wall(3.55, 0, 0.12, 3.45);
  wall(5.45, 0, 0.12, 3.45);
  wall(0, 3.35, 2.6, 0.13);
  wall(3.55, 3.35, 1.07, 0.13);
  wall(5.45, 3.35, 0.4, 0.13);
  wall(6.78, 3.35, 2.55, 0.13);
  wall(5.74, 4.46, 0.13, 2.76);
  for (const x of [0.45, 6.5]) {
    box(x, 0.23, 1.93, 2.4, 0.32, 0x805d43, 0.12);
    box(x + 0.05, 0.29, 1.83, 2.27, 0.19, 0xece4d2, 0.44, 0.08);
    box(
      x + 0.05,
      1.17,
      1.83,
      1.35,
      0.085,
      x > 1 ? 0x84999e : 0x799070,
      0.63,
      0.04,
    );
    box(
      x + 0.06,
      1.11,
      1.81,
      0.245,
      0.08,
      x > 1 ? 0xa1b3b4 : 0x9dac8c,
      0.68,
      0.039,
    );
    box(x + 0.06, 2.16, 1.81, 0.2, 0.04, 0xd8c4a6, 0.72, 0.018);
    for (const dx of [0.13, 1.03])
      box(x + dx, 0.42, 0.72, 0.41, 0.16, 0xfff6df, 0.63, 0.079);
    box(x + 2.0, 0.28, 0.5, 0.58, 0.43, 0xb69067, 0.12);
    disc(x + 2.25, 0.55, 0.57, 0.16, 0xffda92, 0.16);
    const lamp = new T.PointLight(0xffc38a, 1.6, 1.45);
    lamp.position.set(x + 2.25, 1, 0.55);
    scene.add(lamp);
  }
  box(3.77, 0.22, 1.5, 0.85, 0.34, 0xf2ede0, 0.12);
  box(3.89, 0.32, 1.26, 0.64, 0.06, 0xa6bfba, 0.46, 0.03);
  disc(4.04, 0.65, 0.52, 0.055, 0x697776);
  box(4.09, 2.14, 0.54, 0.78, 0.38, 0xf6f4ed, 0.12);
  disc(4.36, 2.62, 0.5, 0.235, 0xe7e5d9);
  disc(4.36, 2.62, 0.535, 0.152, 0x9eafad);
  box(0.39, 4.55, 3.65, 2.14, 0.024, 0xb09879, 0.12);
  box(0.5, 4.65, 1.1, 1.94, 0.38, 0x778c7b, 0.16);
  box(0.48, 4.61, 0.28, 2, 0.53, 0x687d69, 0.16);
  for (const z of [4.74, 5.35, 5.96])
    box(0.78, z, 0.79, 0.58, 0.19, 0x8ba38e, 0.54, 0.08);
  for (const z of [4.6, 6.52])
    box(0.48, z, 1.14, 0.14, 0.55, 0x687d69, 0.16, 0.065);
  box(0.79, 4.84, 0.39, 0.39, 0.18, 0xc49c74, 0.72, 0.085).rotation.y = 0.34;
  box(0.79, 6.04, 0.42, 0.42, 0.18, 0xe1d7c1, 0.72, 0.085).rotation.y = -0.23;
  box(2.08, 5.06, 1.22, 0.8, 0.37, 0x936443, 0.16);
  box(2.21, 5.29, 0.39, 0.29, 0.05, 0x446961, 0.53).rotation.y = 0.21;
  plant(3.05, 5.32, 0.53, 0.18);
  plant(3.29, 0.38, 0.12, 0.24);
  plant(0.32, 6.87, 0.12, 0.27);
  plant(8.89, 3.04, 0.12, 0.26);
  box(4.25, 4.45, 0.97, 1.6, 0.56, 0xb08356, 0.12);
  for (const x of [3.82, 5.23])
    for (const z of [4.48, 5.4]) box(x, z, 0.39, 0.49, 0.32, 0x778278, 0.12);
  for (const x of [4.46, 5.0])
    for (const z of [4.78, 5.69]) {
      disc(x, z, 0.68, 0.164, 0xece3d2);
      disc(x, z, 0.715, 0.119, 0xcfc8b6, 0.01);
    }
  disc(4.74, 5.22, 0.68, 0.17, 0x6c7f7a);
  for (const x of [4.66, 4.8]) disc(x, 5.2, 0.723, 0.075, 0xc8843c, 0.08);
  box(6.15, 6.48, 2.96, 0.57, 0.7, 0xcdbba2, 0.12);
  box(8.52, 3.69, 0.59, 2.85, 0.7, 0xcdbba2, 0.12);
  box(6.46, 6.52, 0.82, 0.48, 0.03, 0x404746, 0.83);
  box(8.56, 4.11, 0.49, 0.82, 0.03, 0x859997, 0.83);
  box(7.42, 3.55, 0.83, 0.76, 1.18, 0xc7d2ce, 0.12, 0.04);
  box(7.49, 4.27, 0.56, 0.045, 0.045, 0x646e6b, 1.28);
  for (const x of [6.68, 7.06]) {
    disc(x, 6.76, 0.86, 0.146, 0x838785);
    disc(x, 6.76, 0.895, 0.11, 0x333b3a);
  }
  box(8.63, 4.18, 0.35, 0.68, 0.06, 0x617c80, 0.86, 0.025);
  disc(8.8, 4.51, 0.92, 0.045, 0xd6d7d0);
  for (const z of [5.13, 5.73, 6.33])
    box(8.53, z, 0.56, 0.014, 0.012, 0x817b6e, 0.82);
  plant(8.82, 6.75, 0.82, 0.19);
}
export function Plan({
  dark,
  effect,
  selected,
  onSelect,
  alarm,
  residents,
  previous,
  seq,
  posture,
  circuit,
  moving,
}: {
  dark: boolean;
  effect?: 'smoke' | 'fire';
  selected: string;
  onSelect: (id: string) => void;
  alarm?: 'kitchen' | 'living';
  residents?: Household['residents'];
  previous?: Household['residents'];
  seq: number;
  posture?: ActivityReading['posture'];
  circuit?: Circuit;
  moving: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const pickRoom = useRef(onSelect);
  pickRoom.current = onSelect;
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [zoom, setZoom] = useState(false);
  useEffect(() => {
    if (!zoom) return;
    function exitZoom(event: KeyboardEvent) {
      if (event.key === 'Escape') setZoom(false);
    }
    window.addEventListener('keydown', exitZoom);
    return () => window.removeEventListener('keydown', exitZoom);
  }, [zoom]);
  const cameraState = useRef({ selected, zoom, alarm, dark });
  const refresh = useRef<(() => void) | null>(null);
  useEffect(() => {
    const prev = cameraState.current;
    cameraState.current = { selected, zoom, alarm, dark };
    if (
      prev.zoom !== zoom ||
      prev.dark !== dark ||
      prev.alarm !== alarm ||
      (zoom && prev.selected !== selected)
    )
      refresh.current?.();
  }, [selected, zoom, alarm, dark]);
  useEffect(() => {
    const el = host.current!;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
      });
    } catch {
      // The paired launcher also needs a working plan on laptops without WebGL.
      // Use the exact baked orthographic frame and the same metre-based overlays.
      const canvas=document.createElement('canvas');
      const ctx=canvas.getContext('2d');
      if(!ctx){setFailed(true);return;}
      el.appendChild(canvas);
      const photo=new Image();
      let source='',unit=1,left=0,top=0;
      function redraw(){
        const w=el.clientWidth,h=el.clientHeight;
        const {dark,zoom,selected,alarm}=cameraState.current;
        const url=dark?nightUrl:dayUrl;
        if(url!==source){source=url;photo.src=url;return;}
        if(!w||!h||!photo.naturalWidth)return;
        const focus=rooms.find(r=>r.id===selected)!;
        unit=zoom?Math.min(w/(focus.w+1),h/(focus.d+1)):Math.min(w/planWidth,h/planDepth);
        left=w/2-(zoom?focus.x+focus.w/2:width/2)*unit;
        top=h/2-(zoom?focus.z+focus.d/2:depth/2)*unit;
        el.style.setProperty('--metre',unit+'px');
        el.style.setProperty('--origin-x',left+'px');
        el.style.setProperty('--origin-z',top+'px');
        const ratio=Math.min(devicePixelRatio,2);
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
        canvas.style.width=w+'px';canvas.style.height=h+'px';
        ctx!.setTransform(ratio,0,0,ratio,0,0);
        ctx!.drawImage(photo,left-apartment.marginX*unit,top-apartment.marginZ*unit,planWidth*unit,planDepth*unit);
        const area=rooms.find(r=>r.id===alarm);
        if(area){
          ctx!.fillStyle='rgba(215,145,56,.28)';
          ctx!.fillRect(left+area.x*unit,top+area.z*unit,area.w*unit,area.d*unit);
        }
        setReady(true);
      }
      const choose=(e:MouseEvent)=>{
        const rect=el.getBoundingClientRect();
        const x=(e.clientX-rect.left-left)/unit,z=(e.clientY-rect.top-top)/unit;
        const area=rooms.find(r=>x>=r.x&&x<r.x+r.w&&z>=r.z&&z<r.z+r.d);
        if(area)pickRoom.current(area.id);
      };
      const resize=new ResizeObserver(redraw);
      refresh.current=redraw;resize.observe(el);
      el.addEventListener('click',choose);
      photo.onload=redraw;photo.onerror=()=>setFailed(true);
      redraw();
      return ()=>{
        photo.onload=null;photo.onerror=null;resize.disconnect();refresh.current=null;
        el.removeEventListener('click',choose);canvas.remove();
      };
    }
    el.appendChild(renderer.domElement);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene();
    // Orthographic light passes use the exact same metres as room selection,
    // person tracks, power and emergency overlays. Retain geometry as a fallback.
    const fallback = new T.Scene();
    const base = new T.Mesh(new T.PlaneGeometry(planWidth,planDepth),
      new T.MeshBasicMaterial({transparent:true,depthWrite:false}));
    base.position.set(width/2,.1,depth/2);
    base.rotation.x=-Math.PI/2;
    base.visible=false;
    scene.add(base,fallback);
    let disposed=false,requested='';
    const loaded=new Map<string,T.Texture>();
    function loadPass(url:string){
      if(loaded.has(url)){
        base.material.map=loaded.get(url)!;
        base.material.needsUpdate=true;
        base.visible=true;
        fallback.visible=false;
      }else if(requested!==url){
        requested=url;
        new T.TextureLoader().load(url, texture=>{
          if(disposed){texture.dispose();return;}
          texture.colorSpace=T.SRGBColorSpace;
          loaded.set(url,texture);
          draw();setReady(true);
        },undefined,()=>{
          if(disposed)return;
          if(!fallback.children.length)furnish(fallback);
          fallback.visible=true;
          base.visible=false;
          draw();setReady(true);
        });
      }
    }
    const sky = new T.HemisphereLight(0xfff8ed, 0xa4aba5, 1.85);
    const dining = new T.PointLight(0xffcc93, 0, 3.4);
    dining.position.set(4.75, 1.85, 5.2);
    const counter = new T.PointLight(0xffd4a0, 0, 2.8);
    counter.position.set(8, 1.75, 5.95);
    scene.add(sky, dining, counter);
    const sun = new T.DirectionalLight(0xfff0dd, 2.1);
    sun.position.set(-3, 12, 1);
    sun.target.position.set(4.5, 0, 3.6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {
      left: -8,
      right: 8,
      top: 8,
      bottom: -8,
    });
    sun.shadow.normalBias = 0.015;
    scene.add(sun, sun.target);
    const cam = new T.OrthographicCamera(-6, 6, 5, -5, 0.1, 60);
    cam.up.set(0, 0, -1);
    function draw() {
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h) return;
      const { selected, zoom, alarm, dark } = cameraState.current;
      loadPass(dark?nightUrl:dayUrl);
      sky.intensity = dark ? 0.83 : 1.85;
      sky.color.setHex(dark ? 0xc5e2ff : 0xfff8ed);
      sun.intensity = dark ? 0.64 : 2.1;
      sun.color.setHex(dark ? 0x9abeee : 0xfff0dd);
      dining.intensity = dark ? 2.7 : 0;
      counter.intensity = dark ? 1.8 : 0;
      const area = rooms.find((r) => r.id === alarm);
      tile.visible = !!area;
      if (area) {
        tile.scale.set(area.w - 0.12, area.d - 0.15, 1);
        tile.position.set(area.x + area.w / 2, 1.4, area.z + area.d / 2);
      }
      const r = rooms.find((r) => r.id === selected)!;
      const a = w / h,
        span = zoom
          ? Math.max(r.d + 1, (r.w + 1) / a)
          : Math.max(planDepth, planWidth / a);
      cam.left = (-span * a) / 2;
      cam.right = (span * a) / 2;
      cam.top = span / 2;
      cam.bottom = -span / 2;
      const x = zoom ? r.x + r.w / 2 : width / 2,
        z = zoom ? r.z + r.d / 2 : depth / 2;
      // Overlay the same recorded positions without rebuilding WebGL at each tick.
      el.style.setProperty('--metre', h / span + 'px');
      el.style.setProperty('--origin-x', w / 2 - (x * h) / span + 'px');
      el.style.setProperty('--origin-z', h / 2 - (z * h) / span + 'px');
      cam.position.set(x, 15, z);
      cam.lookAt(x, 0, z);
      cam.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(scene, cam);
    }
    function pick(e: MouseEvent) {
      const rect = el.getBoundingClientRect();
      const ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          1 - ((e.clientY - rect.top) / rect.height) * 2,
        ),
        cam,
      );
      const at = new T.Vector3();
      ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -0.1), at);
      const r = rooms.find(
        (v) =>
          at.x >= v.x && at.x < v.x + v.w && at.z >= v.z && at.z < v.z + v.d,
      );
      if (r) pickRoom.current(r.id);
    }
    const tile = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({
        color: 0xd79138,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      }),
    );
    tile.rotation.x = -Math.PI / 2;
    scene.add(tile);
    refresh.current = draw;
    el.addEventListener('click', pick);
    const observer = new ResizeObserver(draw);
    observer.observe(el);
    draw();
    return () => {
      disposed=true;
      loaded.forEach(t=>t.dispose());
      observer.disconnect();
      refresh.current = null;
      el.removeEventListener('click', pick);
      const materialSet = new Set<T.Material>();
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          for (const m of [o.material].flat()) materialSet.add(m);
        }
      });
      const maps = new Set<T.Texture>();
      materialSet.forEach((m) => {
        if (m instanceof T.MeshStandardMaterial && m.map) maps.add(m.map);
        m.dispose();
      });
      maps.forEach((map) => map.dispose());
      sun.shadow.map?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, []);
  return (
    <>
      <div
        className="plan"
        ref={host}
        role="img"
        onDoubleClick={() => setZoom(false)}
        aria-busy={!failed && !ready}
        aria-label={[
          'Furnished two-bedroom flat, viewed from above',
          ...(residents ?? []).map(
            (p, i) =>
              'Resident ' +
              (i + 1) +
              ' in ' +
              (rooms.find((r) => r.id === p.place)?.name ?? 'outside area'),
          ),
        ].join('. ')}
      >
        {!ready && !failed && (
          <p className="waiting">Preparing the apartment…</p>
        )}
        {failed && <p>3D rendering unavailable. Select a room below.</p>}
        {!failed && effect && (
          <div
            aria-hidden="true"
            className={'hob-effect ' + effect + (moving ? ' moving' : '')}
          >
            <i />
            <i />
            <i />
            {effect === 'fire' && <b />}
          </div>
        )}
        {!failed && circuit && (
          <svg aria-hidden="true" viewBox="0 0 9.3 7.2" className="power-lines">
            {circuit.branches.map((b) => {
              const target = endpoints[b.room],
                rate = flowRate(b.powerW);
              return (
                <g key={b.room} data-room={b.room} data-energized={rate > 0}>
                  <path
                    d={`M${panel.x} ${panel.z} L${target.x} ${target.z}`}
                    stroke={rate ? '#164f43' : '#625e5b'}
                    strokeWidth=".075"
                  />
                  {rate > 0 && (
                    <path
                      d={`M${panel.x} ${panel.z} L${target.x} ${target.z}`}
                      className={moving ? 'flow' : ''}
                      style={{ animationDuration: 1.5 - rate + 's' }}
                      stroke="#c5ffe2"
                      strokeDasharray=".12 .36"
                      strokeWidth=".045"
                    />
                  )}
                  <circle
                    cx={target.x}
                    cy={target.z}
                    r=".105"
                    stroke="#fffef2"
                    strokeWidth=".025"
                    fill={rate ? '#164f43' : '#625e5b'}
                  />
                </g>
              );
            })}
            <rect
              x={panel.x - 0.11}
              y={panel.z - 0.11}
              width=".22"
              height=".22"
              rx=".04"
              fill="#164f43"
              stroke="white"
              strokeWidth=".03"
            />
          </svg>
        )}
        {!failed &&
          residents?.map((p, i) =>
            p.place === 'outside' ? null : (
              <ResidentFigure
                key={i}
                person={p}
                prior={previous?.[i]}
                index={i}
                seq={seq}
                moving={moving}
                posture={i === 0 ? posture : undefined}
              />
            ),
          )}
      </div>
      <div className="roomNav">
        {rooms.map((r) => (
          <button
            key={r.id}
            aria-pressed={selected === r.id}
            onClick={() => onSelect(r.id)}
          >
            {r.name}
          </button>
        ))}
        <button disabled={!ready} onClick={() => setZoom(!zoom)}>
          {zoom ? 'Full home' : 'Zoom to room'}
        </button>
      </div>
    </>
  );
}
