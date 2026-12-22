'use strict';
/* Natuurkunde en spelregels van een rit. Heeft geen beeld nodig en is dus los te testen.
   Het board glijdt met snelheid s in richting psi over water dat zelf met W de wand op stroomt. */
const GR=9.81;
class Rit{
 constructor(plek,opties={}){
  this.pl=plek;this.auto=!!opties.auto;this.b=opties.board||BOARDS[0];this.maxMult=1;this.focus=.5;this.t=0;this.mode='tow';this.x=0;this.i=6.1;this.psi=.5;this.s=15;this.stab=1;this.score=0;
  this.mult=1;this.multT=0;this.tube=0;this.tubeTot=0;this.tubeMax=0;this.diep=0;this.tricks=[];this.pop=[];this.stuur=0;this.turn=null;this.dpsi=0;
  this.hv=0;this.hp=0;this.schok=0;this.kr=0;this.v=[14,0,0];this.spin=0;this.top=0;this.einde=null;this.uit=0;this.spit=0;this.spitT=rnd(3,6);this.grab=0;this.hurk=.35;this.buig=0;this.leun=0;this.draai=.7;this.gew=0;
  this.lucht=0;this.plons=0;this.amp=.9;this.qmax=99;this.pomp=0;this.J=null;this.rd=null;this.seed=rnd(100);this.wtijd=0;this.skiT=0;this.fase=0;this.vel=[14,0,0];this.n=[0,1,0];this.f=[1,0,0];this.op=[0,1,0];
  Golf.H=plek.H;Golf.Wc=.93*Math.sqrt(GR*plek.H);Golf.chop=plek.chop*Math.min(1.8,plek.H/12);Golf.t=0;Golf.amp=this.amp;Golf.qmax=99;
  this.lengte=640;this.k=.0118*Math.pow(12/plek.H,.55)*this.b.k;this.xb=-6.5*plek.H;this.sync();this.plaats(Golf.op(this.x,this.i),0);this.pose(1/60)}
 sync(){Golf.t=this.t;Golf.xb=this.xb;Golf.amp=this.amp;Golf.qmax=this.qmax}
 meld(naam,pt,groot=false){this.pop.push({naam,pt:Math.round(pt),groot,t:this.t})}
 punten(p){this.score+=p*this.mult}
 trick(naam,p,groot){const pt=p*this.mult;this.score+=pt;this.tricks.push({naam,pt:Math.round(pt)});this.meld(naam,pt,groot);this.mult=Math.min(5,this.mult+.5);this.maxMult=Math.max(this.maxMult,this.mult);this.multT=6;this.focus=Math.min(1,this.focus+(groot?.28:.14))}
 val(reden){if(this.mode==='val'||this.mode==='klaar')return;this.mode='val';this.einde={soort:'val',reden};this.wtijd=0;this.plons=1;this.rd=new Ragdoll(this.J,this.vel);this.rdb={o:this.o.slice(),v:V.add(this.vel,[rnd(-2,2),6,2]),f:this.f.slice(),n:this.n.slice(),w:V.norm([rnd(-1,1),rnd(-1,1),rnd(-1,1)])}}
 klaar(soort,reden){if(this.mode==='klaar'||this.mode==='val')return;this.mode='klaar';this.einde={soort,reden};this.uit=0}
 // eenvoudige automatische surfer voor het menu en de tests
 piloot(){const g=Golf.op(this.x,this.i),q=g.q,trim=Math.asin(clamp(g.W/Math.max(this.s,1),-.95,.95));
  const wil=q<-.9?3.9+.5*Math.sin(this.t*.8):4.6+1.25*Math.sin(this.t*1.05);
  let d=trim+clamp((this.i-wil)*.55,-1,.8)-this.psi;return{x:clamp(d*2.2,-1,1),y:q>.95?1:q<-.4?-1:0,a:false,ap:false}}
 stap(dt,inp){
  this.t+=dt;if(this.auto)inp=this.piloot();const H=this.pl.H;
  this.stuur=damp(this.stuur,inp.x,9,dt);
  if(this.multT>0&&(this.multT-=dt)<=0)this.mult=1;
  this.spit=Math.max(0,this.spit-dt*1.6);this.plons=Math.max(0,this.plons-dt*1.5);
  // ---- breekpunt: loopt met secties, haalt een vluchter in en gunt diepe surfers een kans
  const qs=Golf.q(this.x);let c=this.pl.peel*(1+this.pl.ritme*Math.sin(this.t*.47+this.seed)*Math.sin(this.t*.21+this.seed*2)+.06*Math.min(1,this.t/60));
  if(this.mode==='tow'){const doel=lerp(-5.6,-2.4,sstep(0,6,this.t));this.xb=this.x+doel*H;this.amp=lerp(.88,1,sstep(0,6,this.t))}
  else{if(qs<-.95)c+=(-.95-qs)*H*.75;if(qs>1.5&&this.tube<2.5)c*=.94;if(this.tube>1.5)c*=1+Math.min(.6,(this.tube-1.5)*.055);this.xb+=c*dt}
  if(this.x>this.lengte&&this.mode!=='val'){this.fase+=dt/8;const f=Math.min(1,this.fase);this.qmax=lerp(4,-3.4,Math.min(1,f*1.3));this.amp=lerp(1,.4,f*f);if(f>=1)this.klaar('kanaal','Je hebt de hele golf gehaald, tot in het kanaal.')}
  this.sync();
  if(this.mode==='tow')this.stapTow(dt,inp);else if(this.mode==='rit')this.stapRit(dt,inp);else if(this.mode==='lucht')this.stapLucht(dt,inp);
  else if(this.mode==='val')this.stapVal(dt);else{this.uit+=dt;this.i=Math.min(15,this.i+dt*(this.einde.soort==='uit'?1.1:0));this.s=damp(this.s,7,.6,dt);const g=Golf.op(this.x,this.i);this.x+=dt*this.s;this.psi=damp(this.psi,0,1.5,dt);this.plaats(g,dt)}
  this.skiT+=this.mode==='tow'?0:dt;
  if(this.mode!=='val')this.pose(dt);
 }
 stapTow(dt,inp){this.x+=dt*14.5;this.i=6.0+.18*Math.sin(this.t*.9);const g=Golf.op(this.x,this.i);this.psi=.22+.12*Math.sin(this.t*1.1);this.s=14.5;this.plaats(g,dt);this.vel=[14.5,0,0];
  if(this.t>1.2&&(inp.ap||this.auto&&this.t>3)||this.t>7){this.mode='rit';this.psi=.62;this.s=15;const laat=clamp((this.t-3)/3.5);if(!this.auto)this.trick(laat>.75?'Late drop':'Losgelaten',laat>.75?350:100,laat>.75)}}
 plaats(g,dt){ // board op het water leggen
  const e1=V.norm(g.Px),e2=V.cross(e1,g.n);this.f=V.norm(V.add(V.mul(e1,Math.cos(this.psi)),V.mul(e2,Math.sin(this.psi))));this.nw=g.n;this.p=g.p;this.q=g.q;this.F=g.F}
 stapRit(dt,inp){
  const H=this.pl.H,g=Golf.op(this.x,this.i),e1=V.norm(g.Px),e2=V.cross(e1,g.n);
  const hurk=inp.a?1:0,wend=this.b.wend*(2.5-.7*hurk)*clamp(this.s/13,.55,1.15);
  const trim=Math.asin(clamp(g.W/Math.max(this.s,2),-.97,.97));
  let dp=this.stuur*wend;if(Math.abs(inp.x)<.08)dp+=clamp(wrap(trim-this.psi),-1.2,1.2)*2.1;
  this.dpsi=damp(this.dpsi,dp,14,dt);this.psi=wrap(this.psi+this.dpsi*dt);
  const dir=V.add(V.mul(e1,Math.cos(this.psi)),V.mul(e2,Math.sin(this.psi)));
  this.pomp=damp(this.pomp,inp.y>0?1:0,6,dt);this.kr=damp(this.kr,inp.y<0?1:0,6,dt);
  let a=-GR*dir[1]-this.k*this.s*this.s+this.pomp*2.3-this.kr*(4.2+.12*this.s)-Math.abs(this.dpsi)*this.s*.055;
  if(g.F>.6&&g.q>.8)a-=this.s*.35*g.F;
  this.s=clamp(this.s+a*dt,2.5,32);
  const Vw=V.add(V.mul(dir,this.s),V.mul(e2,-g.W)),A=V.dot(g.Px,g.Px),B=V.dot(g.Px,g.Pi),C=V.dot(g.Pi,g.Pi),r1=V.dot(Vw,g.Px),r2=V.dot(Vw,g.Pi),D=A*C-B*B||1;
  this.x+=(r1*C-r2*B)/D*dt;this.i=clamp(this.i+(r2*A-r1*B)/D*dt,.4,13);this.vel=Vw;this.top=Math.max(this.top,this.s);
  const g2=Golf.op(this.x,this.i);this.plaats(g2,dt);
  // schokken van hobbels
  const hv=(g2.h-this.hp)/dt,ac=clamp((hv-this.hv)/dt,-60,60);this.hp=g2.h;this.hv=hv;this.schok=damp(this.schok,ac,18,dt);
  let verlies=Math.max(0,Math.abs(this.schok)-10)*.012*(hurk?.35:1);
  const q=g2.q,tip=Golf.punt(this.x,9),hoofd=V.mad(this.p,g2.n,1.2);
  // ---- tube
  const inTube=q>.45&&q<3.4&&this.i<7.8&&this.p[2]<tip[2]-.6&&tip[1]<this.p[1]+H*.5;
  if(inTube){this.tube+=dt;this.focus=Math.min(1,this.focus+dt*.07);this.tubeTot+=dt;this.diep=clamp((q-.4)/2);this.punten(dt*(130+320*this.diep));this.multT=Math.max(this.multT,2);verlies+=(this.diep*.05+Math.max(0,this.tube-3)*.03)*(hurk?.4:1);
   if((this.spitT-=dt)<0){this.spit=1;this.spitT=rnd(4,8);this.s+=3.5}}
  else if(this.tube>0){this.uitT=(this.uitT||0)+dt;if(this.uitT>.35){if(this.tube>.7){this.tubeMax=Math.max(this.tubeMax,this.tube);this.trick('Tube '+this.tube.toFixed(1).replace('.',',')+' s',250+this.tube*220,true)}this.tube=0;this.uitT=0}}
  if(inTube)this.uitT=0;else this.diep=Math.max(0,this.diep-dt*2);
  // ---- punten voor kritisch surfen
  if(!this.auto||1)this.punten(dt*(12+55*sstep(-1.6,0,q)*sstep(2.6,4.5,this.i)));
  this.manoeuvre(dt,q);
  // ---- gevaar
  if(g2.F>.62&&q>.8&&!inTube)verlies+=(g2.F)*.85;
  if(q>2.55)verlies+=(q-2.5)*.9;
  if(this.i<3.1&&Math.sin(this.psi)>.93&&this.s>19)verlies+=.8;
  if(Math.abs(this.dpsi)>2.2&&this.s>20)verlies+=.10;
  verlies+=this.pomp*.02;
  this.stab=clamp(this.stab+(verlies>0.03?-verlies*this.b.bal*(this.pl.H>16?.8:1)*(.8+.1*this.pl.moeilijk):(.16+.10*hurk))*dt);
  if(this.auto)this.stab=Math.max(this.stab,.3);
  const ld=Math.hypot(hoofd[2]-tip[2],(hoofd[1]-tip[1]));
  if(q>-.05&&q<1.35&&ld<1.05+H*.018&&this.i<8)return this.val('De lip kwam recht op je neer.');
  if(q>3.25)return this.val('Het schuim haalde je in.');
  if(this.stab<=0)return this.val(g2.F>.6?'Het witte water sloeg je van je board.':this.i<3.2?'Je neus dook onder in de bodem van de golf.':'Je verloor je balans op volle snelheid.');
  if(this.i>7.7&&q>-1.15&&!this.auto)return this.val('Over the falls: de lip nam je mee naar beneden.');
  if(this.auto&&this.i>7.4)this.i=7.4;
  if(this.i>11&&q<=-1.15){if(this.t>12)this.trick('Kick out',200,true);return this.klaar('uit','Je bent netjes over de schouder uitgestapt.')}
  if(inp.ap&&this.i>5.1&&this.vel[1]>-2&&!inTube)this.spring();
 }
 spring(){this.mode='lucht';this.lucht=0;this.spin=0;this.vel=[this.vel[0]*.98,Math.max(0,this.vel[1])*.45+(6.4+this.pl.H*.05)*this.b.sprong,3.1*Math.max(1,this.pl.H/13)];this.pa=this.p.slice();this.spinV=0}
 stapLucht(dt,inp){
  this.lucht+=dt;this.vel[1]-=GR*dt;this.pa=V.mad(this.pa,this.vel,dt);this.x=this.pa[0];this.spinV=damp(this.spinV,inp.x*7.2,8,dt);this.spin+=this.spinV*dt;this.grab=damp(this.grab,inp.a?1:0,10,dt);
  const a=Golf.afstand(this.pa),nn=V.norm(V.mix(this.nw,[0,1,.25],Math.min(1,dt*3)));this.nw=nn;
  const vh=V.norm([this.vel[0],0,this.vel[2]]);this.f=V.norm(V.rot(V.sub(vh,V.mul(nn,V.dot(vh,nn))),nn,-this.spin));this.p=this.pa;this.q=Golf.q(this.x);this.F=0;
  if(this.lucht>.18&&a.d<.08){
   this.i=clamp(a.i,.4,13);const fout=Math.abs(wrap(this.spin)),rond=Math.round(Math.abs(this.spin)/(Math.PI*2));
   if(this.i>7.6&&this.q>-1.1)return this.val('Geland op de lip en meegesleurd.');
   if(fout>1.35)return this.val('Dwars geland: het board schoot onder je vandaan.');
   this.stab-=fout*.35+Math.max(0,-this.vel[1]-9)*.03;this.mode='rit';this.plons=.7;this.hv=0;this.hp=Golf.op(this.x,this.i).h;
   const g=Golf.op(this.x,this.i),e1=V.norm(g.Px),e2=V.cross(e1,g.n),vw=V.mad(this.vel,e2,g.W);this.psi=clamp(Math.atan2(V.dot(vw,e2),V.dot(vw,e1)),.55,1.25);this.i=Math.min(this.i,6.7);this.s=clamp(V.len(vw)*.92,8,28);this.dpsi=0;
   this.trick(rond?'Lucht '+rond*360:this.grab>.5?'Lucht met grab':'Lucht',380+rond*650+(this.grab>.5?220:0)+this.lucht*200,true);this.grab=0}
  if(this.lucht>5)this.val('Kwijt.')}
 manoeuvre(dt,q){
  const w=this.dpsi,T=this.turn;
  if(Math.abs(w)>1.15&&Math.abs(this.stuur)>.3){if(!T||Math.sign(w)!==T.k){this.maak();this.turn={k:Math.sign(w),a:0,i0:this.i,imax:this.i,imin:this.i,q,s:this.s}}
   const n=this.turn;n.a+=Math.abs(w)*dt;n.imax=Math.max(n.imax,this.i);n.imin=Math.min(n.imin,this.i);n.q=q}
  else if(T)this.maak()}
 maak(){const T=this.turn;this.turn=null;if(!T||T.a<.95)return;const kr=1+1.3*sstep(-1.5,.3,T.q),sn=clamp(T.s/18,.5,1.5),b=T.a*110*kr*sn;
  if(T.k<0&&T.imin<3.9)this.trick('Bottom turn',b*.8);
  else if(T.k>0&&T.imax>5.9)this.trick(T.q>-.6?'Van de lip':'Snap',b*1.7,T.q>-.6);
  else if(T.k<0&&T.a>1.7)this.trick('Cutback',b*1.2);
  else if(T.a>1.25)this.trick('Carve',b*.7)}
 pose(dt){
  // lichaam reageert op bochten, schokken, tube en pompen
  const inT=clamp(this.tube*3)*(this.mode==='rit'?1:0),lucht=this.mode==='lucht';
  const G=clamp(1+this.dpsi*this.s*Math.sin(this.psi>1.5?1:.6)*-.02+this.schok*.02,.3,2.2);
  const pm=this.pomp*(.5+.5*Math.sin(this.t*9));
  let h=.36+.30*Math.min(1,Math.abs(this.dpsi)/2.4)+.36*inT+.3*pm+.22*(1-this.stab)+.12*(G-1);
  if(lucht)h=this.lucht<.15?.2:.82;if(this.mode==='tow')h=.42+.05*Math.sin(this.t*3);
  this.hurk=damp(this.hurk,clamp(h),8,dt);
  this.leun=damp(this.leun,clamp(this.dpsi*this.s*.024,-.95,.95)*(lucht?0:1),9,dt);
  this.draai=damp(this.draai,lucht?.9+.4*Math.sign(this.spinV||0):.75+this.dpsi*.22,7,dt);
  this.gew=damp(this.gew,this.pomp*.9-this.kr*1.3-(inT*.2),6,dt);this.buig=damp(this.buig,inT*.15-this.kr*.12,6,dt);
  const wiebel=(1-this.stab)*.25*Math.sin(this.t*7.3)+(1-this.stab)*.12*Math.sin(this.t*11.9);
  // board kantelt op de rail (rechtsom om de neus is positief), lichaam leunt verder dan het board
  const n0=V.norm(V.mad(this.nw,this.f,-V.dot(this.nw,this.f)));
  this.n=V.rot(n0,this.f,this.leun*.75+wiebel*.4);this.r=V.cross(this.f,this.n);
  // omhoog voor het lichaam: tussen zwaartekracht en boardnormaal
  let op=V.norm(V.mix(n0,[0,1,0],lucht?.15:.42));op=V.rot(op,this.f,this.leun*.95+wiebel);this.op=op;
  const zak=lucht?0:.02;this.o=V.mad(this.p,n0,.05-zak);
  if(!lucht&&this.pomp>.05)this.o=V.mad(this.o,this.f,0);
  this.J=houding({o:this.o,f:this.f,n:this.n,r:this.r,op},{hurk:this.hurk,buig:this.buig,draai:this.draai,gewicht:this.gew,armen:clamp(.45+Math.abs(this.leun)*.5+(1-this.stab)*.9+(lucht?.7:0)+.25*Math.sin(this.t*1.3),0,1.7),juich:this.mode==='klaar'?sstep(.2,.9,this.uit):0,tube:inT,grab:lucht?this.grab:0,tijd:this.t,kijkZ:clamp(-this.dpsi*.3,-.8,.8),kijkY:inT*.1});
  if(this.mode==='tow')this.touwHand=true}
 stapVal(dt){this.wtijd+=dt;const W=Golf.Wc;
  this.rd.stap(dt,(p,v)=>{const a=Golf.afstand(p),q=Golf.q(p[0]);if(a.d>0.05)return[0,-GR,0];
   // in het water: meegesleurd, opgetild en rondgeslingerd
   const d=Math.min(1.5,-a.d),b=sstep(.6,2,q),str=[b*3+Math.sin(p[1]*1.7+this.t*9)*5*b,2+d*3+Math.sin(p[0]*1.3+this.t*7)*6*b,lerp(-W*.55,1,b)+Math.cos(p[1]*1.9+this.t*8)*5*b];
   return[(str[0]-v[0])*5,(str[1]-v[1])*5-GR*.2,(str[2]-v[2])*5]});
  this.J=this.rd.p;const b=this.rdb,a=Golf.afstand(b.o);b.v[1]-=GR*dt;if(a.d<.1){b.v=V.mix(b.v,[2,3,-W*.4],Math.min(1,dt*4));b.v[1]+=dt*16}b.o=V.mad(b.o,b.v,dt);b.f=V.rot(b.f,b.w,dt*4);b.n=V.rot(b.n,b.w,dt*4);this.o=b.o;this.f=b.f;this.n=V.norm(V.mad(b.n,b.f,-V.dot(b.n,b.f)));this.r=V.cross(this.f,this.n);
  this.p=this.J.bekken;this.x=this.p[0];this.q=Golf.q(this.x)}
 jury(){const b=10*(1-Math.exp(-Math.pow(this.score/(this.pl.jury||10500),.7)))*(this.einde&&this.einde.soort==='val'?.86:1),r=rng(Math.round(this.score)+7);return Array.from({length:5},()=>clamp(Math.round((b+(r()-.5)*.9)*10)/10,.1,10))}
}
const wrap=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
