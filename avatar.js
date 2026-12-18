"use strict";
/* ===== Muñequito: se usa en el mapa y en la vista previa del registro ===== */
function makeFigure(sport,gender){
  const [shirtRaw,pants,prop]=KITS[sport]||KITS.Otro, shirt=shirtRaw==="skin"?SKIN:shirtRaw, f=gender==="f", HAIR="#2b1b12";
  const g=new THREE.Group();
  part(g,box(f?.8:.9,1,.5),shirt,0,1.6,0);
  part(g,ball(.38),SKIN,0,2.5,0);
  part(g,ball(.42),HAIR,0,2.62,-.04).scale.y=.7;                       // pelo
  if(f){ part(g,box(.28,.8,.2),HAIR,0,2.25,-.42); part(g,box(.18,.18,.18),"#ff1a2b",0,2.6,-.4); } // coleta y moño
  const legs=[-.22,.22].map(x=>limb(g,x,1.1,.3,1.1,pants,SKIN));
  if(f&&prop!=="belt") part(g,box(.95,.32,.6),pants,0,1.15,0);          // falda corta
  const arms=[-.6,.6].map(x=>limb(g,x,2.05,.22,.95,shirt,SKIN));
  if(prop==="ball") part(g,ball(.3),"#ffffff",0,.3,.9);
  if(prop==="basket") part(g,ball(.38),"#b45309",.85,1,.3);
  if(prop==="volley") part(g,ball(.35),"#fef3c7",.85,1,.3);
  if(prop==="racket"){ part(arms[1],box(.08,.5,.08),"#111827",0,-1.1,.15); part(arms[1],new THREE.TorusGeometry(.3,.07,6,14),"#ef4444",0,-1.6,.15); }
  if(prop==="cap") part(g,ball(.45),"#0ea5e9",0,2.64,0).scale.y=.6;
  if(prop==="helmet") part(g,ball(.47),"#f8fafc",0,2.7,0).scale.y=.6;
  if(prop==="belt") part(g,box(.96,.18,.56),"#111111",0,1.2,0);
  if(prop==="board") part(g,box(.6,.12,1.8),"#f59e0b",0,-.02,0);
  return {g,legs,arms};
}
addPerson=p=>{
  const f=makeFigure(p.sport,p.gender); f.g.scale.setScalar(1.25); globe.scene().add(f.g);
  walkers.push({p,g:f.g,legs:f.legs,arms:f.arms,phase:walkers.length*1.7,screen:null});
};

/* ===== Registro: género, vista previa del avatar y calendario ===== */
form.elements.sport.closest("label").insertAdjacentHTML("beforebegin",
  '<label>Género<select name="gender"><option value="m">Masculino</option><option value="f">Femenino</option></select></label>');
form.insertAdjacentHTML("afterbegin",'<div id="avatarBox"><canvas></canvas></div>');
form.elements.bio.closest("label").classList.add("wide"); $("#guardian").classList.add("wide");
form.querySelector("button:not([type])").classList.add("wide");
form.elements.birth.addEventListener("click",()=>{ try{ form.elements.birth.showPicker(); }catch{} });

const cv=$("#avatarBox canvas"), R=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true});
R.setPixelRatio(Math.min(devicePixelRatio,2));
const sc=new THREE.Scene(), cam=new THREE.PerspectiveCamera(34,1,.1,100);
cam.position.set(0,1.9,8.6); cam.lookAt(0,1.5,0);
let fig=null, figKey="";
(function loop(t=0){
  if($("#register").open){
    const key=form.elements.sport.value+form.elements.gender.value;
    if(key!==figKey){ figKey=key; if(fig) sc.remove(fig.g); fig=makeFigure(form.elements.sport.value,form.elements.gender.value); sc.add(fig.g); }
    const w=cv.clientWidth,h=cv.clientHeight;
    if(cv.width!==w*R.getPixelRatio()||cv.height!==h*R.getPixelRatio()){ R.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix(); }
    const s=Math.sin(t/180)*.5; fig.g.rotation.y=t/1400;
    fig.legs[0].rotation.x=s; fig.legs[1].rotation.x=-s; fig.arms[0].rotation.x=-s; fig.arms[1].rotation.x=s;
    R.render(sc,cam);
  }
  requestAnimationFrame(loop);
})();
