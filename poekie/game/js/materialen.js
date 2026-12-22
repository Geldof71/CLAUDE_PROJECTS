// Fotomaterialen voor buiten: grond uit gemengde lagen, gevels en daken met relief, uitgeknipte bladeren, ramen met een kamer erachter en de lucht.
import * as THREE from 'three';

const PI = Math.PI, U = 'assets/buiten/', lader = new THREE.TextureLoader();
export const wind = { value: 0 }, M = {}, T = {}, ZON = new THREE.Vector3(.72, .52, .46).normalize();
const laad = async (n, kleur = true, ext = 'jpg') => { const t = await lader.loadAsync(`${U}${n}.${ext}`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (kleur) t.colorSpace = THREE.SRGBColorSpace; return t; };
const RUIS = `float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float rs(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}`;
const VERT = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;varying vec3 vWn;').replace('#include <begin_vertex>', `#include <begin_vertex>
  vec4 wq=vec4(position,1.);vec3 nq=normal;
  #ifdef USE_INSTANCING
  wq=instanceMatrix*wq;nq=mat3(instanceMatrix)*nq;
  #endif
  vWp=(modelMatrix*wq).xyz;vWn=normalize(mat3(modelMatrix)*nq);`); };

// ---------- gevels, daken, hout: vuil en vocht onderaan, mos en verkleuring op wat naar boven kijkt
export function winter(m, veel = .6, vuil = 0) {
  m.onBeforeCompile = s => {
    VERT(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp;varying vec3 vWn;${RUIS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 wn=normalize(vWn);if(!gl_FrontFacing)wn=-wn;float r1=rs(vWp.xz*.55+vWp.y*.8),r2=rs(vWp.xz*2.6+vWp.y*2.),r3=rs(vWp.xz*11.+vWp.y*7.);
      float mos=smoothstep(.52,.8,r1*.45+r2*.35+r3*.2)*smoothstep(.4,.75,wn.y)*${veel.toFixed(2)};
      float zij=1.-smoothstep(.3,.7,abs(wn.y)),laag=exp(-max(0.,vWp.y+.02)*2.6);
      diffuseColor.rgb*=1.-zij*${vuil.toFixed(2)}*(laag*(.35+.45*r2)+.22*rs(vec2((vWp.x+vWp.z)*1.7,vWp.y*.28)));
      diffuseColor.rgb*=.9+.2*r1;diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.68,.55),mos);`)
      ;
  }; m.customProgramCacheKey = () => `w${veel}_${vuil}`; return m;
}
const S = (o, v, u) => winter(new THREE.MeshStandardMaterial({ roughness: .85, metalness: 0, ...o }), v, u);

// ---------- uitgeknipt groen: altijd zacht belicht, beweegt in de wind en blijft in de verte zichtbaar
export function knipsel(map, o = {}, zwaai = .02, drempel = .35, ver = .38) {
  const m = new THREE.MeshLambertMaterial({ map, side: 2, alphaTest: drempel, alphaToCoverage: true, ...o });
  m.onBeforeCompile = s => { s.uniforms.wind = wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wind;').replace('#include <begin_vertex>', `#include <begin_vertex>
    {float f=0.;
    #ifdef USE_INSTANCING
    f=instanceMatrix[3].x*.7+instanceMatrix[3].z*.5;
    #endif
    float k=max(0.,position.y);transformed.x+=(sin(wind*1.7+f)+.5*sin(wind*4.1+f*2.3))*k*${zwaai.toFixed(3)};transformed.z+=cos(wind*1.3+f*1.4)*k*${(zwaai * .7).toFixed(4)};}`);
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n{float na=length(vViewPosition),dz=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(na<.3+.4*dz)discard;}\n{vec2 d=fwidth(vMapUv)*${(map.image?.width || 512).toFixed(1)};diffuseColor.a*=1.+max(0.,log2(max(d.x,d.y)))*${ver.toFixed(2)};}`)
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
  }; m.customProgramCacheKey = () => 'k' + zwaai + drempel + ver; return m;
}

// ---------- ramen: de kamer ligt echt een stuk achter het glas en de lucht spiegelt erin
function glas() {
  const m = new THREE.MeshStandardMaterial({ color: 0x050607, roughness: .04, metalness: 0, emissive: 0xffffff, emissiveMap: T.kamers, emissiveIntensity: .26 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 vak;attribute vec3 rx;varying vec4 vVak;varying vec3 vKijk;varying vec2 vRm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvVak=vak;vRm=uv;{vec3 k=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;vKijk=vec3(dot(k,rx),k.y,dot(k,cross(rx,vec3(0,1,0))));}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vVak;varying vec3 vKijk;varying vec2 vRm;').replace('#include <emissivemap_fragment>', `
      vec3 kj=vKijk/max(.25,abs(vKijk.z));vec2 rm=.5+(vRm-.5)*.72+clamp(kj.xy,-1.2,1.2)*vec2(.13,.13);rm=clamp(rm,.01,.99);
      totalEmissiveRadiance*=texture2D(emissiveMap,vVak.xy+rm*vVak.zw).rgb;`);
  }; return m;
}

// ---------- zwembadzeil: grijs, met naden
function zeil() {
  const m = new THREE.MeshStandardMaterial({ color: 0x747f87, roughness: .5, metalness: 0 });
  m.onBeforeCompile = s => { VERT(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp;varying vec3 vWn;${RUIS}`).replace('#include <color_fragment>', `#include <color_fragment>
      {float q=abs(fract(vWp.x/1.0+.3)-.5),fw=fwidth(vWp.x);diffuseColor.rgb*=1.-.3*(1.-smoothstep(.008,.014+fw,.5-q));float r=rs(vWp.xz*.9)*.6+rs(vWp.xz*4.)*.4;diffuseColor.rgb*=.8+.35*r;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.11,.10),smoothstep(.62,.72,rs(vWp.xz*.6+4.))*.45);}`); }; m.customProgramCacheKey = () => 'zeil'; return m;
}

// ---------- slootwater: donker, met rimpels die de lucht spiegelen
function water() {
  const m = new THREE.MeshStandardMaterial({ color: 0x1d2620, roughness: .07, metalness: 0 });
  m.onBeforeCompile = s => { s.uniforms.wind = wind; VERT(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp;varying vec3 vWn;uniform float wind;${RUIS}
      float gf(vec2 p){return rs(p*2.1+vec2(wind*.22,wind*.13))*.6+rs(p*5.3-vec2(wind*.31,-wind*.2))*.3+rs(p*13.+wind*.5)*.1;}`)
      .replace('#include <normal_fragment_maps>', `{float e=.03,a=gf(vWp.xz),ver=1.-smoothstep(6.,40.,length(vViewPosition))*.8;vec3 g=normalize(vec3((a-gf(vWp.xz+vec2(e,0.)))*1.1*ver,1.,(a-gf(vWp.xz+vec2(0.,e)))*1.1*ver));normal=normalize((viewMatrix*vec4(g,0.)).xyz);}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n{float k=smoothstep(.55,.8,rs(vWp.xz*.7)*.6+rs(vWp.xz*4.)*.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.15,.03),k*.7);}'); }; m.customProgramCacheKey = () => 'water'; return m;
}

// ---------- grond: fotolagen in één stapel
const LAGEN = ['gras', 'klinker', 'tegel', 'grind', 'aarde'];
const GEM = [];   // gemiddelde kleur per laag, zodat de kaart de echte kleur kan bepalen
function stapel(beelden, m, kleur) {
  const d = new Uint8Array(m * m * 4 * beelden.length), c = document.createElement('canvas'); c.width = c.height = m; const g = c.getContext('2d', { willReadFrequently: true });
  beelden.forEach((b, i) => { g.drawImage(b, 0, 0, m, m); const q = g.getImageData(0, 0, m, m).data; d.set(q, i * m * m * 4); if (kleur) { const s = [0, 0, 0]; let n = 0; for (let k = 0; k < q.length; k += 164) { n++; for (let e = 0; e < 3; e++) s[e] += Math.pow(q[k + e] / 255, 2.2); } GEM[i] = new THREE.Vector3(...s.map(v => v / n)); } });
  const t = new THREE.DataArrayTexture(d, m, m, beelden.length); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (kleur) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
export function grondMat(m1, m2, m3, maat, ox, oz) { // m1: klinker, tegel, grind. m2: aarde, asfalt, schaduw in hoeken. m3: de kleur zoals gemeten
  const m = new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { kl: { value: T.kl }, nm: { value: T.nm }, m1: { value: m1 }, m2: { value: m2 }, m3: { value: m3 }, gem: { value: GEM } }); VERT(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWp;varying vec3 vWn;uniform highp sampler2DArray kl,nm;uniform sampler2D m1,m2,m3;uniform vec3 gem[5];${RUIS}
      vec3 gN;float gR;float gA;`)
      .replace('#include <map_fragment>', `
      vec2 p=vWp.xz,dx=dFdx(p),dy=dFdy(p),mu=(p-vec2(${ox.toFixed(2)},${oz.toFixed(2)}))/${maat.toFixed(2)};mu.y=1.-mu.y;
      vec3 a=texture2D(m1,mu).rgb,b=texture2D(m2,mu).rgb,vk=pow(texture2D(m3,mu).rgb,vec3(2.2));float n1=rs(p*.33),n2=rs(p*1.9),n3=rs(p*8.),af=length(vWp-cameraPosition);
      float w[6];w[5]=smoothstep(.4,.6,b.g);w[1]=smoothstep(.4,.6,a.r+(n3-.5)*.12);w[2]=smoothstep(.4,.6,a.g);w[3]=smoothstep(.3,.7,a.b+(n3-.5)*.5);w[4]=smoothstep(.3,.7,b.r+(n3-.5)*.6+(n2-.5)*.3);w[0]=clamp(1.-w[1]-w[2]-w[3]-w[4]-w[5],0.,1.);
      vec3 col=vec3(0.),nn=vec3(0.);float ru=0.,tot=0.;
      #define LAAG(i,sc,rr,ns) if(w[i]>.004){vec3 q=vec3(p/sc,float(i));vec2 gx=dx/sc,gy=dy/sc;vec3 c=textureGrad(kl,q,gx,gy).rgb,t=textureGrad(nm,q,gx,gy).xyz*2.-1.;KL(i) col+=c*w[i];t.xy*=ns;nn+=t*w[i];ru+=rr*w[i];tot+=w[i];}
      #define KL(i) if(i==0){vec2 g2=mat2(.8,-.6,.6,.8)*p/4.3;vec3 c2=textureGrad(kl,vec3(g2,0.),dx/4.3,dy/4.3).rgb;vec3 r=mix(c,c*c2/gem[0],.45)/gem[0];r=mix(vec3(dot(r,vec3(.33))),r,.85);r=mix(r,r*vec3(1.18,1.04,.86),smoothstep(.45,.75,n1)*.6);c=vk*r*(.70+.32*n2);}
      LAAG(0,1.7,.95,1.1)
      #undef KL
      #define KL(i) {vec3 r=c/gem[i];c=vk*mix(vec3(dot(r,vec3(.33))),r,.35)*(.88+.24*n1)*(.93+.14*rs(p*.9+3.));}
      LAAG(1,.78,.86,1.0)
      LAAG(3,1.2,.9,1.2)
      #undef KL
      #define KL(i) {vec3 r=c/gem[i];c=vk*mix(vec3(dot(r,vec3(.33))),r,.6);}
      LAAG(4,1.5,.95,1.3)
      #undef KL
      #define KL(i) {float ts=(p.x<10.1&&p.y>2.3&&p.x>-4.5)?1.:.3;vec2 tp=p/ts,f=fract(tp),id=floor(tp),e=min(f,1.-f)*ts,fw=max(vec2(.004),fwidth(p)*.7);float vg=min(smoothstep(.003,.003+fw.x,e.x),smoothstep(.003,.003+fw.y,e.y)),zacht=clamp(.012/max(fw.x,fw.y)*1.6,0.,1.);vg=mix(1.,vg,zacht);float hk=hs(id+.5);vec3 r=c/gem[2];c=vk*vec3(dot(r,vec3(.33)))*(.92+.16*hk)*(.88+.24*n2);c=mix(vk*vec3(.36,.36,.30)*(.7+.6*n3),c,vg);t.xy+=(1.-smoothstep(0.,.012,e))*sign(f-.5)*.7*zacht;}
      LAAG(2,1.5,.82,.8)
      if(w[5]>.004){vec3 q=vec3(p/.42,3.);vec2 gx=dx/.42,gy=dy/.42;float l=dot(textureGrad(kl,q,gx,gy).rgb/gem[3],vec3(.33));vec3 t=textureGrad(nm,q,gx,gy).xyz*2.-1.;float sp=.93+.1*rs(vec2(p.x*2.2,p.y*.12));col+=vk*mix(1.,l,.42)*sp*(.92+.16*n1)*w[5];t.xy*=.7;nn+=t*w[5];ru+=.88*w[5];tot+=w[5];}
      col/=max(tot,.01);nn/=max(tot,.01);ru/=max(tot,.01);
      float lum=dot(col,vec3(.33));
      gN=nn;gR=ru;gA=1.-b.b*.8;diffuseColor.rgb*=col*mix(1.,gA,.55);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;')
      .replace('#include <normal_fragment_maps>', `{vec3 wn=normalize(vWn),tx=normalize(vec3(wn.y,-wn.x,0.)),tz=cross(tx,wn);vec3 g=normalize(gN+vec3(0.,0.,.0001));float ver=1.-smoothstep(12.,45.,af)*.7;vec3 w3=normalize(tx*g.x*ver-tz*g.y*ver+wn*g.z);normal=normalize((viewMatrix*vec4(w3,0.)).xyz);}`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=gA;reflectedLight.indirectSpecular*=gA;');
  }; m.customProgramCacheKey = () => 'grond'; return m;
}

export async function laadMaterialen(renderer, mobiel) {
  const namen = ['steen', 'pan', 'dakgrijs', 'plank', 'heg', 'schors'], alles = [];
  for (const n of namen) alles.push(laad(n).then(t => { T[n] = t; }), laad(n + '_n', false).then(t => { T[n + '_n'] = t; }));
  for (const n of ['blad', 'planten', 'twijg']) alles.push(laad(n, true, 'webp').then(t => { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; T[n] = t; }));
  for (const n of ['kamers', 'deuren', 'lucht']) alles.push(laad(n).then(t => { T[n] = t; }));
  const lg = LAGEN.map(n => laad(n)), ln = LAGEN.map(n => laad(n + '_n', false)); alles.push(...lg, ...ln); await Promise.all(alles);
  T.kl = stapel((await Promise.all(lg)).map(t => t.image), mobiel ? 512 : 1024, true); T.nm = stapel((await Promise.all(ln)).map(t => t.image), 512, false);
  const n2 = v => new THREE.Vector2(v, v), foto = (n, o = {}, k = 1, v, u) => S({ map: T[n], normalMap: T[n + '_n'], normalScale: n2(k), vertexColors: true, ...o }, v, u);
  M.steen = foto('steen', {}, 1.3, .45, .8); M.pan = foto('pan', { side: 2, roughness: .7 }, 1.5, .5); M.pang = foto('dakgrijs', { side: 2, roughness: .75 }, 1.3, .52); M.plank = foto('plank', { roughness: .8 }, 1.1, .42, .5); M.blad = foto('heg', {}, 1.6, .55); M.schors = foto('schors', { roughness: .95 }, 1.4, .3);
  M.effen = S({ vertexColors: true, side: 2 }, .6); M.kaal = S({ vertexColors: true, side: 2, roughness: .55 }, .1, .35); M.stof = S({ vertexColors: true, roughness: 1 }, .35); M.metaal = S({ vertexColors: true, roughness: .35, metalness: .85 }, .2); M.lak = S({ vertexColors: true, roughness: .16, metalness: .1 }, .3);
  M.deur = winter(new THREE.MeshStandardMaterial({ map: T.deuren, roughness: .5, vertexColors: true }), 0, .4);
  M.glas = glas(); M.water = water(); M.verf = S({ color: 0xd9d8d0, roughness: .75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, 0, 0); M.zeil = zeil(); M.twijg = knipsel(T.twijg, { color: new THREE.Color(3.4, 2.7, 2.2) }, .012, .5, .04); M.loof = knipsel(T.blad, { color: 0xffffff }, .05, .4); M.plant = knipsel(T.planten, { vertexColors: false }, .14, .35);
}
// ---------- lucht en spiegeling
export function maakHemel(renderer) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(150, 48, 32), new THREE.MeshBasicMaterial({ map: T.lucht, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false })), u = o.geometry.attributes.uv; T.lucht.anisotropy = 1; T.lucht.wrapT = THREE.ClampToEdgeWrapping;
  for (let i = 0; i < u.count; i++) { const v = u.getY(i); u.setY(i, v > .5 ? .488 + (v - .5) * 1.024 : .488 * v * 2); }   // horizon op ooghoogte
  o.rotation.y = PI - .02 * 2 * PI - Math.atan2(ZON.z, ZON.x); o.renderOrder = -2;
  const sc = new THREE.Scene(), k = o.clone(); k.material = o.material.clone(); k.material.color.setScalar(1.15); k.layers.set(0); sc.add(k); const z = new THREE.Mesh(new THREE.SphereGeometry(9, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(10, 9.2, 8), fog: false })); z.position.copy(ZON).multiplyScalar(120); sc.add(z);
  const tm = renderer.toneMapping, pm = new THREE.PMREMGenerator(renderer); renderer.toneMapping = THREE.NoToneMapping; const env = pm.fromScene(sc, .01, .1, 400).texture; renderer.toneMapping = tm; pm.dispose();
  for (const n in M) if (M[n].isMeshStandardMaterial) { M[n].envMap = env; M[n].envMapIntensity = n === 'glas' || n === 'water' || n === 'lak' || n === 'auto' || n === 'metaal' ? .7 : .34; } return { bol: o, env };
}
