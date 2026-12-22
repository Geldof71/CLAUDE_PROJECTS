'use strict';
// Spray, mist, klappend water en het schuimspoor achter het board. Alles in het stelsel van de golf: stilstaand water beweegt naar -z.
const FX={N:7000,SN:150,k:0,dicht:1,
 reset(){const N=this.N;for(const a of['x','y','z','a','b','c','l','m','s','g','al','ro','ty','li','gr','dr'])this[a]=this[a]||new Float32Array(N);this.l.fill(0);this.d=this.d||new Float32Array(N*11);this.sd=this.sd||new Float32Array(this.SN*30);this.sp=[];this.st=0;this.rest={}},
 bij(p,v,o){const k=this.k=(this.k+1)%this.N;this.x[k]=p[0];this.y[k]=p[1];this.z[k]=p[2];this.a[k]=v[0];this.b[k]=v[1];this.c[k]=v[2];this.l[k]=this.m[k]=o.l;this.s[k]=o.s;this.g[k]=o.g||0;this.al[k]=o.al;this.ro[k]=rnd(6.28);this.ty[k]=o.ty||0;this.li[k]=o.li===undefined?1:o.li;this.gr[k]=o.gr===undefined?9.8:o.gr;this.dr[k]=o.dr||0},
 aantal(nm,r,dt){const v=(this.rest[nm]||0)+r*dt*this.dicht,n=Math.min(60,Math.floor(v));this.rest[nm]=v-Math.floor(v);return n},
 stap(F,C,dt,pl){
  const H=pl.H,hs=Math.sqrt(H/13),W=Golf.Wc,wind=-W*.75-4*pl.mist,cx=C.e[0];
  // over de zichtbare golf strooien
  const X=()=>cx+(Math.random()<.55?rnd(-15,60):rnd(-90,190));
  for(let n=this.aantal('kam',620*pl.mist,dt);n--;){const x=X(),q=Golf.q(x);if(q<-1.9||q>2.6)continue;const st=sstep(-1.9,-.2,q)*(1-.5*sstep(1.2,2.6,q)),ver=1+Math.abs(x-cx)*.012,p=Golf.punt(x,rnd(9.6,12));
   this.bij(p,[rnd(-1,1),rnd(1.5,5)*hs*st,-W*.35-rnd(5)],{l:rnd(.9,2.3),s:rnd(.35,.9)*hs*ver,g:2.1*hs,al:.17*st*rnd(.5,1.3),gr:1.6,dr:1.5});
   if(Math.random()<.5)this.bij(p,[rnd(-1,1),rnd(1,5)*st,-W*.2-rnd(6)],{l:rnd(.5,1.2),s:rnd(.012,.035)*ver,al:.6*st,ty:1,gr:7,dr:.6})}
  for(let n=this.aantal('lip',420,dt);n--;){const x=X(),q=Golf.q(x);if(q<-.25||q>1)continue;const p=Golf.punt(x,rnd(8.7,9.6)),v=sstep(-.2,.8,q);
   this.bij(p,[rnd(-1,1),-v*rnd(3,10)*hs,rnd(3,8)*hs*(1-v*.5)],{l:rnd(.4,1),s:rnd(.03,.10),g:.1,al:.55,ty:Math.random()<.6?1:2,gr:9})}
  for(let n=this.aantal('klap',1150,dt);n--;){const x=X(),q=Golf.q(x);if(q<.8||q>2.7)continue;const st=1-.65*sstep(1,2.4,q),p=Golf.punt(x,rnd(2.1,2.7)),r=Math.random();p[1]+=rnd(.6);
   if(r<.55)this.bij(p,[rnd(-3,3),rnd(2.5,9.5)*hs*st,rnd(-2,6)*hs],{l:rnd(.7,1.8),s:rnd(.6,1.5)*hs,g:1.7*hs,al:.42*st+.08,gr:6,dr:.7});
   else this.bij(p,[rnd(-4,4),rnd(4,13)*hs*st,rnd(-1,8)*hs],{l:rnd(.7,1.6),s:r<.85?rnd(.02,.06):rnd(.04,.13),al:.7,ty:r<.85?1:2,gr:9.8})}
  for(let n=this.aantal('rol',800,dt);n--;){const x=cx+rnd(-130,50),q=Golf.q(x);if(q<2.3||q>13)continue;const p=Golf.punt(x,rnd(1.8,10)),st=1-.6*sstep(5,13,q),r=Math.random();
   if(r<.7)this.bij(p,[rnd(-1.5,1.5),rnd(1,6)*hs*st,rnd(-1,4)],{l:rnd(.6,1.7),s:rnd(.7,1.7)*hs,g:1.4*hs,al:.30*st,gr:5,dr:.7});
   else this.bij(p,[rnd(-3,3),rnd(3,9)*hs*st,rnd(0,6)],{l:rnd(.5,1.3),s:rnd(.02,.09),al:.7,ty:r<.85?1:2})}
  // spit: de tube blaast mist naar buiten
  if(F.spit>.05){const x=Golf.xb-1.9*H,c=V.mix(Golf.punt(x,5),Golf.punt(x,8.2),.5);for(let n=this.aantal('spit',520*F.spit,dt);n--;)this.bij(V.add(c,[rnd(-3,6),rnd(-1,1)*H*.16,rnd(-1,1)*H*.16]),[rnd(20,34),rnd(-1,2),rnd(-1,3)],{l:rnd(.6,1.5),s:rnd(.5,1.2),g:2.4,al:.22,gr:.5,dr:.8,li:.85})}
  // water van het board
  const b=F.o;if(F.nat){const s=F.s,lift=clamp((s-5)/14),r=V.cross(F.f,F.n),tail=V.mad(F.o,F.f,-.75),t=F.dpsi,ta=Math.min(1,Math.abs(t)/2);
   const bz=Golf.op(F.x,F.i),stroom=V.mul(V.norm(bz.Pi),bz.W);
   for(let n=this.aantal('rail',130*lift+900*ta*lift,dt);n--;){const k=Math.sign(t)||1,e=rnd(-.7,.45),p=V.add(V.mad(F.o,F.f,e),V.mul(r,k*.20));
    const uit=V.add(V.add(V.mul(r,-k*rnd(1,7.5)*ta*lift-rnd(-1,1)*.8),V.mul(F.n,rnd(.6,2.2)+rnd(5.2)*ta*lift)),V.add(V.mul(F.f,rnd(0,s*.25)),V.mul(stroom,.8)));
    const q=Math.random();if(q<.22)this.bij(p,uit,{l:rnd(.4,1),s:rnd(.10,.28),g:.9,al:.26+.22*ta,gr:5,dr:1.2,li:F.zon*.4+.6});else this.bij(p,uit,{l:rnd(.35,.95),s:rnd(.008,.03),al:.85,ty:1,li:F.zon*.4+.6})}
   for(let n=this.aantal('staart',170*lift,dt);n--;)this.bij(V.add(tail,V.mul(r,rnd(-.16,.16))),V.add(V.add(V.mul(stroom,.9),V.mul(F.n,rnd(.8,3.4))),[rnd(-1,1),0,rnd(-1,1)]),{l:rnd(.25,.6),s:rnd(.01,.05),al:.8,ty:1,li:F.zon*.4+.6})}
  if(F.plons>.05)for(let n=this.aantal('plons',900*F.plons,dt);n--;){const r=Math.random();this.bij(V.add(F.J.bekken,[rnd(-.8,.8),-.5,rnd(-.8,.8)]),[rnd(-5,5),rnd(3,11),rnd(-5,5)],{l:rnd(.5,1.3),s:r<.3?rnd(.3,.8):rnd(.02,.09),g:r<.3?1.4:0,al:r<.3?.4:.85,ty:r<.3?0:r<.8?1:2})}
  if(F.ski&&F.ski.v>3){const k=F.ski,a=V.mad(k.o,k.f,-1.7);for(let n=this.aantal('ski',420,dt);n--;){const r=Math.random();this.bij(V.add(a,[0,.1,rnd(-.4,.4)]),V.add(V.mul(k.f,-rnd(2,7)),[rnd(-1,1),rnd(2,6.5),rnd(-1.6,1.6)-W*.35]),{l:rnd(.4,1),s:r<.35?rnd(.15,.4):rnd(.015,.05),g:r<.35?1:0,al:r<.35?.25:.8,ty:r<.35?0:1})}}
  // bewegen
  for(let k=0;k<this.N;k++)if(this.l[k]>0){this.l[k]-=dt;this.b[k]-=this.gr[k]*dt;const d=this.dr[k];if(d){const e=Math.exp(-d*dt);this.a[k]*=e;this.b[k]*=e;this.c[k]=wind+(this.c[k]-wind)*e}
   this.x[k]+=this.a[k]*dt;this.y[k]+=this.b[k]*dt;this.z[k]+=this.c[k]*dt;this.s[k]+=this.g[k]*dt;this.ro[k]+=dt*.25;if(this.y[k]<-.6)this.l[k]=0}
  // spoor: elk punt drijft met het water de wand op
  for(const s of this.sp){const g=Golf.op(s.x,Math.min(s.i,15.5));s.i+=g.W/Math.max(1,V.len(g.Pi))*dt;s.a+=dt/3.4;s.b+=dt*(.10+.10*s.k)}
  while(this.sp.length&&(this.sp[0].a>1||this.sp[0].i>15.5||this.sp[0].i>8.4&&this.sp[0].q>-.8))this.sp.shift();
  this.st-=dt;if(F.nat){const n={x:F.x-F.f[0]*.5,i:F.i,a:0,b:.13+.10*Math.min(1,Math.abs(F.dpsi)/2),k:Math.min(1,Math.abs(F.dpsi)/2),q:Golf.q(F.x)};if(this.st<=0||!this.sp.length){this.sp.push(n);this.st=1/42;if(this.sp.length>this.SN)this.sp.shift()}else this.sp[this.sp.length-1]=n}
  else if(this.sp.length&&this.sp[this.sp.length-1].a<.05)this.sp.push({...this.sp[this.sp.length-1],a:2})},
 spoorData(){const sp=this.sp.filter(s=>s.a<=1),n=sp.length;let o=0;for(let k=0;k<n;k++){const a=sp[Math.max(0,k-1)],b=sp[Math.min(n-1,k+1)],s=sp[k],A=Golf.punt(a.x,a.i),B=Golf.punt(b.x,b.i),g=Golf.op(s.x,s.i),e1=V.norm(g.Px),e2=V.norm(g.Pi),d=V.sub(B,A);let u=V.dot(d,e1),v=V.dot(d,e2);const l=Math.hypot(u,v)||1;u/=l;v/=l;
   for(let j=0;j<5;j++){const c=j/2-1;this.sd[o++]=s.x;this.sd[o++]=s.i;this.sd[o++]=c;this.sd[o++]=s.a;this.sd[o++]=-v*c*s.b*1.7;this.sd[o++]=u*c*s.b*1.7}}return n},
 vul(C){let n=0;const d=this.d,L=[];for(let k=0;k<this.N;k++)if(this.l[k]>0){const z=(this.x[k]-C.e[0])*C.f[0]+(this.y[k]-C.e[1])*C.f[1]+(this.z[k]-C.e[2])*C.f[2];if(z>-.5)L.push([z,k])}
  L.sort((a,b)=>b[0]-a[0]);for(const[,k]of L){const o=n++*11,t=this.l[k]/this.m[k];d[o]=this.x[k];d[o+1]=this.y[k];d[o+2]=this.z[k];d[o+3]=this.s[k];d[o+4]=this.al[k]*Math.min(1,t*1.8)*Math.min(1,(1-t)*9+.15);d[o+5]=this.ro[k];d[o+6]=this.ty[k];d[o+7]=this.li[k];d[o+8]=this.a[k];d[o+9]=this.b[k];d[o+10]=this.c[k]}return n}
};
