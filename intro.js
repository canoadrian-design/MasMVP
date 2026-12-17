"use strict";
/* ===== PUBLICIDAD: cuando vendas el espacio, pon aquí la imagen y el enlace ===== */
const AD={image:"",link:""};

document.body.insertAdjacentHTML("beforeend",`
<button id="ad" class="hud">📢 Anúnciate aquí</button>
<dialog id="welcome"><button class="x" aria-label="Cerrar">✕</button>
  <img src="logo.png" alt="MasMPV" style="display:block;height:54px;margin:0 auto 6px"><div class="photo"><strong>¡Bienvenido!</strong></div>
  <p class="muted">Explora el mundo, descubre deportistas y muestra tu talento.</p>
  <button class="primary full">Explorar</button></dialog>
<dialog id="adForm"><button class="x" aria-label="Cerrar">✕</button>
  <h2>Publicidad en la página</h2><p class="muted">Simulación: la solicitud aún no se envía.</p>
  <form><label>Empresa<input required></label><label>Correo de contacto<input type="email" required></label>
  <label>Enlace del anuncio<input type="url" required></label><button class="primary full">Solicitar publicidad</button></form></dialog>`);
document.head.insertAdjacentHTML("beforeend",`<style>#ad{left:50%;transform:translateX(-50%);bottom:18px;border-style:dashed;white-space:nowrap}
#ad img{display:block;max-width:220px;max-height:60px}#toast{bottom:130px}
.photo{height:190px;border-radius:12px;margin:8px 0 12px;display:flex;align-items:flex-end;padding:14px;background:center/cover;font-size:28px;text-shadow:0 2px 8px #000}
@media(max-width:760px){#ad{bottom:128px}#toast{bottom:185px}}</style>`);
$("#welcome .photo").style.backgroundImage=`url(${TEXTURES["earth-blue-marble.jpg"]})`;
$("#welcome .photo").style.backgroundPosition="25% 40%";
if(AD.image){ const img=new Image(); img.src=AD.image; img.alt="Publicidad"; $("#ad").replaceChildren(img); }
$("#ad").onclick=()=>AD.link?window.open(AD.link,"_blank","noopener"):open("#adForm");
document.querySelectorAll("#welcome button,#adForm .x").forEach(b=>b.onclick=()=>b.closest("dialog").close());
$("#adForm form").onsubmit=e=>{ e.preventDefault(); e.target.reset(); $("#adForm").close(); toast("Solicitud registrada (simulación)"); };

/* Traducciones de los textos nuevos */
ROWS.push(...`📢 Anúnciate aquí|📢 Advertise here|📢 Anuncie aqui|📢 Votre pub ici|📢 Hier werben|📢 广告招商|📢 広告掲載|📢 أعلن هنا
¡Bienvenido!|Welcome!|Bem-vindo!|Bienvenue !|Willkommen!|欢迎！|ようこそ！|مرحبًا!
Explora el mundo, descubre deportistas y muestra tu talento.|Explore the world, discover athletes and show your talent.|Explore o mundo, descubra atletas e mostre seu talento.|Explore le monde, découvre des athlètes et montre ton talent.|Entdecke die Welt und Sportler und zeig dein Talent.|探索世界，发现运动员，展示才华。|世界を探検し、選手を見つけ、才能を披露しよう。|استكشف العالم واعرض موهبتك.
Explorar|Explore|Explorar|Explorer|Entdecken|探索|探索する|استكشف
Publicidad en la página|Advertising|Publicidade|Publicité|Werbung|广告合作|広告について|الإعلانات
Simulación: la solicitud aún no se envía.|Simulation: nothing is sent yet.|Simulação: nada é enviado.|Simulation : rien n'est envoyé.|Simulation: Noch wird nichts gesendet.|模拟：暂不发送。|模擬：まだ送信されません。|محاكاة: لا يتم الإرسال بعد.
Empresa|Company|Empresa|Entreprise|Firma|公司|会社名|الشركة
Correo de contacto|Contact email|E-mail de contato|E-mail de contact|Kontakt-E-Mail|联系邮箱|連絡先メール|بريد التواصل
Enlace del anuncio|Ad link|Link do anúncio|Lien de l'annonce|Anzeigenlink|广告链接|広告リンク|رابط الإعلان
Solicitar publicidad|Request advertising|Solicitar publicidade|Demander une publicité|Werbung anfragen|申请投放|広告を申し込む|اطلب إعلانًا`.split("\n").map(l=>l.split("|")));
{ const tw=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT), seen=new Set(texts.map(t=>t[0]));
  for(let n;(n=tw.nextNode());){ const k=n.textContent.trim(); if(!seen.has(n)&&ROWS.some(r=>r[0]===k)) texts.push([n,k,n.textContent]); } }

/* La bienvenida aparece al entrar */
open("#welcome");

/* ===== Meteorito por donación (dura 1 hora) =====
   Simulado: se activa al pulsar una opción de donación, no confirma el pago. */
const DURATION=60*60*1000, KEY="meteorUntil";
let meteorUntil=0;
try{ meteorUntil=+localStorage.getItem(KEY)||0; }catch{}

if(globe){
  const meteor=new THREE.Group(), R=globe.getGlobeRadius()*1.35;
  const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(5),new THREE.MeshBasicMaterial({color:"#8a4b2a"}));
  const fire=new THREE.Mesh(new THREE.SphereGeometry(6.5,16,12),
    new THREE.MeshBasicMaterial({color:"#ff7a18",transparent:true,opacity:.35,depthWrite:false}));
  meteor.add(rock,fire);
  const tail=[...Array(30)].map((_,i)=>{
    const m=new THREE.Mesh(new THREE.SphereGeometry(4*(1-i/32),8,6),
      new THREE.MeshBasicMaterial({color:i<10?"#ffd166":"#ff5a1f",transparent:true,opacity:.7*(1-i/30),depthWrite:false}));
    globe.scene().add(m); return m;
  });
  globe.scene().add(meteor);
  /* órbita inclinada alrededor del planeta */
  const orbit=a=>new THREE.Vector3(Math.cos(a)*R,Math.sin(a)*R*.45,Math.sin(a)*R*.9);
  (function fly(ms=0){
    const on=Date.now()<meteorUntil, a=ms/2500;
    meteor.visible=on; meteor.position.copy(orbit(a)); rock.rotation.set(ms/400,ms/600,0);
    tail.forEach((m,i)=>{ m.visible=on; m.position.copy(orbit(a-(i+1)*.025)); });
    requestAnimationFrame(fly);
  })();
}
$("#donations").addEventListener("click",e=>{
  if(!e.target.closest("a")) return;
  meteorUntil=Date.now()+DURATION;
  try{ localStorage.setItem(KEY,meteorUntil); }catch{}
  $("#support").close(); toast("☄️ ¡Gracias! Tu meteorito estará 1 hora");
});
