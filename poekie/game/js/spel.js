// Hoofdbestand: laden, opdrachten, bewoners (Rooie, stofzuiger, mot), schermen en de spelklok.
import * as THREE from 'three';
import * as BS from './buitenspel.js';
import { scene, wereld, laadWereld, maakSpiegeling, boomp, schudBoom, tele, gloed, doek } from './wereld.js';
import { losBlok, grond, veld, wissel } from './fysica.js';
import { maakBuiten, zetBuiten, afdruk, overal, LUIK } from './buiten.js';
import { laadKat, Kat, garderobe } from './kat.js';
import { stapScherven, schervenMesh, spullen, ballen, maakSpullen, maakScherven, stapSpullen, gebeurtenis, spat, los, zuigScherven, herstel } from './spullen.js';
import { inv, lees, nam, zetActief } from './invoer.js';
import { P, cam, ev, stapSpeler, stapCamera, stapStof, doeActie, stopActie, pose } from './speler.js';
import { geluid, haalGeluid, start as startGeluid, speel, fxs, zetMuziek, zetEffect, volgendNummer } from './geluid.js';

const $ = s => document.querySelector(s), V = (x, y, z) => new THREE.Vector3(x, y, z), R = (a, b) => a + Math.random() * (b - a), PI = Math.PI;
const mobiel = inv.touch, LAGEN = mobiel ? 8 : 16;

// ---------- bewaren
let S = { af: {}, n: {}, vis: [], vis2: [], draag: 'niets', vrij: ['niets'], streken: 0, muziek: true, effect: true, gespeeld: false };
try { const o = JSON.parse(localStorage.getItem('poekie1')); if (o) S = { ...S, ...o }; } catch { /* dan zonder bewaren */ }
const bewaar = () => { try { localStorage.setItem('poekie1', JSON.stringify(S)); } catch { /* niet erg */ } };

// ---------- tekenen
const renderer = new THREE.WebGLRenderer({ canvas: $('#beeld'), antialias: true, stencil: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = mobiel ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.9;
const camera = new THREE.PerspectiveCamera(56, 1, .03, 60);
let schaal = Math.min(devicePixelRatio || 1, mobiel ? 1.6 : 2);
function maat() { renderer.setPixelRatio(schaal); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', maat); maat();

// ---------- opdrachten
const krabplek = [[6.74, -5.95, PI / 2, .1], [7.54, -3.45, PI / 2, .1], [8.2, -2.91, PI, .1]];
const kopplek = [[7.62, 0, -PI / 2], [9.32, -1.75, PI / 2], [6.02, -4.98, -PI / 2], [6.0, -2.5, -PI / 2], [1.8, .35, PI / 2], [.86, .7, -PI / 2]];
const opdrachten = [
  { id: 'bedel', t: 'Bedel om je eten', h: 'Loop naar de voerautomaat in de keuken en kijk zo zielig mogelijk.', waar: () => V(1.5, .3, -1.7), prijs: 'strik' },
  { id: 'bal', t: 'Balletje, balletje!', h: 'Ren achter de balletjes aan en geef ze een tik.', max: 12, waar: () => dichtst(ballen.map(b => b.p)), prijs: 'halsband' },
  { id: 'tafel', t: 'Zwaartekracht testen', h: 'Tik spullen van tafels, planken en vensterbanken.', max: 6, waar: () => dichtst(spullen.filter(o => o.staat === 'staat' && !o.boom && !o.d.bal && !o.d.plat).map(o => o.p)), prijs: 'bolhoed' },
  { id: 'krab', t: 'Nagels vijlen', h: 'Krab aan drie plekken van de bank. Die is er tenslotte voor.', max: 3, waar: () => dichtst(krabplek.filter((_, i) => !heeft('krab', i)).map(k => V(k[0], .35, k[1]))) },
  { id: 'doos', t: 'Als het past, dan zit ik', h: 'Er staat een doos bij de palm. Meer uitleg is niet nodig.', waar: () => V(doosP.x, .3, doosP.z) },
  { id: 'kraan', t: 'Vers uit de kraan', h: 'Water uit een bakje is voor honden. Spring op het aanrecht.', waar: () => V(2.35, 1.2, .1) },
  { id: 'tv', t: 'Vogels kijken', h: 'Tik drie vogels van het televisiescherm.', max: 3, waar: () => V(5.8, .85, -5.6) },
  { id: 'robot', t: 'Taxi!', h: 'Spring op de robotstofzuiger en rijd 15 seconden mee.', max: 15, waar: () => V(robot.x, .25, robot.z) },
  { id: 'wacht', t: 'Buurtwacht', h: 'Ga in de erker op de vensterbank zitten en kijk naar buiten.', waar: () => V(10.87, .95, -.05) },
  { id: 'rooie', t: 'Mijn huis!', h: 'Rooie van hiernaast eet uit jouw bak. Ga vlakbij staan en blaas hem weg.', waar: () => rooie.pos.clone().setY(.4), kan: () => S.af.wacht, prijs: 'parel' },
  { id: 'mot', t: 'De mot moet dood', h: 'Er fladdert een mot rond. Sluip, spring en sla toe.', waar: () => mot.p },
  { id: 'kopje', t: 'Alles is van mij', h: 'Geef vijf verschillende meubels een kopje.', max: 5, waar: () => dichtst(kopplek.filter((_, i) => !heeft('kopje', i)).map(k => V(k[0], .35, k[1]))) },
  { id: 'kastop', t: 'Hoogste punt van het huis', h: 'Klim via het eiland op de hoge keukenkasten.', waar: () => V(.35, 2.35, 1) },
  { id: 'gek', t: 'Gekke vijf minuten', h: () => `Vul je gekte met kattenkwaad en druk dan op ${mobiel ? 'het bliksempje' : 'R'}.`, waar: () => null },
  { id: 'ballen', t: 'Kerstversiering is speelgoed', h: 'Haal acht ballen uit de kerstboom.', max: 8, waar: () => V(boomp.x, 1, 0), prijs: 'kerstmuts' },
  { id: 'piek', t: 'De piek', h: 'Klim helemaal naar de top van de boom. Wat kan er misgaan?', waar: () => V(boomp.x, 2.3, 0) },
  { id: 'dutje', t: 'Een welverdiend dutje', h: 'Rol je op in je mand of op de plaid.', waar: () => dichtst([V(6.3, .3, -6.2), V(8.15, .7, -3.45)]), kan: () => Object.keys(S.af).length >= 8 },
];
opdrachten.splice(5, 0, BS.opdrachten[0]); opdrachten.splice(18, 0, ...BS.opdrachten.slice(1));
const op = id => opdrachten.find(o => o.id === id); const heeft = (id, i) => Array.isArray(S.n[id]) && S.n[id].includes(i); const tel = id => Array.isArray(S.n[id]) ? S.n[id].length : Math.floor(S.n[id] || 0);
const dichtst = l => { let b = null, d = 1e9; for (const p of l) { const q = p.distanceTo(P.pos); if (q < d) { d = q; b = p; } } return b; };
let volg = null; const vislijst = () => veld.buiten ? S.vis2 : S.vis;
function huidig() { if (volg && !S.af[volg]) { const v = op(volg); if (!v.kan || v.kan()) return v; } const l = opdrachten.filter(o => !S.af[o.id] && (!o.kan || o.kan())); return l.find(o => !!o.bui === veld.buiten) || l[0]; }
function vooruit(id, n = 1, uniek) {
  P.gekVol = Math.min(1, P.gekVol + .06); const o = op(id); if (S.af[id] || (o.kan && !o.kan())) { S.streken += 1; return; }
  if (uniek !== undefined) { const a = S.n[id] ||= []; if (a.includes(uniek)) return; a.push(uniek); } else S.n[id] = (S.n[id] || 0) + n; if (!o.max || tel(id) >= o.max) klaar(o); else { if (n >= 1) fxs.punt(); kaart(); } bewaar();
}
function klaar(o) {
  S.af[o.id] = 1; S.streken += 25; if (volg === o.id) volg = null; fxs.feest(); hart(P.pos, 7); P.gekVol = Math.min(1, P.gekVol + .3); let extra = '';
  if (o.prijs && !S.vrij.includes(o.prijs)) { S.vrij.push(o.prijs); extra = `Nieuw in je kledingkast: ${garderobe.find(g => g[0] === o.prijs)[1].toLowerCase()}`; }
  meld(o.t, extra || 'Opdracht geslaagd', true); bewaar(); kaart(); const r = reactie[o.id]; if (r) setTimeout(() => app(r), 3200);
  if (opdrachten.every(q => S.af[q.id]) && !S.vrij.includes('kroon')) setTimeout(einde, 5200);
}
const reactie = { ...BS.reactie, bedel: 'Vooruit, omdat je zo kijkt. Maar dit was echt de laatste keer vandaag.', tafel: 'Wat hoorde ik daar vallen? Poekie?', krab: 'Die bank was NIEUW.', doos: 'Dure mand gekocht. Meneer kiest de doos.', robot: 'De stofzuiger meldt extra gewicht. Hoe dan?', kastop: 'Ik zie op de camera twee groene ogen boven de koelkast.', piek: 'Poekie. Wat is er met de boom gebeurd.', rooie: 'Goed zo jongen. Rooie zit nu mokkend op de schutting.', tv: 'Waarom zitten er pootafdrukken op de tv?', mot: 'Mijn held. Eet hem alsjeblieft niet op.', ballen: 'We hadden dit jaar toch gezegd: ballen bovenin.' };

// ---------- schermen
let modus = 'laden'; zetActief(() => modus === 'spel');
let meldT; function meld(a, b, groot) { const m = $('#meld'); m.innerHTML = ''; const h = document.createElement('b'), p = document.createElement('span'); h.textContent = a; p.textContent = b || ''; m.append(h, p); m.className = 'aan' + (groot ? ' groot' : ''); clearTimeout(meldT); meldT = setTimeout(() => { m.className = ''; }, groot ? 3600 : 2200); }
let appT; function app(t) { $('#app p').textContent = t; $('#app').classList.add('aan'); fxs.bericht(); clearTimeout(appT); appT = setTimeout(() => $('#app').classList.remove('aan'), 6200); }
function kaart() { const o = huidig(), k = $('#kaart'); $('#visn').textContent = `${vislijst().length}/12`; if (!o) { k.classList.add('weg'); return; } k.classList.remove('weg'); $('#kaart b').textContent = o.t; $('#kaart p').textContent = typeof o.h === 'function' ? o.h() : o.h; const m = $('#kaart meter'); m.hidden = !o.max; if (o.max) { m.max = o.max; m.value = tel(o.id); } $('#kaart span').textContent = o.max ? `${tel(o.id)} van ${o.max}` : ''; }
function menu(aan) {
  if (aan === (modus === 'menu')) return; if (aan) { modus = 'menu'; document.exitPointerLock?.(); const l = $('#lijst'); l.innerHTML = '';
    for (const bui of [veld.buiten, !veld.buiten]) { const k = document.createElement('h4'); k.textContent = bui ? 'Buiten' : 'Binnen'; l.append(k); for (const o of opdrachten.filter(q => !!q.bui === bui)) { const b = document.createElement('button'), dicht = o.kan && !o.kan() && !S.af[o.id]; b.className = 'opd' + (S.af[o.id] ? ' af' : '') + (huidig() === o ? ' nu' : ''); b.disabled = dicht || !!S.af[o.id]; const t = document.createElement('b'), n = document.createElement('span'); t.textContent = dicht ? 'Nog even geduld' : o.t; n.textContent = S.af[o.id] ? 'Klaar' : dicht ? 'Komt later vrij' : o.max ? `${tel(o.id)} van ${o.max}` : 'Volg deze'; b.append(t, n); b.onclick = () => { volg = o.id; menu(false); kaart(); }; l.append(b); } }
    const w = $('#kast'); w.innerHTML = ''; for (const [id, naam] of garderobe) { const v = S.vrij.includes(id), b = document.createElement('button'); b.className = 'item' + (S.draag === id ? ' nu' : ''); b.disabled = !v; b.setAttribute('aria-pressed', S.draag === id); b.textContent = v ? naam : id === 'kroon' ? 'Voor de baas in huis' : 'Verdien je met een opdracht'; b.onclick = () => { S.draag = id; P.kat.draag(id); bewaar(); fxs.bel(); w.querySelectorAll('.item').forEach(q => { q.classList.toggle('nu', q === b); q.setAttribute('aria-pressed', q === b); }); }; w.append(b); }
    $('#stand').textContent = `${Object.keys(S.af).length} van ${opdrachten.length} opdrachten, ${S.vis.length + S.vis2.length} van ${visplek.length + BS.tuinvis.length} gouden visjes, ${S.streken} streken`; $('#menu').showModal?.(); } else { modus = 'spel'; $('#menu').close?.(); }
}
$('#menu').addEventListener('close', () => { if (modus === 'menu') modus = 'spel'; }); $('#menuknop').onclick = () => menu(true); $('#verder').onclick = () => menu(false);
const kn = (id, f, k) => { const b = $(id), u = () => { b.setAttribute('aria-pressed', S[k]); b.querySelector('span').textContent = S[k] ? 'aan' : 'uit'; }; b.onclick = () => { S[k] = !S[k]; f(S[k]); u(); bewaar(); }; u(); }; geluid.muziekAan = S.muziek; geluid.effectAan = S.effect; kn('#muz', zetMuziek, 'muziek'); kn('#eff', zetEffect, 'effect');
$('#opnieuw').onclick = () => { const b = $('#opnieuw'); if (b.dataset.zeker) { S = { ...S, af: {}, n: {}, vis: [], vis2: [], buitenGezien: false, draag: 'niets', vrij: ['niets'], streken: 0, gespeeld: false }; bewaar(); location.reload(); } else { b.dataset.zeker = 1; b.textContent = 'Zeker weten? Tik nog een keer'; } };
function einde() { S.vrij.push('kroon'); S.draag = 'kroon'; P.kat.draag('kroon'); bewaar(); fxs.feest(); meld('Baas in huis', 'Alle opdrachten klaar. De gouden kroon is van jou.', true); for (let i = 0; i < 6; i++) setTimeout(() => { spat(P.pos.clone().setY(P.pos.y + .5), ['#ffc23d', '#c22a30', '#3f9a4c', '#4b74b8'][i % 4], 20, .012, 1.3); }, i * 350); setTimeout(() => app('Goed dan. Jij bent de baas. Wij wonen hier alleen maar.'), 5000); }

// hartjes en visjes
const hartTex = doek(64, 64, g => { g.fillStyle = '#ff7d8c'; g.beginPath(); g.moveTo(32, 54); g.bezierCurveTo(2, 32, 10, 8, 24, 10); g.bezierCurveTo(30, 11, 32, 18, 32, 20); g.bezierCurveTo(32, 18, 34, 11, 40, 10); g.bezierCurveTo(54, 8, 62, 32, 32, 54); g.fill(); }), zTex = doek(64, 64, g => { g.fillStyle = '#dfe9ff'; g.font = '800 50px sans-serif'; g.textAlign = 'center'; g.fillText('z', 32, 46); });
const zweef = []; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: hartTex, transparent: true, depthWrite: false, toneMapped: false })); s.visible = false; s.t = 0; scene.add(s); zweef.push(s); } let zi = 0;
function hart(p, n = 1, tex = hartTex, y = .32) { for (let i = 0; i < n; i++) { const s = zweef[zi = (zi + 1) % 16]; s.material.map = tex; s.t = 1.6 + i * .06; s.position.set(p.x + R(-.12, .12), p.y + y + R(0, .12), p.z + R(-.12, .12)); s.visible = true; } }
const visplek = [[3.55, 1.95, 0], [5.95, 1.88, 0], [.35, 2.32, 1.9], [4.92, 1.33, 1.93], [5.82, .54, -6.27], [5.95, .14, 0], [7.72, .14, -4.95], [8.2, 1.07, 2.12], [10.87, .87, .02], [9.93, .92, -4.15], [8.45, .14, 2.02], [.35, .14, -1.95]], vismesh = [];
function maakVis() { const s = new THREE.Shape(); s.moveTo(.06, 0); s.quadraticCurveTo(.02, .042, -.03, .008); s.lineTo(-.06, .034); s.lineTo(-.052, 0); s.lineTo(-.06, -.034); s.lineTo(-.03, -.008); s.quadraticCurveTo(.02, -.042, .06, 0); const g = new THREE.ExtrudeGeometry(s, { depth: .008, bevelSize: .005, bevelThickness: .005, bevelSegments: 2 }); g.center(); const m = new THREE.MeshStandardMaterial({ color: 0xffc23d, metalness: .7, roughness: .25, emissive: 0xffa21a, emissiveIntensity: .5 }); [...visplek, ...BS.tuinvis].forEach((p, i) => { const o = new THREE.Mesh(g, m); o.position.set(...p); o.y0 = p[1]; gloed(0, 0, 0, .3, 0xffb840, o).material.opacity = .5; o.bui = i >= visplek.length; o.nr = o.bui ? i - visplek.length : i; if (o.bui) overal(o).traverse(q => q.layers.disable(0)); o.visible = !(o.bui ? S.vis2 : S.vis).includes(o.nr); scene.add(o); vismesh.push(o); }); }

// ---------- extra dingen in de kamer
const doosP = { x: 8.25, z: 1.45 }; const robot = { x: 7.15, z: 1.95, yaw: PI, aan: false, v: 0, t: 0, draai: 0 }; const auto = {}; const mot = { p: V(7.4, 1.5, -4.2), doel: V(7.4, 1.6, -4.4), t: 0, weg: 0 }; const rooie = { pos: V(1.75, 0, 3.2), yaw: PI, staat: 'weg', t: 20, angst: 0, snel: 0, pad: [] };
const L = (a, b, t) => a + (b - a) * t;
function maakExtra() {
  const st = (c, r = .6, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), voeg = (g, m, x, y, z, o = scene) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); o.add(q); return q; };
  // kartonnen doos
  const kr = st(0xb58550, .95), D = new THREE.Group(); D.position.set(doosP.x, 0, doosP.z); scene.add(D); const w = .23, d = .19, h = .2; for (const [x, z, a, b] of [[-w, 0, .012, d * 2], [w, 0, .012, d * 2], [0, -d, w * 2, .012], [0, d, w * 2, .012]]) voeg(new THREE.BoxGeometry(a, h, b), kr, x, h / 2, z, D); voeg(new THREE.BoxGeometry(w * 2, .01, d * 2), kr, 0, .008, 0, D);
  for (const [x, z, rx, rz, a, b] of [[-w - .07, 0, 0, .75, .17, d * 2], [w + .07, 0, 0, -.75, .17, d * 2], [0, d + .06, .9, 0, w * 2, .15], [0, -d - .06, -.9, 0, w * 2, .15]]) { const f = voeg(new THREE.BoxGeometry(a, .008, b), kr, x, h - .055, z, D); f.rotation.set(rx, 0, rz); }
  for (const [x, z, a, b] of [[-w, 0, .012, d], [w, 0, .012, d], [0, -d, w, .012], [0, d, w, .012]]) losBlok('doos', a, h, b).zet(doosP.x + x, 0, doosP.z + z);
  // voerautomaat
  const A = new THREE.Group(); A.position.set(1.5, 0, -2.0); scene.add(A); const zw = st(0x222328, .35), wt = st(0xf1eee7, .4); voeg(new THREE.CylinderGeometry(.095, .115, .3, 32), wt, 0, .15, 0, A); voeg(new THREE.CylinderGeometry(.098, .098, .05, 32), zw, 0, .32, 0, A); voeg(new THREE.CylinderGeometry(.018, .018, .02, 16), zw, 0, .24, .1, A).rotation.x = PI / 2; auto.lamp = gloed(0, .24, .115, .07, 0x7fd0ff, A); voeg(new THREE.BoxGeometry(.07, .05, .05), zw, 0, .1, .11, A);
  const bak = new THREE.LatheGeometry([[0, .004], [.085, .004], [.105, .04], [.098, .042], [.075, .012], [0, .012]].map(q => new THREE.Vector2(...q)), 32); voeg(bak, st(0xb9b7b2, .25, .6), 0, 0, .22, A); const br = new THREE.InstancedMesh(new THREE.SphereGeometry(.008, 8, 6).scale(1, .6, 1), st(0x8a5227, .9), 50), M = new THREE.Matrix4(); for (let i = 0; i < 50; i++) { const a = i * 2.4, r = .009 * Math.sqrt(i); br.setMatrixAt(i, M.makeTranslation(Math.sin(a) * r, .017 + (1 - r / .07) * .014, .22 + Math.cos(a) * r)); } br.count = 0; A.add(br); auto.brok = br; losBlok('automaat', .1, .34, .1).zet(1.5, 0, -2.0);
  // robotstofzuiger met laadstation
  const Rb = robot.g = new THREE.Group(); scene.add(Rb); voeg(new THREE.CylinderGeometry(.17, .175, .075, 40), zw, 0, .05, 0, Rb); voeg(new THREE.CylinderGeometry(.155, .165, .008, 40), st(0xe6e3dc, .3), 0, .091, 0, Rb); voeg(new THREE.CylinderGeometry(.04, .045, .022, 24), zw, 0, .104, -.05, Rb); robot.lamp = gloed(0, .1, .1, .08, 0x7fd0ff, Rb); robot.blok = losBlok('robot', .15, .1, .15); voeg(new THREE.BoxGeometry(.24, .12, .06), wt, 7.15, .06, 2.16);
  // kattenluik in de schuifpui
  voeg(new THREE.BoxGeometry(.3, .32, .03), wt, 1.75, .2, 2.375); const lk = rooie.luik = new THREE.Group(); lk.position.set(1.75, .33, 2.357); scene.add(lk); voeg(new THREE.BoxGeometry(.22, .24, .008), st(0x59636b, .2), 0, -.12, 0, lk);
  // kraanwater
  const wat = auto.water = voeg(new THREE.CylinderGeometry(.006, .008, .24, 10), new THREE.MeshStandardMaterial({ color: 0xcfeeff, transparent: true, opacity: .6, roughness: .05 }), 2.35, 1.08, .1); wat.visible = false;
  // mot
  const mg = mot.g = new THREE.Group(); scene.add(mg); const vl = new THREE.Shape(); vl.moveTo(0, 0); vl.quadraticCurveTo(.03, .034, .04, .01); vl.quadraticCurveTo(.03, -.024, 0, -.012); const vm = new THREE.MeshBasicMaterial({ color: 0xe9d9b4, side: THREE.DoubleSide }); mot.a = voeg(new THREE.ShapeGeometry(vl), vm, 0, 0, 0, mg); mot.b = voeg(new THREE.ShapeGeometry(vl), vm, 0, 0, 0, mg); mot.a.rotation.x = mot.b.rotation.x = -PI / 2; mot.b.scale.x = -1; gloed(0, 0, 0, .16, 0xffe2a0, mg).material.opacity = .4;
  // krabsporen
  const kt = doek(128, 128, g => { g.strokeStyle = 'rgba(232,214,190,.85)'; g.lineCap = 'round'; for (let i = 0; i < 14; i++) { const x = R(12, 112), y = R(8, 50); g.lineWidth = R(1, 3); g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-7, 7), y + R(35, 70)); g.stroke(); } }); krabplek.forEach((k, i) => { const m = voeg(new THREE.PlaneGeometry(.26, .26), new THREE.MeshBasicMaterial({ map: kt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), k[0] + Math.sin(k[2]) * .052, .25, k[1] + Math.cos(k[2]) * .052 + (i === 2 ? -.0 : 0)); m.rotation.y = k[2] + PI; m.visible = heeft('krab', i); k.m = m; });
}

// ---------- wat kan Poekie hier doen?
let bedelT = null, spinL = null; const stopSpin = () => { spinL?.stop(.8); spinL = null; };
const kijkNaar = (x, z) => Math.atan2(x - P.pos.x, z - P.pos.z);
const dingen = [
  { p: V(1.5, .1, -1.62), r: .5, y: .35, l: () => auto.brok.count ? 'Eten' : 'Bedelen', doe: () => auto.brok.count ? eet() : bedel() },
  { p: V(2.35, .96, .25), r: .5, y: .3, l: 'Drinken uit de kraan', doe: () => { auto.water.visible = true; let t = 0; doeActie({ houding: 'eet', yaw: 0 + PI, plek: { x: 2.35, z: .33 }, duur: 4, vast: true, stap: dt => { t += dt; if (t > .3) { t = 0; fxs.water(); } }, klaar: () => { vooruit('kraan'); hart(P.pos, 3); }, stop: () => { auto.water.visible = false; } }); } },
  ...krabplek.map((k, i) => ({ p: V(k[0] - Math.sin(k[2]) * .2, 0, k[1] - Math.cos(k[2]) * .2), r: .5, y: .2, l: 'Krabben', doe: () => { let t = 0; doeActie({ houding: 'krab', yaw: k[2], plek: { x: k[0] - Math.sin(k[2]) * .19, z: k[1] - Math.cos(k[2]) * .19 }, duur: 2.6, stap: dt => { t += dt; if (t > .24) { t = 0; fxs.krab(); if (Math.random() < .5) spat(V(k[0], .3, k[1]), '#a08d7a', 1, .008, .5); } }, klaar: () => { k.m.visible = true; vooruit('krab', 1, i); } }); } })),
  ...kopplek.map((k, i) => ({ p: V(k[0], 0, k[1]), r: .42, y: .2, l: 'Kopje geven', als: () => !heeft('kopje', i), doe: () => { doeActie({ houding: 'staan', yaw: k[2], duur: 1.5, stap: (dt, t) => { if (t < .06) { P.kat.kopStoot = 1; hart(P.pos, 3); if (!spinL) spinL = speel('spin', .5, 1, true); } }, klaar: () => { vooruit('kopje', 1, i); }, stop: stopSpin }); } })),
  { p: V(LUIK.x, 0, LUIK.binnen), r: .5, y: .2, l: 'Naar buiten', doe: () => doorLuik(true) }, { bui: true, p: V(LUIK.x, 0, LUIK.buiten), r: .6, y: .3, l: 'Naar binnen', doe: () => doorLuik(false) },
  { p: V(6.3, .12, -6.2), r: .5, y: .35, l: 'Slapen', doe: () => slaap(6.3, .12, -6.2) }, { p: V(8.15, .47, -3.45), r: .55, y: .25, l: 'Slapen op de plaid', doe: () => slaap(8.15, .5, -3.45) },
  { p: V(10.83, .753, -.05), r: .45, y: .25, l: 'Naar buiten kijken', doe: () => { doeActie({ houding: 'zit', yaw: PI / 2, plek: { x: 10.82, z: -.05 }, duur: 6, stap: (dt, t) => { if (t < .05) { cam.yaw = PI / 2 + .5; cam.pitch = .2; } }, klaar: () => { const nieuw = !S.af.wacht; vooruit('wacht'); if (nieuw) { rooie.staat = 'weg'; rooie.t = 9; setTimeout(() => app('Poekie, er liep net een rode kat door de tuin. Let jij op je bakje?'), 5200); } } }); } },
  { p: V(doosP.x, 0, doosP.z), r: .62, y: .3, l: 'In de doos kruipen', als: () => Math.hypot(P.pos.x - doosP.x, P.pos.z - doosP.z) > .16, doe: () => doeActie({ houding: 'zit', yaw: PI, plek: { x: doosP.x, y: .012, z: doosP.z }, duur: 5, min: 1.6, stap: (dt, t) => { if (t > 1.2 && !S.af.doos) { vooruit('doos'); speel('miauw', .8, .9); hart(P.pos, 3); } } }) },
  { p: V(.3, 2.2, 1.1), r: .5, y: .3, l: 'Ander muziekje', doe: ander }, { p: V(6.35, .97, -6.6), r: .4, y: .3, l: 'Ander muziekje', doe: ander },
];
// door het kattenluik: kruipen, even zwart, en je staat in de andere wereld
const zwart = document.createElement('div'); zwart.style.cssText = 'position:fixed;inset:0;background:#0b1020;opacity:0;pointer-events:none;z-index:3'; $('#beeld').after(zwart); let zwartV = 0;
function doorLuik(uit) {
  const van = uit ? LUIK.binnen : LUIK.buiten, r = uit ? 1 : -1; doeActie({ houding: 'sluip', yaw: uit ? 0 : PI, plek: { x: LUIK.x, z: van + r * .2 }, duur: .75, vast: true, stap: (dt, t) => { zwartV = Math.min(1, Math.max(0, (t - .3) / .35)); }, klaar: () => zetWereld(uit) }); fxs.tik(.8);
}
function zetWereld(uit) {
  zetBuiten(uit, camera); renderer.shadowMap.needsUpdate = uit; const z = uit ? LUIK.buiten + .1 : LUIK.binnen - .15; P.pos.set(LUIK.x, uit ? veld.hoog(LUIK.x, z) : 0, z); P.vel.set(0, 0, 0); P.yaw = cam.yaw = uit ? 0 : PI; P.opGrond = true; P.blok = null; P.doelRand = null; P.zoekT = 0; cam.pitch = .3; cam.kijk.copy(P.pos).y += .26; cam.afstNu = .5; fxs.tik(.5); if (uit) vooruit('buiten'); volg = null; kaart();
  if (rooie.staat !== 'weg') { rooie.staat = 'weg'; rooie.t = 20; rooie.kat.zichtbaar(false); } if (uit && !S.buitenGezien) { S.buitenGezien = true; bewaar(); setTimeout(() => app('Poekie is naar buiten. Hij komt vanzelf terug als hij honger heeft.'), 2600); }
}
function ander() { P.kat.tikMet(); fxs.tik(1); volgendNummer(); S.muziek = true; meld('Poekie kiest de muziek', ''); }
function slaap(x, y, z) { if (!spinL) spinL = speel('spin', .55, .92, true); let t = 0; doeActie({ houding: 'slaap', plek: { x, y, z }, duur: 9, min: 2, stap: dt => { t += dt; if (t > 1.1) { t = 0; hart(P.pos, 1, zTex, .22); } }, klaar: () => { P.gekVol = 1; const o = op('dutje'); if (!o.kan || o.kan()) vooruit('dutje'); pose('rek', 1.6); }, stop: stopSpin }); }
function warm(x, y, z, klaarF) { if (!spinL) spinL = speel('spin', .55, .96, true); let t = 0; doeActie({ houding: 'slaap', plek: { x, y, z }, duur: 5, min: 1.5, stap: dt => { t += dt; if (t > 1) { t = 0; hart(P.pos, 1, Math.random() < .5 ? zTex : hartTex, .22); } }, klaar: () => { P.gekVol = Math.min(1, P.gekVol + .3); klaarF?.(); pose('rek', 1.4); }, stop: stopSpin }); }
function eet() { let t = 9; doeActie({ houding: 'eet', yaw: PI, plek: { x: 1.5, z: -1.53 }, duur: 4.2, vast: true, stap: (dt, k) => { t += dt; if (t > 1.7) { t = 0; speel('eet', 1.2); } auto.brok.count = Math.max(0, Math.floor(50 * (1 - k / 4))); }, klaar: () => { auto.brok.count = 0; vooruit('bedel'); P.gekVol = Math.min(1, P.gekVol + .35); hart(P.pos, 5); speel('miauw', .7); pose('rek', 1.3); } }); }
// bedelen: druk op het goede moment
function bedel() { bedelT = { t: 0, goed: 0, plek: .5, br: .24, f: 0 }; $('#bedel').classList.add('aan'); doeActie({ houding: 'bedel', yaw: PI, plek: { x: 1.5, z: -1.5 }, vast: true, stap: dt => { bedelT.t += dt * (1.5 + bedelT.goed * .35); }, stop: () => { $('#bedel').classList.remove('aan'); bedelT = null; } }); $('#bedelt').textContent = `Druk op ${mobiel ? 'het pootje' : 'E of spatie'} als het hartje in het groene vak is`; bedelStand(); }
function bedelStand() { const b = $('#bedelvak'); b.style.left = (bedelT.plek - bedelT.br / 2) * 100 + '%'; b.style.width = bedelT.br * 100 + '%'; $('#bedeln').textContent = '♥'.repeat(bedelT.goed) + '♡'.repeat(3 - bedelT.goed); }
const wijs = () => .5 + .5 * Math.sin(bedelT.t * 2.1);
function bedelDruk() { if (Math.abs(wijs() - bedelT.plek) < bedelT.br / 2 + .015) { bedelT.goed++; speel('bedel', .9, .95 + bedelT.goed * .06); hart(P.pos, 3, hartTex, .45); if (bedelT.goed >= 3) { stopActie(); auto.brok.count = 50; for (let i = 0; i < 6; i++) setTimeout(() => fxs.tik(.6), i * 60); app(['Ach kijk hem nou. Eentje dan.', 'Je hebt al gehad! Nou ja, het is bijna kerst.', 'Die ogen. Ik ben hier niet tegen bestand.'][Math.floor(R(0, 3))]); setTimeout(() => { if (P.staat === 'vrij' && P.pos.distanceTo(V(1.5, 0, -1.6)) < .8) eet(); }, 700); return; } bedelT.plek = R(.18, .82); bedelT.br -= .035; bedelStand(); } else { fxs.mis(); bedelT.f++; } }

function miauw() { const d = rooie.pos.distanceTo(P.pos); if (rooie.staat !== 'weg' && rooie.staat !== 'vlucht' && d < 1.7) { speel('blaas', 1.2); pose('boos', 1.0); P.yaw = kijkNaar(rooie.pos.x, rooie.pos.z); rooie.angst++; rooie.schrik = .9; if (rooie.angst >= 3) { rooie.staat = 'vlucht'; rooie.pad = pad(1).reverse(); speel('blaas', .6, 1.35); vooruit('rooie'); } else meld(['Hij twijfelt', 'Nog een keer!'][rooie.angst - 1], ''); } else { speel('miauw', 1); P.kat.kijkDoel.y = -.3; setTimeout(() => { P.kat.kijkDoel.y = 0; }, 500); if (P.staat === 'vrij') P.stil = 0; } }
const pad = () => [V(1.75, 0, 3.2), V(1.75, 0, 2.6), V(1.72, 0, 1.75), V(1.3, 0, 1.2), V(1.25, 0, -.9), V(1.5, 0, -1.48)];
function stapRooie(dt) {
  const r = rooie; r.t -= dt; r.schrik = Math.max(0, (r.schrik || 0) - dt); if (r.staat === 'weg') { r.kat.zichtbaar(false); if (r.t <= 0 && S.af.wacht) { r.staat = 'komt'; r.pos.copy(pad()[0]); r.pad = pad().slice(1); r.angst = 0; r.kat.zichtbaar(true); if (!S.af.rooie) app('De camera ziet beweging bij het kattenluik...'); } return; }
  let h = 'staan', v = 0; if (r.pad.length && r.schrik <= 0) { const d = r.pad[0], dx = d.x - r.pos.x, dz = d.z - r.pos.z, l = Math.hypot(dx, dz); v = r.staat === 'vlucht' ? 4 : .95; if (l < .08) r.pad.shift(); else { const w = Math.atan2(dx, dz); let q = (w - r.yaw) % (2 * PI); q = q > PI ? q - 2 * PI : q < -PI ? q + 2 * PI : q; r.yaw += q * (1 - Math.exp(-10 * dt)); r.pos.x += dx / l * Math.min(l, v * dt); r.pos.z += dz / l * Math.min(l, v * dt); } }
  else if (r.staat === 'komt' && !r.pad.length) { r.staat = 'eet'; r.t = 60; } else if (r.staat === 'vlucht' && !r.pad.length) { r.staat = 'weg'; r.t = R(110, 170); }
  if (r.staat === 'eet') { h = 'eet'; r.yaw += (PI - r.yaw) * dt * 6; if (Math.random() < dt * .5) speel('eet', .35, .9); if (r.t < 0) { r.staat = 'vlucht'; r.pad = pad().reverse(); } } if (r.schrik > 0) { h = 'boos'; if (r.staat !== 'vlucht') r.yaw = Math.atan2(P.pos.x - r.pos.x, P.pos.z - r.pos.z); }
  r.snel = L(r.snel, v, 1 - Math.exp(-8 * dt)); r.kat.zet(h, 9); r.kat.update(dt, { pos: r.pos, yaw: r.yaw, snel: r.schrik > 0 ? 0 : r.snel, grondY: 0 }); const lk = Math.abs(r.pos.z - 2.36); r.luik.rotation.x = L(r.luik.rotation.x, lk < .32 ? (r.staat === 'vlucht' ? -1.2 : 1.2) : 0, 1 - Math.exp(-12 * dt));
}
function stapRobot(dt) {
  const r = robot, opEr = P.blok === r.blok && P.opGrond; if (opEr && !r.aan) { r.aan = true; fxs.punt(); meld('Rijden maar', ''); r.t = 1.2; r.terug = true; } if (r.aan) { r.leeg = opEr ? 0 : (r.leeg || 0) + dt; if (r.leeg > 22) { r.aan = false; } }
  let v = 0, w = 0; if (r.aan) { r.t -= dt; r.z0 = (r.z0 || 0) + dt; if (r.z0 > .28) { r.z0 = 0; const d = P.pos.distanceTo(r.g.position); if (d < 3) fxs.zoem(); } if (r.terug) { v = .32; if (r.t < 0) r.terug = false; } else if (r.draai) { w = 1.7 * r.draai; if (r.t < 0) r.draai = 0; } else v = .42;
    const nx = r.x + Math.sin(r.yaw) * v * dt, nz = r.z + Math.cos(r.yaw) * v * dt, vx = r.x + Math.sin(r.yaw) * .06, vz = r.z + Math.cos(r.yaw) * .06; r.blok.aan = false; const vast = vrijRond(vx, vz); r.blok.aan = true; if (v && !vast) { r.draai = Math.random() < .5 ? 1 : -1; r.t = R(.5, 1.6); r.terug = false; v = 0; fxs.tik(.3); } else { r.x = nx; r.z = nz; } r.yaw += w * dt; const n = zuigScherven(r, .2); if (n) fxs.tik(.4);
    if (opEr) { P.ritT = (P.ritT || 0) + dt; if (P.ritT >= 1) { P.ritT -= 1; if (!S.af.robot) { S.n.robot = (S.n.robot || 0) + 1; if (S.n.robot >= 15) klaar(op('robot')); else kaart(); bewaar(); } } } }
  r.v = L(r.v, v, .2); r.blok.v.set(Math.sin(r.yaw) * v, 0, Math.cos(r.yaw) * v); r.blok.w = w; r.g.position.set(r.x, 0, r.z); r.g.rotation.y = r.yaw; r.blok.zet(r.x, 0, r.z); r.lamp.material.opacity = r.aan ? 1 : .4;
}
function vrijRond(x, z) { if (x < .35 || x > 10.4 || z < -6.4 || z > 1.98) return false; for (const [a, b] of [[0, 0], [.13, 0], [-.13, 0], [0, .13], [0, -.13]]) if (grond(x + a, z + b, .03, .5).y > .03) return false; return !(z < -2.1 && x < 5.7) && Math.hypot(x - 7.45, z + 4.6) > .42; }
function stapMot(dt, t) {
  const m = mot; if (m.weg > 0) { m.weg -= dt; m.g.visible = false; if (m.weg <= 0) { m.p.set(9.8, 1.6, -4.5); m.g.visible = true; } return; } m.t -= dt; const d = m.p.distanceTo(P.pos); if (m.t <= 0) { const k = [V(7.45, 1.35, -4.4), V(8.2, .62, -3.2), V(9, 1.1, -.6), V(5.9, 1.05, .3), V(7.6, .5, -2.4), V(6.6, .75, -5.2), V(8.6, .9, .8)]; m.doel.copy(k[Math.floor(R(0, k.length))]); m.t = R(3.5, 7); }
  if (d < .7 && !inv.sluip && P.snel > 1.2 && m.p.y < 1.2) { m.doel.y = 1.7; m.t = 1.5; } v0.copy(m.doel).sub(m.p); const l = v0.length(); m.p.addScaledVector(v0, Math.min(1, dt * (l > 1 ? .9 : 1.4) / Math.max(.6, l))); m.g.position.set(m.p.x + Math.sin(t * 5.3) * .07, m.p.y + Math.sin(t * 7.1) * .06, m.p.z + Math.cos(t * 4.4) * .07); m.g.rotation.y = Math.atan2(v0.x, v0.z); const f = Math.sin(t * 42) * .9; m.a.rotation.y = -f; m.b.rotation.y = f;
}
const v0 = V(0, 0, 0);

// ---------- gebeurtenissen koppelen
gebeurtenis.val = o => { if (o.boom) { if (boomp.staat === 'staat') vooruit('ballen'); } else vooruit('tafel'); };
let balT = 0; gebeurtenis.bal = () => { if (tijd - balT > .5) { balT = tijd; vooruit('bal'); } };
ev.stuit = BS.stuit; ev.tik = (q, r) => { if (veld.buiten) { BS.tik(q, r); return; } if (mot.weg <= 0 && mot.g.position.distanceTo(q) < .3) vangMot(); if (robot.g.position.distanceTo(q) < .3) { robot.aan = !robot.aan; robot.t = 1.2; robot.terug = true; robot.leeg = 0; fxs.punt(); } if (Math.hypot(q.x - boomp.x, q.z) < .75 && q.y < 2.1) { schudBoom(R(-1.2, 1.2), R(-1.2, 1.2)); const l = spullen.filter(o => o.boom && o.staat === 'staat'); if (boomp.staat === 'staat' && l.length && Math.random() < .55) { const o = l[Math.random() * l.length | 0]; los(o, V(R(-1.2, .1), R(.2, 1), R(-.9, .9))); gebeurtenis.val(o); } } };
function vangMot() { mot.weg = 45; spat(mot.g.position, '#e9d9b4', 8, .006, .6); vooruit('mot'); }
ev.tv = raak => { if (raak) { vooruit('tv'); fxs.punt(); } else fxs.tik(1); };
ev.land = b => { if (b?.s === 'kast' && P.pos.y > 2.1) vooruit('kastop'); };
ev.piek = () => { if (boomp.staat !== 'staat') return; boomp.staat = 'valt'; boomp.om = .06; vooruit('piek'); speel('miauw', 1, 1.3); };
boomp.opGrond = () => { fxs.val(); cam.schok = .07; for (const o of spullen) if (o.boom && o.staat === 'staat') los(o, V(R(-1.6, .2), R(.4, 1.6), R(-1.2, 1.2))); speel('breek', .8); setTimeout(() => { if (boomp.staat === 'ligt') boomp.staat = 'op'; app('We hebben de boom weer rechtop gezet. Alweer.'); }, 26000); };
boomp.opnieuw = () => { for (const o of spullen) if (o.boom) herstel(o); fxs.bel(); };

// ---------- spelklok
let ding = null, tijd = 0, vorig = 0, traag = 0, doosT = 0; const pin = $('#pin'), pr = V(0, 0, 0);
function hud(dt) {
  ding = null; if (P.staat === 'vrij' && P.opGrond) { let bd = 1e9; for (const d of dingen) { if (!!d.bui !== veld.buiten || d.als && !d.als()) continue; const dy = Math.abs(P.pos.y - d.p.y); if (dy > d.y) continue; const h = Math.hypot(P.pos.x - d.p.x, P.pos.z - d.p.z); if (h < d.r && h < bd) { bd = h; ding = d; } } }
  const pb = $('#doe'); pb.classList.toggle('aan', !!ding); if (ding) { const t = typeof ding.l === 'function' ? ding.l() : ding.l; if (pb.dataset.t !== t) { pb.dataset.t = t; $('#doe span').textContent = t; } }
  const o = huidig(); let q = o?.waar?.(); if (q && !!o.bui !== veld.buiten) q = V(LUIK.x, .3, veld.buiten ? LUIK.buiten : LUIK.binnen); if (q && modus === 'spel' && P.staat !== 'actie') { pr.copy(q); pr.y += .22; pr.project(camera); const ach = pr.z > 1; let x = pr.x, y = pr.y; if (ach) { x = -x; y = -1; } const mx = .9, my = .78, uitB = ach || Math.abs(x) > mx || Math.abs(y) > my; if (uitB) { const m = Math.max(Math.abs(x) / mx, Math.abs(y) / my, .001); x /= m; y /= m; } const af = q.distanceTo(P.pos); pin.style.transform = `translate(${(x * .5 + .5) * innerWidth}px,${(-y * .5 + .5) * innerHeight}px)`; pin.classList.toggle('aan', af > .9); pin.classList.toggle('rand', uitB); $('#pin span').textContent = `${Math.max(1, Math.round(af))} m`; } else pin.classList.remove('aan');
  const g = $('#gek'); g.style.setProperty('--v', P.gek > 0 ? P.gek / 9 : P.gekVol); g.classList.toggle('vol', P.gekVol >= 1 || P.gek > 0); $('#gekbalk').style.setProperty('--v', P.gek > 0 ? P.gek / 9 : P.gekVol); $('#gekbalk').classList.toggle('vol', P.gekVol >= 1); const bl = rooie.staat !== 'weg' && rooie.staat !== 'vlucht' && rooie.pos.distanceTo(P.pos) < 1.7; $('#miauwk').classList.toggle('boos', bl); $('#miauwt').textContent = bl ? 'Blazen' : 'Miauw';
  if (bedelT) $('#bedelh').style.left = wijs() * 100 + '%'; if (bl && !rooie.tip && !mobiel) { rooie.tip = 1; meld('Druk op Q om te blazen', ''); }
}
export function stap(dt, metInvoer = true) {
  tijd += dt; if (metInvoer) lees(dt); if (modus === 'spel') {
    if (nam('lijst') || nam('pauze') || nam('kast')) { menu(true); return; }
    if (bedelT) { if (nam('doe') || nam('spring') || nam('tik')) bedelDruk(); if (bedelT && Math.hypot(inv.x, inv.y) > .6 && P.klok > .8) stopActie(); } else if (nam('doe') && ding && P.staat === 'vrij') ding.doe();
    if (nam('miauw') && P.staat !== 'actie') miauw(); if (nam('gek')) { if (P.gekVol >= 1 && P.gek <= 0) { P.gek = 9; P.gekVol = 0; vooruit('gek'); P.gekVol = 0; meld('Gekke vijf minuten!', ''); speel('miauw', 1, 1.35); } else if (P.gek <= 0) meld('Nog niet gek genoeg', 'Haal meer kattenkwaad uit'); }
    P.gekVol = Math.min(1, P.gekVol + dt * .004); stapSpeler(dt); stapStof(dt); if (P.staat !== 'actie') zwartV = Math.max(0, zwartV - dt * 3); zwart.style.opacity = zwartV; if (!veld.buiten) { stapRobot(dt); stapMot(dt, tijd); stapRooie(dt); stapSpullen(dt, P.pos); } else { BS.stapBuitenspel(dt, tijd); stapScherven(dt); }
    const inDoos = !veld.buiten && Math.abs(P.pos.x - doosP.x) < .15 && Math.abs(P.pos.z - doosP.z) < .12 && P.pos.y < .06 && P.snel < .1; if (inDoos) { P.stil = Math.max(P.stil, 5); doosT += dt; if (doosT > 1.2 && !S.af.doos) { vooruit('doos'); speel('miauw', .8, .9); } } else doosT = 0;
    if (!veld.buiten && mot.weg <= 0 && P.staat === 'vrij' && !P.opGrond && mot.g.position.distanceTo(v0.copy(P.pos).setY(P.pos.y + .2)) < .2) vangMot();
    vismesh.forEach((o, i) => { if (!o.visible || o.bui !== veld.buiten) return; o.rotation.y += dt * 1.6; o.position.y = o.y0 + Math.sin(tijd * 2 + i) * .015; if (o.position.distanceTo(v0.copy(P.pos).setY(P.pos.y + .12)) < .24) { o.visible = false; const VL = vislijst(); VL.push(o.nr); fxs.feest(); hart(P.pos, 4); S.streken += 10; const n = VL.length; if (n === 12) meld(veld.buiten ? 'Alle visjes buiten gevonden' : 'Alle gouden visjes gevonden', 'Je gekte laadt nu dubbel zo snel', true); else meld('Gouden visje', `${n} van ${visplek.length}`); bewaar(); kaart(); } }); if (S.vis.length === visplek.length) P.gekVol = Math.min(1, P.gekVol + dt * .02);
    // Poekie kijkt naar wat interessant is
    const doel = veld.buiten ? null : rooie.staat !== 'weg' && rooie.pos.distanceTo(P.pos) < 3 ? rooie.pos : mot.weg <= 0 && mot.g.position.distanceTo(P.pos) < 1.3 ? mot.g.position : dichtst(ballen.filter(b => b.v.length() > .3 && b.p.distanceTo(P.pos) < 2).map(b => b.p)); if (doel && P.staat === 'vrij') { let a = Math.atan2(doel.x - P.pos.x, doel.z - P.pos.z) - P.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); P.kat.kijkDoel.x = Math.abs(a) < 1.9 ? Math.max(-1, Math.min(1, a)) : 0; P.kat.kijkDoel.y = Math.max(-.6, Math.min(.4, (P.pos.y + .25 - doel.y) * .5)); } else { P.kat.kijkDoel.x = P.stil > 1 ? Math.sin(tijd * .43) * .5 * Math.max(0, Math.sin(tijd * .19)) : 0; if (P.kat.kijkDoel.y > -.29) P.kat.kijkDoel.y = 0; }
    hud(dt); stapCamera(camera, dt); inv.druk.clear();
  } else if (modus === 'titel') { P.kat.zet('slaap', 20); P.kat.update(dt, { pos: P.pos, yaw: P.yaw, snel: 0, grondY: P.pos.y }); const a = 3.6 + Math.sin(tijd * .12) * .35, br = camera.aspect > 1; camera.position.set(P.pos.x + Math.sin(a) * -.95, P.pos.y + .42, P.pos.z - Math.cos(a) * .95); camera.lookAt(P.pos.x + (br ? -.0 : 0), P.pos.y + (br ? .1 : -.16), P.pos.z + (br ? .22 : 0)); camera.fov = br ? 42 : 58; camera.updateProjectionMatrix(); stapSpullen(dt, P.pos); }
  else { inv.druk.clear(); }
  if (veld.buiten) BS.sfeer(dt, tijd); for (const f of wereld.tik) f(dt, tijd); for (const s of zweef) if (s.t > 0) { s.t -= dt; s.position.y += dt * .22; s.scale.setScalar(.07 * Math.min(1, s.t * 2)); s.material.opacity = Math.min(1, s.t); if (s.t <= 0) s.visible = false; }
}
function lus(nu) {
  requestAnimationFrame(lus); const e = Math.min(.1, (nu - vorig) / 1000 || .016); vorig = nu; if (document.hidden) return; const n = Math.ceil(e / .034); for (let i = 0; i < n; i++) stap(e / n, i === 0); renderer.render(scene, camera);
  traag = L(traag, e, .03); if (tijd > 6 && traag > .026 && schaal > .8 && modus === 'spel') { schaal = Math.max(.8, schaal * .86); traag = .016; maat(); if (schaal < 1.1) P.kat.geo.instanceCount = P.kat.mat.uniforms.uLagen.value = Math.max(6, P.kat.geo.instanceCount - 2); }
}

function begin() {
  startGeluid(); $('#titel').classList.add('weg'); document.body.classList.add('speelt'); if (inv.touch) document.body.classList.add('raak'); modus = 'spel'; inv.druk.clear(); cam.yaw = P.yaw = -2.2; cam.pitch = .3; cam.kijk.copy(P.pos); pose('rek', 1.8); kaart(); if (!S.gespeeld) { S.gespeeld = true; bewaar(); setTimeout(() => app('Poekie, wij zijn even weg. Lief zijn hè?'), 2600); }
}
$('#speel').onclick = begin;

// ---------- laden
let gedaan = 0; const totaal = 14, stapL = () => { gedaan++; $('#laad i').style.width = Math.min(100, gedaan / totaal * 100) + '%'; };
(async () => {
  try {
    await Promise.all([laadWereld(stapL), laadKat(stapL), haalGeluid(stapL)]); maakSpullen(); maakScherven(); maakExtra(); P.pos.set(8.15, .485, -3.45); P.yaw = 1.9; P.kat = new Kat(scene, { lagen: LAGEN }); P.kat.draag(S.draag); P.kat.p = { ...P.kat.p }; P.kat.opPoot = (q, x, z) => afdruk(P.kat, x, z); await maakBuiten(); wissel(true); scene.add(BS.maakBuitenspel({ S: () => S, heeft, dichtst, vooruit, hart, meld, kaart, warm, lagen: Math.round(LAGEN * .7), stil: (id, n) => { S.n[id] = (S.n[id] || 0) + n; if (S.n[id] >= op(id).max) klaar(op(id)); else kaart(); } })); wissel(false); dingen.push(...BS.dingen()); maakVis(); overal(schervenMesh()); rooie.kat = new Kat(scene, { lagen: Math.round(LAGEN * .7), kleur: 0xd9782f, mix: .92, schaal: 1.04, stil: true }); rooie.kat.zichtbaar(false);
    maakSpiegeling(renderer); for (const s of [P.kat.groep, P.kat.mesh, P.kat.vlekG, P.kat.sil, ...zweef]) if (s) overal(s); stapL(); modus = 'titel'; for (let i = 0; i < 40; i++) stap(.03); renderer.compile(scene, camera); $('#speel').disabled = false; $('#speel').textContent = S.gespeeld ? 'Verder spelen' : 'Spelen'; $('#laad').classList.add('weg'); document.body.classList.add('klaar'); requestAnimationFrame(lus);
  } catch (e) { console.error(e); $('#speel').textContent = 'Laden mislukt, ververs de pagina'; }
})();
window.poekie = { P, BS, grond, S: () => S, cam, inv, stap, begin, boomp, robot, rooie, mot, spullen, camera, renderer, scene, veld, zetWereld, vooruit, ding: () => ding, modus: () => modus, doeActie, stopActie };
