import React,{useEffect,useRef,useState} from 'react';
import L from 'leaflet';
import {feature} from 'topojson-client';
import world from 'world-atlas/countries-110m.json';
import 'leaflet/dist/leaflet.css';

const countries=feature(world,world.objects.countries);

export default function GeoAssetMap({locations,selectedName,onSelect,placing,onPlace}){
  const host=useRef(null),map=useRef(null),markers=useRef(null),tiles=useRef(null),boundsKey=useRef('');
  const callbacks=useRef({onSelect,onPlace,placing});
  const [streets,setStreets]=useState(false);
  callbacks.current={onSelect,onPlace,placing};
  useEffect(()=>{
    const instance=L.map(host.current,{worldCopyJump:true,minZoom:2}).setView([20,0],2);
    map.current=instance;
    L.geoJSON(countries,{interactive:false,style:{color:'#91a59d',weight:1,fillColor:'#dce5d7',fillOpacity:1}}).addTo(instance);
    instance.attributionControl.addAttribution('Natural Earth / world-atlas');
    markers.current=L.layerGroup().addTo(instance);
    instance.on('click',e=>{if(callbacks.current.placing){
      const lon=((e.latlng.lng+180)%360+360)%360-180;
      callbacks.current.onPlace(Math.max(-90,Math.min(90,e.latlng.lat)),lon);
    }});
    const observer=new ResizeObserver(()=>instance.invalidateSize());observer.observe(host.current);
    return()=>{observer.disconnect();instance.remove();map.current=null;markers.current=null;tiles.current=null;boundsKey.current='';};
  },[]);
  useEffect(()=>{
    if(!map.current||!markers.current)return;
    markers.current.clearLayers();
    for(const loc of locations){
      const selected=loc.name===selectedName;
      const marker=L.circleMarker([loc.lat,loc.lon],{radius:selected?10:7,color:selected?'#b2ffeb':'#69d9b7',
        weight:2,fillColor:selected?'#20c49d':'#32a98a',fillOpacity:.95,bubblingMouseEvents:false});
      const label=document.createElement('span');label.textContent=loc.name;
      marker.bindTooltip(label,{permanent:true,direction:'top',offset:[0,-9],className:'geoLocationLabel'})
        .on('click',()=>callbacks.current.onSelect(loc.name)).addTo(markers.current);
    }
    const key=locations.map(l=>l.name+':'+l.lat+','+l.lon).sort().join('|');
    if(key!==boundsKey.current){
      boundsKey.current=key;
      if(locations.length)map.current.fitBounds(locations.map(l=>[l.lat,l.lon]),{padding:[35,35],maxZoom:14});
    }
  },[locations,selectedName]);
  useEffect(()=>{
    if(!map.current)return;
    if(streets){
      tiles.current=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{
        maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(map.current);
    }else if(tiles.current){tiles.current.remove();tiles.current=null;}
  },[streets]);
  return <div className="geoMapWrap">
    <div className="geoMapFoot">
      <label><input type="checkbox" checked={streets} onChange={e=>setStreets(e.target.checked)}/> Street map (OpenStreetMap)</label>
      <span>Offline view shows country outlines. Street tiles share the viewed area with OpenStreetMap.</span>
    </div>
    <div className={placing?'geoMapFrame placing':'geoMapFrame'}>
      <div className="geoMap" ref={host} aria-label="Geographic asset map"/>
    </div>
  </div>;
}
