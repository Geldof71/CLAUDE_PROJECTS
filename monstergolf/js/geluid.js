'use strict';
// Alle geluid wordt ter plekke gemaakt met Web Audio
const Geluid={aan:true,muziek:true,
 start(){if(this.c){this.c.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const c=this.c=new A(),n=c.sampleRate*4;
  const buf=(f)=>{const b=c.createBuffer(2,n,c.sampleRate);for(let k=0;k<2;k++)f(b.getChannelData(k));return b};
  const wit=buf(d=>{for(let i=0;i<n;i++)d[i]=Math.random()*2-1}),bruin=buf(d=>{let l=0;for(let i=0;i<n;i++){l=(l+.02*(Math.random()*2-1))/1.02;d[i]=l*3.5}for(let i=0;i<4000;i++){const t=i/4000;d[n-4000+i]=d[n-4000+i]*(1-t)+d[i]*t}});this.wit=wit;
  this.uit=c.createGain();this.lp=c.createBiquadFilter();this.lp.type='lowpass';this.lp.frequency.value=18000;const comp=c.createDynamicsCompressor();this.uit.connect(this.lp).connect(comp).connect(c.destination);this.uit.gain.value=this.aan?.8:0;
  const ir=c.createBuffer(2,c.sampleRate*1.6,c.sampleRate);for(let k=0;k<2;k++){const d=ir.getChannelData(k);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3)}
  this.rv=c.createConvolver();this.rv.buffer=ir;this.rg=c.createGain();this.rg.gain.value=.08;this.rv.connect(this.rg).connect(this.uit);
  const laag=(b,type,f,q)=>{const s=c.createBufferSource(),g=c.createGain(),fl=c.createBiquadFilter();s.buffer=b;s.loop=true;s.playbackRate.value=rnd(.9,1.1);fl.type=type;fl.frequency.value=f;fl.Q.value=q;g.gain.value=0;s.connect(fl).connect(g).connect(this.uit);g.connect(this.rv);s.start();return{g,f:fl}};
  this.L={dreun:laag(bruin,'lowpass',110,.6),brul:laag(bruin,'bandpass',420,.4),ruis:laag(wit,'bandpass',1700,.35),glij:laag(wit,'bandpass',3600,.8),wind:laag(wit,'bandpass',620,2.2),ski:laag(bruin,'bandpass',210,5),heli:laag(bruin,'bandpass',95,1.4)};{const o=c.createOscillator(),g=c.createGain();this.hg=c.createGain();o.type='sawtooth';o.frequency.value=11;g.gain.value=.5;this.hg.gain.value=.5;this.L.heli.g.disconnect();this.L.heli.g.connect(this.hg).connect(this.uit);o.connect(g).connect(this.hg.gain);o.start()}
  this.mg=c.createGain();this.mg.gain.value=.0;this.mg.connect(this.uit);this.mg.connect(this.rv);this.mt=c.currentTime+.1;this.ms=0},
 zet(p,v,t=.12){p.setTargetAtTime(v,this.c.currentTime,t)},
 stap(F,sp){if(!this.c)return;const c=this.c,L=this.L,q=F.q===undefined?-3:F.q,dicht=sstep(-3.5,.6,q),hs=sp.H/14,d=sp.duik,z=this.zet.bind(this);
  z(L.dreun.g.gain,(.35+1.1*dicht)*hs);z(L.brul.g.gain,(.12+1.0*dicht)*hs);z(L.ruis.g.gain,.012+.05*dicht);z(L.glij.g.gain,F.nat?clamp(F.s/26)**2*.10+Math.min(.13,Math.abs(F.dpsi)*F.s*.0026):0,.05);z(L.glij.f.frequency,2500+F.s*90);
  z(L.wind.g.gain,.018+.0022*F.s);z(L.wind.f.frequency,420+F.s*24);z(L.ski.g.gain,F.ski&&F.ski.v>3?clamp(1-F.ski.d/70)*.9:0);z(L.ski.f.frequency,170+(F.ski?F.ski.v*5:0));
  z(L.heli.g.gain,sp.menu?.05:.16);z(this.lp.frequency,d>.3?260:sp.traag<.8?900:sp.tube>.1?5200:18000,.09);z(this.rg.gain,sp.tube>.1?.55:.07,.25);z(this.mg.gain,this.muziek?(d>.3?.05:sp.menu?.16:.24):0,.4);this.maat(sp,dicht)},
 // rustige slagwerkpartij die meegroeit met het gevaar
 maat(sp,span){const c=this.c,st=60/86/4;if(this.mt<c.currentTime-.5)this.mt=c.currentTime+.05;while(this.mt<c.currentTime+.18){const k=this.ms++%32,t=this.mt,i=sp.menu?.2:span;
   if([0,6,10,16,22,26].includes(k)&&(i>.15||k%16===0))this.trom(t,k%16===0?52:66,k%16===0?1:.55);if(i>.45&&[3,8,13,19,24,28,30].includes(k))this.trom(t,k%2?118:96,.32*i);if(i>.7&&k%2===0)this.tik(t,.05+.05*(k%8===4));
   if(k===0){const n=[36.71,43.65,32.70,49][Math.floor(this.ms/32)%4];for(const[m,v]of[[1,.34],[2,.13],[3,.07],[4.02,.035]]){const o=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter();o.type='sawtooth';o.frequency.value=n*m;f.type='lowpass';f.frequency.value=180+500*i;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+1.4);g.gain.linearRampToValueAtTime(0,t+st*32+1);o.connect(f).connect(g).connect(this.mg);o.start(t);o.stop(t+st*32+1.1)}}
   this.mt+=st}},
 trom(t,f,v){const c=this.c,o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(f*1.9,t);o.frequency.exponentialRampToValueAtTime(f,t+.09);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+.65);o.connect(g).connect(this.mg);o.start(t);o.stop(t+.7)},
 tik(t,v){const c=this.c,s=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter();s.buffer=this.wit;f.type='highpass';f.frequency.value=6500;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+.06);s.connect(f).connect(g).connect(this.mg);s.start(t,rnd(3),.08)},
 klap(v=1,f=700,d=1.4){if(!this.c)return;const c=this.c,t=c.currentTime,s=c.createBufferSource(),g=c.createGain(),l=c.createBiquadFilter();s.buffer=this.wit;l.type='lowpass';l.frequency.setValueAtTime(f*5,t);l.frequency.exponentialRampToValueAtTime(f*.3,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.03);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(l).connect(g).connect(this.uit);g.connect(this.rv);s.start(t,rnd(1),d+.1)},
 toon(groot){if(!this.c)return;const c=this.c,t=c.currentTime;(groot?[293.7,440,587.3]:[440]).forEach((f,k)=>{const o=c.createOscillator(),g=c.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t+k*.07);g.gain.linearRampToValueAtTime(.09,t+k*.07+.015);g.gain.exponentialRampToValueAtTime(.0005,t+k*.07+.7);o.connect(g).connect(this.uit);g.connect(this.rv);o.start(t+k*.07);o.stop(t+k*.07+.8)})},
 demp(){this.aan=!this.aan;if(this.c)this.zet(this.uit.gain,this.aan?.8:0,.05);return this.aan}
};
