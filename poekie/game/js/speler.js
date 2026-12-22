// Besturing van Poekie: lopen, springen naar randen, klimmen, tikken en alle houdingen.
import * as THREE from 'three';
import { inv, nam } from './invoer.js';
import { blokken, grond, duw, vrij, plafondBoven, straal, veld, klem, nabij, hoogte } from './fysica.js';
import { duwSpullen, tikRond, spat } from './spullen.js';
import { boomp, schudBoom as schud, tvTik, scene, gloed } from './wereld.js';
import { fxs, speel } from './geluid.js';

const PI = Math.PI, kl = (v, a, b) => Math.max(a, Math.min(b, v)), hoekVerschil = (a, b) => { let d = (a - b) % (2 * PI); return d > PI ? d - 2 * PI : d < -PI ? d + 2 * PI : d; };
export const P = { pos: new THREE.Vector3(6.3, .12, -6.2), vel: new THREE.Vector3(), yaw: .8, opGrond: true, grondY: 0, blok: null, snel: 0, staat: 'vrij', actie: null, klok: 0, stil: 0, gek: 0, gekVol: .35, stapT: 0, helling: 0, draai: 0, coyote: 0, luchtT: 0, doelRand: null, kat: null, valY: 0, rijdt: 0 };
export const cam = { yaw: .4, pitch: .32, afst: 1.55, afstNu: 1.5, kijk: new THREE.Vector3(6.3, .4, -6.2), schok: 0 };
export const ev = { sprong: () => {}, land: () => {}, tik: () => {}, tv: () => {}, piek: () => {}, klim: () => {}, top: () => {}, stuit: () => {} };
export const palen = [];             // buiten: { x, z, r, y0, top, op:[x,y,z], hoek }
const v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), RR = .1, HH = .27;
const merk = new THREE.Mesh(new THREE.RingGeometry(.07, .092, 32), new THREE.MeshBasicMaterial({ color: 0xd9f28a, transparent: true, opacity: .0, depthWrite: false, side: THREE.DoubleSide })); merk.rotation.x = -PI / 2; merk.renderOrder = 6; merk.layers.enable(1); scene.add(merk);

// Zoek een plek om op te springen in de kijkrichting.
function zoekRand(rx, rz) {
  let best = null, bs = -1e9; const p = P.pos, buurt = nabij(p.x, p.z, 2.3);
  for (let h = -3; h <= 3; h++) { const a = Math.atan2(rx, rz) + h * .17, sx = Math.sin(a), sz = Math.cos(a);
    for (let d = .28; d <= 2.05; d += .11) {
      const x = p.x + sx * d, z = p.z + sz * d; v3.set(x, 0, z); if (klem(v3, .1)) continue;
      for (const k of buurt) {
        if (k.aan === false || k.s === 'muur') continue; const y = hoogte(k, x, z), dy = y - p.y; if (k === P.blok && k.top && Math.abs(dy) < .3) continue; if (dy < -.75 || dy > 1.42 || Math.abs(dy) < .14 && d < .7 || y < (veld.buiten ? veld.hoog(x, z) : 0) + .1) continue;
        const bx = (k.b[0] - k.a[0]) / 2, bz = (k.b[2] - k.a[2]) / 2, mx = Math.min(.09, bx * .9), mz = Math.min(.09, bz * .9);
        if (x < k.a[0] - .12 || x > k.b[0] + .12 || z < k.a[2] - .12 || z > k.b[2] + .12) continue;
        const lx = kl(x, k.a[0] + mx, k.b[0] - mx), lz = kl(z, k.a[2] + mz, k.b[2] - mz); if (grond(lx, lz, .01, 9).y > y + .01 && grond(lx, lz, .01, y + .2).y > y + .01) continue;
        if (plafondBoven(lx, lz, .05, y + .01) - y < .25) continue; const dd = Math.hypot(lx - p.x, lz - p.z); if (dd > 2.1) continue;
        const s = -Math.abs(h) * .5 - Math.abs(dd - .85) * .9 + dy * .75 + (k.s === 'stoel' ? .1 : 0) - (dy < -.1 ? 1.2 : 0); if (s <= bs) continue; const b = boog(p, lx, y, lz); if (b) { bs = s; best = { x: lx, y, z: lz, ...b }; }
      } } }
  return best;
}
function boog(p, x, y, z) { // kogelbaan die nergens doorheen gaat
  for (const extra of [.12, .28, .5]) { const top = Math.max(p.y, y) + extra, g = 9.8, vy = Math.sqrt(2 * g * (top - p.y)), t = vy / g + Math.sqrt(2 * (top - y) / g), vx = (x - p.x) / t, vz = (z - p.z) / t; let ok = true;
    if (!veld.buiten && top + HH * .75 > 2.62) continue; for (let i = 1; i < 11 && ok; i++) { const q = t * i / 11, yy = p.y + vy * q - g * q * q / 2, xx = p.x + vx * q, zz = p.z + vz * q; for (const k of blokken) { if (k.aan === false || k.s === 'mand') continue; if (xx > k.a[0] - .035 && xx < k.b[0] + .035 && zz > k.a[2] - .035 && zz < k.b[2] + .035 && yy + .2 > k.a[1] && yy + .015 < hoogte(k, xx, zz)) { ok = false; break; } } }
    if (ok) return { vy, vx, vz, t }; } return null;
}

const grondVoor = d => { const x = P.pos.x + Math.sin(P.yaw) * d, z = P.pos.z + Math.cos(P.yaw) * d, y = P.blok?.top ? P.blok.top(x, z) : veld.hoog(x, z); return Math.abs(y - P.pos.y) > .5 ? P.pos.y : y; };
export function doeActie(a) { P.staat = 'actie'; P.actie = a; P.klok = 0; P.vel.set(0, 0, 0); }
export function stopActie() { if (P.staat === 'actie') { P.actie?.stop?.(); P.staat = 'vrij'; P.actie = null; } }

export function stapSpeler(dt) {
  const kat = P.kat, p = P.pos, v = P.vel; P.klok += dt; P.gek = Math.max(0, P.gek - dt);
  // richting ten opzichte van de camera
  const iL = Math.hypot(inv.x, inv.y); let rx = 0, rz = 0; if (iL > .08) { const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw); rx = (-inv.x * c - inv.y * s); rz = (inv.x * s - inv.y * c); const l = Math.hypot(rx, rz); rx /= l; rz /= l; }
  let houding = 'staan', vlug = 9; P.draai = 0;
  if (P.staat === 'actie') {
    const a = P.actie; v.x = v.z = 0; if (a.yaw !== undefined) P.yaw += hoekVerschil(a.yaw, P.yaw) * (1 - Math.exp(-9 * dt)); if (a.plek) { p.x += (a.plek.x - p.x) * (1 - Math.exp(-9 * dt)); p.z += (a.plek.z - p.z) * (1 - Math.exp(-9 * dt)); if (a.plek.y !== undefined) p.y += (a.plek.y - p.y) * (1 - Math.exp(-9 * dt)); }
    houding = a.houding; a.stap?.(dt, P.klok); P.snel = 0; const wil = a.duur ? P.klok > a.duur : false; if (wil || (P.klok > (a.min ?? .5) && !a.vast && (iL > .3 || inv.druk.has('spring')))) { const kl2 = a.klaar; if (wil || a.telAltijd) kl2?.(); stopActie(); }
    P.blok = null; if (!a.plek || a.plek.y === undefined) P.grondY = grond(p.x, p.z, .06, p.y + .1).y;
  } else if (P.staat === 'klim') {
    const k = -inv.y; const pl = P.paal, bx = pl ? pl.x : boomp.x, bz = pl ? pl.z : boomp.z, r = pl ? pl.r + .07 : .11, schudBoom = pl ? () => {} : schud, y0 = pl ? (pl.y0 || 0) : 0; P.hk += inv.x * 1.6 * dt; p.y += k * (P.gek > 0 ? 1.5 : .85) * dt; P.snel = Math.hypot(k, inv.x) * .9; const wx = Math.sin(P.hk), wz = Math.cos(P.hk); p.x = bx + wx * r; p.z = bz + wz * r; if (pl?.hoek !== undefined) P.hk = pl.hoek; P.yaw = P.hk + PI; v.set(0, k, 0); if (Math.abs(k) > .1) { schudBoom((Math.random() - .5) * 9 * dt, (Math.random() - .5) * 9 * dt); P.stapT += dt; if (P.stapT > .22) { P.stapT = 0; fxs.krab(); } } schudBoom(-wx * p.y * 4 * dt, wz * p.y * 4 * dt);
    houding = 'klim'; vlug = 12; if (!pl) { ev.klim(p.y); if (p.y > 1.93) { p.y = 1.93; ev.piek(); } } else if (p.y > pl.top) { P.staat = 'vrij'; p.set(...pl.op); P.opGrond = true; P.klimPauze = .6; P.vel.set(0, 0, 0); fxs.plof(.2); ev.top(pl); } if (P.staat === 'klim' && p.y < y0 + .02) { P.staat = 'vrij'; p.y = y0 + .02; }
    if (P.staat === 'klim' && (nam('spring') || !pl && boomp.staat !== 'staat')) { P.staat = 'vrij'; let ax = rx || wx, az = rz || wz; v.set(ax * 1.7, 2.1, az * 1.7); P.yaw = Math.atan2(ax, az); P.opGrond = false; fxs.spring(); P.klimPauze = .7; }
    P.grondY = 0;
  } else {
    // lopen
    const sl = inv.sluip && P.opGrond && P.gek <= 0; let doel = 0; if (iL > .08) doel = sl ? .55 : P.gek > 0 ? 5.2 : inv.ren ? 3.5 : 1.1 * Math.max(.45, Math.min(1, iL * 1.1)); if (P.opGrond || P.geleid <= 0) {
      if (iL > .08) { const w = Math.atan2(rx, rz), dh = hoekVerschil(w, P.yaw), dr = kl(dh, -1, 1); P.yaw += dh * (1 - Math.exp(-(P.opGrond ? 9 : 3) * dt)); P.draai = dr; doel *= Math.max(.25, Math.cos(Math.min(1.4, Math.abs(dh)))); }
      const a = P.opGrond ? 9 : 2.2, s0 = Math.hypot(v.x, v.z), s1 = s0 + (doel - s0) * (1 - Math.exp(-a * dt)); P.glad = P.opGrond && (P.blok ? P.blok.s === 'ijs' : veld.buiten && veld.ijs?.(p.x, p.z)); if (P.glad) { const q = 1 - Math.exp(-(iL > .08 ? 1.5 : .55) * dt), m = iL > .08 ? doel * 1.35 : 0; v.x += (Math.sin(P.yaw) * m - v.x) * q; v.z += (Math.cos(P.yaw) * m - v.z) * q; } else if (P.opGrond) { v.x = Math.sin(P.yaw) * s1; v.z = Math.cos(P.yaw) * s1; } else if (iL > .08) { v.x += (rx * Math.max(1.2, s0) - v.x) * 1.8 * dt; v.z += (rz * Math.max(1.2, s0) - v.z) * 1.8 * dt; } }
    P.snel = Math.hypot(v.x, v.z);
    // rijden op de stofzuiger
    if (P.blok?.v && P.opGrond) { p.x += P.blok.v.x * dt; p.z += P.blok.v.z * dt; P.yaw += (P.blok.w || 0) * dt; }
    // sprong
    const fx = rx || Math.sin(P.yaw), fz = rz || Math.cos(P.yaw); P.zoekT = (P.zoekT || 0) - dt; if (P.zoekT <= 0) { P.zoekT = .1; P.doelRand = P.opGrond && !sl ? zoekRand(fx, fz) : null; }
    P.coyote = P.opGrond ? .12 : P.coyote - dt;
    if (inv.druk.has('spring') && P.coyote > 0) { nam('spring'); P.coyote = 0; const r = P.doelRand = zoekRand(fx, fz); if (r) { v.set(r.vx, r.vy, r.vz); P.geleid = r.t * .97; if (Math.hypot(r.vx, r.vz) > .3) P.yaw = Math.atan2(r.vx, r.vz); } else { v.y = 3.05; P.geleid = 0; const e = Math.max(P.snel, iL > .1 ? 1.5 : 0); v.x = fx * e * 1.05; v.z = fz * e * 1.05; } P.opGrond = false; P.blok = null; P.luchtT = 0; P.afzet = .1; P.valY = p.y; fxs.spring(); ev.sprong(); }
    P.geleid = (P.geleid || 0) - dt;
    // bewegen
    const y0 = p.y; if (!P.opGrond) { v.y -= 9.8 * dt; P.luchtT += dt; } const n = Math.max(1, Math.ceil(P.snel * dt / .06)); let raak = null;
    for (let i = 0; i < n; i++) { p.x += v.x * dt / n; p.z += v.z * dt / n; const stapH = P.opGrond ? .13 : .05; if (P.geleid > 0 && v.y > 0) { continue; }
      raak = duw(p, RR * .82, p.y + stapH, p.y + HH) || raak; const kx = Math.sin(P.yaw), kz = Math.cos(P.yaw); v3.set(p.x + kx * .15, 0, p.z + kz * .15); v4.copy(v3); if (duw(v3, .055, p.y + Math.max(stapH, .15), p.y + HH)) { p.x += v3.x - v4.x; p.z += v3.z - v4.z; } }
    klem(p); if (raak && P.opGrond) { v.x *= .9; v.z *= .9; }
    p.y += v.y * dt;
    if (P.opGrond) { const g = grond(p.x, p.z, .05, p.y + .14); if (g.y > p.y - (g.blok?.top || veld.buiten && !g.blok ? .3 : .1)) { p.y += (g.y - p.y) * (1 - Math.exp(-22 * dt)); if (Math.abs(g.y - p.y) < .003) p.y = g.y; v.y = 0; P.grondY = g.y; P.blok = g.blok; } else { P.opGrond = false; P.luchtT = 0; P.valY = p.y; v.y = 0; P.blok = null; } }
    else { const g = grond(p.x, p.z, .055, Math.max(y0, p.y) + .03); P.grondY = g.y; const dak = plafondBoven(p.x, p.z, .05, y0 + .15); if (v.y > 0 && p.y + HH * .8 > dak && P.geleid <= 0) { p.y = dak - HH * .8; v.y = 0; }
      if (v.y <= 0 && p.y <= g.y + .005) { p.y = g.y; P.opGrond = true; P.blok = g.blok; const kracht = -v.y; v.y = 0; P.landT = .16; if (P.geleid > -.25) { v.x *= .35; v.z *= .35; } P.geleid = 0; fxs.plof(kl(kracht / 6, .08, .8)); if (kracht > 5) cam.schok = .03; ev.land(P.blok, p.y, P.valY - p.y); if (P.blok?.s === 'tramp' && kracht > 1) { const st = inv.vast.has('spring'); v.y = st ? Math.min(8.4, kracht * 1.1 + 1) : kracht * .6; P.opGrond = false; P.valY = p.y; P.landT = 0; nam('spring'); ev.stuit(v.y, st); } } }
    // boom beklimmen
    P.klimPauze = Math.max(0, (P.klimPauze || 0) - dt); if (!veld.buiten && boomp.staat === 'staat' && P.klimPauze <= 0) { const dx = boomp.x - p.x, dz = boomp.z - p.z, d = Math.hypot(dx, dz); if (d < .42 && (rx * dx + rz * dz) / (d || 1) > .55 && iL > .3 || (!P.opGrond && d < .5 && p.y > .25)) { P.staat = 'klim'; P.paal = null; P.hk = Math.atan2(-dx, -dz); p.y = Math.max(p.y, .3); fxs.krab(); } }
    if (veld.buiten && P.klimPauze <= 0) for (const k of palen) { const dx = k.x - p.x, dz = k.z - p.z, d = Math.hypot(dx, dz); if (d > k.r + .34 || p.y > k.top - .5 || p.y < (k.y0 || 0) - .3 || iL < .3 || (rx * dx + rz * dz) / (d || 1) < .6) continue; P.staat = 'klim'; P.paal = k; P.hk = k.hoek ?? Math.atan2(-dx, -dz); p.y += .2; fxs.krab(); break; }
    // houding
    P.landT = Math.max(0, (P.landT || 0) - dt); if (!P.opGrond) { houding = 'lucht'; vlug = 14; } else if (P.landT > 0) { houding = 'duik'; vlug = 22; } else if (P.snel < .06 && iL < .08) { P.stil += dt; houding = P.stil > 26 ? 'lig' : P.stil > 15 ? 'was' : P.stil > 4.5 ? 'zit' : sl ? 'sluip' : 'staan'; vlug = 5; } else { P.stil = 0; if (sl) houding = 'sluip'; } if (!P.opGrond) P.stil = 0;
    if (P.opGrond && P.snel > .2) { P.stapT += dt * P.snel; if (P.stapT > .3) { P.stapT = 0; if (!sl) (veld.buiten && !P.blok ? fxs.sneeuw : fxs.pootje)(kl(P.snel / 2, .3, 1.2)); } }
    if (P.gek > 0 && P.snel > 3 && Math.random() < dt * 30) stof(p);
  }
  if (P.houdingT > 0) { P.houdingT -= dt; houding = P.houdingV; vlug = 12; }
  // pootje
  P.tikT = Math.max(0, (P.tikT || 0) - dt); if (nam('tik') && P.tikT <= 0 && P.staat !== 'actie') { P.tikT = .24; kat.tikMet(); fxs.zwiep(); P.slag = .09; P.stil = 0; }
  if (P.slag > 0) { P.slag -= dt; if (P.slag <= 0) { const r = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)); if (P.staat === 'klim') r.set(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)); const q = p.clone().addScaledVector(r, P.staat === 'klim' ? .1 : .24); q.y += .13; const nn = tikRond(q, r, P.staat === 'klim' ? .3 : .17, 1.7 + P.snel * .5); if (nn) cam.schok = .012; if (!veld.buiten && q.x < 6.05 && q.x > 5.5 && q.z > -6.25 && q.z < -4.95 && q.y > .4 && q.y < 1.3 && r.x < -.3) ev.tv(tvTik(q)); ev.tik(q, r, nn); } }
  duwSpullen(p, v, .1, HH);
  // landingsring
  const r = P.staat === 'vrij' && P.opGrond ? P.doelRand : null; merk.material.opacity += ((r ? .85 : 0) - merk.material.opacity) * (1 - Math.exp(-12 * dt)); if (r) merk.position.set(r.x, r.y + .012, r.z); merk.scale.setScalar(1 + Math.sin(performance.now() * .006) * .08);
  const hel = P.staat === 'klim' ? -PI / 2 : !P.opGrond && P.staat === 'vrij' ? kl(-v.y * .13, -.6, .55) : P.hel = veld.buiten && P.staat === 'vrij' && (!P.blok || P.blok.top) ? (P.hel || 0) + (kl(-Math.atan((grondVoor(.12) - grondVoor(-.12)) / .24), -.9, .9) - (P.hel || 0)) * (1 - Math.exp(-12 * dt)) : 0; if (houding !== P.vorige) { P.vorige = houding; } kat.zet(houding, vlug);
  kat.update(dt, { pos: p, yaw: P.yaw, snel: P.staat === 'klim' ? P.snel * 1.4 : P.opGrond ? P.snel : 0, vy: v.y, grondY: P.staat === 'klim' ? 0 : P.grondY, helling: hel, draai: P.draai });
}
const stofjes = []; for (let i = 0; i < 14; i++) { const g = gloed(0, -5, 0, .1, 0xffe6c0); g.material.opacity = 0; g.layers.enable(1); stofjes.push({ g, t: 0 }); } let sti = 0;
function stof(p) { const s = stofjes[sti = (sti + 1) % 14]; s.t = .5; s.g.position.set(p.x + (Math.random() - .5) * .15, p.y + .06, p.z + (Math.random() - .5) * .15); }
export function stapStof(dt) { for (const s of stofjes) if (s.t > 0) { s.t -= dt; s.g.material.opacity = Math.max(0, s.t); s.g.scale.setScalar(.14 + (.5 - s.t) * .35); s.g.position.y += dt * .15; } }
export function pose(h, t) { P.houdingV = h; P.houdingT = t; P.stil = 0; }

export function stapCamera(camera, dt, bewegend) {
  cam.yaw -= inv.camX; cam.pitch = kl(cam.pitch + inv.camY, -.18, 1.25); if (Math.abs(inv.camX) + Math.abs(inv.camY) > .0005) cam.zelf = 1.6; inv.camX = inv.camY = 0; cam.afst = kl(cam.afst + inv.zoom, .75, 2.6); inv.zoom = 0; cam.zelf = Math.max(0, (cam.zelf || 0) - dt);
  if (cam.zelf <= 0 && P.staat === 'vrij' && P.snel > .5) { const d = hoekVerschil(P.yaw, cam.yaw); if (Math.abs(d) < 2.5) cam.yaw += Math.sin(d) * dt * (inv.touch ? 1.15 : .75) * Math.min(1, P.snel / 2); }
  const hoog = P.staat === 'klim' ? .22 : .26; v3.set(P.pos.x, P.pos.y + hoog, P.pos.z); const kv = cam.kijk; kv.x += (v3.x - kv.x) * (1 - Math.exp(-14 * dt)); kv.z += (v3.z - kv.z) * (1 - Math.exp(-14 * dt)); kv.y += (v3.y - kv.y) * (1 - Math.exp(-7 * dt));
  const cp = Math.cos(cam.pitch); const d = v4.set(-Math.sin(cam.yaw) * cp, Math.sin(cam.pitch), -Math.cos(cam.yaw) * cp); const wil = cam.afst * (1 + (P.gek > 0 ? .15 : 0) + Math.min(.12, P.snel * .02)) * (camera.aspect < .8 ? 1.25 : 1), m = Math.max(.32, straal(kv, d, wil + .12) - .12); cam.afstNu += (m - cam.afstNu) * (1 - Math.exp(-(m < cam.afstNu ? 26 : 4) * dt));
  camera.position.copy(kv).addScaledVector(d, cam.afstNu); cam.schok = Math.max(0, cam.schok - dt * .09); if (cam.schok > 0) { camera.position.x += (Math.random() - .5) * cam.schok; camera.position.y += (Math.random() - .5) * cam.schok; } camera.lookAt(kv.x, kv.y + .06, kv.z);
  const fov = P.gek > 0 ? 68 : 56; camera.fov += (fov - camera.fov) * (1 - Math.exp(-5 * dt)); camera.updateProjectionMatrix();
}
