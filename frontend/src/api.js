const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
export const token = () => localStorage.getItem("etds_token");
export const saveToken = v => localStorage.setItem("etds_token",v);
export const clearToken = () => localStorage.removeItem("etds_token");
export async function api(path, options={}) {
  const headers={"Content-Type":"application/json",...(options.headers||{})};
  if(token()) headers.Authorization=`Bearer ${token()}`;
  const r=await fetch(API+path,{...options,headers});
  if(r.status===401) clearToken();
  if(!r.ok){const b=await r.json().catch(()=>({}));throw new Error(b.detail||`HTTP ${r.status}`);}
  return r.json();
}
export async function login(username,password){
  const body=new URLSearchParams({username,password});
  const r=await fetch(API+"/api/auth/login",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body});
  if(!r.ok) throw new Error("Incorrect username or password");
  const d=await r.json();saveToken(d.access_token);return d.user;
}
export const wsUrl=()=>import.meta.env.VITE_WS_URL || API.replace(/^http/,"ws")+"/ws/live";
