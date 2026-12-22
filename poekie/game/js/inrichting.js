// Struiken op de gemeten plekken en de kleine spullen op het terras.
import * as THREE from 'three';
import { G, B, leg, doos, buis, plek } from './tuin.js';
import { struiken, gewas, bloemen } from './groen.js';
import { STRUIK } from './omgeving.js';
import { veld } from './fysica.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), h = (x, z) => veld.hoog(x, z);
let zd = 31; const rnd = () => { zd = (zd * 16807) % 2147483647; return zd / 2147483647; }, R = (a, b) => a + rnd() * (b - a);
const staaf = (m, k, a, b, r = .015, s = 7) => { if (m === 'plank') m = 'stof'; const p = V(...a), d = V(...b).sub(p), l = d.length(); leg(m, new THREE.CylinderGeometry(r, r, l, s).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())).translate(...a), k); };
const draai = (m, k, prof, x, y, z, s = 20) => leg(m, new THREE.LatheGeometry(prof.map(q => new THREE.Vector2(...q)), s).translate(x, y, z), k);
export const lichtpunt = [];   // [x, y, z, r, g, b]
const warm = [1, .75, .4], bont = [[1, .5, .2], [1, .8, .4], [1, .28, .2], [.4, .75, 1], [.5, 1, .45]];

export function struik(x, z, r, o = {}) { // vorm: bol, kegel. soort: buxus, bloei, hulst
  const y = o.y ?? h(x, z) - (x > 40 || z > 22 ? .15 : .02), hf = o.hf || 1, s = { x, y, z, r, hf, kegel: !!o.kegel, soort: o.soort || 'buxus', kleur: o.kleur ?? 0xffffff }, g = s.kegel ? new THREE.ConeGeometry(r * .84, r * hf * 2, 14, 7).translate(0, r * hf, 0) : new THREE.IcosahedronGeometry(r * .8, 3).scale(1, hf, 1).translate(0, r * hf * .62, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), f = 1 + Math.sin(a / r * 7 + b / r * 5 + x) * .05 + Math.sin(c / r * 9 - b / r * 6 + z) * .06; p.setXYZ(i, a * f, b, c * f); } if (s.kegel) g.computeVertexNormals(); else { const n = g.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.set(p.getX(i), (p.getY(i) - r * hf * .62) / hf, p.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); } } leg('blad', g.translate(x, y, z), new THREE.Color(s.kleur).multiplyScalar(.55), .7); struiken.push(s);
  if (o.blok !== false && r > .22) B(x - r * .72, y - .2, z - r * .72, x + r * .72, y + r * hf * 1.6, z + r * .72, 'struik');
  if (o.licht) for (let i = 0; i < r * 90 * hf; i++) { const t = Math.sqrt(rnd()), a = i * 2.4, q = s.kegel ? [Math.sin(a) * r * .95 * t, r * hf * 2 * (1 - t), Math.cos(a) * r * .95 * t] : [Math.sin(a) * r * Math.sin(t * 1.5), r * hf * (.82 + Math.cos(t * 1.5)), Math.cos(a) * r * Math.sin(t * 1.5)]; lichtpunt.push([x + q[0], y + q[1], z + q[2], ...(o.licht === 2 ? bont[i % 5] : warm)]); }
}

export function inrichting() {
  for (const [x, z, r, hf, soort, kleur, kegel] of STRUIK) struik(x, z, r, { hf, soort, kleur, kegel, blok: x < 40 && z < 22 });
  // cordyline met een kale stam bij de zuiderburen
  { const x = 1.8, z = 14, y = h(x, z); leg('schors', new THREE.CylinderGeometry(.07, .1, 1.1, 9).translate(x, y + .5, z), 0xc8b8a0); B(x - .1, y, z - .1, x + .1, y + 1.2, z + .1, 'stam'); for (let i = 0; i < 3; i++) gewas.push([2, x, y + 1 - i * .08, z, 1.3]); }
  // dubbele rij siergras in de tuin van de zuiderburen
  for (let i = 0; i < 10; i++) for (const q of [0, 1]) if (i || q) { const x = 20.2 + i * .9, z = 23.6 + q * .85 + (i % 2) * .15; gewas.push([2, x, h(x, z), z, R(1, 1.25)]); }
  // winterviooltjes in de potten en in de bakken voor de erker
  for (const [x, y, z, r] of plek.potten || []) if (r < .19) for (let i = 0; i < 9; i++) { const a = R(0, 7), q = Math.sqrt(rnd()) * r * .85; bloemen.push([x + Math.sin(a) * q, y + R(.03, .09), z + Math.cos(a) * q, R(1.1, 1.6), [0x5a3aa8, 0xe8b820, 0xf0eef4, 0x8a2a58][(x * 7 | 0) & 3]]); }
  for (let i = 0; i < 9; i++) gewas.push([i % 3 ? 3 : 1, 11.41 + R(-.1, .1), .4, -.62 + i * .21, R(.32, .5)]);
  { const x = 7.85, z = 5.6; buis('plank', 0x6a5038, x, .4, .44, z, .24, .24, 26); for (const a of [0, 2.1, 4.2]) staaf('kaal', 0x1f2023, [x + Math.sin(a) * .2, 0, z + Math.cos(a) * .2], [x + Math.sin(a) * .1, .4, z + Math.cos(a) * .1], .012); B(x - .2, 0, z - .2, x + .2, .44, z + .2, 'tafeltje'); draai('lak', 0xe8e4da, [[0, 0], [.035, 0], [.042, .085], [.036, .085], [.03, .01], [0, .01]], x - .06, .44, z + .05, 16); doos('stof', 0x7a2f3c, x + .02, .44, z - .14, x + .16, .47, z + .04); }
  { const g = new THREE.PlaneGeometry(.62, 1.5, 10, 26).rotateX(-PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) - .2; let y = .475 + Math.sin(x * 22) * .008, zz = z; if (z < -.42) { y = .475 - Math.min(.42, -.42 - z); zz = -.42 - .012; } p.setXYZ(i, x + Math.sin(z * 9) * .012, y, zz); } g.computeVertexNormals(); leg('effen', g.translate(5.98, 0, 5.72), 0xb9a88c); }
  for (const [x, z, y, r] of [[-3.35, 2.82, 0, .1], [-2.85, 2.84, 0, -.06], [-3.12, 2.83, .3, .05]]) { for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { leg('plank', new THREE.BoxGeometry(.46, .075, .014).translate(0, .05 + i * .095, s * .15).rotateY(r).translate(x, y, z), 0x8f7450, 1.1); leg('plank', new THREE.BoxGeometry(.014, .075, .3).translate(s * .225, .05 + i * .095, 0).rotateY(r).translate(x, y, z), 0x8f7450, 1.1); } leg('stof', new THREE.BoxGeometry(.44, .02, .29).rotateY(r).translate(x, y + .03, z), 0x5a4630); } B(-3.6, 0, 2.66, -2.6, .3, 3.0, 'krat'); B(-3.36, .3, 2.66, -2.88, .6, 3.0, 'krat'); for (let i = 0; i < 22; i++) leg('lak', new THREE.SphereGeometry(.036, 9, 8).translate(-3.12 + R(-.17, .17), .55 + R(0, .05), 2.83 + R(-.1, .1)), [0xb4301c, 0xa8a030, 0xc8502a][i % 3]);
  // rijtje kruiden op een laddertje tegen de muur
  { const x = 8.35, z = 2.62; for (const s of [-1, 1]) staaf('plank', 0x8a7050, [x + s * .28, 0, z + .32], [x + s * .28, 1.15, z], .017); [[.25, .2], [.6, .13], [.95, .06]].forEach(([y, d], i) => { doos('plank', 0x8a7050, x - .3, y, z + d - .09, x + .3, y + .02, z + d + .11); for (let k = 0; k < 3; k++) { const px = x - .19 + k * .19; draai('stof', [0xb0613c, 0xd8d0c0, 0x5a6a70][(i + k) % 3], [[0, 0], [.045, 0], [.065, .1], [.058, .1], [0, .085]], px, y + .02, z + d + .01, 14); gewas.push([k % 2 ? 1 : 3, px, y + .1, z + d + .01, .24]); } }); B(x - .3, 0, z, x + .3, .27, z + .33, 'rek'); }
  // onkruid langs muren, stoeprand en schutting
  for (const [x0, z0, x1, z1, n] of [[-2.3, 2.53, 9.9, 2.53, 30], [.8, -6.33, 9.6, -6.33, 34], [9.88, -5.9, 9.88, -2.3, 12], [13.4, -3.0, 28, -2.6, 70], [28.4, -2.4, 33.1, .8, 26], [33.25, 1, 33.25, 13, 40], [-14.2, 4.28, -4.6, 4.28, 18], [-4.3, 4.5, -4.3, 8, 10], [18.5, 7.7, 25.6, 7.7, 34], [18.4, 7.9, 18.4, 12, 18], [-15.7, -2, -15.7, 4, 18]]) for (let i = 0; i < n; i++) { const t = rnd(), x = x0 + (x1 - x0) * t + R(-.02, .02), z = z0 + (z1 - z0) * t + R(-.02, .03); gewas.push([rnd() < .8 ? 1 : 3, x, h(x, z), z, R(.1, .26)]); }
}
