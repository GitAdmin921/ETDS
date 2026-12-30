import React,{useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {Expand, Minus, Plus, RotateCcw, Box} from 'lucide-react';

const sites=[
  {id:'hub',name:'Distribution hub',position:[0,0,-1.6]},
  {id:'solar',name:'Solar array',position:[-4.5,0,2.3]},
  {id:'homes',name:'Residential block',position:[-5,0,-4]},
  {id:'station',name:'Service substation',position:[5,0,-2.8]},
  {id:'storage',name:'Storage facility',position:[3,0,3.5]},
];

function createDistrict(){
  const district=new THREE.Group(), groups=new Map();
  const material=(color,metalness=.25,roughness=.55,emissive=0,intensity=0)=>
    new THREE.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity:intensity});
  const base=material(0x20292e), wall=material(0x465258), roof=material(0x303d43);
  const trim=material(0x647077), dark=material(0x182328), road=material(0x1c2529);
  const glass=material(0x1c5c59,.35,.3,0x16b6a5,.35);
  const light=material(0x2ac7b6,.15,.35,0x12d9c1,1.45);
  const panel=material(0x12675e,.4,.32,0x0bbba1,.38);
  const markings=material(0x687776);
  const amber=material(0xb77f3e,.2,.5,0xffa133,.25);
  function mesh(parent,geo,mat,x,y,z){
    const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;
  }
  const box=(p,x,y,z,w,h,d,m)=>mesh(p,new THREE.BoxGeometry(w,h,d),m,x,y,z);
  function line(p,points,r,mat){
    const curve=new THREE.CatmullRomCurve3(points.map(v=>new THREE.Vector3(...v)));
    return mesh(p,new THREE.TubeGeometry(curve,24,r,6,false),mat,0,0,0);
  }
  function platform(g,w,d){
    box(g,0,-.14,0,w,.24,d,base);
    box(g,0,-.005,0,w-.1,.035,d-.1,roof);
    for(const z of [-d/2+.08,d/2-.08]) box(g,0,.025,z,w-.18,.018,.025,trim);
  }
  function building(g,x,z,w,d,h){
    box(g,x,h/2+.04,z,w,h,d,wall);
    box(g,x,h+.07,z,w+.12,.16,d+.12,roof);
    for(const zz of [-d/2,d/2]) box(g,x,h+.18,z+zz,w+.12,.12,.08,trim);
    for(const xx of [-w/2,w/2]) box(g,x+xx,h+.18,z,.08,.12,d,trim);
    const floors=Math.max(1,Math.floor(h/.55));
    for(let f=0;f<floors;f++){
      const y=.35+f*.55;
      box(g,x,y+.23,z+d/2+.025,w,.035,.045,roof);
      box(g,x+w/2+.025,y+.23,z,.045,.035,d,roof);
      for(let j=0;j<Math.floor(w/.42);j++){
        const xx=x-w/2+.26+j*.42;
        box(g,xx,y,z+d/2+.012,.25,.23,.025,(j+f)%4===0?dark:glass);
      }
      for(let j=0;j<Math.floor(d/.42);j++){
        box(g,x+w/2+.012,y,z-d/2+.26+j*.42,.025,.23,.25,(j+f)%3===0?dark:glass);
      }
    }
    box(g,x,h+.16,z+d/2+.04,w,.035,.03,light);
    box(g,x,.23,z+d/2+.035,.3,.4,.035,dark);
  }
  function solar(g,x,y,z,w,d){
    const rack=new THREE.Group();rack.position.set(x,y,z);rack.rotation.x=-.16;g.add(rack);
    box(rack,0,0,0,w+.1,.1,d+.1,dark);
    const nx=Math.max(2,Math.round(w/.46)), nz=Math.max(2,Math.round(d/.44));
    for(let a=0;a<nx;a++) for(let b=0;b<nz;b++){
      box(rack,-w/2+(a+.5)*w/nx,.06,-d/2+(b+.5)*d/nz,w/nx-.025,.025,d/nz-.025,panel);
    }
  }
  for(const s of sites){
    const g=new THREE.Group();g.position.set(...s.position);g.userData.site=s.id;
    district.add(g);groups.set(s.id,g);
    if(s.id==='hub'){
      platform(g,3.6,3.1);building(g,0,0,2.7,2.1,3.7);
      box(g,-.6,3.98,-.45,.65,.3,.5,trim);solar(g,.35,4.03,.28,1.35,.9);
      for(let i=0;i<4;i++) box(g,-.83+i*.15,4.15,-.45,.055,.025,.38,dark);
      box(g,-1.1,4.12,-.7,.06,.7,.06,trim);
      mesh(g,new THREE.SphereGeometry(.075,12,8),light,-1.1,4.49,-.7);
    }else if(s.id==='solar'){
      platform(g,4.2,2.8);
      for(const x of [-1.02,1.02]){
        for(const z of [-.78,.78]) box(g,x,.27,z,.12,.5,.12,trim);
        solar(g,x,.57,0,1.86,2.15);
      }
    }else if(s.id==='homes'){
      platform(g,3.7,2.8);
      building(g,-.85,0,1.45,1.95,2.5);building(g,.92,.1,1.35,1.7,1.75);
      solar(g,-.85,2.82,0,1.15,1.35);solar(g,.92,2.05,.1,1.04,1.05);
    }else if(s.id==='station'){
      platform(g,3.5,3.2);building(g,-.75,-.35,1.3,1.8,1.35);
      box(g,.85,.66,.25,1.05,1.15,1.55,wall);
      for(let i=0;i<9;i++) box(g,1.4,.65,-.42+i*.17,.18,.9,.06,trim);
      for(const z of [-.3,.25,.8]){
        mesh(g,new THREE.CylinderGeometry(.08,.12,.65,12),amber,.8,1.54,z);
        for(let k=0;k<4;k++) mesh(g,new THREE.CylinderGeometry(.14,.14,.035,12),trim,.8,1.32+k*.13,z);
      }
    }else{
      platform(g,3.45,2.55);building(g,0,0,2.8,1.9,1.7);solar(g,0,2.02,0,2.45,1.5);
    }
  }
  // Cable routes and compact utility poles connect the illustrative sites.
  const routes=[['hub','solar'],['hub','homes'],['hub','station'],['hub','storage']];
  for(const [a,b] of routes){
    const pa=sites.find(s=>s.id===a).position,pb=sites.find(s=>s.id===b).position;
    const mid=[(pa[0]+pb[0])/2,1.5,(pa[2]+pb[2])/2];
    line(district,[[pa[0],2.5,pa[2]],mid,[pb[0],1.8,pb[2]]],.018,trim);
  }
  for(const [x,z] of [[-2.7,-2.6],[2.6,-2],[.6,1.8]]){
    box(district,x,.9,z,.09,1.8,.09,trim);
    box(district,x,1.68,z,.7,.09,.09,trim);
    box(district,x,1.75,z,.48,.045,.045,light);
  }
  // A low road strip grounds the separate plots.
  box(district,0,-.24,1.1,15,.08,.48,road);
  for(let x=-7;x<7;x+=.8) box(district,x,-.19,1.1,.34,.012,.035,markings);
  return {district,groups};
}

export default function SubstationScene(){
  const host=useRef(null), tag=useRef(null), engine=useRef(null);
  const [selected,setSelected]=useState('hub'),[failed,setFailed]=useState(false);
  useEffect(()=>{
    const el=host.current;let renderer;
    try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});}
    catch{setFailed(true);return;}
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
    el.appendChild(renderer.domElement);
    const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-10,10,7,-7,.1,100);
    camera.position.set(15,15.2,19);
    const controls=new OrbitControls(camera,renderer.domElement);
    controls.target.set(0,1.2,0);controls.enableDamping=true;controls.enablePan=false;
    controls.minZoom=.65;controls.maxZoom=2.1;controls.maxPolarAngle=Math.PI*.48;
    controls.update();controls.saveState();
    scene.add(new THREE.HemisphereLight(0xc1dce0,0x263439,1.6));
    const key=new THREE.DirectionalLight(0xe2f1e8,2.3);key.position.set(4,12,8);scene.add(key);
    const rim=new THREE.DirectionalLight(0x43d7c5,1.3);rim.position.set(-8,4,-8);scene.add(rim);
    const grid=new THREE.GridHelper(36,36,0x3e4b4d,0x293437);
    grid.position.y=-.3;grid.material.transparent=true;grid.material.opacity=.16;scene.add(grid);
    const {district,groups}=createDistrict();scene.add(district);
    const shadowCanvas=document.createElement('canvas');shadowCanvas.width=128;shadowCanvas.height=128;
    const ctx=shadowCanvas.getContext('2d');
    const gradient=ctx.createRadialGradient(64,64,12,64,64,64);
    gradient.addColorStop(0,'rgba(0,0,0,.8)');gradient.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
    const shadowTexture=new THREE.CanvasTexture(shadowCanvas);
    const shadowMat=new THREE.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false});
    for(const s of sites){
      const shadow=new THREE.Mesh(new THREE.PlaneGeometry(5.8,4.8),shadowMat);
      shadow.rotation.x=-Math.PI/2;shadow.position.set(s.position[0],-.26,s.position[2]);scene.add(shadow);
    }
    const ring=new THREE.Mesh(new THREE.RingGeometry(1.9,1.93,64),
      new THREE.MeshBasicMaterial({color:0x32d7c0,transparent:true,opacity:.8,side:THREE.DoubleSide}));
    ring.rotation.x=-Math.PI/2;ring.position.y=.04;scene.add(ring);
    let active='hub',down=null;
    const ray=new THREE.Raycaster(),pointer=new THREE.Vector2(),projected=new THREE.Vector3();
    function select(id){active=id;const p=sites.find(s=>s.id===id).position;ring.position.x=p[0];ring.position.z=p[2];}
    select('hub');
    function downEvent(e){down=[e.clientX,e.clientY];}
    function upEvent(e){
      if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;
      const r=renderer.domElement.getBoundingClientRect();
      pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
      ray.setFromCamera(pointer,camera);
      const hit=ray.intersectObjects([...groups.values()],true)[0];if(!hit)return;
      let obj=hit.object;while(obj&&!obj.userData.site)obj=obj.parent;
      if(obj){select(obj.userData.site);setSelected(obj.userData.site);}
    }
    renderer.domElement.addEventListener('pointerdown',downEvent);
    renderer.domElement.addEventListener('pointerup',upEvent);
    function resize(){
      const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;
      const aspect=w/h,half=Math.max(5.6,9/aspect);
      camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;
      camera.updateProjectionMatrix();renderer.setSize(w,h);
    }
    const observer=new ResizeObserver(resize);observer.observe(el);resize();
    engine.current={select,reset:()=>controls.reset(),zoom:f=>{
      camera.zoom=THREE.MathUtils.clamp(camera.zoom*f,controls.minZoom,controls.maxZoom);camera.updateProjectionMatrix();
    }};
    let frame;
    function render(){
      frame=requestAnimationFrame(render);controls.update();
      const site=sites.find(s=>s.id===active);
      projected.set(site.position[0],active==='hub'?4.5:active==='homes'?3.3:active==='station'?2.4:2.6,site.position[2]).project(camera);
      if(tag.current){tag.current.style.left=(projected.x*.5+.5)*100+'%';tag.current.style.top=(-projected.y*.5+.5)*100+'%';}
      renderer.render(scene,camera);
    }
    render();
    return()=>{
      cancelAnimationFrame(frame);observer.disconnect();controls.dispose();engine.current=null;
      renderer.domElement.removeEventListener('pointerdown',downEvent);renderer.domElement.removeEventListener('pointerup',upEvent);
      const mats=new Set();scene.traverse(o=>{o.geometry?.dispose();if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>mats.add(m));});
      mats.forEach(m=>m.dispose());shadowTexture.dispose();renderer.dispose();renderer.domElement.remove();
    };
  },[]);
  useEffect(()=>{engine.current?.select(selected);},[selected]);
  return <div className="districtScene" aria-label="Interactive illustrative energy district">
    <div className="districtCanvas" ref={host}/>
    {failed?<div className="districtFallback"><Box/> 3D view unavailable</div>:
      <div ref={tag} className="siteTag"><i/>{sites.find(s=>s.id===selected).name}</div>}
    <div className="districtControls">
      <button aria-label="Zoom in" onClick={()=>engine.current?.zoom(1.2)}><Plus size={16}/></button>
      <button aria-label="Zoom out" onClick={()=>engine.current?.zoom(1/1.2)}><Minus size={16}/></button>
      <button aria-label="Reset 3D view" onClick={()=>engine.current?.reset()}><RotateCcw size={15}/></button>
    </div>
    <div className="sceneSelect"><label htmlFor="siteSelect"><Expand size={13}/> Explore model</label>
      <select id="siteSelect" value={selected} onChange={e=>setSelected(e.target.value)}>
        {sites.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
    </div>
  </div>;
}
