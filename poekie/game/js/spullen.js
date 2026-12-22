// Losse spullen: vazen, glazen, fruit, ballen, kerstballen. Alles kan vallen, rollen en soms breken.
import * as THREE from 'three';
import { mergeGeometries } from '../utils/BufferGeometryUtils.js';
import { scene, wereld, boomp, schudBoom } from './wereld.js';
import { bolStap, grond } from './fysica.js';
import { fxs, speel } from './geluid.js';

const R = (a, b) => a + Math.random() * (b - a), PI = Math.PI;
export const spullen = [], ballen = [];
export const gebeurtenis = { val: () => {}, bal: () => {} };
const kleurMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, side: THREE.DoubleSide });
const M = {};
// kleine bouwdoos: geometrie met kleur
function kl(g, c) { g = g.index ? g.toNonIndexed() : g; const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
const draai = (p, s = 24) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), s);
const op = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return g; };
const buis = (p, r = .002) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(...q))), 10, r, 5);
const blad = (l, b) => { const g = new THREE.PlaneGeometry(b, l, 2, 5); g.translate(0, l / 2, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / l; p.setX(i, p.getX(i) * Math.sin(Math.min(1, t * 1.05 + .08) * PI) ** .6); p.setZ(i, t * t * l * .45 - Math.abs(p.getX(i)) * .3); } g.computeVertexNormals(); return g; };

const soorten = {
  delft: () => ({ g: draai([[0, 0], [.045, 0], [.05, .01], [.075, .07], [.078, .11], [.05, .155], [.03, .168], [.036, .18], [.028, .186]]), m: M.delft, h: .19, r: .075, breek: '#dfe8f4' }),
  gember: () => ({ g: mergeGeometries([draai([[0, 0], [.05, 0], [.06, .012], [.092, .1], [.088, .15], [.05, .19], [.05, .205]]), draai([[.058, .2], [.06, .222], [.035, .245], [.012, .25], [.014, .27], [0, .275]])]), m: M.delft, h: .275, r: .09, breek: '#dfe8f4' }),
  theepot: () => ({ g: mergeGeometries([draai([[0, 0], [.05, 0], [.085, .045], [.08, .085], [.045, .11], [.014, .118], [.016, .134], [0, .137]]), buis([[.075, .045, 0], [.115, .06, 0], [.128, .1, 0]], .011), buis([[-.07, .09, 0], [-.125, .095, 0], [-.122, .045, 0], [-.076, .035, 0]], .007)].map(g => (g = g.index ? g.toNonIndexed() : g))), m: M.delft, h: .137, r: .08, breek: '#dfe8f4' }),
  glas: () => ({ g: draai([[0, .004], [.029, .004], [.036, .115], [.034, .115], [.028, .009], [0, .009]], 20), m: M.glas, h: .115, r: .036, breek: '#cfe6ea' }),
  mok: () => ({ g: kl(mergeGeometries([draai([[0, 0], [.036, 0], [.041, .012], [.041, .092], [.037, .092], [.036, .02], [0, .016]], 24), op(new THREE.TorusGeometry(.024, .006, 8, 18), .048, .048, 0)]), '#b9502f'), h: .092, r: .042, breek: '#b9502f' }),
  kaars: () => ({ g: mergeGeometries([kl(draai([[0, 0], [.05, 0], [.052, .008], [.03, .014]], 20), '#a8864e'), kl(new THREE.CylinderGeometry(.026, .026, .11, 18).translate(0, .066, 0), '#f1e6cf'), kl(new THREE.CylinderGeometry(.0015, .0015, .014, 5).translate(0, .127, 0), '#222222')]), h: .125, r: .045 }),
  orchidee: () => {
    const d = [kl(draai([[0, 0], [.05, 0], [.062, .095], [.056, .095], [.05, .08], [0, .08]], 20), '#4a4e55')];
    for (let i = 0; i < 5; i++) d.push(kl(op(blad(.17, .055), 0, .085, 0, .75, i * 1.26), '#3f6b3e'));
    for (const s of [-1, 1]) { d.push(kl(buis([[0, .09, 0], [.02 * s, .26, .01], [.07 * s, .4, .03], [.14 * s, .43, .06]], .0028), '#5f7a45'));
      for (let i = 0; i < 5; i++) { const t = .55 + i * .11, x = s * (.05 + (t - .55) * .22), y = .36 + Math.sin(t * 2.6) * .055 - i * .004; for (let k = 0; k < 5; k++) d.push(kl(op(new THREE.CircleGeometry(.015, 8).scale(1, 1.35, 1).translate(0, .016, 0), x, y, .045 + i * .006, -.2, 0, 0).toNonIndexed().applyMatrix4(new THREE.Matrix4().makeTranslation(-x, -y, 0)).applyMatrix4(new THREE.Matrix4().makeRotationZ(k * 1.257)).applyMatrix4(new THREE.Matrix4().makeTranslation(x, y, 0)), k % 2 ? '#fbf6f8' : '#f0dfea')); d.push(kl(new THREE.SphereGeometry(.0065, 8, 6).translate(x, y, .055 + i * .006), '#c2478c')); } }
    return { g: mergeGeometries(d.map(g => { g = g.index ? g.toNonIndexed() : g; return g; })), h: .3, r: .065, breek: '#4a4e55' };
  },
  parel: () => { // grote zwarte vaas met Poekie met de parel, pluimen erin
    const v = draai([[0, 0], [.09, 0], [.1, .012], [.135, .12], [.14, .2], [.115, .3], [.07, .345], [.078, .36]], 40), u = v.attributes.uv; for (let i = 0; i < u.count; i++) { u.setX(i, (u.getX(i) * 2.6) % 1.3 - .0); u.setY(i, 1 - Math.min(1, v.attributes.position.getY(i) / .345)); }
    const d = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .05 + (i % 3) * .05, h = R(.62, .84); d.push(kl(buis([[0, .3, 0], [Math.sin(a) * r * .5, .5, Math.cos(a) * r * .5], [Math.sin(a) * r * 1.7, h, Math.cos(a) * r * 1.7]], .0025), '#b99b6d')); for (let k = 0; k < 26; k++) { const t = k / 26, q = r * (1.0 + t * .75), y = L(h - .2, h + .09, t), w = Math.sin(t * PI) * .035 + .008; d.push(kl(op(blad(.05, .012), Math.sin(a) * q + R(-w, w), y, Math.cos(a) * q + R(-w, w), R(.2, .9), R(0, 6.3)), k % 3 ? '#e2cda4' : '#cdb287')); } }
    return { g: v, m: M.parel, extra: mergeGeometries(d.map(g => g.index ? g.toNonIndexed() : g)), h: .36, r: .135, breek: '#15161c', groot: true };
  },
  schaal: () => ({ g: kl(draai([[0, 0], [.06, 0], [.15, .055], [.146, .06], [.055, .01], [0, .01]], 32), '#2b2b2f'), h: .06, r: .12 }),
  appel: () => ({ g: mergeGeometries([kl(new THREE.SphereGeometry(.037, 18, 14).scale(1, .9, 1).translate(0, .033, 0), ['#b5282a', '#c94a2c', '#8fae3a'][Math.floor(R(0, 3))]), kl(new THREE.CylinderGeometry(.0018, .0018, .016, 5).translate(0, .07, 0), '#4b3522')].map(g => g)), h: .066, r: .036, rond: true }),
  sinaas: () => ({ g: kl(new THREE.SphereGeometry(.039, 18, 14).translate(0, .039, 0), '#e8892b'), h: .078, r: .039, rond: true }),
  boek: () => ({ g: mergeGeometries([kl(new THREE.BoxGeometry(.15, .03, .21).translate(0, .015, 0), '#2d6f86'), kl(new THREE.BoxGeometry(.144, .024, .212).translate(.004, .015, 0), '#f0e9da')]), h: .03, r: .08, plat: true }),
  bril: () => ({ g: kl(mergeGeometries([op(new THREE.TorusGeometry(.022, .0022, 6, 22), -.027, .024, 0), op(new THREE.TorusGeometry(.022, .0022, 6, 22), .027, .024, 0), buis([[-.049, .03, 0], [-.052, .032, -.06], [-.05, .006, -.11]], .0018), buis([[.049, .03, 0], [.052, .032, -.06], [.05, .006, -.11]], .0018)].map(g => g.toNonIndexed())), '#2a1d16'), h: .046, r: .05, plat: true }),
  afstand: () => ({ g: mergeGeometries([kl(new THREE.BoxGeometry(.045, .017, .17).translate(0, .009, 0), '#1b1c20'), kl(new THREE.CylinderGeometry(.007, .007, .004, 10).translate(0, .019, -.06), '#c33a32')]), h: .02, r: .05, plat: true }),
};
const L = (a, b, t) => a + (b - a) * t;
// waar alles staat: soort, x, y, z, draaiing
const plek = [
  ['parel', 5.9, .78, .02, 2.2], ['glas', 5.12, .78, .28], ['glas', 6.62, .78, -.27], ['kaars', 5.3, .78, -.02], ['kaars', 6.5, .78, .06], ['delft', 7.1, .78, .12], ['bril', 6.85, .78, .3, 1],
  ['schaal', 2.95, .96, -.3], ['appel', 2.9, .975, -.3], ['appel', 2.99, .975, -.26], ['sinaas', 2.95, .975, -.36], ['mok', 3.22, .96, .1, 2], ['mok', 4.12, .96, -.38, 4],
  ['gember', 5.74, .9, -2.52], ['gember', 5.71, .9, -2.76], ['delft', 5.02, 1.85, 2], ['orchidee', 5.4, 1.85, 2, 3.1],
  ['orchidee', 7.05, .953, 2.13, 3.1], ['delft', 7.5, .953, 2.13], ['orchidee', 7.95, .953, 2.13, 3.1], ['orchidee', 9.93, .803, -5.05, -1.57], ['orchidee', 9.93, .803, -3.85, -1.57], ['kaars', 9.92, .803, -4.45],
  ['orchidee', 7.55, .853, -6.6, 0], ['kaars', 7.82, .853, -6.6], ['theepot', 7.25, .45, -4.42, 2.6], ['delft', 7.66, .45, -4.78], ['glas', 7.62, .45, -4.44], ['kaars', 7.42, .465, -4.62], ['afstand', 7.4, .45, -4.86, 1.1],
  ['boek', 5.74, .42, -4.98, .2], ['mok', 5.76, .45, -4.98, 1], ['delft', 10.86, .753, -.55], ['kaars', 10.86, .753, .5],
];
export function maakSpullen() {
  M.k = kleurMat(); M.delft = new THREE.MeshStandardMaterial({ map: wereld.delft, roughness: .16, side: THREE.DoubleSide }); wereld.delft.repeat.set(2, 1);
  M.parel = new THREE.MeshStandardMaterial({ map: wereld.parel, roughness: .22 }); M.glas = new THREE.MeshStandardMaterial({ color: 0xd8f0f4, transparent: true, opacity: .32, roughness: .03, side: THREE.DoubleSide, depthWrite: false });
  const cache = {};
  for (const [s, x, y, z, ry = 0] of plek) {
    const d = s === 'appel' ? soorten[s]() : (cache[s] ||= soorten[s]()); const mesh = new THREE.Mesh(d.g, d.m || M.k); if (d.extra) mesh.add(new THREE.Mesh(d.extra, M.k));
    voeg({ s, d, mesh, thuis: new THREE.Vector3(x, y, z), ry });
  }
  // kerstballen
  const kleuren = [0xc22a30, 0xd9a13d, 0xb8643a, 0xe9e2d2, 0x7d1620], g = mergeGeometries([new THREE.SphereGeometry(.036, 20, 14), new THREE.CylinderGeometry(.009, .009, .012, 8).translate(0, .039, 0)]), mm = kleuren.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .16, metalness: .55, emissive: c, emissiveIntensity: .16 }));
  boomp.haken.forEach((h, i) => { const mesh = new THREE.Mesh(g, mm[i % 5]); voeg({ s: 'kerstbal', d: { h: .072, r: .036, rond: true, licht: true }, mesh, thuis: h, ry: 0, boom: true }); });
  // balletjes
  const bal = (x, z, r, c, veer, streep) => { const t = doekBal(c, streep), mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), new THREE.MeshStandardMaterial({ map: t, roughness: .75 })); const o = { s: 'bal', d: { h: r * 2, r, rond: true, bal: true, veer }, mesh, thuis: new THREE.Vector3(x, .001, z), ry: 0 }; voeg(o); o.staat = 'los'; ballen.push(o); };
  bal(6.75, -5.3, .042, '#3f9a4c', .62, '#d8e8a0'); bal(8.3, -1.4, .046, '#c9433c', .6, '#f3e6cf'); bal(3.2, -1.4, .038, '#f0d24c', .72, '#e08b2c'); bal(5, 1.5, .05, '#4b74b8', .5, '#dfe6f5');
}
function doekBal(a, b) { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.fillStyle = a; g.fillRect(0, 0, 128, 64); g.strokeStyle = b; g.lineWidth = 5; for (let i = 0; i < 3; i++) { g.beginPath(); for (let x = 0; x <= 128; x += 4) g.lineTo(x, 14 + i * 18 + Math.sin(x / 128 * PI * 4 + i) * 6); g.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function voeg(o) { o.p = new THREE.Vector3(); o.v = new THREE.Vector3(); o.q = o.mesh.quaternion; o.w = new THREE.Vector3(); o.slaap = 0; scene.add(o.mesh); spullen.push(o); herstel(o); }
export function herstel(o) { o.mesh.visible = true; o.v.set(0, 0, 0); o.w.set(0, 0, 0); o.gevallen = false; o.klok = 0; o.staat = o.d.bal ? 'los' : 'staat'; o.p.copy(o.thuis); o.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), o.ry); if (o.boom) { boomp.groep.add(o.mesh); o.mesh.position.copy(o.p); } else if (o.d.bal) { o.p.y += o.d.r; o.mesh.position.copy(o.p); } else { if (o.mesh.parent !== scene) scene.add(o.mesh); o.mesh.position.copy(o.p); licht(o); } }
const kk = new THREE.Color(); function licht() {}

const wp = new THREE.Vector3(), as = new THREE.Vector3(), dq = new THREE.Quaternion();
export function los(o, v) { // van staan naar vallen
  if (o.staat === 'stuk') return; if (o.staat === 'staat') { if (o.boom) { o.mesh.getWorldPosition(o.p); scene.attach(o.mesh); o.p.y -= 0; } else o.p.y += o.d.h / 2; o.staat = 'los'; o.y0 = o.p.y; }
  o.v.add(v); o.slaap = 0; o.w.set(v.z, R(-1, 1), -v.x).multiplyScalar(o.d.rond ? 1 / o.d.r : 7);
}
export function raakPunt(o, uit) { if (o.boom && o.staat === 'staat') return o.mesh.getWorldPosition(uit); uit.copy(o.p); if (o.staat === 'staat') uit.y += o.d.h / 2; return uit; }
// klap met het pootje
export function tikRond(punt, richting, bereik, kracht) {
  let n = 0; for (const o of spullen) { if (o.staat === 'stuk') continue; raakPunt(o, wp); const d = wp.distanceTo(punt); if (d > bereik + o.d.r) continue; const v = richting.clone().multiplyScalar(kracht * (o.d.groot ? .55 : 1) * R(.85, 1.15)); v.y = o.d.bal ? R(.8, 1.9) : R(.5, .9); los(o, v); n++; fxs.tik(1); if (o.boom) schudBoom(R(-.3, .3), R(-.3, .3)); if (o.d.bal) gebeurtenis.bal(o); o.doorKat = 6; } return n;
}
// Poekie duwt met zijn lijf
export function duwSpullen(pos, vel, r, h) {
  const snel = Math.hypot(vel.x, vel.z);
  for (const o of spullen) {
    if (o.staat === 'stuk') continue; if (o.boom && o.staat === 'staat') { if (snel < .3 && Math.abs(vel.y) < .5) continue; o.mesh.getWorldPosition(wp); if (wp.distanceTo(pos) < .17 && Math.random() < .12) { los(o, new THREE.Vector3(R(-.6, -.1), 0, R(-.5, .5))); o.doorKat = 6; fxs.tik(.5); } continue; }
    const y0 = o.staat === 'staat' ? o.p.y : o.p.y - o.d.r, y1 = o.staat === 'staat' ? o.p.y + o.d.h : o.p.y + o.d.r; if (y0 > pos.y + h || y1 < pos.y + .01) continue;
    const dx = o.p.x - pos.x, dz = o.p.z - pos.z, d = Math.hypot(dx, dz), m = r + o.d.r * .85; if (d >= m || d < 1e-5) continue; const nx = dx / d, nz = dz / d;
    if (o.staat === 'los') { const vn = Math.max(0, vel.x * nx + vel.z * nz) * 1.25 + .25; const nu = o.v.x * nx + o.v.z * nz; if (nu < vn) { o.v.x += nx * (vn - nu); o.v.z += nz * (vn - nu); if (o.d.bal && snel > .4) { if (!o.dof) { fxs.stuiter(.5); gebeurtenis.bal(o); } o.dof = .35; o.v.y += R(0, .5) * snel * .4; } } o.p.x += nx * (m - d); o.p.z += nz * (m - d); o.slaap = 0; o.doorKat = 5; }
    else if (snel > 1.7 && !o.d.plat) { los(o, new THREE.Vector3(nx * snel * .55, .5, nz * snel * .55)); o.doorKat = 6; fxs.tik(.8); }
    else { o.p.x += nx * (m - d); o.p.z += nz * (m - d); o.doorKat = 6; const g = grond(o.p.x, o.p.z, .012, o.p.y + .02); if (g.y < o.p.y - .02) los(o, new THREE.Vector3(nx * .45, 0, nz * .45)); o.mesh.position.copy(o.p); }
  }
}
// scherven
const NS = 160, scherf = []; let sm; const mt = new THREE.Matrix4(), sc = new THREE.Vector3(), sq = new THREE.Quaternion(), se = new THREE.Euler();
export function maakScherven() { const g = new THREE.TetrahedronGeometry(1).scale(1, .35, 1.2); sm = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: .25 }), NS); sm.frustumCulled = false; for (let i = 0; i < NS; i++) { scherf.push({ p: new THREE.Vector3(0, -5, 0), v: new THREE.Vector3(), t: 0, s: 0, e: [0, 0, 0] }); sm.setColorAt(i, kk.set('#fff')); } scene.add(sm); }
let si = 0; export function spat(p, kleur, n = 18, maat = .014, kracht = 1) { for (let i = 0; i < n; i++) { const s = scherf[si = (si + 1) % NS]; s.p.copy(p); s.v.set(R(-1.3, 1.3), R(.5, 2.1), R(-1.3, 1.3)).multiplyScalar(kracht); s.t = R(7, 11); s.s = R(.5, 1.35) * maat; s.e = [R(0, 6), R(0, 6), R(0, 6)]; s.g = -1; sm.setColorAt(si, kk.set(kleur)); } sm.instanceColor.needsUpdate = true; }

export function stapSpullen(dt, poekie) {
  for (const o of spullen) {
    if (o.dof) o.dof = Math.max(0, o.dof - dt); if (o.doorKat) o.doorKat = Math.max(0, o.doorKat - dt);
    if (o.staat === 'staat') continue;
    if (o.staat === 'stuk' || (o.gevallen && !o.d.bal)) { o.klok += dt; if (o.klok > 75 && o.thuis.distanceTo(poekie) > 2.2 && (!o.boom || boomp.staat === 'staat')) herstel(o); if (o.staat === 'stuk') continue; }
    if (o.slaap > .5) continue;
    const r = o.d.rond ? o.d.r : Math.min(o.d.r, o.d.h / 2) * .9, vv = o.v.length();
    const { klap, op: opG } = bolStap(o.p, o.v, r, dt, o.d.veer ?? (o.d.rond ? .35 : .22), o.d.bal ? .75 : o.d.rond ? 1.1 : 3.4);
    if (o.d.rond) { as.set(o.v.z, 0, -o.v.x); const s = as.length(); if (s > .001) { dq.setFromAxisAngle(as.multiplyScalar(1 / s), s / o.d.r * dt); o.q.premultiply(dq); } }
    else { const s = o.w.length(); if (s > .01) { dq.setFromAxisAngle(as.copy(o.w).multiplyScalar(1 / s), s * dt); o.q.premultiply(dq); } if (opG) o.w.multiplyScalar(Math.exp(-7 * dt)); }
    o.mesh.position.copy(o.p); if (!o.d.rond) { as.set(0, -o.d.h / 2, 0).applyQuaternion(o.q); o.mesh.position.add(as); const lig = Math.abs(as.y) / (o.d.h / 2); if (opG) o.mesh.position.y += Math.max(0, L(o.d.r * .75, 0, lig) - r * .4) * 0; } else if (!o.d.bal && !o.boom) { as.set(0, -o.d.h / 2, 0).applyQuaternion(o.q); o.mesh.position.add(as); }
    if (!o.gevallen && !o.d.bal && o.y0 - o.p.y > .3 && opG) { o.gevallen = true; o.klok = 0; if (o.doorKat > 0 || o.y0 - o.p.y > .3) gebeurtenis.val(o); }
    if (klap > .5) { if (o.d.breek && klap > 2.0) { o.staat = 'stuk'; o.mesh.visible = false; o.klok = 0; o.gevallen = true; spat(o.p, o.d.breek, o.d.groot ? 34 : 18, o.d.groot ? .024 : .014); speel('breek', o.d.groot ? 1 : .7, o.d.groot ? .8 : 1.1); continue; } (o.d.bal ? fxs.stuiter : fxs.tik)(Math.min(1, klap / 3)); }
    if (vv < .05 && opG) o.slaap += dt; else o.slaap = 0;
  }
  stapScherven(dt);
}
export const schervenMesh = () => sm;
export function stapScherven(dt) {
  let i = 0; for (const s of scherf) { if (s.t > 0) { s.t -= dt; if (s.p.y > (s.g < 0 ? -1 : s.g) || s.v.y > 0) { s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt); s.e[0] += dt * 9; s.e[2] += dt * 7; const g = grond(s.p.x, s.p.z, 0, s.p.y + .05).y + .004; if (s.p.y < g) { s.p.y = g; s.g = g; s.v.y *= -.3; s.v.x *= .5; s.v.z *= .5; if (s.v.y < .3) { s.v.set(0, 0, 0); s.e[0] = s.e[2] = .1; } } } } se.set(...s.e); mt.compose(s.p, sq.setFromEuler(se), sc.setScalar(Math.max(0.0001, s.s * Math.min(1, s.t)))); sm.setMatrixAt(i++, mt); } sm.instanceMatrix.needsUpdate = true;
}
export function zuigScherven(p, r) { let n = 0; for (const s of scherf) if (s.t > .3 && s.p.y < .1 && Math.hypot(s.p.x - p.x, s.p.z - p.z) < r) { s.t = .15; n++; } return n; }
