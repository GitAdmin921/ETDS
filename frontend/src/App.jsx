import React,{useEffect,useMemo,useState} from "react";
import {Activity,AlertTriangle,Bell,Building2,CheckCircle2,Cpu,LayoutDashboard,LogOut,MapPinned,Menu,Moon,Network,RefreshCw,Search,Settings,ShieldCheck,Sun,Wifi,WifiOff,X,Zap,BrainCircuit,ArrowUpRight,Clock3,Radio} from "lucide-react";
import {Area,AreaChart,CartesianGrid,ResponsiveContainer,Tooltip,XAxis,YAxis} from "recharts";
import {api,clearToken,login,token,wsUrl} from "./api";
import {makePreviewData,nextPreviewReadings} from './previewData';
import {formatTime,mergeReadings} from './telemetry';
import MeterDashboard from './MeterDashboard';
const AssetMap=React.lazy(()=>import('./AssetMap'));

const staticPreview=import.meta.env.VITE_STATIC_PREVIEW==='true';
const previewMode=staticPreview||new URLSearchParams(window.location.search).get('preview')==='1';
import OperationsOverview from './OperationsOverview';
import WorkspaceHeader from './WorkspaceHeader';

function Login({done}) {
 const [u,setU]=useState("admin"),[p,setP]=useState(""),[err,setErr]=useState(""),[busy,setBusy]=useState(false);
 async function submit(e){e.preventDefault();setBusy(true);setErr("");try{done(await login(u,p));}catch(x){setErr(x.message);}finally{setBusy(false);}}
 return <div className="login"><section className="loginHero"><div className="logo"><Zap/> ETDS</div><span className="eyebrow">SMART GRID INTELLIGENCE</span><h1>Powering a more<br/><em>aware network.</em></h1><p>One connected view across devices, distribution zones and electrical events.</p><div className="orb"><Zap size={34}/></div><small>DETECT · VERIFY · ALERT · PROTECT</small></section><form className="loginForm" onSubmit={submit}><span className="eyebrow">SECURE WORKSPACE</span><h2>Welcome back</h2><p>Sign in to your ETDS control center.</p><label>Username<input value={u} onChange={e=>setU(e.target.value)}/></label><label>Password<input type="password" value={p} onChange={e=>setP(e.target.value)}/></label>{err&&<div className="error">{err}</div>}<button className="primary" disabled={busy}>{busy?"Signing in…":"Sign in securely"}</button><small>Use the administrator credentials configured for your backend.</small><button type="button" className="previewLink" onClick={()=>{window.location.search='?preview=1'}}>Explore sample dashboard</button></form></div>
}
function Metric({title,value,icon:Icon,tone,sub}){return <article className="metric"><div className={"metricIcon "+tone}><Icon size={19}/></div><span>{title}</span><strong>{value??"—"}</strong><small>{sub}</small></article>}
function App(){
 const [auth,setAuth]=useState(previewMode||!!token()),[user,setUser]=useState(previewMode?{username:"preview",role:"local preview"}:null),[theme,setTheme]=useState(localStorage.getItem("etds_theme")||"dark"),[page,setPage]=useState("Overview"),[mobile,setMobile]=useState(false),[live,setLive]=useState(false),[toast,setToast]=useState(""),[search,setSearch]=useState("");
 const [d,setD]=useState(()=>previewMode?makePreviewData():{summary:{},devices:[],alerts:[],telemetry:[]});
 const [selectedMeter,setSelectedMeter]=useState('');
 useEffect(()=>{document.documentElement.dataset.theme=theme;localStorage.setItem("etds_theme",theme)},[theme]);
 async function refresh(){if(previewMode){setToast("Sample data refreshed");return;}try{const [summary,devices,alerts,telemetry]=await Promise.all([api("/api/dashboard/summary"),api("/api/devices"),api("/api/alerts"),api("/api/telemetry?limit=500")]);setD(old=>({summary,devices,alerts,telemetry:mergeReadings(old.telemetry,telemetry).slice(0,500)}));}catch(e){setToast(e.message);}}
 useEffect(()=>{if(!auth||previewMode)return;api("/api/auth/me").then(setUser).then(refresh).catch(()=>{clearToken();setAuth(false);});},[auth]);
 useEffect(()=>{if(!auth||previewMode)return;let ws,timer,stop=false;const connect=()=>{if(stop)return;ws=new WebSocket(wsUrl());ws.onopen=()=>{setLive(true);refresh()};ws.onclose=()=>{setLive(false);if(!stop)timer=setTimeout(connect,2500)};ws.onerror=()=>ws.close();ws.onmessage=e=>{
   let m;try{m=JSON.parse(e.data)}catch{return}
   if(m.type==="telemetry"&&m.device_id&&m.readings){
     setD(old=>({...old,telemetry:mergeReadings([m],old.telemetry).slice(0,500),
       devices:old.devices.map(d=>d.device_id===m.device_id?{...d,last_seen:new Date().toISOString()}:d)}));
   }
   if(m.type==="alert"){refresh();setToast("New ETDS alert received");}
 };};connect();return()=>{stop=true;clearTimeout(timer);ws?.close()};},[auth]);
 useEffect(()=>{if(!previewMode)return;const timer=setInterval(()=>setD(old=>({
   ...old,telemetry:mergeReadings(nextPreviewReadings(old.devices),old.telemetry).slice(0,500),
   devices:old.devices.map(d=>({...d,last_seen:new Date().toISOString()}))
 })),5000);return()=>clearInterval(timer);},[]);
 const chartMeter=selectedMeter||d.devices[0]?.device_id;
 const chart=useMemo(()=>d.telemetry.filter(r=>r.device_id===chartMeter&&Number.isFinite(r.readings?.current?.value))
   .slice(0,30).reverse().map(r=>({time:formatTime(r.timestamp),current:r.readings.current.value})),[d.telemetry,chartMeter]);
 function openMeter(id){if(id)setSelectedMeter(id);setPage('Meters');}
 function navigate(name){
   if(name===page){window.scrollTo({top:0,behavior:'smooth'});return;}
   setPage(name);
 }
 function showMeterPanel(id){
   if(id)setSelectedMeter(id);
   document.getElementById('live-meter-monitoring')?.scrollIntoView({behavior:'smooth',block:'start'});
 }
 useEffect(()=>{window.scrollTo(0,0);},[page]);
 async function act(id,action){if(previewMode){setD(old=>{const alerts=old.alerts.map(a=>a.id===id?{...a,status:action==='resolve'?'resolved':'acknowledged'}:a);return {...old,alerts,summary:{...old.summary,open_alerts:alerts.filter(a=>a.status==='open').length}}});setToast('Sample alert updated');return;}try{await api(`/api/alerts/${id}/${action}`,{method:"POST"});refresh();setToast("Alert updated");}catch(e){setToast(e.message);}}
 const nav=[["Overview",LayoutDashboard],["Live map",MapPinned],["Substations",Building2],["Societies",Network],["Meters & devices",Cpu],["AI intelligence",BrainCircuit],["Alerts",Bell],["Analytics",Activity],["Settings",Settings]];
 if(!auth||!user)return <Login done={u=>{setUser(u);setAuth(true)}}/>;
 const devices=d.devices.filter(x=>(x.device_id+x.name+(x.location_label||"")).toLowerCase().includes(search.toLowerCase()));
 return <div className="operationsShell">
 <WorkspaceHeader page={page} onPage={navigate} preview={previewMode} standalone={staticPreview} live={live} summary={d.summary} user={user}
   theme={theme} onTheme={()=>setTheme(t=>t==="dark"?"light":"dark")} onRefresh={refresh}
   onExit={()=>{if(previewMode){window.location.search="";return;}clearToken();setAuth(false);setUser(null)}}/>
 <main>
 {page==="Overview"?<>
   <OperationsOverview data={d} chart={chart} preview={previewMode} selectedId={chartMeter}
     onSelect={setSelectedMeter} onMeter={openMeter} onMonitor={showMeterPanel}
     onPage={name=>setPage(name==='Meters & devices'?'Meters':name)}/>
   <div id="live-meter-monitoring"><MeterDashboard embedded data={d} preview={previewMode} live={live}
     selectedId={selectedMeter} onSelect={setSelectedMeter} onMap={()=>setPage('Live map')}/></div>
 </>:page==="Meters"?<MeterDashboard data={d} preview={previewMode} live={live} selectedId={selectedMeter} onSelect={setSelectedMeter} registry onMap={()=>setPage('Live map')}/>:
 page==="Live map"?<React.Suspense fallback={<div className="sceneLoading">Loading geographic map…</div>}>
   <AssetMap devices={d.devices} telemetry={d.telemetry} preview={previewMode} selectedId={selectedMeter} onSelect={setSelectedMeter} onMeter={id=>{setSelectedMeter(id);setPage('Meters')}}/>
 </React.Suspense>:
 page==="3D district"?<OperationsOverview data={d} chart={chart} preview={previewMode} selectedId={chartMeter}
   onSelect={setSelectedMeter} onMeter={openMeter} onMonitor={openMeter}
   onPage={name=>setPage(name==='Meters & devices'?'Meters':name)}/>:<div className="content">
 <div className="pageHead"><div><span className="eyebrow">DISTRIBUTION MONITORING / {page.toUpperCase()}</span>
 <h1>{page}</h1><p>Monitor distribution assets, telemetry and events.</p></div></div>
 {page==="Alerts"&&<AlertPanel alerts={d.alerts} act={act}/>}
 {!["Alerts"].includes(page)&&<div className="coming panel"><BrainCircuit size={30}/><span className="eyebrow">MODULE FOUNDATION</span><h2>{page}</h2><p>This module is reserved in the scalable ETDS architecture. The live device, telemetry and alert foundations are connected and ready to be expanded.</p></div>}
 </div>}<footer>ETDS / Grid Intelligence</footer></main>{toast&&<div className="toast"><CheckCircle2 size={17}/>{toast}<button onClick={()=>setToast("")}><X size={14}/></button></div>}</div>;
}
function DevicePanel({devices,onAll,search,setSearch}){return <section className="panel"><div className="panelHead"><div><h3>Device registry</h3><p>Registered devices and discovered capabilities</p></div>{onAll&&<button className="textBtn" onClick={onAll}>View all <ArrowUpRight size={14}/></button>}</div>{setSearch&&<div className="search"><Search size={16}/><input placeholder="Search device, ID or location…" value={search} onChange={e=>setSearch(e.target.value)}/></div>}{!devices.length?<div className="empty"><Cpu/><b>No devices registered yet</b><small>Register a compatible device through the protected API.</small></div>:<div className="tableWrap"><table><thead><tr><th>DEVICE</th><th>TYPE</th><th>CAPABILITIES</th><th>LOCATION</th><th>STATUS</th></tr></thead><tbody>{devices.map(x=><tr key={x.device_id}><td><b>{x.device_id}</b><small>{x.name}</small></td><td>{x.device_type}</td><td><div className="caps">{(x.capabilities||[]).map(c=><span key={c}>{c}</span>)}</div></td><td>{x.location_label||"Not assigned"}</td><td><span className={x.last_seen?"onlineText":"offlineText"}>● {x.last_seen?"Reported":"No data"}</span></td></tr>)}</tbody></table></div>}</section>}
function AlertPanel({alerts,act}){return <section className="panel"><div className="panelHead"><div><h3>Event intelligence</h3><p>Alerts generated from incoming telemetry</p></div><span className="tag neutral">{alerts.filter(a=>a.status==="open").length} OPEN</span></div>{!alerts.length?<div className="empty"><ShieldCheck/><b>No alerts to review</b><small>Events will appear when readings match configured rules.</small></div>:alerts.map(a=><div className="alertRow" key={a.id}><div className={"alertIcon "+a.severity}><AlertTriangle size={17}/></div><div className="alertText"><b>{a.title}</b><span>{a.device_id} · {a.description}</span><small>{new Date(a.created_at).toLocaleString()} · {a.category}</small></div><div className="alertButtons"><em className={a.severity}>{a.severity}</em>{a.status!=="resolved"&&<button className="textBtn" onClick={()=>act(a.id,a.status==="open"?"acknowledge":"resolve")}>{a.status==="open"?"Acknowledge":"Resolve"}</button>}</div></div>)}</section>}
function MapPanel({devices}){return <section className="panel"><div className="panelHead"><div><h3>ETDS network map</h3><p>Illustrative asset view pending registered GIS coordinates</p></div><MapPinned/></div><div className="map"><div className="mapHub"><Zap/><small>ETDS NODE</small></div>{devices.slice(0,12).map((d,i)=><div className={"pin p"+i%8} key={d.device_id} title={d.device_id}><i/><small>{d.device_id}</small></div>)}<div className="mapKey">● Reporting　 ● No data　 ● Alert</div></div><p className="note">This is a schematic network canvas, not a geographic or physical radar system. Use authorized GIS coordinates for real asset locations.</p></section>}
export default App;
