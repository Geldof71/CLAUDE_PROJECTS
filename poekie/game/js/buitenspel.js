// Alles wat buiten leeft en gebeurt: vogels, muis, Rooie, kliko's, sneeuwpop, verkeer, en de opdrachten die erbij horen.
import * as THREE from 'three';
import { doek, gloed } from './wereld.js';
import { losBlok, veld, grond, blokken } from './fysica.js';
import { inv } from './invoer.js';
import { P, cam, palen, doeActie, pose } from './speler.js';
import { plek } from './tuin.js';
import { spat } from './spullen.js';
import { speel, fxs } from './geluid.js';
import { Kat } from './kat.js';
import { LUIK, inBuiten } from './buiten.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), R = (a, b) => a + Math.random() * (b - a), PI = Math.PI, L = (a, b, t) => a + (b - a) * t, h = (x, z) => veld.hoog(x, z);
const draai = (van, naar, t) => { let d = (naar - van) % (2 * PI); d = d > PI ? d - 2 * PI : d < -PI ? d + 2 * PI : d; return van + d * t; };
export const tuinvis = [[-1, 3.5, 1.2], [6, 6.1, -2], [9, 8.15, .2], [-9.5, 6.35, 7.4], [15, 2.6, 9.3], [31, 3.75, 9.1], [18.5, -.62, -20], [3.35, .3, 9.1], [-6, 1.75, -.4], [-.4, .5, -13.6], [24, .4, 13.5], [-15.6, .3, -8]];
const G = new THREE.Group(), bak = [], vogels = [], prent = []; let K, pop, muis, rood, vuur, rook, wagen, glijT = 0, ijsKras;
const st = (c, m = 'Lambert', o = {}) => new THREE[`Mesh${m}Material`]({ color: c, ...o });
const voeg = (g, m, x, y, z, o = G) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); o.add(q); return q; };

export const opdrachten = [
  { id: 'buiten', t: 'De wijde wereld', h: 'Er zit een kattenluik in de schuifpui, bij de keuken. Je weet wat je te doen staat.', waar: () => V(LUIK.x, .3, LUIK.binnen) },
  { id: 'tramp', t: 'Hoger, hoger!', h: () => `Spring tien keer op de trampoline. Houd ${inv.touch ? 'de springknop' : 'spatie'} ingedrukt om steeds hoger te gaan.`, max: 10, waar: () => V(15, 1.1, 9.3) },
  { id: 'ijs', t: 'Kunstrijden op vier poten', h: 'Glijd 25 meter over het ijs. Het zwembad is dicht, maar wel glad.', max: 25, waar: () => V(...plek.bad) },
  { id: 'kliko', t: 'Vuilnisdag', h: 'Tik drie kliko\'s om. Even kijken wat erin zit.', max: 3, waar: () => K.dichtst(bak.filter(b => !b.om).map(b => b.p)) },
  { id: 'kap', t: 'Stoelverwarming', h: 'De motor is nog warm. Ga op alle drie de auto\'s op de motorkap liggen.', max: 3, waar: () => K.dichtst(plek.motorkap.filter(m => !K.heeft('kap', m.nr)).map(m => V(m.x, m.y + .2, m.z))) },
  { id: 'vogel', t: 'Een hapje bij het vogelhuisje', h: 'Sluip naar de vogels en sla toe. Drie keer bijna raak telt ook.', max: 3, waar: () => K.dichtst(vogels.filter(v => v.staat === 'pikt').map(v => v.g.position)) || V(21, 1, 2.5) },
  { id: 'pop', t: 'Wie is dat?', h: 'Er staat een witte vreemdeling op het gazon. Geef hem een paar tikken.', max: 4, waar: () => V(25, .8, 4.6) },
  { id: 'nok', t: 'Dakhaas', h: 'Klim via de regenpijp naast de schuifpui omhoog, helemaal tot de nok van het huis.', waar: () => P.pos.y > 2.8 && P.pos.x < 11 ? V(5, 7, .24) : V(-1.6, 1.4, 2.7) },
  { id: 'rook', t: 'De schoorsteen', h: 'Kijk of de Kerstman al onderweg is.', waar: () => V(9, 8.2, .2), kan: () => K.S().af.nok },
  { id: 'uitkijk', t: 'Uitkijkpost', h: 'Klim in de grote boom op de hoek van de tuin.', waar: () => V(31.9, 3.2, 9.4) },
  { id: 'muis', t: 'Cadeautje voor het personeel', h: () => muis?.vast ? 'Breng hem naar het kattenluik. Ze zullen zó blij zijn.' : 'Er rent een muis langs de heg. Vang hem.', waar: () => muis.vast ? V(LUIK.x, .3, LUIK.buiten) : muis.p.clone().setY(muis.p.y + .2) },
  { id: 'jacht', t: 'Van mijn erf af', h: 'Rooie zit in jouw tuin. Ren achter hem aan en tik hem drie keer.', max: 3, waar: () => rood.pos.clone().setY(rood.pos.y + .5) },
].map(o => (o.bui = o.id !== 'buiten', o));
export const reactie = { buiten: null, tramp: 'De buren vragen of dat jouw kat is, op die trampoline.', kliko: 'Wie heeft de kliko\'s omgegooid? POEKIE.', kap: 'Er staan overal pootjes op de auto. Overal.', pop: 'Onze sneeuwpop... wat heeft hij je ooit misdaan?', nok: 'De overbuurvrouw appt: er zit een kat op jullie dak.', rook: 'Waarom ben je zwart, Poekie?', muis: 'O nee. O nee nee nee. Dank je wel, schat. Maar nee.', jacht: 'Rooie is thuis en komt voorlopig niet meer buiten.', vogel: 'De vogels zijn verhuisd naar de buren.' };

export function maakBuitenspel(k) { // k: gereedschap uit het hoofdbestand
  K = k;
  // kliko's
  const kleur = [0x2b5f9c, 0x3f6f3c, 0x3a3d44, 0xc8642c]; [[19.3, 9], [19.35, 9.8], [19.4, 10.6], [19.45, 11.35]].forEach(([x, z], i) => { const g = new THREE.Group(), m = st(kleur[i]), y = h(x, z), q = voeg(new THREE.CylinderGeometry(.36, .29, .95, 4, 1).rotateY(PI / 4), m, 0, .53, 0, g); voeg(new THREE.BoxGeometry(.6, .06, .62), st(new THREE.Color(kleur[i]).multiplyScalar(.7)), 0, 1.03, 0, g); voeg(new THREE.BoxGeometry(.58, .05, .6), st(0xe6ecf8), .01, 1.08, 0, g); for (const s of [-1, 1]) voeg(new THREE.CylinderGeometry(.1, .1, .06, 12).rotateX(PI / 2), st(0x15161a), -.24, .1, s * .27, g); g.position.set(x, y, z); G.add(g); const b = losBlok('kliko', .28, 1.08, .29); b.zet(x, y, z); bak.push({ g, b, x, z, y, p: V(x, y + 1.2, z), om: 0, v: 0, kleur: kleur[i] }); });
  // sneeuwpop
  { const x = 25, z = 4.6, y = h(x, z), g = pop = new THREE.Group(), w = st(0xeaf0fb), zw = st(0x1c1a19); g.position.set(x, y, z); G.add(g); voeg(new THREE.SphereGeometry(.42, 24, 18), w, 0, .34, 0, g); voeg(new THREE.SphereGeometry(.3, 22, 16), w, 0, .92, 0, g); const kop = g.kop = new THREE.Group(); kop.position.set(0, 1.36, 0); g.add(kop); voeg(new THREE.SphereGeometry(.21, 20, 16), w, 0, 0, 0, kop); voeg(new THREE.ConeGeometry(.035, .22, 10).rotateX(-PI / 2 + PI), st(0xe07a28), 0, 0, .28, kop).rotation.x = PI; for (const s of [-1, 1]) voeg(new THREE.SphereGeometry(.025, 8, 8), zw, s * .075, .06, .19, kop); voeg(new THREE.CylinderGeometry(.27, .27, .02, 24), zw, 0, .17, 0, kop); voeg(new THREE.CylinderGeometry(.17, .18, .24, 24), zw, 0, .29, 0, kop); voeg(new THREE.CylinderGeometry(.183, .183, .05, 24), st(0xb3222c), 0, .21, 0, kop); for (const q of [.8, .95, 1.08]) voeg(new THREE.SphereGeometry(.022, 8, 8), zw, 0, q, .29 - Math.abs(q - .93) * .2, g); voeg(new THREE.TorusGeometry(.2, .05, 10, 24).rotateX(PI / 2), st(0xb3222c), 0, 1.17, 0, g); for (const s of [-1, 1]) { const a = voeg(new THREE.CylinderGeometry(.012, .02, .55, 5), st(0x4a3423), s * .48, 1.02, 0, g); a.rotation.z = -s * 1.1; } g.rotation.y = -1.9; const b = losBlok('pop', .34, 1.1, .34); b.zet(x, y, z); g.b = b; g.v = 0; g.klap = 0; g.kp = V(0, 1.36, 0); g.kv = V(0, 0, 0); g.los = false; }
  // vogelhuisje
  { const x = 21, z = 2.6, y = h(x, z), ht = st(0x7a5a3c); voeg(new THREE.CylinderGeometry(.03, .04, 1.25, 8), ht, x, y + .62, z); voeg(new THREE.BoxGeometry(.5, .03, .4), ht, x, y + 1.26, z); for (const s of [-1, 1]) { voeg(new THREE.BoxGeometry(.36, .02, .5), st(0xdfe7f6), x + s * .13, y + 1.62, z).rotation.z = -s * .6; for (const q of [-1, 1]) voeg(new THREE.BoxGeometry(.03, .3, .03), ht, x + s * .21, y + 1.42, z + q * .16); } losBlok('huisje', .25, 1.28, .2).zet(x, y, z);
    const lf = new THREE.SphereGeometry(.055, 12, 9).scale(.8, .85, 1.25), kp = new THREE.SphereGeometry(.036, 10, 8), sn = new THREE.ConeGeometry(.01, .03, 5).rotateX(PI / 2), vl = new THREE.CircleGeometry(.075, 5).scale(1, .55, 1).rotateX(-PI / 2).translate(.07, 0, 0);
    for (let i = 0; i < 7; i++) { const g = new THREE.Group(), rb = i % 3 === 0; const m = st(rb ? 0x6f5a45 : i % 3 === 1 ? 0x2a2b31 : 0x8a7258, 'Lambert', { side: 2 }); voeg(lf, m, 0, .06, 0, g); if (rb) voeg(new THREE.SphereGeometry(.043, 10, 8), st(0xc8562a), 0, .066, .03, g); g.k = voeg(kp, m, 0, .115, .055, g); voeg(sn, st(0xd9962c), 0, .112, .1, g); voeg(new THREE.BoxGeometry(.03, .008, .08), m, 0, .065, -.09, g).rotation.x = .25; g.a = voeg(vl, m, .02, .075, 0, g); g.b = voeg(vl, m, -.02, .075, 0, g); g.b.scale.x = -1; G.add(g); const v = { g, i, t: R(0, 3), v: V(0, 0, 0) }; landen(v); g.position.copy(v.doel); v.staat = 'pikt'; vogels.push(v); } }
  // muis
  { const g = new THREE.Group(), m = st(0x7d6a5c); voeg(new THREE.SphereGeometry(.03, 12, 10).scale(.85, .8, 1.5), m, 0, .025, 0, g); for (const s of [-1, 1]) voeg(new THREE.SphereGeometry(.013, 8, 6), st(0xb58f86), s * .016, .05, .025, g); const s = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, .02, -.04), V(.012, .012, -.08), V(-.012, .01, -.13)]), 8, .0035, 5); voeg(s, st(0xb58f86), 0, 0, 0, g); G.add(g); muis = { g, p: V(24, 0, 6.9), doel: V(24, 0, 6.9), yaw: 0, t: 0, vast: false, weg: 0 }; }
  // vuurkorf, rook uit de schoorsteen, boomhut, voorbijrijdende auto
  vuur = []; for (let i = 0; i < 6; i++) { const s = gloed(plek.vuur[0], plek.vuur[1], plek.vuur[2], .3, 0xff8a30, G); s.f = i / 6; vuur.push(s); }
  const rt = doek(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(200,205,225,.5)'); q.addColorStop(1, 'rgba(200,205,225,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }); rook = []; for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: rt, transparent: true, depthWrite: false })); s.f = i / 12; G.add(s); rook.push(s); }
  { const x = 31.9, z = 9.4, y = h(x, z), ht = st(0x8a6a4c); for (let i = 0; i < 6; i++) voeg(new THREE.BoxGeometry(.2, .05, 1.3), ht, x - 1.25 + i * .215, y + 3.05, z); for (const q of [-.55, .55]) voeg(new THREE.BoxGeometry(1.3, .07, .07), ht, x - .7, y + 2.99, z + q); voeg(new THREE.BoxGeometry(.05, .35, 1.3), ht, x - 1.36, y + 3.25, z); losBlok('boomhut', .65, .08, .65).zet(x - .7, y + 3, z); palen.push({ x, z, r: .21, y0: y, top: y + 3.0, op: [x - .55, y + 3.08, z], naam: 'boom' }); plek.hut = V(x - .7, y + 3.08, z); }
  { const g = wagen = new THREE.Group(), m = st(0x7c2f35, 'Phong'), d = st(0x10141c, 'Phong'); voeg(new THREE.BoxGeometry(1.7, .62, 4.2), m, 0, .62, 0, g); voeg(new THREE.BoxGeometry(1.45, .52, 2.2), d, 0, 1.18, -.2, g); for (const s of [-1, 1]) for (const q of [-1.3, 1.3]) voeg(new THREE.CylinderGeometry(.32, .32, .2, 16).rotateZ(PI / 2), st(0x15161a), s * .78, .32, q, g); for (const s of [-1, 1]) { gloed(s * .6, .66, 2.2, 1.3, 0xfff0cc, g); gloed(s * .6, .75, -2.2, .5, 0xff3020, g); } const lb = voeg(new THREE.PlaneGeometry(3.4, 9).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: rt, color: 0xffe2a8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), 0, .12, 6, g); lb.renderOrder = 2; g.t = 6; g.r = 1; g.visible = false; G.add(g); }
  // pootjes op de motorkap
  const pt = doek(128, 128, g => { g.fillStyle = 'rgba(120,96,74,.75)'; const poot = (x, y) => { g.beginPath(); g.ellipse(x, y + 4, 6, 5, 0, 0, 7); g.fill(); for (const [a, b] of [[-8, -3], [-3, -8], [3, -8], [8, -3]]) { g.beginPath(); g.ellipse(x + a, y + b, 2.7, 3.6, 0, 0, 7); g.fill(); } }; for (const [x, y] of [[26, 104], [48, 88], [38, 62], [66, 50], [58, 24], [88, 20], [96, 60], [84, 96]]) poot(x, y); }); for (const m of plek.motorkap) { const o = voeg(new THREE.PlaneGeometry(.9, .9).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: pt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), m.x, m.y + .045, m.z); o.visible = K.heeft('kap', m.nr); prent.push(o); }
  rood = { kat: new Kat(G, { lagen: k.lagen, kleur: 0xd9782f, mix: .92, schaal: 1.04, stil: true }), pos: V(20, 0, 5), yaw: 0, snel: 0, staat: 'zit', wp: 0, t: 0, weg: 0 }; rood.pos.y = h(20, 5);
  return inBuiten(G);
}
export const dingen = () => [
  ...plek.motorkap.map(m => ({ bui: true, p: V(m.x, m.y, m.z), r: .75, y: .25, l: 'Opwarmen', doe: () => K.warm(m.x, m.y + .01, m.z, () => { prent[m.nr].visible = true; K.vooruit('kap', 1, m.nr); }) })),
  { bui: true, p: V(9, 7.8, .2), r: .7, y: .3, l: 'In de schoorsteen kijken', doe: () => doeActie({ houding: 'eet', yaw: PI / 2, plek: { x: 8.78, z: .2 }, duur: 2.4, vast: true, klaar: () => { spat(V(9, 8.1, .2), '#1a1a1e', 22, .012, .9); speel('blaas', .6, 1.4); pose('boos', .8); K.vooruit('rook'); } }) },
  { bui: true, p: plek.hut, r: .7, y: .3, l: 'Uitkijken', doe: () => doeActie({ houding: 'zit', yaw: -PI / 2, duur: 5, stap: (dt, t) => { if (t < .05) { cam.yaw = -PI / 2 + .3; cam.pitch = .28; } }, klaar: () => K.vooruit('uitkijk') }) },
  { bui: true, p: V(...plek.bankje), r: .7, y: .2, l: 'Slapen op het bankje', doe: () => K.warm(...plek.bankje) },
  { bui: true, p: V(6.4, 0, 4.2), r: 1.15, y: .2, l: 'Bij het vuur liggen', als: () => Math.hypot(P.pos.x - 6.4, P.pos.z - 4.2) > .4, doe: () => K.warm(P.pos.x, P.pos.y, P.pos.z) },
  { bui: true, p: V(LUIK.x, 0, LUIK.buiten + .1), r: .75, y: .3, l: 'Muis neerleggen', als: () => muis.vast, doe: () => doeActie({ houding: 'eet', yaw: PI, duur: 1.2, vast: true, klaar: () => { muis.vast = false; muis.weg = 40; muis.g.position.set(LUIK.x + .1, .0, LUIK.buiten - .15); muis.g.visible = true; K.hart(P.pos, 5); speel('miauw', 1, 1.1); K.vooruit('muis'); } }) },
];

// ---------- vogels
function landen(v) { const a = R(0, 7), r = v.i < 2 ? .1 : R(.6, 2.6); v.doel = v.i < 2 ? V(21 + (v.i ? .13 : -.13), h(21, 2.6) + 1.28, 2.6) : V(21 + Math.sin(a) * r, 0, 2.6 + Math.cos(a) * r); if (v.i > 1) v.doel.y = h(v.doel.x, v.doel.z); }
function schrik(v, raak) { v.staat = 'vlucht'; v.t = R(9, 16); const a = Math.atan2(v.g.position.x - P.pos.x, v.g.position.z - P.pos.z) + R(-.6, .6); v.v.set(Math.sin(a) * 3.4, R(2.4, 3.6), Math.cos(a) * 3.4); if (raak) { spat(v.g.position, '#8a7258', 10, .009, .7); fxs.tjilp(1.3); K.vooruit('vogel'); } }
function stapVogels(dt, tijd) {
  for (const v of vogels) {
    const g = v.g, d = g.position.distanceTo(P.pos); v.t -= dt; let fl = 0;
    if (v.staat === 'pikt') { const s = Math.sin(tijd * 7 + v.i * 2.1), eet = Math.sin(tijd * .9 + v.i * 1.7) > .1; g.k.position.y = eet ? .085 + Math.max(0, s) * .03 : .115; g.k.position.z = eet ? .075 : .055; if (v.t < 0 && v.i > 1) { v.t = R(1.5, 5); g.rotation.y += R(-1.4, 1.4); v.hup = .22; } if (v.hup > 0) { v.hup -= dt; g.position.x += Math.sin(g.rotation.y) * dt * .5; g.position.z += Math.cos(g.rotation.y) * dt * .5; g.position.y = h(g.position.x, g.position.z) + Math.sin(Math.max(0, v.hup) / .22 * PI) * .04; }
      const lucht = !P.opGrond, bang = lucht ? .34 : inv.sluip ? .55 : P.snel > 2 ? 2.6 : P.snel > .2 ? 1.7 : .8; if (d < bang) { schrik(v, d < .62 && (lucht || inv.sluip || P.tikT > 0)); if (!inv.sluip) for (const q of vogels) if (q.staat === 'pikt' && Math.random() < .5) schrik(q); fxs.tjilp(1); } }
    else if (v.staat === 'vlucht') { fl = 1; g.position.addScaledVector(v.v, dt); v.v.y += (g.position.y < 7 ? .6 : -.8) * dt; g.rotation.y = Math.atan2(v.v.x, v.v.z); if (v.t < 0 && P.pos.distanceTo(V(21, 0, 2.6)) > 3.2) { landen(v); v.staat = 'terug'; g.position.set(v.doel.x + R(-8, 8), 8, v.doel.z + R(-8, 8)); } }
    else { fl = 1; const q = v.doel.clone().sub(g.position), l = q.length(); g.position.addScaledVector(q, Math.min(1, dt * 3.2 / l)); g.rotation.y = Math.atan2(q.x, q.z); if (l < .06) { g.position.copy(v.doel); v.staat = 'pikt'; v.t = R(1, 4); } }
    const f = fl ? Math.sin(tijd * 38 + v.i) * 1.1 : 0; g.a.visible = g.b.visible = !!fl; g.a.rotation.z = f; g.b.rotation.z = -f; g.visible = g.position.y < 14;
  }
}
// ---------- muis
const schuil = [[19, 7.1], [22, 7.1], [26, 7.1], [28, 9], [24, 12.8], [13, 11.3], [12, 7.4], [28.5, .2], [22, -1], [15, -1.8]];
function stapMuis(dt) {
  const m = muis, g = m.g; if (m.vast) { const s = Math.sin(P.yaw), c = Math.cos(P.yaw); g.position.set(P.pos.x + s * .3, P.pos.y + .19, P.pos.z + c * .3); g.rotation.set(0, P.yaw + PI / 2, .3); return; }
  if (m.weg > 0) { m.weg -= dt; if (m.weg <= 0) { m.p.set(26, 0, 7.1); m.doel.copy(m.p); } return; } g.rotation.z = 0;
  const d = Math.hypot(P.pos.x - m.p.x, P.pos.z - m.p.z), bang = d < (inv.sluip ? .75 : P.snel > 2 ? 2.8 : 1.9); m.t -= dt; const l = Math.hypot(m.doel.x - m.p.x, m.doel.z - m.p.z);
  if (l < .1 && (m.t < 0 || bang)) { let b = null, bs = -1e9; for (const s of schuil) { const v = bang ? Math.hypot(s[0] - P.pos.x, s[1] - P.pos.z) * .6 - Math.hypot(s[0] - m.p.x, s[1] - m.p.z) : R(0, 1); if (Math.hypot(s[0] - m.p.x, s[1] - m.p.z) > .5 && v > bs) { bs = v; b = s; } } m.doel.set(b[0], 0, b[1]); m.t = R(2, 5); if (bang) fxs.piep(); }
  if (l >= .1) { const v = bang ? 2.35 : .8, w = Math.atan2(m.doel.x - m.p.x, m.doel.z - m.p.z); m.yaw = draai(m.yaw, w + Math.sin(performance.now() * .004) * .5, 1 - Math.exp(-9 * dt)); m.p.x += Math.sin(w) * v * dt; m.p.z += Math.cos(w) * v * dt; }
  m.p.y = h(m.p.x, m.p.z); g.position.copy(m.p); g.rotation.y = m.yaw; if (d < .2 && P.pos.y < m.p.y + .4) vang();
}
function vang() { if (muis.vast || muis.weg > 0) return; muis.vast = true; fxs.piep(); fxs.punt(); K.meld('Gevangen!', 'Breng hem naar het kattenluik'); K.kaart(); }
// ---------- Rooie in de tuin
const rondje = [[20, 5], [27, 1.5], [30, 4], [27.5, 6.4], [17, 6], [13, 4], [12, .5], [18, -.5], [24, .5]];
function stapRood(dt) {
  const r = rood; r.t -= dt; r.koel = Math.max(0, (r.koel || 0) - dt); if (r.weg > 0) { r.weg -= dt; r.kat.zichtbaar(false); if (r.weg <= 0) { r.pos.set(20, h(20, 5), 5); r.staat = 'zit'; r.kat.zichtbaar(true); } return; }
  const d = Math.hypot(P.pos.x - r.pos.x, P.pos.z - r.pos.z); let v = 0, ho = 'zit';
  if (r.staat === 'zit') { r.yaw = draai(r.yaw, d < 6 ? Math.atan2(P.pos.x - r.pos.x, P.pos.z - r.pos.z) : r.yaw, 1 - Math.exp(-3 * dt)); if (d < 2.4) { r.staat = 'boos'; r.t = .7; speel('blaas', .8, 1.15); } }
  if (r.staat === 'boos') { ho = 'boos'; if (r.t < 0) { r.staat = 'ren'; r.t = 9; } }
  if (r.staat === 'ren') { ho = 'staan'; const q = r.eind ? [16, 14.4] : rondje[r.wp], dx = q[0] - r.pos.x, dz = q[1] - r.pos.z, l = Math.hypot(dx, dz); v = r.eind ? 4 : d < 1.6 ? 2.95 : 2.4; if (l < .4) { if (r.eind) { r.weg = 90; r.eind = false; } else { let b = 0, bs = -1e9; rondje.forEach((s, i) => { if (i === r.wp) return; const w = Math.hypot(s[0] - P.pos.x, s[1] - P.pos.z) - Math.hypot(s[0] - r.pos.x, s[1] - r.pos.z) * .7 + R(0, 2); if (w > bs) { bs = w; b = i; } }); r.wp = b; if (d > 6) r.staat = 'zit'; } } r.yaw = draai(r.yaw, Math.atan2(dx, dz), 1 - Math.exp(-7 * dt)); r.pos.x += Math.sin(r.yaw) * v * dt; r.pos.z += Math.cos(r.yaw) * v * dt; if (d < .5 && r.t < 8.2 && !r.eind) raakRood(); }
  r.pos.y = L(r.pos.y, h(r.pos.x, r.pos.z), 1 - Math.exp(-14 * dt)); r.snel = L(r.snel, v, 1 - Math.exp(-7 * dt)); r.kat.zet(ho, 9); r.kat.update(dt, { pos: r.pos, yaw: r.yaw, snel: r.snel, grondY: r.pos.y });
}
function raakRood() { const r = rood; if (r.koel > 0) return; r.koel = .9; r.t = 9; speel('blaas', 1, 1.2); spat(r.pos.clone().setY(r.pos.y + .2), '#d9782f', 12, .008, .7); K.vooruit('jacht'); if (K.S().af.jacht) r.eind = true; else { let b = rondje.map((s, i) => [Math.hypot(s[0] - P.pos.x, s[1] - P.pos.z), i]).sort((a, c) => c[0] - a[0])[0][1]; r.wp = b; r.pos.x += Math.sin(P.yaw) * .5; r.pos.z += Math.cos(P.yaw) * .5; } }

export function tik(q, r) {
  for (const b of bak) if (!b.om && Math.abs(q.x - b.x) < .5 && Math.abs(q.z - b.z) < .52 && q.y < b.y + 1.5) { b.raak = (b.raak || 0) + 1; b.duw = Math.abs(r.z) > Math.abs(r.x) ? (r.z > 0 ? 1 : -1) : 0; b.dx = b.duw ? 0 : r.x > 0 ? 1 : -1; fxs.tik(1); if (b.raak >= 2 || P.snel > 2 || q.y > b.y + .9) { b.om = .02; b.v = .8; fxs.zwiep(); } else b.wieb = .5; return; }
  if (Math.hypot(q.x - pop.position.x, q.z - pop.position.z) < .62 && !pop.los) { spat(q, '#eef3fc', 14, .014, .8); fxs.plof(.5); pop.klap++; pop.v = .3; K.vooruit('pop'); if (pop.klap >= 4) { pop.los = true; pop.kv.set(r.x * 1.5, 1.6, r.z * 1.5); pop.t = 40; } return; }
  if (!muis.vast && muis.weg <= 0 && muis.g.position.distanceTo(q) < .34) vang();
  if (rood.weg <= 0 && !rood.eind && Math.hypot(q.x - rood.pos.x, q.z - rood.pos.z) < .5) raakRood();
  for (const v of vogels) if (v.staat === 'pikt' && v.g.position.distanceTo(q) < .4) schrik(v, true);
}
export function stapBuitenspel(dt, tijd) {
  stapVogels(dt, tijd); stapMuis(dt); stapRood(dt);
  for (const b of bak) { if (b.om && b.om < PI / 2) { b.v += dt * 7 * Math.sin(b.om) + dt * 1.5; b.om += b.v * dt; if (b.om >= PI / 2) { b.om = PI / 2; fxs.val(); b.t = 60; for (let i = 0; i < 3; i++) spat(V(b.x + (b.dx || 0) * 1.2, b.y + .3, b.z + b.duw * 1.2), ['#e8e2d2', '#d9a441', '#7fa65a'][i], 8, .02, .9); b.b.aan = false; b.lig = losBlok('kliko', b.dx ? .52 : .3, .56, b.dx ? .3 : .52); b.lig.zet(b.x + (b.dx || 0) * .72, b.y, b.z + b.duw * .72); K.vooruit('kliko'); } b.g.rotation.set(b.duw * b.om, 0, -(b.dx || 0) * b.om); } else if (b.om) { b.t -= dt; if (b.t < 0 && P.pos.distanceTo(b.p) > 6) { b.om = 0; b.raak = 0; b.v = 0; b.g.rotation.set(0, 0, 0); b.b.aan = true; blokken.splice(blokken.indexOf(b.lig), 1); } } else if (b.wieb > 0) { b.wieb -= dt; b.g.rotation.z = Math.sin(b.wieb * 24) * b.wieb * .12; } }
  if (pop.v > 0) { pop.v -= dt; pop.rotation.z = Math.sin(pop.v * 30) * pop.v * .15; } if (pop.los) { const k = pop.kp, v = pop.kv; v.y -= 9.8 * dt; k.addScaledVector(v, dt); if (k.y < .2) { k.y = .2; v.y *= -.3; v.x *= .97; v.z *= .97; } pop.kop.position.copy(k); pop.kop.rotation.x += v.z * dt * 4; pop.kop.rotation.z -= v.x * dt * 4; pop.t -= dt; if (pop.t < 0 && P.pos.distanceTo(pop.position) > 7) { pop.los = false; pop.klap = 0; k.set(0, 1.36, 0); v.set(0, 0, 0); pop.kop.position.copy(k); pop.kop.rotation.set(0, 0, 0); } }
  // glijden
  if (P.glad && P.opGrond) { const s = Math.hypot(P.vel.x, P.vel.z); if (s > .5) { glijT += s * dt; if (glijT > .5) { if (!K.S().af.ijs) K.stil('ijs', glijT); glijT = 0; if (Math.random() < .5) fxs.schaats(); } } }
  if (plek.dak && P.opGrond && P.pos.y > 6.4 && !K.S().af.nok && P.blok?.s === 'dak') K.vooruit('nok');
  if (plek.mat) { plek.dal = L(plek.dal || 0, P.blok?.s === 'tramp' ? .06 : 0, 1 - Math.exp(-10 * dt)); if (plek.veer > 0) plek.veer -= dt; plek.mat.scale.y = 1; plek.mat.position.y = plek.tramp[1] - .01 - plek.dal - Math.max(0, plek.veer || 0) * .9; }
}
export function stuit(v, st) { plek.veer = .16; fxs.boing(v); if (v > 3 && st) K.vooruit('tramp'); }
export function sfeer(dt, tijd) { // loopt ook in het menu door
  for (const s of vuur) { s.f = (s.f + dt * 1.4) % 1; s.position.set(plek.vuur[0] + Math.sin(tijd * 9 + s.f * 20) * .05, plek.vuur[1] - .1 + s.f * .5, plek.vuur[2] + Math.cos(tijd * 7 + s.f * 30) * .05); s.scale.setScalar(.55 * (1 - s.f) + .08); s.material.opacity = 1 - s.f; }
  for (const s of rook) { s.f = (s.f + dt * .13) % 1; s.position.set(plek.schoorsteen[0] + s.f * 1.8 + Math.sin(tijd * .5 + s.f * 6) * .15, plek.schoorsteen[1] + s.f * 3.4, plek.schoorsteen[2] - s.f * .8); s.scale.setScalar(.35 + s.f * 1.7); s.material.opacity = (1 - s.f) * .8 * Math.min(1, s.f * 8); }
  plek.lichtjes.material.opacity = .82 + Math.sin(tijd * 1.8) * .18;
  const w = wagen; w.t -= dt; if (w.t < 0 && !w.visible) { w.visible = true; w.r = -w.r; w.position.set(w.r > 0 ? 39.2 : 37, .55, -70 * w.r); w.rotation.y = w.r > 0 ? 0 : PI; } if (w.visible) { w.position.z += w.r * 9.5 * dt; w.position.x = (w.r > 0 ? 39.4 : 37.2) + w.position.z * .02; if (Math.abs(w.position.z) > 72) { w.visible = false; w.t = R(14, 32); } else if (veld.buiten && Math.abs(w.position.z - P.pos.z) < 14 && P.pos.x > 18 && Math.random() < dt * 6) fxs.zoem(); }
}
export const staat = { bak, vogels, get muis() { return muis; }, get rood() { return rood; }, get pop() { return pop; } };
