import React,{useState} from 'react';
import {Area,AreaChart,CartesianGrid,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';
import {Activity,ArrowUpRight,Bell,Cpu,Network,Radio,Zap} from 'lucide-react';
const DistrictScene=React.lazy(()=>import('./SubstationScene'));

function NetworkDiagram(){
  const nodes=[['A',76,40],['B',204,40],['C',76,148],['D',204,148]];
  return <svg className="networkDiagram" viewBox="0 0 280 190" role="img" aria-label="Illustrative four-zone network topology">
    <defs><pattern id="dots" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#53625f"/></pattern>
      <filter id="glow"><feGaussianBlur stdDeviation="3"/></filter></defs>
    <rect x="20" y="8" width="240" height="173" rx="16" fill="url(#dots)" opacity=".45"/>
    <g stroke="#2cd2bc" strokeWidth="1.5" fill="none" opacity=".8">
      <path d="M76 40 L140 94 L204 40 M76 148 L140 94 L204 148"/>
      <path d="M76 40 Q140 12 204 40 M76 148 Q140 176 204 148" strokeDasharray="3 5" opacity=".5"/>
    </g>
    {nodes.map(([n,x,y])=><g key={n}><circle cx={x} cy={y} r="19" fill="#1b292a" stroke="#4e8078" strokeDasharray="2 3"/>
      <circle cx={x} cy={y} r="13" fill="#20332f" stroke="#49b9a6"/><text x={x} y={y+4} textAnchor="middle" fill="#d2eee6" fontSize="12">{n}</text></g>)}
    <circle cx="140" cy="94" r="17" fill="#25d4bb" opacity=".35" filter="url(#glow)"/>
    <circle cx="140" cy="94" r="13" fill="#1b3834" stroke="#35d2b9"/><circle cx="140" cy="94" r="5" fill="#37dfc4"/>
  </svg>;
}

function SignalCard({chart,preview,devices,selectedId,onSelect,onMonitor}){
  const [range,setRange]=useState(30);
  const data=chart.slice(-range);
  return <section className="floatingCard signalCard">
    <div className="floatHead"><div><Activity size={15}/><h3>Current trend</h3></div>
      <select aria-label="Number of recent readings" value={range} onChange={e=>setRange(Number(e.target.value))}>
        <option value={10}>10 points</option><option value={30}>30 points</option>
      </select></div>
    <div className="miniChart">{data.length?<ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{top:10,right:5,left:-25,bottom:0}}>
        <defs><linearGradient id="tealFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#25cfb5" stopOpacity=".35"/><stop offset="100%" stopColor="#25cfb5" stopOpacity="0"/></linearGradient></defs>
        <CartesianGrid vertical={false} stroke="#ffffff13" strokeDasharray="3 4"/>
        <XAxis dataKey="time" stroke="#899797" tick={{fontSize:9}} interval="preserveStartEnd"/>
        <YAxis stroke="#899797" tick={{fontSize:9}} domain={['auto','auto']}/>
        <Tooltip contentStyle={{background:'#222c2d',border:'1px solid #43504f',borderRadius:8,fontSize:11}}/>
        <Area dataKey="current" name="Current" stroke="#28d3b7" strokeWidth={2} fill="url(#tealFill)" connectNulls={false}/>
      </AreaChart>
    </ResponsiveContainer>:<div className="miniEmpty">Waiting for telemetry</div>}</div>
    <div className="signalActions"><select aria-label="Trend meter" value={selectedId||''} onChange={e=>onSelect(e.target.value)}>
      {!devices.length&&<option value="">No meters</option>}
      {devices.map(d=><option key={d.device_id} value={d.device_id}>{d.device_id}</option>)}
    </select><button onClick={()=>onMonitor(selectedId)}>Monitor <ArrowUpRight size={12}/></button></div>
  </section>;
}

export default function OperationsOverview({data,chart,preview,onPage,selectedId,onSelect,onMeter,onMonitor}){
  const {summary,devices,alerts}=data;
  const total=summary.total_devices||0, reporting=summary.reporting_devices||0;
  const percent=total?Math.round(reporting/total*100):0;
  return <>
    <div className="operationsCanvas">
      <div className="canvasBackdrop"/>
      <div className="canvasIntro"><div className="canvasEyebrow"><i/> GRID OPERATIONS</div>
        <h1>Smart energy<br/>infrastructure</h1><p>Explore the distribution network and monitor connected assets.</p>
        <span className="modelNote">Illustrative 3D district</span>
        {onMonitor&&<button className="canvasMonitor" onClick={()=>onMonitor(selectedId)}>Live meter monitoring <ArrowUpRight size={13}/></button>}
      </div>
      <div className="sceneSlot"><React.Suspense fallback={<div className="districtFallback">Loading 3D district…</div>}><DistrictScene/></React.Suspense></div>
      <aside className="floatingCard networkRail">
        <div className="floatHead"><div><Network size={16}/><h3>Grid network</h3></div>
          <button className="roundAction" aria-label="Open live map" onClick={()=>onPage('Live map')}><ArrowUpRight size={15}/></button></div>
        <p className="railSub">Illustrative distribution topology</p>
        <NetworkDiagram/>
        <div className="railDivider"/>
        <div className="railLabel">DEVICE COMMUNICATION</div>
        <div className="reportingValue">{reporting}<span> / {total} reporting</span></div>
        <div className="reportBar"><i style={{width:percent+'%'}}/></div>
        <p className="railSub">Devices with at least one reading</p>
        <div className="railDivider"/>
        <div className="railLabel">REGISTERED ASSETS</div>
        <div className="railDevices">{devices.slice(0,3).map(d=><button key={d.device_id} onClick={()=>onMeter?onMeter(d.device_id):onPage('Meters & devices')}>
          <i className={d.last_seen?'reportDot':'idleDot'}/><span><b>{d.name||d.device_id}</b><small>{d.device_id}</small></span><ArrowUpRight size={13}/>
        </button>)}{!devices.length&&<p className="railSub">No registered devices</p>}</div>
        <button className="railLink" onClick={()=>onPage('Meters & devices')}>View device registry <ArrowUpRight size={13}/></button>
      </aside>
      <div className="canvasCards">
        <section className="floatingCard assetCard">
          <div className="floatHead"><div><Cpu size={15}/><h3>Asset registry</h3></div>
            <button className="roundAction" aria-label="Open device registry" onClick={()=>onPage('Meters & devices')}><ArrowUpRight size={15}/></button></div>
          <div className="assetRows">{devices.slice(0,3).map(d=><div key={d.device_id}><span><i className={d.last_seen?'reportDot':'idleDot'}/>{d.device_id}</span><small>{d.device_type}</small></div>)}
            {!devices.length&&<div className="miniEmpty">No registered devices</div>}</div>
        </section>
        <SignalCard chart={chart} preview={preview} devices={devices} selectedId={selectedId}
          onSelect={onSelect} onMonitor={onMonitor||(()=>onPage('Meters & devices'))}/>
        <section className="floatingCard eventCard">
          <div className="floatHead"><div><Bell size={15}/><h3>Events</h3></div>
            <button className="roundAction" aria-label="Open alerts" onClick={()=>onPage('Alerts')}><ArrowUpRight size={15}/></button></div>
          <div className="eventCount"><Zap size={16}/>{summary.open_alerts??'—'} <span>open alerts</span></div>
          {alerts.slice(0,2).map(a=><div className="eventLine" key={a.id}><i/>{a.title}</div>)}
          {!alerts.length&&<small className="floatFoot">No events to review</small>}
        </section>
      </div>
    </div>
    <div className="overviewBelow"><div><Radio size={16}/> {preview?'Sample workspace':'Live workspace'}</div>
      <button onClick={()=>onPage('Meters & devices')}>Device registry <ArrowUpRight size={14}/></button>
      <button onClick={()=>onPage('Alerts')}>Event review <ArrowUpRight size={14}/></button></div>
  </>;
}
