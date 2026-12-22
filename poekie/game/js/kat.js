// De kat zelf: vacht in laagjes, botten en alle houdingen. Alles beweegt met wiskunde, zonder losse animatiebestanden.
import * as THREE from 'three';
import { GLTFLoader } from '../lib/GLTFLoader.js';
import { wereld, vlekTex, doek } from './wereld.js';

const L = (a, b, t) => a + (b - a) * t, PI = Math.PI, kl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
let bron, gegevens;
export async function laadKat(stap) {
  const [g, j] = await Promise.all([new GLTFLoader().loadAsync('assets/poekie.glb'), fetch('assets/poekie.json').then(r => r.json())]);
  bron = g; gegevens = j; stap();
}

function vachtMat(map, lagen, o) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: .92, metalness: 0, envMapIntensity: 1 });
  m.uniforms = { uLagen: { value: lagen }, uLengte: { value: o.lengte }, uLicht: { value: new THREE.Color(1, 1, 1) }, uKleur: { value: new THREE.Color(o.kleur || 0xffffff) }, uMix: { value: o.mix || 0 }, uPluis: { value: 0 }, uTijd: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 vacht; uniform float uLagen,uLengte,uPluis,uTijd; varying float vLaag; varying vec3 vRust; varying float vVacht;`)
      .replace('#include <begin_vertex>', `vLaag = uLagen > 1. ? float(gl_InstanceID)/(uLagen-1.) : 0.; vVacht = vacht.r; vRust = position;
      vec3 kam = normalize(vec3(0.,-.42,-.9)); kam -= normal*dot(kam,normal)*.8;
      vVacht *= .999; float hl = uLengte*vacht.r*(1.+uPluis*1.6*vacht.g);
      vec3 transformed = position + normal*hl*vLaag*(1.-.25*vLaag*(1.-uPluis)) + kam*hl*.75*vLaag*vLaag*(1.-uPluis*.8);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec3 uLicht,uKleur; uniform float uMix; varying float vLaag; varying vec3 vRust; varying float vVacht;
      vec3 hash3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 c = vRust*620.; vec3 id=floor(c); vec3 h=hash3(id+100.); vec3 f=fract(c)-.5-(h-.5)*.5; float px=fwidth(c.x)+fwidth(c.y)+fwidth(c.z);
        float haar=.35+.65*h.x;
        if(vLaag>0.){ if(vVacht<.03||vLaag>haar) discard; float d=length(f)*1.5; if(px<1.6 && d>1.05-vLaag*.85) discard; if(px>=1.6 && h.y<vLaag*.75) discard; }
        float v=clamp(vVacht*3.,0.,1.); diffuseColor.rgb*=mix(1., mix(.6,1.16,vLaag)*(.95+.1*h.z), v);
        float gr=dot(diffuseColor.rgb,vec3(.3,.55,.15)); diffuseColor.rgb=mix(diffuseColor.rgb,uKleur*(gr*2.6+.06),uMix*v); }`)
      .replace('#include <opaque_fragment>', `
      { vec3 N=normalize(normal), V=normalize(vViewPosition); float rand=pow(1.-clamp(dot(N,V),0.,1.),2.6);
        vec3 boven=normalize((viewMatrix*vec4(.25,.9,.3,0.)).xyz); float w=clamp(dot(N,boven)*.55+.5,0.,1.);
        outgoingLight = diffuseColor.rgb*uLicht*(.22+1.05*w*w) + outgoingLight*.55*uLicht + uLicht*vec3(.75,.85,1.)*rand*.18*w*w*clamp(vVacht*3.,0.,1.)*(.5+vLaag);
        ${o.nachtzicht || ''} }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'vacht' + (o.nachtzicht || '');
  return m;
}

// ---------- houdingen: hoogte heup en schouder (deel van staan), kromming, nek, kop, poten, staart
//            hh    hs   bol  nek  kop  vz vy  az ay  staart basis, krul, dz
const H = {
  staan:   { hh: 1,   hs: 1,   bol: 0,   nek: 0,   kop: 0,   vz: 0,   az: 0,   sb: .5, sk: .15, rol: 0 },
  sluip:   { hh: .84,  hs: .79, bol: -.1, nek: .5,  kop: -.45, vz: .03, az: 0,  sb: -.35, sk: .05, rol: 0 },
  zit:     { hh: .3,  hs: 1.04, bol: .35, nek: -.05, kop: .5, vz: -.02, az: .07, sb: -.95, sk: .1, rol: 0, sy: 1 },
  bedel:   { hh: .36, hs: 1.75, bol: .3, nek: -.1, kop: .85,  vz: .07, az: .06, sb: -.9, sk: .1, rol: 0, poot: 1 },
  lig:     { hh: .4,  hs: .44, bol: .22, nek: -.15, kop: .1, vz: .035, az: .06, sb: -.5, sk: .05, rol: 0, sy: 1.1, vouw: 1 },
  slaap:   { hh: .36, hs: .38, bol: .4, nek: .5, kop: .1,  vz: .03,  az: .09, sb: -.5, sk: .05, rol: .12, sy: 1.9, bocht: 1, vouw: .35 },
  eet:     { hh: .92, hs: .66, bol: .1,  nek: .75, kop: .15, vz: .03, az: 0,   sb: -.1, sk: .15, rol: 0 },
  krab:    { hh: .72, hs: 1.95, bol: -.1, nek: -.2, kop: .75, vz: .11, az: -.01, sb: .1, sk: .3, rol: 0, krab: 1 },
  boos:    { hh: 1.12, hs: 1.0, bol: .75, nek: .15, kop: -.05, vz: -.03, az: .03, sb: 1.25, sk: -.1, rol: 0, pluis: 1 },
  klim:    { hh: 1,   hs: 1,   bol: -.12, nek: -.35, kop: -.1, vz: .02, az: 0,   sb: .1, sk: .2, rol: 0, klim: 1 },
  lucht:   { hh: .95, hs: 1.02, bol: -.18, nek: -.1, kop: -.05, vz: .1, az: -.1, sb: .45, sk: .1, rol: 0, lucht: 1 },
  duik:    { hh: .62, hs: .7, bol: .2,  nek: .1,  kop: -.2,  vz: 0,   az: .02, sb: .2, sk: .1, rol: 0 },
  rek:     { hh: 1.08, hs: .5, bol: -.4, nek: -.5, kop: .15, vz: .13, az: -.02, sb: 1.0, sk: .4, rol: 0 },
  was:     { hh: .3,  hs: 1.0, bol: .4,  nek: .45, kop: .45, vz: -.02, az: .07, sb: -.95, sk: .1, rol: 0, sy: 1, was: 1 },
};
const sleutels = ['hh', 'hs', 'bol', 'nek', 'kop', 'vz', 'az', 'sb', 'sk', 'rol', 'sy', 'poot', 'krab', 'pluis', 'klim', 'lucht', 'was', 'bocht', 'vouw'];
for (const h of Object.values(H)) for (const k of sleutels) h[k] ??= 0;

export class Kat {
  constructor(scene, { lagen = 10, kleur, mix = 0, schaal = 1, stil = false } = {}) {
    this.groep = new THREE.Group(); this.groep.scale.setScalar(schaal); this.schaal = schaal; scene.add(this.groep);
    this.kantel = new THREE.Group(); this.groep.add(this.kantel);
    const G = gegevens, J = G.gewrichten; this.J = J; this.bot = {}; this.rust = {};
    const lijst = []; for (const n in J) this.rust[n] = new THREE.Vector3(...J[n]);
    for (const [n, ouder] of G.ouders) { const b = new THREE.Bone(); b.name = n; this.bot[n] = b; lijst.push(b); const p = this.rust[n]; if (ouder) { this.bot[ouder].add(b); b.position.copy(p).sub(this.rust[ouder]); } else { b.position.copy(p); this.kantel.add(b); } }
    this.kantel.updateMatrixWorld(true);
    let src; bron.scene.traverse(o => { if (o.isMesh) src = o; });
    const g = new THREE.InstancedBufferGeometry(), sg = src.geometry; g.index = sg.index; for (const a of ['position', 'normal', 'uv']) g.setAttribute(a, sg.attributes[a]);
    g.setAttribute('vacht', sg.attributes._vacht); g.setAttribute('skinIndex', sg.attributes._bot); g.setAttribute('skinWeight', sg.attributes._gewicht);
    g.instanceCount = lagen; this.geo = g;
    const map = src.material.map; if (map) { map.anisotropy = 4; map.colorSpace = THREE.SRGBColorSpace; }
    this.mat = vachtMat(map, lagen, { lengte: G.vacht, kleur, mix });
    const skel = new THREE.Skeleton(lijst, lijst.map(b => new THREE.Matrix4().makeTranslation(-this.rust[b.name].x, -this.rust[b.name].y, -this.rust[b.name].z)));
    this.mesh = new THREE.SkinnedMesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.bind(skel, new THREE.Matrix4()); this.mesh.bindMode = 'detached'; this.mesh.bindMatrix.identity(); this.mesh.bindMatrixInverse.identity(); this.mesh.matrixAutoUpdate = false; scene.add(this.mesh);
    if (!stil) { Object.assign(this.mat, { stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp }); // silhouet als Poekie achter een meubel staat
      const g2 = new THREE.BufferGeometry(); g2.index = sg.index; for (const a of ['position', 'normal', 'skinIndex', 'skinWeight']) g2.setAttribute(a, g.attributes[a]);
      const s = new THREE.SkinnedMesh(g2, new THREE.MeshBasicMaterial({ color: 0xa9c4e8, transparent: true, opacity: .3, depthFunc: THREE.GreaterDepth, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp })); s.material.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n mvPosition.xyz *= 1. - .09 / max(.3, length(mvPosition.xyz)); gl_Position = projectionMatrix * mvPosition;'); }; s.frustumCulled = false; s.bind(skel, new THREE.Matrix4()); s.bindMode = 'detached'; s.bindMatrix.identity(); s.bindMatrixInverse.identity(); s.matrixAutoUpdate = false; s.renderOrder = -1; this.mesh.renderOrder = 0; s.renderOrder = 5; scene.add(s); this.sil = s;
    }
    this.vlek = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: vlekTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); this.vlek.rotation.set(-PI / 2, 0, 0); this.vlekG = new THREE.Group(); this.vlekG.add(this.vlek); this.vlek.scale.set(.27, .6, 1); this.vlek.renderOrder = 1; scene.add(this.vlekG);
    // vaste maten uit de rusthouding
    const af = (a, b) => { const p = this.rust[a], q = this.rust[b]; return { l: Math.hypot(q.y - p.y, q.z - p.z), a: Math.atan2(q.z - p.z, q.y - p.y) }; };
    this.been = {}; for (const z of ['L', 'R']) { this.been['v' + z] = [af('schouder' + z, 'elleboog' + z), af('elleboog' + z, 'pols' + z), af('pols' + z, 'teenv' + z)]; this.been['a' + z] = [af('heup' + z, 'knie' + z), af('knie' + z, 'hak' + z), af('hak' + z, 'teena' + z)]; }
    this.staart = [1, 2, 3, 4, 5, 6].map(i => i < 6 ? af('staart' + i, 'staart' + (i + 1)) : { ...af('staart5', 'staart6') });
    this.romp = af('bekken', 'borst'); this.hoog = { h: this.rust.bekken.y, s: this.rust.borst.y };
    this.p = { ...H.staan }; this.doel = 'staan'; this.vlug = 8; this.fase = 0; this.gang = 0; this.tijd = Math.random() * 9; this.draai = 0; this.kijk = { x: 0, y: 0 }; this.kijkDoel = { x: 0, y: 0 }; this.tik = 0; this.tikPoot = 1; this.oor = 0; this.staartZ = 0; this.licht = new THREE.Color(1, 1, 1); this.lichtD = new THREE.Color(); this.schrik = 0; this.kopStoot = 0; this.gebogen = 0; this.neer = {}; this.accessoires = {};
  }
  zet(h, vlug = 8) { this.doel = h; this.vlug = vlug; }
  // been met drie botten: eerst de middenvoet, dan de cosinusregel
  poot(naam, G, y, z, teenHoek, knik, ouderA) {
    const [a, b, c] = this.been[naam], v = naam[0] === 'v', zij = naam[1];
    const n = v ? ['schouder', 'elleboog', 'pols'] : ['heup', 'knie', 'hak'];
    const ca = c.a + teenHoek; let hy = y - Math.cos(ca) * c.l, hz = z - Math.sin(ca) * c.l;
    let dy = hy - G.y, dz = hz - G.z, d = Math.hypot(dy, dz); const mx = (a.l + b.l) * .998, mn = Math.abs(a.l - b.l) * 1.05 + .004;
    const dd = kl(d, mn, mx), r = Math.atan2(dz, dy), k = Math.acos(kl((a.l * a.l + dd * dd - b.l * b.l) / (2 * a.l * dd), -1, 1)), a1 = r + knik * k;
    const ky = G.y + Math.cos(a1) * a.l, kz = G.z + Math.sin(a1) * a.l; const ey = G.y + Math.cos(r) * dd, ez = G.z + Math.sin(r) * dd; const a2 = Math.atan2(ez - kz, ey - ky);
    const A1 = a1 - a.a, A2 = a2 - b.a, A3 = ca - c.a;
    this.bot[n[0] + zij].rotation.x = A1 - ouderA; this.bot[n[1] + zij].rotation.x = A2 - A1; this.bot[n[2] + zij].rotation.x = A3 - A2;
  }
  update(dt, s) { // s: { pos, yaw, snel, grondY, helling, draai }
    dt = Math.min(dt, .05); this.tijd += dt; const t = this.tijd, p = this.p, D = H[this.doel], k = 1 - Math.exp(-this.vlug * dt);
    for (const n of sleutels) p[n] = L(p[n], D[n], k);
    const B = this.bot, Rr = this.rust, snel = (s.snel || 0) / this.schaal, loopt = kl(snel / .25);
    this.gang = L(this.gang, loopt, 1 - Math.exp(-10 * dt)); const g = this.gang, ren = zacht((snel - 1.9) / .9);
    // Gang van een echte kat. Paslengte en standfase: Gálvez López e.a. 2011 (425 passen van zeven katten). Volgorde van de poten: Bishop e.a. 2008.
    // Een pas is 0,258 + 0,296 x snelheid meter lang, hier maal 0,85 omdat Poekie iets kleiner is dan die katten.
    const pas = .85 * (.258 + .296 * snel), draf = zacht((snel - 1.15) / .4); this.fase = (this.fase + dt * snel / pas) % 1;
    const staand = L(L(kl(.659 * Math.pow(Math.max(snel, .15), -.092), .6, .76), .5, draf), .3, ren), weg = pas * staand;
    // achterpoot eerst, daarna de voorpoot aan dezelfde kant: 17 tot 25 procent later in stap, 50 procent in draf
    const na = L(L(.17, .25, Math.max(kl(snel / .9), kl((1 - p.hh) * 3))), .5, draf);
    const neer = { aL: 0, aR: L(.5, .1, ren), vL: L(na, .52, ren), vR: L(.5 + na, .64, ren) };
    const f = this.fase, stapF = g * (1 - ren) * (1 - p.lucht), gal = Math.cos((f - .95) * 2 * PI) * ren * g;
    // voor en achter deinen elk twee keer per pas: in stap hoog boven de steunpoot, in draf veren ze juist in
    const dein = L(.0045, -.006, draf) * stapF, deinA = Math.cos((f - staand / 2) * 4 * PI) * dein, deinV = Math.cos((f - neer.vL - staand / 2) * 4 * PI) * dein;
    const zijA = Math.cos(f * 2 * PI) * stapF, zijV = Math.cos((f - neer.vL) * 2 * PI) * stapF; // +1 als de linkerpoot voor staat
    // romp
    const hy = this.hoog.h * (p.hh - .055 * stapF - .05 * ren * g + Math.cos((f - .8) * 2 * PI) * ren * g * .07 * (1 - p.lucht)) + deinA, sy = this.hoog.s * (p.hs - .075 * stapF - .06 * ren * g + Math.cos((f - .35) * 2 * PI) * ren * g * .08 * (1 - p.lucht)) + deinV + (p.hs > 1.02 ? 0 : Math.sin(t * 2.2) * .0012);
    const rl = this.romp.l, rust = Math.asin(kl((this.hoog.s - this.hoog.h) / rl, -1, 1)), op = Math.asin(kl((sy - hy) / rl, -.98, .98)), pitch = -(op - rust), hor = Math.cos(op) * rl;
    const bol = p.bol + gal * .34 + p.krab * Math.sin(t * 13) * .04; const midZ = (Rr.bekken.z + Rr.borst.z) / 2;
    const bz = midZ - hor / 2, bek = B.bekken; bek.position.set(0, hy, bz); const pB = pitch - bol * .5; const heupG = -zijA * .1, schG = -zijV * .07, rolA = Math.sin(f * 2 * PI) * .045 * stapF; bek.rotation.set(pB, heupG, p.rol + rolA);
    const draai = this.draai = L(this.draai, kl(s.draai || 0, -1, 1), 1 - Math.exp(-7 * dt)); const bocht = draai * .32 + p.bocht * 1.0;
    const rolV = -rolA * .1 - Math.sin((f - neer.vL) * 2 * PI) * .03 * stapF, tw = (schG - heupG) / 2, zwaai = .102 * heupG + .099 * (heupG + tw); bek.position.x = -zwaai / 2; B.rug.rotation.set(bol * .5, bocht * .5 + tw, 0); B.borst.rotation.set(bol * .5, bocht * .5 + tw, -p.rol * .5 - p.rol * .6 - rolA * 1.1 - Math.sin((f - neer.vL) * 2 * PI) * .03 * stapF);
    const pBo = pitch + bol * .5;
    // 2D voorwaarts: waar zitten heup en schouder nu
    const fk = (P, A, van, naar) => { const y = Rr[naar].y - Rr[van].y, z = Rr[naar].z - Rr[van].z, c = Math.cos(A), q = Math.sin(A); return { y: P.y + y * c - z * q, z: P.z + y * q + z * c }; };
    const Pb = { y: hy, z: bz }, Pr = fk(Pb, pB, 'bekken', 'rug'), Pc = fk(Pr, pB + bol * .5, 'rug', 'borst');
    const heup = fk(Pb, pB, 'bekken', 'heupL'), sch = fk(Pc, pBo, 'borst', 'schouderL');
    const vv = p.vouw, luchtF = p.lucht;
    // poten
    for (const q of ['aL', 'aR', 'vL', 'vR']) {
      const v = q[0] === 'v', z = q[1]; const teen = v ? 'teenv' + z : 'teena' + z; const rz = Rr[teen].z - (v ? Rr['schouder' + z].z : Rr['heup' + z].z), P = v ? { ...sch } : heup;
      let ty = Rr[teen].y, tz = P.z + rz * (v ? 1 : 1 - p.sy * .2) + (v ? p.vz : p.az), hoek = 0;
      const u = (f - neer[q] + 2) % 1, over = 1 - staand; let dz, dy = 0, dh, op1 = 0;
      if (u < staand) { // poot staat: schuift precies even snel naar achteren als het lijf vooruit gaat, dus hij glijdt niet
        const w = u / staand; dz = .5 - w; op1 = Math.sin(w * PI); dh = v ? L(-.12, .5, zacht((w - .25) / .75)) : L(-.08, .55, zacht((w - .3) / .7));
      } else { // poot zwaait: optillen, pols en hak vouwen, uitstrekken en iets terugtrekken voor het neerzetten
        const w = (u - staand) / over, m = -over / staand, w2 = w * w, w3 = w2 * w; dz = -.5 * (2 * w3 - 3 * w2 + 1) + m * (w3 - 2 * w2 + w) + .5 * (3 * w2 - 2 * w3) + m * (w3 - w2);
        const top = Math.sin(Math.pow(w, .75) * PI); dy = top * (v ? L(L(.034, .045, draf), .07, ren) : L(L(.02, .035, draf), .06, ren)); dh = L(v ? .5 : .55, v ? -.12 : -.08, zacht(w)) + top * (v ? 1.15 : .45);
      }
      const staatNu = u < staand && g > .3 && luchtF < .3; if (staatNu && !this.neer[q] && this.opPoot) this.opPoot(q, (z === 'L' ? 1 : -1) * .02, P.z + rz + dz * weg); this.neer[q] = staatNu;
      const gg = g * (1 - luchtF); tz += (dz * weg + (v ? .012 : -.012)) * gg; ty += dy * gg; hoek += dh * gg;
      // het schouderblad draait mee: schouder naar voren bij het neerzetten, omhoog boven de poot
      if (v) { const oz = dz * .062 * gg, oy = (op1 * .02 - .012 - Math.abs(dz) * .012) * gg; P.z += oz; P.y += oy; const c = Math.cos(pBo), n = Math.sin(pBo), bs = B['schouder' + z].position; bs.set(Rr['schouder' + z].x - Rr.borst.x, Rr['schouder' + z].y - Rr.borst.y + oy * c + oz * n, Rr['schouder' + z].z - Rr.borst.z - oy * n + oz * c); }
      if (luchtF > .01) { const vy = kl((s.vy || 0) / 3, -1, 1); const yy = v ? P.y - .15 + vy * .05 : P.y - .13 - Math.max(0, vy) * .04, zz = P.z + rz + (v ? .1 - vy * -.03 : -.06 - Math.max(0, vy) * .09 + Math.max(0, -vy) * .14); ty = L(ty, yy, luchtF); tz = L(tz, zz, luchtF); hoek = L(hoek, v ? .2 : .9 * Math.max(0, vy), luchtF); }
      if (!v && p.sy > .01) { hoek += Math.min(1, p.sy) * -(this.been[q][2].a - PI / 2) * .85; ty += .004 * p.sy; tz += .02 * p.sy; }
      if (v && vv > .01) { hoek -= vv * 1.0; ty += .012 * vv; tz += .01 * vv; }
      if (v && p.poot > .01) { const zw = Math.sin(t * 9 + (z === 'L' ? 0 : .7)); ty = L(ty, P.y - .085 + zw * .016, p.poot); tz = L(tz, P.z + .075 + zw * .012, p.poot); hoek = L(hoek, .5, p.poot); }
      if (v && p.krab > .01) { const zw = Math.sin(t * 13 + (z === 'L' ? 0 : PI)); ty = L(ty, P.y + .03 + zw * .055, p.krab); tz = L(tz, P.z + .115, p.krab); hoek = L(hoek, -1.5, p.krab); }
      if (p.klim > .01) { const zw = Math.sin(f * 2 * PI + (z === 'L' ? 0 : PI) + (v ? 0 : PI)); tz += zw * .06 * p.klim; ty += (Math.max(0, Math.cos(f * 2 * PI + (z === 'L' ? 0 : PI))) * .02 * g - .0) * p.klim; }
      if (v && p.was > .01 && z === 'R') { ty = L(ty, P.y + .035 + Math.sin(t * 7) * .02, p.was); tz = L(tz, P.z + .06, p.was); hoek = L(hoek, 2.2, p.was); }
      if (v && this.tik > 0 && z === (this.tikPoot > 0 ? 'R' : 'L')) { const w = 1 - this.tik, a = Math.sin(kl(w * 1.15) * PI); ty = L(ty, P.y + .01, a); tz = L(tz, P.z + .155, a); hoek = L(hoek, -.9, a); }
      this.poot(q, P, ty, tz, hoek, v ? 1 : -1, v ? pBo : pB);
      const gw = B[(v ? 'schouder' : 'heup') + z]; gw.rotation.order = 'YXZ'; gw.rotation.y = -(v ? schG : heupG); // heupen en schouders draaien, de poot blijft recht staan
      gw.rotation.z = (-(v ? rolV : rolA) + zwaai / 2 / (v ? -.17 : .18)) * (1 - luchtF) + (z === 'L' ? 1 : -1) * (vv * .1 + (v ? 0 : Math.min(1, p.sy) * .2) - SPOOR * g * (1 - luchtF)) + (v && this.tik > 0 && z === (this.tikPoot > 0 ? 'R' : 'L') ? Math.sin(this.tik * PI) * .25 * this.tikPoot * Math.sin((1 - this.tik) * 7) : 0);
    }
    if (this.tik > 0) { this.tik = Math.max(0, this.tik - dt * 4.2); }
    // nek en kop: blijven rustig terwijl het lijf beweegt
    this.kijk.x = L(this.kijk.x, this.kijkDoel.x, 1 - Math.exp(-6 * dt)); this.kijk.y = L(this.kijk.y, this.kijkDoel.y, 1 - Math.exp(-6 * dt)); this.kopStoot = Math.max(0, this.kopStoot - dt * 1.3);
    const comp = -pBo * .55, eet = this.doel === 'eet' ? Math.sin(t * 11) * .05 : 0, was = p.was * Math.sin(t * 7) * .12, st = Math.sin(this.kopStoot * PI) ;
    B.nek.position.set(0, Rr.nek.y - Rr.borst.y - deinV * .8, Rr.nek.z - Rr.borst.z); const lang = .22 * stapF; // al lopend gaat de nek naar voren en blijft de kop stil
    B.nek.rotation.set(comp + lang + p.nek + st * .3 + was, this.kijk.x * .45 + draai * .25 + p.bocht * .7 - schG, 0); B.kop.rotation.set(comp * .8 - lang + p.kop - p.nek * .5 - gal * .12 + this.kijk.y + eet, this.kijk.x * .55 + draai * .15 + p.bocht * .5, st * .5 + this.kijk.x * .06);
    // oren
    const oor = this.oor = L(this.oor, Math.max(p.pluis, this.schrik), 1 - Math.exp(-9 * dt)), tr = Math.max(0, Math.sin(t * .83) - .985) * 60 * Math.sin(t * 40) * .25;
    B.oorL.rotation.set(-oor * .7, 0, -oor * .75 + tr); B.oorR.rotation.set(-oor * .7, 0, oor * .75);
    // staart
    const sw = this.doel === 'boos' ? .1 : L(.16, .07, g), zw = L(1.5, 5, ren * g);
    const basis = p.sb - ren * g * .45 * (1 - p.pluis), krul = p.sk;
    // elk staartbot krijgt een richting in de ruimte; wie de vloer raakt, blijft erop liggen
    let A = basis + .08 * pB, wY = 0; const wortel = fk(Pb, pB, 'bekken', 'staart1'), vrijeVal = p.lucht + p.klim > .4; let sy0 = wortel.y; vorige.copy(bek.quaternion);
    for (let i = 1; i <= G_staart; i++) {
      if (i > 1) A += krul * (basis > 0 ? 1 : -.6) * (i / G_staart) * 1.1; const s = this.staart[i - 1]; let h = s.a + A; const eind = sy0 + Math.cos(h) * s.l, min = .017 + (G_staart - i) * .001;
      if (p.sy > .05 && i > 1) { h = L(h, -Math.acos(kl((min - sy0) / s.l, -1, 1)), Math.min(1, p.sy)); A = h - s.a; } else if (!vrijeVal && eind < min) { h = -Math.acos(kl((min - sy0) / s.l, -1, 1)); A = h - s.a; } sy0 += Math.cos(h) * s.l;
      wY += (Math.sin(t * zw - i * .75) * sw * (1 - .6 * stapF) - Math.sin(f * 2 * PI - i * .6) * .07 * stapF) * (i / 3) + p.sy * (p.bocht > .3 ? .5 : .3) * (i > 1 ? 1 : .5) - draai * .12; abs1.setFromAxisAngle(asY, wY).multiply(abs2.setFromAxisAngle(asX, A)); B['staart' + i].quaternion.copy(vorige).invert().multiply(abs1); vorige.copy(abs1);
    }
    this.mat.uniforms.uPluis.value = p.pluis;
    // plaats in de wereld
    const G0 = this.groep; G0.position.copy(s.pos); G0.rotation.y = s.yaw; this.kantel.rotation.x = L(this.kantel.rotation.x, s.helling || 0, 1 - Math.exp(-12 * dt)); this.kantel.position.y = Math.sin(p.rol) * .0;
    if (p.klim > .02) { this.kantel.position.set(0, .16 * p.klim, .0); } else this.kantel.position.set(0, 0, 0);
    G0.updateMatrixWorld(true); const V = this.vlekG; V.position.set(s.pos.x, s.grondY + .006, s.pos.z); V.rotation.y = s.yaw; const h = kl(1 - (s.pos.y - s.grondY) * .9, .25); this.vlek.material.opacity = .85 * h; V.scale.setScalar(this.schaal * L(1.25, 1, h)); this.vlekG.visible = p.klim < .5;
    if (wereld.licht) { wereld.licht(s.pos.x, s.pos.y + .1, s.pos.z, this.lichtD); const m = .26; this.lichtD.r = Math.max(m, this.lichtD.r) * 1.5; this.lichtD.g = Math.max(m * .9, this.lichtD.g) * 1.55; this.lichtD.b = Math.max(m * .84, this.lichtD.b) * 1.62; this.licht.lerp(this.lichtD, 1 - Math.exp(-4 * dt)); const u = this.mat.uniforms.uLicht.value.copy(this.licht), h = Math.max(u.r, u.g, u.b), gr = u.r * .35 + u.g * .5 + u.b * .15; u.set(L(u.r, gr, .45), L(u.g, gr, .45), L(u.b, gr, .45) * 1.0).multiplyScalar(1.3 / (1 + .42 * h)); } // fel licht dempen: een Blauwe Rus blijft blauwgrijs
  }
  tikMet() { this.tik = 1; this.tikPoot *= -1; }
  punt(naam, uit) { return this.bot[naam].getWorldPosition(uit); }
  zichtbaar(v) { this.groep.visible = this.mesh.visible = this.vlekG.visible = v; this.zicht = v; if (this.sil) this.sil.visible = v; }
  draag(naam) { // accessoires zitten vast aan kop of nek
    for (const a of Object.values(this.accessoires)) a.visible = false; if (!naam || naam === 'niets') return;
    if (!this.accessoires[naam]) { const a = maakAccessoire(naam, gegevens); (a.userData.nek ? this.bot.nek : this.bot.kop).add(a); this.accessoires[naam] = a; } this.accessoires[naam].visible = true;
  }
}
const zacht = x => { x = kl(x); return x * x * (3 - 2 * x); }, SPOOR = .07;
const G_staart = 6, vorige = new THREE.Quaternion(), abs1 = new THREE.Quaternion(), abs2 = new THREE.Quaternion(), asX = new THREE.Vector3(1, 0, 0), asY = new THREE.Vector3(0, 1, 0);

function maakAccessoire(n, G) {
  const g = new THREE.Group(), M = (c, r = .6, m = 0, e = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, emissive: c, emissiveIntensity: .12 + e }), voeg = (geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); g.add(o); return o; };
  const K = G.kruin, N = G.hals; // plek boven op de kop en rond de nek, ten opzichte van het bot
  if (n === 'halsband' || n === 'strik') {
    g.userData.nek = true; g.position.set(...N.p); g.rotation.x = N.hoek; const r = N.r;
    const ring = voeg(new THREE.TorusGeometry(r, .006, 10, 40), M(n === 'strik' ? 0xb3222c : 0x2d6f86)); ring.rotation.x = PI / 2; ring.scale.set(N.sx, 1, 1);
    if (n === 'halsband') voeg(new THREE.SphereGeometry(.0115, 16, 12), M(0xffc04a, .25, .8, .1), 0, -.012, r + .008);
    else { for (const s of [-1, 1]) { const o = voeg(new THREE.ConeGeometry(.021, .036, 12), M(0xc22a35), s * .019, -.002, r + .01); o.rotation.z = s * PI / 2; o.scale.z = .6; } voeg(new THREE.SphereGeometry(.009, 12, 10), M(0x8f1720), 0, -.002, r + .014); }
  } else {
    g.position.set(...K.p); g.rotation.x = K.hoek; const s = K.r;
    if (n === 'kerstmuts') { voeg(new THREE.TorusGeometry(s, s * .24, 12, 30), M(0xf5f1e8, .95), 0, s * .1, 0).rotation.x = PI / 2; const v = []; for (let i = 0; i <= 8; i++) v.push(new THREE.Vector2(s * .98 * (1 - i / 8) + .001, s * i * .24)); const c = voeg(new THREE.LatheGeometry(v, 24), M(0xbb2029, .9)); const p = c.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / (s * 1.92); p.setX(i, p.getX(i) + y * y * s * .9); p.setY(i, p.getY(i) - y ** 3 * s * .9); } c.geometry.computeVertexNormals(); voeg(new THREE.SphereGeometry(s * .27, 14, 12), M(0xf8f5ee, .95), s * .95, s * 1.02, 0); }
    if (n === 'bolhoed') { const m = M(0x1c1a19, .7); const o = [[0, 1], [.35, .98], [.65, .85], [.84, .6], [.9, .3], [.9, .08], [1.38, .08], [1.48, .16], [1.4, .02], [.9, 0]].map(q => new THREE.Vector2(q[0] * s, q[1] * s * 1.05)); m.side = THREE.DoubleSide; voeg(new THREE.LatheGeometry(o, 32), m); voeg(new THREE.CylinderGeometry(s * .915, s * .915, s * .2, 32, 1, true), M(0x4d3a2a, .5), 0, s * .2, 0); }
    if (n === 'kroon') { const m = M(0xffc23d, .22, .85, .15); m.side = THREE.DoubleSide; const c = voeg(new THREE.CylinderGeometry(s * .95, s * .82, s * .7, 40, 1, true), m, 0, s * .35, 0), p = c.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) + (i % 4 < 2 ? s * .32 : -s * .1)); c.geometry.computeVertexNormals(); for (let i = 0; i < 5; i++) voeg(new THREE.SphereGeometry(s * .1, 10, 8), M([0xd0233a, 0x2d7fd0, 0x37a86a][i % 3], .15, .2, .3), Math.sin(i * 1.257) * s * .9, s * .25, Math.cos(i * 1.257) * s * .9); }
    if (n === 'parel') { const m = M(0x3f6fae, .8), a = voeg(new THREE.SphereGeometry(s * 1.12, 28, 16, 0, 7, 0, 1.45), m, 0, -s * .5, -s * .12); a.scale.set(1, 1.05, 1.1); voeg(new THREE.TorusGeometry(s * 1.05, s * .14, 10, 32), M(0xe0b95a, .8), 0, -s * .28, 0).rotation.x = PI / 2; const d = voeg(new THREE.ConeGeometry(s * .32, s * 2.2, 12), M(0xe0b95a, .8), 0, -s * .5, -s * 1.35); d.rotation.x = -.2; voeg(new THREE.SphereGeometry(s * .17, 16, 14), M(0xf4f1ea, .12, .1, .25), s * 1.16, -s * 1.15, s * .1); }
  }
  return g;
}
export const garderobe = [['niets', 'Gewoon Poekie'], ['halsband', 'Halsband met belletje'], ['strik', 'Rode strik'], ['kerstmuts', 'Kerstmuts'], ['bolhoed', 'Bolhoed'], ['parel', 'Poekie met de parel'], ['kroon', 'Gouden kroon']];
