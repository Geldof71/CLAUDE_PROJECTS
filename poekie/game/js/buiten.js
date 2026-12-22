// Buiten: de tuin en de straat. Sneeuw, pootafdrukken en alles wat alleen buiten bestaat. Staat in tekenlaag 1, binnen is laag 0.
import * as THREE from 'three';
import { scene, wereld, doek, gloed, uitzicht } from './wereld.js';
import { veld, wissel, blokken } from './fysica.js';
import { maakTuin, blok, lampen, zonOp, kaart } from './tuin.js';
import { laadMaterialen, maakHemel, M as MAT, ZON, wind, T } from './materialen.js';
import { groen } from './groen.js';
import { GLTFLoader } from '../lib/GLTFLoader.js';

const R = (a, b) => a + Math.random() * (b - a);
export const LUIK = { x: 1.75, binnen: 2.0, buiten: 3.05 };
export const tuin = new THREE.Group();
export const inBuiten = o => { o.traverse(q => q.layers.set(1)); return o; };
export const overal = o => { o.traverse(q => q.layers.enable(1)); return o; };

// ---------- pootafdrukken in de sneeuw: oudste verdwijnt eerst
const AANTAL = 420; let afd, ai = 0; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), S1 = new THREE.Vector3(1, 1, 1), pp = new THREE.Vector3(), nn = new THREE.Vector3(), Q2 = new THREE.Quaternion();
function maakAfdruk() {
  const t = doek(64, 64, g => { g.fillStyle = 'rgba(70,84,118,.75)'; const e = (x, y, a, b) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); }; e(32, 42, 12, 10); e(15, 27, 5.5, 7); e(26, 17, 5.5, 7.5); e(38, 17, 5.5, 7.5); e(49, 27, 5.5, 7); });
  afd = new THREE.InstancedMesh(new THREE.PlaneGeometry(.05, .05).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), AANTAL);
  afd.frustumCulled = false; M.makeScale(0, 0, 0); for (let i = 0; i < AANTAL; i++) afd.setMatrixAt(i, M); tuin.add(afd);
}
export function afdruk(kat, x, z) { // plek ten opzichte van de kat
  if (!veld.buiten || !afd) return; const y = kat.groep.rotation.y, s = Math.sin(y), c = Math.cos(y), o = kat.groep.position; const wx = o.x + x * c + z * s, wz = o.z - x * s + z * c, h = veld.hoog(wx, wz); if (Math.abs(o.y - h) > .06 || !veld.sneeuw(wx, wz)) return;
  const e = .08; nn.set(veld.hoog(wx - e, wz) - veld.hoog(wx + e, wz), 2 * e, veld.hoog(wx, wz - e) - veld.hoog(wx, wz + e)).normalize(); Q.setFromUnitVectors(Y, nn).multiply(Q2.setFromAxisAngle(Y, y)); M.compose(pp.set(wx, h + .006, wz), Q, S1); afd.setMatrixAt(ai, M); ai = (ai + 1) % AANTAL; afd.instanceMatrix.needsUpdate = true;
}

// ---------- vallende sneeuw, een wolk die met de camera meereist
function maakSneeuw() {
  const N = 260, B = 14, p = new Float32Array(N * 3), v = new Float32Array(N); for (let i = 0; i < N; i++) { p[i * 3] = R(0, B); p[i * 3 + 1] = R(0, 7); p[i * 3 + 2] = R(0, B); v[i] = R(.35, .85); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const t = doek(32, 32, c => { const q = c.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 32, 32); });
  const s = new THREE.Points(g, new THREE.PointsMaterial({ map: t, size: .035, transparent: true, depthWrite: false, opacity: .8, color: 0xffe9cc })); s.frustumCulled = false; tuin.add(s);
  const om = (a, o) => o - B / 2 + ((a - o + B / 2) % B + B) % B;
  wereld.tik.push((dt, tijd) => { if (!veld.buiten) return; const o = tuin.userData.oog; if (!o) return; for (let i = 0; i < N; i++) { const j = i * 3; p[j] = om(p[j] + Math.sin(tijd * .7 + i) * .15 * dt, o.x); p[j + 1] -= v[i] * dt; p[j + 2] = om(p[j + 2] + .12 * dt, o.z); if (p[j + 1] < o.y - 2.5) p[j + 1] += 7; } g.attributes.position.needsUpdate = true; });
}
// ---------- laag zonlicht door de winterlucht
const LUCHT = new THREE.Color(0xd9c4ae), mist = new THREE.Fog(0xcbb9a8, 34, 175);
function maakLucht(renderer, mobiel) {
  const { bol, env } = maakHemel(renderer); bol.position.set(10, 0, -2); tuin.add(bol); wereld.envBuiten = env;
  const h = new THREE.HemisphereLight(0xa9c2ee, 0x6e6250, .62), m = new THREE.DirectionalLight(0xffd09c, 3.1); m.target.position.set(9, 0, -3); m.position.copy(ZON).multiplyScalar(60).add(m.target.position); m.castShadow = true; const px = mobiel ? 2048 : 4096; m.shadow.mapSize.set(px, px); const c = m.shadow.camera; c.left = -36; c.right = 34; c.top = 22; c.bottom = -20; c.near = 1; c.far = 130; c.layers.set(1); m.shadow.normalBias = .035; m.shadow.bias = -.0004; m.shadow.radius = 2; tuin.add(h, m, m.target);
  for (const l of lampen) if (l.echt) { const p = new THREE.PointLight(0xffa04a, 3.2, 6, 1.7); p.position.set(...l.echt); tuin.add(p); }
  gloed(ZON.x * 135 + 10, ZON.y * 135 - 12, ZON.z * 135, 60, 0xffc070, tuin).material.fog = false;
  let zt = 0, zon = 1, doel = 1; const binnen = wereld.licht; wereld.licht = (x, y, z, uit) => {
    if (!veld.buiten) return binnen(x, y, z, uit); if (++zt % 5 === 0) doel = zonOp(x, y, z) ? 1 : 0; zon += (doel - zon) * .12; uit.r = .2 + .3 * zon; uit.g = .22 + .23 * zon; uit.b = .28 + .12 * zon;
    for (const l of lampen) { const d = Math.hypot(x - l.x, y - l.y, z - l.z), k = Math.max(0, 1 - d / l.bereik) ** 2 * .6; uit.r += l.kleur[0] * k; uit.g += l.kleur[1] * k; uit.b += l.kleur[2] * k; } return uit;
  };
}
export function zetBuiten(aan, camera) { // alles wat bij het wisselen van wereld hoort
  wissel(aan); camera.layers.set(aan ? 1 : 0); camera.far = aan ? 330 : 60; camera.updateProjectionMatrix(); scene.background = aan ? LUCHT : null; scene.fog = aan ? mist : null; tuin.userData.oog = camera.position; tuin.userData.cam = camera;
}
export async function maakBuiten(renderer, mobiel) {
  const [, a] = await Promise.all([laadMaterialen(renderer, mobiel), new GLTFLoader().loadAsync('assets/buiten/auto.glb')]); { const t = T.lucht.clone(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(1, .27); t.offset.set(.1, .47); t.needsUpdate = true; uitzicht.m.material.map = t; uitzicht.m.material.color.set(0x8a8a8a); uitzicht.maan.visible = false; } let auto; a.scene.updateMatrixWorld(true); a.scene.traverse(q => { if (q.isMesh) auto = q; }); auto.geometry.applyMatrix4(auto.matrixWorld);
  MAT.auto = new THREE.MeshStandardMaterial({ map: auto.material.map, roughness: .22, metalness: .12 }); MAT.auto.map.anisotropy = 8; plekAuto.geometry = auto.geometry;
  const g = await maakTuin(mobiel, auto); veld.sneeuw = (x, z) => !veld.ijs(x, z) && kaart.sneeuw(x, z) > .5; maakLucht(renderer, mobiel); tuin.add(g); maakAfdruk(); maakSneeuw(); inBuiten(tuin); scene.add(tuin); wissel(true); blokken.push(...blok); wissel(false);
  const kijk = new THREE.Vector3(); wereld.tik.push((dt, tijd) => { wind.value = tijd; if (veld.buiten && tuin.userData.oog) { tuin.userData.cam.getWorldDirection(kijk); groen.volg(tuin.userData.oog, kijk); } });
}
export const plekAuto = {};
