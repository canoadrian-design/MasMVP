"use strict";
/* ===== Muñequito: se usa en el mapa y en la vista previa del registro ===== */
function makeFigure(sport,gender){
  const [shirtRaw,pants,prop]=KITS[sport]||KITS.Otro, shirt=shirtRaw==="skin"?SKIN:shirtRaw, f=gender==="f", HAIR="#2b1b12";
  const g=new THREE.Group(), ring=(r,t,c,x,y,z)=>part(g,new THREE.TorusGeometry(r,t,8,20),c,x,y,z);
  part(g,box(f?.8:.9,1,.5),shirt,0,1.6,0);
  part(g,ball(.38),SKIN,0,2.5,0);
  part(g,ball(.42),HAIR,0,2.62,-.04).scale.y=.7;                       // pelo
  part(g,ball(.05),"#111111",-.13,2.52,.34); part(g,ball(.05),"#111111",.13,2.52,.34); // ojos
  if(f){ part(g,box(.28,.8,.2),HAIR,0,2.25,-.42); part(g,box(.18,.18,.18),"#ff1a2b",0,2.6,-.4); }
  const legs=[-.22,.22].map(x=>limb(g,x,1.1,.3,1.1,pants,SKIN));
  if(f&&prop!=="belt") part(g,box(.95,.32,.6),pants,0,1.15,0);          // falda corta
  const arms=[-.6,.6].map(x=>limb(g,x,2.05,.22,.95,shirt,SKIN));
  const hand=(geo,c,x,y,z)=>part(arms[1],geo,c,x,y,z);
  if(prop==="ball"){ part(g,ball(.42),"#ffffff",.1,.42,1); [[.3,.55,1.35],[-.2,.5,1.38],[.1,.8,1.3]].forEach(p=>part(g,ball(.1),"#111111",...p)); }
  if(prop==="basket"){ hand(ball(.4),"#e8681a",0,-1.15,.4); hand(box(.82,.05,.05),"#1a1a1a",0,-1.15,.4); }
  if(prop==="volley"){ hand(ball(.38),"#fff7d6",0,-1.15,.4); hand(new THREE.TorusGeometry(.38,.05,6,16),"#2563eb",0,-1.15,.4); }
  if(prop==="racket"){ hand(box(.1,.8,.1),"#111827",0,-1.3,.2); const fr=hand(new THREE.TorusGeometry(.5,.07,6,18),"#ef4444",0,-2.1,.2); hand(box(.08,.95,.04),"#e5e7eb",0,-2.1,.2); hand(box(.95,.08,.04),"#e5e7eb",0,-2.1,.2); part(g,ball(.14),"#d4f542",-.9,1.4,.6); }
  if(prop==="cap"){ part(g,ball(.45),"#0ea5e9",0,2.64,0).scale.y=.6; part(g,box(.36,.1,.06),"#111111",0,2.58,.37); }   // gorro y gafas
  if(prop==="helmet"){ part(g,ball(.47),"#f8fafc",0,2.7,0).scale.y=.6;
    const w=(z)=>{const t=new THREE.Mesh(new THREE.TorusGeometry(.7,.09,8,24),mat("#111111")); t.rotation.y=Math.PI/2; t.position.set(1.5,.7,z); g.add(t);}; w(-.85); w(.85);
    part(g,box(.08,.08,1.7),"#ef4444",1.5,.8,0); part(g,box(.08,.7,.08),"#ef4444",1.5,1.1,.2); part(g,box(.5,.08,.08),"#111111",1.5,1.6,.85); }
  if(prop==="belt"){ part(g,box(.98,.2,.58),"#111111",0,1.2,0); part(g,box(.3,.5,.05),"#111111",.1,1,.3); }
  if(prop==="board") part(g,box(.7,.14,2),"#f59e0b",0,-.04,0);
  if(sport==="Atletismo"){ part(g,box(.5,.4,.03),"#ffffff",0,1.65,.27); part(g,box(.86,.12,.52),"#ef4444",0,2.78,0).scale.set(.5,.8,.7); }
  return {g,legs,arms};
}
const GROUND={"Fútbol":"#1f7a3a","Baloncesto":"#b86a2b","Voleibol":"#e0c27a","Tenis":"#c1623a","Atletismo":"#b3261e","Natación":"#1d7fd1","Judo":"#2c5f9e","Skateboarding":"#4b5563","Ciclismo":"#374151","Otro":"#334155"};
const EMOJI={"Fútbol":"⚽","Baloncesto":"🏀","Voleibol":"🏐","Tenis":"🎾","Atletismo":"🏃","Natación":"🏊","Judo":"🥋","Skateboarding":"🛹","Ciclismo":"🚴","Otro":"🏅"};
addPerson=p=>{
  const f=makeFigure(p.sport,p.gender); f.g.scale.setScalar(1.25); globe.scene().add(f.g);
  walkers.push({p,g:f.g,legs:f.legs,arms:f.arms,phase:walkers.length*1.7,screen:null});
};

/* ===== Registro: género, vista previa del avatar y calendario ===== */
form.elements.sport.closest("label").insertAdjacentHTML("beforebegin",
  '<label>Género<select name="gender"><option value="m">Masculino</option><option value="f">Femenino</option></select></label>');
form.insertAdjacentHTML("afterbegin",'<div id="avatarBox"><canvas></canvas><div id="avatarCap"></div></div>');
form.elements.bio.closest("label").classList.add("wide"); $("#guardian").classList.add("wide");
form.querySelector("button:not([type])").classList.add("wide");
form.elements.birth.addEventListener("click",()=>{ try{ form.elements.birth.showPicker(); }catch{} });

const cv=$("#avatarBox canvas"), box0=$("#avatarBox"), R=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true});
cv.style.cssText="position:absolute;inset:0;width:100%;height:100%;display:block";
box0.style.cssText+=";position:relative;overflow:hidden";
R.setPixelRatio(Math.min(devicePixelRatio,2));
const sc=new THREE.Scene(), cam=new THREE.PerspectiveCamera(34,1,.1,100);
cam.position.set(0,2.4,10.5); cam.lookAt(0,1.4,0);
let fig=null, ground=null, figKey="", sizeKey="";
(function loop(t=0){
  if($("#register").open){
    const key=form.elements.sport.value+form.elements.gender.value;
    if(key!==figKey){ figKey=key; if(fig) sc.remove(fig.g); if(ground) sc.remove(ground);
      const sp=form.elements.sport.value; fig=makeFigure(sp,form.elements.gender.value); sc.add(fig.g);
      ground=new THREE.Mesh(new THREE.CylinderGeometry(1.9,1.9,.1,48),mat(GROUND[sp]||GROUND.Otro)); ground.position.y=-.08; sc.add(ground); }
    const cap=(EMOJI[form.elements.sport.value]||"🏅")+" "+T(form.elements.sport.value); if($("#avatarCap").textContent!==cap) $("#avatarCap").textContent=cap;
    const w=box0.clientWidth,h=box0.clientHeight;
    if(w&&h&&(sizeKey!==w+"x"+h)){ sizeKey=w+"x"+h; R.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix(); }
    const s=Math.sin(t/180)*.5; fig.g.rotation.y=t/1400;
    fig.legs[0].rotation.x=s; fig.legs[1].rotation.x=-s; fig.arms[0].rotation.x=-s; fig.arms[1].rotation.x=s;
    R.render(sc,cam);
  }
  requestAnimationFrame(loop);
})();
