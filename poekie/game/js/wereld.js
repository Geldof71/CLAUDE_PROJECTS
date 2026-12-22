// De kamer: model uit Blender met ingebakken licht, plus boom, buitenwereld, tv en gloeiende lampen.
import * as THREE from 'three';
import { GLTFLoader } from '../lib/GLTFLoader.js';
import { laadBlokken, losBlok } from './fysica.js';

export const uitzicht = {};   // wat je door de ramen ziet, krijgt later dezelfde lucht als buiten
export const scene = new THREE.Scene();
export const wereld = { env: null, licht: null, tik: [] };
const R = (a, b) => a + Math.random() * (b - a);

export function doek(w, h, teken) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; teken(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const gloedTex = doek(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.18, 'rgba(255,240,210,.55)'); q.addColorStop(.5, 'rgba(255,220,170,.12)'); q.addColorStop(1, 'rgba(255,200,150,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
export const vlekTex = doek(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.75)'); q.addColorStop(.45, 'rgba(0,0,0,.4)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
export function gloed(x, y, z, maat, kleur, ouder = scene) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: gloedTex, color: kleur, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.position.set(x, y, z); s.scale.setScalar(maat); ouder.add(s); return s;
}

// Glanzende materialen krijgen alleen spiegeling van de omgeving, het gewone licht zit al in de lichtkaart.
const glans = { vloer: [.4, 0, .75], zwartglans: [.12, 0, 1], staal: [.32, 1, 1], goud: [.34, .85, 1], beton: [.42, 0, .8], deur: [.45, 0, .6], scherm: [.1, 0, 1], zwart: [.5, 0, .7], kast: [.55, 0, .7], wit: [.4, 0, .7], hout: [.5, 0, .6], blauw: [.3, 0, .8], rood: [.5, 0, .6] };
const alleenSpiegel = THREE.ShaderChunk.lights_fragment_maps.replace(/iblIrradiance \+= getIBLIrradiance\([^;]*;/, '');
function kamerMat(oud, lm, schaal) {
  const o = { name: oud.name, map: oud.map, color: oud.color, lightMap: lm, lightMapIntensity: schaal * Math.PI };
  let m; const g = glans[oud.name];
  if (g) {
    m = new THREE.MeshStandardMaterial({ ...o, roughness: g[0], metalness: 0, envMapIntensity: g[2] });
    if (g[1]) { m.metalness = g[1] * .6; }
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', alleenSpiegel); };
  } else m = new THREE.MeshBasicMaterial(o);
  if (['groen', 'groen2', 'plaid'].includes(oud.name)) m.side = THREE.DoubleSide;
  if (oud.name === 'gloei') m = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3, 1.3) });
  if (oud.name === 'led') m = new THREE.MeshBasicMaterial({ color: new THREE.Color(.6, 1.6, 2.2) });
  if (oud.name === 'glas') { m = new THREE.MeshStandardMaterial({ color: 0x9fc4c4, transparent: true, opacity: .3, roughness: .06, metalness: .1, depthWrite: false }); }
  if (oud.name === 'vloer') m.color.setRGB(1.2, 1.3, 1.5);
  if (m.map) m.map.anisotropy = 8;
  return m;
}

export async function laadWereld(stap) {
  const lader = new GLTFLoader(), tl = new THREE.TextureLoader();
  const tex = async n => { const t = await tl.loadAsync('assets/' + n); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; stap(); return t; };
  const [gltf, bots, info, lmS, lmM, delft, parel, probe] = await Promise.all([
    lader.loadAsync('assets/kamer.glb').then(g => (stap(), g)), fetch('assets/botsing.json').then(r => r.json()), fetch('assets/licht.json').then(r => r.json()),
    tex('licht_schil.jpg'), tex('licht_meubels.jpg'), tex('delft.jpg'), tex('parel.jpg'), new THREE.ImageLoader().loadAsync('assets/vloerlicht.png'),
  ]);
  for (const t of [lmS, lmM]) { t.channel = 1; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  delft.wrapS = delft.wrapT = parel.wrapS = THREE.RepeatWrapping; wereld.delft = delft; wereld.parel = parel;
  laadBlokken(bots);
  const cache = {};
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    let q = o; while (q && q.name !== 'schil' && q.name !== 'meubels') q = q.parent;
    const deel = q ? q.name : 'meubels', k = deel + o.material.name;
    o.material = cache[k] ||= kamerMat(o.material, deel === 'schil' ? lmS : lmM, info[deel]);
    o.matrixAutoUpdate = false; o.updateMatrix(); if (o.material.transparent) o.renderOrder = 3;
  });
  scene.add(gltf.scene);
  // lichtsterkte op de vloer, zodat Poekie donkerder wordt in een donkere hoek
  const c = document.createElement('canvas'); c.width = probe.width; c.height = probe.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(probe, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  wereld.licht = (x, y, z, uit) => {
    const u = Math.max(0, Math.min(c.width - 1.01, x / 11.3 * c.width - .5)), v = Math.max(0, Math.min(c.height - 1.01, (z + 6.7) / 8.9 * c.height - .5));
    const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j; const h = Math.min(1, Math.max(0, (y - .3) / .5));
    ['r', 'g', 'b'].forEach((kk, n) => {
      const q = (a, b) => d[(b * c.width + a) * 4 + n] / 255; const w = (q(i, j) * (1 - fu) + q(i + 1, j) * fu) * (1 - fv) + (q(i, j + 1) * (1 - fu) + q(i + 1, j + 1) * fu) * fv;
      uit[kk] = (w * w * info.vloer) * (1 - h) + h * Math.max(w * w * info.vloer, [.62, .46, .32][n]);
    });
    return uit;
  };
  buiten(); boom(); tv(); lampen();
}

function lampen() {
  for (const [x0, x1, y] of [[2.4, 3.8, 1.62], [5.2, 6.6, 1.55]]) for (let i = 0; i < 4; i++) gloed(x0 + (x1 - x0) * (i + .5) / 4, y + .055, 0, .42, 0xffb060);
  gloed(7.45, 1.93, -4.6, .75, 0xffb060); gloed(7.05, 1, -6.62, .32, 0xffb060);
  // rookglazen bol met messing kap
  const b = new THREE.Mesh(new THREE.SphereGeometry(.2, 32, 20), new THREE.MeshStandardMaterial({ color: 0x6b5a4a, transparent: true, opacity: .22, roughness: .04, metalness: .3, depthWrite: false })); b.position.set(7.45, 1.94, -4.6); b.renderOrder = 4; scene.add(b);
}

// ---------- buiten: winteravond met sneeuw
function buiten() {
  const lucht = doek(2048, 512, (g, w, h) => { w /= 2; h /= 2; g.scale(2, 2);
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#0c1630'); q.addColorStop(.55, '#26375e'); q.addColorStop(.75, '#4a5578'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 120; i++) g.fillRect(R(0, w), R(0, h * .45), 1.3, 1.3);
    for (let i = 0; i < 26; i++) {
      const x = i * 41 + R(-8, 8), b = R(34, 52), y = R(105, 135); g.fillStyle = '#131c33'; g.beginPath(); g.moveTo(x, h); g.lineTo(x, y + 22); g.lineTo(x + b / 2, y); g.lineTo(x + b, y + 22); g.lineTo(x + b, h); g.fill();
      g.strokeStyle = 'rgba(150,170,215,.55)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x - 2, y + 23); g.lineTo(x + b / 2, y); g.lineTo(x + b + 2, y + 23); g.stroke();
      for (let k = 0; k < 4; k++) if (Math.random() < .6) { g.fillStyle = Math.random() < .7 ? '#ffca70' : '#ffe6b8'; g.fillRect(x + 7 + (k % 2) * 17, y + 30 + (k >> 1) * 18, 9, 11); }
    }
    const s = g.createLinearGradient(0, 185, 0, h); s.addColorStop(0, '#8f9fc4'); s.addColorStop(1, '#c9d5ee'); g.fillStyle = s; g.fillRect(0, 188, w, h);
  });
  lucht.wrapS = THREE.RepeatWrapping; lucht.repeat.x = 2;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(17, 17, 12, 48, 1, true), new THREE.MeshBasicMaterial({ map: lucht, side: THREE.BackSide })); m.position.set(6, 2.6, -2); scene.add(m); uitzicht.m = m;
  const maan = gloed(20.5, 7, -7, 2.4, 0xbfd0ff); maan.material.map = gloedTex; uitzicht.maan = maan;
  const sneeuwgrond = new THREE.Mesh(new THREE.RingGeometry(3, 17, 40), new THREE.MeshBasicMaterial({ color: 0x8b9cc4 })); sneeuwgrond.rotation.x = -Math.PI / 2; sneeuwgrond.position.set(6, -.35, -2);
  const vorm = new THREE.Shape([[-13, -15], [23, -15], [23, 15], [-13, 15]].map(p => new THREE.Vector2(...p)));
  vorm.holes.push(new THREE.Path([[-.4, 2.45], [10.2, 2.45], [11.2, 1.2], [11.2, -1.2], [10.2, -1.7], [10.2, -6.95], [-.4, -6.95]].map(p => new THREE.Vector2(...p))));
  sneeuwgrond.geometry = new THREE.ShapeGeometry(vorm); sneeuwgrond.rotation.x = Math.PI / 2; sneeuwgrond.position.set(0, -.12, 0); sneeuwgrond.material.side = THREE.DoubleSide; scene.add(sneeuwgrond);
  // sneeuwvlokken in drie stroken buiten de ramen
  const N = 700, p = new Float32Array(N * 3), s = new Float32Array(N), stroken = [[11.5, 16, -7, 5], [0, 10, 2.8, 6.5], [4, 11, -11, -7.2]];
  for (let i = 0; i < N; i++) { const k = stroken[i % 3]; p[i * 3] = R(k[0], k[1]); p[i * 3 + 1] = R(0, 4.5); p[i * 3 + 2] = R(k[2], k[3]); s[i] = R(.35, .8); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const v = new THREE.Points(geo, new THREE.PointsMaterial({ map: gloedTex, size: .075, transparent: true, depthWrite: false, color: 0xe8f0ff })); v.frustumCulled = false; scene.add(v);
  wereld.tik.push((dt, t) => { for (let i = 0; i < N; i++) { p[i * 3 + 1] -= s[i] * dt; p[i * 3] += Math.sin(t * .8 + i) * .12 * dt; if (p[i * 3 + 1] < -.1) p[i * 3 + 1] = 4.4; } geo.attributes.position.needsUpdate = true; });
  // glas
  const gm = new THREE.MeshStandardMaterial({ color: 0x223344, transparent: true, opacity: .1, roughness: .05, depthWrite: false, side: THREE.DoubleSide });
  const ruit = (w, h, x, y, z, ry) => { const r = new THREE.Mesh(new THREE.PlaneGeometry(w, h), gm); r.position.set(x, y, z); r.rotation.y = ry; r.renderOrder = 2; scene.add(r); };
  ruit(1.6, 1.3, 7.5, 1.6, 2.43, Math.PI); ruit(1.9, 1.5, 10.23, 1.55, -4.45, -Math.PI / 2); ruit(1.1, 1.45, 7.45, 1.58, -6.93, 0); ruit(1.5, 1.6, 11.23, 1.55, 0, -Math.PI / 2); ruit(1.7, 2.2, 2.15, 1.1, 2.39, Math.PI);
}

// ---------- kerstboom: takken, lampjes, piek. Kan omvallen.
export const boomp = { x: 10.1, z: 0, groep: new THREE.Group(), zwaai: new THREE.Vector2(), zv: new THREE.Vector2(), om: 0, staat: 'staat', lampjes: [], haken: [] };
function boom() {
  const G = boomp.groep; G.position.set(boomp.x, 0, boomp.z); scene.add(G);
  boomp.blok = losBlok('boom', .16, .34, .16); boomp.blok.zet(boomp.x, 0, boomp.z);
  const tak = doek(256, 256, (g) => {
    g.lineCap = 'round'; const naald = (x, y, a, l, c) => { g.strokeStyle = c; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); };
    const twijg = (x, y, a, l) => { g.strokeStyle = '#5a4128'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); g.lineWidth = 3.4;
      for (let i = 0; i < l; i += 2.6) for (const s of [-1, 1]) { const k = i / l; naald(x + Math.cos(a) * i, y + Math.sin(a) * i, a + s * R(.55, .95), R(17, 26) * (1 - k * .45), `hsl(${R(98, 128)},${R(16, 28)}%,${R(17, 30) + k * 13}%)`); } naald(x + Math.cos(a) * l, y + Math.sin(a) * l, a, 16, '#6b7d58'); };
    for (const s of [-1, 1]) { twijg(128, 200, -Math.PI / 2 + s * .75, 88); twijg(128, 140, -Math.PI / 2 + s * .62, 74); }
    twijg(128, 252, -Math.PI / 2, 226);
  });
  const vlak = new THREE.PlaneGeometry(1, 1, 1, 3); vlak.translate(0, .5, 0); vlak.rotateX(Math.PI / 2);
  { const p = vlak.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, -.22 * p.getZ(i) ** 2 + Math.abs(p.getX(i)) * -.12); }
  const N = 520, takken = new THREE.InstancedMesh(vlak, new THREE.MeshBasicMaterial({ map: tak, alphaTest: .42, side: THREE.DoubleSide }), N), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), k = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const h = Math.pow(i / N, 1.25), y = .3 + h * 1.86, a = i * 2.39996, r = (1 - h) * .72 + .1, binnen = i % 4 === 0;
    e.set(R(.05, .3) - h * .5, a, R(-.35, .35)); q.setFromEuler(e); const l = r * (binnen ? .62 : R(.85, 1.08));
    M.compose(new THREE.Vector3(Math.sin(a) * r * .06, y, Math.cos(a) * r * .06), q, new THREE.Vector3(l * .72, l, l)); takken.setMatrixAt(i, M);
    const w = binnen ? .5 : R(.9, 1.45); takken.setColorAt(i, k.setRGB(w * .66, w * .62, w * .5));
  }
  takken.frustumCulled = false; G.add(takken);
  const hout = new THREE.MeshBasicMaterial({ color: 0x3a2616 }), stam = new THREE.Mesh(new THREE.CylinderGeometry(.014, .045, 2.25, 8), hout); stam.position.y = 1.12; G.add(stam);
  const voet = new THREE.Mesh(new THREE.CylinderGeometry(.17, .21, .16, 20), new THREE.MeshStandardMaterial({ color: 0x4a3423, roughness: .8 })); voet.position.y = .08; scene.add(voet); voet.position.x = boomp.x;
  // lampjes
  const L = 150, lp = new Float32Array(L * 3), lk = new Float32Array(L * 3), fase = [];
  for (let i = 0; i < L; i++) { const h = i / L, a = i * .93, r = (1 - h) * .74 + .05; lp.set([Math.sin(a) * r, .32 + h * 1.85 - r * .1, Math.cos(a) * r], i * 3); fase.push(R(0, 6.28)); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('color', new THREE.BufferAttribute(lk, 3));
  const lichtjes = new THREE.Points(lg, new THREE.PointsMaterial({ map: gloedTex, size: .13, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true })); lichtjes.frustumCulled = false; G.add(lichtjes);
  wereld.tik.push((dt, t) => { for (let i = 0; i < L; i++) { const w = .75 + .35 * Math.sin(t * 1.7 + fase[i]) ; lk[i * 3] = 1.5 * w; lk[i * 3 + 1] = 1.02 * w; lk[i * 3 + 2] = .48 * w; } lg.attributes.color.needsUpdate = true; });
  // piek
  const ster = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .045 : .11, a = i * Math.PI / 5; ster[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
  const st = new THREE.Mesh(new THREE.ExtrudeGeometry(ster, { depth: .02, bevelSize: .008, bevelThickness: .01, bevelSegments: 1 }), new THREE.MeshStandardMaterial({ color: 0xf0c878, metalness: .6, roughness: .35, emissive: 0xffc870, emissiveIntensity: .35 }));
  st.position.set(0, 2.33, 0); st.rotation.y = -Math.PI / 2; G.add(st); boomp.piek = st; boomp.piekGloed = gloed(0, 2.33, 0, .6, 0xffc060, G);
  // plekken voor ballen
  for (let i = 0; i < 34; i++) { const h = (i + .5) / 34, a = i * 2.4 + 1, r = (1 - h) * .74 + .1; boomp.haken.push(new THREE.Vector3(Math.sin(a) * r, .33 + h * 1.66, Math.cos(a) * r)); }
  wereld.tik.push(dt => {
    const z = boomp.zwaai, v = boomp.zv; v.x += (-z.x * 60 - v.x * 2.2) * dt; v.y += (-z.y * 60 - v.y * 2.2) * dt; z.addScaledVector(v, dt);
    if (boomp.staat === 'valt') { boomp.om = Math.min(1.36, boomp.om + dt * (.25 + boomp.om * 3.4)); if (boomp.om >= 1.36) { boomp.staat = 'ligt'; boomp.opGrond?.(); } }
    if (boomp.staat === 'op') { boomp.om = Math.max(0, boomp.om - dt * .9); if (boomp.om <= 0) { boomp.staat = 'staat'; boomp.opnieuw?.(); } }
    G.rotation.set(z.y, 0, boomp.om - z.x);
  });
}
export function schudBoom(x, z) { boomp.zv.x += x; boomp.zv.y += z; }

// ---------- televisie met vogels om te vangen
export const tele = { vogels: [], raak: 0 };
function tv() {
  const c = document.createElement('canvas'); c.width = 384; c.height = 230; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.17, .72), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.5, 1.5, 1.5) })); m.position.set(5.716, .845, -5.6); m.rotation.y = Math.PI / 2; scene.add(m);
  const gl = gloed(5.9, .85, -5.6, 1.9, 0x28405a); gl.material.opacity = .35;
  for (let i = 0; i < 4; i++) tele.vogels.push({ x: R(40, 340), y: R(40, 170), vx: R(30, 60) * (i % 2 ? 1 : -1), weg: 0, k: ['#e5502f', '#f2b632', '#3f8fd0', '#7a5bd0'][i] });
  let klok = 0;
  wereld.tik.push((dt, tijd) => {
    klok += dt; if (klok < .06) return; const d = klok; klok = 0;
    const q = g.createLinearGradient(0, 0, 0, 230); q.addColorStop(0, '#9fd3ea'); q.addColorStop(1, '#e9f3d6'); g.fillStyle = q; g.fillRect(0, 0, 384, 230);
    g.fillStyle = '#7fae62'; g.beginPath(); g.ellipse(100, 245, 210, 60, 0, 0, 7); g.fill(); g.fillStyle = '#639a54'; g.beginPath(); g.ellipse(320, 250, 190, 70, 0, 0, 7); g.fill();
    g.strokeStyle = '#6b4a2f'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 92); g.quadraticCurveTo(190, 60, 384, 105); g.stroke();
    for (const v of tele.vogels) {
      if (v.weg > 0) { v.weg -= d; v.y -= 190 * d; v.x += Math.sign(v.vx) * 220 * d; if (v.weg <= 0) { v.x = v.vx > 0 ? -20 : 404; v.y = R(40, 170); } }
      else { v.x += v.vx * d; v.y += Math.sin(tijd * 2 + v.vx) * 24 * d; if (v.x < 20) v.vx = Math.abs(v.vx); if (v.x > 364) v.vx = -Math.abs(v.vx); }
      const s = Math.sign(v.vx), f = Math.sin(tijd * (v.weg > 0 ? 34 : 13) + v.vx) * 15; g.save(); g.translate(v.x, v.y); g.scale(s, 1);
      g.fillStyle = v.k; g.beginPath(); g.ellipse(0, 0, 17, 12, 0, 0, 7); g.arc(14, -8, 9, 0, 7); g.fill(); g.beginPath(); g.moveTo(-14, 0); g.lineTo(-32, -7); g.lineTo(-30, 6); g.fill();
      g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.moveTo(-6, -2); g.lineTo(7, -2); g.lineTo(-7, -6 - f); g.fill(); g.fillStyle = '#f4a22b'; g.beginPath(); g.moveTo(22, -10); g.lineTo(32, -6); g.lineTo(22, -4); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(17, -10, 2.2, 0, 7); g.fill(); g.restore();
    }
    t.needsUpdate = true;
  });
}
export function tvTik(p) { // z op het scherm naar beeldpunt
  const x = (-5.015 - p.z) / 1.17 * 384; let b = null, bd = 120;
  for (const v of tele.vogels) if (v.weg <= 0 && Math.abs(v.x - x) < bd) { b = v; bd = Math.abs(v.x - x); }
  if (b) b.weg = 1.6; return !!b;
}

export function maakSpiegeling(renderer) {
  const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType }), cc = new THREE.CubeCamera(.05, 40, rt); cc.position.set(7.2, 1.25, -1.2); scene.add(cc);
  const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; cc.update(renderer, scene); renderer.toneMapping = tm;
  const pm = new THREE.PMREMGenerator(renderer), e = pm.fromCubemap(rt.texture).texture; scene.environment = e; wereld.env = e; scene.remove(cc);
}
