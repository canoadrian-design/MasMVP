"use strict";
/* ===== CONFIGURA AQUÍ tus enlaces ===== */
const CONFIG = {
  donations: [["Invitar un café","https://ko-fi.com/"],["PayPal","https://paypal.me/"],["Patrocinar en GitHub","https://github.com/sponsors"]],
  social: {Instagram:"https://instagram.com/",TikTok:"https://tiktok.com/",X:"https://x.com/",GitHub:"https://github.com/"}
};
const ICONS = {
  Instagram:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
  TikTok:'<path d="M14 3v12a4.5 4.5 0 1 1-4.5-4.5M14 3c.5 3 2.5 5 6 5"/>',
  X:'<path d="M4 4l16 16M20 4L4 20"/>',
  GitHub:'<path d="M9 21v-3c-4 1-5-2-6-2m12 5v-4c0-1 0-2-1-2 3 0 6-1.500 6-6 0-1-.5-2.500-1.500-3.500.3-1 .3-2 0-3 0 0-1 0-3.500 1.500a12 12 0 0 0-6 0C6.500 2.500 5.500 2.500 5.500 2.500c-.3 1-.3 2 0 3C4.500 6.500 4 8 4 9c0 4.500 3 6 6 6"/>'
};
/* [país, bandera, lat, lng] */
const COUNTRIES = [
  ["Colombia","🇨🇴",4.6,-74.08],["Argentina","🇦🇷",-34.6,-58.38],["Brasil","🇧🇷",-22.9,-43.17],["España","🇪🇸",40.42,-3.7],
  ["México","🇲🇽",19.43,-99.13],["Estados Unidos","🇺🇸",34.05,-118.24],["Japón","🇯🇵",35.68,139.69],["Francia","🇫🇷",48.86,2.35],
  ["Nigeria","🇳🇬",6.52,3.38],["Australia","🇦🇺",-33.87,151.21],["Chile","🇨🇱",-33.45,-70.67],["Perú","🇵🇪",-12.05,-77.04],
  ["Alemania","🇩🇪",52.52,13.4],["India","🇮🇳",19.08,72.88]
];
/* Aquí empezaba la lista de prueba; el mundo arranca vacío. Formato: [nombre, país, deporte, trayectoria] */
const SEED = [];
const country = n => COUNTRIES.find(c => c[0] === n);
const players = SEED.map(([name,c,sport,bio]) => ({name,country:c,flag:country(c)[1],lat:country(c)[2],lng:country(c)[3],sport,bio,link:"https://instagram.com/"}));

const $ = s => document.querySelector(s);
const open = id => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); $(id).showModal(); };
let session = null, selected = null, globe = null, toastTimer;
function toast(t){ const el=$("#toast"); el.textContent=t; el.style.display="block"; clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.style.display="none",3500); }
const count = () => $("#count").textContent = players.length;

/* ===== Interfaz (funciona aunque el 3D falle) ===== */
for (const [n,url] of Object.entries(CONFIG.social))
  $("#social").insertAdjacentHTML("beforeend",`<a href="${url}" target="_blank" rel="noopener" aria-label="${n}" title="${n}"><svg viewBox="0 0 24 24">${ICONS[n]}</svg></a>`);
for (const [t,url] of CONFIG.donations){
  const a=document.createElement("a"); a.textContent=t; a.href=url; a.target="_blank"; a.rel="noopener"; a.className="link"; a.style.cssText="display:block;margin-top:12px"; $("#donations").append(a);
}
COUNTRIES.forEach(c => $("#country").add(new Option(`${c[1]} ${c[0]}`,c[0])));
function fillCoords(){ const c=country($("#country").value); $("#lat").value=c[2]; $("#lng").value=c[3]; }
$("#country").onchange = fillCoords;
document.querySelectorAll("[data-close]").forEach(b => b.onclick = () => b.closest("dialog").close());
$("#create").onclick = () => { $("#registerForm").reset(); fillCoords(); open("#register"); };
$("#donate").onclick = () => open("#support");

function showProfile(p){
  selected=p;
  $("#pName").textContent=p.name;
  $("#pPlace").textContent=`${p.flag} ${p.country} · ${p.sport}`;
  $("#pBio").textContent=p.bio;
  $("#pLink").href=p.link;
  open("#profile");
}
function showMessage(){ $("#mTitle").textContent=`Mensaje para ${selected.name}`; open("#message"); }
$("#interest").onclick = () => session ? showMessage() : open("#login");
$("#loginForm").onsubmit = e => { e.preventDefault(); session=new FormData(e.target).get("user"); e.target.reset(); showMessage(); };
$("#messageForm").onsubmit = e => { e.preventDefault(); e.target.reset(); $("#message").close(); toast(`Mensaje enviado a ${selected.name} (simulación)`); };

$("#registerForm").onsubmit = e => {
  e.preventDefault();
  const d=Object.fromEntries(new FormData(e.target));
  if(!/^https?:\/\//i.test(d.link)) return toast("El enlace debe empezar por https://");
  /* El correo se descarta: en producción solo debe vivir en el servidor */
  const p={name:d.name,country:d.country,flag:country(d.country)[1],sport:d.sport,bio:d.bio,link:d.link,lat:+d.lat,lng:+d.lng};
  players.push(p); count(); $("#register").close(); toast(`${p.name} ya está en el mapa`);
  if(globe){
    stopRotation();
    addPerson(p);
    globe.pointOfView({lat:p.lat,lng:p.lng,altitude:1.6},1800);
  }
};
count();

/* ===== Globo 3D ===== */
function stopRotation(){ globe.controls().autoRotate=false; }
/* ===== Personitas: uniforme según el deporte ===== */
/* camiseta, pantalón, accesorio */
const KITS={
  "Fútbol":["#ffd60a","#1d4ed8","ball"], "Baloncesto":["#f97316","#f97316","basket"],
  "Voleibol":["#8b5cf6","#111827","volley"], "Tenis":["#ffffff","#ffffff","racket"],
  "Atletismo":["#ef4444","#111827",""], "Natación":["skin","#0ea5e9","cap"],
  "Judo":["#f5f5f0","#f5f5f0","belt"], "Skateboarding":["#22c55e","#374151","board"],
  "Ciclismo":["#ec4899","#111827","helmet"], "Otro":["#ff3b4a","#334155",""]
};
const SKIN="#d99a6c", walkers=[], mats={};
const mat=c=>mats[c]||(mats[c]=new THREE.MeshBasicMaterial({color:c}));
function part(parent,geo,color,x,y,z){
  const m=new THREE.Mesh(geo,mat(color)); m.position.set(x,y,z); parent.add(m); return m;
}
const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d), ball=r=>new THREE.SphereGeometry(r,10,8);
/* Extremidad con pivote arriba para poder balancearla */
function limb(g,x,y,w,len,top,bottom){
  const pivot=new THREE.Group(); pivot.position.set(x,y,0); g.add(pivot);
  part(pivot,box(w,len/2,w),top,0,-len/4,0);
  part(pivot,box(w,len/2,w),bottom,0,-len*.75,0);
  return pivot;
}
function addPerson(p){
  const [shirtRaw,pants,prop]=KITS[p.sport]||KITS.Otro, shirt=shirtRaw==="skin"?SKIN:shirtRaw;
  const g=new THREE.Group();
  part(g,box(.9,1,.5),shirt,0,1.6,0);
  part(g,ball(.38),SKIN,0,2.5,0);
  const legs=[-.22,.22].map(x=>limb(g,x,1.1,.3,1.1,pants,SKIN));
  const arms=[-.6,.6].map(x=>limb(g,x,2.05,.22,.95,shirt,SKIN));
  if(prop==="ball") part(g,ball(.3),"#ffffff",0,.3,.9);
  if(prop==="basket") part(g,ball(.38),"#b45309",.85,1,.3);
  if(prop==="volley") part(g,ball(.35),"#fef3c7",.85,1,.3);
  if(prop==="racket"){ part(arms[1],box(.08,.5,.08),"#111827",0,-1.1,.15); part(arms[1],new THREE.TorusGeometry(.3,.07,6,14),"#ef4444",0,-1.6,.15); }
  if(prop==="cap") part(g,ball(.4),"#0ea5e9",0,2.64,0).scale.y=.6;
  if(prop==="helmet") part(g,ball(.45),"#f8fafc",0,2.7,0).scale.y=.6;
  if(prop==="belt") part(g,box(.96,.18,.56),"#111111",0,1.2,0);
  if(prop==="board") part(g,box(.6,.12,1.8),"#f59e0b",0,-.02,0);
  g.scale.setScalar(1.25);
  globe.scene().add(g);
  walkers.push({p,g,legs,arms,phase:walkers.length*1.7,screen:null});
}
/* Posición en un pequeño círculo alrededor de su ciudad */
function spot(p,a){
  const lat=p.lat+1.6*Math.sin(a), lng=p.lng+1.6*Math.cos(a)/Math.max(.3,Math.cos(p.lat*Math.PI/180));
  const c=globe.getCoords(lat,lng,.008); return new THREE.Vector3(c.x,c.y,c.z);
}
const calm=matchMedia("(prefers-reduced-motion:reduce)").matches;
let clouds=null;
function animate(ms){
  const t=calm?0:ms/1000, cam=globe.camera(), eye=new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld);
  for(const w of walkers){
    const a=t*.35+w.phase, pos=spot(w.p,a), up=pos.clone().normalize();
    const fwd=spot(w.p,a+.02).sub(pos).projectOnPlane(up).normalize();
    w.g.position.copy(pos);
    w.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(up.clone().cross(fwd),up,fwd));
    const swing=calm?0:Math.sin(t*7+w.phase)*.6;
    w.legs[0].rotation.x=swing; w.legs[1].rotation.x=-swing;
    w.arms[0].rotation.x=-swing; w.arms[1].rotation.x=swing;
    /* posición en pantalla, solo si está en la cara visible */
    const head=pos.clone().addScaledVector(up,2);
    if(eye.clone().sub(head).dot(up)>0){
      const v=head.project(cam); w.screen=[(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight];
    } else w.screen=null;
  }
  if(clouds && !calm) clouds.rotation.y+=.0002;
  requestAnimationFrame(animate);
}
function nearest(x,y){
  let best=null, d=22;
  for(const w of walkers) if(w.screen){
    const n=Math.hypot(w.screen[0]-x,w.screen[1]-y); if(n<d){ d=n; best=w; }
  }
  return best;
}
let down=null;
$("#globe").addEventListener("pointerdown",e=>down=[e.clientX,e.clientY],true);
$("#globe").addEventListener("pointerup",e=>{
  if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6) return;
  const w=nearest(e.clientX,e.clientY);
  if(w){ stopRotation(); showProfile(w.p); }
},true);
$("#globe").addEventListener("pointermove",e=>{
  const w=nearest(e.clientX,e.clientY), tip=$("#tip");
  tip.style.display=w?"block":"none"; $("#globe").style.cursor=w?"pointer":"grab";
  if(w){ tip.textContent=`${w.p.flag} ${w.p.name} · ${w.p.sport}`; tip.style.left=e.clientX+"px"; tip.style.top=e.clientY+"px"; }
});
function addClouds(url){
  new THREE.TextureLoader().load(url,map=>{
    clouds=new THREE.Mesh(new THREE.SphereGeometry(globe.getGlobeRadius()*1.005,64,64),
      new THREE.MeshPhongMaterial({map,transparent:true,opacity:.75,depthWrite:false}));
    globe.scene().add(clouds);
  },undefined,()=>console.info("Nubes no disponibles"));
}
/* Carga una textura y solo la aplica si llega bien (si no, queda el color base) */
function texture(file,apply){
  const img=new Image(); img.crossOrigin="anonymous";
  const url=window.TEXTURES[file];
  img.onload=()=>apply(url); img.onerror=()=>console.info("Textura no disponible:",file); img.src=url;
}
try{
  globe = new Globe($("#globe"))
    .backgroundColor("#030713")
    .atmosphereColor("#6fbaff").atmosphereAltitude(.25);
  globe.globeMaterial().color.set("#1b4a7a"); // color de respaldo
  texture("earth-blue-marble.jpg",u=>{ globe.globeImageUrl(u); globe.globeMaterial().color.set("#ffffff"); $("#loading").remove(); });
  texture("earth-topology.png",u=>{ globe.bumpImageUrl(u); globe.globeMaterial().bumpScale=8; });
  texture("night-sky.png",u=>globe.backgroundImageUrl(u));
  setTimeout(()=>$("#loading")?.remove(),6000);

  const c=globe.controls();
  c.autoRotate=true; c.autoRotateSpeed=.45;
  c.enableDamping=true; c.dampingFactor=.08; c.enablePan=false;
  c.minDistance=125; c.maxDistance=500;
  c.addEventListener("start",stopRotation);
  globe.pointOfView({lat:10,lng:-60,altitude:innerWidth<760?3.2:2.2});
  addEventListener("resize",()=>globe.width(innerWidth).height(innerHeight));
  addClouds(window.TEXTURES.clouds);
  players.forEach(addPerson);
  requestAnimationFrame(animate);
}catch(err){
  console.warn(err);
  $("#loading").textContent="No se pudo iniciar el 3D. Revisa tu conexión y que el navegador tenga WebGL.";
}