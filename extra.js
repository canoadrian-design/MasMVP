"use strict";
/* ===== Idiomas: cada fila es [es, en, pt, fr, de, zh, ja, ar] ===== */
const LANGS=[["es","Español"],["en","English"],["pt","Português"],["fr","Français"],["de","Deutsch"],["zh","中文"],["ja","日本語"],["ar","العربية"]];
const ROWS=`El talento deportivo del mundo en un mapa|The world's sports talent on one map|O talento esportivo do mundo em um mapa|Le talent sportif du monde sur une carte|Das Sporttalent der Welt auf einer Karte|一张地图看全球体育人才|世界のスポーツの才能を地図で|المواهب الرياضية في العالم على خريطة
jugadores activos|active players|jogadores ativos|joueurs actifs|aktive Spieler|活跃运动员|人の選手が参加中|لاعبين نشطين
+ Crear tu jugador|+ Create your player|+ Criar seu jogador|+ Créer ton joueur|+ Spieler erstellen|+ 创建你的球员|+ 選手を登録|+ أنشئ لاعبك
♡ Donar|♡ Donate|♡ Doar|♡ Faire un don|♡ Spenden|♡ 捐赠|♡ 寄付|♡ تبرع
Ver su red social|See social profile|Ver rede social|Voir son réseau social|Social-Media-Profil|查看社交主页|SNSを見る|عرض الحساب
Me interesa / Contactar|Interested / Contact|Tenho interesse / Contatar|Intéressé / Contacter|Interesse / Kontakt|感兴趣 / 联系|興味あり・連絡|مهتم / تواصل
Inicia sesión|Sign in|Entrar na conta|Connexion|Anmelden|登录|ログイン|تسجيل الدخول
Simulación: no escribas una contraseña real.|Simulation only.|Apenas simulação.|Simulation uniquement.|Nur eine Simulation.|仅为模拟。|これはシミュレーションです。|محاكاة فقط.
Tu nombre|Your name|Seu nome|Ton nom|Dein Name|你的名字|お名前|اسمك
Tu correo|Your email|Seu e-mail|Ton e-mail|Deine E-Mail|你的邮箱|メールアドレス|بريدك
Entrar|Enter|Entrar|Entrer|Weiter|进入|入る|دخول
Su correo permanece oculto. El envío es simulado.|Their email stays hidden. Sending is simulated.|O e-mail fica oculto. Envio simulado.|Son e-mail reste caché. Envoi simulé.|E-Mail bleibt verborgen. Versand simuliert.|邮箱保密，发送为模拟。|メールは非公開。送信は模擬です。|البريد مخفي والإرسال تجريبي.
Asunto|Subject|Assunto|Objet|Betreff|主题|件名|الموضوع
Mensaje|Message|Mensagem|Message|Nachricht|消息|メッセージ|الرسالة
Enviar mensaje|Send message|Enviar mensagem|Envoyer|Senden|发送|送信|إرسال
Crea tu jugador|Create your player|Crie seu jogador|Crée ton joueur|Spieler erstellen|创建球员|選手登録|أنشئ لاعبك
Nombre|Name|Nome|Nom|Name|姓名|名前|الاسم
País|Country|País|Pays|Land|国家|国|الدولة
Latitud|Latitude|Latitude|Latitude|Breitengrad|纬度|緯度|خط العرض
Longitud|Longitude|Longitude|Longitude|Längengrad|经度|経度|خط الطول
Deporte|Sport|Esporte|Sport|Sportart|运动|競技|الرياضة
Referencias y trayectoria|Background|Trajetória|Parcours|Werdegang|经历|経歴|المسيرة
Enlace a tu red social|Social link|Link da rede social|Lien social|Social-Media-Link|社交链接|SNSリンク|رابط حسابك
Correo (privado)|Email (private)|E-mail (privado)|E-mail (privé)|E-Mail (privat)|邮箱（保密）|メール（非公開）|البريد (خاص)
Publicar mi jugador|Publish my player|Publicar jogador|Publier|Veröffentlichen|发布|公開する|انشر
Apoya el proyecto|Support the project|Apoie o projeto|Soutenir le projet|Projekt unterstützen|支持项目|プロジェクトを支援|ادعم المشروع
Fútbol|Football|Futebol|Football|Fußball|足球|サッカー|كرة القدم
Baloncesto|Basketball|Basquete|Basket-ball|Basketball|篮球|バスケットボール|كرة السلة
Voleibol|Volleyball|Vôlei|Volley-ball|Volleyball|排球|バレーボール|الكرة الطائرة
Tenis|Tennis|Tênis|Tennis|Tennis|网球|テニス|التنس
Atletismo|Athletics|Atletismo|Athlétisme|Leichtathletik|田径|陸上|ألعاب القوى
Natación|Swimming|Natação|Natation|Schwimmen|游泳|水泳|السباحة
Judo|Judo|Judô|Judo|Judo|柔道|柔道|الجودو
Ciclismo|Cycling|Ciclismo|Cyclisme|Radsport|自行车|自転車|الدراجات
Otro|Other|Outro|Autre|Andere|其他|その他|أخرى`.split("\n").map(l=>l.split("|"));
let lang=0;
const T=s=>(ROWS.find(r=>r[0]===s)||[])[lang]||s;
const isoOf=flag=>[...flag].map(c=>String.fromCharCode(c.codePointAt(0)-127397)).join("");
const flagOf=iso=>[...iso].map(c=>String.fromCodePoint(c.charCodeAt(0)+127397)).join("");
const esNames=new Intl.DisplayNames(["es"],{type:"region"});
const nameOf=iso=>new Intl.DisplayNames([LANGS[lang][0]],{type:"region"}).of(iso);

/* Todos los países del mapa en el registro */
COUNTRIES.splice(0,COUNTRIES.length,...GEO.map(g=>[esNames.of(g[0]),flagOf(g[0]),g[1],g[2]]).sort((a,b)=>a[0].localeCompare(b[0])));

$("#country").replaceChildren(...COUNTRIES.map(c=>new Option(`${c[1]} ${c[0]}`,c[0])));

/* Controles de idioma y día/noche */
const bar=document.createElement("div"); bar.id="opts"; bar.className="hud";
bar.innerHTML='<select id="lang" aria-label="Idioma"></select><button id="mode" aria-label="Día o noche">🌙</button>';
document.body.append(bar);
LANGS.forEach((l,i)=>$("#lang").add(new Option(l[1],i)));
document.head.insertAdjacentHTML("beforeend",`<style>#opts{top:18px;right:18px;display:flex;gap:8px}#opts select{width:auto;margin:0;background:#101014}
#names{position:fixed;inset:0;pointer-events:none;overflow:hidden}#names span{position:absolute;transform:translate(-50%,-50%);font-size:11px;font-weight:600;white-space:nowrap;text-shadow:0 0 3px #000,0 0 6px #000}
@media(max-width:760px){#opts{top:auto;bottom:70px;right:10px}}</style>`);

/* Traduce los textos fijos, recordando el original en español */
document.querySelectorAll("#register select[name=sport] option").forEach(o=>o.value=o.textContent);
const texts=[], walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
for(let n;(n=walker.nextNode());){ const k=n.textContent.trim(); if(ROWS.some(r=>r[0]===k)) texts.push([n,k,n.textContent]); }
function setLang(i){
  lang=i; document.documentElement.lang=LANGS[i][0]; document.documentElement.dir=LANGS[i][0]==="ar"?"rtl":"ltr";
  texts.forEach(([n,k,raw])=>n.textContent=raw.replace(k,()=>T(k)));
  [...$("#country").options].forEach(o=>o.text=`${country(o.value)[1]} ${nameOf(isoOf(country(o.value)[1]))}`);
  labels.forEach(l=>l.el.textContent=nameOf(l.iso));
}
$("#lang").onchange=e=>setLang(+e.target.value);
const baseProfile=showProfile;
showProfile=p=>{ baseProfile(p); $("#pPlace").textContent=`${p.flag} ${nameOf(isoOf(p.flag))} · ${T(p.sport)}`; };

/* ===== Cada personita camina dentro de su país ===== */
function inside(iso,lat,lng){
  return GEO.some(g=>g[0]===iso&&g[4].some(ring=>{
    let hit=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const [x1,y1]=ring[i],[x2,y2]=ring[j];
      if((y1>lat)!==(y2>lat)&&lng<(x2-x1)*(lat-y1)/(y2-y1)+x1) hit=!hit;
    }
    return hit;
  }));
}
function homeOf(p){
  const iso=isoOf(p.flag), g=GEO.find(g=>g[0]===iso);
  const spots=[[p.lat,p.lng],...(g?[[g[1],g[2]]]:[])];
  for(const [lat,lng] of spots) for(const radius of [1.6,1,.6,.3])
    if([...Array(16).keys()].every(i=>{const a=i*Math.PI/8;return inside(iso,lat+radius*Math.sin(a),lng+radius*Math.cos(a)/Math.max(.3,Math.cos(lat*Math.PI/180)));})) return {lat,lng,radius};
  return {lat:g?g[1]:p.lat,lng:g?g[2]:p.lng,radius:.15};
}
const vec=(lat,lng,alt)=>{const c=globe.getCoords(lat,lng,alt);return new THREE.Vector3(c.x,c.y,c.z);};
spot=(p,a)=>{ const h=p.home||(p.home=homeOf(p)); return vec(h.lat+h.radius*Math.sin(a),h.lng+h.radius*Math.cos(a)/Math.max(.3,Math.cos(h.lat*Math.PI/180)),.008); };

/* ===== Fronteras, nombres y día/noche ===== */
const labels=[];
if(globe){
  const pts=[];
  for(const g of GEO) for(const ring of g[4]) for(let i=1;i<ring.length;i++){
    const [x1,y1]=ring[i-1],[x2,y2]=ring[i], n=Math.ceil(Math.max(Math.abs(x2-x1),Math.abs(y2-y1))/2)||1;
    if(Math.abs(x2-x1)>180) continue;
    for(let k=0;k<n;k++) for(const t of [k/n,(k+1)/n]) pts.push(vec(y1+(y2-y1)*t,x1+(x2-x1)*t,.006));
  }
  globe.scene().add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:"#ffe9a8",transparent:true,opacity:.55})));

  const layer=document.createElement("div"); layer.id="names"; $("#globe").after(layer);
  for(const g of [...GEO].sort((a,b)=>a[3]-b[3])){
    const el=document.createElement("span"); el.textContent=nameOf(g[0]); layer.append(el);
    labels.push({iso:g[0],el,pos:vec(g[1],g[2],.01)});
  }
  /* Muestra los nombres visibles sin que se encimen; al acercar aparecen más */
  (function place(){
    const cam=globe.camera(), used=[];
    for(const l of labels){
      let show=cam.position.clone().sub(l.pos).dot(l.pos)>0;
      if(show){
        const v=l.pos.clone().project(cam), x=(v.x+1)/2*innerWidth, y=(1-v.y)/2*innerHeight, w=l.el.textContent.length*7+6;
        show=!used.some(u=>Math.abs(u[0]-x)<(u[2]+w)/2&&Math.abs(u[1]-y)<15);
        if(show){ used.push([x,y,w]); l.el.style.left=x+"px"; l.el.style.top=y+"px"; }
      }
      l.el.style.display=show?"":"none";
    }
    requestAnimationFrame(place);
  })();

  const load=k=>{const t=new THREE.TextureLoader().load(TEXTURES[k]); t.colorSpace=THREE.SRGBColorSpace; return t;};
  const day=load("earth-blue-marble.jpg"), night=load("night");
  let isNight=false;
  /* Al acercarse, el mapa cambia a píxeles marcados. Sube PIXELS para píxeles más pequeños */
  const PIXELS=1440, pixel={};
  const pixelate=k=>{
    const t=new THREE.Texture(), img=new Image();
    img.onload=()=>{
      const c=document.createElement("canvas"); c.width=PIXELS; c.height=PIXELS/2;
      c.getContext("2d").drawImage(img,0,0,c.width,c.height);
      t.image=c; t.ready=true; t.needsUpdate=true;
    };
    img.src=TEXTURES[k];
    t.colorSpace=THREE.SRGBColorSpace; t.magFilter=THREE.NearestFilter;
    return t;
  };
  pixel.day=pixelate("earth-blue-marble.jpg"); pixel.night=pixelate("night");
  (function detail(){
    const m=globe.globeMaterial(), close=globe.pointOfView().altitude<1;
    const p=isNight?pixel.night:pixel.day, want=close&&p.ready?p:(isNight?night:day);
    if(m.map && m.map!==want){ m.map=want; if(isNight) m.emissiveMap=want; m.needsUpdate=true; }
    if(clouds) clouds.visible=!close;
    requestAnimationFrame(detail);
  })();

  $("#mode").onclick=()=>{
    isNight=!isNight; const m=globe.globeMaterial();
    m.map=isNight?night:day; m.emissiveMap=isNight?night:null;
    m.emissive=new THREE.Color(isNight?"#ffffff":"#000000"); m.color=new THREE.Color(isNight?"#555555":"#ffffff"); m.emissiveIntensity=2.2; m.needsUpdate=true;
    if(clouds) clouds.material.opacity=isNight?.15:.75;
    $("#mode").textContent=isNight?"☀️":"🌙";
  };
}
