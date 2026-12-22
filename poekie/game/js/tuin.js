// De echte buurt: hoogtes, wegen, sloten, bomen en dakvormen uit open data, de eigen tuin met de hand nagebouwd vanaf de luchtfoto.
import * as THREE from 'three';
import { mergeGeometries } from '../utils/BufferGeometryUtils.js';
import { doek, gloed } from './wereld.js';
import { M, T, ZON, grondMat, winter } from './materialen.js';
import { heggen, bomenbouw, groenAf } from './groen.js';
import { aankleding } from './aankleding.js';
import { inrichting, lichtpunt } from './inrichting.js';
import { veld } from './fysica.js';
import { palen } from './speler.js';

const PI = Math.PI, V2 = (a, b) => new THREE.Vector2(a, b), kl = (v, a, b) => Math.max(a, Math.min(b, v));
let zaad = 7; const rnd = () => { zaad = (zaad * 16807) % 2147483647; return zaad / 2147483647; }, R = (a, b) => a + rnd() * (b - a);
export const blok = [], lampen = [], plek = {}, G = new THREE.Group();   // blok: vaste botsblokken, plek: interessante punten
export const B = (x0, y0, z0, x1, y1, z1, s = 'ding', top) => { const k = { a: [x0, y0, z0], b: [x1, y1, z1], s, los: false }; if (top) k.top = top; blok.push(k); return k; };

const herhaal = (t, x = 1, y = x) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); t.anisotropy = 8; return t; };
// ---------- alles per materiaal op één hoop, zodat de telefoon weinig hoeft te tekenen
const hoop = {};
export function leg(m, g, kleur = 0xffffff, uv) {
  g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, c = new THREE.Color(kleur).multiplyScalar({ plank: 2.1, schors: 1.6 }[m] || 1), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (uv) { const p = g.attributes.position, q = g.attributes.normal, u = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const X = Math.abs(q.getX(i)), Y = Math.abs(q.getY(i)), Z = Math.abs(q.getZ(i)); u.set(Y > X && Y > Z ? [p.getX(i) / uv, p.getZ(i) / uv] : X > Z ? [p.getZ(i) / uv, p.getY(i) / uv] : [p.getX(i) / uv, p.getY(i) / uv], i * 2); } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); }
  else if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); (hoop[m] ||= []).push(g);
}
const uvM = { steen: 1.05, plank: 1.1, blad: 1, schors: .6 };
export const doos = (m, k, x0, y0, z0, x1, y1, z1) => leg(m === 'plank' && x1 - x0 < .1 && z1 - z0 < .1 ? 'stof' : m, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), k, uvM[m]);
export const buis = (m, k, x, y0, y1, z, r, r2 = r, s = 10) => leg(m === 'plank' ? 'stof' : m, new THREE.CylinderGeometry(r2, r, y1 - y0, s).translate(x, (y0 + y1) / 2, z), k);

// ---------- de grond
let H; const hx0 = -22, hz0 = -28, hs = .25, hn = 260, hm = 212;
export const inP = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const in1 = (v, x, z) => inP(v[1][0], x, z) && !v[1].slice(1).some(h => inP(h, x, z));
export function ruwHoog(D, x, z) { const f = D.veld, u = kl((x - f.x) / f.st, 0, f.n - 1.001), v = kl((z - f.z) / f.st, 0, f.n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, h = f.h, n = f.n; return (h[j * n + i] * (1 - a) + h[j * n + i + 1] * a) * (1 - b) + (h[(j + 1) * n + i] * (1 - a) + h[(j + 1) * n + i + 1] * a) * b; }
const plat = (x, z) => { const d = Math.max(-5 - x, x - 11.6, 1 - z, z - 12.4, 0); return kl(1 - d / 2.5, 0, 1); };  // terras is vlak
function maakHoogte(D) {
  const wat = D.vlak.filter(v => v[0] === 'water'), nat = new Uint8Array(hn * hm); H = new Float32Array(hn * hm);
  for (let j = 0; j < hm; j++) for (let i = 0; i < hn; i++) { const x = hx0 + i * hs, z = hz0 + j * hs; let h = ruwHoog(D, x, z); h += Math.sin(x * 1.7 + z) * .008 + Math.sin(z * 2.3 - x * .6) * .008; h *= 1 - plat(x, z); if (wat.some(w => in1(w, x, z))) { h = -.8; nat[j * hn + i] = 1; } H[j * hn + i] = h; }
  const o = H.slice(); for (let j = 1; j < hm - 1; j++) for (let i = 1; i < hn - 1; i++) { const k = j * hn + i; if (!nat[k]) H[k] = (o[k] * 2 + o[k - 1] + o[k + 1] + o[k - hn] + o[k + hn]) / 6; }
  veld.hoog = (x, z) => { const u = kl((x - hx0) / hs, 0, hn - 1.001), v = kl((z - hz0) / hs, 0, hm - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * hn + i; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + hn] * (1 - a) + H[k + hn + 1] * a) * b; };
  veld.ijs = (x, z) => { const i = Math.round((x - hx0) / hs), j = Math.round((z - hz0) / hs); return i >= 0 && j >= 0 && i < hn && j < hm && !!nat[j * hn + i]; };
}
// ---------- in de zon of niet: straal langs alle blokken
export function zonOp(x, y, z) { for (const k of blok) { if (k.s === 'dak' || k.s === 'ijs') { if (y > 1) continue; } let a = .05, b = 40; for (let i = 0; i < 3; i++) { const o = [x, y, z][i], d = [ZON.x, ZON.y, ZON.z][i]; let t0 = (k.a[i] - o) / d, t1 = (k.b[i] - o) / d; if (t0 > t1) [t0, t1] = [t1, t0]; a = Math.max(a, t0); b = Math.min(b, t1); if (a > b) break; } if (a <= b) return false; } return true; }
const hash = (x, y) => { const q = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return q - Math.floor(q); };
export const ruis = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
const MAAT = 64, OX = -22, OZ = -28, PX = 1024; export const kaart = {};   // kaart.gras(x,z) en kaart.sneeuw(x,z) voor het spel
export const borders = [];                                              // stroken aarde: [x0,z0,x1,z1,breed]
function maskers(D) {
  const s = PX / MAAT, nw = () => { const c = document.createElement('canvas'); c.width = c.height = PX; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, PX, PX); g.setTransform(s, 0, 0, s, -OX * s, -OZ * s); return g; };
  const L = { klinker: nw(), tegel: nw(), grind: nw(), aarde: nw(), ao: nw() }, zet = (soort, doe) => { for (const k of ['klinker', 'tegel', 'grind', 'aarde']) { L[k].fillStyle = L[k].strokeStyle = k === soort ? '#fff' : '#000'; doe(L[k]); } };
  const pad = (g, r) => { g.beginPath(); for (const h of r) h.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
  const als = { erf: 'gras', gras: 'gras', berm: 'gras', struik: 'aarde', grind: 'grind', tegel: 'tegel', klinker: 'klinker', asfalt: 'klinker', water: 'aarde' };
  for (const k of ['erf', 'gras', 'berm', 'struik', 'grind', 'tegel', 'klinker', 'asfalt', 'water']) for (const v of D.vlak) if (v[0] === k) zet(als[k], g => { pad(g, v[1]); g.fill('evenodd'); });
  for (const v of D.vlak) if (v[0] === 'klinker' || v[0] === 'asfalt') zet('tegel', g => { pad(g, v[1]); g.lineWidth = .13; g.stroke(); });       // stoeprand
  for (const b of borders) zet('aarde', g => { g.lineWidth = b[4]; g.lineCap = 'round'; g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(b[2], b[3]); g.stroke(); });
  zet('gras', g => g.fillRect(10, -1.3, 1.4, 4));
  zet('tegel', g => { g.fillRect(-4.4, 2.4, 14.4, 9); g.fillRect(-6.5, 2.6, 2.2, 1.7); g.fillRect(.4, -7, 9.9, .75); }); zet('aarde', g => { g.fillRect(10, 1.35, .9, 5); g.fillRect(7.5, 10.95, 2.6, .5); g.fillRect(-4.4, 11.1, 12, .4); });
  zet('klinker', g => { g.beginPath(); g.moveTo(-15.6, -2.4); g.lineTo(-9, -2.4); g.lineTo(-5, -5.8); g.lineTo(.6, -6); g.lineTo(.6, 2.4); g.lineTo(-4.4, 4.2); g.lineTo(-15.6, 4.2); g.fill(); });
  zet('grind', g => g.fillRect(19, 8.2, 6.6, 3.2)); zet('tegel', g => { for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(11.2 + i * .82, 5.6 + Math.sin(i * .9) * .35, .27, .21, i, 0, 7); g.fill(); } });
  const A = L.ao; for (const k of blok) if (k.a[1] < .5 && !['ijs', 'paal'].includes(k.s)) for (let i = 0; i < 7; i++) { const d = .03 + i * .07; A.fillStyle = 'rgba(255,255,255,.13)'; A.fillRect(k.a[0] - d, k.a[2] - d, k.b[0] - k.a[0] + 2 * d, k.b[2] - k.a[2] + 2 * d); }
  const P = {}; for (const k in L) P[k] = L[k].getImageData(0, 0, PX, PX).data; const n = PX * PX, a = new ImageData(PX, PX), b = new ImageData(PX, PX);
  // sneeuw blijft liggen waar de zon niet komt en op het gras, wegen zijn grotendeels schoon
  const G2 = 160, sch = new Float32Array(G2 * G2); for (let j = 0; j < G2; j++) for (let i = 0; i < G2; i++) { const x = OX + (i + .5) * MAAT / G2, z = OZ + (j + .5) * MAAT / G2; sch[j * G2 + i] = zonOp(x, veld.hoog(x, z) + .05, z) ? 0 : 1; }
  const sg = (x, z) => { const u = kl((x - OX) / MAAT * G2 - .5, 1, G2 - 3), v = kl((z - OZ) / MAAT * G2 - .5, 1, G2 - 3), i = u | 0, j = v | 0, c = u - i, d = v - j; const q = (I, J) => (sch[J * G2 + I] * 2 + sch[J * G2 + I + 1] + sch[J * G2 + I - 1] + sch[J * G2 + G2 + I] + sch[J * G2 - G2 + I]) / 6; return (q(i, j) * (1 - c) + q(i + 1, j) * c) * (1 - d) + (q(i, j + 1) * (1 - c) + q(i + 1, j + 1) * c) * d; };
  for (let j = 0; j < PX; j++) for (let i = 0; i < PX; i++) { const k = (j * PX + i) * 4, x = OX + i / s, z = OZ + j / s, hard = Math.max(P.klinker[k], P.tegel[k]) / 255, r = ruis(x * .28, z * .28) * .5 + ruis(x * .9 + 9, z * .9) * .32 + ruis(x * 2.6, z * 2.6 + 5) * .18; let v = r + sg(x, z) * .24 - hard * .2 - .1; if (x > -4.6 && x < 10.2 && z > 2.3 && z < 11.6) v -= .06; v += .16 * Math.exp(-((x - 25) ** 2 + (z - 4.6) ** 2) / 5);
    a.data[k] = P.klinker[k]; a.data[k + 1] = P.tegel[k]; a.data[k + 2] = P.grind[k]; b.data[k] = P.aarde[k]; b.data[k + 1] = kl(v, 0, 1) * 255; b.data[k + 2] = P.ao[k]; a.data[k + 3] = b.data[k + 3] = 255; }
  const op = (x, z) => { const i = (x - OX) * s | 0, j = (z - OZ) * s | 0; return i < 0 || j < 0 || i >= PX || j >= PX ? -1 : (j * PX + i) * 4; };
  kaart.gras = (x, z) => { const k = op(x, z); return k < 0 ? 0 : 1 - (a.data[k] + a.data[k + 1] + a.data[k + 2] + b.data[k]) / 255; }; kaart.sneeuw = (x, z) => { const k = op(x, z); return k < 0 ? 0 : b.data[k + 1] / 255; };
  const tx = d => { const c = document.createElement('canvas'); c.width = c.height = PX; c.getContext('2d').putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t; }; return [tx(a), tx(b)];
}
function verreGrond(D) {
  const kl2 = { gras: '#5b6b35', struik: '#4a4030', berm: '#5f6a3c', erf: '#66684a', grind: '#8f8879', tegel: '#8c8a84', klinker: '#7a5a50', asfalt: '#66605c', water: '#59747c' }, px = 1024, m = 190, x0 = -83, z0 = -97, s = px / m;
  return doek(px, px, g => { g.fillStyle = '#5f6a3c'; g.fillRect(0, 0, px, px); g.setTransform(s, 0, 0, s, -x0 * s, -z0 * s); for (const k of ['erf', 'gras', 'berm', 'struik', 'grind', 'tegel', 'klinker', 'asfalt', 'water']) for (const v of D.vlak) if (v[0] === k) { g.beginPath(); for (const h of v[1]) h.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.fillStyle = kl2[k]; g.fill('evenodd'); }
    for (let i = 0; i < 1500; i++) { const x = R(x0, x0 + m), z = R(z0, z0 + m), r = R(.4, 2.6), q = g.createRadialGradient(x, z, 0, x, z, r); q.addColorStop(0, `rgba(214,216,220,${R(.25, .8)})`); q.addColorStop(1, 'rgba(214,216,220,0)'); g.fillStyle = q; g.fillRect(x - r, z - r, r * 2, r * 2); } });
}
function grond(D) {
  const [m1, m2] = maskers(D);
  const g = new THREE.PlaneGeometry(MAAT, MAAT, 160, 160).rotateX(-PI / 2).translate(OX + MAAT / 2, 0, OZ + MAAT / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getZ(i) < hz0 + (hm - 1) * hs ? veld.hoog(p.getX(i), p.getZ(i)) : ruwHoog(D, p.getX(i), p.getZ(i))); g.computeVertexNormals();
  M.grond = grondMat(m1, m2, MAAT, OX, OZ); const a = new THREE.Mesh(g, M.grond); a.receiveShadow = true; G.add(a);
  const w = new THREE.PlaneGeometry(190, 190, 48, 48).rotateX(-PI / 2).translate(12, 0, -2), q = w.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), bin = x > -20 && x < 40 && z > -26 && z < 34; q.setY(i, ruwHoog(D, x, z) - (bin ? 1.6 : .06)); } w.computeVertexNormals();
  M.ver = new THREE.MeshLambertMaterial({ map: verreGrond(D) }); G.add(new THREE.Mesh(w, M.ver));
  for (const v of D.vlak) if (v[0] === 'water') { const s = new THREE.Shape(v[1][0].map(q => V2(q[0], -q[1]))), g = new THREE.ShapeGeometry(s).rotateX(-PI / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 3.2, u.getY(i) / 3.2); const o = new THREE.Mesh(g, M.ijs), na = v[1][0].some(q => q[0] > -22 && q[0] < 41 && q[1] > -28); o.position.y = na ? -.77 : -.45; o.receiveShadow = true; G.add(o); }
}

// ---------- gebouwen
const nrm = r => { const n = new THREE.Vector3(); for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; n.x += (a[1] - b[1]) * (a[2] + b[2]); n.y += (a[2] - b[2]) * (a[0] + b[0]); n.z += (a[0] - b[0]) * (a[1] + b[1]); } return n.normalize(); };
function vlak(m, k, r, maat, buiten) { // veelhoek in de ruimte met rechte textuur in meters
  const n = nrm(r[0]); if (n.lengthSq() < .5) return; if (n.y < -.05) n.negate(); const mu = m === 'pan' || m === 'pang' ? 1.76 : maat, mv = m === 'pan' || m === 'pang' ? 2.04 : maat, u = Math.abs(n.y) > .98 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(-n.z, 0, n.x).normalize(), v = new THREE.Vector3().crossVectors(n, u), o = new THREE.Vector3(...r[0][0]), t = new THREE.Vector3(), naar = p => { t.set(...p); return V2(t.dot(u), t.dot(v)); };
  const c = r.map(h => h.map(naar)), f = THREE.ShapeUtils.triangulateShape(c[0], c.slice(1)), P = r.flat(), Q = c.flat(), pos = [], uv = [], no = [], dir = buiten && n.dot(buiten) < 0 ? -1 : 1; for (const d of f) for (const i of d) { pos.push(...P[i]); uv.push(-Q[i].x / mu, -Q[i].y / mv); no.push(n.x * dir, n.y * dir, n.z * dir); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); leg(m, g, k);
}
const op3 = new THREE.Vector3(0, 1, 0);
const glas = [];
export function raam(x, y, z, w, h, ry, s = 0, kozijn = 0xf3f1ea, spijl = 1, latei = 1, ver = false) { // glas met kozijn, ry is de kijkrichting van de gevel
  const zet = g => g.rotateY(ry).translate(x, y, z), g = zet(new THREE.PlaneGeometry(w, h).translate(0, 0, .02)), a = w / h, vk = y > 3.9 ? 3 : s, b = .5 * Math.min(1, a), c = .5 * Math.min(1, 1 / a), n = g.attributes.position.count, V = new Float32Array(n * 4), X = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { V.set([(vk % 2) * .5 + (.5 - b) / 2, (vk < 2 ? .5 : 0) + (.5 - c) / 2, b, c], i * 4); X.set([Math.cos(ry), 0, -Math.sin(ry)], i * 3); } g.setAttribute('vak', new THREE.BufferAttribute(V, 4)); g.setAttribute('rx', new THREE.BufferAttribute(X, 3)); glas.push(g.toNonIndexed());
  const lat = (a, b, c, d, e = .1, k = kozijn) => leg('kaal', zet(new THREE.BoxGeometry(c, d, e).translate(a, b, e / 2 - .01)), k); lat(-w / 2, 0, .075, h + .075); lat(w / 2, 0, .075, h + .075); lat(0, h / 2, w, .075); lat(0, -h / 2, w, .075); for (let i = 1; i <= spijl; i++) { const q = -w / 2 + w * i / (spijl + 1); lat(q, 0, .06, h, .075); } lat(0, -h / 2 - .06, w + .2, .045, .17, 0x3c3e42); if (ver) return;
  for (let i = 0; i <= spijl; i++) { const q = -w / 2 + w * (i + .5) / (spijl + 1), b = w / (spijl + 1) / 2 - .06; for (const e of [-1, 1]) { lat(q + e * b, 0, .035, h - .07, .055); lat(q, e * (h / 2 - .055), b * 2, .035, .055); } }
  if (latei && kozijn !== 0x33363d && kozijn !== 0x20242c) { const g = new THREE.BoxGeometry(w + .24, .21, .03), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getY(i) / 1.05, p.getX(i) / 1.05); leg('steen', zet(g.translate(0, h / 2 + .145, 0)), 0xe8dcd4); }
}
function gebouwen(D) {
  D.huis.forEach((h, i) => {
    const eigen = Math.hypot(h.c[0] - 5, h.c[2]) < 5, schuur = Math.hypot(h.c[0] + 9.3, h.c[2] - 7.4) < 3, c = new THREE.Vector3(...h.c); if (eigen) h.eigen = true; if (schuur) h.schuur = true;
    const mk = eigen ? 'steen' : schuur ? 'plank' : ['steen', 'steen', 'plank'][i % 3], kl1 = eigen ? 0xffffff : schuur ? 0x34383a : [0xd8c4b4, 0xf0ddc8, 0x4a5a50][i % 3], dm = eigen || (!schuur && i % 3 === 1) ? 'pan' : 'pang', dk = eigen ? 0xffffff : schuur ? 0xc8c8cc : [0xffffff, 0xb89a8c, 0xe0dcd8][i % 3];
    for (const r of h.d) { const n = nrm(r[0]); vlak(Math.abs(n.y) > .97 ? 'effen' : dm, Math.abs(n.y) > .97 ? 0x4a4b4e : dk, r, 1.2, op3); }
    for (const r of h.m) { const m = r[0].reduce((a, p) => a.add(new THREE.Vector3(...p)), new THREE.Vector3()).divideScalar(r[0].length).sub(c); vlak(mk, kl1, r, uvM[mk], m); 
      if (eigen || schuur) continue; const xs = r[0], l = xs.map((p, k) => [p, xs[(k + 1) % xs.length]]).sort((a, b) => Math.hypot(b[0][0] - b[1][0], b[0][2] - b[1][2]) - Math.hypot(a[0][0] - a[1][0], a[0][2] - a[1][2]))[0], len = Math.hypot(l[0][0] - l[1][0], l[0][2] - l[1][2]), top = Math.min(...xs.map(p => p[1]).filter(y => y > 1.5)), n = nrm(r[0]); if (n.dot(m) < 0) n.negate(); if (len < 2.4 || top < 2.2) continue;
      const af = Math.hypot(c.x - 8, c.z), k = Math.min(6, len / 2.5 | 0), dq = af < 60 && k > 1 && rnd() < .5 ? rnd() * k | 0 : -1; for (let q = 0; q < k; q++) { const t = (q + .5) / k, x = l[0][0] + (l[1][0] - l[0][0]) * t, z = l[0][2] + (l[1][2] - l[0][2]) * t; const ry = Math.atan2(n.x, n.z), y = ruwHoog(D, x, z); if (q === dq) { leg('kaal', new THREE.BoxGeometry(.95, 2.1, .06).translate(0, 1.05, .02).rotateY(ry).translate(x, y, z), [0x2f4a3c, 0x7a2e2a, 0x2a3a52, 0xe8e4d8][rnd() * 4 | 0]); leg('kaal', new THREE.BoxGeometry(1.12, 2.2, .04).translate(0, 1.1, .01).rotateY(ry).translate(x, y, z), 0xf3f1ea); leg('stof', new THREE.BoxGeometry(1.2, .12, .7).translate(0, .06, .35).rotateY(ry).translate(x, y, z), 0x8a8680); } else if (rnd() < .84) raam(x + n.x * .02, Math.min(1.45, top - 1) + y, z + n.z * .02, R(1.1, 1.8), 1.25, ry, rnd() * 3 | 0, 0xf3f1ea, 1, 1, af > 45); if (top - y > 4.6) raam(x + n.x * .02, y + 4.05, z + n.z * .02, R(.9, 1.4), 1.1, ry, rnd() * 3 | 0, 0xf3f1ea, 1, 1, af > 45); } }
    if (!eigen && !schuur) { const t = h.d.flatMap(r => r[0]).sort((a, b) => b[1] - a[1])[0]; doos('steen', 0xb09a90, t[0] - .3, t[1] - .6, t[2] - .3, t[0] + .3, t[1] + .7, t[2] + .3); }
    if (eigen || schuur) { const vl = h.d.map(r => ({ r: r[0].map(p => [p[0], p[2]]), n: nrm(r[0]), p: r[0][0] })), x0 = Math.min(...vl.flatMap(v => v.r.map(p => p[0]))), x1 = Math.max(...vl.flatMap(v => v.r.map(p => p[0]))), z0 = Math.min(...vl.flatMap(v => v.r.map(p => p[1]))), z1 = Math.max(...vl.flatMap(v => v.r.map(p => p[1]))), st = .1, n = Math.ceil((x1 - x0) / st) + 1, m = Math.ceil((z1 - z0) / st) + 1, t = new Float32Array(n * m).fill(-9);
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const x = kl(x0 + i * st, x0 + .06, x1 - .06), z = kl(z0 + j * st, z0 + .09, z1 - .09); for (const v of vl) if (inP(v.r, x, z)) { const y = v.p[1] - (v.n.x * (x - v.p[0]) + v.n.z * (z - v.p[2])) / v.n.y; if (y > t[j * n + i]) t[j * n + i] = y; } }
      const hoog = (x, z) => { const u = kl((x - x0) / st, 0, n - 1.001), v = kl((z - z0) / st, 0, m - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * n + i, q = [t[k], t[k + 1], t[k + n], t[k + n + 1]], lo = Math.min(...q); return lo < -5 || Math.max(...q) - lo > .6 ? q[(a > .5 ? 1 : 0) + (b > .5 ? 2 : 0)] : (q[0] * (1 - a) + q[1] * a) * (1 - b) + (q[2] * (1 - a) + q[3] * a) * b; };
      const top = Math.max(...t); plek[eigen ? 'dak' : 'schuurdak'] = { hoog, x0, x1, z0, z1, top }; B(x0, 2, z0, x1, top, z1, 'dak', hoog); }
  });
}

// ---------- groen
export function heg(x0, z0, x1, z1, h, dik = .7, kleur = 0xffffff, gat) { // langs een lijn, in rechte stukken
  const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / .8)), ry = Math.atan2(x1 - x0, z1 - z0); borders.push([x0, z0, x1, z1, dik + .75]);
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; if (gat !== undefined && Math.abs(t * l - gat) < .45) continue; const y = veld.hoog(x, z), g = new THREE.BoxGeometry(dik * .93, h, l / n + .06, 3, 4, 3), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const a = p.getX(k), b = p.getY(k), c = p.getZ(k), f = Math.sin(a * 9 + (i * .8 + c) * 7 + b * 5) * .035 + Math.sin((i * .8 + c) * 3.1 + b * 11) * .03; p.setXYZ(k, a * (1 + f * 1.6), b + (b > 0 ? f * .35 : 0), c); } g.computeVertexNormals(); leg('blad', g.rotateY(ry).translate(x, y + h / 2 - .03, z), kleur, 1);
    heggen.push({ x, y, z, ry, h, dik, l: l / n, kleur });
    const bx = Math.abs(Math.sin(ry)) * l / n / 2 + Math.abs(Math.cos(ry)) * dik / 2, bz = Math.abs(Math.cos(ry)) * l / n / 2 + Math.abs(Math.sin(ry)) * dik / 2; B(x - bx, y - .3, z - bz, x + bx, y + h, z + bz, 'heg'); }
}
// ---------- voertuigen
export const wagens = [];
export function auto(x, z, ry, kleur, nr) { // de vorm komt uit een 3D model, hier de plek en de botsblokken
  const y = veld.hoog(x, z), c = Math.cos(ry) > 0 ? 1 : -1; wagens.push({ x, y, z, ry, kleur }); B(x - .86, y, z - 2.15, x + .86, y + .95, z + 2.15, 'auto'); const a = z - c * 1.75, b = z + c * .35; B(x - .66, y + .9, Math.min(a, b), x + .66, y + 1.5, Math.max(a, b), 'auto'); if (nr !== undefined) (plek.motorkap ||= []).push({ x, y: y + .95, z: z + c * 1.5, nr });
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
  for (let i = 0; i < 5; i++) { leg('lak', new THREE.BoxGeometry(1.5, .05, 1.0).rotateX(.2).translate(1.7 + i * 1.62, 5.99, -3), 0x0c1430); } const D = plek.dak; doos('steen', 0xffffff, 8.7, 5.6, -.15, 9.3, 7.7, .55); doos('kaal', 0x8b8f98, 8.62, 7.7, -.23, 9.38, 7.8, .63); buis('kaal', 0xb5603c, 9, 7.8, 8.1, .2, .13, .11); B(8.7, 5, -.15, 9.3, 7.8, .55, 'schoorsteen'); plek.schoorsteen = [9, 8.1, .2];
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
  auto(-13.6, 0, PI, 0xffffff, 0); auto(-11.2, .3, PI, 0xe9ebee, 1); auto(-6, -.8, PI, 0x26386a, 2);
  // muurtje aan de straat en de brievenbus
  doos('steen', 0xffffff, -4.6, -.2, -6.15, .5, .55, -5.9); B(-4.6, -.2, -6.15, .5, .55, -5.9, 'muurtje'); buis('kaal', 0x3b3f48, -5.6, 0, 1.0, -5.4, .03); doos('kaal', 0x9c2f2a, -5.8, .95, -5.6, -5.4, 1.25, -5.2); B(-5.8, .95, -5.6, -5.4, 1.25, -5.2, 'bus');
}
function straat() {
  // lantaarns
  for (const [x, z] of [[15.2, -4.4], [-14, -4.6], [35.2, -3], [-1.5, -11.9]]) { const y = veld.hoog(x, z); buis('kaal', 0x4a505c, x, y, y + 4.4, z, .06, .04); leg('kaal', new THREE.CylinderGeometry(.24, .1, .1, 12).translate(x, y + 4.4, z), 0x4a505c); gloed(x, y + 4.28, z, 1.5, 0xffc070, G); gloed(x, y + 4.28, z, .35, 0xfff0d0, G); lampen.push({ x, y: y + 2, z, kleur: [.62, .42, .2], bereik: 6, vloer: 5, echt: [x, y + 4, z] }); B(x - .06, y, z - .06, x + .06, y + 4.4, z + .06, 'paal'); }
  // overkant: hek, heg, zonnepanelen op het schuurtje, bankje bij de sloot
  heg(1, -12.4, 13.5, -12.3, 1, .7, 0xffffff, 6); heg(20.5, -11.6, 33.4, -12.6, 1.1, .7, 0xe0b893, 5); doos('plank', 0x59483a, -14.8, -.3, -19.5, -8.3, 2.2, -12.9); doos('effen', 0x454a55, -15, 2.2, -19.7, -8.1, 2.3, -12.7); B(-15, -.3, -19.7, -8.1, 2.3, -12.7, 'schuur'); for (let i = 0; i < 5; i++) leg('lak', new THREE.BoxGeometry(1.9, .05, 1.1).rotateX(.25).translate(-9.5, 2.55, -18.8 + i * 1.3), 0x0c1430);
  { const x = 12, z = -19.5, y = veld.hoog(x, z); doos('plank', 0x8a6a4c, x - .8, y + .4, z - .2, x + .8, y + .46, z + .2); doos('plank', 0x8a6a4c, x - .8, y + .6, z - .24, x + .8, y + .85, z - .2); for (const a of [-.65, .65]) doos('kaal', 0x3b3f48, x + a - .03, y - .1, z - .18, x + a + .03, y + .4, z + .18); B(x - .8, y + .36, z - .24, x + .8, y + .46, z + .2, 'bank2'); plek.bankje = [x, y + .46, z]; }
  // garage en caravan van de buren
  doos('steen', 0xe6cfc0, -16, -.3, 12.7, -5.2, 2.3, 18.5); for (const s of [-1, 1]) leg('pan', new THREE.BoxGeometry(11.2, .08, 3.3).rotateX(s * .42).translate(-10.6, 2.95, 15.6 + s * 1.5), 0x4d525e, 1.2); B(-16, -.3, 12.7, -5.2, 3.5, 18.5, 'schuur'); raam(-5.17, 1.25, 15.6, 2.4, 1.9, PI / 2, 1, 0xf3f1ea, 3);
  leg('lak', new THREE.BoxGeometry(4.4, 2.0, 2.1).translate(.4, 1.55, 16.3), 0xf0f2f6); raam(.4, 1.8, 15.23, 1.1, .6, PI, 0, 0x33363d, 0); raam(2.63, 1.8, 16.3, 1.3, .6, PI / 2, 0, 0x33363d, 0); for (const s of [-1, 1]) leg('kaal', new THREE.CylinderGeometry(.3, .3, .2, 14).rotateX(PI / 2).translate(.4, .4, 16.3 + s * .95), 0x15161a); B(-1.8, .5, 15.25, 2.6, 2.55, 17.35, 'auto');
  heg(16.5, 18.9, 33.2, 18.9, 1.3, .8, 0xe08a62); heg(5.5, 18.9, 16.5, 18.9, 1.1, .7); heg(-4, 18.9, 5.5, 18.9, 1.1, .7);
}
// kerstlichtjes langs goten, heg en erker
function lichtjes() {
  const p = [], c = [], kl4 = [[1, .55, .2], [1, .75, .4], [1, .3, .22], [.45, .8, 1]], lijn = (a, b, zak, n, bont) => { for (let i = 0; i <= n; i++) { const t = i / n; p.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.abs(Math.sin(t * PI * zak)) * .12, a[2] + (b[2] - a[2]) * t); c.push(...(bont ? kl4[i % 4] : kl4[1])); } };
  lijn([.5, 3.4, 2.66], [10.3, 3.4, 2.66], 6, 66); lijn([.5, 3.5, -6.46], [10.3, 3.5, -6.46], 6, 60); lijn([10.22, 3.55, 2.5], [10.22, 6.85, .24], 0, 26); lijn([10.22, 6.85, .24], [10.22, 5.9, -.5], 0, 8); lijn([11.46, 2.5, -1.75], [11.46, 2.5, 1.3], 3, 20, true); lijn([-4.3, 2.75, 4.3], [-14.3, 2.75, 4.3], 5, 56, true); lijn([12.9, 1.35, -2.9], [29.6, 1.55, -1.75], 9, 90, true); lijn([-4.4, 2.6, 5], [-2.5, 3.1, 2.6], 1, 18, true);
  for (const q of lichtpunt) { p.push(q[0], q[1], q[2]); c.push(q[3], q[4], q[5]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const t = doek(32, 32, q => { const r = q.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(.25, 'rgba(255,255,255,.8)'); r.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = r; q.fillRect(0, 0, 32, 32); });
  const o = new THREE.Points(g, new THREE.PointsMaterial({ map: t, vertexColors: true, size: .16, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); o.frustumCulled = false; G.add(o); plek.lichtjes = o;
}
export async function maakTuin(mobiel, autoGeo) {
  const D = await (await fetch('assets/buurt.json')).json(); maakHoogte(D); gebouwen(D); eigenErf(); straat(); bomenbouw(D); aankleding(); inrichting();
  lampen.push({ x: 2.2, y: .6, z: 3.4, kleur: [.42, .26, .12], bereik: 3.4, echt: [2.2, 1.6, 3.6] }, { x: 12.3, y: .6, z: -.2, kleur: [.4, .24, .11], bereik: 3.2, echt: [12, 1.6, -.2] }, { x: 6.4, y: .5, z: 4.2, kleur: [.6, .3, .1], bereik: 2.4 });
  grond(D); lichtjes(); const sch = plek.schuurdak; if (sch) { const p = palen.find(q => !q.op); p.top = sch.hoog(-6.2, 4.6) - .05; p.op = [-6.2, sch.hoog(-6.2, 4.65), 4.65]; }
  for (const k in hoop) { const m = new THREE.Mesh(mergeGeometries(hoop[k]), M[k]); m.castShadow = true; m.receiveShadow = true; m.name = k; G.add(m); }
  for (const k in M) if (!M[k].name) M[k].name = k; { const m = new THREE.Mesh(mergeGeometries(glas), M.glas); m.name = 'glas'; G.add(m); }
  { const m = new THREE.InstancedMesh(autoGeo.geometry, M.auto, wagens.length), O = new THREE.Object3D(); wagens.forEach((w, i) => { O.position.set(w.x, w.y + .01, w.z); O.rotation.y = w.ry + PI / 2; O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, new THREE.Color(w.kleur)); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; G.add(m); }
  groenAf(D, mobiel); veld.grens = [-17.5, -24.5, 35.2, 18.4]; return G;
}
