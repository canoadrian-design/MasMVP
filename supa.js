"use strict";
/* ===== Conexión con Supabase (la clave "publishable" es pública por diseño) ===== */
const SUPABASE_URL="https://dmehelxwfzdhkcvebquo.supabase.co";
const SUPABASE_KEY="sb_publishable_ILzTJUDJ56BX8MXZH2paBA_NT2vxRrT";
const sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);

/* --- Jugadores compartidos: se cargan al entrar y cada 30 segundos --- */
const known=new Set();
const fromRow=r=>({id:r.id,name:r.name,country:esNames.of(r.country_iso),flag:flagOf(r.country_iso),sport:r.sport,bio:r.bio,link:r.link||"",lat:r.lat,lng:r.lng,minor:r.minor});
async function loadPlayers(){
  const {data,error}=await sb.from("players_public").select("*").order("created_at");
  if(error) return console.info("No se pudo cargar:",error.message);
  for(const r of data) if(!known.has(r.id)){ known.add(r.id); const p=fromRow(r); players.push(p); if(globe) addPerson(p); }
  count();
}
loadPlayers(); setInterval(loadPlayers,30000);

/* --- Sesión real con Google (Supabase) --- */
function setUser(s){
  const m=s?.user.user_metadata||{};
  user=s?{name:m.full_name||m.name||s.user.email,email:s.user.email,google:true}:null;
  session=user?user.name:null; $("#logout").hidden=!user;
}
$("#opts").insertAdjacentHTML("afterbegin",'<button id="logout" hidden>Salir</button>');
$("#logout").onclick=()=>sb.auth.signOut();
sb.auth.getSession().then(({data})=>setUser(data.session));
sb.auth.onAuthStateChange((_e,s)=>setUser(s));
$("#loginForm").hidden=true; $("#login small").hidden=true; $("#gmsg").textContent="";
$("#gbtn").innerHTML='<button class="primary" id="gLogin">Continuar con Google</button>';
$("#gLogin").onclick=async()=>{
  const {error}=await sb.auth.signInWithOAuth({provider:"google",options:{redirectTo:location.origin+location.pathname}});
  if(error) toast("No se pudo iniciar sesión: "+error.message);
};

/* --- Registrar un jugador: se guarda en la base de datos --- */
document.addEventListener("submit",async e=>{
  if(e.target!==form) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const d=Object.fromEntries(new FormData(form));
  if(!/^https?:\/\//i.test(d.link)) return toast("El enlace debe empezar por https://");
  if(!user) return askLogin(null);
  const c=country(d.country), iso=isoOf(c[1]), minor=wasMinor;
  const {data,error}=await sb.from("players").insert({name:d.name,country_iso:iso,sport:d.sport,bio:d.bio,link:d.link,
    lat:+d.lat,lng:+d.lng,minor,guardian_email:minor?d.guardian:null,consent:minor}).select("id").single();
  if(error) return toast("No se pudo guardar: "+error.message);
  known.add(data.id);
  const p={id:data.id,name:d.name,country:d.country,flag:c[1],sport:d.sport,bio:d.bio,link:minor?"":d.link,lat:+d.lat,lng:+d.lng,minor};
  players.push(p); count(); $("#register").close(); toast(`${p.name} ya está en el mapa`);
  if(globe){ addPerson(p); stopRotation(); globe.pointOfView({lat:p.lat,lng:p.lng,altitude:1.6},1800); }
},true);

/* --- Mensajes: quedan guardados para su destinatario --- */
$("#messageForm").onsubmit=async e=>{
  e.preventDefault(); const f=new FormData(e.target);
  if(!selected?.id) return toast("Este jugador aún no puede recibir mensajes");
  const {error}=await sb.from("messages").insert({player_id:selected.id,subject:f.get("subject"),body:f.get("body")});
  if(error) return toast("No se pudo enviar: "+error.message);
  e.target.reset(); $("#message").close(); toast(`Mensaje enviado a ${selected.name}`);
};

/* --- Textos nuevos y traducciones --- */
ROWS.push(...`Continuar con Google|Continue with Google|Continuar com Google|Continuer avec Google|Weiter mit Google|使用Google继续|Googleで続ける|المتابعة باستخدام Google
Salir|Sign out|Sair|Déconnexion|Abmelden|退出|ログアウト|خروج`.split("\n").map(l=>l.split("|")));
{ const seen=new Set(texts.map(t=>t[0])), tw=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  for(let n;(n=tw.nextNode());){ const k=n.textContent.trim(); if(!seen.has(n)&&ROWS.some(r=>r[0]===k)) texts.push([n,k,n.textContent]); } }
