// Buiten: de tuin en de straat. Sneeuw, pootafdrukken en alles wat alleen buiten bestaat. Staat in tekenlaag 1, binnen is laag 0.
import * as THREE from 'three';
import { scene, wereld, doek } from './wereld.js';
import { veld, wissel, laadBlokken } from './fysica.js';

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
const LUCHT = new THREE.Color(0x1b2745), mist = new THREE.Fog(0x2b3a5e, 14, 70);
export const lampen = []; // { x, y, z, kleur:[r,g,b], bereik } warme plekken waar Poekie oplicht
function maakLucht() {
  const h = new THREE.HemisphereLight(0x9db4e6, 0x6f7fa8, 1.5), m = new THREE.DirectionalLight(0xc4d4ff, 1.5); m.position.set(18, 24, 14); tuin.add(h, m, m.target);
  const binnen = wereld.licht; wereld.licht = (x, y, z, uit) => {
    if (!veld.buiten) return binnen(x, y, z, uit); uit.r = .3; uit.g = .36; uit.b = .5;
    for (const l of lampen) { const d = Math.hypot(x - l.x, y - l.y, z - l.z), k = Math.max(0, 1 - d / l.bereik) ** 2; uit.r += l.kleur[0] * k; uit.g += l.kleur[1] * k; uit.b += l.kleur[2] * k; } return uit;
  };
}
export function zetBuiten(aan, camera) { // alles wat bij het wisselen van wereld hoort
  wissel(aan); camera.layers.set(aan ? 1 : 0); camera.far = aan ? 160 : 60; camera.updateProjectionMatrix(); scene.background = aan ? LUCHT : null; scene.fog = aan ? mist : null; tuin.userData.oog = camera.position;
}
// Voorlopige plaats achter het huis, tot de echte kaart erin zit.
function maakPlaats() {
  const w = new THREE.MeshLambertMaterial({ color: 0x7a4a3a }), s = new THREE.MeshLambertMaterial({ color: 0xdfe6f5 });
  const g = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), s); g.position.set(5, 0, 10); tuin.add(g);
  const m = new THREE.Mesh(new THREE.BoxGeometry(11.6, 3, .3), w); m.position.set(5.3, 1.5, 2.6); tuin.add(m);
  const l = new THREE.Mesh(new THREE.BoxGeometry(.3, .32, .03), new THREE.MeshBasicMaterial({ color: 0xffc987 })); l.position.set(LUIK.x, .2, 2.77); tuin.add(l); lampen.push({ x: LUIK.x, y: .3, z: 3, kleur: [.7, .42, .2], bereik: 2.2 });
  veld.extra = [[-.5, 0, 2.45, 11.1, 3, 2.75, 'huis']]; veld.hoog = () => 0; veld.grens = [-8, 2.75, 18, 24];
}
export function maakBuiten() { veld.sneeuw ||= () => true; maakLucht(); maakPlaats(); maakAfdruk(); maakSneeuw(); inBuiten(tuin); scene.add(tuin); wissel(true); laadBlokken(veld.extra); wissel(false); }
