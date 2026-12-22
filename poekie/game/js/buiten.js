// Buiten: de tuin en de straat. Sneeuw, pootafdrukken en alles wat alleen buiten bestaat. Staat in tekenlaag 1, binnen is laag 0.
import * as THREE from 'three';
import { scene, wereld, doek, gloed } from './wereld.js';
import { veld, wissel, blokken } from './fysica.js';
import { maakTuin, blok, lampen } from './tuin.js';

const R = (a, b) => a + Math.random() * (b - a);
export const LUIK = { x: 1.75, binnen: 2.0, buiten: 3.05 };
export const tuin = new THREE.Group();
export const inBuiten = o => { o.traverse(q => q.layers.set(1)); return o; };
export const overal = o => { o.traverse(q => q.layers.enable(1)); return o; };

// ---------- pootafdrukken in de sneeuw: oudste verdwijnt eerst
const AANTAL = 420; let afd, ai = 0; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), S1 = new THREE.Vector3(1, 1, 1), pp = new THREE.Vector3(), nn = new THREE.Vector3(), Q2 = new THREE.Quaternion();
function maakAfdruk() {
  const t = doek(64, 64, g => { g.fillStyle = 'rgba(52,68,108,.8)'; const e = (x, y, a, b) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); }; e(32, 42, 12, 10); e(15, 27, 5.5, 7); e(26, 17, 5.5, 7.5); e(38, 17, 5.5, 7.5); e(49, 27, 5.5, 7); });
  afd = new THREE.InstancedMesh(new THREE.PlaneGeometry(.05, .05).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), AANTAL);
  afd.frustumCulled = false; M.makeScale(0, 0, 0); for (let i = 0; i < AANTAL; i++) afd.setMatrixAt(i, M); tuin.add(afd);
}
export function afdruk(kat, x, z) { // plek ten opzichte van de kat
  if (!veld.buiten || !afd) return; const y = kat.groep.rotation.y, s = Math.sin(y), c = Math.cos(y), o = kat.groep.position; const wx = o.x + x * c + z * s, wz = o.z - x * s + z * c, h = veld.hoog(wx, wz); if (Math.abs(o.y - h) > .06 || !veld.sneeuw(wx, wz)) return;
  const e = .08; nn.set(veld.hoog(wx - e, wz) - veld.hoog(wx + e, wz), 2 * e, veld.hoog(wx, wz - e) - veld.hoog(wx, wz + e)).normalize(); Q.setFromUnitVectors(Y, nn).multiply(Q2.setFromAxisAngle(Y, y)); M.compose(pp.set(wx, h + .006, wz), Q, S1); afd.setMatrixAt(ai, M); ai = (ai + 1) % AANTAL; afd.instanceMatrix.needsUpdate = true;
}

// ---------- vallende sneeuw, een wolk die met de camera meereist
function maakSneeuw() {
  const N = 900, B = 14, p = new Float32Array(N * 3), v = new Float32Array(N); for (let i = 0; i < N; i++) { p[i * 3] = R(0, B); p[i * 3 + 1] = R(0, 7); p[i * 3 + 2] = R(0, B); v[i] = R(.35, .85); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const t = doek(32, 32, c => { const q = c.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 32, 32); });
  const s = new THREE.Points(g, new THREE.PointsMaterial({ map: t, size: .035, transparent: true, depthWrite: false, opacity: .85, color: 0xe6eeff })); s.frustumCulled = false; tuin.add(s);
  const om = (a, o) => o - B / 2 + ((a - o + B / 2) % B + B) % B;
  wereld.tik.push((dt, tijd) => { if (!veld.buiten) return; const o = tuin.userData.oog; if (!o) return; for (let i = 0; i < N; i++) { const j = i * 3; p[j] = om(p[j] + Math.sin(tijd * .7 + i) * .15 * dt, o.x); p[j + 1] -= v[i] * dt; p[j + 2] = om(p[j + 2] + .12 * dt, o.z); if (p[j + 1] < o.y - 2.5) p[j + 1] += 7; } g.attributes.position.needsUpdate = true; });
}
// ---------- lucht, maanlicht en het licht op de vacht
const LUCHT = new THREE.Color(0x223052), mist = new THREE.Fog(0x2b3a5e, 14, 70);
function maakHemel() {
  const t = doek(2048, 1024, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#0a1126'); q.addColorStop(.32, '#141f40'); q.addColorStop(.47, '#33446f'); q.addColorStop(.5, '#44547c'); q.addColorStop(1, '#2b3a5e'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) { const y = Math.pow(Math.random(), .7) * h * .46, a = R(.15, .95) * (1 - y / h * 1.7); g.fillStyle = `rgba(${225 + R(0, 30) | 0},${230 + R(0, 20) | 0},255,${a})`; const r = Math.random() < .06 ? 2.1 : R(.6, 1.25); g.beginPath(); g.arc(R(0, w), y, r, 0, 7); g.fill(); }
    for (let i = 0; i < 26; i++) { const x = R(0, w), y = R(h * .3, h * .46), b = R(120, 360); for (let k = 0; k < 9; k++) { const X = x + R(-b, b) * .5, Y = y + R(-12, 12), r = R(26, 70), c = g.createRadialGradient(X, Y, 0, X, Y, r); c.addColorStop(0, 'rgba(112,130,178,.07)'); c.addColorStop(1, 'rgba(112,130,178,0)'); g.fillStyle = c; for (const o of [-w, 0, w]) { g.setTransform(1, 0, 0, 1, o, 0); g.fillRect(X - r, Y - r, r * 2, r * 2); } g.setTransform(1, 0, 0, 1, 0, 0); } } });
  const o = new THREE.Mesh(new THREE.SphereGeometry(140, 40, 24), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false })); o.renderOrder = -2; o.position.set(10, 0, -2); tuin.add(o);
  const m = doek(128, 128, g => { g.fillStyle = '#f3f1e4'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.fillStyle = 'rgba(150,155,175,.35)'; for (const [x, y, r] of [[44, 46, 15], [76, 38, 9], [82, 74, 19], [50, 86, 10], [34, 70, 7]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: m, fog: false, depthWrite: false })); s.position.set(78, 68, 46); s.scale.setScalar(8.5); s.renderOrder = -1; tuin.add(s); const a = gloed(78, 68, 46, 34, 0x8fa6e0, tuin); a.material.fog = false; a.renderOrder = -1;
}
function maakLucht() { maakHemel();
  const h = new THREE.HemisphereLight(0x9db4e6, 0x6f7fa8, 1.5), m = new THREE.DirectionalLight(0xc4d4ff, 1.5); m.position.set(12 + 24, 34, -2 + 20); m.target.position.set(12, 0, -2); m.castShadow = true; m.shadow.mapSize.set(2048, 2048); const c = m.shadow.camera; c.left = c.bottom = -34; c.right = c.top = 34; c.near = 1; c.far = 100; c.layers.set(1); m.shadow.normalBias = .06; tuin.add(h, m, m.target);
  for (const l of lampen) if (l.echt) { const p = new THREE.PointLight(0xffb566, 14, 11, 1.6); p.position.set(...l.echt); tuin.add(p); }
  const binnen = wereld.licht; wereld.licht = (x, y, z, uit) => {
    if (!veld.buiten) return binnen(x, y, z, uit); uit.r = .3; uit.g = .36; uit.b = .5;
    for (const l of lampen) { const d = Math.hypot(x - l.x, y - l.y, z - l.z), k = Math.max(0, 1 - d / l.bereik) ** 2; uit.r += l.kleur[0] * k; uit.g += l.kleur[1] * k; uit.b += l.kleur[2] * k; } return uit;
  };
}
export function zetBuiten(aan, camera) { // alles wat bij het wisselen van wereld hoort
  wissel(aan); camera.layers.set(aan ? 1 : 0); camera.far = aan ? 160 : 60; camera.updateProjectionMatrix(); scene.background = aan ? LUCHT : null; scene.fog = aan ? mist : null; tuin.userData.oog = camera.position;
}
export async function maakBuiten() {
  const g = await maakTuin(); veld.sneeuw = (x, z) => !veld.ijs(x, z); maakLucht(); tuin.add(g); maakAfdruk(); maakSneeuw(); inBuiten(tuin); scene.add(tuin); wissel(true); blokken.push(...blok); wissel(false);
}
