"use strict";
/* ===== Seguridad: reportar, mi cuenta, confirmación del acudiente y contraseña ===== */
document.body.insertAdjacentHTML("beforeend",`
<dialog id="report"><button class="x" aria-label="Cerrar">✕</button><h2>Reportar perfil</h2>
  <form><label>Motivo<select name="reason">
    <option value="Contenido inapropiado">Contenido inapropiado</option><option value="Suplantación de identidad">Suplantación de identidad</option>
    <option value="Menor sin autorización">Menor sin autorización</option><option value="Spam o publicidad">Spam o publicidad</option>
    <option value="Otro motivo">Otro motivo</option></select></label>
    <label>Detalles (opcional)<textarea name="details" rows="3" maxlength="500"></textarea></label>
    <button class="primary full">Enviar reporte</button></form></dialog>
<dialog id="account"><button class="x" aria-label="Cerrar">✕</button><h2>Mi cuenta</h2><p class="muted" id="accMail"></p>
  <div id="accPending" hidden><p style="margin:12px 0">Tu perfil se publicará cuando tu acudiente confirme el correo que le enviamos.</p>
    <label>Correo del acudiente<input type="email" id="accGuardian"></label>
    <button class="full" id="resendG" style="margin-top:10px">Reenviar correo al acudiente</button></div>
  <button class="full danger" id="delPlayer" style="margin-top:16px">Eliminar mi jugador</button>
  <button class="full danger" id="delAccount" style="margin-top:10px">Eliminar mi cuenta y mis datos</button></dialog>
<dialog id="newpass"><button class="x" aria-label="Cerrar">✕</button><h2>Nueva contraseña</h2>
  <form><label>Nueva contraseña<input type="password" name="p" required minlength="8" autocomplete="new-password"></label>
  <button class="primary full">Guardar contraseña</button></form></dialog>
<dialog id="confirmG"><button class="x" aria-label="Cerrar">✕</button><h2 id="cgTitle"></h2><p class="muted" id="cgText"></p>
  <button class="primary full">Entendido</button></dialog>`);
document.head.insertAdjacentHTML("beforeend",'<style>.danger{border-color:#ff1a2b;color:#ff7a85}#who{cursor:pointer;text-decoration:underline dotted}</style>');
document.querySelectorAll("#report .x,#account .x,#newpass .x,#confirmG .x,#confirmG .primary").forEach(b=>b.onclick=()=>b.closest("dialog").close());
const whenReady=f=>{ const t=setInterval(()=>{ if(!document.querySelector("#gate")){ clearInterval(t); f(); } },400); };

/* --- Olvidé mi contraseña --- */
$("#loginForm [name=pass]").closest("label").insertAdjacentHTML("afterend",'<a href="#" class="link" id="forgot" style="display:inline-block;margin-top:8px;font-size:13px">¿Olvidaste tu contraseña?</a>');
$("#forgot").onclick=async e=>{
  e.preventDefault(); const email=$("#loginForm [name=email]").value.trim();
  if(!email) return toast("Escribe tu correo arriba y vuelve a pulsar");
  if(needCaptcha()) return;
  const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname,captchaToken:captchaToken||undefined});
  resetCaptcha();
  toast(error?"No se pudo enviar: "+error.message:"Si el correo existe, te enviamos un enlace para cambiar la contraseña");
};
sb.auth.onAuthStateChange(ev=>{ if(ev==="PASSWORD_RECOVERY"&&!window.__otpFlow) whenReady(()=>open("#newpass")); });
$("#newpass form").onsubmit=async e=>{
  e.preventDefault();
  const {error}=await sb.auth.updateUser({password:new FormData(e.target).get("p")});
  if(error) return toast("No se pudo cambiar: "+error.message);
  e.target.reset(); $("#newpass").close(); toast("Contraseña actualizada");
};

/* --- Reportar un perfil --- */
let reportTarget=null;
$("#interest").insertAdjacentHTML("afterend",'<button type="button" id="reportBtn" style="width:100%;margin-top:10px">🚩 Reportar este perfil</button>');
$("#reportBtn").onclick=()=>{ reportTarget=selected; const go=()=>open("#report"); session?go():askLogin(go); };
$("#report form").onsubmit=async e=>{
  e.preventDefault(); const d=new FormData(e.target);
  const {error}=await sb.from("reports").insert({player_id:reportTarget.id,reason:d.get("reason"),details:d.get("details")||null});
  if(error) return toast(error.code==="23505"?"Ya reportaste este perfil":"No se pudo enviar: "+error.message);
  e.target.reset(); $("#report").close(); toast("Gracias, revisaremos el perfil");
};

/* --- Mi cuenta: eliminar jugador / cuenta y reenviar correo al acudiente --- */
function removeLocal(id){
  const i=players.findIndex(p=>p.id===id); if(i<0) return;
  const w=walkers.findIndex(x=>x.p===players[i]);
  if(w>=0){ globe.scene().remove(walkers[w].g); walkers.splice(w,1); }
  players.splice(i,1); known.delete(id); count();
}
function arm(btn,key,action){           // pide pulsar dos veces para confirmar
  let t=null;
  btn.onclick=()=>{
    if(t){ clearTimeout(t); t=null; btn.firstChild.nodeValue=T(key); return action(); }
    btn.firstChild.nodeValue=T("¿Seguro? Toca otra vez para confirmar");
    t=setTimeout(()=>{ t=null; btn.firstChild.nodeValue=T(key); },5000);
  };
}
$("#who").title="Mi cuenta";
$("#who").onclick=async()=>{
  if(!user) return; await loadMine();
  $("#accMail").textContent=user.email||""; $("#delPlayer").hidden=!mine;
  $("#accPending").hidden=!(mine&&mine.minor&&!mine.guardian_verified); $("#accGuardian").value=mine?.guardian_email||"";
  open("#account");
};
$("#resendG").onclick=async()=>{
  const {data,error}=await sb.rpc("resend_guardian",{new_email:$("#accGuardian").value.trim()||null});
  toast(error?"No se pudo reenviar: "+error.message:data==="espera"?"Espera unos minutos antes de reenviar":data==="enviado"?"Correo reenviado al acudiente":"No hay nada que reenviar");
  if(data==="enviado") loadMine();
};
arm($("#delPlayer"),"Eliminar mi jugador",async()=>{
  const {error}=await sb.from("players").delete().eq("id",mine.id);
  if(error) return toast("No se pudo eliminar: "+error.message);
  removeLocal(mine.id); mine=null; setCreateLabel(); $("#account").close(); toast("Tu jugador fue eliminado");
});
arm($("#delAccount"),"Eliminar mi cuenta y mis datos",async()=>{
  const {error}=await sb.rpc("delete_my_account");
  if(error) return toast("No se pudo eliminar: "+error.message);
  if(mine) removeLocal(mine.id);
  mine=null; $("#account").close(); await sb.auth.signOut({scope:"local"}); toast("Tu cuenta y tus datos fueron eliminados");
});

/* --- El acudiente abre el enlace del correo: ?confirmar=... --- */
{ const tok=new URLSearchParams(location.search).get("confirmar");
  if(tok&&/^[0-9a-f-]{36}$/.test(tok)){
    history.replaceState(null,"",location.pathname+location.hash);
    sb.rpc("confirm_guardian",{t:tok}).then(({data})=>whenReady(()=>{
      $("#cgTitle").textContent=data?"¡Listo!":"Enlace no válido";
      $("#cgText").textContent=data?`El perfil de ${data} ya es público. ¡Gracias por autorizarlo!`:"Este enlace ya se usó o venció. Pide al jugador que reenvíe el correo desde su cuenta.";
      open("#confirmG");
    }));
  } }

/* --- Traducciones (es, en, pt, fr; el resto ve el texto en español) --- */
ROWS.push(...`¿Olvidaste tu contraseña?|Forgot your password?|Esqueceu a senha?|Mot de passe oublié ?
🚩 Reportar este perfil|🚩 Report this profile|🚩 Denunciar este perfil|🚩 Signaler ce profil
Reportar perfil|Report profile|Denunciar perfil|Signaler le profil
Motivo|Reason|Motivo|Motif
Contenido inapropiado|Inappropriate content|Conteúdo inadequado|Contenu inapproprié
Suplantación de identidad|Impersonation|Falsidade ideológica|Usurpation d'identité
Menor sin autorización|Minor without permission|Menor sem autorização|Mineur sans autorisation
Spam o publicidad|Spam or ads|Spam ou publicidade|Spam ou publicité
Otro motivo|Other reason|Outro motivo|Autre motif
Detalles (opcional)|Details (optional)|Detalhes (opcional)|Détails (facultatif)
Enviar reporte|Send report|Enviar denúncia|Envoyer le signalement
Mi cuenta|My account|Minha conta|Mon compte
Reenviar correo al acudiente|Resend email to guardian|Reenviar e-mail ao responsável|Renvoyer l'e-mail au tuteur
Tu perfil se publicará cuando tu acudiente confirme el correo que le enviamos.|Your profile will be published once your guardian confirms the email we sent.|Seu perfil será publicado quando seu responsável confirmar o e-mail enviado.|Ton profil sera publié quand ton tuteur aura confirmé l'e-mail envoyé.
Eliminar mi jugador|Delete my player|Excluir meu jogador|Supprimer mon joueur
Eliminar mi cuenta y mis datos|Delete my account and data|Excluir minha conta e dados|Supprimer mon compte et mes données
¿Seguro? Toca otra vez para confirmar|Sure? Tap again to confirm|Certeza? Toque de novo para confirmar|Sûr ? Touche encore pour confirmer
Nueva contraseña|New password|Nova senha|Nouveau mot de passe
Guardar contraseña|Save password|Salvar senha|Enregistrer`.split("\n").map(l=>l.split("|")));
{ const seen=new Set(texts.map(t=>t[0])), tw=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  for(let n;(n=tw.nextNode());){ const k=n.textContent.trim(); if(!seen.has(n)&&ROWS.some(r=>r[0]===k)) texts.push([n,k,n.textContent]); } }


/* ===== Aviso flotante siempre visible (antes lo tapaban los cuadros abiertos) ===== */
{ const el=$("#toast");
  if(el.showPopover){
    el.setAttribute("popover","manual"); el.style.display="";
    toast=function(msg){
      el.textContent=msg; try{ el.hidePopover(); }catch{} el.showPopover();
      clearTimeout(toastTimer); toastTimer=setTimeout(()=>{ try{ el.hidePopover(); }catch{} },5000);
    };
  } }

/* ===== Botón "Saber más de mí" (en lugar de Donar) ===== */
const ABOUT_URL="https://tu-pagina.com";   // <<< CAMBIA >>> por la dirección de tu página web
ROWS.push(...`👋 Saber más de mí|👋 Learn more about me|👋 Saiba mais sobre mim|👋 En savoir plus sur moi|👋 Mehr über mich|👋 了解更多关于我|👋 私について知る|👋 اعرف المزيد عني
Reenviar confirmación|Resend confirmation|Reenviar confirmação|Renvoyer la confirmation|Bestätigung erneut senden|重新发送确认邮件|確認メールを再送|إعادة إرسال التأكيد`.split("\n").map(l=>l.split("|")));
{ const b=$("#donate"); b.textContent=T("👋 Saber más de mí"); texts.push([b.firstChild,"👋 Saber más de mí","👋 Saber más de mí"]);
  b.onclick=()=>window.open(ABOUT_URL,"_blank","noopener"); }

/* ===== Reenviar el correo de confirmación ===== */
$("#forgot").insertAdjacentHTML("afterend",' <span class="muted">·</span> <a href="#" class="link" id="resendConf" style="display:inline-block;margin-top:8px;font-size:13px">Reenviar confirmación</a>');
$("#resendConf").onclick=async e=>{
  e.preventDefault(); const email=$("#loginForm [name=email]").value.trim();
  if(!email) return toast("Escribe tu correo arriba y vuelve a pulsar");
  if(needCaptcha()) return;
  const {error}=await sb.auth.resend({type:"signup",email,options:{emailRedirectTo:location.origin+location.pathname,captchaToken:captchaToken||undefined}});
  resetCaptcha();
  toast(error?"No se pudo reenviar: "+error.message:"Te reenviamos el correo de confirmación. Revisa también Spam.");
};
/* Al volver desde el enlace del correo, avisa que ya quedó confirmado */
if(/type=signup/.test(location.hash)) whenReady(()=>toast("¡Correo confirmado! Ya puedes usar tu cuenta."));
{ const seen=new Set(texts.map(t=>t[0])), tw=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  for(let n;(n=tw.nextNode());){ const k=n.textContent.trim(); if(!seen.has(n)&&ROWS.some(r=>r[0]===k)) texts.push([n,k,n.textContent]); } }
