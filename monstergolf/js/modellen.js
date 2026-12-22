'use strict';
/* Modellen, allemaal in code gemaakt.
   Lichaam: afstandsveld van afgeronde kegels, omgezet naar een net (surface nets) en daarna aan een skelet gehangen. */
const RUST={bekken:[0,.95,0],borst:[0,1.25,0],nek:[0,1.49,-.005],kruin:[0,1.80,.01],
 schL:[.185,1.42,0],schR:[-.185,1.42,0],elL:[.395,1.215,-.01],elR:[-.395,1.215,-.01],haL:[.585,1.02,.02],haR:[-.585,1.02,.02],
 heL:[.095,.92,0],heR:[-.095,.92,0],knL:[.135,.50,.012],knR:[-.135,.50,.012],enL:[.165,.085,-.02],enR:[-.165,.085,-.02],teL:[.185,.03,.16],teR:[-.185,.03,.16]};
// botten: begin, eind, hint (as die de rol bepaalt)
const BOT=[['bekken','borst','heup'],['borst','nek','sch'],['nek','kruin','kijk'],
 ['schL','elL','armL'],['schR','elR','armR'],['elL','haL','armL'],['elR','haR','armR'],
 ['heL','knL','beenL'],['heR','knR','beenR'],['knL','enL','beenL'],['knR','enR','beenR'],['enL','teL','voetL'],['enR','teR','voetR']];
function hint(J,h){
 if(h==='heup')return V.sub(J.heR,J.heL);
 if(h==='sch')return V.sub(J.schR,J.schL);
 if(h==='kijk')return J.kijk||V.sub(J.schR,J.schL);
 const s=h.slice(-1);
 // buigvlak: normaal op bovenste en onderste deel, met terugval als de ledemaat gestrekt is
 const ref=V.sub(J.heR,J.heL);
 if(h[0]==='a'){const a=V.norm(V.sub(J['el'+s],J['sch'+s])),b=V.norm(V.sub(J['ha'+s],J['el'+s]));let n=V.cross(a,b);
  // een elleboog buigt altijd naar voren
  const voor=V.norm(V.cross(V.sub(J.nek,J.borst),V.sub(J.schR,J.schL))),ref=V.cross(a,voor);if(V.dot(n,ref)<0)n=V.mul(n,-1);return V.add(n,V.mul(ref,.15))}
 const a=V.norm(V.sub(J['kn'+s],J['he'+s])),b=V.norm(V.sub(J['en'+s],J['kn'+s])),vt=V.norm(V.sub(J['te'+s],J['en'+s]));
 let n=V.cross(b,a);if(V.len(n)<.08||h[0]==='v')n=V.mix(V.norm(ref),V.norm(V.cross(vt,V.mul(b,-1))),h[0]==='v'?1:.4);
 if(V.dot(n,V.cross(vt,V.mul(b,-1)))<0)n=V.mul(n,-1);
 return n;
}
function botten(J){return BOT.map(([a,b,h])=>{const y=V.norm(V.sub(J[b],J[a]));let x=hint(J,h);x=V.mad(x,y,-V.dot(x,y));x=V.norm(x);return M.basis(x,y,V.cross(x,y),J[a])})}
const RUST_INV=botten(RUST).map(M.rigidInv);
const huidMatrices=J=>botten(J).map((m,k)=>M.mul(m,RUST_INV[k]));

// afstandsveld uit afgeronde kegels [van, tot, straal1, straal2, zachtheid]
function veld(pr){
 const m=pr.length*10,Q=new Float64Array(m);pr.forEach(([a,b,r1,r2,k=.03],j)=>{const d=V.sub(b,a);Q.set([...a,...d,1/Math.max(1e-9,V.dot(d,d)),r1,r2-r1,k],j*10)});
 return(x,y,z)=>{let d=1;for(let j=0;j<m;j+=10){
  const px=x-Q[j],py=y-Q[j+1],pz=z-Q[j+2],bx=Q[j+3],by=Q[j+4],bz=Q[j+5];let t=(px*bx+py*by+pz*bz)*Q[j+6];t=t<0?0:t>1?1:t;
  const ex=px-bx*t,ey=py-by*t,ez=pz-bz*t,e=Math.sqrt(ex*ex+ey*ey+ez*ez)-(Q[j+7]+Q[j+8]*t),k=Q[j+9];let h=k-(d>e?d-e:e-d);h=h>0?h/k:0;d=(d<e?d:e)-h*h*k*.25}return d}}
// huid om een afstandsveld trekken (surface nets). gew geeft botgewichten, stof het materiaalnummer
function huid(dist,lo,hi,c,gew,stof){
 const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/c)),O=lo,nx=n[0]+1,ny=n[1]+1,nz=n[2]+1,F=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
 for(let K=0;K<nz;K+=5)for(let J=0;J<ny;J+=5)for(let I=0;I<nx;I+=5){const g=dist(O[0]+(I+2)*c,O[1]+(J+2)*c,O[2]+(K+2)*c),ver=Math.abs(g)>c*5.6;
  for(let k=K;k<Math.min(nz,K+5);k++)for(let j=J;j<Math.min(ny,J+5);j++)for(let i=I;i<Math.min(nx,I+5);i++)F[id(i,j,k)]=ver?g:dist(O[0]+i*c,O[1]+j*c,O[2]+k*c)}
 const vi=new Int32Array(nx*ny*nz).fill(-1),P=[],N=[],K=[],BI=[],BW=[],I=[],e=c*.4;
 for(let k=0;k<n[2];k++)for(let j=0;j<n[1];j++)for(let i=0;i<n[0];i++){
  const z=id(i,j,k),f0=F[z]<0,l=nx*ny;if((F[z+1]<0)===f0&&(F[z+nx]<0)===f0&&(F[z+nx+1]<0)===f0&&(F[z+l]<0)===f0&&(F[z+l+1]<0)===f0&&(F[z+l+nx]<0)===f0&&(F[z+l+nx+1]<0)===f0)continue;
  let sx=0,sy=0,sz=0,m=0;const f=[];for(let q=0;q<8;q++)f.push(F[id(i+(q&1),j+(q>>1&1),k+(q>>2))]);
  for(let q=0;q<8;q++)for(const b of[1,2,4])if(!(q&b)&&(f[q]<0)!==(f[q|b]<0)){const t=f[q]/(f[q]-f[q|b]);sx+=(q&1)+(b===1?t:0);sy+=(q>>1&1)+(b===2?t:0);sz+=(q>>2)+(b===4?t:0);m++}
  const v=[O[0]+(i+sx/m)*c,O[1]+(j+sy/m)*c,O[2]+(k+sz/m)*c];vi[z]=P.length/3;P.push(...v);
  N.push(...V.norm([dist(v[0]+e,v[1],v[2])-dist(v[0]-e,v[1],v[2]),dist(v[0],v[1]+e,v[2])-dist(v[0],v[1]-e,v[2]),dist(v[0],v[1],v[2]+e)-dist(v[0],v[1],v[2]-e)]));
  const w=gew(v);for(let q=0;q<4;q++){BI.push(w[q]?w[q][0]:0);BW.push(w[q]?w[q][1]:0)}K.push(stof(v),0,0)}
 for(let k=1;k<n[2];k++)for(let j=1;j<n[1];j++)for(let i=1;i<n[0];i++){const a=F[id(i,j,k)]<0;
  const q=(A,B,C,D,f)=>f?I.push(A,B,C,A,C,D):I.push(A,C,B,A,D,C);
  if(a!==(F[id(i+1,j,k)]<0))q(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)],a);
  if(a!==(F[id(i,j+1,k)]<0))q(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],vi[id(i,j,k-1)],a);
  if(a!==(F[id(i,j,k+1)]<0))q(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)],a)}
 return{P,N,K,BI,BW,I}}
const voeg=(...g)=>{const o={P:[],N:[],K:[],BI:[],BW:[],I:[]};for(const m of g){const b=o.P.length/3;for(const k of['P','N','K','BI','BW'])for(const x of m[k])o[k].push(x);for(const x of m.I)o.I.push(x+b)}return o};
// gewichten: dichtstbijzijnde botten, zachte overgang bij gewrichten
function botGewicht(v){
 const ds=BOT.map(([a,b],q)=>{a=RUST[a];b=RUST[b];const ab=V.sub(b,a),t=clamp(V.dot(V.sub(v,a),ab)/V.dot(ab,ab));
  let d=V.len(V.sub(v,V.mad(a,ab,t)));if(q===0)d-=.075;if(q===1)d-=.085;if(q===2)d-=.05;const z=BOT[q][0].slice(-1);
  if((z==='R'&&v[0]>.01)||(z==='L'&&v[0]<-.01))d+=1;if(q>=7&&v[1]>1.02)d+=1;if(q>=3&&q<=6&&Math.abs(v[0])<.12)d+=1;return[d,q]}).sort((a,b)=>a[0]-b[0]).slice(0,4);
 const w=ds.map(d=>Math.max(0,1-(d[0]-ds[0][0])/.055)**2),W=w.reduce((a,b)=>a+b);return ds.map((d,k)=>[d[1],w[k]/W])}
// materialen: 0 wetsuit, 1 huid, 2 haar, 3 oog, 4 vest
function maakLichaam(){
 const R=RUST,pr=[],keg=(...a)=>pr.push(a),delen=[];
 const romp=[[[-.055,.93,-.012],[.055,.93,-.012],.116,.116],[[-.06,.895,-.052],[.06,.895,-.052],.086,.086,.04],[[0,1.0,0],[0,1.16,.005],.110,.122,.06],
  [[-.075,1.31,.008],[.075,1.31,.008],.126,.126,.07],[[-.10,1.40,-.012],[.10,1.40,-.012],.080,.080,.06]];
 romp.forEach(r=>pr.push(r));keg([0,1.44,-.012],[0,1.50,-.012],.060,.058,.04);
 for(const s of[-1,1]){const S=s<0?'R':'L',sch=R['sch'+S],el=R['el'+S],ha=R['ha'+S],he=R['he'+S],kn=R['kn'+S],en=R['en'+S];
  keg([s*.03,1.475,-.02],[s*.165,1.435,-.008],.042,.044,.05);                              // monnikskapspier
  keg(V.add(sch,[s*.004,-.004,0]),V.mix(sch,el,.35),.064,.050,.045);                       // schouder
  keg(V.mix(sch,el,.3),el,.049,.040,.03);keg(V.add(V.mix(sch,el,.55),[0,.008,.012]),V.add(V.mix(sch,el,.7),[0,.006,.010]),.040,.037,.02);
  keg(el,V.mix(el,ha,.35),.041,.042,.02);keg(V.mix(el,ha,.3),V.mix(el,ha,.86),.042,.027,.03);
  keg(V.add(he,[s*.008,-.02,.006]),V.mix(he,kn,.55),.088,.071,.05);keg(V.mix(he,kn,.5),kn,.071,.053,.03);keg(V.add(kn,[0,.012,.022]),V.add(kn,[0,-.012,.022]),.036,.034,.02);
  keg(kn,V.mix(kn,en,.5),.050,.046,.03);keg(V.add(V.mix(kn,en,.18),[s*.004,0,-.024]),V.add(V.mix(kn,en,.42),[0,0,-.018]),.043,.036,.035);keg(V.mix(kn,en,.45),V.mix(kn,en,.90),.045,.034,.03)}
 delen.push(huid(veld(pr),[-.66,.05,-.20],[.66,1.60,.19],.0118,botGewicht,()=>0));
 // opblaasbaar vest: de romp, dikker, met hals en armsgaten
 const rv=veld(romp),bol=(v,c,r)=>Math.sqrt((v[0]-c[0])**2+(v[1]-c[1])**2+(v[2]-c[2])**2)-r,zm=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.max(a,b)+h*h*k*.25};
 const vest=(x,y,z)=>{let d=rv(x,y,z)-.021-.005*Math.cos(clamp((y-1.06)/.36)*Math.PI*8)*(Math.abs(x)>.02?1:.2);const v=[Math.abs(x),y,z];d=zm(d,1.055-y,.02);d=zm(d,-bol(v,[.222,1.405,0],.079),.02);d=zm(d,-bol(v,[0,1.515,.060],.090),.02);return zm(d,y-1.475,.02)};
 delen.push(huid(vest,[-.26,1.03,-.20],[.26,1.50,.20],.0105,botGewicht,()=>4));
 for(const s of[-1,1]){const S=s<0?'R':'L',el=R['el'+S],ha=R['ha'+S],d=V.norm(V.sub(ha,el)),W=V.mad(ha,d,-.035),kr=V.mul(V.cross([0,0,1],d),-s),at=(l,z,c=0)=>V.add(V.mad(W,d,l),V.add([0,0,z],V.mul(kr,c))),h=[];
  h.push([at(-.03,0),at(.02,0),.026,.024,.02]);
  [[.029,.036,.0092],[.0098,.041,.0095],[-.0098,.038,.0090],[-.028,.029,.0080]].forEach(([o,l,r])=>{const sp=o*1.18;h.push([at(.02,o*.6),at(.088,o),.0165,.0125,.013]);h.push([at(.088,o),at(.088+l,sp,.006),r+.0012,r,.005]);h.push([at(.088+l,sp,.006),at(.088+l*1.72,sp*1.04,.021),r,r*.80,.003])});
  h.push([at(.022,.022,.004),at(.058,.050,.012),.0155,.0115,.013]);h.push([at(.058,.050,.012),at(.090,.056,.020),.0110,.0082,.004]);
  const m=at(.06,0);delen.push(huid(veld(h),V.sub(m,[.125,.125,.085]),V.add(m,[.125,.125,.085]),.0046,()=>[[S==='L'?5:6,1]],()=>1));
  const en=R['en'+S],te=R['te'+S],f=[];f.push([V.add(en,[0,.055,.004]),V.add(en,[0,-.012,0]),.032,.034,.02]);f.push([V.add(en,[0,-.043,-.022]),V.add(en,[0,-.046,.01]),.032,.030,.02]);
  f.push([V.add(en,[0,-.018,.018]),V.add(te,[0,.001,-.045]),.036,.026,.025]);f.push([V.add(en,[s*.012,-.05,.02]),V.add(te,[s*.024,-.010,-.03]),.024,.018,.02]);f.push([V.add(te,[-.024,-.006,-.028]),V.add(te,[.024,-.008,-.032]),.021,.019,.015]);
  for(let k=0;k<5;k++){const o=-s*(.030-k*.0148),r=k?.0098-k*.0006:.0138,l=k?.040-k*.0062:.043;f.push([V.add(te,[o,-.008,-.022]),V.add(te,[o*1.12,-.012,-.022+l]),r+.002,r*.9,.005])}
  delen.push(huid(veld(f),[en[0]-.08,-.012,-.085],[en[0]+.10,.16,.225],.0058,v=>{const t=sstep(.075,.125,v[1]);return[[S==='L'?11:12,1-t],[S==='L'?9:10,t]]},()=>1))}
 return voeg(...delen)}
function maakHoofd(staart){
 const pr=[],p=(...a)=>pr.push(a);
 const schedel=[[[0,1.716,-.036],[0,1.716,.018],.079,.075,.02]];pr.push(...schedel);
 p([0,1.44,-.015],[0,1.60,-.014],.055,.050,.02);p([0,1.700,.024],[0,1.618,.036],.066,.043,.03);p([0,1.588,.066],[0,1.590,.068],.018,.018,.022);
 p([-.030,1.695,.077],[.030,1.695,.077],.012,.012,.014);p([0,1.690,.086],[0,1.657,.106],.0072,.0105,.012);
 p([-.017,1.6285,.0845],[.017,1.6285,.0845],.0060,.0060,.007);p([-.014,1.6185,.0835],[.014,1.6185,.0835],.0070,.0070,.006);
 for(const s of[-1,1]){p([s*.052,1.640,-.004],[s*.012,1.590,.060],.021,.019,.028);p([s*.042,1.664,.050],[s*.036,1.660,.056],.020,.018,.026);p([s*.0095,1.6535,.095],[s*.0095,1.6535,.098],.0078,.0072,.007);
  p([s*.084,1.696,-.016],[s*.079,1.660,-.005],.0135,.0085,.006);p([s*.090,1.700,-.022],[s*.087,1.678,-.024],.0070,.0055,.006);p([s*.024,1.56,.012],[s*.012,1.46,.035],.013,.012,.02)}
 const vel=veld(pr),oog=(x,y,z)=>Math.sqrt((Math.abs(x)-.0315)**2+(y-1.6755)**2+(z-.0705)**2)-.0142;
 const gezicht=(x,y,z)=>{const a=vel(x,y,z),b=.0165-Math.sqrt((Math.abs(x)-.0315)**2+((y-1.6755)*1.35)**2+(z-.096)**2),k=.008,h=Math.max(k-Math.abs(a-b),0)/k;return Math.max(a,b)+h*h*k*.25};
 const sv=veld([...schedel,[[0,1.70,-.045],[0,1.655,-.050],.076,.052,.04]]),st=veld([[[0,1.742,-.112],[0,1.735,-.126],.026,.024,.01],[[0,1.735,-.135],[0,1.66,-.172],.023,.027,.02],[[0,1.66,-.172],[0,1.52,-.168],.027,.007,.02]]);
 const haar=(x,y,z)=>{const hk=Math.atan2(x,z+.03),pl=staart?.0035*Math.sin(hk*34+y*20):.0055*Math.sin(hk*17+y*55)*Math.sin(y*95+x*60)+.003*Math.sin(hk*41);
  // de dikte loopt naar nul bij de haarlijn, met inhammen bij de slapen
  const ax=Math.abs(x),lijn=y-(staart?1.690:1.695)-z*.60-.012*sstep(.018,.045,ax)*sstep(.0,.05,z)+.030*sstep(.060,.078,ax)*sstep(.045,.0,Math.abs(z-.004))+.0035*Math.sin(x*230+z*170)+.0025*Math.sin(x*97+z*330),vol=sstep(0,.030,lijn);
  let d=sv(x,y,z)+.0015-vol*((staart?.0085:.0065+.0135*sstep(1.725,1.785,y)*(.75+.35*sstep(-.06,.05,z)))+pl);d=Math.max(d,-lijn*.8);
  if(staart)d=Math.min(d,st(x,y,z)-.0025*Math.sin(Math.atan2(x,z+.16)*9+y*40));return d};
 const alles=(x,y,z)=>Math.min(gezicht(x,y,z),oog(x,y,z),haar(x,y,z));
 return huid(alles,[-.115,1.455,-.215],[.115,1.835,.13],.0050,v=>{const t=v[2]<-.10?1:sstep(1.485,1.575,v[1]);return[[2,t],[1,1-t]]},v=>{const g=gezicht(...v),o=oog(...v),h=haar(...v);return h<g&&h<o?2:1})}

// verzamelaar voor losse vormen met kleur
class Net{constructor(){this.P=[];this.N=[];this.K=[];this.I=[]}
 rooster(nu,nv,f,kleur,om=false){const o=this.P.length/3,q=[];
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++)q.push(f(i/nu,j/nv));
  const g=(i,j)=>q[i*(nv+1)+j];
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const a=V.sub(g(Math.min(nu,i+1),j),g(Math.max(0,i-1),j)),b=V.sub(g(i,Math.min(nv,j+1)),g(i,Math.max(0,j-1)));let n=V.norm(V.cross(a,b));if(om)n=V.mul(n,-1);
   const p=g(i,j);this.P.push(...p);this.N.push(...n);this.K.push(...(typeof kleur==='function'?kleur(p,n):kleur))}
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=o+i*(nv+1)+j,b=a+nv+1;this.I.push(a,b,b+1,a,b+1,a+1)}return this}
 // gesloten romp langs x uit stations [x, halve breedte, onder, boven, macht]
 romp(st,kleur,mz=0){const n=st.length-1;return this.rooster(n*4,28,(u,v)=>{const f=u*n,k=Math.min(n-1,f|0),t=f-k,g=c=>{const a=st[Math.max(0,k-1)][c],b=st[k][c],d=st[k+1][c],e=st[Math.min(n,k+2)][c];return .5*(2*b+(d-a)*t+(2*a-5*b+4*d-e)*t*t+(3*b-a-3*d+e)*t*t*t)};
  const an=v*Math.PI*2,m=2/g(4),C=Math.cos(an),S=Math.sin(an),w=Math.max(.003,g(1)),y0=g(2),y1=g(3);
  return[g(0),(y0+y1)/2+(y1-y0)/2*Math.sign(S)*Math.abs(S)**m,mz+w*Math.sign(C)*Math.abs(C)**m]},kleur,true)}
 buis(a,b,r1,r2,kleur){const d=V.norm(V.sub(b,a)),x=V.norm(V.cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),y=V.cross(d,x);
  return this.rooster(1,14,(u,v)=>{const r=lerp(r1,r2,u),an=v*Math.PI*2;return V.add(V.mix(a,b,u),V.add(V.mul(x,Math.cos(an)*r),V.mul(y,Math.sin(an)*r)))},kleur,true)}
 doos(c,h,kleur,draai=0){const f=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];for(const n of f){const a=n[1]?[1,0,0]:[0,1,0],b=V.cross(n,a),o=this.P.length/3;
   for(const[s,t]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const p=V.rot([(n[0]+a[0]*s+b[0]*t)*h[0],(n[1]+a[1]*s+b[1]*t)*h[1],(n[2]+a[2]*s+b[2]*t)*h[2]],[0,1,0],draai);this.P.push(...V.add(c,p));this.N.push(...V.rot(n,[0,1,0],draai));this.K.push(...kleur)}
   this.I.push(o,o+1,o+2,o,o+2,o+3)}return this}
}
function maakBoard(){ // towboard van 2 meter, x is de neus
 const N=new Net(),L=1.02,br=x=>{const t=x/L;return .245*Math.pow(Math.max(0,1-Math.pow(Math.abs((t+.06)/1.06),t>0?2.1:2.6)),t>0?.72:.62)*(t<-.9?1:1)+(t<-.82?.0:.0)},
  roc=x=>{const t=x/L;return .13*Math.pow(Math.max(0,t),2.6)+.045*Math.pow(Math.max(0,-t),2.4)};
 const f=kant=>(u,v)=>{const x=lerp(-L,L,u),w=Math.max(.002,br(x)),c=v*2-1,z=w*Math.sin(c*Math.PI/2),k=Math.sqrt(Math.max(0,1-(z/w)**2)),d=.030*Math.min(1,w/.12);return[x,roc(x)+(kant>0?d*Math.pow(k,.7):-d*.62*Math.pow(k,.45)),z]};
 N.rooster(48,16,f(1),[1,1,1],true);N.rooster(48,16,f(-1),[1,1,1]);
 for(const x of[.32,-.42])N.rooster(12,2,(u,v)=>{const a=u*Math.PI;return[x-Math.cos(a)*.085,.02+Math.sin(a)*.088,-.075+(v-.5)*.05]},[.03,.03,.03]);
 for(const[x,z,k]of[[-.72,-.13,.12],[-.72,.13,.12],[-.88,0,.10]])N.rooster(5,2,(u,v)=>{const y=roc(x)-.01-u*k;return[x+.055-v*.11*(1-u*.62)-u*u*.075,y,z+Math.sign(z)*u*.02]},[.1,.1,.1]);
 return N}
function maakSki(){
 const N=new Net(),wit=[.8,.82,.83],zw=[.03,.03,.035],r=[.75,.09,.03],g=[.12,.13,.14];
 N.romp([[-1.6,.42,.05,.42,5],[-1.55,.52,-.02,.48,5],[-.7,.58,-.12,.52,4],[.3,.58,-.14,.55,3.4],[1.0,.44,-.06,.60,2.8],[1.5,.2,.18,.62,2.4],[1.72,.02,.42,.56,2]],(p)=>p[1]<.12?zw:p[1]<.30?r:wit);
 N.romp([[.05,.24,.5,.82,2.6],[.35,.34,.48,1.0,2.4],[.75,.36,.48,.95,2.4],[1.15,.27,.5,.78,2.3],[1.55,.05,.5,.62,2]],p=>p[1]>.86?zw:p[0]>1?r:wit);
 N.romp([[-1.2,.16,.5,.72,2.6],[-1.05,.22,.5,.80,2.6],[-.3,.20,.5,.78,2.6],[.1,.14,.5,.86,2.6]],zw);
 N.buis([.3,.98,0],[.2,1.12,0],.04,.03,zw);N.buis([.16,1.13,-.36],[.16,1.13,.36],.02,.02,g);
 N.doos([-1.75,.18,0],[.35,.05,.42],[.75,.5,.05]);
 return N}
function maakHeli(){
 const N=new Net(),r=[.62,.05,.03],w=[.8,.8,.78],z=[.02,.025,.03];
 N.romp([[-1.9,.35,.5,1.5,2.4],[-1.2,.85,.1,2.1,2.8],[0,1.0,0,2.3,2.8],[1.3,.9,.05,2.0,2.5],[2.2,.5,.35,1.35,2.2],[2.6,.05,.6,1.0,2]],p=>p[0]>.75&&p[1]>.95?z:p[1]>.8&&p[1]<1.15?w:r);
 N.buis([-1.6,1.35,0],[-6.4,1.9,0],.34,.12,r);N.doos([-6.3,2.35,0],[.35,.75,.05],w);N.doos([-6.0,1.9,0],[.25,.04,.8],r);N.buis([0,2.2,0],[0,2.95,0],.14,.1,z);
 for(const s of[-1,1]){N.buis([-1.5,-.55,s*1.05],[1.9,-.55,s*1.05],.05,.05,z);for(const x of[-.8,1])N.buis([x,.2,s*.7],[x,-.55,s*1.05],.04,.04,z)}
 return N}
function maakRotor(){const N=new Net();for(const a of[0,Math.PI/2])N.doos([0,0,0],[5.2,.03,.16],[.03,.03,.035],a);return N}
function maakMeeuw(){const N=new Net();N.romp([[-.34,.01,-.01,.03,2],[-.15,.06,-.05,.06,2],[.1,.065,-.05,.07,2],[.27,.035,0,.08,2],[.36,.004,.03,.05,2]],p=>p[0]>.3?[.7,.4,.05]:[.85,.86,.87]);
 for(const s of[-1,1])N.rooster(8,3,(u,v)=>{const c=.10*(1-u*.75);return[.08-u*u*.16-(v-.5)*2*c,.03+.34*Math.sin(u*1.7)*u,s*(.04+u*.68)]},p=>Math.abs(p[2])>.6?[.05,.05,.06]:[.62,.65,.68]);return N}
function maakBoot(){const N=new Net(),w=[.82,.83,.82],b=[.03,.10,.20];
 N.romp([[-6,1.7,-.5,1.3,5],[-5.6,1.9,-.7,1.35,5],[0,2.0,-.8,1.5,4],[4,1.4,-.6,1.9,3],[6.6,.2,.6,2.3,2],[7,.03,1.4,2.35,2]],p=>p[1]<.35?b:w);
 N.doos([-1.2,2.5,0],[2,1.1,1.35],w);N.doos([-1.1,2.8,0],[2.06,.38,1.4],[.03,.04,.05]);N.doos([-1.4,3.68,0],[2.5,.08,1.6],w);N.buis([-2,3.7,0],[-2,6,0],.05,.03,w);
 const R=rng(6);for(let k=0;k<8;k++){const x=k<5?-5.2+R()*1.8:2+R()*2,z=(R()-.5)*2.4,y=k<5?1.35:1.75;N.buis([x,y,z],[x,y+1.35,z],.2,.24,[R()*.7,R()*.4,R()*.6]);N.buis([x,y+1.4,z],[x,y+1.7,z],.11,.1,[.42,.24,.15])}return N}
// ruis voor landschap
const lr=(()=>{const h=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};const n=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return lerp(lerp(h(i,j),h(i+1,j),f),lerp(h(i,j+1),h(i+1,j+1),f),g)};
 return{n,rug:(x,y,o=6)=>{let a=.5,s=0,w=1;for(let k=0;k<o;k++){const v=(1-Math.abs(2*n(x,y)-1))**2;s+=v*a*w;w=clamp(v*1.6);x=x*2.03+5.1;y=y*2.03+1.7;a*=.5}return s},fbm:(x,y,o=5)=>{let a=.5,s=0;for(let k=0;k<o;k++){s+=n(x,y)*a;x=x*2.03+3;y=y*2.03+7;a*=.5}return s}}})();
function maakLand(soort){
 const N=new Net();
 if(soort==='kliff'){ // lange kaap met fort en rode vuurtoren
  const hg=(x,z)=>{const kaap=(z-150)/900,rand=60*(lr.fbm(x*.012,z*.012)-.5);const d=Math.min(x+rand+120-Math.max(0,150-z)*1.3,(z+rand*.7+40)*.9);
   if(d<0)return -12;const top=48+34*clamp(kaap*2)+20*lr.fbm(x*.006,z*.006);const wal=1-Math.exp(-d/9);const r=lr.rug(x*.03,z*.03,5);return top*wal*(.72+.35*r)+Math.min(d,900)*.05*lr.fbm(x*.004,z*.004)};
  N.rooster(170,190,(u,v)=>{const x=lerp(-320,900,u*u*.55+u*.45),z=lerp(-90,2600,v*v*.8+v*.2);return[x,hg(x,z),z]},(p,n)=>{const s=lr.fbm(p[0]*.06,p[1]*.16+p[2]*.06),l=.8+.5*Math.sin(p[1]*.55+s*5);return Math.abs(n[1])>.72&&p[1]>20?V.mix([.13,.14,.06],[.24,.21,.11],s):V.mul(V.mix([.30,.20,.125],[.44,.34,.23],s),l)});
  const bx=70,bz=48,y=hg(bx,bz)+4,c=[.62,.55,.44];
  N.doos([bx,y,bz],[21,8,15],c);N.doos([bx-20,y+1,bz-14],[5,9.5,5],c);N.doos([bx+20,y+1,bz-14],[5,9.5,5],c);N.doos([bx-20,y+1,bz+14],[5,9.5,5],c);
  N.buis([bx+4,y+6,bz],[bx+4,y+20,bz],3.4,2.7,[.62,.035,.025]);N.buis([bx+4,y+20,bz],[bx+4,y+21,bz],3.9,3.9,[.85,.85,.82]);N.buis([bx+4,y+21,bz],[bx+4,y+24.5,bz],2,2,[.9,.85,.6]);N.buis([bx+4,y+24.5,bz],[bx+4,y+27.5,bz],2.5,.1,[.62,.035,.025]);
  const R=rng(4);for(let k=0;k<90;k++){const x=bx-60+R()*62,z=bz-30+R()*60;if(hg(x,z)<20)continue;N.doos([x,hg(x,z)+1.1,z],[.45,1.1,.45],[R()*.7,R()*.4,R()*.5])}
 }else if(soort==='groen'||soort==='tropen'){
  const top=soort==='groen'?260:620,vr=soort==='groen'?.0032:.0021;
  const hg=(x,z)=>{const kust=x*.55+z*.85-120+90*(lr.fbm(x*.006,z*.006)-.5)*2;if(kust<0)return-15;const kl=soort==='groen'?62*(1-Math.exp(-kust/10)):6*(1-Math.exp(-kust/40));
   return kl+top*sstep(40,soort==='groen'?1500:950,kust)*(.25+1.25*lr.rug(x*vr,z*vr,6))+14*lr.rug(x*.02,z*.02,4)*sstep(0,60,kust)};
  N.rooster(210,210,(u,v)=>{const x=lerp(-1500,2600,u),z=lerp(-1100,3600,v);return[x,hg(x,z),z]},(p,n)=>{const s=lr.fbm(p[0]*.03,p[2]*.03+p[1]*.03),st=Math.abs(n[1]);const gr=V.mix([.035,.085,.022],[.10,.15,.035],s),ro=V.mix([.10,.07,.05],[.2,.14,.10],s);return V.mix(ro,gr,sstep(soort==='groen'?.5:.25,.72,st+s*.2-.1))});
 }else{ // rotsen in koude mist
  const hg=(x,z)=>{const k=x*.5+z*.9-420+120*(lr.fbm(x*.005,z*.005)-.5);return k<0?-12:75*(1-Math.exp(-k/14))+110*sstep(0,900,k)*lr.fbm(x*.003,z*.003)};
  N.rooster(140,140,(u,v)=>{const x=lerp(-900,2400,u),z=lerp(-400,3000,v);return[x,hg(x,z),z]},(p,n)=>{const s=lr.fbm(p[0]*.04,p[1]*.1+p[2]*.04);return Math.abs(n[1])>.7?V.mix([.09,.10,.05],[.16,.15,.08],s):V.mix([.17,.15,.13],[.30,.27,.23],s)});
  const R=rng(11);for(let k=0;k<13;k++){const a=R()*6.3,r=30+R()*170,x=60+Math.cos(a)*r,z=60+Math.sin(a)*r*.6,h=9+R()*R()*42,b=9+R()*13,sd=R()*99;
   N.rooster(18,22,(u,v)=>{const an=v*Math.PI*2,rr=b*Math.pow(1-u,.55)*(.7+.75*lr.rug(Math.cos(an)*1.2+sd,Math.sin(an)*1.2+u*2.2,4));return[x+Math.cos(an)*rr,-4+u*(h+4)*(.9+.2*lr.n(an,sd)),z+Math.sin(an)*rr]},(p)=>V.mix([.055,.05,.048],[.17,.155,.14],lr.fbm(p[0]*.2,p[1]*.3+p[2]*.2)),true)}
 }
 return N}

/* Houding van de surfer. b = {o,f,n,r}: board oorsprong, neus, omhoog, rechts. Rechtervoet voor, borst naar de golf. */
function ik(a,b,l1,l2,pool){let d=V.sub(b,a),L=V.len(d);const m=(l1+l2)*.997;if(L>m){d=V.mul(d,m/L);L=m}const u=V.norm(d),c=clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1);
 let p=V.mad(pool,u,-V.dot(pool,u));p=V.norm(p);return[V.add(a,V.add(V.mul(u,l1*c),V.mul(p,l1*Math.sqrt(1-c*c)))),V.add(a,d)]}
const LB=V.len(V.sub(RUST.knL,RUST.heL)),LO=V.len(V.sub(RUST.enL,RUST.knL)),LA=V.len(V.sub(RUST.elL,RUST.schL)),LV=V.len(V.sub(RUST.haL,RUST.elL));
function houding(b,s){ // s: hurk 0..1, buig, draai, leun, armen, tube, tijd, grab
 const {o,f,r}=b,n=b.n,zijde=V.mul(r,-1),up=b.op,h=s.hurk,J={};
 const at=(x,y,z)=>V.add(o,V.add(V.mul(f,x),V.add(V.mul(n,y),V.mul(r,z))));
 const yb=.115;
 J.enR=at(.32,yb,.045);J.enL=at(-.42,yb,.055);
 const vr=V.norm(V.add(V.mul(zijde,1),V.mul(f,.45))),vl=V.norm(V.add(V.mul(zijde,1),V.mul(f,.02)));
 J.teR=V.add(J.enR,V.add(V.mul(vr,.18),V.mul(n,-.055)));J.teL=V.add(J.enL,V.add(V.mul(vl,.18),V.mul(n,-.055)));
 // bekken boven het board, zakt naar achteren bij hurken
 const ph=lerp(.86,.40,h);
 J.bekken=V.add(at(-.045+s.gewicht*.13,0,0),V.add(V.mul(up,ph),V.mul(r,.03+.15*h)));
 const buig=lerp(.22,1.0,h)+s.buig,tw=s.draai;
 const kijkR=V.norm(V.add(V.mul(zijde,Math.cos(tw)),V.mul(f,Math.sin(tw))));      // richting van de borst
 const heupR=V.norm(V.add(V.mul(zijde,Math.cos(tw*.35)),V.mul(f,Math.sin(tw*.35))));
 const heR=V.norm(V.cross(heupR,up)),rug=V.norm(V.add(V.mul(up,Math.cos(buig)),V.add(V.mul(kijkR,Math.sin(buig)*.85),V.mul(f,Math.sin(buig)*.35))));
 J.heR=V.add(J.bekken,V.add(V.mul(heR,.095),V.mul(up,-.03)));J.heL=V.add(J.bekken,V.add(V.mul(heR,-.095),V.mul(up,-.03)));
 J.borst=V.mad(J.bekken,V.norm(V.add(V.mul(up,.55),rug)),.30);J.nek=V.mad(J.borst,rug,.24);
 let sr=V.cross(kijkR,up);sr=V.norm(V.mad(sr,rug,-V.dot(sr,rug)));const bv=V.norm(V.cross(rug,sr));
 const sb=V.mad(J.borst,rug,.17);J.schR=V.mad(sb,sr,.185);J.schL=V.mad(sb,sr,-.185);
 const kd=V.norm(V.add(V.mul(f,1),V.add(V.mul(zijde,.28+s.kijkZ),V.mul(up,.05+s.kijkY))));
 J.kruin=V.mad(J.nek,V.norm(V.add(V.mul(up,1),V.add(V.mul(rug,.35),V.mul(kd,.14)))),.31);
 J.kijk=V.cross(kd,up);
 const wig=Math.sin(s.tijd*2.1)*.04,w2=Math.sin(s.tijd*2.7+1)*.04,a=s.armen;
 // voorste arm wijst de weg, achterste arm balanceert; in de tube hand in de wand, bij een grab naar de rand
 let hr=V.add(J.schR,V.add(V.mul(f,.40),V.add(V.mul(up,-.24+a*.13+wig),V.mul(zijde,.20-.10*a))));
 let hl=V.add(J.schL,V.add(V.mul(f,-.40),V.add(V.mul(up,-.13+a*.19+w2),V.mul(zijde,.10+.16*a))));
 if(s.tube>0){hr=V.mix(hr,V.add(J.schR,V.add(V.mul(f,.42),V.add(V.mul(up,-.16),V.mul(zijde,.16)))),s.tube);hl=V.mix(hl,V.add(J.schL,V.add(V.mul(f,-.16),V.add(V.mul(up,.05),V.mul(zijde,.42)))),s.tube)}
 if(s.juich>0){const z=.05*Math.sin(s.tijd*7);hr=V.mix(hr,V.add(J.schR,V.add(V.mul(up,.47+z),V.add(V.mul(sr,.16),V.mul(f,.05)))),s.juich);hl=V.mix(hl,V.add(J.schL,V.add(V.mul(up,.46-z),V.add(V.mul(sr,-.18),V.mul(kijkR,.05)))),s.juich)}
 if(s.grab>0)hr=V.mix(hr,at(.12,.06,-.23),s.grab);
 [J.knR,J.enR]=ik(J.heR,J.enR,LB,LO,V.add(V.mul(vr,1),V.mul(f,.35)));
 [J.knL,J.enL]=ik(J.heL,J.enL,LB,LO,V.add(V.mul(vl,1),V.mul(f,.75)));
 [J.elR,J.haR]=ik(J.schR,hr,LA,LV,V.add(V.mul(up,-1),V.add(V.mul(sr,.5),V.mul(bv,-.4))));
 [J.elL,J.haL]=ik(J.schL,hl,LA,LV,V.add(V.mul(up,-1),V.add(V.mul(sr,-.5),V.mul(bv,-.4))));
 return J}
// zittende bestuurder op de jetski
function zit(b){const at=(x,y,z)=>V.add(b.o,V.add(V.mul(b.f,x),V.add(V.mul(b.n,y),V.mul(b.r,z)))),J={};
 J.bekken=at(-.35,.92,0);J.heR=at(-.33,.90,.10);J.heL=at(-.33,.90,-.10);J.enR=at(-.12,.42,.40);J.enL=at(-.12,.42,-.40);J.teR=at(.06,.38,.41);J.teL=at(.06,.38,-.41);
 J.borst=at(-.27,1.21,0);J.nek=at(-.13,1.41,0);J.kruin=at(-.05,1.71,0);J.schR=at(-.17,1.36,.185);J.schL=at(-.17,1.36,-.185);J.kijk=b.r;
 [J.knR,J.enR]=ik(J.heR,J.enR,LB,LO,V.add(V.mul(b.f,1),V.mul(b.r,.5)));[J.knL,J.enL]=ik(J.heL,J.enL,LB,LO,V.add(V.mul(b.f,1),V.mul(b.r,-.5)));
 [J.elR,J.haR]=ik(J.schR,at(.16,1.15,.33),LA,LV,V.add(V.mul(b.r,1),V.mul(b.n,-.6)));[J.elL,J.haL]=ik(J.schL,at(.16,1.15,-.33),LA,LV,V.add(V.mul(b.r,-1),V.mul(b.n,-.6)));return J}

// ragdoll met verlet punten
const RD=Object.keys(RUST),RDL=[['bekken','borst'],['borst','nek'],['nek','kruin'],['schL','schR'],['nek','schL'],['nek','schR'],['borst','schL'],['borst','schR'],['bekken','heL'],['bekken','heR'],['heL','heR'],['borst','heL'],['borst','heR'],['kruin','schL'],['kruin','schR'],
 ['schL','elL'],['elL','haL'],['schR','elR'],['elR','haR'],['heL','knL'],['knL','enL'],['heR','knR'],['knR','enR'],['enL','teL'],['enR','teR'],['knL','teL'],['knR','teR']].map(([a,b])=>[a,b,V.len(V.sub(RUST[a],RUST[b]))]);
class Ragdoll{
 constructor(J,v){this.p={};this.o={};for(const k of RD){this.p[k]=J[k].slice();this.o[k]=V.mad(J[k],V.add(v,[rnd(-1.5,1.5),rnd(-1.5,1.5),rnd(-1.5,1.5)]),-1/120)}}
 stap(dt,kracht){for(const k of RD){const p=this.p[k],o=this.o[k],a=kracht(p,V.mul(V.sub(p,o),1/dt));this.o[k]=p;this.p[k]=[0,1,2].map(c=>p[c]+clamp((p[c]-o[c]),-.5,.5)+a[c]*dt*dt)}
  for(let n=0;n<5;n++){for(const[a,b,L]of RDL){const A=this.p[a],B=this.p[b],d=V.sub(B,A),l=V.len(d)||1e-3,e=(l-L)/l*.5;this.p[a]=V.mad(A,d,e);this.p[b]=V.mad(B,d,-e)}
   for(const[a,b,m]of[['heL','enL',.42],['heR','enR',.42],['schL','haL',.22],['schR','haR',.22],['knL','knR',.16],['nek','bekken',.44]]){const A=this.p[a],B=this.p[b],d=V.sub(B,A),l=V.len(d)||1e-3;if(l<m){const e=(l-m)/l*.5;this.p[a]=V.mad(A,d,e);this.p[b]=V.mad(B,d,-e)}}}}
}
