'use strict';
// Spelverloop, camera, besturing en schermen
{
const $=i=>document.getElementById(i),nl=n=>Math.round(n).toLocaleString('nl-NL');
let bewaard={};try{bewaard=JSON.parse(localStorage.getItem('monstergolf')||'{}')}catch(e){}
const bewaar=()=>{try{localStorage.setItem('monstergolf',JSON.stringify(bewaard))}catch(e){}};
const sp={scherm:'laden',plek:Math.max(0,PLEKKEN.findIndex(p=>p.id===bewaard.plek)),rit:null,F:null,opname:[],kop:0,cam:bewaard.cam||0,licht:Math.max(0,LICHT.findIndex(l=>l.id===bewaard.licht)),wie:Math.max(0,SURFERS.findIndex(b=>b.id===bewaard.wie)),board:Math.max(0,BOARDS.findIndex(b=>b.id===bewaard.board)),traag:1,pauze:false,duik:0,fade:1,fadeDoel:0,nat:0,schok:0,snel:0,H:12,tube:0,menu:true,hp:0};
const CAMS=['Volgen','Drone','Neus van het board','Eigen ogen'];

// ---------- besturing ----------
const toets={},inp={x:0,y:0,a:false,ap:false};let sprong=false,veeg=null,duim=false;
const NEEM=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'];
addEventListener('keydown',e=>{if(e.target.tagName==='SELECT')return;if(NEEM.includes(e.code)&&!(e.code==='Space'&&e.target.tagName==='BUTTON'))e.preventDefault();if(e.repeat)return;toets[e.code]=true;
 if(e.code==='Space')sprong=true;if(sp.scherm==='spel'){if(e.code==='KeyC')wisselCam();if(e.code==='KeyP'||e.code==='Escape')pauze();if(e.code==='KeyR')start()}else if(sp.scherm==='herhaling'&&(e.code==='Escape'||e.code==='Space'))stopHerhaling();
 if(e.code==='KeyM')demp();if(e.code==='KeyN')muziek()});
addEventListener('keyup',e=>{toets[e.code]=false});addEventListener('blur',()=>{for(const k in toets)toets[k]=false;if(sp.scherm==='spel'&&!sp.pauze&&sp.rit.mode!=='val')pauze()});
const cv=$('beeld');
cv.addEventListener('pointerdown',e=>{if(sp.scherm==='herhaling')return stopHerhaling();if(e.pointerType==='mouse')return;if(!veeg)veeg={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};else sprong=true});
addEventListener('pointermove',e=>{if(veeg&&e.pointerId===veeg.id){veeg.dx=clamp((e.clientX-veeg.x)/62,-1,1);veeg.dy=clamp((e.clientY-veeg.y)/70,-1,1)}});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(veeg&&e.pointerId===veeg.id)veeg=null;duim=false});
let focusKnop=false;$('focusknop').addEventListener('pointerdown',e=>{e.preventDefault();focusKnop=e.pointerId});addEventListener('pointerup',e=>{if(e.pointerId===focusKnop)focusKnop=false});addEventListener('pointercancel',()=>{focusKnop=false});
$('duim').addEventListener('pointerdown',e=>{e.preventDefault();sprong=true;duim=true});
function lees(){let x=(toets.ArrowRight||toets.KeyD?1:0)-(toets.ArrowLeft||toets.KeyA?1:0),y=(toets.ArrowUp||toets.KeyW?1:0)-(toets.ArrowDown||toets.KeyS?1:0),a=!!toets.Space||duim,ap=sprong;sprong=false;
 if(veeg){x=veeg.dx;y=Math.abs(veeg.dy)>.45?-Math.sign(veeg.dy):0}
 const g=navigator.getGamepads&&[...navigator.getGamepads()].find(Boolean);if(g){if(Math.abs(g.axes[0])>.15)x=g.axes[0];if(Math.abs(g.axes[1])>.4)y=-Math.sign(g.axes[1]);const b=g.buttons[0]&&g.buttons[0].pressed;if(b&&!lees.b)ap=true;lees.b=b;a=a||b}
 inp.f=!!(toets.ShiftLeft||toets.ShiftRight||toets.KeyF||focusKnop!==false||g&&g.buttons[5]&&g.buttons[5].pressed);inp.x=x;inp.y=y;inp.a=a;inp.ap=ap;return inp}

// ---------- van rit naar beeldtoestand ----------
function licht(q,i){const o=(Math.round(rowOfQ(q)/(NQ-1)*(LQ-1))*LI+Math.round(clamp(i/16)*(LI-1)))*4;return[Golf.L[o],Golf.L[o+2]]}
function toestand(r){
 const L=r.mode==='lucht'||r.mode==='val'?[1,1]:licht(r.q,r.i),prev=sp.F||{zon:L[1],ao:L[0]};
 const F={t:r.t,xb:r.xb,amp:r.amp,qmax:r.qmax,J:{...r.J},o:r.o,f:r.f,n:r.n,x:r.x,i:r.i,s:r.s,dpsi:r.dpsi,q:r.q,p:r.p,mode:r.mode,nat:r.mode==='tow'||r.mode==='rit'||r.mode==='klaar',plons:r.plons,spit:r.spit,tube:r.mode==='rit'?r.tube:0,diep:r.diep,score:r.score,wie:SURFERS[sp.wie],kl1:r.b.kl1,kl2:r.b.kl2,
  zon:lerp(prev.zon,L[1],.15),ao:lerp(prev.ao,.3+.7*L[0],.15)};
 const T=r.skiT,dx=9.5+Math.min(46,T*7.5),i=lerp(6.35,10.9,sstep(.4,5,T)),x=r.mode==='val'?r.rdb.sx||(r.rdb.sx=r.x)+dx:r.x+dx;
 if(T<20&&Golf.q(x)<-1.5&&r.mode!=='val'){const g=Golf.op(x,i),e1=V.norm(g.Px),e2=V.cross(e1,g.n),h=T>0?-.12*Math.min(1,T):.25,f=V.norm(V.add(V.mul(e1,Math.cos(h)),V.mul(e2,Math.sin(h)))),b={o:V.mad(g.p,g.n,.0),f,n:g.n,r:V.cross(f,g.n)};
  F.ski={...b,J:zit(b),v:15,d:dx};if(r.mode==='tow'){const m=V.mix(r.J.haR,r.J.haL,.15);F.touw=[V.add(b.o,V.add(V.mul(b.f,-1.6),V.mul(b.n,.55))),m]}}
 return F}

// ---------- camera ----------
const cam={e:[0,5,9],l:[0,0,0],fov:1,f:[1,0,0],r:[0,0,1],u:[0,1,0],rol:0,kop:false,mode:-1,tt:0,
 richt(){this.f=V.norm(V.sub(this.l,this.e));let r=V.norm(V.cross(this.f,this.kop&&this.op?this.op:[0,1,0]));let u=V.cross(r,this.f);if(this.rol){r=V.rot(r,this.f,this.rol);u=V.rot(u,this.f,this.rol)}this.r=r;this.u=u},
 stap(F,mode,dt,film){
  const H=sp.H,p=F.J.bekken,hs=H/13,tube=sstep(.05,.6,F.tube),snap=mode!==this.mode;let e,l,fov=1.02,k=5,kl=9;this.kop=false;
  if(film!==undefined){ // filmcamera's voor menu en herhaling
   const t=F.t,c=film%5;
   if(c===0){e=V.add(p,[13+3*Math.sin(t*.2),2.2,10*hs]);l=V.add(p,[-5,2.4*hs,-1]);fov=.86}
   else if(c===1){e=V.add(p,[-9,1.8,5]);l=V.add(p,[7,1.2,-.5]);fov=1.0}
   else if(c===2){e=V.add(p,[24,H*.95,31*hs]);l=V.add(p,[-7,H*.18,-3]);fov=.72}
   else if(c===3){e=V.add(p,[3.3,.35,1.5]);l=V.add(p,[-.6,.2,-1.05]);fov=.82}
   else{e=V.add(p,[-30,H*1.35,18*hs]);l=V.add(p,[14,0,0]);fov=.8}
   k=2.6}
  else if(mode===1){e=V.add(p,[17,5.5*hs,17*hs]);l=V.add(p,[-3.5,2.2*hs,-2]);fov=.88;k=3}
  else if(mode===2&&F.mode!=='val'){e=V.add(F.o,V.add(V.mul(F.f,1.55),V.mul(F.n,.62)));l=V.add(p,V.mul(F.f,-1.2));fov=1.45;k=60;kl=60}
  else if(mode===3&&F.mode!=='val'){const kd=V.norm(V.add(V.norm(V.cross([0,1,0],F.J.kijk)),[.1,0,-.38]));e=V.add(F.J.kruin,V.add(V.mul(kd,.10),[0,-.05,0]));l=V.add(e,V.add(V.mul(kd,5),[0,-1.15,0]));fov=1.3;k=40;kl=16;this.kop=true;this.op=V.norm(V.mix([0,1,0],F.n,.35))}
  else{ // volgen: laag en achter de surfer, iets voor de golf zodat de wand torent
   e=V.add(p,[-6.3-1.3*hs,1.05+.5*hs,3.7*hs+.6]);l=V.add(p,[6,.45+.32*hs,-1.2*hs]);
   if(F.mode==='tow'){const a=sstep(0,6,F.t);e=V.mix(V.add(p,[-11,5.4,9]),e,a*a);l=V.mix(V.add(p,[3,-.5,-1]),l,a)}
   if(F.mode==='lucht'){e=V.add(e,[-1,-.4,1.5]);l=V.add(p,[2,0,-.5])}
   if(F.mode==='val'){e=V.add(p,[-9,3.6,11*hs]);l=p;k=2;kl=4}
   if(tube>0){const cx=p[0]-5.4,a=Golf.punt(cx,4.6),b=Golf.punt(cx,8.1),m=V.mix(a,b,.42);e=V.mix(e,[cx,Math.max(m[1],p[1]+.15),m[2]],tube);l=V.mix(l,V.add(p,[6,.25,.7]),tube);fov=lerp(fov,1.22,tube)}
   fov+=.16*sstep(14,27,F.s)}
  if(this.kop||mode===2&&film===undefined);else for(let n=0;n<3;n++){const a=Golf.afstand(e);if(a.d<1.05)e=V.mad(e,a.n,1.05-a.d+.02)}
  if(film!==undefined&&(film!==this.film))this.vast=true;if(snap)this.vast=true;this.film=film;this.mode=mode;
  // meebewegen met de surfer: alleen de afstand tot de surfer wordt gladgestreken
  const re=V.sub(e,p),rl=V.sub(l,p);if(this.vast||!this.re){this.re=re;this.rl=rl;this.fov=fov;this.vast=false}
  for(let c=0;c<3;c++){this.re[c]=damp(this.re[c],re[c],k,dt);this.rl[c]=damp(this.rl[c],rl[c],kl,dt)}this.fov=damp(this.fov,fov,3,dt);
  this.e=V.add(p,this.re);this.l=V.add(p,this.rl);
  if(!this.kop){const a=Golf.afstand(this.e);if(a.d<.55)this.e=V.mad(this.e,a.n,.55-a.d)}
  const q=sstep(-1.2,.8,F.q)*.5+sp.schok*2.2+clamp((F.s-15)/40),t=F.t,z=.022*q*(mode===2?.4:1)*(film===undefined?1:.3);
  this.e=V.add(this.e,[Math.sin(t*23.1)*z,Math.sin(t*29.7+1)*z,Math.sin(t*19.3+2)*z]);this.l=V.add(this.l,[0,Math.sin(t*21.7)*z*2,Math.sin(t*17.9)*z*2]);
  this.rol=damp(this.rol,film===undefined&&mode===0&&F.mode==='rit'?clamp(-F.dpsi*.035,-.09,.09):0,3,dt);this.richt()}
};
function wisselCam(){sp.cam=(sp.cam+1)%4;bewaard.cam=sp.cam;bewaar();meld('Camera: '+CAMS[sp.cam])}

// ---------- schermen ----------
const toon=n=>{for(const k of['menu','hud','pauze','uitslag','herhaal'])$(k).hidden=!n.includes(k);document.body.classList.toggle('speelt',n.includes('hud'))};
function meld(tekst,pt,groot){const d=document.createElement('div');d.className=groot?'groot':'';d.textContent=tekst;if(pt){const b=document.createElement('b');b.textContent='+'+nl(pt);d.append(' ',b)}const m=$('meldingen');m.append(d);while(m.children.length>4)m.firstChild.remove();setTimeout(()=>d.remove(),2100)}
function lijst(){$('plekken').innerHTML=PLEKKEN.map((p,k)=>`<button id="plek-${p.id}" aria-pressed="${k===sp.plek}"><span><b>${p.naam}</b><i>${p.land}</i></span><em>${p.meter} m</em></button>`).join('');
 PLEKKEN.forEach((p,k)=>$('plek-'+p.id).onclick=()=>{if(k!==sp.plek)kies(k)});const p=PLEKKEN[sp.plek],r=bewaard['r_'+p.id];$('uitleg').textContent=p.tekst;keuzes();$('record').textContent=r?'Jouw record hier: '+r.toFixed(1).replace('.',',')+' van de 10':'Nog geen record op deze plek'}
const sterren=id=>bewaard['s_'+id]||[0,0,0],totaal=()=>PLEKKEN.reduce((a,p)=>a+sterren(p.id).reduce((x,y)=>x+y,0),0);
function keuzes(){const id=PLEKKEN[sp.plek].id,s=sterren(id),n=totaal();if(BOARDS[sp.board].nodig>n)sp.board=0;
 $('opdrachten').innerHTML=OPDRACHTEN[id].map((o,k)=>`<li class="${s[k]?'klaar':''}">${s[k]?'★':'☆'} ${o[0]}</li>`).join('');$('sterren').textContent=n+' van 12 sterren';
 $('licht').innerHTML=LICHT.map((l,k)=>`<option value="${k}"${k===sp.licht?' selected':''}>${l.naam}</option>`).join('');
 $('board').innerHTML=BOARDS.map((b,k)=>`<option value="${k}"${k===sp.board?' selected':''}${b.nodig>n?' disabled':''}>${b.naam}${b.nodig>n?', '+b.nodig+' ★':''}</option>`).join('');$('boardtekst').textContent='Board '+BOARDS[sp.board].naam+': '+BOARDS[sp.board].tekst.toLowerCase()+'.';
 $('wie').innerHTML=SURFERS.map((b,k)=>`<option value="${k}"${k===sp.wie?' selected':''}>${b.naam}</option>`).join('')}
let bezig=false;
let wachtrij=[];
function overgang(f){wachtrij.push(f);if(bezig)return;bezig=true;sp.fadeDoel=1;setTimeout(()=>{const w=wachtrij;wachtrij=[];bezig=false;for(const g of w)g();sp.fadeDoel=0},380)}
function zetPlek(k){sp.plek=k;const pl=plekMet(k,sp.licht);sp.H=pl.H;if(Beeld.pl!==pl)Beeld.plek(pl);bewaard.plek=pl.id;bewaar()}
function kies(k){sp.plek=k;lijst();overgang(()=>{zetPlek(k);nieuw(true)})}
function nieuw(auto){FX.reset();sp.F=null;sp.rit=new Rit(plekMet(sp.plek,sp.licht),{auto,board:BOARDS[sp.board]});sp.traag=1;cam.vast=true;sp.duik=0;sp.nat=0;sp.tijd=0;sp.klok=0;sp.valT=0;sp.tip=0;if(auto)for(let k=0;k<1500;k++)sp.rit.stap(1/120,inp)}
function menu(){overgang(()=>{sp.scherm='menu';sp.menu=true;sp.pauze=false;toon(['menu']);lijst();nieuw(true)})}
function start(){Geluid.start();overgang(()=>{zetPlek(sp.plek);sp.scherm='spel';sp.menu=false;sp.pauze=false;sp.opname=[];sp.opT=0;sprong=false;toon(['hud']);$('meldingen').innerHTML='';nieuw(false);cam.mode=-1;hudVast();if(document.activeElement)document.activeElement.blur()})}
function pauze(){sp.pauze=!sp.pauze;toon(sp.pauze?['hud','pauze']:['hud']);if(sp.pauze)$('verder').focus();else document.activeElement.blur()}
function demp(){const a=Geluid.demp();document.querySelectorAll('.geluid').forEach(b=>b.textContent=a?'Geluid uit':'Geluid aan')}
function muziek(){Geluid.muziek=!Geluid.muziek;document.querySelectorAll('.muziek').forEach(b=>b.textContent=Geluid.muziek?'Muziek uit':'Muziek aan')}
function uitslag(){
 const r=sp.rit,j=r.jury(),s=[...j].sort((a,b)=>a-b).slice(1,4),tot=Math.round((s[0]+s[1]+s[2])/3*10)/10,p=PLEKKEN[sp.plek],oud=bewaard['r_'+p.id]||0,rec=tot>oud;if(rec){bewaard['r_'+p.id]=tot;bewaar()}
 {const st=[...sterren(p.id)],voor=totaal(),nieuwe=[];OPDRACHTEN[p.id].forEach((o,k)=>{if(!st[k]&&o[1](r,tot)){st[k]=1;nieuwe.push(k)}});bewaard['s_'+p.id]=st;bewaar();const na=totaal(),vrij=BOARDS.filter(b=>b.nodig>voor&&b.nodig<=na);
  $('u-opdrachten').innerHTML=OPDRACHTEN[p.id].map((o,k)=>`<li class="${st[k]?'klaar':''} ${nieuwe.includes(k)?'nieuw':''}">${st[k]?'★':'☆'} ${o[0]}</li>`).join('')+vrij.map(b=>`<li class="nieuw">Nieuw board vrij: ${b.naam}</li>`).join('');if(nieuwe.length)Geluid.toon(true)}
 $('u-titel').textContent=r.einde.soort==='val'?'Wipeout':tot>=9?'Perfecte golf':tot>=7?'Wat een golf':'Rit uitgesurft';$('u-reden').textContent=r.einde.reden;
 $('u-cijfer').textContent=tot.toFixed(1).replace('.',',');$('u-record').textContent=rec?'Nieuw record op '+p.naam:'Record op '+p.naam+': '+oud.toFixed(1).replace('.',',');
 const lo=j.indexOf(Math.min(...j)),hi=j.lastIndexOf(Math.max(...j));$('u-jury').innerHTML=j.map((x,k)=>`<li class="${k===lo||k===hi?'weg':''}">${x.toFixed(1).replace('.',',')}</li>`).join('');
 const best=[...r.tricks].sort((a,b)=>b.pt-a.pt).slice(0,4);$('u-tricks').innerHTML=best.map(t=>`<li><span>${t.naam}</span><b>${nl(t.pt)}</b></li>`).join('')||'<li><span>Geen tricks deze keer</span></li>';
 $('u-feiten').innerHTML=[['Punten',nl(r.score)],['Topsnelheid',nl(r.top*3.6)+' km/u'],['In de tube',r.tubeTot.toFixed(1).replace('.',',')+' s'],['Afstand',nl(Math.min(r.x,9999))+' m']].map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
 sp.scherm='uitslag';sp.kop=0;sp.duik=0;toon(['uitslag']);FX.reset();sp.film=0;$('opnieuw').focus()}
function herhaling(){sp.scherm='herhaling';sp.kop=0;FX.reset();toon(['herhaal'])}
function stopHerhaling(){sp.scherm='uitslag';toon(['uitslag'])}

// ---------- hud ----------
const hud={};function hudVast(){for(const k of['punten','keer','snelheid','tube','balans','afstand','tip'])hud[k]=$('h-'+k);$('h-hoogte').textContent=PLEKKEN[sp.plek].meter+' m';hud.oud={};hud.sc=0}
const zetT=(k,v)=>{if(hud.oud[k]!==v){hud.oud[k]=v;hud[k].textContent=v}};
const dw=$('doorsnede'),dx=dw.getContext('2d');
function tekenDoorsnede(F){const w=dw.width,h=dw.height,s=h*.70/1.05;dx.clearRect(0,0,w,h);const q=F.q,ox=w*.40,oy=h*.88;dx.beginPath();for(let k=0;k<=80;k++){const a=Golf.smp(Golf.A,q,k/5,[0,0,0,0]);dx.lineTo(ox+a[0]*s,oy-a[1]*F.amp*s)}dx.lineTo(0,h);dx.lineTo(w,h);dx.closePath();dx.fillStyle='rgba(140,225,215,.30)';dx.fill();
 dx.beginPath();for(let k=0;k<=80;k++){const a=Golf.smp(Golf.A,q,k/5,[0,0,0,0]);dx.lineTo(ox+a[0]*s,oy-a[1]*F.amp*s)}dx.strokeStyle='#eafffb';dx.lineWidth=3;dx.lineJoin='round';dx.stroke();
 const p=F.J.bekken;dx.beginPath();dx.arc(ox+p[2]/sp.H*s,oy-p[1]/sp.H*s,8,0,7);dx.fillStyle='#ff4b1f';dx.fill();dx.lineWidth=2.5;dx.strokeStyle='#fff';dx.stroke();
 $('naald').style.left=clamp(((q+2.6)/6.2))*100+'%'}
const TOUCH=matchMedia('(pointer:coarse)').matches;
function tip(r){const eerste=!bewaard.uitleg;if(r.mode==='tow')return r.t>1.2?(TOUCH?'Tik op de knop om het touw los te laten':'Spatie: laat het touw los'):'';if(r.mode!=='rit'||!eerste&&r.t>14)return'';
 if(r.q<-1.7)return TOUCH?'Veeg omlaag: rem af tot de golf je inhaalt':'↓ Rem af, laat de golf je inhalen';if(r.q>2.1)return TOUCH?'Veeg omhoog: pomp naar buiten':'↑ Pomp! De tube klapt achter je dicht';if(r.q>.45)return TOUCH?'Houd de knop vast om te hurken':'Spatie vasthouden: hurken voor balans';
 if(r.i<3.4)return TOUCH?'Veeg naar links: bottom turn':'← Bottom turn, stuur de wand weer op';if(r.i>6.3)return TOUCH?'Veeg naar rechts, of tik voor een sprong':'→ Snap naar beneden, of spatie voor een sprong';
 return TOUCH?'Links is omhoog, rechts is omlaag':'← omhoog, → omlaag, ↓ om in de tube te zakken'}
function hudStap(F,r,dt){hud.sc=damp(hud.sc,r.score,8,dt);zetT('punten',nl(hud.sc));zetT('keer',r.mult>1?'×'+r.mult.toString().replace('.',','):'');zetT('snelheid',nl(F.s*3.6));const tb=F.tube>.25?F.tube.toFixed(1).replace('.',','):'';zetT('tube',tb);$('tubekader').classList.toggle('aan',!!tb);
 $('h-focus').style.transform='scaleX('+r.focus.toFixed(3)+')';hud.balans.style.transform='scaleX('+r.stab.toFixed(3)+')';$('balanskader').classList.toggle('laag',r.stab<.4);hud.afstand.style.transform='scaleX('+clamp(r.x/r.lengte).toFixed(4)+')';zetT('tip',tip(r));
 if(((sp.klok++)&1)===0)tekenDoorsnede(F)}

// ---------- hoofdlus ----------
let vorig=0,traag=0,telt=0,som=0;
function lus(nu){requestAnimationFrame(lus);const dt=Math.min(.05,Math.max(.001,(nu-vorig)/1000));
 // resolutie past zich aan de grafische kaart aan
 const ruw=nu-vorig;vorig=nu;if(sp.scherm!=='laden'&&!document.hidden&&!sp.vastSchaal){som+=Math.min(ruw,400);if(++telt>=45||som>1100&&telt>=4){const g=som/telt;telt=som=0;if(g>23&&Beeld.schaal>.5)Beeld.schaal=Math.max(.5,Beeld.schaal*.86);if(g>30&&FX.dicht>.4)FX.dicht*=.8}}
 if(sp.scherm!=='laden')stap(dt)}
function stap(dt){
 sp.fade=damp(sp.fade,sp.fadeDoel,9,dt);let F,film,doe=dt;
 if(sp.scherm==='uitslag'||sp.scherm==='herhaling'){ // opname afspelen
  const n=sp.opname.length,laatste=sp.opname[n-1];let v=1;const rest=(n-sp.kop)/60;if(laatste.mode==='val'&&rest<4.2)v=.42;else if(sp.opname[sp.kop|0].mode==='lucht'||sp.opname[sp.kop|0].tube>.3)v=.6;
  const k0=sp.kop|0;sp.kop+=dt*60*v;if(sp.kop>=n-2){sp.kop=0;FX.reset()}F=sp.opname[sp.kop|0];film=Math.floor(F.t/7.5)%5;if(F.mode==='val')film=0;if(F.tube>.4)film=film%2?3:1;if((sp.kop|0)<k0)cam.vast=true;doe=dt*v;Object.assign(Golf,{t:F.t,xb:F.xb,amp:F.amp,qmax:F.qmax});
  sp.nat=damp(sp.nat,0,2,dt);sp.schok=0;sp.duik=damp(sp.duik,0,8,dt)}
 else{
  const r=sp.rit;if(sp.pauze)doe=0;
  if(sp.scherm==='spel'&&!sp.pauze&&(r.mode==='rit'||r.mode==='lucht')){const wil=(toets.ShiftLeft||toets.ShiftRight||toets.KeyF||focusKnop!==false||inp.f)&&r.focus>.01;if(wil&&sp.traag>.9&&!sp.fz)Geluid.klap(.3,300,.7);sp.fz=wil;sp.traag=damp(sp.traag,wil?.34:1,10,dt);if(wil)r.focus=Math.max(0,r.focus-dt*.24)}else sp.traag=1;
  doe*=sp.traag;
  if(r.mode==='val'){sp.valT+=dt;if(sp.valT<1.5)doe*=.42}
  if(doe>0){const i=sp.scherm==='spel'?lees():inp,m0=r.mode,n=Math.ceil(doe*125);for(let k=0;k<n;k++){r.stap(doe/n,i);i.ap=false}
   if(sp.scherm==='spel'){for(const p of r.pop){meld(p.naam,p.pt,p.groot);Geluid.toon(p.groot);if(p.groot)Geluid.klap(.25,900,.6)}
    if(m0!==r.mode){if(r.mode==='val'){Geluid.klap(1.2,500,2.6);sp.schok=1}else if(r.mode==='lucht')Geluid.klap(.4,1600,.5);else if(m0==='lucht'){Geluid.klap(.6,900,.7);sp.schok=.5}}
    if(r.spit===1)Geluid.klap(.8,1200,1.2)}
   r.pop.length=0}
  F=doe>0||!sp.F?toestand(r):sp.F;sp.F=F;
  if(sp.scherm==='spel'&&doe>0){sp.opT=(sp.opT||0)+doe;if(sp.opT>=1/60||!sp.opname.length){sp.opT=Math.max(0,sp.opT-1/60);if(sp.opname.length<9000)sp.opname.push(F)}}
  if(sp.scherm==='menu'){film=[0,2,1,3,4][Math.floor(r.t/9)%5];if(cam.toonWie>r.t&&cam.toonWie-r.t<7)film=3;if(F.tube>.5&&film===2)film=1;if(r.mode==='klaar'||r.t>68)if(!bezig)overgang(()=>nieuw(true))}
  // water op de lens, onder water, einde van de rit
  const nat=r.mode==='val'?1:F.tube>.5||F.q>.4&&F.mode==='rit'?.5:F.spit>.3?1:.0;sp.nat=damp(sp.nat,sp.scherm==='spel'&&sp.cam!==1?nat:0,nat>sp.nat?4:.7,dt);
  sp.schok=damp(sp.schok,0,2.2,dt);
  if(sp.scherm==='spel'){if(r.mode==='val'){sp.duik=damp(sp.duik,sp.valT>2.4&&sp.valT<6?1:0,sp.valT<6?3.5:5,dt);if(sp.valT>6.1&&!sp.pauze){einde()}}else if(r.mode==='klaar'&&r.uit>2.6)einde();hudStap(F,r,dt)}}
 const mode=sp.cam;cam.stap(F,film===undefined?mode:9,Math.max(doe,dt*.3),film);if(doe>0){FX.stap(F,cam,Math.min(doe,.04),Beeld.pl)}
 sp.tube=F.tube;sp.snel=damp(sp.snel,film===undefined?sstep(17,28,F.s)*1.1:0,3,dt);
 Beeld.teken(F,cam,{nat:sp.nat,duik:sp.duik,snel:sp.snel,fade:sp.fade,licht:.35*sstep(.2,1.4,F.tube)});Geluid.stap(sp.pauze?{...F,nat:false,q:-3,ski:null}:F,sp)}
function einde(){if(bezig)return;bewaard.uitleg=1;bewaar();overgang(uitslag)}

// ---------- opstarten ----------
const stappen=[['Golf beeldhouwen',()=>Golf.bakeVorm()],['Water en licht',()=>{FX.reset();if(!Beeld.init(cv))throw new Error('geen-webgl')}],['Surfer en board',()=>Beeld.modellen()],['Lucht en kust',()=>zetPlek(sp.plek)],['Eerste set',()=>nieuw(true)]];
async function laad(){for(let k=0;k<stappen.length;k++){$('laadtekst').textContent=stappen[k][0];$('laadbalk').style.transform='scaleX('+(k+.4)/stappen.length+')';await new Promise(r=>setTimeout(r,30));
  try{stappen[k][1]()}catch(e){console.error(e);$('laadtekst').textContent=e.message==='geen-webgl'?'Je browser ondersteunt WebGL2 niet. Probeer een recente versie van Chrome, Edge, Firefox of Safari.':'Er ging iets mis bij het starten: '+String(e.message).slice(0,160);$('laadbalk').parentNode.hidden=true;return}}
 $('laden').hidden=true;sp.scherm='menu';toon(['menu']);lijst();requestAnimationFrame(t=>{vorig=t;lus(t)})}
$('licht').onchange=e=>{sp.licht=+e.target.value;bewaard.licht=LICHT[sp.licht].id;kies(sp.plek)};$('board').onchange=e=>{sp.board=+e.target.value;bewaard.board=BOARDS[sp.board].id;bewaar();kies(sp.plek)};$('wie').onchange=e=>{sp.wie=+e.target.value;bewaard.wie=SURFERS[sp.wie].id;bewaar();cam.toonWie=sp.rit.t+6};$('start').onclick=start;$('opnieuw').onclick=start;$('verder').onclick=pauze;$('herstart').onclick=start;for(const k of['naarmenu','naarmenu2'])$(k).onclick=menu;$('kijk').onclick=herhaling;$('stopkijk').onclick=stopHerhaling;$('camknop').onclick=wisselCam;$('pauzeknop').onclick=pauze;
document.querySelectorAll('.geluid').forEach(b=>b.onclick=()=>{Geluid.start();demp()});document.querySelectorAll('.muziek').forEach(b=>b.onclick=()=>{Geluid.start();muziek()});
document.addEventListener('visibilitychange',()=>{if(Geluid.c)document.hidden?Geluid.c.suspend():Geluid.c.resume()});
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();location.reload()});
// ingang voor tests: window.__golf
window.__golf={sp,cam,stap,start,nieuw,zetPlek,toon,uitslag,PLEKKEN,toestand};
hudVast();laad();
}
