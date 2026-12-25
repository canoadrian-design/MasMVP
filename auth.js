"use strict";
/* ===== INICIO DE SESIÓN CON GOOGLE Y CONTROL DE EDAD =====
   1) Crea un "ID de cliente de OAuth" (Web) en Google Cloud Console y pégalo aquí.
   2) Añade tu dominio (o http://localhost:8000) como "Origen de JavaScript autorizado".
   Sin ID de cliente la página queda en modo demostración. */
const GOOGLE_CLIENT_ID="";
const MIN_AGE=13;   // edad mínima para registrarse (con acudiente entre 13 y 17)
const ASSET="https://accounts.google.com/gsi/client";

let user=null, pending=null, wasMinor=false;
const afterLogin=()=>{ const f=pending; pending=null; $("#login").close(); if(f) f(); };
const askLogin=next=>{ pending=next; open("#login"); };

/* --- Diálogo de inicio de sesión --- */
$("#login h2").insertAdjacentHTML("afterend",'<div id="gbtn" style="display:flex;justify-content:center;margin:16px 0"></div><p id="gmsg" class="muted" style="text-align:center"></p>');
const useGoogle=GOOGLE_CLIENT_ID&&location.protocol!=="file:";
if(useGoogle){
  $("#loginForm").hidden=true; $("#login small").hidden=true;
  const s=document.createElement("script"); s.src=ASSET; s.async=true;
  s.onload=()=>{
    google.accounts.id.initialize({client_id:GOOGLE_CLIENT_ID,callback:onCredential});
    google.accounts.id.renderButton($("#gbtn"),{theme:"filled_black",size:"large",shape:"pill"});
  };
  document.head.append(s);
}else $("#gmsg").textContent="Modo demostración: falta configurar Google.";
/* OJO: aquí solo se lee el token; en producción el servidor debe verificarlo con Google */
function onCredential(r){
  const b=r.credential.split(".")[1].replace(/-/g,"+").replace(/_/g,"/");
  const j=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b),c=>c.charCodeAt(0))));
  user={name:j.name,email:j.email,google:true}; session=j.name; afterLogin();
}
$("#loginForm").onsubmit=e=>{
  e.preventDefault(); const f=new FormData(e.target);
  user={name:f.get("user"),email:f.get("email")}; session=user.name; e.target.reset(); afterLogin();
};
$("#interest").onclick=()=>session?showMessage():askLogin(showMessage);

/* --- Registro con fecha de nacimiento --- */
const form=$("#registerForm");
form.elements.sport.closest("label").insertAdjacentHTML("beforebegin",`
<label>Fecha de nacimiento<input type="date" name="birth" required min="1920-01-01"></label>
<div id="guardian" hidden>
  <label>Correo del acudiente<input type="email" name="guardian"></label>
  <label style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" name="consent" style="width:auto;margin-top:3px">Mi acudiente autoriza que publique mi perfil</label>
</div>`);
form.elements.birth.max=new Date().toISOString().slice(0,10);
const ageOf=v=>{ const d=new Date(v),n=new Date(); let a=n.getFullYear()-d.getFullYear();
  if(n<new Date(n.getFullYear(),d.getMonth(),d.getDate())) a--; return a; };
form.elements.birth.onchange=()=>{
  const minor=ageOf(form.elements.birth.value)<18;
  $("#guardian").hidden=!minor; form.elements.guardian.required=form.elements.consent.required=minor;
};
$("#create").onclick=()=>{
  const go=()=>{ form.reset(); form.elements.country.value="Colombia"; fillCoords(); $("#guardian").hidden=true;
    form.elements.email.value=user?.email||""; form.elements.email.readOnly=!!user?.google; open("#register"); };
  session?go():askLogin(go);
};
/* Validación antes de que el formulario original lo publique */
document.addEventListener("submit",e=>{
  if(e.target!==form) return;
  if(form.dataset.mode==="edit"){ wasMinor=!!(typeof mine!=="undefined"&&mine&&mine.minor); return; }
  const age=ageOf(form.elements.birth.value); wasMinor=age<18; form.dataset.n=players.length;
  if(!(age>=MIN_AGE&&age<=100)){
    e.preventDefault(); e.stopImmediatePropagation();
    toast(age<MIN_AGE?`Debes tener al menos ${MIN_AGE} años; si eres menor, que se registre tu acudiente`:"Revisa la fecha de nacimiento");
  }
},true);
/* Después de publicarlo, marca si es menor (ya no se guarda su fecha ni el correo del acudiente aquí) */
form.addEventListener("submit",()=>{
  if(players.length>+form.dataset.n) players[players.length-1].minor=wasMinor;
});

/* --- Los menores: sin enlace público; los mensajes van a su acudiente --- */
const profileBase=showProfile;
showProfile=p=>{
  profileBase(p);
  $("#pLink").parentElement.style.display=p.minor?"none":"";
  if(p.minor){ $("#pPlace").textContent+=` · 🛡️ ${T("Menor de edad")}`; }
};
const messageBase=showMessage;
showMessage=()=>{ messageBase(); if(selected&&selected.minor) $("#mTitle").textContent+=" 🛡️"; };

/* --- Traducciones de los textos nuevos --- */
ROWS.push(...`Fecha de nacimiento|Date of birth|Data de nascimento|Date de naissance|Geburtsdatum|出生日期|生年月日|تاريخ الميلاد
Correo del acudiente|Guardian's email|E-mail do responsável|E-mail du tuteur|E-Mail des Erziehungsberechtigten|监护人邮箱|保護者のメール|بريد ولي الأمر
Mi acudiente autoriza que publique mi perfil|My guardian authorizes me to publish my profile|Meu responsável autoriza a publicação do meu perfil|Mon tuteur autorise la publication de mon profil|Mein Erziehungsberechtigter erlaubt die Veröffentlichung|我的监护人同意发布我的资料|保護者がプロフィール公開に同意しています|ولي أمري يوافق على نشر ملفي
Menor de edad|Minor|Menor de idade|Mineur|Minderjährig|未成年|未成年|قاصر
Modo demostración: falta configurar Google.|Demo mode: Google sign-in not configured.|Modo demo: Google não configurado.|Mode démo : Google non configuré.|Demo-Modus: Google nicht eingerichtet.|演示模式：未配置Google。|デモ：Googleは未設定です。|وضع تجريبي: لم يتم إعداد Google.`.split("\n").map(l=>l.split("|")));
{ const seen=new Set(texts.map(t=>t[0])), tw=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  for(let n;(n=tw.nextNode());){ const k=n.textContent.trim(); if(!seen.has(n)&&ROWS.some(r=>r[0]===k)) texts.push([n,k,n.textContent]); } }
