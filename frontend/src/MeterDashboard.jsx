import React,{useEffect,useMemo,useState} from 'react';
import {Area,AreaChart,CartesianGrid,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';
import {Activity,ArrowUpRight,BarChart3,Cpu,Gauge,Radio,Search,Zap} from 'lucide-react';
import {api} from './api';
import {formatTime,formatValue,latestFor,mergeReadings,readingLabel,recentState,timestampMs} from './telemetry';

const standard=['voltage','current','power','energy'];
const icons={voltage:Zap,current:Activity,power:Gauge,energy:BarChart3};
function MiniBars({values}){
  if(!values.length)return <div className="barEmpty"/>;
  const samples=values.slice(-24),low=Math.min(0,...samples),high=Math.max(1,...samples),span=high-low||1;
  return <svg className="metricBars" viewBox="0 0 240 42" preserveAspectRatio="none" aria-hidden="true">
    {samples.map((v,i)=>{const h=Math.max(2,(v-low)/span*36);return <rect key={i} x={i*240/samples.length+1} y={40-h} width={Math.max(1,240/samples.length-3)} height={h} rx="1.5"/>;})}
  </svg>;
}
function GaugeWidget({name,reading,values}){
  const value=reading?.value,valid=Number.isFinite(value);
  const max=Math.max(1,...values.filter(Number.isFinite).map(Math.abs),valid?Math.abs(value):0);
  const scale=Math.ceil(max/Math.pow(10,Math.floor(Math.log10(max))))*Math.pow(10,Math.floor(Math.log10(max)));
  const fraction=valid?Math.min(1,Math.max(0,value/scale)):0;
  return <div className="gaugeWidget">
    <div className="gaugeLabel">{readingLabel(name)}</div>
    <svg viewBox="0 0 120 65" aria-hidden="true">
      <path d="M12 58 A48 48 0 0 1 108 58" pathLength="100" fill="none" stroke="#344640" strokeWidth="8" strokeLinecap="round"/>
      <path d="M12 58 A48 48 0 0 1 108 58" pathLength="100" fill="none" stroke="#3acdb0" strokeWidth="8" strokeLinecap="round" strokeDasharray={fraction*100+' 100'}/>
    </svg>
    <strong>{formatValue(value)} <small>{reading?.unit||''}</small></strong>
    <span>{valid?'Scale 0–'+formatValue(scale):'No reading'}</span>
  </div>;
}
function Trend({rows,metric,setMetric,metrics,unit,preview}){
  const [count,setCount]=useState(60);
  const points=rows.slice(0,count).reverse().flatMap(r=>{
    const v=r.readings?.[metric];
    return Number.isFinite(v?.value)&&v.unit===unit?[{time:timestampMs(r.timestamp),value:v.value}]:[];
  });
  return <section className="meterPanel trendPanel">
    <div className="meterPanelHead"><div><span className="sectionKicker">TELEMETRY</span><h2>Live signal history</h2></div>
      <div className="meterControls"><select aria-label="Signal to chart" value={metric} onChange={e=>setMetric(e.target.value)}>
        {metrics.map(k=><option key={k} value={k}>{readingLabel(k)}</option>)}</select>
        <select aria-label="History points" value={count} onChange={e=>setCount(+e.target.value)}>
          {[15,30,60,120].map(n=><option key={n} value={n}>{n} points</option>)}</select></div></div>
    <div className="largeTrend">{points.length?<ResponsiveContainer width="100%" height="100%">
      <AreaChart data={points} margin={{top:12,right:12,left:0,bottom:0}}>
        <defs><linearGradient id="meterFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#36d7b9" stopOpacity=".32"/><stop offset="100%" stopColor="#36d7b9" stopOpacity=".01"/></linearGradient></defs>
        <CartesianGrid vertical={false} stroke="#ffffff16" strokeDasharray="3 4"/>
        <XAxis dataKey="time" tickFormatter={t=>formatTime(new Date(t).toISOString())} stroke="#8d9e98" tick={{fontSize:10}} minTickGap={35}/>
        <YAxis stroke="#8d9e98" tick={{fontSize:10}} domain={['auto','auto']} width={48}/>
        <Tooltip labelFormatter={t=>formatTime(new Date(t).toISOString(),true)} formatter={v=>[formatValue(v)+' '+unit,readingLabel(metric)]}
          contentStyle={{background:'#202b28',border:'1px solid #40534a',borderRadius:8,fontSize:12}}/>
        <Area dataKey="value" stroke="#36d7b9" strokeWidth={2} fill="url(#meterFill)" isAnimationActive={false}/>
      </AreaChart>
    </ResponsiveContainer>:<div className="meterEmpty">No {readingLabel(metric).toLowerCase()} readings for this meter yet.</div>}</div>
    <div className="trendLegend"><i/>{readingLabel(metric)} {unit&&'· '+unit}<span>{preview?'Sample stream':'Received readings'}</span></div>
  </section>;
}

export default function MeterDashboard({data,preview,live,selectedId,onSelect,registry=false,embedded=false,onMap}){
  const [search,setSearch]=useState(''),[history,setHistory]=useState({id:'',rows:[]});
  const [historyError,setHistoryError]=useState(''),[metric,setMetric]=useState('current');
  const meters=data.devices.filter(d=>!d.asset_type||d.asset_type==='meter'||/meter|arduino/i.test(d.device_type||''));
  const available=meters.length?meters:data.devices;
  const selected=available.find(d=>d.device_id===selectedId)||available[0];
  const id=selected?.device_id;
  useEffect(()=>{
    let cancelled=false;
    setHistoryError('');
    if(!id||preview)return;
    api('/api/telemetry?device_id='+encodeURIComponent(id)+'&limit=200').then(rows=>{
      if(!cancelled)setHistory({id,rows});
    }).catch(e=>{if(!cancelled)setHistoryError(e.message);});
    return()=>{cancelled=true;};
  },[id,preview]);
  const rows=useMemo(()=>mergeReadings(history.id===id?history.rows:[],data.telemetry).filter(r=>r.device_id===id).slice(0,200),
    [history,id,data.telemetry]);
  const latest=latestFor(rows,id)?.readings||{};
  const keys=[...new Set([...standard,...Object.keys(latest)])];
  const metrics=keys.filter(k=>latest[k]||rows.some(r=>r.readings?.[k]));
  const chartMetric=metrics.includes(metric)?metric:metrics[0]||metric;
  const unit=latest[chartMetric]?.unit||rows.find(r=>r.readings?.[chartMetric])?.readings[chartMetric]?.unit||'';
  const filtered=available.filter(d=>[d.device_id,d.name,d.location_label].join(' ').toLowerCase().includes(search.toLowerCase()));
  const pick=id=>{onSelect(id);setMetric('current');};
  return <div className="meterWorkspace">
    <div className="meterPageHead"><div><div className="canvasEyebrow"><i/> METER MONITORING</div>
      <h1>{embedded?'Live meter monitoring':registry?'Meters':'Meter dashboard'}</h1><p>Live readings and history from connected meter devices.</p></div>
      <div className="meterHeadActions"><span className={'streamBadge '+(preview||live?'connected':'')}><Radio size={14}/>{preview?'Sample stream':live?'Stream live':'Stream offline'}</span>
        <button className="meterAction" onClick={onMap}>Asset map <ArrowUpRight size={14}/></button></div></div>
    <div className={registry?'meterLayout withRegistry':'meterLayout'}>
      {registry&&<aside className="meterPanel meterList"><div className="meterPanelHead"><div><span className="sectionKicker">FLEET</span><h2>Meter registry</h2></div><Cpu size={17}/></div>
        <label className="meterSearch"><Search size={15}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search meters"/></label>
        <div className="meterListItems">{filtered.map(d=><button key={d.device_id} className={id===d.device_id?'chosen':''} onClick={()=>pick(d.device_id)}>
          <i className={'meterState '+recentState(d).toLowerCase().replace(' ','')}/><span><b>{d.name||d.device_id}</b><small>{d.device_id} · {d.location_label||'No location'}</small></span>
        </button>)}{!filtered.length&&<p className="meterEmpty">No matching meters</p>}</div></aside>}
      <div className="meterDetails">
        <div className="meterSelection"><div><span className="sectionKicker">SELECTED METER</span><h2>{selected?.name||selected?.device_id||'No meter selected'}</h2>
          <small>{selected?.device_id||'Register a meter to see readings'}{selected?.location_label?' · '+selected.location_label:''}</small></div>
          <select aria-label="Select meter" value={id||''} onChange={e=>pick(e.target.value)} disabled={!available.length}>
            {!available.length&&<option value="">No meters</option>}
            {available.map(d=><option key={d.device_id} value={d.device_id}>{d.device_id} · {d.name}</option>)}
          </select></div>
        <div className="readingGrid">{standard.map((k,i)=>{
          const Icon=icons[k],reading=latest[k],values=rows.slice(0,30).reverse().map(r=>r.readings?.[k]).filter(v=>v?.unit===reading?.unit).map(v=>v?.value).filter(Number.isFinite);
          return <button key={k} className={'readingTile tone'+i+(chartMetric===k?' selected':'')} onClick={()=>setMetric(k)} disabled={!reading}>
            <div className="readingTileTop"><span><Icon size={15}/> {readingLabel(k)}</span><BarChart3 size={13}/></div>
            <strong>{formatValue(reading?.value)} <small>{reading?.unit||''}</small></strong><MiniBars values={values}/>
          </button>;})}</div>
        <div className="meterVisualGrid">
          <Trend rows={rows} metric={chartMetric} setMetric={setMetric} metrics={metrics.length?metrics:standard} unit={unit} preview={preview}/>
          <section className="meterPanel gaugesPanel"><div className="meterPanelHead"><div><span className="sectionKicker">INSTANT</span><h2>Meter gauges</h2></div><Gauge size={17}/></div>
            <div className="gaugeGrid">{['voltage','current'].map(k=><GaugeWidget key={k} name={k} reading={latest[k]} values={rows.map(r=>r.readings?.[k]).filter(v=>v?.unit===latest[k]?.unit).map(v=>v?.value)}/>)}</div>
            <small className="meterMuted">Scales adapt to observed readings.</small></section>
        </div>
        <section className="meterPanel readingTable"><div className="meterPanelHead"><div><span className="sectionKicker">HISTORY</span><h2>Recent readings</h2></div>
          <small className="meterMuted">Last received {rows[0]?formatTime(rows[0].timestamp,true):'—'}</small></div>
          {historyError&&<p className="meterMuted">History could not be loaded. {historyError}</p>}
          {rows.length?<div className="tableWrap"><table><thead><tr><th>TIME</th>{keys.filter(k=>latest[k]).map(k=><th key={k}>{readingLabel(k).toUpperCase()}</th>)}</tr></thead>
            <tbody>{rows.slice(0,10).map(r=><tr key={r.timestamp}><td>{formatTime(r.timestamp,true)}</td>{keys.filter(k=>latest[k]).map(k=><td key={k}>{formatValue(r.readings?.[k]?.value)} {r.readings?.[k]?.unit||''}</td>)}</tr>)}</tbody></table></div>:
            <div className="meterEmpty">Waiting for readings from this meter.</div>}</section>
      </div>
    </div>
  </div>;
}
