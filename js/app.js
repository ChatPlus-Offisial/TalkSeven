import {api, currentUser, API_BASE} from "./config.js";
const $ = (id) => document.getElementById(id);
const token = sessionStorage.getItem("t7_token");
if (!token) location.replace("login.html");
let me = currentUser(), activeChat = null, socket = null, refreshTimer = null, replyTarget = null;
const HEARTBEAT_MS = 10000;
const toast = (msg) => { const el=$("toast"); el.textContent=msg; el.classList.add("show"); clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove("show"),2800); };
const initials = (name="T") => String(name).trim().slice(0,1).toUpperCase();
function setConnection(text, ok=false) { const el=$("connectionState"); if(el){el.lastChild.textContent=" "+text;el.classList.toggle("online-state",ok);} }
function showView(view) {
  document.querySelectorAll(".view-panel").forEach(x=>x.classList.toggle("active",x.id===`${view}View`));
  document.querySelectorAll(".side-link[data-view]").forEach(x=>x.classList.toggle("active",x.dataset.view===view));
  document.querySelectorAll("[data-mobile-view]").forEach(x=>x.classList.toggle("selected",x.dataset.mobileView===view));
  $("appSidebar").classList.remove("open");
  if(view==="statuses") loadStatuses();
}
document.querySelectorAll(".side-link[data-view]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
document.querySelectorAll("[data-mobile-view]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.mobileView)));
$("menuToggle")?.addEventListener("click",()=>$("appSidebar").classList.toggle("open"));
$("emptyDiscoverButton")?.addEventListener("click",()=>showView("discover"));
$("newChatButton")?.addEventListener("click",()=>showView("discover"));
$("profileButton")?.addEventListener("click",()=>toast(`${me?.username||"TalkSeven"} · #${me?.custom_id||"—"}`));
async function init(){
  try{
    const data=await api("/auth/me"); me=data.user; sessionStorage.setItem("t7_user",JSON.stringify(me));
    $("userName").textContent=me.username; $("userAvatar").textContent=initials(me.username);
    setConnection("API qoşuldu",true);
    await Promise.all([loadChats(),loadStatuses()]);
    sendHeartbeat();
    refreshTimer=setInterval(async()=>{
      sendHeartbeat();
      await loadChats().catch(()=>{});
      if(document.visibilityState === "visible" && document.querySelector("#discoverView.active") && $("searchInput").value.trim().length >= 2) refreshSearchResults();
    },HEARTBEAT_MS);
  }catch(e){setConnection("Bağlantı yoxdur");toast(e.message);}
}
async function loadChats(){
  const data=await api("/chats"); const list=$("chatList"); list.innerHTML="";
  $("chatCount").textContent=data.chats.length;
  if(!data.chats.length){list.innerHTML='<div class="side-empty">Hələ söhbət yoxdur.</div>';return;}
  data.chats.forEach(chat=>{
    const name=chat.peer?.username||chat.title||"Qrup söhbəti";
    const b=document.createElement("button");b.className="chat-list-item"+(activeChat?.id===chat.id?" selected":"");
    const avWrap=document.createElement("span");avWrap.className="chat-avatar-wrap";
    const av=document.createElement("span");av.className="peer-avatar small-avatar";av.textContent=initials(name);
    const dot=document.createElement("i");dot.className="presence-dot "+(chat.peer?.is_online?"is-online":"is-offline");dot.setAttribute("aria-label",chat.peer?.is_online?"Online":"Offline");
    avWrap.append(av,dot);
    const wrap=document.createElement("span");wrap.className="chat-list-copy";
    const title=document.createElement("b");title.textContent=name;
    const preview=document.createElement("small");preview.textContent=chat.lastMessage?.text||"Söhbətə başla";
    wrap.append(title,preview);b.append(avWrap,wrap);b.addEventListener("click",()=>openChat(chat));list.append(b);
    if(activeChat?.id===chat.id){activeChat=chat;updateActivePeerStatus(chat);}
  });
}
function updateActivePeerStatus(chat){
  const peer=chat?.peer;
  if(!peer)return;
  const online=!!peer.is_online;
  $("peerStatus").textContent=online?"Online":"Offline";
  $("peerStatus").classList.toggle("status-online",online);
  $("peerStatus").classList.toggle("status-offline",!online);
  $("peerAvatar").classList.toggle("avatar-online",online);
  $("peerAvatar").classList.toggle("avatar-offline",!online);
}
async function sendHeartbeat(){
  try{await api("/presence",{method:"POST",body:"{}"});}catch{}
}
async function refreshSearchResults(){
  const q=$("searchInput").value.trim(); if(q.length<2)return;
  try{await renderSearchResults(q,false);}catch{}
}
async function openChat(chat){
  activeChat=chat; $("chatEmpty").classList.add("hidden");$("conversation").classList.remove("hidden");
  const peer=chat.peer||{}; $("peerName").textContent=peer.username||chat.title||"Söhbət";
  $("peerAvatar").textContent=initials(peer.username||chat.title);updateActivePeerStatus(chat);clearReply();
  await loadMessages(); connectSocket(chat.id); await loadChats();
  if(window.matchMedia("(max-width:700px)").matches) $("conversation").classList.add("mobile-open");
}
async function loadMessages(){
  if(!activeChat)return;
  const data=await api(`/chats/${encodeURIComponent(activeChat.id)}/messages`);
  const list=$("messageList");list.innerHTML="";
  data.messages.forEach(m=>renderMessage(m));list.scrollTop=list.scrollHeight;
}
function renderMessage(m){
  const list=$("messageList"),row=document.createElement("div");
  row.className="message-row"+(m.sender_id===me.id?" mine":"");
  const bubble=document.createElement("div");bubble.className="message-bubble";
  if(m.reply_to_id){
    const quote=document.createElement("div");quote.className="message-quote";
    const author=document.createElement("b");author.textContent=m.reply_to_sender_id===me.id?"Sən":(m.reply_to_sender_name||"İstifadəçi");
    const excerpt=document.createElement("span");excerpt.textContent=m.reply_to_body||"Mesaj";
    quote.append(author,excerpt);bubble.append(quote);
  }
  if(m.type==="text"){const body=document.createElement("div");body.className="message-content";body.textContent=m.body||"";bubble.append(body);}
  else if(m.media_url){const link=document.createElement("a");link.href=m.media_url;link.target="_blank";link.rel="noopener";link.textContent=`📎 ${m.type} faylı`;bubble.append(link);}
  const meta=document.createElement("small");meta.textContent=new Date(m.created_at).toLocaleTimeString("az-AZ",{hour:"2-digit",minute:"2-digit"});bubble.append(meta);
  const replyBtn=document.createElement("button");replyBtn.type="button";replyBtn.className="message-reply-btn";replyBtn.setAttribute("aria-label","Bu mesaja cavab ver");replyBtn.title="Cavab ver";
  replyBtn.innerHTML='<svg class="ui-icon" viewBox="0 0 24 24"><path d="M9 14 4 9l5-5M4 9h9a7 7 0 0 1 7 7v3"/></svg>';
  replyBtn.addEventListener("click",()=>setReply(m));
  if(m.sender_id===me.id)row.append(bubble,replyBtn);else row.append(replyBtn,bubble);
  list.append(row);
}
function setReply(m){
  replyTarget={id:m.id,body:m.body||`${m.type||"Media"} mesajı`,senderId:m.sender_id,senderName:m.sender_id===me.id?"Sən":(activeChat?.peer?.username||"İstifadəçi")};
  $("replyPreviewAuthor").textContent=`${replyTarget.senderName} mesajına cavab`;
  $("replyPreviewText").textContent=replyTarget.body;
  $("replyPreview").classList.remove("hidden");
  $("messageInput").focus();
}
function clearReply(){replyTarget=null;$("replyPreview")?.classList.add("hidden");}
$("cancelReply")?.addEventListener("click",clearReply);
function connectSocket(chatId){
  if(socket){socket.close();socket=null;}
  const wsUrl=API_BASE.replace(/^http/,"ws")+`/chats/${encodeURIComponent(chatId)}/connect`;
  try{
    socket=new WebSocket(wsUrl,["talkseven",`bearer.${token}`]);
    socket.onopen=()=>setConnection("Canlı bağlantı",true);
    socket.onmessage=(ev)=>{try{const d=JSON.parse(ev.data);if(d.type==="message"&&d.message){renderMessage(d.message);$("messageList").scrollTop=$("messageList").scrollHeight;loadChats().catch(()=>{});}}catch{}};
    socket.onclose=()=>setConnection("Yenidən qoşulacaq");
    socket.onerror=()=>setConnection("Canlı bağlantı yoxdur");
  }catch{setConnection("Canlı bağlantı yoxdur");}
}
$("messageForm").addEventListener("submit",async e=>{
  e.preventDefault();const input=$("messageInput"),text=input.value.trim();if(!text||!activeChat)return;
  const btn=e.submitter;btn.disabled=true;
  try{const d=await api(`/chats/${encodeURIComponent(activeChat.id)}/messages`,{method:"POST",body:JSON.stringify({type:"text",body:text,replyToId:replyTarget?.id||null})});if(!socket||socket.readyState!==WebSocket.OPEN)renderMessage(d.message);input.value="";clearReply();$("messageList").scrollTop=$("messageList").scrollHeight;loadChats().catch(()=>{});}
  catch(err){toast(err.message);}finally{btn.disabled=false;input.focus();}
});
$("backToChats").addEventListener("click",()=>{$("conversation").classList.remove("mobile-open");});
async function renderSearchResults(q,showLoading=true){
  const list=$("searchResults"); if(showLoading)list.innerHTML='<p class="muted-note">Axtarılır...</p>';
  const d=await api(`/users/search?q=${encodeURIComponent(q)}`);list.innerHTML="";
  if(!d.users.length){list.innerHTML='<p class="muted-note">Uyğun istifadəçi tapılmadı.</p>';return;}
  d.users.forEach(u=>{
    const card=document.createElement("article");card.className="result-card";
    const avWrap=document.createElement("span");avWrap.className="chat-avatar-wrap";
    const av=document.createElement("span");av.className="peer-avatar";av.textContent=initials(u.username);
    const dot=document.createElement("i");dot.className="presence-dot "+(u.is_online?"is-online":"is-offline");dot.setAttribute("aria-label",u.is_online?"Online":"Offline");avWrap.append(av,dot);
    const info=document.createElement("div");info.className="result-info";
    const name=document.createElement("b");name.textContent=u.username;
    const code=document.createElement("small");code.textContent=`#${u.custom_id} · ${u.is_online?"Online":"Offline"}`;
    info.append(name,code);const action=document.createElement("button");action.className="btn btn-primary";action.textContent="Mesaj yaz";
    action.addEventListener("click",async()=>{action.disabled=true;try{const c=await api("/chats/direct",{method:"POST",body:JSON.stringify({userId:u.id})});await loadChats();const chats=await api("/chats");const found=chats.chats.find(x=>x.id===c.chatId);if(found){showView("messages");await openChat(found);}}catch(err){toast(err.message);}finally{action.disabled=false;}});
    card.append(avWrap,info,action);list.append(card);
  });
}
$("searchForm").addEventListener("submit",async e=>{
  e.preventDefault();const q=$("searchInput").value.trim();if(q.length<2)return;
  try{await renderSearchResults(q,true);}catch(err){$("searchResults").innerHTML="";toast(err.message);}
});
async function loadStatuses(){
  try{const d=await api("/statuses"),list=$("statusList");list.innerHTML="";
    if(!d.statuses.length){list.innerHTML='<p class="muted-note">Hələ aktiv status yoxdur.</p>';return;}
    d.statuses.forEach(s=>{const card=document.createElement("article");card.className="status-card";const h=document.createElement("b");h.textContent=s.username;const p=document.createElement("p");p.textContent=s.caption||"Media statusu";const t=document.createElement("small");t.textContent=new Date(s.created_at).toLocaleString("az-AZ");card.append(h,p,t);list.append(card);});
  }catch(e){$("statusList").innerHTML='<p class="muted-note">Statusları yükləmək mümkün olmadı.</p>';}
}
$("statusForm").addEventListener("submit",async e=>{
  e.preventDefault();const input=$("statusCaption"),caption=input.value.trim();if(!caption)return;
  const btn=e.submitter;btn.disabled=true;
  try{await api("/statuses",{method:"POST",body:JSON.stringify({mediaType:"text",caption})});input.value="";toast("Status paylaşıldı.");await loadStatuses();}
  catch(err){toast(err.message);}finally{btn.disabled=false;}
});
async function logout(){
  clearInterval(refreshTimer);
  try{await api("/presence/offline",{method:"POST",body:"{}"});}catch{}
  try{await api("/auth/logout",{method:"POST",body:"{}"});}catch{}
  sessionStorage.removeItem("t7_token");sessionStorage.removeItem("t7_user");location.href="login.html";
}
$("logoutButton").addEventListener("click",logout);$("mobileLogout").addEventListener("click",logout);
function markOfflineOnExit(){
  const t=sessionStorage.getItem("t7_token"); if(!t)return;
  fetch(`${API_BASE}/presence/offline`,{method:"POST",headers:{"Authorization":`Bearer ${t}`,"Content-Type":"application/json"},body:"{}",keepalive:true}).catch(()=>{});
}
window.addEventListener("pagehide",markOfflineOnExit);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")sendHeartbeat();});
window.addEventListener("beforeunload",()=>{clearInterval(refreshTimer);socket?.close();});
init();
