"use strict";
/* ===== Cuentas con CÓDIGO de 6 números: crear cuenta y recuperar contraseña ===== */
window.__otpFlow=false;
const SECS=60, lastSend={};
const waitLeft=k=>Math.max(0,Math.ceil((SECS*1000-(Date.now()-(lastSend[k]||0)))/1000));

/* Verificación anti-robot propia de cada paso */
function makeCaptcha(sel){
  let tok=null,id=null,started=false;
  return {
    init(){ if(!TURNSTILE_SITE_KEY||started) return; started=true;
      withTurnstile(()=>{ id=turnstile.render(sel,{sitekey:TURNSTILE_SITE_KEY,theme:"dark",callback:k=>tok=k,"expired-callback":()=>tok=null}); }); },
    token:()=>tok||undefined,
    missing(){ if(TURNSTILE_SITE_KEY&&!tok){ toast("Confirma que no eres un robot"); return true; } return false; },
    reset(){ tok=null; if(id!==null) try{ turnstile.reset(id); }catch{} }
  };
}

/* --- El inicio de sesión queda simple: correo, contraseña y dos enlaces --- */
const lf=$("#loginForm");
lf.elements.user.closest("label").remove(); lf.elements.terms.closest("label").remove();
lf.querySelector("#signup").remove();
$("#resendConf").previousElementSibling.remove(); $("#resendConf").remove();
$("#forgot").insertAdjacentHTML("afterend",' <span class="muted">·</span> <a href="#" class="link" id="goSignup" style="display:inline-block;margin-top:8px;font-size:13px">Crear cuenta</a>');

document.body.insertAdjacentHTML("beforeend",`
<dialog id="dlgSignup"><button class="x" aria-label="Cerrar">✕</button><h2>Crear cuenta</h2>
  <form id="suForm"><label>Tu nombre<input name="name" maxlength="50" required autocomplete="name"></label>
    <label>Tu correo<input type="email" name="email" required autocomplete="email"></label>
    <label>Contraseña<input type="password" name="pass" required minlength="8" autocomplete="new-password"></label>
    <label style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" name="terms" required style="width:auto;margin-top:3px"><span>Acepto los <a href="#" class="link" data-terms>Términos y Política de privacidad</a></span></label>
    <div id="suCap1" style="margin-top:10px"></div><button class="primary full">Crear cuenta</button></form>
  <form id="suCodeForm" hidden><p class="muted" id="suInfo" style="margin-top:8px"></p>
    <label>Código de 6 números<input name="code" class="otp" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" required></label>
    <button class="primary full">Confirmar</button>
    <div style="display:flex;justify-content:space-between;margin-top:12px"><a href="#" class="link" id="suResend">Reenviar código</a><a href="#" class="link" id="suBack">Volver</a></div>
    <div id="suCap2" style="margin-top:10px"></div></form></dialog>
<dialog id="dlgRec"><button class="x" aria-label="Cerrar">✕</button><h2>Recuperar contraseña</h2>
  <form id="rcForm"><label>Tu correo<input type="email" name="email" required autocomplete="email"></label>
    <div id="rcCap1" style="margin-top:10px"></div><button class="primary full">Enviar código</button></form>
  <form id="rcCodeForm" hidden><p class="muted" id="rcInfo" style="margin-top:8px"></p>
    <label>Código de 6 números<input name="code" class="otp" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" required></label>
    <label>Nueva contraseña<input type="password" name="pass" required minlength="8" autocomplete="new-password"></label>
    <button class="primary full">Cambiar contraseña</button>
    <div style="display:flex;justify-content:space-between;margin-top:12px"><a href="#" class="link" id="rcResend">Reenviar código</a><a href="#" class="link" id="rcBack">Volver</a></div>
    <div id="rcCap2" style="margin-top:10px"></div></form></dialog>`);
document.head.insertAdjacentHTML("beforeend",'<style>.otp{font-size:26px;letter-spacing:.5em;text-align:center}</style>');
document.querySelectorAll("#dlgSignup .x,#dlgRec .x").forEach(b=>b.onclick=()=>b.closest("dialog").close());
const su=[makeCaptcha("#suCap1"),makeCaptcha("#suCap2")], rc=[makeCaptcha("#rcCap1"),makeCaptcha("#rcCap2")];
let suEmail="", rcEmail="";
const bad=m=>toast(m);

/* ===== Crear cuenta ===== */
function suStep(n,email){
  $("#suForm").hidden=n!==1; $("#suCodeForm").hidden=n!==2;
  if(n===2){ suEmail=email; $("#suInfo").textContent=T("Te enviamos un código de 6 números a")+" "+email; su[1].init(); $("#suCodeForm [name=code]").focus(); }
  else su[0].init();
}
$("#goSignup").onclick=e=>{ e.preventDefault(); const mail=lf.elements.email.value.trim(); open("#dlgSignup"); suStep(1); if(mail) $("#suForm [name=email]").value=mail; };
$("#suForm").onsubmit=async e=>{
  e.preventDefault(); if(su[0].missing()) return; const d=new FormData(e.target), email=String(d.get("email")).trim();
  const {data,error}=await sb.auth.signUp({email,password:d.get("pass"),options:{data:{full_name:d.get("name")},captchaToken:su[0].token()}});
  su[0].reset();
  if(error) return bad("No se pudo crear la cuenta: "+error.message);
  lastSend.su=Date.now();
  if(data.session){ $("#dlgSignup").close(); return afterLogin(); }     // si la confirmación está apagada, entra directo
  suStep(2,email); toast("Te enviamos el código. Revisa también Spam.");
};
$("#suCodeForm").onsubmit=async e=>{
  e.preventDefault();
  const {error}=await sb.auth.verifyOtp({email:suEmail,token:String(new FormData(e.target).get("code")).trim(),type:"signup"});
  if(error) return bad("Código incorrecto o vencido. Revísalo o pide uno nuevo.");
  e.target.reset(); $("#dlgSignup").close(); toast("¡Cuenta confirmada! Ya iniciaste sesión."); afterLogin();
};
$("#suResend").onclick=async e=>{
  e.preventDefault(); const w=waitLeft("su"); if(w) return bad(`Espera ${w} segundos para pedir otro código`);
  if(su[1].missing()) return;
  const {error}=await sb.auth.resend({type:"signup",email:suEmail,options:{captchaToken:su[1].token()}});
  su[1].reset(); if(!error) lastSend.su=Date.now();
  bad(error?"No se pudo reenviar: "+error.message:"Te enviamos un código nuevo");
};
$("#suBack").onclick=e=>{ e.preventDefault(); suStep(1); };

/* Si alguien intenta entrar sin haber confirmado, se le pide el código */
lf.onsubmit=async e=>{
  e.preventDefault(); if(needCaptcha()) return; const d=new FormData(e.target);
  const {error}=await sb.auth.signInWithPassword({email:d.get("email"),password:d.get("pass"),options:{captchaToken:captchaToken||undefined}});
  resetCaptcha();
  if(error){
    if(/not confirmed/i.test(error.message)){ const m=String(d.get("email")).trim(); open("#dlgSignup"); suStep(2,m); return bad("Aún no confirmaste tu correo. Pide un código nuevo con «Reenviar código»."); }
    return bad("No se pudo entrar: "+error.message);
  }
  e.target.reset(); afterLogin();
};

/* ===== Olvidé mi contraseña ===== */
function rcStep(n,email){
  $("#rcForm").hidden=n!==1; $("#rcCodeForm").hidden=n!==2;
  if(n===2){ rcEmail=email; $("#rcInfo").textContent=T("Te enviamos un código de 6 números a")+" "+email; rc[1].init(); $("#rcCodeForm [name=code]").focus(); }
  else rc[0].init();
}
$("#forgot").onclick=e=>{ e.preventDefault(); const mail=lf.elements.email.value.trim(); open("#dlgRec"); rcStep(1); if(mail) $("#rcForm [name=email]").value=mail; };
$("#rcForm").onsubmit=async e=>{
  e.preventDefault(); if(rc[0].missing()) return; const email=String(new FormData(e.target).get("email")).trim();
  const {error}=await sb.auth.resetPasswordForEmail(email,{captchaToken:rc[0].token()});
  rc[0].reset(); if(error) return bad("No se pudo enviar: "+error.message);
  lastSend.rc=Date.now(); rcStep(2,email); toast("Si el correo existe, te enviamos un código. Revisa también Spam.");
};
$("#rcCodeForm").onsubmit=async e=>{
  e.preventDefault(); const d=new FormData(e.target); window.__otpFlow=true;
  const v=await sb.auth.verifyOtp({email:rcEmail,token:String(d.get("code")).trim(),type:"recovery"});
  if(v.error){ window.__otpFlow=false; return bad("Código incorrecto o vencido. Revísalo o pide uno nuevo."); }
  const u=await sb.auth.updateUser({password:d.get("pass")});
  setTimeout(()=>window.__otpFlow=false,1500);
  if(u.error) return bad("No se pudo cambiar la contraseña: "+u.error.message);
  e.target.reset(); $("#dlgRec").close(); toast("Contraseña cambiada. Ya iniciaste sesión.");
};
$("#rcResend").onclick=async e=>{
  e.preventDefault(); const w=waitLeft("rc"); if(w) return bad(`Espera ${w} segundos para pedir otro código`);
  if(rc[1].missing()) return;
  const {error}=await sb.auth.resetPasswordForEmail(rcEmail,{captchaToken:rc[1].token()});
  rc[1].reset(); if(!error) lastSend.rc=Date.now();
  bad(error?"No se pudo reenviar: "+error.message:"Te enviamos un código nuevo");
};
$("#rcBack").onclick=e=>{ e.preventDefault(); rcStep(1); };

/* --- Traducciones (es, en, pt, fr; el resto ve el texto en español) --- */
ROWS.push(...`Te enviamos un código de 6 números a|We sent a 6-digit code to|Enviamos um código de 6 dígitos para|Nous avons envoyé un code à 6 chiffres à
Código de 6 números|6-digit code|Código de 6 dígitos|Code à 6 chiffres
Confirmar|Confirm|Confirmar|Confirmer
Reenviar código|Resend code|Reenviar código|Renvoyer le code
Volver|Back|Voltar|Retour
Recuperar contraseña|Reset password|Recuperar senha|Récupérer le mot de passe
Enviar código|Send code|Enviar código|Envoyer le code
Cambiar contraseña|Change password|Alterar senha|Changer le mot de passe`.split("\n").map(l=>l.split("|")));
{ const seen=new Set(texts.map(t=>t[0])), tw=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  for(let n;(n=tw.nextNode());){ const k=n.textContent.trim(); if(!seen.has(n)&&ROWS.some(r=>r[0]===k)) texts.push([n,k,n.textContent]); } }
