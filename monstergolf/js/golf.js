'use strict';
/* De golf.
   Assen: x loopt langs de kam (de golf breekt richting +x), z is de looprichting (+z is de kust), y omhoog.
   Alles staat in het meebewegende stelsel van de golf, dus het water stroomt naar de golf toe en tegen de wand op.
   q is de breekfase: q<0 ligt voor het breekpunt, q=0 gooit de lip, q rond 1 tot 2,6 is de tube, daarna schuim.
   i is de plek op het profiel: 0 vlak water voor de golf, 5 midden op de wand, 9 de punt van de lip, 12 kam, 16 achterkant. */
const NI=161, NQ=192, IM=16, QC=1, QS=1.6, QA=Math.asinh(16/QS), LI=81, LQ=72;
const gauss=(a,h,w)=>a.map(z=>h*Math.exp(-((z/w)**2)));
const Z0=[3,2.2,1.65,1.2,.85,.55,.32,.2,.13,.07,0,-.08,-.2,-.5,-1,-1.9,-3.2];
const KEYS=[
 [-16,Z0,gauss(Z0,.22,.95)],
 [-8,Z0,gauss(Z0,.40,.88)],
 [-4.6,Z0,gauss(Z0,.62,.78)],
 [-1.9,[3,2.1,1.45,.98,.62,.36,.2,.13,.09,.05,0,-.06,-.16,-.45,-.95,-1.9,-3.2],[0,0,.01,.06,.2,.42,.62,.71,.765,.81,.84,.85,.835,.7,.42,.1,0]],
 [-.7,[3,2,1.3,.8,.44,.2,.1,.1,.13,.16,.13,.05,-.08,-.4,-.9,-1.9,-3.2],[0,0,-.01,.02,.15,.4,.65,.8,.885,.94,.975,.99,.98,.8,.46,.1,0]],
 [0,[3,2,1.3,.76,.36,.08,-.02,.07,.29,.47,.36,.17,-.04,-.38,-.9,-1.9,-3.2],[0,0,-.02,0,.11,.36,.64,.85,.905,.865,.965,1.01,.99,.8,.46,.1,0]],
 [.45,[3,2,1.35,.8,.36,.04,-.06,.05,.44,.87,.68,.31,0,-.36,-.9,-1.9,-3.2],[0,0,-.02,-.01,.09,.34,.62,.865,.86,.52,.81,.995,.99,.8,.46,.1,0]],
 [.95,[3,2.1,1.5,.9,.38,.03,-.08,.05,.54,1.12,.9,.42,.02,-.36,-.9,-1.9,-3.2],[0,0,0,-.01,.08,.32,.6,.85,.84,-.04,.70,.97,.98,.8,.46,.1,0]],
 [2.6,[3,2.15,1.6,.95,.42,.08,-.02,.1,.56,1.16,.95,.46,.04,-.36,-.9,-1.9,-3.2],[0,0,0,-.01,.07,.28,.52,.74,.74,-.04,.63,.87,.9,.76,.44,.1,0]],
 [3.6,[3,2.3,1.75,1.15,.72,.46,.36,.42,.74,1.24,1.06,.58,.1,-.36,-.9,-1.9,-3.2],[0,0,0,0,.03,.11,.22,.32,.36,.04,.5,.71,.76,.66,.4,.1,0]],
 [4.8,[3,2.5,2.05,1.8,1.66,1.58,1.5,1.4,1.27,1.1,.88,.56,.15,-.35,-.9,-1.9,-3.2],[0,0,0,.02,.1,.19,.27,.34,.4,.45,.5,.54,.56,.48,.32,.1,0]],
 [9,[3,2.55,2.15,1.9,1.75,1.65,1.55,1.44,1.3,1.1,.86,.52,.1,-.4,-.95,-1.9,-3.2],[0,0,0,.01,.06,.12,.18,.23,.28,.32,.36,.39,.4,.35,.24,.08,0]],
 [16,[3,2.55,2.15,1.9,1.75,1.65,1.55,1.44,1.3,1.1,.86,.52,.1,-.4,-.95,-1.9,-3.2],[0,0,0,.01,.04,.08,.12,.16,.19,.22,.25,.27,.28,.25,.18,.06,0]]
];
const qOfRow=r=>QC+QS*Math.sinh(QA*(2*r/(NQ-1)-1));
const rowOfQ=q=>clamp(.5+.5*Math.asinh((q-QC)/QS)/QA)*(NQ-1);
// monotone derde graads interpolatie over ongelijke afstanden
function hermite(xs,ys,x){
 const n=xs.length;if(x<=xs[0])return ys[0];if(x>=xs[n-1])return ys[n-1];
 let k=0;while(x>xs[k+1])k++;
 const d=j=>(ys[j+1]-ys[j])/(xs[j+1]-xs[j]);
 const m=j=>{if(j<=0||j>=n-1)return 0;const a=d(j-1),b=d(j);return a*b<=0?0:2*a*b/(a+b)};
 const h=xs[k+1]-xs[k],t=(x-xs[k])/h,t2=t*t,t3=t2*t;
 return ys[k]*(2*t3-3*t2+1)+m(k)*h*(t3-2*t2+t)+ys[k+1]*(3*t2-2*t3)+m(k+1)*h*(t3-t2);
}
function foamMask(q,i){
 const g=(c,w)=>Math.exp(-(((i-c)/w)**2));
 let f=g(9.1,.75)*sstep(-.45,.25,q)*.95;
 f=Math.max(f,g(10.6,1.1)*sstep(.1,1,q)*.55);
 f=Math.max(f,g(2.45,.8)*sstep(.8,1.05,q));                       // inslag van de lip
 f=Math.max(f,sstep(.7,1.6,i)*(1-sstep(2.6,4.2,i))*sstep(1,2.2,q)*.85);
 f=Math.max(f,sstep(2.3,3.7,q)*sstep(1.1,2.2,i)*(1-sstep(11.5,14.5,i)*.45));
 f=Math.max(f,sstep(1.2,3,q)*g(11.8,1.6)*.7);
 f*=1-.35*sstep(7,16,q);
 return clamp(f);
}
const Golf={A:new Float32Array(NI*NQ*4),D:new Float32Array(NI*NQ*4),L:new Float32Array(LI*LQ*4),
 H:15,xb:0,t:0,Wc:11,chop:.2,amp:1,qmax:99,
 bakeVorm(){
  const {A,D}=this,xs=KEYS.map(k=>k[0]);
  for(let r=0;r<NQ;r++){
   const q=qOfRow(r),cz=[],cy=[];
   for(let j=0;j<=IM;j++){cz.push(hermite(xs,KEYS.map(k=>k[1][j]),q));cy.push(hermite(xs,KEYS.map(k=>k[2][j]),q))}
   // centripetale Catmull Rom door de controlepunten
   for(let s=0;s<NI;s++){
    const f=s/(NI-1)*IM,k=Math.min(IM-1,Math.floor(f)),t=f-k,g=(a,j)=>j<0?2*a[0]-a[1]:j>IM?2*a[IM]-a[IM-1]:a[j];
    const P=[-1,0,1,2].map(o=>[g(cz,k+o),g(cy,k+o)]),dt=[0,1,2].map(o=>Math.max(1e-4,Math.hypot(P[o+1][0]-P[o][0],P[o+1][1]-P[o][1])**.5));
    const o=(r*NI+s)*4;
    for(let c=0;c<2;c++){
     let m1=(P[1][c]-P[0][c])/dt[0]-(P[2][c]-P[0][c])/(dt[0]+dt[1])+(P[2][c]-P[1][c])/dt[1];
     let m2=(P[2][c]-P[1][c])/dt[1]-(P[3][c]-P[1][c])/(dt[1]+dt[2])+(P[3][c]-P[2][c])/dt[2];
     m1*=dt[1];m2*=dt[1];
     A[o+c]=(2*P[1][c]-2*P[2][c]+m1+m2)*t*t*t+(-3*P[1][c]+3*P[2][c]-2*m1-m2)*t*t+m1*t+P[1][c];
    }
    A[o+3]=foamMask(q,f);
   }
   // reistijd van het water langs het profiel, zodat patronen met de stroming meebewegen
   let T=0;
   for(let s=0;s<NI;s++){const o=(r*NI+s)*4;
    if(s){const ds=Math.hypot(A[o]-A[o-4],A[o+1]-A[o-3]);T+=ds/this.stroom(A[o+1])}
    A[o+2]=T}
  }
  const di=IM/(NI-1);
  for(let r=0;r<NQ;r++)for(let s=0;s<NI;s++){
   const o=(r*NI+s)*4,a=(r*NI+Math.max(0,s-1))*4,b=(r*NI+Math.min(NI-1,s+1))*4,w=(Math.min(NI-1,s+1)-Math.max(0,s-1))*di;
   const r0=Math.max(0,r-1),r1=Math.min(NQ-1,r+1),c=(r0*NI+s)*4,d=(r1*NI+s)*4,dq=qOfRow(r1)-qOfRow(r0);
   D[o]=(A[b]-A[a])/w;D[o+1]=(A[b+1]-A[a+1])/w;D[o+2]=(A[d]-A[c])/dq;D[o+3]=(A[d+1]-A[c+1])/dq;
  }
 },
 // snelheid van de opstroom als deel van Wc, afhankelijk van de hoogte
 stroom:y=>Math.sqrt(Math.max(.3,1-.72*Math.max(0,y))),
 /* Licht vooraf uitrekenen in de dwarsdoorsnede: hoeveel hemel zie je, hoeveel licht komt door het water heen,
    staat de zon erop, en hoeveel meter water moet het zonlicht door. Dat geeft de doorschijnende lip. */
 bakeLicht(sun,H){
  const {A,L}=this,step=(NI-1)/(LI-1),pz=new Float32Array(LI),py=new Float32Array(LI),pl=Math.max(.25,Math.hypot(sun[1],sun[2]));
  const cast=(z,y,dz,dy,inside)=>{ // [vrij, dikte]
   const hits=[];
   for(let k=0;k<LI-1;k++){
    const ez=pz[k+1]-pz[k],ey=py[k+1]-py[k],den=dz*ey-dy*ez;if(Math.abs(den)<1e-9)continue;
    const wz=pz[k]-z,wy=py[k]-y,t=(wz*ey-wy*ez)/den,u=(wz*dy-wy*dz)/den;
    if(t>1e-4&&u>=0&&u<1)hits.push(t)}
   if(!hits.length)return[inside?0:1,inside?9:0];
   hits.sort((a,b)=>a-b);let th=0,prev=0,ins=inside;
   for(const h of hits){if(ins)th+=h-prev;prev=h;ins=!ins}
   if(ins)th+=3;
   return[0,th]};
  for(let r=0;r<LQ;r++){
   const row=Math.round(r/(LQ-1)*(NQ-1));
   for(let s=0;s<LI;s++){const o=(row*NI+Math.round(s*step))*4;pz[s]=A[o];py[s]=A[o+1]}
   for(let s=0;s<LI;s++){
    const a=Math.max(0,s-1),b=Math.min(LI-1,s+1);let tz=pz[b]-pz[a],ty=py[b]-py[a],l=Math.hypot(tz,ty)||1;tz/=l;ty/=l;
    const nz=ty,ny=-tz, z=pz[s]+nz*.012,y=py[s]+ny*.012;   // normaal wijst het water uit
    let ao=0,wa=0,gl=0,wg=0;
    for(let k=0;k<14;k++){
     const an=(k+.5)/14*Math.PI,dz=Math.cos(an),dy=Math.sin(an),c=dz*nz+dy*ny,w=Math.max(c,0);
     if(c>0){const h=cast(z,y,dz,dy,false);ao+=w*h[0];wa+=w;gl+=(h[0]?0:Math.exp(-h[1]*H*.16))*dy;wg+=dy}
     else{const h=cast(z-nz*.024,y-ny*.024,dz,dy,true);gl+=Math.exp(-h[1]*H*.16)*dy;wg+=dy}
    }
    // waar de normaal omlaag wijst bestaat een deel van de halve bol uit water
    ao=wa>0?ao/wa*(.5+.5*clamp(ny+.6)):0;
    let sv=0,st=0;
    for(let k=-2;k<=2;k++){
     const an=Math.atan2(sun[1],sun[2])+k*.035,dz=Math.cos(an),dy=Math.sin(an),c=dz*nz+dy*ny;
     if(c>0){const h=cast(z,y,dz,dy,false);sv+=h[0];st+=h[0]?0:h[1]}else st+=cast(z-nz*.024,y-ny*.024,dz,dy,true)[1]}
    const o=(r*LI+s)*4;L[o]=ao;L[o+1]=gl/wg;L[o+2]=sv/5;L[o+3]=Math.min(8,st/5/pl);
   }
  }
 },
 q(x){const q=(this.xb-x)/this.H+.22*Math.sin(x*.023)+.14*Math.sin(x*.057+1.3),m=this.qmax;return q<m-1?q:m-Math.exp(-(q-m+1))},
 smp(T,q,i,out){
  const r=rowOfQ(q),r0=Math.min(NQ-2,r|0),fr=r-r0,s=clamp(i/IM)*(NI-1),s0=Math.min(NI-2,s|0),fs=s-s0,o=(r0*NI+s0)*4,p=o+NI*4;
  for(let c=0;c<4;c++)out[c]=(T[o+c]*(1-fs)+T[o+4+c]*fs)*(1-fr)+(T[p+c]*(1-fs)+T[p+4+c]*fs)*fr;
  return out},
 hobbel(x,l,i){ // zelfde formule als in de shader
  const m=1-.75*sstep(6.5,8.5,i)*(1-sstep(11,13,i));
  return this.chop*m*(.5*Math.sin(.31*x+.23*l)+.35*Math.sin(-.19*x+.41*l+1)+.25*Math.sin(.62*x+.17*l+2)+.15*Math.sin(.11*x-.83*l))},
 _a:[0,0,0,0],_d:[0,0,0,0],
 // volledig oppervlak op plek (x,i): positie, normaal, raaklijnen, stroming
 op(x,i){
  const H=this.H,q=this.q(x),a=this.smp(this.A,q,i,this._a),d=this.smp(this.D,q,i,this._d),qx=-1/H,am=this.amp;
  const Px=[1,d[3]*qx*H*am,d[2]*qx*H],Pi=[0,d[1]*H*am,d[0]*H],n=V.norm(V.cross(Px,Pi)),l=a[2]*H-this.Wc*this.t,h=this.hobbel(x,l,i);
  return{q,p:[x+n[0]*h,a[1]*H*am+n[1]*h,a[0]*H+n[2]*h],n,Px,Pi,W:this.Wc*this.stroom(a[1]*am),F:a[3],y:a[1],h}},
 punt(x,i){const a=this.smp(this.A,this.q(x),i,this._a);return[x,a[1]*this.H*this.amp,a[0]*this.H]},
 // afstand met teken tot het water in de dwarsdoorsnede bij x (positief is lucht)
 afstand(p){
  const q=this.q(p[0]),H=this.H,a=[0,0,0,0];let best=1e9,bi=0,bz=0,by=0,nz=0,ny=1,lz=0,ly=0;
  for(let k=0;k<=80;k++){
   this.smp(this.A,q,k/5,a);const z=a[0]*H,y=a[1]*H*this.amp;
   if(k){const ez=z-lz,ey=y-ly,L=ez*ez+ey*ey||1e-6,u=clamp(((p[2]-lz)*ez+(p[1]-ly)*ey)/L),cz=lz+ez*u,cy=ly+ey*u,d=Math.hypot(p[2]-cz,p[1]-cy);
    if(d<best){best=d;bi=(k-1+u)/5;bz=cz;by=cy;const l=Math.sqrt(L);nz=ey/l;ny=-ez/l}}
   lz=z;ly=y}
  const s=(p[2]-bz)*nz+(p[1]-by)*ny;
  if(p[2]>3*H)return{d:p[1],i:0,n:[0,1,0]};
  return{d:s<0?-best:best,i:bi,n:[0,ny,nz]}}
};
