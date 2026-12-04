// TalkSeven Cloudflare API client — Firebase-independent API foundation
export const API_BASE = "https://talkseven-api.elnurimanov366.workers.dev";
const TOKEN_KEY="talkseven_token", USER_KEY="talkseven_user";
export const getToken=()=>localStorage.getItem(TOKEN_KEY)||"";
export const getUser=()=>{try{return JSON.parse(localStorage.getItem(USER_KEY)||"null")}catch{return null}};
export function clearSession(){localStorage.removeItem(TOKEN_KEY);localStorage.removeItem(USER_KEY)}
function save(data){if(!data?.token||!data?.user)throw Error("Server sessiya məlumatı qaytarmadı");localStorage.setItem(TOKEN_KEY,data.token);localStorage.setItem(USER_KEY,JSON.stringify(data.user));return data.user}
export async function api(path,{method="GET",body,headers={}}={}){const h={...headers};if(getToken())h.Authorization=`Bearer ${getToken()}`;const binary=body instanceof Blob||body instanceof ArrayBuffer;if(body!==undefined&&!binary)h["Content-Type"]="application/json";const r=await fetch(API_BASE+path,{method,headers:h,body:body===undefined?undefined:binary?body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok||d.ok===false)throw Error(d.error||`API xətası ${r.status}`);return d}
export async function register(data){return save(await api("/auth/register",{method:"POST",body:data}))}
export async function login(data){return save(await api("/auth/login",{method:"POST",body:data}))}
export async function currentSession(){if(!getToken())return null;try{const d=await api("/auth/me");localStorage.setItem(USER_KEY,JSON.stringify(d.user));return d.user}catch{clearSession();return null}}
export async function logout(){try{await api("/auth/logout",{method:"POST",body:{}})}finally{clearSession()}}
export async function uploadMedia(file,kind){return api("/upload?kind="+encodeURIComponent(kind),{method:"POST",headers:{"Content-Type":file.type||"application/octet-stream"},body:file})}
export const users={search:q=>api("/users/search?q="+encodeURIComponent(q))};
export const chats={list:()=>api("/chats"),openDirect:userId=>api("/chats/direct",{method:"POST",body:{userId}}),messages:id=>api(`/chats/${encodeURIComponent(id)}/messages`),send:(id,message)=>api(`/chats/${encodeURIComponent(id)}/messages`,{method:"POST",body:message})};
export const statuses={list:()=>api("/statuses"),create:data=>api("/statuses",{method:"POST",body:data})};
export const heartbeat=()=>api("/presence",{method:"POST",body:{}});
