// Buiten: de tuin en de straat. Daglicht, pootafdrukken en alles wat alleen buiten bestaat. Staat in tekenlaag 1, binnen is laag 0.
import * as THREE from 'three';
import { scene, wereld, doek, uitzicht } from './wereld.js';
import { veld, wissel, blokken } from './fysica.js';
import { maakTuin, blok, zonOp, kaart } from './tuin.js';
import { laadMaterialen, maakHemel, M as MAT, ZON, wind, T } from './materialen.js';
import { groen } from './groen.js';
import { GLTFLoader } from '../lib/GLTFLoader.js';

export const LUIK = { x: 1.75, binnen: 2.0, buiten: 3.05 };
export const tuin = new THREE.Group();
export const inBuiten = o => { o.traverse(q => q.layers.set(1)); return o; };
export const overal = o => { o.traverse(q => q.layers.enable(1)); return o; };

// ---------- natte pootafdrukken op tegels en klinkers na een wandeling door het gras: oudste verdwijnt eerst
const AANTAL = 420; let afd, ai = 0, nat = 0; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), S1 = new THREE.Vector3(1, 1, 1), pp = new THREE.Vector3(), nn = new THREE.Vector3(), Q2 = new THREE.Quaternion();
function maakAfdruk() {
  const t = doek(64, 64, g => { g.fillStyle = 'rgba(38,34,30,.5)'; const e = (x, y, a, b) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); }; e(32, 42, 12, 10); e(15, 27, 5.5, 7); e(26, 17, 5.5, 7.5); e(38, 17, 5.5, 7.5); e(49, 27, 5.5, 7); });
  afd = new THREE.InstancedMesh(new THREE.PlaneGeometry(.05, .05).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), AANTAL);
  afd.frustumCulled = false; M.makeScale(0, 0, 0); for (let i = 0; i < AANTAL; i++) afd.setMatrixAt(i, M); tuin.add(afd);
}
export function afdruk(kat, x, z) { // plek ten opzichte van de kat
  if (!veld.buiten || !afd) return; const y = kat.groep.rotation.y, s = Math.sin(y), c = Math.cos(y), o = kat.groep.position; const wx = o.x + x * c + z * s, wz = o.z - x * s + z * c, h = veld.hoog(wx, wz); if (Math.abs(o.y - h) > .06) return; if (veld.gras(wx, wz)) { nat = 44; return; } if (nat <= 0) return; nat--;
  const e = .08; nn.set(veld.hoog(wx - e, wz) - veld.hoog(wx + e, wz), 2 * e, veld.hoog(wx, wz - e) - veld.hoog(wx, wz + e)).normalize(); Q.setFromUnitVectors(Y, nn).multiply(Q2.setFromAxisAngle(Y, y)); M.compose(pp.set(wx, h + .006, wz), Q, S1.setScalar(.7 + .3 * nat / 44)); afd.setMatrixAt(ai, M); ai = (ai + 1) % AANTAL; afd.instanceMatrix.needsUpdate = true;
}

// ---------- helder winters daglicht
const LUCHT = new THREE.Color(0xc4d3e2), mist = new THREE.Fog(0xc3d0dc, 55, 260);
function maakLucht(renderer, mobiel) {
  const { bol, env } = maakHemel(renderer); bol.position.set(10, 0, -2); tuin.add(bol); wereld.envBuiten = env;
  const h = new THREE.HemisphereLight(0xcfd9e8, 0x7d776a, .95), m = new THREE.DirectionalLight(0xfff1e0, 2.9); m.target.position.set(9, 0, -3); m.position.copy(ZON).multiplyScalar(60).add(m.target.position); m.castShadow = true; const px = mobiel ? 2048 : 4096; m.shadow.mapSize.set(px, px); const c = m.shadow.camera; c.left = -36; c.right = 34; c.top = 22; c.bottom = -20; c.near = 1; c.far = 130; c.layers.set(1); m.shadow.normalBias = .035; m.shadow.bias = -.0004; m.shadow.radius = 2; tuin.add(h, m, m.target);
  let zt = 0, zon = 1, doel = 1; const binnen = wereld.licht; wereld.licht = (x, y, z, uit) => {
    if (!veld.buiten) return binnen(x, y, z, uit); if (++zt % 5 === 0) doel = zonOp(x, y, z) ? 1 : 0; zon += (doel - zon) * .12; uit.r = .17 + .2 * zon; uit.g = .18 + .18 * zon; uit.b = .2 + .15 * zon; return uit;
  };
}
let beeld, licht0 = 1;
export function zetBuiten(aan, camera) { // alles wat bij het wisselen van wereld hoort
  wissel(aan); camera.layers.set(aan ? 1 : 0); camera.far = aan ? 330 : 60; camera.updateProjectionMatrix(); beeld.toneMapping = aan ? THREE.AgXToneMapping : THREE.NeutralToneMapping; beeld.toneMappingExposure = aan ? 1.5 : licht0; scene.background = aan ? LUCHT : null; scene.fog = aan ? mist : null; tuin.userData.oog = camera.position; tuin.userData.cam = camera;
}
export async function maakBuiten(renderer, mobiel) {
  beeld = renderer; licht0 = renderer.toneMappingExposure;
  const [, a] = await Promise.all([laadMaterialen(renderer, mobiel), new GLTFLoader().loadAsync('assets/buiten/auto.glb')]); { const t = T.lucht.clone(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(1, .27); t.offset.set(.1, .47); t.needsUpdate = true; uitzicht.m.material.map = t; uitzicht.m.material.color.set(0x8a8a8a); uitzicht.maan.visible = false; } let auto; a.scene.updateMatrixWorld(true); a.scene.traverse(q => { if (q.isMesh) auto = q; }); auto.geometry.applyMatrix4(auto.matrixWorld);
  MAT.auto = new THREE.MeshStandardMaterial({ map: auto.material.map, roughness: .22, metalness: .12 }); MAT.auto.map.anisotropy = 8; plekAuto.geometry = auto.geometry;
  const g = await maakTuin(mobiel, auto); veld.gras = (x, z) => kaart.gras(x, z) > .5; maakLucht(renderer, mobiel); tuin.add(g); maakAfdruk(); inBuiten(tuin); scene.add(tuin); wissel(true); blokken.push(...blok); wissel(false);
  const kijk = new THREE.Vector3(); wereld.tik.push((dt, tijd) => { wind.value = tijd; if (veld.buiten && tuin.userData.oog) { tuin.userData.cam.getWorldDirection(kijk); groen.volg(tuin.userData.oog, kijk); } });
}
export const plekAuto = {};
