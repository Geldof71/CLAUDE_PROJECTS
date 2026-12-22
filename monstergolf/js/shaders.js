'use strict';
// Alle GLSL. Gedeelde stukken bovenaan.
const KOP=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;
#define PI 3.14159265
`;
const G_LUCHT=`
uniform sampler2D tPano;uniform vec3 uSun,uSunC,uZen,uHor,uAmb;uniform float uHaze;
vec3 pano(vec3 d,float lod){float el=asin(clamp(d.y,0.,1.));return textureLod(tPano,vec2(atan(d.z,d.x)/6.2831853,sqrt(el/1.5707963)*.985+.0075),lod).rgb;}
vec3 mist(vec3 c,vec3 rd,float dist){float f=1.-exp(-dist*uHaze);return mix(c,pano(normalize(vec3(rd.x,.03,rd.z)),4.5),f);}
`;
const G_GOLF=`
uniform sampler2D tA,tD,tL,tRim;uniform float uH,uXb,uT,uWc,uChop,uAmp,uQmax,uSwell;
const float NI=${NI}.,NQ=${NQ}.;
float qOf(float x){float q=(uXb-x)/uH+.22*sin(x*.023)+.14*sin(x*.057+1.3);return q<uQmax-1.?q:uQmax-exp(-(q-uQmax+1.));}
float rOf(float q){return clamp(.5+.5*asinh((q-${QC.toFixed(3)})/${QS.toFixed(3)})/${QA.toFixed(6)},0.,1.);}
vec4 prof(float q,float i){
 float r=rOf(q)*(NQ-1.),s=clamp(i/16.,0.,1.)*(NI-1.);ivec2 a=ivec2(min(s,NI-2.),min(r,NQ-2.));vec2 f=vec2(s,r)-vec2(a);
 return mix(mix(texelFetch(tA,a,0),texelFetch(tA,a+ivec2(1,0),0),f.x),mix(texelFetch(tA,a+ivec2(0,1),0),texelFetch(tA,a+ivec2(1,1),0),f.x),f.y);}
vec4 deriv(float q,float i){return texture(tD,(vec2(clamp(i/16.,0.,1.)*(NI-1.),rOf(q)*(NQ-1.))+.5)/vec2(NI,NQ));}
float hobbelM(float i){return uChop*(1.-.75*smoothstep(6.5,8.5,i)*(1.-smoothstep(11.,13.,i)));}
float hobbel(float x,float l,float i){return hobbelM(i)*(.5*sin(.31*x+.23*l)+.35*sin(-.19*x+.41*l+1.)+.25*sin(.62*x+.17*l+2.)+.15*sin(.11*x-.83*l));}
vec2 hobbelD(float x,float l,float i){float a=.31*x+.23*l,b=-.19*x+.41*l+1.,c=.62*x+.17*l+2.,d=.11*x-.83*l;
 return hobbelM(i)*vec2(.155*cos(a)-.0665*cos(b)+.155*cos(c)+.0165*cos(d),.115*cos(a)+.1435*cos(b)+.0425*cos(c)-.1245*cos(d));}
// schuimklonten: rollend volume
float klont(vec2 p,float t){
 float a=textureLod(tRim,p*vec2(.047,.041)+vec2(t*.013,-t*.021),1.).g,b=textureLod(tRim,p*vec2(.13,.11)+vec2(-t*.03,t*.024),1.).g,c=textureLod(tRim,p*.31+vec2(t*.05,t*.03),1.).b;
 return a*.9+b*.5+c*.16-.62;}
float klontM(float F,float q){return smoothstep(.55,1.,F)*smoothstep(.5,1.4,q)*uH*.105*mix(.55,1.,smoothstep(2.3,4.,q));}
// deining ver weg, in het stelsel van de golf staat die stil
float deining(float x,float e){float b=smoothstep(0.,260.,-e),f=smoothstep(20.,300.,e);
 float s=pow(.5+.5*sin(e*.036+.6*sin(x*.0031)+1.2),1.6)*(.65+.35*sin(x*.0063+e*.004));
 return uSwell*(b*s+f*.12*s);}
`;
const S={
schermV:KOP+`out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,1.,1.);}`,

// ---------- lucht: een keer naar een panorama ----------
panoF:KOP+`in vec2 uv;out vec4 o;uniform vec3 uSun,uSunC,uZen,uHor;uniform float uCov,uCirr,uDark,uSeed,uSter;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21)+uSeed);p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<8;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
float wolk(vec2 p){float b=fbm(p*.55+7.),d=fbm(p*1.7+vec2(fbm(p*2.6),fbm(p*2.6+4.))*.55);return smoothstep(1.-uCov,1.-uCov+.42,b*.62+d*.55);}
void main(){
 float el=pow(clamp((uv.y-.0075)/.985,0.,1.),2.)*1.5707963,az=uv.x*6.2831853;vec3 d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));
 float mu=dot(d,uSun),hz=pow(1.-d.y,5.);
 vec3 c=mix(uZen,uHor,hz*.92+.08*pow(1.-d.y,2.));
 vec3 g=uSunC*(.10*pow(max(mu,0.),6.)+.28*pow(max(mu,0.),48.)+1.1*pow(max(mu,0.),700.));
 c+=g*(.35+.65*hz+.3);
 if(uSter>.5){vec2 g=vec2(az*150./max(.15,1.),d.y*95.);vec2 id=floor(g);float s=h2(id),sz=step(.965,s);vec2 f=fract(g)-.5-(vec2(h2(id+3.),h2(id+9.))-.5)*.6;f.x*=max(.2,cos(el));c+=sz*vec3(.8,.9,1.)*smoothstep(.16,.02,length(f))*(.12+1.1*pow(h2(id+5.),5.))*smoothstep(.02,.3,d.y);}
 vec2 p=d.xz/(d.y+.11);float vis=smoothstep(.0,.16,d.y);
 float ci=fbm(p*vec2(.5,2.2)+fbm(p*1.3)*1.2);ci=smoothstep(.5,.95,ci)*uCirr*vis;
 c=mix(c,uHor*.75+uSunC*(.10+.35*pow(max(mu,0.),8.)),ci*.55);
 float a=wolk(p);if(a>0.001){
  vec2 sd=normalize(uSun.xz+1e-4)*.13;float occ=0.;for(int k=1;k<=5;k++)occ+=wolk(p+sd*float(k)*.8)*.2;
  float edge=1.-smoothstep(0.,.75,a);float li=exp(-occ*2.4)*(1.-.55*a);
  vec3 cl=mix(uZen*.55+uHor*.4,uHor*.8,.4)*(1.-uDark*.65*a)+uSunC*(li*.34+edge*.5*pow(max(mu,0.),10.)*1.4);
  c=mix(c,cl,smoothstep(0.,.45,a)*mix(.0,1.,vis));}
 o=vec4(c,1.);}`,
luchtF:KOP+G_LUCHT+`in vec2 uv;out vec4 o;uniform vec3 uCF,uCR,uCU;
void main(){vec2 p=uv*2.-1.;vec3 d=normalize(uCF+p.x*uCR+p.y*uCU);vec3 c=pano(vec3(d.x,max(d.y,.001),d.z),0.);
 float mu=dot(d,uSun);c+=uSunC*smoothstep(.99985,.99994,mu)*14.*clamp(1.5-length(uAmb)*.3,.0,1.)*step(0.,d.y);o=vec4(c,1.);}`,

// ---------- water ----------
waterV:KOP+G_GOLF+`layout(location=0)in vec3 a;uniform mat4 uVP;uniform vec3 uGrid;
out vec3 vP;out vec4 vI;
void main(){float x=uGrid.x+uGrid.y*sinh(a.x*uGrid.z),i=a.y,e=a.z;
 float q=qOf(x);vec4 f=prof(q,i),d=deriv(q,i);
 float l=f.z*uH+abs(e)*sign(-e)-uWc*uT;
 vec3 Px=vec3(1,-d.w*uAmp,-d.z),Pi=vec3(0,d.y*uAmp,d.x),n=normalize(cross(Px,Pi));
 vec3 p=vec3(x,f.y*uH*uAmp,f.x*uH+e);
 float h=hobbel(x,l,i),k=klontM(f.w,q);
 float near=1.-smoothstep(150.,500.,abs(e)+abs(x-uGrid.x)*.6);
 if(k>.001)h+=klont(vec2(x,l*.8+p.z*.3),uT)*k*near*(1.-smoothstep(20.,60.,abs(e)));
 p+=n*h*mix(.3,1.,near);p.y+=deining(x,e);
 vP=p;vI=vec4(q,i,l,e);gl_Position=uVP*vec4(p,1);}`,
waterF:KOP+G_LUCHT+G_GOLF+`in vec3 vP;in vec4 vI;out vec4 o;
uniform sampler2D tGolfje;uniform vec3 uCam,uDeep,uScat,uSig;uniform float uRuw,uStreep,uOnder;uniform vec4 uBord;
uniform sampler2DShadow tSch;uniform mat4 uSVP;
// derdegraads filter zodat spiegelingen dichtbij vloeiend blijven
vec3 zacht(vec2 u){u=u*512.-.5;vec2 i=floor(u),f=u-i,f2=f*f,f3=f2*f,w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3,a=w0+w1,b=w2+w3;vec2 p=(i+.5-1.+w1/a)/512.,q=(i+.5+1.+w3/b)/512.;
 return (textureLod(tGolfje,vec2(p.x,p.y),0.).xyz*a.x+textureLod(tGolfje,vec2(q.x,p.y),0.).xyz*b.x)*a.y+(textureLod(tGolfje,vec2(p.x,q.y),0.).xyz*a.x+textureLod(tGolfje,vec2(q.x,q.y),0.).xyz*b.x)*b.y;}
void main(){
 float q=vI.x,i=vI.y,l=vI.z,e=vI.w;vec3 V=uCam-vP;float dist=length(V);V/=dist;
 vec4 d=deriv(q,i);float F=prof(q,i).w;
 vec3 Px=vec3(1,-d.w*uAmp,-d.z),Pi=vec3(0,d.y*uAmp,d.x);
 vec3 T1=normalize(Px),T2=normalize(Pi),N0=normalize(cross(Px,Pi));
 vec2 hd=hobbelD(vP.x,l,i);
 float es=1.;
 {float b=deining(vP.x,e+2.)-deining(vP.x,e-2.),c=deining(vP.x+2.,e)-deining(vP.x-2.,e);N0=normalize(N0-vec3(c,0.,b)*.25);}
 vec2 P=vec2(vP.x,l);
 float far=smoothstep(60.,900.,dist);
 // golfjes op drie schalen, meegevoerd door de stroom
 vec3 g1=texture(tGolfje,P/23.+vec2(uT*.012,uT*.02)).xyz,g2=texture(tGolfje,P.yx/7.3+vec2(-uT*.03,uT*.021)).xyz,g3=texture(tGolfje,P/vec2(1.9,2.6)+vec2(uT*.07,-uT*.05)).xyz;
 if(dist<45.){float k=smoothstep(45.,25.,dist);g1=mix(g1,zacht(P/23.+vec2(uT*.012,uT*.02)),k);g2=mix(g2,zacht(P.yx/7.3+vec2(-uT*.03,uT*.021)),k);}
 vec2 g=(g1.xy*.75+g2.yx*.55*(1.-far*.6)+g3.xy*.33*(1.-smoothstep(12.,70.,dist)))*uRuw;
 float face=smoothstep(2.5,4.5,i)*(1.-smoothstep(9.,11.,i));
 // lange strepen omhoog over de wand
 vec3 st=texture(tGolfje,P/vec2(5.5,46.)).xyz;g.x+=st.x*face*1.1*uRuw;g.y+=st.y*face*.25;g*=1.+.25*face*(1.-far);
 vec3 N=normalize(N0-(g.x+hd.x)*T1-(g.y+hd.y)*T2);
 float nv=dot(N,V);if(nv<.02){N=normalize(N+V*(.02-nv));nv=.02;}
 vec4 Lt=texture(tL,(vec2(clamp(i/16.,0.,1.)*${LI-1}.,rOf(q)*${LQ-1}.)+.5)/vec2(${LI}.,${LQ}.));
 float ao=mix(1.,Lt.x,uAmp),gl=Lt.y,sv=Lt.z,th=Lt.w*uH;
 // schaduw van surfer en board
 vec4 sp=uSVP*vec4(vP+N0*.05,1.);sp.xyz=sp.xyz*.5+.5;float sh=1.;
 if(all(greaterThan(sp.xyz,vec3(0.)))&&all(lessThan(sp.xyz,vec3(1.)))){sh=0.;for(int k=0;k<8;k++){float an=float(k)*2.4+fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*437.5)*6.28;sh+=texture(tSch,vec3(sp.xy+vec2(cos(an),sin(an))*sqrt(float(k)+.5)*.0011,sp.z-.0015));}sh/=8.;}
 float svs=sv*sh;
 float mu=max(dot(-V,uSun),0.);
 // kleur van het waterlichaam: hemellicht van boven plus zonlicht dat door de golf heen komt
 float fres=.02+.98*pow(1.-nv,5.);fres=mix(fres,min(fres,.42),far);
 vec3 body=uDeep*(uAmb*(.35+.65*ao)+uSunC*.22*svs*max(dot(N,uSun),0.));
 vec3 st2=texture(tGolfje,P/vec2(17.,90.)+.3).xyz;float jit=clamp(1.+.42*st.z+.45*st2.z+.22*g1.z,.35,2.2);
 vec3 trans=exp(-uSig*(th*jit+.25))*uSunC*(.10+.9*pow(mu,2.5))*uScat;
 body+=trans*.55*smoothstep(1.2,3.2,i+q*0.)*(1.-smoothstep(12.5,15.,i))*(1.-.6*far);
 body+=gl*uAmb*uScat*.42;
 // dunne kopjes van kleine golfjes lichten ook op
 body+=uScat*uSunC*.05*max(g1.z+g2.z*.6,0.)*(.3+mu)*ao*smoothstep(-.2,.4,N.z*-uSun.z+.2);
 vec3 R=reflect(-V,N);float down=smoothstep(.10,-.32,R.y);R.y=sqrt(R.y*R.y+.006)*.9;R=normalize(R);
 vec3 refl=pano(R,clamp(2.2+far*3.+uRuw*1.2,0.,6.));
 refl=mix(refl,uDeep*uAmb*1.5+trans*.3,max(down*.75,1.-ao));
 // zon: schittering met ruwheid die met afstand toeneemt
 vec3 Hh=normalize(V+uSun);float a2=mix(.0035,.03,far)*(1.+uRuw*2.);float nh=max(dot(N,Hh),0.),dn=nh*nh*(a2-1.)+1.;
 float spec=a2/(PI*dn*dn)*.25*(.02+.98*pow(1.-max(dot(V,Hh),0.),5.))/max(.25,nv);
 vec3 c=mix(body,refl,fres)+uSunC*min(spec,14.)*max(dot(N,uSun),0.)*svs*3.;
 // ---- schuim ----
 float wand=face*(1.-smoothstep(.5,.8,F));vec4 r1=mix(texture(tRim,P/vec2(9.,11.)+vec2(uT*.004,0.)),texture(tRim,P/vec2(6.,34.)),wand),r2=mix(texture(tRim,P/vec2(3.1,3.7)-vec2(uT*.006,uT*.004)),texture(tRim,P/vec2(2.3,8.)),wand),r3=texture(tRim,P/vec2(31.,140.));
 float kl=klontM(F,q),lump=0.;vec3 Nf=N0;
 if(kl>.02){vec2 kp=vec2(vP.x,l*.8+vP.z*.3);float t=uT,w=.35;lump=klont(kp,t);float lx=klont(kp+vec2(w,0),t),ly=klont(kp+vec2(0,w),t);
  Nf=normalize(N0-T1*(lx-lump)/w*kl*1.1-T2*(ly-lump)/w*kl*.9);}
 float web=r1.r*.62+r2.r*.38,fijn=r2.b;
 float achter=smoothstep(3.,5.,q)*(1.-smoothstep(120.,420.,abs(e)))*step(e,1.);
 float voor=smoothstep(1.4,4.,q)*smoothstep(60.,0.,e)*.45;
 float Fm=max(F,max(achter*.5,voor*step(.001,e+.001)*F));
 // strepen restschuim die de wand op worden gezogen
 float rest=uStreep*(.30+.38*face)*smoothstep(.40,.85,r3.g)*(1.-far);
 float cap=uRuw*smoothstep(.62,.9,r3.a+g1.z*.35)*.5*(1.-face);
 float m=max(max(Fm,rest),cap);
 float fa=smoothstep(1.02-m,1.32-m*.75,web+mix(.32,.10,wand)*fijn);
 fa=max(fa,smoothstep(.8,1.,F)*.96*smoothstep(-.75,-.1,lump+F*.6-.35));
 fa*=mix(1.,.75,far);
 // waas van lucht onder het oppervlak rond het schuim
 float waas=smoothstep(.1,1.,m)*(1.-fa);c=mix(c,uScat*(uAmb*.5*ao+uSunC*.14*svs)+trans*.4,waas*.45);
 vec3 Nw=normalize(mix(N,Nf,.75)+vec3(g2.xy*.35,0.).xzy);
 float dif=max(dot(Nw,uSun),0.)*.75+.25*max(dot(Nw,uSun)*.5+.5,0.);
 float occ=mix(1.,clamp(.62+lump*.9,.32,1.15),smoothstep(.02,.4,kl));
 vec3 fc=vec3(.86,.89,.9)*(uAmb*(.25+.75*ao)*(.7+.3*Nw.y)*occ+uSunC*.33*dif*svs*occ);
 fc+=uSunC*vec3(.7,.95,.95)*exp(-uSig*th*2.)*(.05+.3*pow(mu,3.))*(1.-sv)*.5;
 fc+=trans*.55+gl*uAmb*.12;fc*=.8+.25*fijn+.12*r1.g;
 c=mix(c,fc,clamp(fa,0.,1.));
 o=vec4(mist(c,-V,dist),1.);}`,

// ---------- spoor van het board ----------
spoorV:KOP+G_GOLF+`layout(location=0)in vec4 a;layout(location=1)in vec2 b;uniform mat4 uVP;uniform vec3 uCam;out vec4 v;out vec3 vP;out vec2 vI;
void main(){float x=a.x,i=a.y;float q=qOf(x);vec4 f=prof(q,i),d=deriv(q,i);vec3 Px=vec3(1,-d.w*uAmp,-d.z),Pi=vec3(0,d.y*uAmp,d.x),n=normalize(cross(Px,Pi));
 float l=f.z*uH-uWc*uT;vec3 p=vec3(x,f.y*uH*uAmp,f.x*uH)+n*(hobbel(x,l,i)+.05);
 p+=normalize(Px)*b.x+normalize(Pi)*b.y;v=vec4(a.z,a.w,x+b.x,l+b.y*1.3);vP=p;vI=vec2(q,i);gl_Position=uVP*vec4(p,1);vec4 c2=uVP*vec4(p+normalize(uCam-p)*.38,1);gl_Position.z=c2.z/c2.w*gl_Position.w;}`,
spoorF:KOP+G_LUCHT+G_GOLF+`in vec4 v;in vec3 vP;in vec2 vI;out vec4 o;uniform vec3 uCam;
void main(){float s=abs(v.x),ag=v.y;vec4 r=texture(tRim,v.zw/2.3),r2=texture(tRim,v.zw/6.7);
 vec4 Lt=texture(tL,(vec2(vI.y/16.*${LI-1}.,rOf(vI.x)*${LQ-1}.)+.5)/vec2(${LI}.,${LQ}.));
 float rand=smoothstep(1.,.72,s)*(.45+.55*smoothstep(.25,.8,s)),m=(1.-ag);
 float a=smoothstep(1.12-m*.8,1.5-m*.7,r.r*.6+r2.r*.45+r.b*.2)*rand;a=max(a,rand*smoothstep(.10,0.,ag)*.6*smoothstep(.2,.6,r.g+r.b*.3));a*=smoothstep(1.,.75,ag);
 vec3 c=vec3(.88,.92,.93)*(uAmb*(.3+.7*Lt.x)+uSunC*.27*Lt.z);
 c=mist(c,normalize(vP-uCam),length(vP-uCam));o=vec4(c*a,a);}`,

// ---------- vaste en gelede modellen ----------
modelV:KOP+`layout(location=0)in vec3 a;layout(location=1)in vec3 n;layout(location=2)in vec3 k;
#ifdef BOT
layout(location=3)in vec4 bi;layout(location=4)in vec4 bw;uniform mat4 uBot[13];
#endif
uniform mat4 uVP,uM;out vec3 vP,vN,vC,vB;
void main(){mat4 m=uM;
#ifdef BOT
 m=uBot[int(bi.x)]*bw.x+uBot[int(bi.y)]*bw.y+uBot[int(bi.z)]*bw.z+uBot[int(bi.w)]*bw.w;
#endif
 vec4 p=m*vec4(a,1.);vP=p.xyz;vN=mat3(m)*n;vC=k;vB=a;gl_Position=uVP*p;}`,
modelF:KOP+G_LUCHT+`in vec3 vP,vN,vC,vB;out vec4 o;uniform vec3 uCam,uKl1,uKl2,uHuid,uHaar,uOog;uniform float uGlans,uAO,uZon,uNat,uBaard;uniform sampler2DShadow tSch;uniform mat4 uSVP;uniform int uSoort;
void main(){vec3 N=normalize(vN),V=uCam-vP;float dist=length(V);V/=dist;if(dot(N,V)<0.&&uSoort!=3)N=-N;
 vec3 al=vC;float gl=uGlans;
 float huidje=0.;
 if(uSoort==1){ // surfer: materiaal per punt, details uit de rusthouding
  vec3 b=vB;float ax=abs(b.x),m=vC.x,hv=0.;
  if(m<.5){al=vec3(.020,.022,.028);gl=.42; // wetsuit met panelen, naden en plooien bij de gewrichten
   float zij=smoothstep(.004,-.004,abs(b.z+.004)-.017)*step(b.y,.90)*step(.14,b.y);al=mix(al,uKl1*.9,zij*step(.09,ax));
   if(b.y>.44&&b.y<.56&&b.z>.03){al=vec3(.035,.037,.042);gl=.15;hv+=.0012*sin(b.y*420.)*sin(b.x*420.);}
   if(ax>.215&&ax<.335&&b.y>1.1)al=mix(uKl1,uKl2,smoothstep(.325,.327,ax));if(ax>.335&&ax<.343&&b.y>1.1)al=vec3(.75);
   float pl=exp(-pow((b.y-.50)/.09,2.))*step(b.y,.8)+exp(-pow((ax-.395)/.07,2.))*step(.9,b.y)+.7*exp(-pow((b.y-.98)/.07,2.));
   hv+=pl*.0032*sin(b.y*150.+sin(b.x*46.)*2.2+b.z*50.)+.0007*sin(b.y*61.+b.x*83.)*sin(b.z*97.+b.x*31.);
   float n1=abs(b.x-sign(b.x)*(.10+.03*b.y))-.0016;if(b.y<.86&&b.z<0.){hv-=.0012*smoothstep(.003,0.,n1);}}
  else if(m<1.5){al=uHuid;gl=.42;huidje=1.; // huid, met lippen, wenkbrauwen en blos
   if(b.y>1.53){vec2 q=vec2(ax,b.y);al=mix(al,al*vec3(1.18,.80,.76),.7*step(.03,b.z)*smoothstep(.028,.0,length(q-vec2(.043,1.655)))+.6*smoothstep(.02,.004,length(vec3(b.x,b.y-1.655,b.z-.108))));
    float lip=smoothstep(.0225,.018,ax)*smoothstep(.0125,.0085,abs(b.y-1.6225))*step(.07,b.z);al=mix(al,al*vec3(.90,.62,.60),lip*.75);al*=1.-.75*smoothstep(.0022,.0008,abs(b.y-1.6235-ax*ax*4.))*step(ax,.0215)*step(.07,b.z);
    float wb=smoothstep(.0048,.0028,abs(b.y-1.7005-.10*(ax-.012)+7.*pow(max(0.,ax-.036),2.)*8.))*smoothstep(.010,.014,ax)*smoothstep(.053,.047,ax)*step(.05,b.z);al=mix(al,uHaar*.6,wb*.9);
    al*=1.-.35*smoothstep(.021,.012,length((q-vec2(.0315,1.677))*vec2(1.,1.35)))*step(.05,b.z);
    if(uBaard>.5){float bd=smoothstep(1.648,1.632,b.y-.35*max(0.,.055-b.z)*0.)*step(1.565,b.y)*(1.-lip)*smoothstep(-.008,.03,b.z);al=mix(al,uHaar*.7,bd*.42);}}
   hv+=.00005*sin(b.x*900.)*sin(b.y*870.)*sin(b.z*910.);}
  else if(m<2.5){al=uHaar*(.65+.7*fract(sin(floor(atan(b.x,b.z+.03)*46.)*12.9)*437.5));gl=.13;hv+=.0005*sin(atan(b.x,b.z+.03)*85.+b.y*24.);al*=.75+.5*smoothstep(1.62,1.80,b.y);}
  else{al=uKl1;gl=.22; // vest: banen, rits, gespen en trekkoord
   if(b.y<1.078||b.y>1.455)al=vec3(.025);if(b.z>0.){if(ax<.0065){al=vec3(.04);gl=.8;hv+=.0012*sin(b.y*900.);}
    for(int k=0;k<2;k++){float y0=k==0?1.145:1.265,s=smoothstep(.0135,.0125,abs(b.y-y0));al=mix(al,vec3(.028,.03,.033),s);if(abs(b.y-y0)<.018&&ax<.030){al=vec3(.055);gl=.9;}}
    if(b.x<-.05&&b.x>-.115&&abs(b.y-1.36)<.013)al=vec3(.85);if(b.x>.06&&b.x<.075&&b.y<1.24&&b.y>1.17)al=vec3(.85,.65,.02);}
   else{if(abs(b.y-1.36)<.022&&ax<.075)al=vec3(.85);if(abs(b.y-1.145)<.0125||abs(b.y-1.265)<.0125)al=vec3(.028);}
   hv+=.0006*sin(b.x*260.)*sin(b.y*260.);}
  // ogen per pixel uit de oogbol, zodat de rand niet afhangt van het net
  if(b.y>1.6&&b.z>.05){vec3 oc=vec3(ax-.0315,b.y-1.6755,b.z-.0705);float diep=length(oc)-.0142,w=fwidth(b.y)+.0002,in1=1.-smoothstep(.0005,.0005+w,diep),bov=.0056-oc.x*oc.x*42.,ond=-.0058+oc.x*oc.x*26.;
   float open=in1*smoothstep(-w,w,bov-oc.y)*smoothstep(-w,w,oc.y-ond);vec2 q=vec2(oc.x+.0008,oc.y+.0004);float L=length(q);
   if(diep<.0016){vec3 lid=uHuid*.80;al=mix(lid,al,smoothstep(.0004,.0016,diep));huidje=1.;hv=0.;gl=mix(.3,gl,smoothstep(.0,.0016,diep));
    vec3 wit=vec3(.50,.47,.44)*mix(1.,.45,smoothstep(.002,-.0006,bov-oc.y));vec3 ir=uOog*(.6+1.3*smoothstep(.0022,.0052,L));vec3 e=mix(vec3(.004),mix(ir,wit,smoothstep(.0054-w,.0060+w,L)),smoothstep(.0022-w,.0026+w,L));
    al=mix(al,e,open);if(open>.5){gl=.9;huidje=0.;}al*=1.-.85*in1*(1.-smoothstep(.0002,.0010+w,abs(bov-oc.y)))*step(abs(oc.x),.0125);}}
  // reliëf uit hoogteverschillen op het scherm
  vec3 dx=dFdx(vP),dy=dFdy(vP);float hx=dFdx(hv),hy=dFdy(hv);vec3 r1=cross(dy,N),r2=cross(N,dx);float det=dot(dx,r1);if(abs(det)>1e-12){vec3 g=sign(det)*(hx*r1+hy*r2);vec3 N2=abs(det)*N-g;float ln=length(N2);if(ln>1e-12)N=mix(N,N2/ln,smoothstep(26.,7.,dist));}
 }
 if(uSoort==2){ // board
  float s=vB.x,t=vB.z;al=vec3(.86,.87,.85);al=mix(vec3(.12),al,smoothstep(.004,.004+fwidth(t)*1.5,abs(t)));
  float d1=s+t*.9;if(vB.y>-.02){if(d1>.42&&d1<.62)al=uKl1;if(d1>.66&&d1<.70)al=uKl2;if(d1<-.55&&d1>-.62)al=uKl2;if(d1<=-.66&&d1>-1.0)al=uKl1;
   if(abs(s)<.56&&vB.y>.056)al=vec3(.03);if(s<-.62&&s>-.86&&abs(t)<.14)al=vec3(.05);}else{if(abs(s)<.5&&abs(t)<.09)al=uKl1;}
  gl=.9;}
 float sh=1.;if(uSoort!=3){vec4 sp=uSVP*vec4(vP+N*.03,1.);sp.xyz=sp.xyz*.5+.5;if(all(greaterThan(sp.xy,vec2(0.)))&&all(lessThan(sp.xy,vec2(1.)))){sh=0.;for(int k=0;k<4;k++)sh+=texture(tSch,vec3(sp.xy+vec2(k&1,k>>1)*.0008-.0004,sp.z-.0022));sh*=.25;}}
 sh*=uZon;
 float nl=max(dot(N,uSun),0.);
 vec3 hemi=mix(uAmb*.45,uAmb,N.y*.5+.5)*uAO+vec3(.0,.03,.03)*uAmb*max(-N.y,0.);
 vec3 c=al*(hemi+uSunC*.34*nl*sh);
 if(huidje>.5)c+=al*vec3(1.,.38,.22)*uSunC*.10*smoothstep(-.35,.25,dot(N,uSun))*(1.-nl)*sh;
 float fr=.03+.6*pow(1.-max(dot(N,V),huidje*.32),4.);vec3 R=reflect(-V,N);
 vec3 Hh=normalize(V+uSun);float e=mix(12.,260.,gl);
 vec3 spg=uSoort==1?pano(vec3(R.x,max(R.y,0.)+.12,R.z),5.)*mix(.25,1.,smoothstep(-.35,.35,R.y)):pano(vec3(R.x,abs(R.y)+.02,R.z),mix(6.,2.,gl));
 c+=spg*fr*gl*uAO*.8+uSunC*pow(max(dot(N,Hh),0.),e)*gl*(e+8.)*.0035*sh;
 c+=uSunC*al*.35*pow(1.-max(dot(N,V),huidje*.32),3.)*pow(max(dot(-V,uSun),0.),2.)*uZon;
 if(uSoort==3&&vP.y<9.){float b=smoothstep(9.,0.,vP.y+3.*sin(vP.x*.09+uNat)*sin(vP.z*.07-uNat*.6));c=mix(c,vec3(.8)*(uAmb*.8+uSunC*.2),b*.75);}
 o=vec4(mist(c,-V,dist),1.);}`,
schaduwF:KOP+`void main(){}`,
touwV:KOP+`layout(location=0)in vec3 a;uniform mat4 uVP;void main(){gl_Position=uVP*vec4(a,1.);}`,
touwF:KOP+`out vec4 o;uniform vec3 uAmb,uKleur;void main(){o=vec4(uKleur*uAmb*1.3,1.);}`,

// ---------- water in de lucht ----------
deelV:KOP+`layout(location=0)in vec4 p;layout(location=1)in vec4 k;layout(location=2)in vec3 r;uniform mat4 uVP;uniform vec3 uCam,uR,uU;out vec2 uv;out vec4 v;out vec3 vP;
void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;uv=c;v=k;float s=sin(k.y),co=cos(k.y);vec3 q;
 if(k.z>.5&&k.z<1.5){vec3 d=r;float L=length(d);vec3 w=normalize(uCam-p.xyz);d=L>.01?d/L:uU;vec3 sd=normalize(cross(d,w)+1e-5);q=p.xyz+sd*c.x*p.w+d*c.y*(p.w+L*.018);}
 else{vec2 e=vec2(c.x*co-c.y*s,c.x*s+c.y*co)*p.w;q=p.xyz+uR*e.x+uU*e.y;}
 float dc=distance(uCam,p.xyz);v.x*=smoothstep(.5,k.z<.5?6.:1.6,dc);vP=q;gl_Position=uVP*vec4(q,1.);}`,
deelF:KOP+G_LUCHT+`in vec2 uv;in vec4 v;in vec3 vP;out vec4 o;uniform sampler2D tRim;uniform vec3 uCam;
void main(){float r=length(uv);if(r>1.)discard;float a;vec3 rd=vP-uCam;float dist=length(rd);rd/=dist;float mu=max(dot(rd,uSun),0.);
 if(v.z<.5){vec2 t=uv*.17+vec2(v.y*.37,v.y*.71);float n=texture(tRim,t).g*.75+texture(tRim,t*2.7).g*.4;a=smoothstep(1.,.1,r+(n-.55)*1.0)*n*1.25;}
 else if(v.z<1.5)a=smoothstep(1.,.2,r);
 else{vec2 t=uv*.3+v.y;float n=texture(tRim,t).g;a=smoothstep(.95,.55,r+(n-.5)*.9);}
 a=clamp(a,0.,1.)*v.x;
 float nz=(uv.y*uSun.y+uv.x*.3)*.5+.5;
 vec3 c=vec3(.9,.94,.96)*(uAmb*(.6+.25*uv.y)+uSunC*(.12+.17*nz+.55*pow(mu,5.)))*v.w;
 c=mist(c,rd,dist);o=vec4(c*a,a);}`,

// ---------- nabewerking ----------
helderF:KOP+`in vec2 uv;out vec4 o;uniform sampler2D t;uniform vec2 px;void main(){vec3 s=vec3(0);for(int k=0;k<4;k++){vec3 c=texture(t,uv+(vec2(k&1,k>>1)*2.-1.)*px).rgb;s+=min(c,vec3(24.))/(1.+max(c.r,max(c.g,c.b))*.12);}s*=.25;float b=max(s.r,max(s.g,s.b));o=vec4(s*smoothstep(.85,2.4,b),1.);}`,
omlaagF:KOP+`in vec2 uv;out vec4 o;uniform sampler2D t;uniform vec2 px;void main(){vec3 s=texture(t,uv).rgb*4.;for(int k=0;k<4;k++)s+=texture(t,uv+(vec2(k&1,k>>1)*2.-1.)*px).rgb;o=vec4(s/8.,1.);}`,
omhoogF:KOP+`in vec2 uv;out vec4 o;uniform sampler2D t;uniform vec2 px;uniform float w;void main(){vec3 s=vec3(0);for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)s+=texture(t,uv+vec2(x,y)*px).rgb*float((2-abs(x))*(2-abs(y)));o=vec4(s/16.*w,1.);}`,
eindF:KOP+`in vec2 uv;out vec4 o;uniform sampler2D t,tB;uniform float uT,uNatC,uDuik,uSnel,uFade,uAsp,uExp;uniform vec3 uTintA,uTintB;uniform vec2 uZonS;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 drup(vec2 u,float sc,float t,out float m){vec2 p=u*vec2(uAsp,1.)*sc;p.y+=t*.12;vec2 id=floor(p);float r=h(id);p.y+=fract(r*7.)*.0;vec2 f=fract(p)-.5;vec2 c=(vec2(h(id+3.),h(id+7.))-.5)*.55;float life=fract(r*13.+t*.16);float s=(.08+.2*h(id+11.))*step(1.-uNatC*.7,h(id+19.))*(1.-life);vec2 d=(f-c)*vec2(1.,.8);if(s<.004){m=0.;return vec2(0);}float L=length(d);m=1.-smoothstep(s*.55,s,L);return d/s*m;}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 u=uv,w=vec2(0);float m1=0.,m2=0.;
 if(uNatC>.01){w=drup(uv,7.,uT,m1)*.05+drup(uv+.37,15.,uT*1.3,m2)*.028;u=clamp(uv-w,.002,.998);}
 if(uDuik>.01){u+=uDuik*.012*vec2(sin(uv.y*9.+uT*2.),cos(uv.x*8.+uT*1.7));}
 vec3 c;
 vec2 dc=u-.5;float r2=dot(dc,dc);
 if(uSnel>.02){c=vec3(0);float j=h(uv*917.+fract(uT));for(int k=0;k<6;k++)c+=texture(t,u-dc*r2*uSnel*(float(k)+j)*.016).rgb;c/=6.;}
 else c=texture(t,u).rgb;
 c+=texture(tB,u).rgb*.55;
 c*=1.+(m1+m2)*.12;
 if(uDuik>.01){ // onder water: groen duister, luchtbellen, licht van boven
  float n=0.;for(int k=0;k<3;k++){float s=5.+float(k)*7.;vec2 p=uv*vec2(uAsp,1.)*s+vec2(sin(uT*1.1+float(k))*.7,-uT*(1.4+float(k)*.5));vec2 id=floor(p);vec2 f=fract(p)-.5-(vec2(h(id),h(id+5.))-.5)*.6;float rr=.05+.2*h(id+9.);float L=length(f);n+=smoothstep(rr,rr*.8,L)*(.3+.7*smoothstep(rr*.4,rr,L))*step(.55,h(id+2.));}
  float ray=pow(.5+.5*sin((uv.x-.5)*14./(1.4-uv.y)+uT*.5),3.)*.35+.65;
  vec3 d=mix(uTintA*.12,uTintB*.9,pow(uv.y,1.7))*ray+n*uTintB*.5+vec3(.7,.9,.9)*pow(max(0.,1.-length((uv-vec2(.5,1.05))*vec2(1.2,1.6))),3.);
  c=mix(c,d,uDuik);}
 c*=uExp;
 c=aces(c);
 float lum=dot(c,vec3(.3,.59,.11));c=mix(vec3(lum),c,1.12);c=mix(c*vec3(.96,1.,1.05),c*vec3(1.04,1.,.95),smoothstep(.1,.8,lum));
 c*=1.-r2*.62;c=pow(c,vec3(1./2.2));c+=(h(uv*1331.+fract(uT*7.))-.5)*.022;
 o=vec4(c*(1.-uFade),1.);}`
};
