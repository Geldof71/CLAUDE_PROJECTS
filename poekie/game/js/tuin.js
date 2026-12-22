// De echte buurt: hoogtes, wegen, sloten, bomen en dakvormen uit open data, de eigen tuin met de hand nagebouwd vanaf de luchtfoto.
import * as THREE from 'three';
import { mergeGeometries } from '../utils/BufferGeometryUtils.js';
import { doek, gloed } from './wereld.js';
import { veld } from './fysica.js';
import { palen } from './speler.js';

const PI = Math.PI, V2 = (a, b) => new THREE.Vector2(a, b), kl = (v, a, b) => Math.max(a, Math.min(b, v));
let zaad = 7; const rnd = () => { zaad = (zaad * 16807) % 2147483647; return zaad / 2147483647; }, R = (a, b) => a + rnd() * (b - a);
export const blok = [], lampen = [], plek = {}, G = new THREE.Group();   // blok: vaste botsblokken, plek: interessante punten
const B = (x0, y0, z0, x1, y1, z1, s = 'ding', top) => { const k = { a: [x0, y0, z0], b: [x1, y1, z1], s, los: false }; if (top) k.top = top; blok.push(k); return k; };

// ---------- materialen: alles wat naar boven kijkt krijgt sneeuw
function winter(m, veel = 1) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;varying vec3 vWn;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wq=vec4(position,1.);vec3 nq=normal;
      #ifdef USE_INSTANCING
      wq=instanceMatrix*wq;nq=mat3(instanceMatrix)*nq;
      #endif
      vWp=(modelMatrix*wq).xyz;vWn=normalize(mat3(modelMatrix)*nq);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWp;varying vec3 vWn;
      float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float rs(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      {vec3 wn=normalize(vWn);if(!gl_FrontFacing)wn=-wn;float r=rs(vWp.xz*2.3+vWp.y)*.6+rs(vWp.xz*9.)*.4;float sn=smoothstep(.5,.72,wn.y+(r-.5)*.55)*${veel.toFixed(2)};
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.98)*(.9+.1*r),sn);}`);
  };
  m.customProgramCacheKey = () => 'winter' + veel; return m;
}
const L = (o, v) => winter(new THREE.MeshLambertMaterial(o), v);
const herhaal = (t, x = 1, y = x) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); t.anisotropy = 8; return t; };
const M = {};
function materialen() {
  const steen = doek(256, 256, (g, w) => { g.fillStyle = '#8d8078'; g.fillRect(0, 0, w, w); const h = w / 16, b = w / 5; for (let j = 0; j < 16; j++) for (let i = -1; i < 6; i++) { const l = R(-14, 14); g.fillStyle = `rgb(${122 + l | 0},${80 + l * .8 | 0},${66 + l * .7 | 0})`; g.fillRect(i * b + (j % 2 ? b / 2 : 0) + 1.5, j * h + 1.5, b - 3, h - 3); } });
  const pan = doek(512, 512, (g, w) => { const n = 4, h = w / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const l = R(.88, 1.05), q = g.createLinearGradient(i * h, 0, (i + 1) * h, 0); for (const [t, v] of [[0, .45], [.2, .95], [.5, 1], [.8, .8], [1, .4]]) { const c = Math.min(255, 235 * v * l) | 0; q.addColorStop(t, `rgb(${c},${c},${c})`); } g.fillStyle = q; g.fillRect(i * h, j * h, h, h); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(i * h, (j + 1) * h - 6, h, 6); } });
  const plank = doek(256, 256, (g, w) => { for (let i = 0; i < 8; i++) { const c = 205 + R(-22, 22) | 0; g.fillStyle = `rgb(${c},${c},${c})`; g.fillRect(i * 32, 0, 32, w); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(i * 32, 0, 3, w); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(i * 32 + R(4, 28), 0, 1.5, w); } } });
  const blad = doek(256, 256, (g, w) => { g.fillStyle = '#1d2c1b'; g.fillRect(0, 0, w, w); for (let i = 0; i < 2600; i++) { const l = R(24, 78); g.fillStyle = `rgb(${l * .72 | 0},${l * 1.12 | 0},${l * .58 | 0})`; g.beginPath(); g.ellipse(R(0, w), R(0, w), R(3, 7), R(2, 4), R(0, 3), 0, 7); g.fill(); } });
  M.steen = L({ map: herhaal(steen), vertexColors: true }); M.pan = L({ map: herhaal(pan), vertexColors: true, side: 2 }, .92); M.plank = L({ map: herhaal(plank), vertexColors: true }); M.blad = L({ map: herhaal(blad), vertexColors: true }); M.effen = L({ vertexColors: true, side: 2 }); M.kaal = L({ vertexColors: true, side: 2 }, 0); M.lak = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x8899bb });
}
// ---------- alles per materiaal op één hoop, zodat de telefoon weinig hoeft te tekenen
const hoop = {};
function leg(m, g, kleur = 0xffffff, uv) {
  g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, c = new THREE.Color(kleur), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (uv) { const p = g.attributes.position, q = g.attributes.normal, u = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const X = Math.abs(q.getX(i)), Y = Math.abs(q.getY(i)), Z = Math.abs(q.getZ(i)); u.set(Y > X && Y > Z ? [p.getX(i) / uv, p.getZ(i) / uv] : X > Z ? [p.getZ(i) / uv, p.getY(i) / uv] : [p.getX(i) / uv, p.getY(i) / uv], i * 2); } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); }
  else if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); (hoop[m] ||= []).push(g);
}
const uvM = { steen: 1.05, plank: 1.1, blad: .9 };
const doos = (m, k, x0, y0, z0, x1, y1, z1) => leg(m, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), k, uvM[m]);
const buis = (m, k, x, y0, y1, z, r, r2 = r, s = 10) => leg(m, new THREE.CylinderGeometry(r2, r, y1 - y0, s).translate(x, (y0 + y1) / 2, z), k);

// ---------- de grond
let H; const hx0 = -22, hz0 = -28, hs = .25, hn = 260, hm = 212;
const inP = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const in1 = (v, x, z) => inP(v[1][0], x, z) && !v[1].slice(1).some(h => inP(h, x, z));
function ruwHoog(D, x, z) { const f = D.veld, u = kl((x - f.x) / f.st, 0, f.n - 1.001), v = kl((z - f.z) / f.st, 0, f.n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, h = f.h, n = f.n; return (h[j * n + i] * (1 - a) + h[j * n + i + 1] * a) * (1 - b) + (h[(j + 1) * n + i] * (1 - a) + h[(j + 1) * n + i + 1] * a) * b; }
const plat = (x, z) => { const d = Math.max(-5 - x, x - 11.6, 1 - z, z - 12.4, 0); return kl(1 - d / 2.5, 0, 1); };  // terras is vlak
function maakHoogte(D) {
  const wat = D.vlak.filter(v => v[0] === 'water'), nat = new Uint8Array(hn * hm); H = new Float32Array(hn * hm);
  for (let j = 0; j < hm; j++) for (let i = 0; i < hn; i++) { const x = hx0 + i * hs, z = hz0 + j * hs; let h = ruwHoog(D, x, z); h += Math.sin(x * 1.7 + z) * .008 + Math.sin(z * 2.3 - x * .6) * .008; h *= 1 - plat(x, z); if (wat.some(w => in1(w, x, z))) { h = -.8; nat[j * hn + i] = 1; } H[j * hn + i] = h; }
  const o = H.slice(); for (let j = 1; j < hm - 1; j++) for (let i = 1; i < hn - 1; i++) { const k = j * hn + i; if (!nat[k]) H[k] = (o[k] * 2 + o[k - 1] + o[k + 1] + o[k - hn] + o[k + hn]) / 6; }
  veld.hoog = (x, z) => { const u = kl((x - hx0) / hs, 0, hn - 1.001), v = kl((z - hz0) / hs, 0, hm - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * hn + i; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + hn] * (1 - a) + H[k + hn + 1] * a) * b; };
  veld.ijs = (x, z) => { const i = Math.round((x - hx0) / hs), j = Math.round((z - hz0) / hs); return i >= 0 && j >= 0 && i < hn && j < hm && !!nat[j * hn + i]; };
}
const kleurV = { gras: '#dfe7f6', struik: '#b9c3cf', berm: '#d9e1f0', erf: '#d3dbea', grind: '#c3c6c9', tegel: '#a9a9ad', klinker: '#8d6f68', asfalt: '#5d6069', water: '#7f9cbd' };
function verf(D, x0, z0, maat, px, fijn) {
  return doek(px, px, g => {
    const s = px / maat; g.fillStyle = '#d9e1f0'; g.fillRect(0, 0, px, px); g.setTransform(s, 0, 0, s, -x0 * s, -z0 * s);
    const pad = r => { g.beginPath(); for (const h of r) h.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
    for (const k of ['erf', 'gras', 'berm', 'struik', 'grind', 'tegel', 'klinker', 'asfalt', 'water']) for (const v of D.vlak) if (v[0] === k) { pad(v[1]); g.fillStyle = kleurV[k]; g.fill('evenodd'); if (k === 'tegel' || k === 'asfalt') { g.strokeStyle = 'rgba(214,224,242,.8)'; g.lineWidth = .3; g.stroke(); } }
    if (!fijn) return;
    // steenverband op de straat en platen op het terras
    const rooster = (x0, z0, x1, z1, a, b, k, d = .012, ver) => { g.fillStyle = k; for (let x = x0; x < x1; x += a) g.fillRect(x, z0, d, z1 - z0); let r = 0; for (let z = z0; z < z1; z += b, r++) g.fillRect(x0, z, x1 - x0, d); };
    g.save(); g.beginPath(); for (const v of D.vlak) if (v[0] === 'klinker') for (const h of v[1]) h.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.clip('evenodd'); rooster(-22, -16, 42, 8, .22, .11, 'rgba(40,26,26,.35)', .02); g.restore();
    g.fillStyle = '#a7a9b0'; g.fillRect(-4.4, 2.4, 14.4, 9); rooster(-4.4, 2.4, 10, 11.4, 1, 1, 'rgba(60,64,78,.55)', .02);          // terras
    g.fillStyle = '#7c5a50'; g.beginPath(); g.moveTo(-15.6, -2.4); g.lineTo(-9, -2.4); g.lineTo(-5, -5.8); g.lineTo(.6, -6); g.lineTo(.6, 2.4); g.lineTo(-4.4, 4.2); g.lineTo(-15.6, 4.2); g.fill(); g.save(); g.clip(); rooster(-16, -6, 1, 5, .2, .1, 'rgba(30,18,18,.35)', .02); g.restore(); // oprit
    // verse sneeuw in vlekken, dun op steen
    for (let i = 0; i < 1500; i++) { const x = R(x0, x0 + maat), z = R(z0, z0 + maat), r = R(.15, .9), q = g.createRadialGradient(x, z, 0, x, z, r); q.addColorStop(0, `rgba(226,234,248,${R(.12, .45)})`); q.addColorStop(1, 'rgba(226,234,248,0)'); g.fillStyle = q; g.fillRect(x - r, z - r, r * 2, r * 2); }
    // bandensporen
    g.strokeStyle = 'rgba(72,68,80,.4)'; g.lineWidth = .2; for (const z of [-7.4, -8.9]) { g.beginPath(); g.moveTo(-22, z); g.bezierCurveTo(0, z - 1.6, 14, z + .5, 40, z + .3); g.stroke(); } for (const x of [36.2, 37.8, 39.4]) { g.beginPath(); g.moveTo(x, -28); g.lineTo(x + 1, 36); g.stroke(); }
    // zachte schaduw rond gebouwen en heggen
    for (const k of blok) if (['huis', 'schuur', 'heg', 'auto', 'muur'].includes(k.s) && k.a[1] < .5) for (let i = 0; i < 6; i++) { const d = .08 + i * .1; g.fillStyle = 'rgba(38,48,84,.09)'; g.fillRect(k.a[0] - d, k.a[2] - d, k.b[0] - k.a[0] + 2 * d, k.b[2] - k.a[2] + 2 * d); }
    for (const l of lampen) if (l.vloer) { const q = g.createRadialGradient(l.x, l.z, 0, l.x, l.z, l.vloer); q.addColorStop(0, 'rgba(255,196,112,.55)'); q.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = q; g.fillRect(l.x - l.vloer, l.z - l.vloer, l.vloer * 2, l.vloer * 2); }
  });
}
function grond(D) {
  const maat = 64, px = 2048, ding = doek(256, 256, (g, w) => { const d = g.createImageData(w, w); for (let i = 0; i < w * w; i++) { const v = 226 + R(-18, 18) + (rnd() < .01 ? 29 : 0); d.data.set([v, v, v, 255], i * 4); } g.putImageData(d, 0, 0); }); ding.colorSpace = THREE.NoColorSpace; herhaal(ding);
  const g = new THREE.PlaneGeometry(maat, maat, 160, 160).rotateX(-PI / 2).translate(-22 + maat / 2, 0, -28 + maat / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getZ(i) < hz0 + (hm - 1) * hs ? veld.hoog(p.getX(i), p.getZ(i)) : ruwHoog(D, p.getX(i), p.getZ(i))); g.computeVertexNormals();
  const m = new THREE.MeshLambertMaterial({ map: verf(D, -22, -28, maat, px, true) }); m.map.anisotropy = 8;
  m.onBeforeCompile = s => { s.uniforms.fijn = { value: ding }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vXz;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvXz=position.xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vXz;uniform sampler2D fijn;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=texture2D(fijn,vXz*.9).r*texture2D(fijn,vXz*.17).r*1.28;'); };
  const a = new THREE.Mesh(g, m); a.receiveShadow = true; G.add(a);
  const w = new THREE.PlaneGeometry(190, 190, 48, 48).rotateX(-PI / 2).translate(12, 0, -2), q = w.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), bin = x > -20 && x < 40 && z > -26 && z < 34; q.setY(i, ruwHoog(D, x, z) - (bin ? 1.6 : .06)); } w.computeVertexNormals();
  G.add(new THREE.Mesh(w, new THREE.MeshLambertMaterial({ map: verf(D, -83, -97, 190, 1024, false) })));
  // ijs op de sloot
  const ijsT = doek(512, 512, (g, w) => { g.fillStyle = '#8fb0cf'; g.fillRect(0, 0, w, w); g.strokeStyle = 'rgba(240,248,255,.5)'; for (let i = 0; i < 46; i++) { g.lineWidth = R(.5, 2); g.beginPath(); let x = R(0, w), y = R(0, w); g.moveTo(x, y); for (let k = 0; k < 5; k++) g.lineTo(x += R(-60, 60), y += R(-60, 60)); g.stroke(); } }); herhaal(ijsT, .2);
  M.ijs = new THREE.MeshPhongMaterial({ map: ijsT, shininess: 120, specular: 0xbcd0f0 });
  for (const v of D.vlak) if (v[0] === 'water') { const s = new THREE.Shape(v[1][0].map(q => V2(q[0], -q[1]))), o = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-PI / 2), M.ijs); const na = v[1][0].some(q => q[0] > -22 && q[0] < 41 && q[1] > -28); o.position.y = na ? -.77 : -.45; o.receiveShadow = true; G.add(o); }
}

// ---------- gebouwen
const nrm = r => { const n = new THREE.Vector3(); for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; n.x += (a[1] - b[1]) * (a[2] + b[2]); n.y += (a[2] - b[2]) * (a[0] + b[0]); n.z += (a[0] - b[0]) * (a[1] + b[1]); } return n.normalize(); };
function vlak(m, k, r, maat, buiten) { // veelhoek in de ruimte met rechte textuur in meters
  const n = nrm(r[0]); if (n.lengthSq() < .5) return; const u = Math.abs(n.y) > .98 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(-n.z, 0, n.x).normalize(), v = new THREE.Vector3().crossVectors(n, u), o = new THREE.Vector3(...r[0][0]), t = new THREE.Vector3(), naar = p => { t.set(...p); return V2(t.dot(u), t.dot(v)); };
  const c = r.map(h => h.map(naar)), f = THREE.ShapeUtils.triangulateShape(c[0], c.slice(1)), P = r.flat(), Q = c.flat(), pos = [], uv = [], no = [], dir = buiten && n.dot(buiten) < 0 ? -1 : 1; for (const d of f) for (const i of d) { pos.push(...P[i]); uv.push(Q[i].x / maat, Q[i].y / maat); no.push(n.x * dir, n.y * dir, n.z * dir); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); leg(m, g, k);
}
const op3 = new THREE.Vector3(0, 1, 0);
const raamT = [0, 1, 2].map(s => doek(128, 128, (g, w) => { const q = g.createLinearGradient(0, 0, 0, w); q.addColorStop(0, ['#ffd79a', '#ffc277', '#ffe3b5'][s]); q.addColorStop(1, ['#e08c3c', '#c9742c', '#e8a55a'][s]); g.fillStyle = q; g.fillRect(0, 0, w, w); g.fillStyle = 'rgba(120,62,24,.5)'; if (s === 1) { g.fillRect(0, 0, 26, w); g.fillRect(102, 0, 26, w); } else { g.fillRect(18, 84, 92, 44); g.beginPath(); g.arc(94, 62, 13, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,246,220,.9)'; g.beginPath(); g.arc(44, 40, 7, 0, 7); g.fill(); }));
const ramen = [[], [], []];
export function raam(x, y, z, w, h, ry, s = 0, kozijn = 0xf3f1ea, spijl = 1) { // glas met kozijn, ry is de kijkrichting van de gevel
  const zet = g => g.rotateY(ry).translate(x, y, z); ramen[s].push(zet(new THREE.PlaneGeometry(w, h).translate(0, 0, .03))); const lat = (a, b, c, d) => leg('kaal', zet(new THREE.BoxGeometry(c, d, .09).translate(a, b, .035)), kozijn); lat(-w / 2, 0, .07, h + .07); lat(w / 2, 0, .07, h + .07); lat(0, h / 2, w, .07); lat(0, -h / 2, w + .14, .08); for (let i = 1; i <= spijl; i++) lat(-w / 2 + w * i / (spijl + 1), 0, .05, h);
}
function gebouwen(D) {
  D.huis.forEach((h, i) => {
    const eigen = Math.hypot(h.c[0] - 5, h.c[2]) < 5, schuur = Math.hypot(h.c[0] + 9.3, h.c[2] - 7.4) < 3, c = new THREE.Vector3(...h.c); if (eigen) h.eigen = true; if (schuur) h.schuur = true;
    const mk = eigen ? 'steen' : schuur ? 'plank' : ['steen', 'steen', 'plank'][i % 3], kl1 = eigen ? 0xffffff : schuur ? 0x3b3f48 : [0xc9b8ae, 0xe6cfc0, 0x4a4d57][i % 3], dk = eigen ? 0xd9582c : [0x4d525e, 0x5c5450, 0x3f4450][i % 3];
    for (const r of h.d) { const n = nrm(r[0]); vlak(Math.abs(n.y) > .97 ? 'effen' : 'pan', Math.abs(n.y) > .97 ? 0x565a66 : dk, r, 1.2, op3); }
    for (const r of h.m) { const m = r[0].reduce((a, p) => a.add(new THREE.Vector3(...p)), new THREE.Vector3()).divideScalar(r[0].length).sub(c); vlak(mk, kl1, r, uvM[mk], m); 
      if (eigen || schuur) continue; const xs = r[0], l = xs.map((p, k) => [p, xs[(k + 1) % xs.length]]).sort((a, b) => Math.hypot(b[0][0] - b[1][0], b[0][2] - b[1][2]) - Math.hypot(a[0][0] - a[1][0], a[0][2] - a[1][2]))[0], len = Math.hypot(l[0][0] - l[1][0], l[0][2] - l[1][2]), top = Math.min(...xs.map(p => p[1]).filter(y => y > 1.5)), n = nrm(r[0]); if (n.dot(m) < 0) n.negate(); if (len < 3 || top < 2.4) continue;
      const k = Math.min(4, len / 3 | 0); for (let q = 0; q < k; q++) if (rnd() < .62) { const t = (q + .5) / k, x = l[0][0] + (l[1][0] - l[0][0]) * t, z = l[0][2] + (l[1][2] - l[0][2]) * t; raam(x + n.x * .02, 1.45 + ruwHoog(D, x, z), z + n.z * .02, R(1, 1.7), 1.25, Math.atan2(n.x, n.z), rnd() * 3 | 0); } }
    if (!eigen && !schuur) { const t = h.d.flatMap(r => r[0]).sort((a, b) => b[1] - a[1])[0]; doos('steen', 0xb09a90, t[0] - .3, t[1] - .6, t[2] - .3, t[0] + .3, t[1] + .7, t[2] + .3); }
    if (eigen || schuur) { const vl = h.d.map(r => ({ r: r[0].map(p => [p[0], p[2]]), n: nrm(r[0]), p: r[0][0] })), x0 = Math.min(...vl.flatMap(v => v.r.map(p => p[0]))), x1 = Math.max(...vl.flatMap(v => v.r.map(p => p[0]))), z0 = Math.min(...vl.flatMap(v => v.r.map(p => p[1]))), z1 = Math.max(...vl.flatMap(v => v.r.map(p => p[1]))), st = .1, n = Math.ceil((x1 - x0) / st) + 1, m = Math.ceil((z1 - z0) / st) + 1, t = new Float32Array(n * m).fill(-9);
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const x = kl(x0 + i * st, x0 + .06, x1 - .06), z = kl(z0 + j * st, z0 + .09, z1 - .09); for (const v of vl) if (inP(v.r, x, z)) { const y = v.p[1] - (v.n.x * (x - v.p[0]) + v.n.z * (z - v.p[2])) / v.n.y; if (y > t[j * n + i]) t[j * n + i] = y; } }
      const hoog = (x, z) => { const u = kl((x - x0) / st, 0, n - 1.001), v = kl((z - z0) / st, 0, m - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * n + i, q = [t[k], t[k + 1], t[k + n], t[k + n + 1]], lo = Math.min(...q); return lo < -5 || Math.max(...q) - lo > .6 ? q[(a > .5 ? 1 : 0) + (b > .5 ? 2 : 0)] : (q[0] * (1 - a) + q[1] * a) * (1 - b) + (q[2] * (1 - a) + q[3] * a) * b; };
      const top = Math.max(...t); plek[eigen ? 'dak' : 'schuurdak'] = { hoog, x0, x1, z0, z1, top }; B(x0, 2, z0, x1, top, z1, 'dak', hoog); }
  });
}

// ---------- groen
export function heg(x0, z0, x1, z1, h, dik = .7, kleur = 0xffffff, gat) { // langs een lijn, in rechte stukken
  const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / .8)), ry = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; if (gat !== undefined && Math.abs(t * l - gat) < .45) continue; const y = veld.hoog(x, z), g = new THREE.BoxGeometry(dik, h, l / n + .06, 3, 4, 3), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const a = p.getX(k), b = p.getY(k), c = p.getZ(k), f = Math.sin(a * 9 + (i * .8 + c) * 7 + b * 5) * .035 + Math.sin((i * .8 + c) * 3.1 + b * 11) * .03; p.setXYZ(k, a * (1 + f * 1.6), b + (b > 0 ? f * 1.2 : 0), c); } g.computeVertexNormals(); leg('blad', g.rotateY(ry).translate(x, y + h / 2 - .03, z), kleur, .9);
    const bx = Math.abs(Math.sin(ry)) * l / n / 2 + Math.abs(Math.cos(ry)) * dik / 2, bz = Math.abs(Math.cos(ry)) * l / n / 2 + Math.abs(Math.sin(ry)) * dik / 2; B(x - bx, y - .3, z - bz, x + bx, y + h, z + bz, 'heg'); }
}
function kaleBoom(h, dikte, diep, zd, zijden = 5) { // vertakt
  zaad = zd; const d = [], q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  const tak = (p, r, l, dik, n) => { const e = p.clone().addScaledVector(r, l), g = new THREE.CylinderGeometry(dik * .66, dik, l, n > 2 ? zijden + 2 : zijden === 5 ? 4 : 3, 1, true).toNonIndexed(); g.translate(0, l / 2, 0); g.applyQuaternion(q.setFromUnitVectors(Y, r)); g.translate(p.x, p.y, p.z); d.push(g); if (!n) return; const k = n > 3 ? 4 : 3; for (let i = 0; i < k; i++) { const a = i / k * 2 * PI + R(-.5, .5), s = R(.4, .75), v = new THREE.Vector3(Math.sin(a) * s, 0, Math.cos(a) * s).addScaledVector(r, 1).normalize(); v.y = Math.max(v.y, -.05); tak(p.clone().addScaledVector(r, l * R(.72, 1)), v.normalize(), l * R(.6, .8), dik * .6, n - 1); } };
  tak(new THREE.Vector3(), new THREE.Vector3(.02, 1, .01).normalize(), h * .32, dikte, diep); const g = mergeGeometries(d), n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(0).map((_, i) => [.17, .13, .11][i % 3]), 3)); return g;
}
function bomen(D) {
  const soort = [kaleBoom(9, .2, 4, 11), kaleBoom(7, .15, 4, 23), kaleBoom(4.2, .09, 3, 37)], per = [[], [], []], O = new THREE.Object3D();
  const vrij = (x, z) => x > -17 && x < 36 && z > -25 && z < 20; D.boom.forEach((b, i) => { if (!vrij(...b)) per[i % 2].push([b[0], b[1], R(.85, 1.35)]); });
  zaad = 99; for (const v of D.vlak) if (v[0] === 'struik') { const r = v[1][0], xs = r.map(p => p[0]), zs = r.map(p => p[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...zs), d = Math.max(...zs), n = Math.min(26, (b - a) * (d - c) / 22 | 0); for (let i = 0; i < n; i++) { const x = R(a, b), z = R(c, d); if (inP(r, x, z) && !vrij(x, z)) per[2].push([x, z, R(.7, 1.5)]); } }
  for (const [x, z, s, k] of [[12.8, -14.2, 1.15, 0], [27, -15.5, .9, 1], [5, -17.5, .9, 2], [23.5, -13.2, .8, 2], [31.9, 9.4, 1, 0], [15, 13.6, .85, 1], [1.8, 13.5, .7, 2]]) { per[k].push([x, z, s]); const r = [.2, .15, .09][k] * s; B(x - r, -1, z - r, x + r, 9 * .3, z + r, 'stam'); }
  soort.forEach((g, k) => { const m = new THREE.InstancedMesh(g, M.effen, per[k].length); per[k].forEach(([x, z, s], i) => { O.position.set(x, (x > -20 && x < 40 && z > -26 && z < 22 ? veld.hoog(x, z) : ruwHoog(D, x, z)) - .05, z); O.rotation.y = i * 2.4; O.scale.setScalar(s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.castShadow = true; m.frustumCulled = false; G.add(m); });
}

// ---------- voertuigen
function auto(x, z, ry, kleur, nr) {
  const y = veld.hoog(x, z), zet = g => g.rotateY(ry).translate(x, y, z), S = new THREE.Shape(); [[-2.1, .3], [-2.13, .62], [-2, .86], [-1.1, .98], [1.9, 1.0], [2.08, .9], [2.12, .4], [2.05, .28]].forEach((p, i) => i ? S.lineTo(...p) : S.moveTo(...p));
  const lijf = new THREE.ExtrudeGeometry(S, { depth: 1.56, bevelSize: .09, bevelThickness: .1, bevelSegments: 3 }).translate(0, 0, -.78).rotateY(PI / 2); leg('lak', zet(lijf), kleur);
  const K = new THREE.Shape(); [[-1.25, .95], [-.55, 1.42], [1.25, 1.45], [1.88, .97]].forEach((p, i) => i ? K.lineTo(...p) : K.moveTo(...p)); leg('lak', zet(new THREE.ExtrudeGeometry(K, { depth: 1.28, bevelSize: .05, bevelThickness: .08, bevelSegments: 2 }).translate(0, 0, -.64).rotateY(PI / 2)), 0x10141c);
  leg('effen', zet(new THREE.BoxGeometry(1.24, .05, 1.74).translate(0, 1.49, -.36)), kleur); for (const a of [-1.35, 1.35]) for (const s of [-1, 1]) { leg('kaal', zet(new THREE.CylinderGeometry(.33, .33, .22, 18).rotateZ(PI / 2).translate(s * .8, .33, -a)), 0x15161a); leg('kaal', zet(new THREE.CylinderGeometry(.2, .2, .24, 12).rotateZ(PI / 2).translate(s * .8, .33, -a)), 0x9aa0ab); }
  for (const s of [-1, 1]) { leg('kaal', zet(new THREE.BoxGeometry(.36, .13, .06).translate(s * .55, .74, 2.18)), 0xe9eef8); leg('kaal', zet(new THREE.BoxGeometry(.34, .14, .06).translate(s * .58, .8, -2.18)), 0x8c1c1c); } leg('kaal', zet(new THREE.BoxGeometry(.5, .11, .03).translate(0, .52, -2.22)), 0xe6b31e);
  const c = Math.cos(ry) > 0 ? 1 : -1; B(x - .86, y, z - 2.2, x + .86, y + 1.0, z + 2.2, 'auto'); const a = z - c * 1.2, b = z + c * .5; B(x - .66, y + .9, Math.min(a, b), x + .66, y + 1.53, Math.max(a, b), 'auto'); (plek.motorkap ||= []).push({ x, y: y + 1.0, z: z + c * 1.55, nr });
}
function eigenErf() {
  const h0 = (x, z) => veld.hoog(x, z);
  // gevels: botsing, ramen, erker, deuren
  B(.6, -1, -6.25, 10.16, 3.5, 2.47, 'huis'); B(-2.5, -1, -1.75, .6, 3.24, 2.47, 'huis'); B(-14.3, -1, 4.35, -4.35, 2.6, 10.5, 'schuur');
  doos('kaal', 0xf3f1ea, -.32, .0, 2.36, .62, .01, 2.4);
  for (const [a, b] of [[2.36, .0]]) { raam(2.15, 1.12, 2.5, 1.62, 2.1, 0, 2, 0xf3f1ea, 1); raam(7.5, 1.6, 2.5, 1.6, 1.3, 0, 0); raam(5, 1.6, 2.5, 1, 1.3, 0, 1); raam(10.19, 1.55, -4.45, 1.9, 1.5, PI / 2, 0); raam(7.45, 1.58, -6.28, 1.1, 1.4, PI, 1); raam(3.6, 1.58, -6.28, 1.2, 1.4, PI, 0); raam(10.19, 4.55, -.9, 1.3, 1.3, PI / 2, 1); raam(10.19, 4.55, .95, .9, 1.2, PI / 2, 1); raam(-2.53, 1.5, .4, 1.1, 1.1, -PI / 2, 2); }
  // erker met plat dakje
  doos('steen', 0xffffff, 10.1, -.4, -1.55, 11.2, .72, 1.1); doos('kaal', 0xf3f1ea, 10.1, 2.4, -1.75, 11.42, 2.62, 1.3); doos('effen', 0x565a66, 10.1, 2.62, -1.7, 11.36, 2.66, 1.25); raam(11.2, 1.55, -.22, 2.5, 1.6, PI / 2, 0, 0xf3f1ea, 2); raam(10.65, 1.55, 1.1, .95, 1.6, 0, 0, 0xf3f1ea, 0); raam(10.65, 1.55, -1.55, .95, 1.6, PI, 0, 0xf3f1ea, 0); B(10.1, -.5, -1.75, 11.42, 2.66, 1.3, 'huis');
  // kattenluik
  doos('kaal', 0xf3f1ea, 1.58, .03, 2.45, 1.92, .37, 2.56); leg('kaal', new THREE.PlaneGeometry(.22, .24).translate(1.75, .2, 2.565), 0x59636b);
  // windveren, goten, regenpijpen
  doos('kaal', 0xf3f1ea, .5, 3.36, 2.45, 10.3, 3.5, 2.62); doos('kaal', 0xf3f1ea, .5, 3.5, -6.42, 10.3, 3.62, -6.26); doos('kaal', 0xf3f1ea, -2.6, 3.12, -1.85, .6, 3.27, -1.72); doos('kaal', 0xf3f1ea, -2.6, 3.12, 2.44, .6, 3.27, 2.57); doos('kaal', 0xf3f1ea, -2.6, 3.12, -1.8, -2.48, 3.27, 2.55);
  const pijp = (x, z, y1, op, hoek) => { buis('kaal', 0x9aa3ad, x, 0, y1, z, .045); for (let y = .5; y < y1; y += .9) buis('kaal', 0x7d8792, x, y, y + .06, z, .06); palen.push({ x, z, r: .045, y0: 0, top: y1 - .1, op, hoek, naam: 'pijp' }); }; pijp(-1.6, 2.56, 3.2, [-1.6, 3.24, 2.2], 0); pijp(-6.2, 4.24, 2.7, null, PI);
  // zonnepanelen op de dakkapel en een schoorsteen
  for (let i = 0; i < 5; i++) { leg('lak', new THREE.BoxGeometry(1.5, .05, 1.0).rotateX(.2).translate(1.7 + i * 1.62, 5.99, -3), 0x141c33); } const D = plek.dak; doos('steen', 0xffffff, 8.7, 5.6, -.15, 9.3, 7.7, .55); doos('kaal', 0x8b8f98, 8.62, 7.7, -.23, 9.38, 7.8, .63); buis('kaal', 0xb5603c, 9, 7.8, 8.1, .2, .13, .11); B(8.7, 5, -.15, 9.3, 7.8, .55, 'schoorsteen'); plek.schoorsteen = [9, 8.1, .2];
  // zwembad met zeil en laagje ijs
  doos('kaal', 0x8b8f98, -.4, -.06, 7.35, 7.1, .1, 7.6); doos('kaal', 0x8b8f98, -.4, -.06, 10.6, 7.1, .1, 10.85); doos('kaal', 0x8b8f98, -.4, -.06, 7.35, -.15, .1, 10.85); doos('kaal', 0x8b8f98, 6.85, -.06, 7.35, 7.1, .1, 10.85); const z = new THREE.Mesh(new THREE.PlaneGeometry(7.1, 3.1).rotateX(-PI / 2), M.ijs); z.position.set(3.35, .085, 9.1); z.receiveShadow = true; G.add(z); B(-.4, -.5, 7.35, 7.1, .1, 10.85, 'ijs'); plek.bad = [3.35, .1, 9.1];
  // tuintafel met stoelen en loungeset
  const hout = 0x8a6a4c; doos('plank', hout, -1.7, .7, 3.5, .9, .75, 4.4); for (const x of [-1.55, .75]) for (const q of [3.6, 4.3]) doos('plank', hout, x - .04, 0, q - .04, x + .04, .7, q + .04); B(-1.7, .66, 3.5, .9, .75, 4.4, 'tafel2'); for (const x of [-1.1, -.1]) for (const s of [-1, 1]) { const q = 3.95 + s * .85; if (s < 0) continue; doos('plank', 0x5a5f6a, x - .22, .42, q - .22, x + .22, .46, q + .22); doos('plank', 0x5a5f6a, x - .22, .46, q + .18, x + .22, .92, q + .22); for (const a of [-.19, .19]) for (const b of [-.19, .19]) doos('kaal', 0x33363d, x + a - .015, 0, q + b - .015, x + a + .015, .42, q + b + .015); B(x - .22, .38, q - .22, x + .22, .46, q + .22, 'stoel'); B(x - .22, .46, q + .18, x + .22, .92, q + .22, 'rug'); }
  doos('plank', 0x6d6259, 5.6, 0, 5.3, 7.4, .34, 6.1); doos('effen', 0x59606d, 5.62, .34, 5.32, 7.38, .46, 6.08); B(5.6, 0, 5.3, 7.4, .46, 6.1, 'bank2'); doos('plank', 0x6d6259, 5.6, 0, 6.1, 7.4, .8, 6.2); B(5.6, 0, 6.1, 7.4, .8, 6.2, 'rug');
  // vuurkorf
  buis('kaal', 0x24262b, 6.4, .0, .36, 4.2, .2, .3, 14); B(6.16, 0, 3.96, 6.64, .36, 4.44, 'vuur'); plek.vuur = [6.4, .42, 4.2];
  for (const [x, q] of [[9.4, 3.1], [9.4, 4.9], [-4.0, 11], [-4.1, 6.9]]) { buis('kaal', 0x3b3f48, x, 0, .42, q, .17, .22, 14); const b = new THREE.IcosahedronGeometry(.3, 2), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const f = 1 + Math.sin(p.getX(i) * 30 + p.getY(i) * 22) * .06; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } leg('blad', b.translate(x, .66, q), 0xffffff, .6); B(x - .2, 0, q - .2, x + .2, .9, q + .2, 'pot'); }
  // trampoline
  const tx = 15, tz = 9.3, ty = h0(tx, tz); leg('kaal', new THREE.TorusGeometry(1.8, .05, 8, 48).rotateX(PI / 2).translate(tx, ty + .74, tz), 0x9aa3ad); leg('kaal', new THREE.RingGeometry(1.5, 1.8, 48).rotateX(-PI / 2).translate(tx, ty + .76, tz), 0x2c5f8a); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; buis('kaal', 0x9aa3ad, tx + Math.sin(a) * 1.75, ty - .1, ty + .74, tz + Math.cos(a) * 1.75, .03); }
  const mat = plek.mat = new THREE.Mesh(new THREE.CircleGeometry(1.52, 40).rotateX(-PI / 2), new THREE.MeshLambertMaterial({ color: 0x20242c, side: 2 })); mat.position.set(tx, ty + .74, tz); mat.receiveShadow = true; G.add(mat); for (const [a, b] of [[1.75, .75], [1.3, 1.3], [.75, 1.75]]) B(tx - a, ty + .6, tz - b, tx + a, ty + .75, tz + b, 'tramp'); plek.tramp = [tx, ty + .75, tz];
  // heggen, precies langs de straat
  heg(10.4, -5.7, 12.9, -2.95, 1.25, .8); heg(12.9, -2.9, 29.6, -1.75, 1.25, .85, 0xffffff, 8.4); heg(29.6, -1.75, 32.9, 1, 1.25, .85); heg(32.9, 1, 33, 7.4, 1.25, .85); heg(-3.9, 11.75, 14, 11.95, 1.55, .6, 0xf2e2c2, 15.6); heg(10.5, 6.3, 10.5, 11.4, .55, .8, 0xd9f0a0); heg(18.4, 7.7, 26.6, 7.8, .85, .5, 0xe0b893); heg(18.3, 8.1, 18.3, 11.3, .85, .5, 0xe0b893);
  // schutting tussen oprit en terras, met een openstaand poortje
  for (const [a, b] of [[-4.4, -2.5]]) { doos('plank', 0x6d6259, a, 0, 2.42, a + .55, 1.75, 2.5); } doos('plank', 0x6d6259, -4.45, 0, 2.42, -4.37, 1.75, 3.05); B(-4.45, 0, 2.4, -3.85, 1.75, 2.5, 'schut'); B(-4.45, 0, 2.4, -4.37, 1.75, 3.05, 'schut'); buis('kaal', 0x3b3f48, -4.41, 0, 1.9, 4.28, .05); leg('plank', new THREE.BoxGeometry(1.05, 1.6, .05).rotateY(.5).translate(-4.9, .85, 3.3), 0x6d6259, 1.1);
  // houtstapel tegen de schuur: opstapje naar het schuurdak
  for (let r = 0; r < 6; r++) for (let i = 0; i < 9 - (r > 3 ? 4 : 0); i++) leg('effen', new THREE.CylinderGeometry(.09, .09, .5, 7).rotateZ(PI / 2).translate(-4.05, .1 + r * .17, 8.2 + i * .185 + (r % 2) * .05), [0x7a5638, 0x8f6a45, 0x65462e][(i + r) % 3]); B(-4.3, 0, 8.1, -3.8, .78, 9.9, 'hout'); B(-4.3, .78, 8.1, -3.8, 1.12, 9, 'hout'); doos('plank', 0x6d6259, -4.36, 1.95, 7.6, -3.7, 2.0, 9.6); B(-4.36, 1.9, 7.6, -3.7, 2.0, 9.6, 'afdak');
  // schuurramen en deur
  raam(-4.32, 1.3, 5.6, .9, 1.1, PI / 2, 1, 0x20242c); doos('plank', 0x8a6a4c, -9.6, 0, 4.24, -7.4, 2.2, 4.32); raam(-12, 1.3, 4.32, 1, 1, PI, 2, 0x20242c);
  // auto's op de oprit
  auto(-13.6, 0, PI, 0xe9edf4, 0); auto(-11.2, .3, PI, 0xdfe4ec, 1); auto(-6, -.8, PI, 0x222b45, 2);
  // muurtje aan de straat en de brievenbus
  doos('steen', 0xffffff, -4.6, -.2, -6.15, .5, .55, -5.9); B(-4.6, -.2, -6.15, .5, .55, -5.9, 'muurtje'); buis('kaal', 0x3b3f48, -5.6, 0, 1.0, -5.4, .03); doos('kaal', 0x9c2f2a, -5.8, .95, -5.6, -5.4, 1.25, -5.2); B(-5.8, .95, -5.6, -5.4, 1.25, -5.2, 'bus');
}
function straat() {
  // lantaarns
  for (const [x, z] of [[15.2, -4.4], [-14, -4.6], [35.2, -3], [-1.5, -11.9]]) { const y = veld.hoog(x, z); buis('kaal', 0x4a505c, x, y, y + 4.4, z, .06, .04); leg('kaal', new THREE.CylinderGeometry(.24, .1, .1, 12).translate(x, y + 4.4, z), 0x4a505c); gloed(x, y + 4.28, z, 1.5, 0xffc070, G); gloed(x, y + 4.28, z, .35, 0xfff0d0, G); lampen.push({ x, y: y + 2, z, kleur: [.62, .42, .2], bereik: 6, vloer: 5, echt: [x, y + 4, z] }); B(x - .06, y, z - .06, x + .06, y + 4.4, z + .06, 'paal'); }
  // overkant: hek, heg, zonnepanelen op het schuurtje, bankje bij de sloot
  heg(1, -12.4, 13.5, -12.3, 1, .7, 0xffffff, 6); heg(20.5, -11.6, 33.4, -12.6, 1.1, .7, 0xe0b893, 5); doos('plank', 0x59483a, -14.8, -.3, -19.5, -8.3, 2.2, -12.9); doos('effen', 0x454a55, -15, 2.2, -19.7, -8.1, 2.3, -12.7); B(-15, -.3, -19.7, -8.1, 2.3, -12.7, 'schuur'); for (let i = 0; i < 5; i++) leg('lak', new THREE.BoxGeometry(1.9, .05, 1.1).rotateX(.25).translate(-9.5, 2.55, -18.8 + i * 1.3), 0x141c33);
  { const x = 12, z = -19.5, y = veld.hoog(x, z); doos('plank', 0x8a6a4c, x - .8, y + .4, z - .2, x + .8, y + .46, z + .2); doos('plank', 0x8a6a4c, x - .8, y + .6, z - .24, x + .8, y + .85, z - .2); for (const a of [-.65, .65]) doos('kaal', 0x3b3f48, x + a - .03, y - .1, z - .18, x + a + .03, y + .4, z + .18); B(x - .8, y + .36, z - .24, x + .8, y + .46, z + .2, 'bank2'); plek.bankje = [x, y + .46, z]; }
  // garage en caravan van de buren
  doos('steen', 0xe6cfc0, -16, -.3, 12.7, -5.2, 2.3, 18.5); for (const s of [-1, 1]) leg('pan', new THREE.BoxGeometry(11.2, .08, 3.3).rotateX(s * .42).translate(-10.6, 2.95, 15.6 + s * 1.5), 0x4d525e, 1.2); B(-16, -.3, 12.7, -5.2, 3.5, 18.5, 'schuur'); raam(-5.17, 1.25, 15.6, 2.4, 1.9, PI / 2, 1, 0xf3f1ea, 3);
  leg('lak', new THREE.BoxGeometry(4.4, 2.0, 2.1).translate(.4, 1.55, 16.3), 0xf0f2f6); raam(.4, 1.8, 15.23, 1.1, .6, PI, 0, 0x33363d, 0); raam(2.63, 1.8, 16.3, 1.3, .6, PI / 2, 0, 0x33363d, 0); for (const s of [-1, 1]) leg('kaal', new THREE.CylinderGeometry(.3, .3, .2, 14).rotateX(PI / 2).translate(.4, .4, 16.3 + s * .95), 0x15161a); B(-1.8, .5, 15.25, 2.6, 2.55, 17.35, 'auto');
  heg(16.5, 18.9, 33.2, 18.9, 1.3, .8, 0xe08a62); heg(5.5, 18.9, 16.5, 18.9, 1.1, .7); heg(-4, 18.9, 5.5, 18.9, 1.1, .7);
}
// kerstlichtjes langs goten, heg en erker
function gras() { // sprietjes die boven de sneeuw uitsteken
  const b = new THREE.BufferGeometry(), p = [], n = []; for (let i = 0; i < 6; i++) { const a = i * 1.05, s = .0045, h = .032 + (i % 3) * .013, x = Math.sin(a) * .02, z = Math.cos(a) * .02, e = .02; p.push(x - s, 0, z, x + s, 0, z, x + Math.sin(a) * e, h, z + Math.cos(a) * e); for (let k = 0; k < 3; k++) n.push(0, 1, 0); } b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  const N = 2600, m = new THREE.InstancedMesh(b, new THREE.MeshLambertMaterial({ color: 0x66724e, side: 2 }), N), O = new THREE.Object3D(); let i = 0, w = 0; while (i < N && w++ < 40000) { const x = R(10.8, 32.4), z = R(-2, 11), v = Math.sin(x * 1.3 + z * .7) + Math.sin(z * 2.1 - x * .6) + R(-.6, .6); if (v < .5 || blok.some(k => k.s === 'heg' && x > k.a[0] - .05 && x < k.b[0] + .05 && z > k.a[2] - .05 && z < k.b[2] + .05)) continue; O.position.set(x, veld.hoog(x, z) - .008, z); O.rotation.y = R(0, 7); O.scale.setScalar(R(.6, 1.3)); O.updateMatrix(); m.setMatrixAt(i++, O.matrix); } m.count = i; m.receiveShadow = true; G.add(m);
}
function lichtjes() {
  const p = [], c = [], kl4 = [[1, .55, .2], [1, .75, .4], [1, .3, .22], [.45, .8, 1]], lijn = (a, b, zak, n, bont) => { for (let i = 0; i <= n; i++) { const t = i / n; p.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.abs(Math.sin(t * PI * zak)) * .12, a[2] + (b[2] - a[2]) * t); c.push(...(bont ? kl4[i % 4] : kl4[1])); } };
  lijn([.5, 3.4, 2.66], [10.3, 3.4, 2.66], 6, 66); lijn([.5, 3.5, -6.46], [10.3, 3.5, -6.46], 6, 60); lijn([10.22, 3.55, 2.5], [10.22, 6.85, .24], 0, 26); lijn([10.22, 6.85, .24], [10.22, 5.9, -.5], 0, 8); lijn([11.46, 2.5, -1.75], [11.46, 2.5, 1.3], 3, 20, true); lijn([-4.3, 2.75, 4.3], [-14.3, 2.75, 4.3], 5, 56, true); lijn([12.9, 1.35, -2.9], [29.6, 1.55, -1.75], 9, 90, true); lijn([-4.4, 2.6, 5], [-2.5, 3.1, 2.6], 1, 18, true);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const t = doek(32, 32, q => { const r = q.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(.25, 'rgba(255,255,255,.8)'); r.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = r; q.fillRect(0, 0, 32, 32); });
  const o = new THREE.Points(g, new THREE.PointsMaterial({ map: t, vertexColors: true, size: .16, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); o.frustumCulled = false; G.add(o); plek.lichtjes = o;
}
export async function maakTuin() {
  const D = await (await fetch('assets/buurt.json')).json(); materialen(); maakHoogte(D); gebouwen(D); eigenErf(); straat(); bomen(D);
  lampen.push({ x: 2.2, y: .6, z: 3.4, kleur: [.75, .46, .22], bereik: 3.4, vloer: 3, echt: [2.2, 1.6, 3.6] }, { x: 7.5, y: .6, z: 3.6, kleur: [.5, .3, .15], bereik: 2.6, vloer: 2.2 }, { x: 12.3, y: .6, z: -.2, kleur: [.7, .42, .2], bereik: 3.2, vloer: 3.2, echt: [12, 1.6, -.2] }, { x: 10.9, y: .5, z: -4.4, kleur: [.5, .3, .15], bereik: 2.2, vloer: 2 }, { x: 6.4, y: .5, z: 4.2, kleur: [.6, .3, .1], bereik: 2.4, vloer: 2.4 });
  grond(D); lichtjes(); gras(); const sch = plek.schuurdak; if (sch) { const p = palen.find(q => !q.op); p.top = sch.hoog(-6.2, 4.6) - .05; p.op = [-6.2, sch.hoog(-6.2, 4.65), 4.65]; }
  for (const k in hoop) { const m = new THREE.Mesh(mergeGeometries(hoop[k]), M[k]); m.castShadow = k !== 'kaal'; m.receiveShadow = true; m.name = k; G.add(m); }
  ramen.forEach((r, i) => { if (r.length) G.add(new THREE.Mesh(mergeGeometries(r), new THREE.MeshBasicMaterial({ map: raamT[i], color: new THREE.Color(1.25, 1.1, .95) }))); });
  veld.grens = [-17.5, -24.5, 35.2, 18.4]; return G;
}
