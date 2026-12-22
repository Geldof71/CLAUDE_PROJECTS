'use strict';
// Renderer op kale WebGL2: HDR, MSAA, schaduwkaart, bloom
const Beeld={
 schaal:1,laag:false,
 init(cv){
  this.cv=cv;const gl=this.gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});if(!gl)return false;
  this.hdr=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));gl.getExtension('OES_texture_float_linear');
  const P=(v,f)=>this.prog(v,f);
  this.p={pano:P(S.schermV,S.panoF),lucht:P(S.schermV,S.luchtF),water:P(S.waterV,S.waterF),spoor:P(S.spoorV,S.spoorF),model:P(S.modelV,S.modelF),bot:P(S.modelV.replace('#define PI','#define BOT\n#define PI'),S.modelF),
   sModel:P(S.modelV,S.schaduwF),sBot:P(S.modelV.replace('#define PI','#define BOT\n#define PI'),S.schaduwF),touw:P(S.touwV,S.touwF),deel:P(S.deelV,S.deelF),helder:P(S.schermV,S.helderF),omlaag:P(S.schermV,S.omlaagF),omhoog:P(S.schermV,S.omhoogF),eind:P(S.schermV,S.eindF)};
  this.leeg=gl.createVertexArray();
  // schaduwkaart
  this.sT=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.sT);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,1536,1536);
  for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
  this.sF=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.sF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,this.sT,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  this.tex={};this.maakRuis();this.rooster();
  // deeltjes en spoor
  this.dB=gl.createBuffer();this.dV=gl.createVertexArray();gl.bindVertexArray(this.dV);gl.bindBuffer(gl.ARRAY_BUFFER,this.dB);gl.bufferData(gl.ARRAY_BUFFER,FX.N*44,gl.DYNAMIC_DRAW);
  [[0,4,0],[1,4,16],[2,3,32]].forEach(([l,n,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,44,o);gl.vertexAttribDivisor(l,1)});
  this.wB=gl.createBuffer();this.wV=gl.createVertexArray();gl.bindVertexArray(this.wV);gl.bindBuffer(gl.ARRAY_BUFFER,this.wB);gl.bufferData(gl.ARRAY_BUFFER,FX.SN*5*24,gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,24,16);
  const ix=[];for(let k=0;k<FX.SN-1;k++)for(let j=0;j<4;j++){const a=k*5+j;ix.push(a,a+5,a+6,a,a+6,a+1)}this.wI=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.wI);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW);
  this.tB=gl.createBuffer();this.tV=gl.createVertexArray();gl.bindVertexArray(this.tV);gl.bindBuffer(gl.ARRAY_BUFFER,this.tB);gl.bufferData(gl.ARRAY_BUFFER,26*12,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
  gl.bindVertexArray(null);return true},
 prog(v,f){const gl=this.gl,p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h)+'\n'+s.split('\n').map((l,i)=>(i+1)+' '+l).slice(0,14).join('\n'));gl.attachShader(p,h)}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);let unit=0;for(let k=0;k<n;k++){const a=gl.getActiveUniform(p,k),nm=a.name.replace('[0]','');u[nm]={l:gl.getUniformLocation(p,a.name),t:a.type,u:a.type===gl.SAMPLER_2D||a.type===gl.SAMPLER_2D_SHADOW?unit++:0}}return{p,u}},
 // alle uniforms uit een object zetten; onbekende namen worden overgeslagen
 zet(P,...os){const gl=this.gl;if(this.nu!==P){gl.useProgram(P.p);this.nu=P}for(const o of os)for(const k in P.u){const v=o[k];if(v===undefined)continue;const u=P.u[k];
   switch(u.t){case gl.FLOAT:gl.uniform1f(u.l,v);break;case gl.INT:gl.uniform1i(u.l,v);break;case gl.FLOAT_VEC2:gl.uniform2fv(u.l,v);break;case gl.FLOAT_VEC3:gl.uniform3fv(u.l,v);break;case gl.FLOAT_VEC4:gl.uniform4fv(u.l,v);break;case gl.FLOAT_MAT4:gl.uniformMatrix4fv(u.l,false,v);break;default:gl.activeTexture(gl.TEXTURE0+u.u);gl.bindTexture(gl.TEXTURE_2D,v);gl.uniform1i(u.l,u.u)}}},
 scherm(){this.gl.bindVertexArray(this.leeg);this.gl.drawArrays(this.gl.TRIANGLES,0,3)},
 texData(nm,w,h,ifmt,fmt,type,data,filt,wrapS){const gl=this.gl,t=this.tex[nm]||(this.tex[nm]=gl.createTexture());gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,ifmt,w,h,0,fmt,type,data);
  const m=filt==='mip';if(m)gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,m?gl.LINEAR_MIPMAP_LINEAR:filt);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,m?gl.LINEAR:filt);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrapS);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrapS);
  if(m){const e=gl.getExtension('EXT_texture_filter_anisotropic');if(e)gl.texParameterf(gl.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,8)}return t},
 maakRuis(){
  const gl=this.gl,n=512,R=rng(5),h=new Float32Array(n*n),sx=new Float32Array(n*n),sy=new Float32Array(n*n),A=[];
  // golfjes: som van betegelbare golven met een oceaanachtig spectrum
  const tab=new Float32Array(n);for(let i=0;i<n;i++)tab[i]=Math.sin(i/n*Math.PI*2);
  for(let k=0;k<72;k++){const m=2+Math.pow(R(),1.7)*30,a=(R()-.5)*2.5+Math.PI/2*(R()<.3?0:1),kx=Math.round(Math.cos(a)*m),ky=Math.round(Math.sin(a)*m),l=Math.hypot(kx,ky)||1,amp=Math.pow(l,-1.35),ph=(R()*n)|0;
   for(let y=0;y<n;y++){let q=(ky*y+ph)&511;for(let x=0;x<n;x++){const o=y*n+x,s=tab[q&511],c=tab[(q+128)&511];h[o]+=s*amp;sx[o]+=c*amp*kx;sy[o]+=c*amp*ky;q=(q+kx)&511}}}
  let mh=0,ms=0;for(let o=0;o<n*n;o++){mh+=h[o]*h[o];ms+=sx[o]*sx[o]+sy[o]*sy[o]}mh=Math.sqrt(mh/n/n);ms=Math.sqrt(ms/n/n);
  const D=new Float32Array(n*n*4);for(let o=0;o<n*n;o++){D[o*4]=sx[o]/ms*.24;D[o*4+1]=sy[o]/ms*.24;D[o*4+2]=h[o]/mh*.5;D[o*4+3]=1}
  this.texData('golfje',n,n,gl.RGBA16F,gl.RGBA,gl.FLOAT,D,'mip',gl.REPEAT);
  // schuim: R web van cellen, G wolkenruis, B fijne belletjes, A grote vlekken
  const cel=(m,sd)=>{const r=rng(sd),p=[];for(let i=0;i<m*m;i++)p.push(r(),r());return(x,y)=>{const u=x*m,v=y*m,i=u|0,j=v|0;let a=9,b=9;for(let q=-1;q<=1;q++)for(let w=-1;w<=1;w++){const I=(i+w+m)%m,J=(j+q+m)%m,o=(J*m+I)*2,dx=i+w+p[o]-u,dy=j+q+p[o+1]-v,d=dx*dx+dy*dy;if(d<a){b=a;a=d}else if(d<b)b=d}return[Math.sqrt(a),Math.sqrt(b)]}};
  const per=(m,sd)=>{const r=rng(sd),g=Array.from({length:m*m},()=>r());return(x,y)=>{const u=x*m,v=y*m,i=u|0,j=v|0;let f=u-i,e=v-j;f=f*f*(3-2*f);e=e*e*(3-2*e);const G=(a,b)=>g[((b+m)%m)*m+(a+m)%m];return lerp(lerp(G(i,j),G(i+1,j),f),lerp(G(i,j+1),G(i+1,j+1),f),e)}};
  const c1=cel(9,1),c2=cel(21,2),c3=cel(62,3),ns=[4,8,16,32,64,128].map((m,k)=>per(m,20+k)),ng=[2,4,8].map((m,k)=>per(m,40+k)),w1=per(7,60),w2=per(7,61),F=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){let u=x/n,v=y/n,f=0,a=.5;for(const q of ns){f+=q(u,v)*a;a*=.55}f/=1.08;let g=0;a=.57;for(const q of ng){g+=q(u,v)*a;a*=.5}
   const wx=(u+(w1(u,v)-.5)*.09+1)%1,wy=(v+(w2(u,v)-.5)*.09+1)%1,A=c1(wx,wy),B=c2(wx,wy),C=c3(u,v);
   const web=Math.max(1-(A[1]-A[0])*2.7,(1-(B[1]-B[0])*2.3)*.8),o=(y*n+x)*4;
   F[o]=255*clamp(Math.pow(clamp(web),1.25)*.72+f*.42-.04);F[o+1]=255*clamp((f-.5)*1.7+.5);F[o+2]=255*clamp(1.1-C[0]*1.5);F[o+3]=255*clamp((g-.5)*1.6+.5)}
  this.texData('rim',n,n,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,F,'mip',gl.REPEAT)},
 rooster(){ // waternet: kolommen dicht rond de camera, rijen precies op het profiel
  const gl=this.gl,nx=this.laag?300:480,rij=[];for(let k=24;k>0;k--)rij.push([0,2.2*Math.pow(1.36,k)-2.2]);for(let s=0;s<NI;s++)rij.push([s/(NI-1)*IM,0]);for(let k=1;k<=24;k++)rij.push([IM,-(2.2*Math.pow(1.36,k)-2.2)]);
  const v=new Float32Array((nx+1)*rij.length*3),I=new Uint32Array(nx*(rij.length-1)*6);let o=0;for(const r of rij)for(let x=0;x<=nx;x++){v[o++]=x/nx*2-1;v[o++]=r[0];v[o++]=r[1]}
  o=0;for(let j=0;j<rij.length-1;j++)for(let x=0;x<nx;x++){const a=j*(nx+1)+x,b=a+nx+1;I[o++]=a;I[o++]=a+1;I[o++]=b+1;I[o++]=a;I[o++]=b+1;I[o++]=b}
  if(this.wat){gl.deleteBuffer(this.wat.b);gl.deleteBuffer(this.wat.i);gl.deleteVertexArray(this.wat.v)}
  const W=this.wat={v:gl.createVertexArray(),b:gl.createBuffer(),i:gl.createBuffer(),n:I.length};gl.bindVertexArray(W.v);gl.bindBuffer(gl.ARRAY_BUFFER,W.b);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,W.i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW);gl.bindVertexArray(null)},
 mesh(m){const gl=this.gl,v=gl.createVertexArray();gl.bindVertexArray(v);const at=(l,n,d)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,0,0);return b};
  const B=[at(0,3,m.P),at(1,3,m.N),at(2,3,m.K)];if(m.BI){at(3,4,m.BI);at(4,4,m.BW)}const i=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(m.I),gl.STATIC_DRAW);gl.bindVertexArray(null);return{v,n:m.I.length,B:[...B,i]}},
 modellen(){this.lichaam=this.mesh(maakLichaam());this.hoofd=[this.mesh(maakHoofd(false)),this.mesh(maakHoofd(true))];this.board=this.mesh(maakBoard());this.ski=this.mesh(maakSki());this.heli=this.mesh(maakHeli());this.rotor=this.mesh(maakRotor());this.meeuw=this.mesh(maakMeeuw());this.boot=this.mesh(maakBoot())},
 plek(pl){ // alles wat bij een plek hoort klaarzetten
  const gl=this.gl;this.pl=pl;const sun=V.norm(pl.zon);
  Golf.bakeLicht(sun,pl.H);
  this.texData('L',LI,LQ,gl.RGBA16F,gl.RGBA,gl.FLOAT,Golf.L,gl.LINEAR,gl.CLAMP_TO_EDGE);
  if(!this.vormKlaar){this.texData('A',NI,NQ,gl.RGBA32F,gl.RGBA,gl.FLOAT,Golf.A,gl.NEAREST,gl.CLAMP_TO_EDGE);this.texData('D',NI,NQ,gl.RGBA16F,gl.RGBA,gl.FLOAT,Golf.D,gl.LINEAR,gl.CLAMP_TO_EDGE);this.vormKlaar=true}
  this.landen=this.landen||{};this.land=this.landen[pl.soort]||(this.landen[pl.soort]=this.mesh(maakLand(pl.soort)));
  this.U={uSun:sun,uSunC:pl.zonC,uZen:pl.zen,uHor:pl.hor,uAmb:pl.amb,uHaze:pl.haze,uCov:pl.cov,uCirr:pl.cirr,uDark:pl.dark,uSter:pl.ster||0,uSeed:pl.seed,uDeep:pl.deep,uScat:pl.scat,uSig:pl.sig.map(x=>x*2.7),uRuw:pl.ruw,uStreep:pl.streep,uH:pl.H,uWc:.93*Math.sqrt(GR*pl.H),uChop:pl.chop*Math.min(1.8,pl.H/12),uSwell:pl.swell,
   tA:this.tex.A,tD:this.tex.D,tL:this.tex.L,tRim:this.tex.rim,tGolfje:this.tex.golfje,tSch:this.sT};
  const w=this.laag?2048:4096,h=w/4;if(this.panoT)gl.deleteTexture(this.panoT);const t=this.panoT=gl.createTexture(),f=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,10,this.hdr?gl.RGBA16F:gl.RGBA8,w,h);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);this.zet(this.p.pano,this.U);
  // in stroken, zodat de grafische kaart niet te lang vastzit
  gl.enable(gl.SCISSOR_TEST);for(let k=0;k<8;k++){gl.scissor(k*w/8,0,w/8,h);this.scherm();gl.flush()}gl.disable(gl.SCISSOR_TEST);
  gl.bindTexture(gl.TEXTURE_2D,t);gl.generateMipmap(gl.TEXTURE_2D);gl.deleteFramebuffer(f);this.U.tPano=t},
 maat(){
  const gl=this.gl,cv=this.cv,dpr=Math.min(window.devicePixelRatio||1,2),w=Math.max(2,Math.round(cv.clientWidth*Math.min(dpr,1.6)*this.schaal)),h=Math.max(2,Math.round(cv.clientHeight*Math.min(dpr,1.6)*this.schaal));
  if(w===this.w&&h===this.h)return;this.w=w;this.h=h;cv.width=w;cv.height=h;
  if(this.rt)for(const r of this.rt){gl.deleteFramebuffer(r.f);if(r.t)gl.deleteTexture(r.t);if(r.r)r.r.forEach(x=>gl.deleteRenderbuffer(x))}
  const fmt=this.hdr?gl.RGBA16F:gl.RGBA8,ms=Math.min(this.laag?2:4,...(gl.getInternalformatParameter(gl.RENDERBUFFER,fmt,gl.SAMPLES)||[0]).slice(0,1));
  const doel=(w,h)=>{const t=gl.createTexture(),f=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,fmt,w,h);for(const a of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w,h}};
  const m={f:gl.createFramebuffer(),r:[gl.createRenderbuffer(),gl.createRenderbuffer()]};gl.bindFramebuffer(gl.FRAMEBUFFER,m.f);
  gl.bindRenderbuffer(gl.RENDERBUFFER,m.r[0]);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,ms,fmt,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,m.r[0]);
  gl.bindRenderbuffer(gl.RENDERBUFFER,m.r[1]);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,ms,gl.DEPTH_COMPONENT32F,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,m.r[1]);
  this.rt=[m,doel(w,h)];let a=w,b=h;for(let k=0;k<6;k++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);this.rt.push(doel(a,b))}},
 /* F: beeldtoestand {t,xb,amp,qmax,J,o,f,n,ski,skiJ,touw}, C: camera {e,f,r,u,fov}, E: effecten */
 teken(F,C,E){
  const gl=this.gl,U=this.U,pl=this.pl,p=this.p;this.maat();const w=this.w,h=this.h,asp=w/h;
  const tf=Math.tan(C.fov/2);
  Object.assign(U,{uT:F.t,uXb:F.xb,uAmp:F.amp,uQmax:Math.min(F.qmax,99),uCam:C.e,uVP:M.mul(M.persp(C.fov,asp,.12,9000),M.view(C.e,C.r,C.u,C.f)),uCF:C.f,uCR:V.mul(C.r,tf*asp),uCU:V.mul(C.u,tf),uR:C.r,uU:C.u,uGrid:[C.e[0]+C.f[0]*8,12,6.2],uNat:F.t,uZon:F.zon});
  // schaduw rond de surfer
  const s=U.uSun,sr=V.norm(V.cross([0,1,0],s)),su=V.cross(s,sr),mid=F.J.bekken;U.uSVP=M.mul(M.ortho(7,7,-30,30),M.view(mid,sr,su,V.mul(s,-1)));
  const bm=M.basis(F.f,F.n,V.cross(F.f,F.n),F.o),bot=huidMatrices(F.J),bv=new Float32Array(208);bot.forEach((m,k)=>bv.set(m,k*16));
  let sv=null,sm=null;if(F.ski){sm=M.basis(F.ski.f,F.ski.n,V.cross(F.ski.f,F.ski.n),F.ski.o);sv=new Float32Array(208);huidMatrices(F.ski.J).forEach((m,k)=>sv.set(m,k*16))}
  const mesh=(P,m,o)=>{this.zet(P,U,o);gl.bindVertexArray(m.v);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0)};
  gl.bindFramebuffer(gl.FRAMEBUFFER,this.sF);gl.viewport(0,0,1536,1536);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.clear(gl.DEPTH_BUFFER_BIT);
  const Sv={uVP:U.uSVP};const su1=F.wie||SURFERS[0],su2=SURFERS[su1===SURFERS[1]?0:1];mesh(p.sBot,this.lichaam,{...Sv,uBot:bv});mesh(p.sBot,this.hoofd[su1.staart],{...Sv,uBot:bv});mesh(p.sModel,this.board,{...Sv,uM:bm});if(sm)mesh(p.sModel,this.ski,{...Sv,uM:sm});
  gl.bindFramebuffer(gl.FRAMEBUFFER,this.rt[0].f);gl.viewport(0,0,w,h);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
  gl.depthMask(false);gl.disable(gl.DEPTH_TEST);this.zet(p.lucht,U);this.scherm();gl.enable(gl.DEPTH_TEST);gl.depthMask(true);
  const land=M.basis([1,0,0],[0,1,0],[0,0,1],[pl.lp[0],-1,pl.lp[2]+Math.max(120,900-F.t*U.uWc)*.14]);
  mesh(p.model,this.land,{uM:land,uSoort:3,uGlans:.05,uAO:1});
  this.zet(p.water,U);gl.bindVertexArray(this.wat.v);gl.drawElements(gl.TRIANGLES,this.wat.n,gl.UNSIGNED_INT,0);
  const ao={uAO:F.ao,uKl1:F.kl1||[.75,.10,.03],uKl2:F.kl2||[.02,.25,.38]};
  const wie=w=>({uHuid:w.huid,uHaar:w.haar,uOog:w.oog,uBaard:w.baard||0});mesh(p.bot,this.lichaam,{uBot:bv,uSoort:1,uGlans:.3,...wie(su1),...ao});if(!C.kop)mesh(p.bot,this.hoofd[su1.staart],{uBot:bv,uSoort:1,uGlans:.3,...wie(su1),...ao});
  mesh(p.model,this.board,{uM:bm,uSoort:2,uGlans:.9,...ao});
  if(sm){mesh(p.model,this.ski,{uM:sm,uSoort:0,uGlans:.8,uAO:1,uZon:1});for(const m of[this.lichaam,this.hoofd[su2.staart]])mesh(p.bot,m,{uBot:sv,uSoort:1,uGlans:.3,uAO:1,uZon:1,...wie(su2),uKl1:[.03,.25,.45],uKl2:[.7,.7,.7]});}
  // leven rond de golf: helikopter, meeuwen en een boot met publiek in het kanaal
  const los=(m,x,o)=>mesh(p.model,m,{uM:x,uSoort:0,uGlans:.5,uAO:1,uZon:1,...o}),t=F.t,H=pl.H,q=F.J.bekken;
  {const e=[q[0]*.985+34+5*Math.sin(t*.21),H*1.25+13+1.6*Math.sin(t*.5),30+H*.8+5*Math.sin(t*.17)],f=V.norm([q[0]-e[0]+14,-5,q[2]-e[2]]),rr=V.norm(V.cross(f,V.norm([.14*Math.sin(t*.4),1,.1]))),u=V.cross(rr,f);
   if(V.len(V.sub(C.e,e))>9){los(this.heli,M.basis(f,u,rr,e));for(let k=0;k<2;k++){const a=t*31+k*.35;los(this.rotor,M.basis(V.rot(f,u,a),u,V.rot(rr,u,a),V.mad(e,u,2.95)))}}}
  for(let k=0;k<11;k++){const a=t*(.13+.02*(k%4))+k*2.4,R=16+k*4.5,c=[q[0]+34+Math.cos(a)*R,H*1.05+5+(k*37%13)+2*Math.sin(t*.6+k),14+Math.sin(a)*R*.7],f=V.norm([-Math.sin(a),.05*Math.cos(t+k),Math.cos(a)*.7]),rr=V.norm(V.cross(f,V.norm([Math.cos(a)*-.35,1,Math.sin(a)*-.35]))),u=V.cross(rr,f),g=Math.sin(t*.5+k)>-.2?.45+.95*Math.sin(t*(8+k%3)+k*2):.5,z=1.35;los(this.meeuw,M.basis(V.mul(f,z),V.mul(u,z*g+(Math.abs(g)<.04?.05:0)),V.mul(rr,z),c),{uGlans:.05})}
  {const w=.05*Math.sin(t*.9),v=.035*Math.sin(t*.7+1),f=V.norm([-.94,w,-.34]),rr=V.norm(V.cross(f,[v,1,0]));los(this.boot,M.basis(f,V.cross(rr,f),rr,[790,-.25+.35*Math.sin(t*.8),62+H*1.2]))}
  // sleeptouw en leash
  const lijnen=[];if(F.touw)lijnen.push([F.touw[0],F.touw[1],.28,.0014,[.9,.55,.12]]);{const a=V.add(V.mad(F.o,F.f,-.93),V.mul(F.n,.07)),b=V.add(F.J.enL,V.mul(F.n,.01));if(V.len(V.sub(a,b))<4)lijnen.push([a,b,-.10,.0007,F.kl2||[.05,.05,.06]])}
  for(const[a,b,zak,dik,kleur]of lijnen){const L=[];for(let k=0;k<=12;k++){const t=k/12,q=V.mix(a,b,t);q[1]-=4*t*(1-t)*zak;const c=V.norm(V.cross(V.sub(b,a),V.sub(C.e,q))),d=Math.max(dik*8,V.len(V.sub(C.e,q))*dik);L.push(...V.mad(q,c,d),...V.mad(q,c,-d))}gl.bindVertexArray(this.tV);gl.bindBuffer(gl.ARRAY_BUFFER,this.tB);gl.bufferSubData(gl.ARRAY_BUFFER,0,new Float32Array(L));this.zet(p.touw,U,{uKleur:kleur});gl.drawArrays(gl.TRIANGLE_STRIP,0,26)}
  // doorzichtige lagen
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  const ns=FX.spoorData();if(ns>1){gl.bindVertexArray(this.wV);gl.bindBuffer(gl.ARRAY_BUFFER,this.wB);gl.bufferSubData(gl.ARRAY_BUFFER,0,FX.sd,0,ns*30);this.zet(p.spoor,U);gl.drawElements(gl.TRIANGLES,(ns-1)*24,gl.UNSIGNED_SHORT,0)}
  const nd=FX.vul(C);if(nd){gl.bindVertexArray(this.dV);gl.bindBuffer(gl.ARRAY_BUFFER,this.dB);gl.bufferSubData(gl.ARRAY_BUFFER,0,FX.d,0,nd*11);this.zet(p.deel,U);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,nd)}
  gl.depthMask(true);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,this.rt[0].f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,this.rt[1].f);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT]);
  // bloom
  const R=this.rt,pas=(P,d,o)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,d?d.f:null);gl.viewport(0,0,d?d.w:w,d?d.h:h);this.zet(P,o);this.scherm()};
  pas(p.helder,R[2],{t:R[1].t,px:[1/w,1/h]});for(let k=3;k<8;k++)pas(p.omlaag,R[k],{t:R[k-1].t,px:[1/R[k-1].w,1/R[k-1].h]});
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let k=7;k>2;k--)pas(p.omhoog,R[k-1],{t:R[k].t,px:[1/R[k].w,1/R[k].h],w:.72});gl.disable(gl.BLEND);
  pas(p.eind,null,{t:R[1].t,tB:R[2].t,uT:performance.now()/1000%1000,uNatC:E.nat,uDuik:E.duik,uSnel:E.snel,uFade:E.fade,uAsp:asp,uExp:pl.expo*(1+E.licht),uTintA:pl.deep.map(x=>x*3),uTintB:V.mix(pl.scat,pl.amb,.3)})}
};
