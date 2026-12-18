"use strict";
/* ===== Conexión con Supabase (la clave "publishable" es pública por diseño) ===== */
const SUPABASE_URL="https://dmehelxwfzdhkcvebquo.supabase.co";
/* Formspree (o similar) para recibir las solicitudes de publicidad en tu Gmail SIN mostrarlo en la página.
   Crea un formulario con tu correo y pega aquí su dirección, por ejemplo: "https://formspree.io/f/abcdwxyz" */
const AD_ENDPOINT="";
const SUPABASE_KEY="sb_publishable_ILzTJUDJ56BX8MXZH2paBA_NT2vxRrT";
const sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);

/* --- Jugadores compartidos: se cargan al entrar y cada 30 segundos --- */
const known=new Set();
const fromRow=r=>({id:r.id,name:r.name,country:esNames.of(r.country_iso),flag:flagOf(r.country_iso),sport:r.sport,gender:r.gender,bio:r.bio,link:r.link||"",lat:r.lat,lng:r.lng,minor:r.minor});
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
  session=user?user.name:null; $("#logout").hidden=!user; $("#who").textContent=user?"👤 "+user.name:"";
}
$("#brand").insertAdjacentHTML("beforeend",'<small id="who"></small>');
$("#opts").insertAdjacentHTML("afterbegin",'<button id="logout" hidden>Salir</button>');
$("#logout").onclick=()=>sb.auth.signOut();
sb.auth.getSession().then(({data})=>setUser(data.session));
sb.auth.onAuthStateChange((_e,s)=>setUser(s));
$("#login small").hidden=true; $("#gmsg").textContent="";
$("#gbtn").innerHTML='<button class="primary" id="gLogin">Continuar con Google</button>';
$("#gLogin").onclick=async()=>{
  const {error}=await sb.auth.signInWithOAuth({provider:"google",options:{redirectTo:location.origin+location.pathname}});
  if(error) toast("No se pudo iniciar sesión: "+error.message);
};

/* --- Inicio de sesión normal: correo y contraseña --- */
$("#loginForm").innerHTML=`<label>Tu nombre<input name="user" maxlength="50" autocomplete="name"></label>
<label>Tu correo<input type="email" name="email" required autocomplete="email"></label>
<label>Contraseña<input type="password" name="pass" required minlength="6" autocomplete="current-password"></label>
<button class="primary full">Entrar</button><button type="button" class="full" id="signup">Crear cuenta</button>`;
$("#loginForm").onsubmit=async e=>{
  e.preventDefault(); const d=new FormData(e.target);
  const {error}=await sb.auth.signInWithPassword({email:d.get("email"),password:d.get("pass")});
  if(error) return toast("No se pudo entrar: "+error.message);
  e.target.reset(); afterLogin();
};
$("#signup").onclick=async()=>{
  const f=$("#loginForm"); if(!f.reportValidity()) return; const d=new FormData(f);
  const {data,error}=await sb.auth.signUp({email:d.get("email"),password:d.get("pass"),
    options:{data:{full_name:d.get("user")||String(d.get("email")).split("@")[0]},emailRedirectTo:location.origin+location.pathname}});
  if(error) return toast("No se pudo crear la cuenta: "+error.message);
  f.reset(); if(data.session) afterLogin(); else toast("Revisa tu correo para confirmar la cuenta");
};

/* --- Solicitudes de publicidad: se guardan en privado y se envían a tu correo --- */
{ const f=$("#adForm form"); ["company","email","link"].forEach((n,i)=>f.elements[i].name=n);
  f.querySelector("button.primary").insertAdjacentHTML("beforebegin",'<label>Mensaje<textarea name="message" rows="3" maxlength="600"></textarea></label>');
  $("#adForm .muted").textContent="Cuéntanos qué quieres anunciar y te escribiremos.";
  f.onsubmit=async e=>{
    e.preventDefault(); const d=Object.fromEntries(new FormData(f));
    const {error}=await sb.from("ad_requests").insert({company:d.company,email:d.email,link:d.link,message:d.message||null});
    let ok=!error;
    if(AD_ENDPOINT){ try{ const r=await fetch(AD_ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},
      body:JSON.stringify({empresa:d.company,correo:d.email,enlace:d.link,mensaje:d.message})}); ok=ok||r.ok; }catch{} }
    if(!ok) return toast("No se pudo enviar la solicitud, inténtalo más tarde");
    f.reset(); $("#adForm").close(); toast("¡Solicitud enviada! Te escribiremos pronto");
  };
}

/* --- Registrar un jugador: se guarda en la base de datos --- */
document.addEventListener("submit",async e=>{
  if(e.target!==form) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const d=Object.fromEntries(new FormData(form));
  if(!/^https?:\/\//i.test(d.link)) return toast("El enlace debe empezar por https://");
  if(!user) return askLogin(null);
  const c=country(d.country), iso=isoOf(c[1]), minor=wasMinor;
  const {data,error}=await sb.from("players").insert({name:d.name,country_iso:iso,sport:d.sport,bio:d.bio,link:d.link,gender:d.gender,
    lat:+d.lat,lng:+d.lng,minor,guardian_email:minor?d.guardian:null,consent:minor}).select("id").single();
  if(error) return toast("No se pudo guardar: "+error.message);
  known.add(data.id);
  const p={id:data.id,name:d.name,country:d.country,flag:c[1],sport:d.sport,gender:d.gender,bio:d.bio,link:minor?"":d.link,lat:+d.lat,lng:+d.lng,minor};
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
Salir|Sign out|Sair|Déconnexion|Abmelden|退出|ログアウト|خروج
Contraseña|Password|Senha|Mot de passe|Passwort|密码|パスワード|كلمة المرور
Crear cuenta|Create account|Criar conta|Créer un compte|Konto erstellen|创建账号|アカウント作成|إنشاء حساب
Género|Gender|Gênero|Genre|Geschlecht|性别|性別|الجنس
Masculino|Male|Masculino|Masculin|Männlich|男|男性|ذكر
Femenino|Female|Feminino|Féminin|Weiblich|女|女性|أنثى
Cuéntanos qué quieres anunciar y te escribiremos.|Tell us what you want to advertise and we will contact you.|Conte o que quer anunciar e entraremos em contato.|Dis-nous ce que tu veux annoncer et nous te répondrons.|Sag uns, was du bewerben möchtest, wir melden uns.|告诉我们您想推广什么，我们会联系您。|宣伝したい内容をお知らせください。ご連絡します。|أخبرنا بما تريد الإعلان عنه وسنتواصل معك.`.split("\n").map(l=>l.split("|")));
{ const seen=new Set(texts.map(t=>t[0])), tw=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  for(let n;(n=tw.nextNode());){ const k=n.textContent.trim(); if(!seen.has(n)&&ROWS.some(r=>r[0]===k)) texts.push([n,k,n.textContent]); } }
