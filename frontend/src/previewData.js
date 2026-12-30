function sampleReading(device,index,stamp){
  const current=2.4+index*.38+.24*Math.sin(stamp/23000+index);
  const voltage=230+2.8*Math.sin(stamp/39000+index*.4);
  const power=current*voltage*.91;
  return {device_id:device.device_id,timestamp:new Date(stamp).toISOString(),readings:{
    current:{value:+current.toFixed(2),unit:'A'},voltage:{value:+voltage.toFixed(1),unit:'V'},
    power:{value:+power.toFixed(1),unit:'W'},energy:{value:+(12+index*3+(stamp%86400000)/3600000*power/1000).toFixed(3),unit:'kWh'}
  }};
}
export function makePreviewData(){
  const now=Date.now();
  const devices=[
    ['MT-101','North feeder meter','smart_meter_node','North station'],
    ['MT-208','East bus meter','smart_meter_node','East station'],
    ['MT-012','West panel meter','arduino_uno','West station'],
    ['MT-315','South feeder meter','smart_meter_node','South station'],
    ['MT-106','Central panel meter','smart_meter_node','Central station'],
    ['MT-409','Harbor line meter','smart_meter_node','Harbor station'],
  ].map(([device_id,name,device_type,location_label])=>({device_id,name,device_type,asset_type:'meter',location_label,
    capabilities:['current','voltage','power','energy'],last_seen:new Date(now).toISOString()}));
  const telemetry=Array.from({length:60},(_,i)=>devices.map((d,j)=>sampleReading(d,j,now-i*5000))).flat();
  const alerts=[{id:1,device_id:'MT-208',title:'Current variation detected',description:'Reading moved outside the sample range',severity:'warning',status:'open',category:'Telemetry',created_at:new Date(now-120000).toISOString()}];
  return {summary:{total_devices:6,reporting_devices:6,open_alerts:1,critical_alerts:0},devices,telemetry,alerts};
}
export function nextPreviewReadings(devices){
  const now=Date.now();return devices.map((d,i)=>sampleReading(d,i,now));
}
