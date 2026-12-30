import React,{useEffect,useMemo,useState} from 'react';
import {ArrowUpRight,LocateFixed,MapPinned,Radio} from 'lucide-react';
import {api} from './api';
import GeoAssetMap from './GeoAssetMap';
import {formatTime,formatValue,latestFor,readingLabel,recentState} from './telemetry';

const samplePositions={
  'North station':{lat:51.55,lon:-.12},'East station':{lat:51.52,lon:-.04},
  'West station':{lat:51.51,lon:-.18},'South station':{lat:51.48,lon:-.11},
  'Central station':{lat:51.515,lon:-.10},'Harbor station':{lat:51.50,lon:-.05}
};
function localPositions(preview){
  try{
    const saved=localStorage.getItem(preview?'etds_preview_positions':'etds_location_coordinates');
    return saved?JSON.parse(saved):(preview?samplePositions:{});
  }
  catch{return preview?samplePositions:{};}
}
function CoordinateEditor({name,coordinates,onSave,saving}){
  const [lat,setLat]=useState(coordinates?.lat??''),[lon,setLon]=useState(coordinates?.lon??'');
  const [error,setError]=useState('');
  function submit(e){
    e.preventDefault();const a=Number(lat),b=Number(lon);
    if(lat===''||lon===''||!Number.isFinite(a)||!Number.isFinite(b)||Math.abs(a)>90||Math.abs(b)>180){
      setError('Enter a valid latitude and longitude.');return;
    }
    setError('');onSave(name,{lat:a,lon:b});
  }
  function locate(){
    if(!navigator.geolocation){setError('Browser location is unavailable.');return;}
    navigator.geolocation.getCurrentPosition(p=>{setLat(p.coords.latitude);setLon(p.coords.longitude);setError('');},
      ()=>setError('Browser location could not be obtained. Enter coordinates manually.'));
  }
  return <form className="coordinateEditor" onSubmit={submit}>
    <div><label>Latitude<input type="number" step="any" value={lat} onChange={e=>setLat(e.target.value)} required/></label>
      <label>Longitude<input type="number" step="any" value={lon} onChange={e=>setLon(e.target.value)} required/></label></div>
    <button className="meterAction" type="button" onClick={locate}><LocateFixed size={14}/> Use browser location</button>
    <button className="meterAction" type="submit" disabled={saving}>Save coordinates</button>
    {error&&<p className="meterMuted">{error}</p>}
  </form>;
}

export default function AssetMap({devices,telemetry,preview,selectedId,onSelect,onMeter}){
  const [positions,setPositions]=useState(()=>localPositions(preview));
  const [placing,setPlacing]=useState(false),[saving,setSaving]=useState(false),[message,setMessage]=useState('');
  const [fetched,setFetched]=useState(null);
  const groups=useMemo(()=>{
    const locations=new Map();
    for(const d of devices){
      const name=d.location_label||'Unassigned';
      if(!locations.has(name))locations.set(name,[]);
      locations.get(name).push(d);
    }
    return [...locations].map(([name,items])=>({name,items}));
  },[devices]);
  const selected=devices.find(d=>d.device_id===selectedId)||devices[0];
  const group=groups.find(g=>g.items.some(d=>d.device_id===selected?.device_id));
  const located=useMemo(()=>groups.flatMap(g=>{
    const p=positions[g.name];
    return Number.isFinite(p?.lat)&&Number.isFinite(p?.lon)?[{name:g.name,...p}]:[];
  }),[groups,positions]);
  useEffect(()=>{
    if(preview)return;
    let active=true;
    api('/api/map/locations').then(rows=>{
      if(active)setPositions(old=>({...old,...Object.fromEntries(rows.map(r=>[r.location_label,{lat:r.latitude,lon:r.longitude}]))}));
    }).catch(e=>{if(active)setMessage('Could not load shared locations. '+e.message);});
    return()=>{active=false;};
  },[preview]);
  useEffect(()=>{
    let stop=false;
    if(!selected||preview)return;
    api('/api/telemetry?device_id='+encodeURIComponent(selected.device_id)+'&limit=1')
      .then(rows=>{if(!stop)setFetched(rows[0]||null);}).catch(()=>{});
    return()=>{stop=true;};
  },[selected?.device_id,preview]);
  async function save(name,value){
    setSaving(true);setMessage('');
    try{
      if(preview){
        // Sample stations should not pull the map away from a real location.
        const custom=Object.fromEntries(Object.entries(positions).filter(([key,p])=>
          !samplePositions[key]||p.lat!==samplePositions[key].lat||p.lon!==samplePositions[key].lon));
        const next={...custom,[name]:value};
        localStorage.setItem('etds_preview_positions',JSON.stringify(next));
        setPositions(next);
      }else{
        await api('/api/map/locations',{method:'PUT',body:JSON.stringify({location_label:name,latitude:value.lat,longitude:value.lon})});
        setPositions(old=>({...old,[name]:value}));
      }
      setPlacing(false);
      setMessage(preview?'Sample position saved in this browser.':'Location saved to the workspace.');
    }catch(e){setMessage('Could not save location. '+e.message);}
    finally{setSaving(false);}
  }
  const reading=latestFor(telemetry,selected?.device_id)||((fetched?.device_id===selected?.device_id)?fetched:null);
  function selectGroup(name){
    const next=groups.find(g=>g.name===name);
    if(next){onSelect(next.items[0].device_id);setPlacing(false);setMessage('');}
  }
  return <div className="meterWorkspace">
    <div className="meterPageHead"><div><div className="canvasEyebrow"><i/> ASSET MONITORING</div><h1>Live asset map</h1>
      <p>Geographic locations and current readings from your meters.</p></div></div>
    <div className="mapLayout">
      <section className="meterPanel assetMapPanel">
        <div className="meterPanelHead"><div><span className="sectionKicker">GEOGRAPHIC MAP</span><h2>Distribution assets</h2></div><MapPinned size={18}/></div>
        <p className="meterMuted">Select a location, then place it on the map or enter coordinates.</p>
        {preview&&<p className="meterMuted">The first saved location replaces the illustrative sample map positions.</p>}
        <GeoAssetMap locations={located} selectedName={group?.name} onSelect={selectGroup}
          placing={placing} onPlace={(lat,lon)=>{if(group&&!saving)save(group.name,{lat,lon});}}/>
        {!located.length&&<p className="meterMuted">No locations placed yet.</p>}
      </section>
      <aside className="meterPanel mapDetails">
        <div className="meterPanelHead"><div><span className="sectionKicker">REGISTERED LOCATIONS</span><h2>{group?.name||'No location'}</h2></div></div>
        <select className="locationSelect" aria-label="Select location" value={group?.name||''} onChange={e=>selectGroup(e.target.value)}>
          {!groups.length&&<option value="">No locations</option>}
          {groups.map(g=><option key={g.name} value={g.name}>{g.name}</option>)}
        </select>
        <div className="meterListItems">{group?.items.map(d=><button key={d.device_id} className={selected?.device_id===d.device_id?'chosen':''} onClick={()=>onSelect(d.device_id)}>
          <i className={'meterState '+recentState(d).toLowerCase().replace(' ','')}/><span><b>{d.name||d.device_id}</b><small>{d.device_id}</small></span></button>)}</div>
        {selected&&<><div className="mapReadingHead"><Radio size={15}/> Latest readings</div>
          <div className="mapReadings">{Object.entries(reading?.readings||{}).map(([k,v])=><div key={k}><span>{readingLabel(k)}</span><b>{formatValue(v?.value)} {v?.unit}</b></div>)}</div>
          {!reading&&<p className="meterMuted">No readings received.</p>}
          <p className="meterMuted">{reading?formatTime(reading.timestamp,true):''}</p>
          <button className="meterAction" onClick={()=>onMeter(selected.device_id)}>Open meter dashboard <ArrowUpRight size={14}/></button></>}
        {group&&<details className="coordinateDetails"><summary>Set location coordinates</summary>
          <p className="meterMuted">Place the selected location on the map or enter its coordinates. {preview?'Sample changes stay in this browser.':'Saved coordinates are shared with the workspace.'}</p>
          <button className="meterAction" onClick={()=>setPlacing(p=>!p)}>{placing?'Cancel placement':'Place on map'}</button>
          <CoordinateEditor key={group.name+JSON.stringify(positions[group.name]||{})} name={group.name}
            coordinates={positions[group.name]} onSave={save} saving={saving}/>
        </details>}
        {placing&&<p className="meterMuted">Click the map to place {group?.name}.</p>}
        {message&&<p className="meterMuted" role="status">{message}</p>}
      </aside>
    </div>
  </div>;
}
