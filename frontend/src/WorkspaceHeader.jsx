import React from 'react';
import {Activity,ArrowUpRight,Bell,ChevronDown,LayoutDashboard,MapPinned,MoreHorizontal,Moon,RefreshCw,SlidersHorizontal,Sun,Cpu,LogOut,Zap} from 'lucide-react';

export default function WorkspaceHeader({page,onPage,preview,standalone,live,summary,user,theme,onTheme,onRefresh,onExit}){
  const primary=[['Overview',LayoutDashboard],['Meters',Cpu],['Live map',MapPinned],['Alerts',Bell]];
  const more=['3D district','Substations','Societies','AI intelligence','Analytics','Settings'];
  function choose(e,name){onPage(name);const details=e.currentTarget.closest('details');if(details)details.open=false;}
  return <header className="workspaceTop">
    <button className="topBrand" onClick={()=>onPage('Overview')} aria-label="ETDS overview">
      <span className="topMark"><Zap size={21} fill="currentColor"/></span><span>ETDS<small>GRID OPERATIONS</small></span>
    </button>
    <nav className="topNav" aria-label="Workspace navigation">
      {primary.map(([name,Icon])=><button key={name} title={name} aria-label={name} className={page===name?'current':''} onClick={()=>onPage(name)}>
        <Icon size={17}/><span>{name==='Meters & devices'?'Devices':name}</span>
      </button>)}
      <details className="topMenu"><summary title="More modules"><MoreHorizontal size={18}/></summary>
        <div className="topDropdown">{more.map(name=><button key={name} onClick={e=>choose(e,name)} className={page===name?'current':''}>{name}<ArrowUpRight size={13}/></button>)}</div>
      </details>
    </nav>
    <div className="topReadings" aria-label="Network summary">
      <div><small>ASSETS</small><b>{summary.total_devices??'—'}</b></div>
      <div><small>REPORTING</small><b>{summary.reporting_devices??'—'}</b></div>
      <button onClick={()=>onPage('Alerts')}><small>OPEN ALERTS</small><b className="alertReading">{summary.open_alerts??'—'}</b></button>
    </div>
    <div className="topActions">
      <span className={'topStatus '+(!preview&&!live?'disconnected':'')}><i/>{preview?'Sample data':live?'Stream live':'Offline'}</span>
      <button className="topIcon" title="Refresh data" aria-label="Refresh data" onClick={onRefresh}><RefreshCw size={16}/></button>
      <details className="topMenu accountMenu"><summary><span className="topAvatar">{user.username?.[0]?.toUpperCase()||'E'}</span><ChevronDown size={14}/></summary>
        <div className="topDropdown"><div className="accountName"><b>{user.username}</b><small>{user.role}</small></div>
          <button onClick={e=>{onTheme();e.currentTarget.closest('details').open=false}}>{theme==='dark'?<Sun size={15}/>:<Moon size={15}/>} Change theme</button>
          {!standalone&&<button onClick={onExit}><LogOut size={15}/> {preview?'Exit preview':'Sign out'}</button>}
        </div>
      </details>
    </div>
  </header>;
}
