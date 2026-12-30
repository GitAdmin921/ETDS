export function timestampMs(value){
  if(!value)return 0;
  const normalized=/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?$/.test(value)?value+'Z':value;
  return Date.parse(normalized)||0;
}
export function formatTime(value,full=false){
  const ms=timestampMs(value);
  return ms?new Date(ms).toLocaleString([],full?{dateStyle:'medium',timeStyle:'medium'}:{hour:'2-digit',minute:'2-digit',second:'2-digit'}):'No reading';
}
export function mergeReadings(...lists){
  const byKey=new Map();
  for(const rows of lists)for(const row of rows||[]){
    if(!row?.device_id||!row.timestamp||!row.readings)continue;
    byKey.set(row.device_id+'|'+row.timestamp,row);
  }
  return [...byKey.values()].sort((a,b)=>timestampMs(b.timestamp)-timestampMs(a.timestamp));
}
export function latestFor(rows,id){return rows.find(r=>r.device_id===id);}
export function readingLabel(key){return key.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase());}
export function formatValue(value){
  return Number.isFinite(value)?new Intl.NumberFormat(undefined,{maximumFractionDigits:2}).format(value):'—';
}
export function recentState(device,now=Date.now()){
  const ms=timestampMs(device?.last_seen);
  if(!ms)return 'No data';
  return now-ms<=120000?'Recent':'Stale';
}
