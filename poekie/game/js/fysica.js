// Botsingen: de hele kamer bestaat uit rechte blokken (assen gelijk aan de kamer).
import * as THREE from 'three';

export const blokken = [];           // { a:[x,y,z], b:[x,y,z], s:soort, los:bool }
export const KAMER = { x0: 0, x1: 11, z0: -6.7, z1: 2.2, plafond: 2.56 };

// Twee werelden: binnen (vlakke vloer, plafond) en buiten (hoogteverschil, open lucht). Alleen de blokken van de huidige wereld tellen mee.
export const veld = { buiten: false, hoog: () => 0, grens: [-30, -30, 40, 30] };
const sets = { false: [], true: [] };
export function wissel(buiten) {
  if (buiten === veld.buiten) return; sets[veld.buiten] = blokken.slice(); blokken.length = 0; for (const k of sets[buiten]) blokken.push(k); veld.buiten = buiten;
}
export const vloer = (x, z) => veld.buiten ? veld.hoog(x, z) : 0;
export function klem(p, r = .12) {
  const g = veld.buiten ? veld.grens : [0, -6.7, 10.97, 2.2]; const x = p.x, z = p.z; p.x = Math.max(g[0] + r, Math.min(g[2] - r, p.x)); p.z = Math.max(g[1] + r, Math.min(g[3] - r, p.z)); if (veld.buiten && veld.ijs?.(p.x, p.z)) uit: for (let d = .15; d < 3; d += .15) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, u = p.x + Math.sin(a) * d, w = p.z + Math.cos(a) * d; if (!veld.ijs(u, w)) { p.x = u; p.z = w; break uit; } } return x !== p.x || z !== p.z;
}
export const hoogte = (k, x, z) => k.top ? k.top(x, z) : k.b[1];   // bovenkant van een blok, daken lopen schuin
export const nabij = (x, z, r) => blokken.filter(k => k.aan !== false && x > k.a[0] - r && x < k.b[0] + r && z > k.a[2] - r && z < k.b[2] + r);

export function laadBlokken(lijst) {
  for (const k of lijst) blokken.push({ a: [k[0], k[1], k[2]], b: [k[3], k[4], k[5]], s: k[6], los: false });
}
export function losBlok(s, hx, hy, hz) {
  const b = { a: [0, 0, 0], b: [0, 0, 0], s, los: true, aan: true, h: [hx, hy, hz], v: new THREE.Vector3() };
  b.zet = (x, y, z) => { b.a[0] = x - hx; b.b[0] = x + hx; b.a[1] = y; b.b[1] = y + hy; b.a[2] = z - hz; b.b[2] = z + hz; };
  blokken.push(b);
  return b;
}

// Hoogste vlak onder een ronde voetafdruk, niet hoger dan maxY.
export function grond(x, z, r, maxY) {
  let y = vloer(x, z), blok = null;
  for (const k of blokken) {
    if (k.aan === false) continue;
    if (k.top) { if (x > k.a[0] && x < k.b[0] && z > k.a[2] && z < k.b[2]) { const h = k.top(x, z); if (h > y && h <= maxY + .2) { y = h; blok = k; } } continue; }
    if (k.b[1] <= maxY && k.b[1] > y && x > k.a[0] - r && x < k.b[0] + r && z > k.a[2] - r && z < k.b[2] + r) { y = k.b[1]; blok = k; }
  }
  return { y, blok };
}
export function plafondBoven(x, z, r, y) {
  let h = veld.buiten ? 99 : KAMER.plafond;
  for (const k of blokken) {
    if (k.aan === false) continue;
    if (k.a[1] >= y && k.a[1] < h && x > k.a[0] - r && x < k.b[0] + r && z > k.a[2] - r && z < k.b[2] + r) h = k.a[1];
  }
  return h;
}
// Duw een staande cilinder uit de blokken. Geeft true als er iets geraakt is.
export function duw(p, r, y0, y1) {
  let raak = null;
  for (let i = 0; i < 2; i++) for (const k of blokken) {
    if (k.aan === false || k.b[1] <= y0 || k.a[1] >= y1) continue;
    if (k.top && !(k.top(Math.max(k.a[0] + .02, Math.min(p.x, k.b[0] - .02)), Math.max(k.a[2] + .02, Math.min(p.z, k.b[2] - .02))) > y0 + .3)) continue;
    if (k.top && p.x > k.a[0] && p.x < k.b[0] && p.z > k.a[2] && p.z < k.b[2]) { // op een dak tegen een hoger deel: terug naar de lage kant, niet het hele dak af
      let vrij = null; for (let d = .02; d < .3 && !vrij; d += .02) for (let q = 0; q < 12; q++) { const x = p.x + Math.sin(q * .5236) * d, z = p.z + Math.cos(q * .5236) * d; if (x > k.a[0] && x < k.b[0] && z > k.a[2] && z < k.b[2] && k.top(x, z) <= y0 + .3) { vrij = [x, z]; break; } }
      if (vrij) { [p.x, p.z] = vrij; raak = k; continue; } }
    const cx = Math.max(k.a[0], Math.min(p.x, k.b[0])), cz = Math.max(k.a[2], Math.min(p.z, k.b[2]));
    let dx = p.x - cx, dz = p.z - cz; const d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue;
    raak = k;
    if (d2 > 1e-9) { const d = Math.sqrt(d2), f = (r - d) / d; p.x += dx * f; p.z += dz * f; }
    else {
      const o = [p.x - k.a[0], k.b[0] - p.x, p.z - k.a[2], k.b[2] - p.z], m = o.indexOf(Math.min(...o));
      if (m === 0) p.x = k.a[0] - r; else if (m === 1) p.x = k.b[0] + r; else if (m === 2) p.z = k.a[2] - r; else p.z = k.b[2] + r;
    }
  }
  return raak;
}
export function vrij(x, y, z, r) {
  for (const k of blokken) {
    if (k.aan === false) continue;
    if (x > k.a[0] - r && x < k.b[0] + r && y > k.a[1] - r && y < k.b[1] + r * .2 && z > k.a[2] - r && z < k.b[2] + r) return false;
  }
  if (veld.buiten) return x > veld.grens[0] && x < veld.grens[2] && z > veld.grens[1] && z < veld.grens[3];
  return x > .1 && z > KAMER.z0 + .1 && x < 10.95;
}
const groot = new Set(['muur', 'kast', 'aanrecht', 'tvkast', 'tafel', 'huis', 'schuur', 'auto', 'heg']);
// Straal voor de camera: alleen grote dingen tellen mee.
export function straal(o, d, max) {
  let t = max;
  if (veld.buiten) { for (let q = .15; q < t; q += .15) if (o.y + d.y * q < veld.hoog(o.x + d.x * q, o.z + d.z * q) + .07) { t = q; break; } } else if (d.y > 0) t = Math.min(t, (2.52 - o.y) / d.y);
  if (!veld.buiten && d.y < 0) t = Math.min(t, (.08 - o.y) / d.y);
  for (const k of blokken) {
    if (!groot.has(k.s)) continue;
    let t0 = 0, t1 = t;
    for (let i = 0; i < 3; i++) {
      const oi = o.getComponent(i), di = d.getComponent(i);
      if (Math.abs(di) < 1e-7) { if (oi < k.a[i] || oi > k.b[i]) { t1 = -1; break; } continue; }
      let a = (k.a[i] - oi) / di, b = (k.b[i] - oi) / di; if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) break;
    }
    if (t0 <= t1 && t1 > 0 && t0 < t) t = t0;
  }
  return Math.max(0, t);
}
// Bol tegen blokken, voor ballen en vallende spullen. Geeft de klapsnelheid terug.
const n = new THREE.Vector3();
export function bolStap(p, v, r, dt, veer, wrijving) {
  let klap = 0, op = false;
  const st = Math.max(1, Math.ceil(v.length() * dt / (r * .8))); dt /= st;
  for (let s = 0; s < st; s++) {
    v.y -= 9.8 * dt; p.addScaledVector(v, dt);
    const vl = vloer(p.x, p.z); if (p.y < vl + r) { klap = Math.max(klap, -v.y); p.y = vl + r; if (v.y < 0) v.y *= -veer; if (Math.abs(v.y) < .35) v.y = 0; op = true; }
    for (const k of blokken) {
      if (k.aan === false) continue;
      if (p.x < k.a[0] - r || p.x > k.b[0] + r || p.y < k.a[1] - r || p.y > k.b[1] + r || p.z < k.a[2] - r || p.z > k.b[2] + r) continue;
      n.set(p.x - Math.max(k.a[0], Math.min(p.x, k.b[0])), p.y - Math.max(k.a[1], Math.min(p.y, k.b[1])), p.z - Math.max(k.a[2], Math.min(p.z, k.b[2])));
      let d = n.length();
      if (d >= r) continue;
      if (d < 1e-6) {
        const o = [p.x - k.a[0], k.b[0] - p.x, k.b[1] - p.y, p.z - k.a[2], k.b[2] - p.z], m = o.indexOf(Math.min(...o));
        n.set(m === 0 ? -1 : m === 1 ? 1 : 0, m === 2 ? 1 : 0, m === 3 ? -1 : m === 4 ? 1 : 0); p.addScaledVector(n, o[m] + r);
      } else { n.multiplyScalar(1 / d); p.addScaledVector(n, r - d); }
      const vn = v.dot(n);
      if (vn < 0) { klap = Math.max(klap, -vn); v.addScaledVector(n, -vn * (1 + veer)); }
      if (n.y > .7) { op = true; if (Math.abs(v.y) < .35) v.y = 0; }
    }
    klem(p, r);
  }
  if (op) { const f = Math.exp(-wrijving * dt * st); v.x *= f; v.z *= f; }
  return { klap, op };
}
