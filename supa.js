"use strict";
/* ===== Conexión con Supabase (la clave "publishable" es pública por diseño) ===== */
const SUPABASE_URL="https://dmehelxwfzdhkcvebquo.supabase.co";
/* Formspree (o similar) para recibir las solicitudes de publicidad en tu Gmail SIN mostrarlo en la página.
   Crea un formulario con tu correo y pega aquí su dirección, por ejemplo: "https://formspree.io/f/abcdwxyz" */
const AD_ENDPOINT="https://formspree.io/f/xyejdbpl";
/* Cloudflare Turnstile (gratis): comprueba que quien crea la cuenta no es un robot.
   Pega aquí la "Site key" (la pública). Vacío = sin verificación. */
const TURNSTILE_SITE_KEY="0x4AAAAAAG2lOzHmXThiB5Bg";
const TERMS_VERSION="2026-12";
const SUPABASE_KEY="sb_publishable_ILzTJUDJ56BX8MXZH2paBA_NT2vxRrT";
const sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);

/* --- Turnstile (se carga una sola vez) --- */
let tsQueue=null;
function withTurnstile(ok,fail){
  if(window.turnstile) return ok();
  if(!tsQueue){ tsQueue=[]; const t=document.createElement("script"); t.async=true;
    t.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    t.onload=()=>tsQueue.forEach(f=>f()); t.onerror=()=>{ tsQueue.fails.forEach(f=>f()); }; tsQueue.fails=[]; document.head.append(t); }
  tsQueue.push(ok); if(fail) tsQueue.fails.push(fail);
}
/* --- Puerta anti-robot al entrar (cámbiala a false para quitarla) ---
   OJO: esta comprobación es de la página; la protección real del registro está en Supabase. */
const GATE=true;
if(TURNSTILE_SITE_KEY&&GATE&&!sessionStorage.getItem("human")){
  $("#welcome").close();
  document.body.insertAdjacentHTML("beforeend",'<dialog id="gate" style="text-align:center;width:min(360px,92vw)"><img src="logo.png" alt="MasMPV" style="height:60px"><p style="margin:12px 0">Verificando que eres una persona…</p><div id="gateBox" style="display:flex;justify-content:center;min-height:65px"></div><p class="muted" id="gateMsg"></p></dialog>');
  const g=$("#gate"); g.addEventListener("cancel",e=>e.preventDefault()); g.showModal();
  withTurnstile(()=>turnstile.render("#gateBox",{sitekey:TURNSTILE_SITE_KEY,theme:"dark",
    callback:()=>{ sessionStorage.setItem("human","1"); g.close(); g.remove(); open("#welcome"); },
    "error-callback":()=>$("#gateMsg").textContent="No se pudo verificar. Recarga la página."}),
    ()=>$("#gateMsg").textContent="No se pudo cargar la verificación. Desactiva bloqueadores y recarga.");
}

/* --- Jugadores compartidos: se cargan al entrar y cada 30 segundos --- */
const known=new Set();
const fromRow=r=>({id:r.id,name:r.name,country:esNames.of(r.country_iso),flag:flagOf(r.country_iso),sport:r.sport,gender:r.gender,bio:r.bio,link:r.link||"",lat:r.lat,lng:r.lng,minor:r.minor});
async function loadPlayers(){
  const {data,error}=await sb.from("players_public").select("*").order("created_at");
  if(error) return console.info("No se pudo cargar:",error.message);
  for(const r of data) if(!known.has(r.id)){ known.add(r.id); const p=fromRow(r); players.push(p); if(globe) addPerson(p); }
  count();
}
async function loadDonations(){
  const {data,error}=await sb.from("active_donations").select("expires_at");
  if(error||!data) return;
  meteorUntil=data.reduce((m,r)=>Math.max(m,new Date(r.expires_at).getTime()),0);   // el meteorito dura hasta que venza la última donación
}
loadPlayers(); loadDonations(); setInterval(()=>{ loadPlayers(); loadDonations(); },30000);
$("#support .muted").insertAdjacentHTML("afterend",'<p class="muted" style="font-size:12px;margin-top:8px">☄️ Cuando se confirme tu donación, aparecerá un meteorito en el mundo durante una hora.</p>');

/* --- Sesión real con Google (Supabase) --- */
function setUser(s){
  const m=s?.user.user_metadata||{};
  user=s?{name:m.full_name||m.name||s.user.email,email:s.user.email,google:true}:null;
  session=user?user.name:null; $("#logout").hidden=!user; $("#who").textContent=user?"👤 "+user.name:"";
}
$("#brand").insertAdjacentHTML("beforeend",'<small id="who"></small>');
let mine=null;
const baseSetUser=setUser; setUser=s=>{ baseSetUser(s); loadMine(); };
function label(el,key){ el.textContent=T(key); texts.push([el.firstChild,key,key]); }
const setCreateLabel=()=>label($("#create"),mine?"✏️ Editar mi jugador":"+ Crear tu jugador");
async function loadMine(){
  if(!user){ mine=null; return setCreateLabel(); }
  const {data}=await sb.from("players").select("*").maybeSingle();   // por las reglas, solo devuelve el tuyo
  mine=data||null; setCreateLabel();
}
const regTitle=$("#register h2"), regBtn=form.querySelector("button.primary");
function openNew(){
  form.reset(); form.dataset.mode=""; form.elements.country.value="Colombia"; fillCoords(); $("#guardian").hidden=true;
  form.elements.birth.closest("label").hidden=false; form.elements.birth.required=true;
  form.elements.email.value=user?.email||""; form.elements.email.readOnly=!!user?.google;
  label(regTitle,"Crea tu jugador"); label(regBtn,"Publicar mi jugador"); open("#register");
}
function openEdit(){
  form.reset(); form.dataset.mode="edit"; const f=form.elements;
  f["name"].value=mine.name; f.country.value=esNames.of(mine.country_iso); f.sport.value=mine.sport; f.gender.value=mine.gender||"m";
  f.bio.value=mine.bio; f.link.value=mine.link; f.lat.value=mine.lat; f.lng.value=mine.lng; f.email.value=user?.email||"";
  f.terms.checked=true; f.birth.required=false; f.birth.closest("label").hidden=true; $("#guardian").hidden=true;
  f.guardian.required=f.consent.required=false;
  label(regTitle,"Edita tu jugador"); label(regBtn,"Guardar cambios"); open("#register");
}
$("#create").onclick=()=>{ const go=async()=>{ await loadMine(); mine?openEdit():openNew(); }; session?go():askLogin(go); };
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
if(TURNSTILE_SITE_KEY) withTurnstile(()=>{ captchaId=turnstile.render("#captcha",{sitekey:TURNSTILE_SITE_KEY,theme:"dark",callback:k=>captchaToken=k,"expired-callback":()=>captchaToken=null}); });
const needCaptcha=()=>{ if(TURNSTILE_SITE_KEY&&!captchaToken){ toast("Confirma que no eres un robot"); return true; } };
const resetCaptcha=()=>{ captchaToken=null; if(captchaId!==null) try{ turnstile.reset(captchaId); }catch{} };

$("#loginForm").onsubmit=async e=>{
  e.preventDefault(); if(needCaptcha()) return; const d=new FormData(e.target);
  const {error}=await sb.auth.signInWithPassword({email:d.get("email"),password:d.get("pass"),options:{captchaToken:captchaToken||undefined}});
  resetCaptcha();
  if(error) return toast(/not confirmed/i.test(error.message)?"Aún no confirmaste tu correo. Revisa tu bandeja y Spam, o pulsa «Reenviar confirmación».":"No se pudo entrar: "+error.message);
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
  if(form.dataset.mode==="edit"&&mine){
    const c=country(d.country), iso=isoOf(c[1]);
    const upd={name:d.name,country_iso:iso,sport:d.sport,bio:d.bio,link:d.link,lat:+d.lat,lng:+d.lng,gender:d.gender};
    const {error}=await sb.from("players").update(upd).eq("id",mine.id);
    if(error) return toast("No se pudo guardar: "+error.message);
    Object.assign(mine,upd);
    const p=players.find(x=>x.id===mine.id);
    if(p){ Object.assign(p,{name:d.name,country:d.country,flag:c[1],sport:d.sport,gender:d.gender,bio:d.bio,link:mine.minor?"":d.link,lat:+d.lat,lng:+d.lng}); p.home=null;
      const i=walkers.findIndex(w=>w.p===p); if(i>=0){ globe.scene().remove(walkers[i].g); walkers.splice(i,1); } addPerson(p); }
    $("#register").close(); return toast("Cambios guardados");
  }
  const c=country(d.country), iso=isoOf(c[1]), minor=wasMinor;
  const {data,error}=await sb.from("players").insert({name:d.name,country_iso:iso,sport:d.sport,bio:d.bio,link:d.link,gender:d.gender,terms_version:TERMS_VERSION,
    lat:+d.lat,lng:+d.lng,minor,guardian_email:minor?d.guardian:null,consent:minor}).select("id").single();
  if(error){ if(error.code==="23505"){ loadMine(); return toast("Ya tienes un jugador: usa «Editar mi jugador»"); } return toast("No se pudo guardar: "+error.message); }
  mine={id:data.id,minor,name:d.name,country_iso:iso,sport:d.sport,gender:d.gender,bio:d.bio,link:d.link,lat:+d.lat,lng:+d.lng}; setCreateLabel();
  if(minor){ $("#register").close(); return toast("Enviamos un correo a tu acudiente. Tu perfil se publicará cuando lo confirme."); }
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

/* --- Aviso: al escribir, tu correo se comparte para que puedan responderte --- */
$("#messageForm").insertAdjacentHTML("afterbegin",'<p class="muted" style="margin-top:10px;font-size:12px">Tu correo se compartirá con el deportista (o con su acudiente) para que pueda responderte.</p>');

/* --- Textos nuevos y traducciones --- */
ROWS.push(...`Continuar con Google|Continue with Google|Continuar com Google|Continuer avec Google|Weiter mit Google|使用Google继续|Googleで続ける|المتابعة باستخدام Google
Acepto los|I accept the|Aceito os|J'accepte les|Ich akzeptiere die|我同意|同意します：|أوافق على
Términos y Política de privacidad|Terms and Privacy Policy|Termos e Política de Privacidade|Conditions et Politique de confidentialité|Nutzungsbedingungen und Datenschutz|条款和隐私政策|利用規約とプライバシーポリシー|الشروط وسياسة الخصوصية
Entendido|Got it|Entendi|Compris|Verstanden|明白了|了解|فهمت
Tu correo se compartirá con el deportista (o con su acudiente) para que pueda responderte.|Your email will be shared with the athlete (or their guardian) so they can reply.|Seu e-mail será compartilhado com o atleta (ou responsável) para que possa responder.|Ton e-mail sera partagé avec le sportif (ou son tuteur) pour qu'il puisse répondre.|Deine E-Mail wird mit dem Sportler (oder Erziehungsberechtigten) geteilt, damit er antworten kann.|您的邮箱将分享给运动员（或其监护人）以便回复。|返信できるよう、あなたのメールは選手（または保護者）に共有されます。|سيتم مشاركة بريدك مع الرياضي (أو ولي أمره) ليتمكن من الرد.
✏️ Editar mi jugador|✏️ Edit my player|✏️ Editar meu jogador|✏️ Modifier mon joueur|✏️ Meinen Spieler bearbeiten|✏️ 编辑我的球员|✏️ 選手を編集|✏️ تعديل لاعبي
Edita tu jugador|Edit your player|Edite seu jogador|Modifie ton joueur|Spieler bearbeiten|编辑你的球员|選手を編集|عدّل لاعبك
Guardar cambios|Save changes|Salvar alterações|Enregistrer|Änderungen speichern|保存更改|変更を保存|حفظ التغييرات
☄️ Cuando se confirme tu donación, aparecerá un meteorito en el mundo durante una hora.|☄️ Once your donation is confirmed, a meteor will appear over the world for one hour.|☄️ Quando sua doação for confirmada, um meteoro aparecerá no mundo por uma hora.|☄️ Une fois ton don confirmé, une météorite apparaîtra sur le monde pendant une heure.|☄️ Sobald deine Spende bestätigt ist, erscheint eine Stunde lang ein Meteor.|☄️ 捐赠确认后，世界上会出现一颗流星，持续一小时。|☄️ 寄付が確認されると、1時間流れ星が現れます。|☄️ عند تأكيد تبرعك سيظهر نيزك في العالم لمدة ساعة.
Salir|Sign out|Sair|Déconnexion|Abmelden|退出|ログアウト|خروج
Contraseña|Password|Senha|Mot de passe|Passwort|密码|パスワード|كلمة المرور
Crear cuenta|Create account|Criar conta|Créer un compte|Konto erstellen|创建账号|アカウント作成|إنشاء حساب
Género|Gender|Gênero|Genre|Geschlecht|性别|性別|الجنس
Masculino|Male|Masculino|Masculin|Männlich|男|男性|ذكر
Femenino|Female|Feminino|Féminin|Weiblich|女|女性|أنثى
Cuéntanos qué quieres anunciar y te escribiremos.|Tell us what you want to advertise and we will contact you.|Conte o que quer anunciar e entraremos em contato.|Dis-nous ce que tu veux annoncer et nous te répondrons.|Sag uns, was du bewerben möchtest, wir melden uns.|告诉我们您想推广什么，我们会联系您。|宣伝したい内容をお知らせください。ご連絡します。|أخبرنا بما تريد الإعلان عنه وسنتواصل معك.`.split("\n").map(l=>l.split("|")));
{ const seen=new Set(texts.map(t=>t[0])), tw=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  for(let n;(n=tw.nextNode());){ const k=n.textContent.trim(); if(!seen.has(n)&&ROWS.some(r=>r[0]===k)) texts.push([n,k,n.textContent]); } }
