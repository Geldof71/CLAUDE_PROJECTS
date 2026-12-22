// De echte buurt: hoogtes, wegen, sloten, bomen en dakvormen uit open data, de eigen tuin met de hand nagebouwd vanaf de luchtfoto.
import * as THREE from 'three';
import { mergeGeometries } from '../utils/BufferGeometryUtils.js';
import { doek, gloed } from './wereld.js';
import { M, T, ZON, grondMat } from './materialen.js';
import { VERF, STREEP, TAND, LIJN, HEG, HUIS, DAK } from './omgeving.js';
import { heggen, bomenbouw, groenAf } from './groen.js';
import { aankleding } from './aankleding.js';
import { inrichting, lichtpunt } from './inrichting.js';
import { veld } from './fysica.js';
import { palen } from './speler.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), wit2 = 0xf4f3ee, PI = Math.PI, V2 = (a, b) => new THREE.Vector2(a, b), kl = (v, a, b) => Math.max(a, Math.min(b, v));
let zaad = 7; const rnd = () => { zaad = (zaad * 16807) % 2147483647; return zaad / 2147483647; }, R = (a, b) => a + rnd() * (b - a);
export const blok = [], lampen = [], plek = {}, G = new THREE.Group();   // blok: vaste botsblokken, plek: interessante punten
export const B = (x0, y0, z0, x1, y1, z1, s = 'ding', top) => { const k = { a: [x0, y0, z0], b: [x1, y1, z1], s, los: false }; if (top) k.top = top; blok.push(k); return k; };

const herhaal = (t, x = 1, y = x) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); t.anisotropy = 8; return t; };
// ---------- alles per materiaal op één hoop, zodat de telefoon weinig hoeft te tekenen
const hoop = {};
export function leg(m, g, kleur = 0xffffff, uv) {
  g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, c = new THREE.Color(kleur).multiplyScalar({ plank: 2.1, schors: 1.6, blad: 1.35 }[m] || 1), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3));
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
export function zonOp(x, y, z) { for (const k of blok) { if (k.s === 'dak') { if (y > 1) continue; } let a = .05, b = 40; for (let i = 0; i < 3; i++) { const o = [x, y, z][i], d = [ZON.x, ZON.y, ZON.z][i]; let t0 = (k.a[i] - o) / d, t1 = (k.b[i] - o) / d; if (t0 > t1) [t0, t1] = [t1, t0]; a = Math.max(a, t0); b = Math.min(b, t1); if (a > b) break; } if (a <= b) return false; } return true; }
const hash = (x, y) => { const q = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return q - Math.floor(q); };
export const ruis = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
const MAAT = 64, OX = -22, OZ = -28, PX = 1024; export const kaart = {};   // kaart.gras(x,z) voor het spel
export const borders = [];                                              // stroken aarde: [x0,z0,x1,z1,breed]
const pad = (g, r) => { g.beginPath(); for (const h of r) h.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
// alle bestrating van onder naar boven: eerst de basiskaart, daarna wat op de luchtfoto's nauwkeuriger te zien is
const lagen = D => { const als = { erf: ['gras', '#546430'], gras: ['gras', '#546430'], berm: ['gras', '#5c6636'], struik: ['aarde', '#66594a'], grind: ['grind', '#a09a8c'], tegel: ['tegel', '#aca593'], klinker: ['klinker', '#918681'], asfalt: ['klinker', '#918681'], water: ['aarde', '#4c4438'] }, l = [];
  for (const k of ['erf', 'gras', 'berm', 'struik', 'grind', 'tegel', 'klinker', 'asfalt', 'water']) for (const v of D.vlak) if (v[0] === k) l.push([...als[k], v[1]]); for (const [k, c, v] of VERF) l.push([k, c, [v]]); return l; };
function maskers(D) {
  const s = PX / MAAT, nw = (k = '#000') => { const c = document.createElement('canvas'); c.width = c.height = PX; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = k; g.fillRect(0, 0, PX, PX); g.setTransform(s, 0, 0, s, -OX * s, -OZ * s); return g; };
  const L = { klinker: nw(), tegel: nw(), grind: nw(), aarde: nw(), asfalt: nw(), ao: nw() }, C = nw('#546430'), zet = (soort, k, doe) => { for (const q of ['klinker', 'tegel', 'grind', 'aarde', 'asfalt']) { L[q].fillStyle = L[q].strokeStyle = q === soort ? '#fff' : '#000'; doe(L[q]); } C.fillStyle = C.strokeStyle = k; doe(C); };
  for (const [soort, k, v] of lagen(D)) zet(soort, k, g => { pad(g, v); g.fill('evenodd'); });
  for (const v of D.vlak) if (v[0] === 'water') zet('aarde', '#544b3c', g => { pad(g, v[1]); g.lineWidth = .9; g.fill(); g.stroke(); });
  for (const b of borders) zet('aarde', '#5c5040', g => { g.lineWidth = b[4]; g.lineCap = 'butt'; g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(b[2], b[3]); g.stroke(); });
  const A = L.ao; for (const k of blok) if (k.a[1] < .5 && !['ijs', 'paal'].includes(k.s)) for (let i = 0; i < 7; i++) { const d = .03 + i * .07; A.fillStyle = 'rgba(255,255,255,.13)'; A.fillRect(k.a[0] - d, k.a[2] - d, k.b[0] - k.a[0] + 2 * d, k.b[2] - k.a[2] + 2 * d); }
  const P = {}; for (const k in L) P[k] = L[k].getImageData(0, 0, PX, PX).data; const n = PX * PX, a = new ImageData(PX, PX), b = new ImageData(PX, PX);
  // de kleur loopt overal een beetje: natte plekken, bandensporen, dor gras
  const Q = C.getImageData(0, 0, PX, PX);
  for (let j = 0; j < PX; j++) for (let i = 0; i < PX; i++) { const k = (j * PX + i) * 4, x = OX + i / s, z = OZ + j / s, f = .9 + .13 * ruis(x * .22 + 3, z * .22) + .07 * ruis(x * .9, z * .9 + 7); for (let e = 0; e < 3; e++) Q.data[k + e] *= f;
    a.data[k] = P.klinker[k]; a.data[k + 1] = P.tegel[k]; a.data[k + 2] = P.grind[k]; b.data[k] = P.aarde[k]; b.data[k + 1] = P.asfalt[k]; b.data[k + 2] = P.ao[k]; a.data[k + 3] = b.data[k + 3] = 255; }
  const op = (x, z) => { const i = (x - OX) * s | 0, j = (z - OZ) * s | 0; return i < 0 || j < 0 || i >= PX || j >= PX ? -1 : (j * PX + i) * 4; };
  kaart.gras = (x, z) => { const k = op(x, z); return k < 0 ? 0 : 1 - (a.data[k] + a.data[k + 1] + a.data[k + 2] + b.data[k] + b.data[k + 1]) / 255; };
  const tx = d => { const c = document.createElement('canvas'); c.width = c.height = PX; c.getContext('2d').putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t; }; return [tx(a), tx(b), tx(Q)];
}
function verreGrond(D) {
  const px = 1024, m = 190, x0 = -83, z0 = -97, s = px / m;
  return doek(px, px, g => { g.fillStyle = '#56623a'; g.fillRect(0, 0, px, px); g.setTransform(s, 0, 0, s, -x0 * s, -z0 * s); for (const [k, c, v] of lagen(D)) { pad(g, v); g.fillStyle = c; g.fill('evenodd'); }
    for (let i = 0; i < 2600; i++) { const x = R(x0, x0 + m), z = R(z0, z0 + m), r = R(.4, 3.4), q = g.createRadialGradient(x, z, 0, x, z, r), k = i % 3 ? '30,34,16' : '150,146,96'; q.addColorStop(0, `rgba(${k},${R(.08, .26)})`); q.addColorStop(1, `rgba(${k},0)`); g.fillStyle = q; g.fillRect(x - r, z - r, r * 2, r * 2); } });
}
function grond(D) {
  const [m1, m2, m3] = maskers(D);
  const g = new THREE.PlaneGeometry(MAAT, MAAT, 160, 160).rotateX(-PI / 2).translate(OX + MAAT / 2, 0, OZ + MAAT / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getZ(i) < hz0 + (hm - 1) * hs ? veld.hoog(p.getX(i), p.getZ(i)) : ruwHoog(D, p.getX(i), p.getZ(i))); g.computeVertexNormals();
  M.grond = grondMat(m1, m2, m3, MAAT, OX, OZ); const a = new THREE.Mesh(g, M.grond); a.receiveShadow = true; G.add(a);
  const w = new THREE.PlaneGeometry(190, 190, 48, 48).rotateX(-PI / 2).translate(12, 0, -2), q = w.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), bin = x > -20 && x < 40 && z > -26 && z < 34; q.setY(i, ruwHoog(D, x, z) - (bin ? 1.6 : .06)); } w.computeVertexNormals();
  M.ver = new THREE.MeshLambertMaterial({ map: verreGrond(D) }); G.add(new THREE.Mesh(w, M.ver));
  // wegmarkering: tanden, stippen en strepen
  { const l = [], wit = (x, z, bx, bz) => { const nx = Math.max(1, Math.ceil(bx / .5)), nz = Math.max(1, Math.ceil(bz / .5)), g = new THREE.PlaneGeometry(bx, bz, nx, nz).rotateX(-PI / 2).translate(x, 0, z), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, mesh0(p.getX(i), p.getZ(i)) + .012); g.computeVertexNormals(); l.push(g); }, st = MAAT / 160;
    const mesh0 = (x, z) => { const u = (x - OX) / st, v = (z - OZ) / st, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = (I, J) => { const X = OX + I * st, Z = OZ + J * st; return Z < hz0 + (hm - 1) * hs ? veld.hoog(X, Z) : ruwHoog(D, X, Z); }; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
    for (const [x, z, bx, bz] of [...STREEP, ...TAND, ...LIJN]) if (z > OZ + 1) wit(x, z, bx, bz); const m = new THREE.Mesh(mergeGeometries(l), M.verf); m.receiveShadow = true; G.add(m); const f = []; for (const [x, z, bx, bz] of [...STREEP, ...TAND]) if (z <= OZ + 1) f.push(new THREE.PlaneGeometry(bx, bz).rotateX(-PI / 2).translate(x, ruwHoog(D, x, z) + .03, z)); G.add(new THREE.Mesh(mergeGeometries(f), M.verf)); }
  for (const v of D.vlak) if (v[0] === 'water') { const s = new THREE.Shape(v[1][0].map(q => V2(q[0], -q[1]))), g = new THREE.ShapeGeometry(s).rotateX(-PI / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 3.2, u.getY(i) / 3.2); const o = new THREE.Mesh(g, M.water), na = v[1][0].some(q => q[0] > -22 && q[0] < 41 && q[1] > -28); o.position.y = na ? -.77 : -.45; o.receiveShadow = true; G.add(o); }
}

// ---------- gebouwen
const nrm = r => { const n = new THREE.Vector3(); for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; n.x += (a[1] - b[1]) * (a[2] + b[2]); n.y += (a[2] - b[2]) * (a[0] + b[0]); n.z += (a[0] - b[0]) * (a[1] + b[1]); } return n.normalize(); };
function vlak(m, k, r, maat, buiten) { // veelhoek in de ruimte met rechte textuur in meters
  const n = nrm(r[0]); if (n.lengthSq() < .5) return; if (n.y < -.05) n.negate(); const mu = m === 'pan' || m === 'pang' ? 1.76 : maat, mv = m === 'pan' || m === 'pang' ? 2.04 : maat, u = Math.abs(n.y) > .98 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(-n.z, 0, n.x).normalize(), v = new THREE.Vector3().crossVectors(n, u), o = new THREE.Vector3(...r[0][0]), t = new THREE.Vector3(), naar = p => { t.set(...p); return V2(t.dot(u), t.dot(v)); };
  const c = r.map(h => h.map(naar)), f = THREE.ShapeUtils.triangulateShape(c[0], c.slice(1)), P = r.flat(), Q = c.flat(), pos = [], uv = [], no = [], dir = buiten && n.dot(buiten) < 0 ? -1 : 1; for (const d of f) { const [A, B2, C2] = d.map(i => V3(...P[i])); if (B2.sub(A).cross(C2.sub(A)).dot(n) * dir < 0) d.reverse(); for (const i of d) { pos.push(...P[i]); uv.push(-Q[i].x / mu, -Q[i].y / mv); no.push(n.x * dir, n.y * dir, n.z * dir); } }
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
    if (eigen) { h.d = HUIS.d; h.m = HUIS.m; }
    const mk = eigen ? 'steen' : schuur ? 'plank' : ['steen', 'steen', 'plank'][i % 3], kl1 = eigen ? 0xffffff : schuur ? 0x34383a : [0xd8c4b4, 0xf0ddc8, 0x4a5a50][i % 3], [dm, dk] = eigen ? ['pan', 0xdcc2b8] : schuur ? ['pang', 0xd8d4d6] : DAK[i] || ['pang', [0xc8c8d0, 0xb8b4b8, 0xd8d8dc][i % 3]];
    for (const r of h.d) { const n = nrm(r[0]); vlak(Math.abs(n.y) > .97 ? 'effen' : dm, Math.abs(n.y) > .97 ? 0x5a5c60 : dk, r, 1.2, op3); }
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
  const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / .8)), ry = Math.atan2(x1 - x0, z1 - z0); borders.push([x0, z0, x1, z1, dik + .12]);
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; if (gat !== undefined && Math.abs(t * l - gat) < .45) continue; const y = veld.hoog(x, z), g = new THREE.BoxGeometry(dik * .93, h, l / n + .06, 3, 4, 3), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const a = p.getX(k), b = p.getY(k), c = p.getZ(k), f = Math.sin(a * 9 + (i * .8 + c) * 7 + b * 5) * .035 + Math.sin((i * .8 + c) * 3.1 + b * 11) * .03; p.setXYZ(k, a * (1 + f * 1.6), b + (b > 0 ? f * .35 : 0), c); } g.computeVertexNormals(); leg('blad', g.rotateY(ry).translate(x, y + h / 2 - .03, z), kleur, 1);
    heggen.push({ x, y, z, ry, h, dik, l: l / n, kleur });
    const bx = Math.abs(Math.sin(ry)) * l / n / 2 + Math.abs(Math.cos(ry)) * dik / 2, bz = Math.abs(Math.cos(ry)) * l / n / 2 + Math.abs(Math.sin(ry)) * dik / 2; B(x - bx, y - .3, z - bz, x + bx, y + h, z + bz, 'heg'); }
}
export function hegLijn(p, dik, kleur, gaten = []) { // langs een gebogen lijn met oplopende hoogte, onderin openingen op kattenmaat
  let l0 = 0; for (let s = 0; s < p.length - 1; s++) { const [xa, za, ha] = p[s], [xb, zb, hb] = p[s + 1], l = Math.hypot(xb - xa, zb - za), n = Math.max(1, Math.round(l / .7)), ry = Math.atan2(xb - xa, zb - za); borders.push([xa, za, xb, zb, dik + .12]);
    for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = xa + (xb - xa) * t, z = za + (zb - za) * t, h = ha + (hb - ha) * t, w = l0 + t * l, open = gaten.some(q => Math.abs(w - q) < .4), y = veld.hoog(x, z) + (open ? .46 : 0), hh = h - (open ? .46 : 0), g = new THREE.BoxGeometry(dik * .93, hh, l / n + .1, 3, 5, 3), q = g.attributes.position;
      for (let k = 0; k < q.count; k++) { const a = q.getX(k), b = q.getY(k), c = q.getZ(k), f = Math.sin(a * 9 + (w + c) * 7 + b * 5) * .035 + Math.sin((w + c) * 3.1 + b * 11) * .03; q.setXYZ(k, a * (1 + f * 1.6), b + (b > 0 ? f * .35 : 0) + (b / hh + .5) * (hb - ha) / l * c, c); } g.computeVertexNormals(); leg('blad', g.rotateY(ry).translate(x, y + hh / 2 - .03, z), kleur, 1); heggen.push({ x, y, z, ry, h: hh, dik, l: l / n, kleur });
      const bx = Math.abs(Math.sin(ry)) * l / n / 2 + Math.abs(Math.cos(ry)) * dik / 2, bz = Math.abs(Math.cos(ry)) * l / n / 2 + Math.abs(Math.sin(ry)) * dik / 2; B(x - bx, open ? y : y - .3, z - bz, x + bx, y + hh, z + bz, 'heg'); } l0 += l; }
}
function schutting(p, h, k) { // planken met palen, h per stuk
  for (let s = 0; s < p.length - 1; s++) { const [xa, za] = p[s], [xb, zb] = p[s + 1], l = Math.hypot(xb - xa, zb - za), n = Math.round(l / .145), ry = Math.atan2(-(zb - za), xb - xa); for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = xa + (xb - xa) * t, z = za + (zb - za) * t; leg('plank', new THREE.BoxGeometry(.13, h[s], .022).translate((i % 5) * 1.1, 0, 0).rotateY(ry).translate(x - Math.cos(ry) * (i % 5) * 1.1, veld.hoog(x, z) + h[s] / 2 + .04, z + Math.sin(ry) * (i % 5) * 1.1), k, 1.1); }
    const m = Math.ceil(l / 1.8); for (let i = 0; i <= m; i++) { const t = i / m, x = xa + (xb - xa) * t, z = za + (zb - za) * t, y = veld.hoog(x, z); doos('stof', k, x - .045, y - .2, z - .045, x + .045, y + h[s] + .1, z + .045); if (i < m) { const x2 = xa + (xb - xa) * (i + 1) / m, z2 = za + (zb - za) * (i + 1) / m; B(Math.min(x, x2) - .04, y - .4, Math.min(z, z2) - .04, Math.max(x, x2) + .04, y + h[s] + .04, Math.max(z, z2) + .04, 'schut'); } } }
}
// ---------- voertuigen
export const wagens = [];
export function auto(x, z, ry, kleur, nr) { // de vorm komt uit een 3D model, hier de plek en de botsblokken
  const c = Math.cos(ry) > 0 ? 1 : -1, ya = veld.hoog(x, z + c * 1.35), yb = veld.hoog(x, z - c * 1.35), y = (ya + yb) / 2; wagens.push({ x, y: y - .025, z, ry, kleur, hel: Math.atan2(ya - yb, 2.7) }); B(x - .86, y, z - 2.15, x + .86, y + .95, z + 2.15, 'auto'); const a = z - c * 1.75, b = z + c * .35; B(x - .66, y + .9, Math.min(a, b), x + .66, y + 1.5, Math.max(a, b), 'auto'); if (nr !== undefined) (plek.motorkap ||= []).push({ x, y: y + .95, z: z + c * 1.5, nr });
}
function eigenErf() {
  const h0 = (x, z) => veld.hoog(x, z);
  // gevels: botsing, ramen, erker, deuren
  B(.5, -1, -6.25, 9.8, 3.1, 2.47, 'huis'); B(9.8, -1, -2.1, 10.14, 3.1, 2.47, 'huis'); B(-2.88, -1, -1.87, .5, 3.0, 2.47, 'huis'); B(-14.3, -1, 4.35, -4.35, 2.6, 10.5, 'schuur');
  const wit = 0xf4f3ee; doos('kaal', wit, -.32, .0, 2.36, .62, .01, 2.4);
  raam(2.15, 1.12, 2.5, 1.62, 2.1, 0, 2, wit, 1); raam(7.5, 1.6, 2.5, 1.6, 1.3, 0, 0); raam(5, 1.6, 2.5, 1, 1.3, 0, 1); raam(9.83, 1.55, -4.2, 1.7, 1.5, PI / 2, 0); raam(7.45, 1.58, -6.28, 1.1, 1.4, PI, 1); raam(3.6, 1.58, -6.28, 1.2, 1.4, PI, 0); raam(10.15, 4.3, .2, 1.7, 1.35, PI / 2, 1, wit, 2); raam(-2.88, 1.5, .9, 1.1, 1.1, -PI / 2, 2);
  // erker met schuine zijden: stenen borstwering, schuiframen, plat dak met brede witte rand
  { const vm = (o, y0, y1, m, k) => { const P = [[10.05, -1.5 - o], [10.95 + o, -1.1 - o * .8], [10.95 + o, 1.3 + o * .8], [10.05, 1.62 + o]], n = P.length; for (let i = 0; i < n - 1; i++) { const a = P[i], b = P[i + 1]; vlak(m, k, [[[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]]], uvM[m] || 1, V3((a[0] + b[0]) / 2 - 10, 0, (a[1] + b[1]) / 2)); } vlak(m, k, [P.map(p => [p[0], y1, p[1]])], 1, op3); };
    vm(0, -.3, .82, 'steen', 0xffffff); vm(.06, .82, .9, 'kaal', wit); vm(-.03, .9, 2.8, 'kaal', wit); vm(.12, 2.74, 3.12, 'kaal', wit); vm(.05, 3.12, 3.15, 'effen', 0x6a6c70);
    const ruit = (x, z, w, ry, sp) => { raam(x, 1.83, z, w, 1.8, ry, 0, wit, sp, 0); leg('kaal', new THREE.BoxGeometry(w, .07, .09).translate(0, .28, .05).rotateY(ry).translate(x, 1.83, z), wit); }; ruit(10.96, .1, 2.2, PI / 2, 2); ruit(10.53, 1.48, .74, .34, 0); ruit(10.53, -1.33, .74, 2.72, 0); B(10.05, -.5, -1.5, 11.0, 3.15, 1.6, 'huis');
    for (const [z0, z1] of [[-.75, .2], [.3, 1.2]]) { doos('kaal', 0xe9e7e0, 11.2, 0, z0, 11.62, .42, z1); doos('stof', 0x33271d, 11.24, .36, z0 + .04, 11.58, .425, z1 - .04); B(11.2, 0, z0, 11.62, .42, z1, 'pot'); } }
  // kattenluik
  doos('kaal', 0xf3f1ea, 1.58, .03, 2.45, 1.92, .37, 2.56); leg('kaal', new THREE.PlaneGeometry(.22, .24).translate(1.75, .2, 2.565), 0x59636b);
  // goten, boeiboorden en witte randen langs het platte dak van de grote dakkapel
  const boei = (x0, y0, z0, x1, y1, z1) => doos('kaal', wit, x0, y0, z0, x1, y1, z1);
  boei(.3, 3.02, 2.5, 10.28, 3.2, 2.66); boei(.3, 2.92, -6.5, 10.04, 3.08, -6.36); boei(9.98, 2.92, -6.5, 10.12, 3.08, -2.2); boei(-3, 2.86, -1.98, .5, 3.05, -1.86); boei(-3, 2.86, 2.44, .5, 3.05, 2.56); boei(-3, 2.86, -1.98, -2.86, 3.05, 2.56);
  boei(.16, 5.42, -5.44, 8.36, 5.64, -5.34); boei(8.28, 5.42, -5.44, 8.38, 5.64, -.5); boei(.14, 5.42, -5.44, .24, 5.64, -.5);
  // twee kleine platte dakkapellen: een aan de straat, een aan de tuinkant
  const kapel = (x0, z0, x1, z1, kant) => { doos('kaal', 0xdfe0de, x0, 3.3, z0, x1, 4.86, z1); boei(x0 - .1, 4.86, z0 - .1, x1 + .1, 5.02, z1 + .1); doos('effen', 0x66686c, x0 - .02, 5.0, z0 - .02, x1 + .02, 5.035, z1 + .02); if (kant) raam(x1 + .02, 4.2, (z0 + z1) / 2, z1 - z0 - .3, .95, PI / 2, 1, wit, 1, 0); else raam((x0 + x1) / 2, 4.2, z0 - .02, x1 - x0 - .3, .95, PI, 1, wit, 2, 0); }; kapel(3.35, -6.3, 5.6, -5.2, 0); kapel(8.2, -5.2, 9.75, -3.3, 1);
  // laag blok en de witte buitenunit naast de aanbouw
  doos('steen', 0xffffff, -4.15, -.2, .05, -2.88, 2.35, 2.0); boei(-4.22, 2.35, -.02, -2.88, 2.47, 2.07); doos('effen', 0x66686c, -4.12, 2.46, .06, -2.9, 2.49, 1.98); B(-4.15, -.2, .05, -2.88, 2.47, 2.0, 'huis'); doos('kaal', 0xeceded, -3.65, .12, -1.5, -3.25, 1.0, -.4); leg('kaal', new THREE.CylinderGeometry(.34, .34, .02, 26).rotateZ(PI / 2).translate(-3.66, .56, -.95), 0x3a3d40); doos('stof', 0x6a6a68, -3.7, 0, -1.45, -3.2, .12, -.45); B(-3.65, 0, -1.5, -3.25, 1, -.4, 'unit');
  const pijp = (x, z, y1, op, hoek) => { buis('kaal', 0x9aa3ad, x, 0, y1, z, .045); for (let y = .5; y < y1; y += .9) buis('kaal', 0x7d8792, x, y, y + .06, z, .06); palen.push({ x, z, r: .045, y0: 0, top: y1 - .1, op, hoek, naam: 'pijp' }); }; pijp(-1.6, 2.56, 2.95, [-1.6, 3.02, 2.2], 0); pijp(-6.2, 4.24, 2.7, null, PI);
  // vijf zonnepanelen op de dakkapel, de pijp van de haard ertussen
  for (let i = 0; i < 5; i++) { const x = 1.3 + i * 1.5; leg('lak', new THREE.BoxGeometry(1.32, .05, 1.75).rotateX(.14).translate(x, 5.86, -3.15), 0x18202e); leg('kaal', new THREE.BoxGeometry(1.36, .035, 1.79).rotateX(.14).translate(x, 5.845, -3.15), 0x2b2e34); for (const z of [-3.85, -2.45]) doos('kaal', 0x8d9298, x - .6, 5.58, z - .03, x + .6, 5.86 - (z + 3.15) * .14, z + .03); }
  buis('kaal', 0xb5603c, 5.7, 5.5, 6.15, -1.4, .17, .15, 14); buis('kaal', 0x9a5234, 5.7, 6.15, 6.22, -1.4, .2, .2, 14); buis('metaal', 0x8b8f98, 5.7, 6.2, 6.42, -1.4, .1, .1, 12); B(5.53, 5.4, -1.57, 5.87, 6.22, -1.23, 'schoorsteen'); plek.schoorsteen = [5.7, 6.5, -1.4];
  // zwembad, in de winter onder een grijs zeil
  const rand = (a, b, c, d) => doos('stof', 0xb4b5b1, a, -.06, b, c, .1, d); rand(-.45, 7.3, 7.05, 7.6); rand(-.45, 10.6, 7.05, 10.9); rand(-.45, 7.3, -.15, 10.9); rand(6.8, 7.3, 7.05, 10.9); const z = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 3.05, 90, 8).rotateX(-PI / 2), M.zeil); { const p = z.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(p.getX(i) * 1.6) * Math.cos(p.getZ(i) * 1.1) * .012); z.geometry.computeVertexNormals(); } z.position.set(3.3, .085, 9.1); z.receiveShadow = true; G.add(z); buis('metaal', 0xd4d7da, 7.0, .1, .75, 8.1, .02); buis('metaal', 0xd4d7da, 7.0, .1, .75, 8.6, .02); doos('metaal', 0xd4d7da, 6.98, .73, 8.1, 7.02, .77, 8.6); B(-.4, -.5, 7.35, 7.1, .1, 10.85, 'ijs'); plek.bad = [3.35, .1, 9.1];
  // tuintafel met stoelen en loungeset
  const hout = 0x8a6a4c; doos('plank', hout, -1.7, .7, 3.5, .9, .75, 4.4); for (const x of [-1.55, .75]) for (const q of [3.6, 4.3]) doos('plank', hout, x - .04, 0, q - .04, x + .04, .7, q + .04); B(-1.7, .66, 3.5, .9, .75, 4.4, 'tafel2'); for (const x of [-1.1, -.1]) for (const s of [-1, 1]) { const q = 3.95 + s * .85; if (s < 0) continue; doos('plank', 0x5a5f6a, x - .22, .42, q - .22, x + .22, .46, q + .22); doos('plank', 0x5a5f6a, x - .22, .46, q + .18, x + .22, .92, q + .22); for (const a of [-.19, .19]) for (const b of [-.19, .19]) doos('kaal', 0x33363d, x + a - .015, 0, q + b - .015, x + a + .015, .42, q + b + .015); B(x - .22, .38, q - .22, x + .22, .46, q + .22, 'stoel'); B(x - .22, .46, q + .18, x + .22, .92, q + .22, 'rug'); }
  doos('plank', 0x6d6259, 5.6, 0, 5.3, 7.4, .34, 6.1); doos('effen', 0x59606d, 5.62, .34, 5.32, 7.38, .46, 6.08); B(5.6, 0, 5.3, 7.4, .46, 6.1, 'bank2'); doos('plank', 0x6d6259, 5.6, 0, 6.1, 7.4, .8, 6.2); B(5.6, 0, 6.1, 7.4, .8, 6.2, 'rug');
  // vuurkorf
  buis('kaal', 0x24262b, 6.4, .0, .36, 4.2, .2, .3, 14); B(6.16, 0, 3.96, 6.64, .36, 4.44, 'vuur'); plek.vuur = [6.4, .42, 4.2];
  for (const [x, q] of [[9.4, 3.1], [9.4, 4.9], [-4.0, 11], [-4.1, 6.9]]) { buis('kaal', 0x3b3f48, x, 0, .42, q, .17, .22, 14); const b = new THREE.IcosahedronGeometry(.3, 2), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const f = 1 + Math.sin(p.getX(i) * 30 + p.getY(i) * 22) * .06; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } leg('blad', b.translate(x, .66, q), 0xffffff, .6); B(x - .2, 0, q - .2, x + .2, .9, q + .2, 'pot'); }
  // trampoline, ingegraven in het gazon met een grijze rand
  const tx = 14.8, tz = 9.6, ty = h0(tx, tz); { const g = new THREE.TorusGeometry(1.66, .15, 10, 56).scale(1, 1, .42).rotateX(PI / 2), q = g.translate(tx, ty + .06, tz); leg('stof', q, 0x7f868c); }
  const mat = plek.mat = new THREE.Mesh(new THREE.CircleGeometry(1.56, 48).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ color: 0x24282d, roughness: .8, side: 2 })); mat.position.set(tx, ty + .07, tz); mat.receiveShadow = true; G.add(mat); for (const [a, b] of [[1.6, .65], [1.2, 1.2], [.65, 1.6]]) B(tx - a, ty - .3, tz - b, tx + a, ty + .08, tz + b, 'tramp'); plek.tramp = [tx, ty + .08, tz];
  // heggen, precies langs de straat
  for (const [p, dik, k, gat] of HEG) hegLijn(p, dik, k, gat);
  // houten schutting om de hoek met kliko's, hek langs de parkeerplaats
  schutting([[18.3, 12.1], [18.3, 7.8], [25.6, 7.8]], [1.7, 1.5], 0x8a6c58); schutting([[-15.85, -2], [-15.85, 2.1], [-15.85, 11.8]], [1.3, 2.1], 0xd8d6cf);
  // schutting tussen oprit en terras, met een openstaand poortje
  for (const [a, b] of [[-4.4, -2.5]]) { doos('plank', 0x6d6259, a, 0, 2.42, a + .55, 1.75, 2.5); } doos('plank', 0x6d6259, -4.45, 0, 2.42, -4.37, 1.75, 3.05); B(-4.45, 0, 2.4, -3.85, 1.75, 2.5, 'schut'); B(-4.45, 0, 2.4, -4.37, 1.75, 3.05, 'schut'); buis('kaal', 0x3b3f48, -4.41, 0, 1.9, 4.28, .05); leg('plank', new THREE.BoxGeometry(1.05, 1.6, .05).rotateY(.5).translate(-4.9, .85, 3.3), 0x6d6259, 1.1);
  // houtstapel tegen de schuur: opstapje naar het schuurdak
  for (let r = 0; r < 6; r++) for (let i = 0; i < 9 - (r > 3 ? 4 : 0); i++) leg('effen', new THREE.CylinderGeometry(.09, .092, .5, 14).rotateZ(PI / 2).translate(-4.05, .1 + r * .17, 8.2 + i * .185 + (r % 2) * .05), [0x7a5638, 0x8f6a45, 0x65462e][(i + r) % 3]); B(-4.3, 0, 8.1, -3.8, .78, 9.9, 'hout'); B(-4.3, .78, 8.1, -3.8, 1.12, 9, 'hout'); doos('plank', 0x6d6259, -4.36, 1.95, 7.6, -3.7, 2.0, 9.6); B(-4.36, 1.9, 7.6, -3.7, 2.0, 9.6, 'afdak');
  // schuurramen en deur
  { const t = Math.atan(2.2 / 3); for (const x of [-13.3, -11.5, -8.4, -6.6]) { leg('kaal', new THREE.BoxGeometry(.86, .07, 1.06).rotateX(-t).translate(x, 4.85, 5.55), 0x3a3d42); leg('lak', new THREE.BoxGeometry(.72, .075, .92).rotateX(-t).translate(x, 4.86, 5.55), 0x9db4c8); } const u = Math.atan(2.4 / 3.2); for (let i = 0; i < 9; i++) leg('lak', new THREE.BoxGeometry(1.02, .05, 1.65).rotateX(u).translate(-13.6 + i * 1.07, 5.42, 8.32), 0x141c2c); }
  raam(-4.32, 1.3, 5.6, .9, 1.1, PI / 2, 1, 0x20242c); doos('plank', 0x8a6a4c, -9.6, 0, 4.24, -7.4, 2.2, 4.32); raam(-12, 1.3, 4.32, 1, 1, PI, 2, 0x20242c);
  // auto's op de oprit
  auto(-13.7, 0, PI, 0xffffff, 0); auto(-11.4, .2, PI, 0xf0f2f4, 1); auto(-5.95, -.2, PI, 0x222a3c, 2); auto(22.4, 11.3, PI, 0x5c6066);
  buis('kaal', 0x3b3f48, -6.5, 0, 1.0, -4.3, .03); doos('kaal', 0x3f4a44, -6.7, .95, -4.5, -6.3, 1.25, -4.1); B(-6.7, .95, -4.5, -6.3, 1.25, -4.1, 'bus');
}
function straat() {
  // lantaarns met witte kap
  for (const [x, z] of [[15, -4.35], [-16.4, -4.6], [34.7, 21]]) { const y = veld.hoog(x, z); buis('kaal', 0x8f949a, x, y, y + 4.1, z, .055, .04); leg('kaal', new THREE.CylinderGeometry(.22, .1, .34, 14).translate(x, y + 4.25, z), 0xf4f4f0); leg('kaal', new THREE.CylinderGeometry(.05, .26, .1, 14).translate(x, y + 4.47, z), 0xe4e6e6); B(x - .06, y, z - .06, x + .06, y + 4.4, z + .06, 'paal'); }
  for (const [x, z, k] of [[27.4, -10.9, 0xe9e9e4]]) { const y = veld.hoog(x, z); buis('kaal', 0x8f949a, x, y, y + .9, z, .03); doos('kaal', k, x - .18, y + .6, z - .03, x + .18, y + 1.05, z + .03); B(x - .06, y, z - .06, x + .06, y + 1, z + .06, 'paal'); }
  // overburen: afdak met vijf zonnepanelen, lichte dakplaat en kleine lichtkoepels, wit hek bij de dam over de sloot
  { const y = veld.hoog(-11, -15), dk = 2.75; doos('plank', 0x59483a, -14.4, y - .3, -20.6, -8.5, y + dk, -12.9); doos('effen', 0x54575c, -14.6, y + dk, -20.8, -8.3, y + dk + .12, -12.7); B(-14.6, y - .3, -20.8, -8.3, y + dk + .12, -12.7, 'schuur'); doos('kaal', 0xd8d4c8, -14.4, y + dk + .12, -16.1, -12.4, y + dk + .3, -13.1); for (let i = 0; i < 5; i++) { const z = -20.1 + i * 1.22; leg('lak', new THREE.BoxGeometry(2, .05, 1.1).rotateX(.09).translate(-9.75, y + dk + .3, z), 0x1a2434); leg('kaal', new THREE.BoxGeometry(2.06, .03, 1.16).rotateX(.09).translate(-9.75, y + dk + .28, z), 0xc4c8cc); } for (const [x, z] of [[-13.1, -19.8], [-11.9, -19.6], [-12, -17], [-11.7, -15.4], [-11.6, -13.7]]) { doos('kaal', 0x83888e, x - .42, y + dk + .1, z - .6, x + .42, y + dk + .34, z + .6); doos('lak', 0xc4d4e0, x - .36, y + dk + .34, z - .54, x + .36, y + dk + .38, z + .54); } doos('effen', 0x9aa0a8, -10.4, y + dk + .12, -14.6, -9.2, y + dk + .24, -12.9); }
  for (const [a, b] of [[-16, -13.7], [-13.7, -11.5]]) { const x = 19.55; for (const z of [a, b]) { const y = veld.hoog(x, z); doos('kaal', 0xf0f0ea, x - .05, y - .4, z - .05, x + .05, y + 1.1, z + .05); } const y = Math.max(veld.hoog(x, a), veld.hoog(x, b)); if (a < -14) for (const q of [.45, .9]) doos('kaal', 0xf0f0ea, x - .02, y + q, a, x + .02, y + q + .09, b); }
  { const x = 12, z = -19.5, y = veld.hoog(x, z); doos('plank', 0x8a6a4c, x - .8, y + .4, z - .2, x + .8, y + .46, z + .2); doos('plank', 0x8a6a4c, x - .8, y + .6, z - .24, x + .8, y + .85, z - .2); for (const a of [-.65, .65]) doos('kaal', 0x3b3f48, x + a - .03, y - .1, z - .18, x + a + .03, y + .4, z + .18); B(x - .8, y + .36, z - .24, x + .8, y + .46, z + .2, 'bank2'); plek.bankje = [x, y + .46, z]; }
  // schuur en caravan van de zuiderburen, beide dakvlakken gegolfd grijs
  doos('steen', 0xe6cfc0, -15.6, -.3, 12.5, -4.9, 2.7, 18.1); vlak('steen', 0xe6cfc0, [[[-4.9, 2.6, 12.5], [-4.9, 2.6, 18.1], [-4.9, 5.3, 15.3]]], 1.05, V3(1, 0, 0)); for (const s of [-1, 1]) { vlak('pang', 0xf4efe8, [[[-15.8, 2.6, 15.3 + s * 3.05], [-4.7, 2.6, 15.3 + s * 3.05], [-4.7, 5.5, 15.3], [-15.8, 5.5, 15.3]]], 1, op3); const a = [-4.68, 2.5, 15.3 + s * 3.1], b = [-4.68, 5.42, 15.3], l = Math.hypot(2.92, 3.1); leg('kaal', new THREE.BoxGeometry(.07, .2, l).rotateX(s * Math.atan(2.92 / 3.1)).translate(-4.68, 4.0, 15.3 + s * 1.55), wit2); } for (const x of [-12.9, -10.4]) leg('lak', new THREE.BoxGeometry(.9, .06, 1.4).rotateX(-Math.atan(2.9 / 3.05)).translate(x, 4.03, 13.75), 0x8fa4b4);
  B(-15.8, -.3, 12.4, -4.7, 2.7, 18.2, 'schuur'); B(-15.8, 2.7, 12.2, -4.7, 5.5, 18.4, 'dak', (x, z) => 5.5 - Math.abs(z - 15.3) * .95); raam(-4.87, 1.25, 16.6, 1.7, 1.5, PI / 2, 1, 0xf3f1ea, 1);
  { // caravan met ronde neus, ramen van rookglas en een dissel
    const y = veld.hoog(.3, 16.3), v = new THREE.Shape(); v.moveTo(-2.2, .42); v.lineTo(1.75, .42); v.bezierCurveTo(2.2, .5, 2.34, 1.0, 2.24, 1.35); v.bezierCurveTo(2.1, 2.1, 1.75, 2.42, 1.2, 2.5); v.lineTo(-1.75, 2.52); v.bezierCurveTo(-2.1, 2.5, -2.2, 2.3, -2.24, 1.9); v.closePath();
    leg('lak', new THREE.ExtrudeGeometry(v, { depth: 1.96, bevelEnabled: true, bevelSize: .06, bevelThickness: .07, bevelSegments: 3, curveSegments: 10 }).translate(.3, y, 15.32), 0xf4f5f4);
    for (const s2 of [-1, 1]) { const z = 16.3 + s2 * 1.056; doos('kaal', 0x9aa3ab, -1.8, y + .98, z - .006, 2.3, y + 1.04, z + .006); doos('kaal', 0x3f6184, -1.8, y + .86, z - .006, 2.36, y + .95, z + .006); for (const [a, b] of [[-1.5, -.6], [.7, 1.7]]) { doos('kaal', 0x24272b, a - .04, y + 1.36, z - .012, b + .04, y + 1.99, z + .012); doos('lak', 0x2c3a44, a, y + 1.4, z - .02, b, y + 1.95, z + .02); } leg('kaal', new THREE.CylinderGeometry(.31, .31, .2, 20).rotateX(PI / 2).translate(.2, y + .31, 16.3 + s2 * .93), 0x15161a); leg('kaal', new THREE.CylinderGeometry(.19, .19, .21, 16).rotateX(PI / 2).translate(.2, y + .31, 16.3 + s2 * .93), 0xb8bcc0); }
    doos('kaal', 0xc9cbc8, -.42, y + .5, 15.235, .28, y + 2.2, 15.25); doos('lak', 0x2c3a44, -.28, y + 1.45, 15.225, .14, y + 1.95, 15.26); leg('lak', new THREE.BoxGeometry(.03, .6, 1.4).rotateZ(.3).translate(2.5, y + 1.75, 16.3), 0x2c3a44);
    leg('kaal', new THREE.BoxGeometry(1.2, .07, .07).rotateY(.34).translate(3, y + .44, 16.1), 0x3a3d42); leg('kaal', new THREE.BoxGeometry(1.2, .07, .07).rotateY(-.34).translate(3, y + .44, 16.5), 0x3a3d42); buis('kaal', 0x6a6e72, 3.42, y + .02, y + .75, 16.3, .03); for (const z of [15.75, 16.85]) doos('lak', 0xb02018, -1.98, y + .75, z - .1, -1.93, y + 1.05, z + .1); }
  B(-1.8, .5, 15.25, 2.6, 2.55, 17.35, 'auto');
}
// lichtjes langs de goot en de erker
function lichtjes() {
  const p = [], c = [], kl4 = [[1, .55, .2], [1, .75, .4], [1, .3, .22], [.45, .8, 1]], lijn = (a, b, zak, n, bont) => { for (let i = 0; i <= n; i++) { const t = i / n; p.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.abs(Math.sin(t * PI * zak)) * .12, a[2] + (b[2] - a[2]) * t); c.push(...(bont ? kl4[i % 4] : kl4[1])); } };
  lijn([.5, 3.0, 2.7], [10.3, 3.0, 2.7], 6, 66); lijn([11.1, 2.72, -1.2], [11.1, 2.72, 1.4], 3, 20);
  for (const q of lichtpunt) { p.push(q[0], q[1], q[2]); c.push(q[3], q[4], q[5]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const t = doek(32, 32, q => { const r = q.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(.25, 'rgba(255,255,255,.8)'); r.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = r; q.fillRect(0, 0, 32, 32); });
  const o = new THREE.Points(g, new THREE.PointsMaterial({ map: t, vertexColors: true, size: .16, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); o.frustumCulled = false; G.add(o); plek.lichtjes = o;
}
export async function maakTuin(mobiel, autoGeo) {
  const D = await (await fetch('assets/buurt.json')).json(); maakHoogte(D); gebouwen(D); eigenErf(); straat(); bomenbouw(D); aankleding(); inrichting();
  grond(D); lichtjes(); const sch = plek.schuurdak; if (sch) { const p = palen.find(q => !q.op); p.top = sch.hoog(-6.2, 4.6) - .05; p.op = [-6.2, sch.hoog(-6.2, 4.65), 4.65]; }
  for (const k in hoop) { const m = new THREE.Mesh(mergeGeometries(hoop[k]), M[k]); m.castShadow = true; m.receiveShadow = true; m.name = k; G.add(m); }
  for (const k in M) if (!M[k].name) M[k].name = k; { const m = new THREE.Mesh(mergeGeometries(glas), M.glas); m.name = 'glas'; G.add(m); }
  { const m = new THREE.InstancedMesh(autoGeo.geometry, M.auto, wagens.length), O = new THREE.Object3D(); wagens.forEach((w, i) => { O.position.set(w.x, w.y, w.z); O.rotation.set(0, w.ry + PI / 2, w.hel || 0, 'YXZ'); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, new THREE.Color(w.kleur)); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; G.add(m); }
  groenAf(D, mobiel); veld.grens = [-17.5, -24.5, 35.2, 18.4]; return G;
}
