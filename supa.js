"use strict";
/* ===== Conexión con Supabase (la clave "publishable" es pública por diseño) ===== */
const SUPABASE_URL="https://dmehelxwfzdhkcvebquo.supabase.co";
/* Formspree (o similar) para recibir las solicitudes de publicidad en tu Gmail SIN mostrarlo en la página.
   Crea un formulario con tu correo y pega aquí su dirección, por ejemplo: "https://formspree.io/f/abcdwxyz" */
const AD_ENDPOINT="";
/* Cloudflare Turnstile (gratis): comprueba que quien crea la cuenta no es un robot.
   Pega aquí la "Site key" (la pública). Vacío = sin verificación. */
const TURNSTILE_SITE_KEY="0x4AAAAAAG2lOzHmXThiB5Bg";
const TERMS_VERSION="2026-12";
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
<label style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" name="terms" style="width:auto;margin-top:3px"><span>Acepto los <a href="#" class="link" data-terms>Términos y Política de privacidad</a></span></label>
<div id="captcha" style="margin-top:10px"></div>
<button class="primary full">Entrar</button><button type="button" class="full" id="signup">Crear cuenta</button>`;

/* --- Verificación anti-robot (Turnstile) --- */
let captchaToken=null, captchaId=null;
if(TURNSTILE_SITE_KEY){
  const t=document.createElement("script"); t.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; t.async=true;
  t.onload=()=>{ captchaId=turnstile.render("#captcha",{sitekey:TURNSTILE_SITE_KEY,theme:"dark",callback:k=>captchaToken=k,"expired-callback":()=>captchaToken=null}); };
  document.head.append(t);
}
const needCaptcha=()=>{ if(TURNSTILE_SITE_KEY&&!captchaToken){ toast("Confirma que no eres un robot"); return true; } };
const resetCaptcha=()=>{ captchaToken=null; if(captchaId!==null) try{ turnstile.reset(captchaId); }catch{} };

$("#loginForm").onsubmit=async e=>{
  e.preventDefault(); if(needCaptcha()) return; const d=new FormData(e.target);
  const {error}=await sb.auth.signInWithPassword({email:d.get("email"),password:d.get("pass"),options:{captchaToken:captchaToken||undefined}});
  resetCaptcha();
  if(error) return toast("No se pudo entrar: "+error.message);
  e.target.reset(); afterLogin();
};
$("#signup").onclick=async()=>{
  const f=$("#loginForm"); if(!f.reportValidity()) return; const d=new FormData(f);
  if(!f.elements.terms.checked) return toast("Debes aceptar los términos para crear la cuenta");
  if(needCaptcha()) return;
  const {data,error}=await sb.auth.signUp({email:d.get("email"),password:d.get("pass"),
    options:{data:{full_name:d.get("user")||String(d.get("email")).split("@")[0]},emailRedirectTo:location.origin+location.pathname,captchaToken:captchaToken||undefined}});
  resetCaptcha();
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

/* --- Términos y privacidad --- */
document.body.insertAdjacentHTML("beforeend",`<dialog id="terms"><button class="x" aria-label="Cerrar">✕</button>
<h2>Términos y Política de privacidad</h2>
<div style="font-size:13px;line-height:1.55;color:var(--muted)">
<p><b style="color:#fff">Qué datos guardamos.</b> Nombre, país, deporte, referencias, enlace a tu red social y tu correo. Tu correo es privado: nunca se muestra en la página.</p>
<p style="margin-top:8px"><b style="color:#fff">Qué es público.</b> Tu nombre, país, deporte y referencias aparecen en el mapa. El enlace a tu red social también, salvo si eres menor de edad.</p>
<p style="margin-top:8px"><b style="color:#fff">Menores de edad.</b> Se puede participar desde los 13 años y, si eres menor de 18, con autorización de tu acudiente. Del perfil de un menor no se muestra el enlace a redes sociales y los mensajes se dirigen a su acudiente. No guardamos tu fecha de nacimiento.</p>
<p style="margin-top:8px"><b style="color:#fff">Tu acudiente</b> declara que es el representante legal del menor, que autoriza publicar su perfil con estos datos y que puede pedir en cualquier momento que se oculte o se elimine.</p>
<p style="margin-top:8px"><b style="color:#fff">Mensajes.</b> Quienes inician sesión pueden escribirte a través de la plataforma, sin ver tu correo. Está prohibido el acoso, el contenido sexual y la suplantación; los perfiles que lo incumplan se ocultan.</p>
<p style="margin-top:8px"><b style="color:#fff">Tus derechos.</b> Puedes pedir ver, corregir o borrar tus datos, conforme a la ley colombiana de protección de datos personales (Ley 1581 de 2012).</p>
<p style="margin-top:8px"><i>Texto de ejemplo: conviene que un abogado lo revise antes del lanzamiento. Solo está en español.</i></p></div>
<button class="primary full">Entendido</button></dialog>`);
let backTo=null;
document.addEventListener("click",e=>{ const l=e.target.closest("[data-terms]"); if(!l) return; e.preventDefault(); backTo=l.closest("dialog").id; open("#terms"); });
$("#terms").addEventListener("close",()=>{ if(backTo){ const id=backTo; backTo=null; open("#"+id); } });
$("#terms .x").onclick=$("#terms .primary").onclick=()=>$("#terms").close();
form.querySelector("button.primary").insertAdjacentHTML("beforebegin",
  '<label class="wide" style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" name="terms" required style="width:auto;margin-top:3px"><span>Acepto los <a href="#" class="link" data-terms>Términos y Política de privacidad</a></span></label>');

/* --- Registrar un jugador: se guarda en la base de datos --- */
document.addEventListener("submit",async e=>{
  if(e.target!==form) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const d=Object.fromEntries(new FormData(form));
  if(!/^https?:\/\//i.test(d.link)) return toast("El enlace debe empezar por https://");
  if(!user) return askLogin(null);
  const c=country(d.country), iso=isoOf(c[1]), minor=wasMinor;
  const {data,error}=await sb.from("players").insert({name:d.name,country_iso:iso,sport:d.sport,bio:d.bio,link:d.link,gender:d.gender,terms_version:TERMS_VERSION,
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
Acepto los|I accept the|Aceito os|J'accepte les|Ich akzeptiere die|我同意|同意します：|أوافق على
Términos y Política de privacidad|Terms and Privacy Policy|Termos e Política de Privacidade|Conditions et Politique de confidentialité|Nutzungsbedingungen und Datenschutz|条款和隐私政策|利用規約とプライバシーポリシー|الشروط وسياسة الخصوصية
Entendido|Got it|Entendi|Compris|Verstanden|明白了|了解|فهمت
Salir|Sign out|Sair|Déconnexion|Abmelden|退出|ログアウト|خروج
Contraseña|Password|Senha|Mot de passe|Passwort|密码|パスワード|كلمة المرور
Crear cuenta|Create account|Criar conta|Créer un compte|Konto erstellen|创建账号|アカウント作成|إنشاء حساب
Género|Gender|Gênero|Genre|Geschlecht|性别|性別|الجنس
Masculino|Male|Masculino|Masculin|Männlich|男|男性|ذكر
Femenino|Female|Feminino|Féminin|Weiblich|女|女性|أنثى
Cuéntanos qué quieres anunciar y te escribiremos.|Tell us what you want to advertise and we will contact you.|Conte o que quer anunciar e entraremos em contato.|Dis-nous ce que tu veux annoncer et nous te répondrons.|Sag uns, was du bewerben möchtest, wir melden uns.|告诉我们您想推广什么，我们会联系您。|宣伝したい内容をお知らせください。ご連絡します。|أخبرنا بما تريد الإعلان عنه وسنتواصل معك.`.split("\n").map(l=>l.split("|")));
{ const seen=new Set(texts.map(t=>t[0])), tw=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  for(let n;(n=tw.nextNode());){ const k=n.textContent.trim(); if(!seen.has(n)&&ROWS.some(r=>r[0]===k)) texts.push([n,k,n.textContent]); } }
