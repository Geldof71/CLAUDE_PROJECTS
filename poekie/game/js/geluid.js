// Geluid: opnames voor stem en muziek, kleine effecten worden ter plekke gemaakt.
const namen = ['miauw', 'bedel', 'blaas', 'breek', 'eet', 'spin'];
let ac, uit, muz, fx; const buf = {};
export const geluid = { muziekAan: true, effectAan: true, nummer: 0 };

export function haalGeluid(stap) {
  return Promise.all(namen.map(async n => {
    try { const r = await fetch(`assets/${n}.mp3`); buf[n] = await r.arrayBuffer(); } catch (e) { console.warn('geluid ontbreekt', n); }
    stap();
  }));
}
export function start() {
  if (ac) { ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    uit = ac.createDynamicsCompressor(); uit.connect(ac.destination);
    fx = ac.createGain(); fx.gain.value = geluid.effectAan ? .9 : 0; fx.connect(uit);
    for (const n of namen) if (buf[n]) ac.decodeAudioData(buf[n]).then(b => { buf[n] = b; }).catch(() => { buf[n] = null; });
    speelMuziek();
    document.addEventListener('visibilitychange', () => { if (document.hidden) { ac.suspend(); muz?.pause(); } else { ac.resume(); if (geluid.muziekAan) muz?.play().catch(() => {}); } });
  } catch (e) { console.warn('geen geluid', e); }
}
export function speelMuziek() {
  if (!muz) { muz = new Audio(); muz.volume = .32; muz.addEventListener('ended', () => { geluid.nummer = 1 - geluid.nummer; speelMuziek(); }); }
  muz.src = `assets/muziek${geluid.nummer + 1}.mp3`;
  if (geluid.muziekAan) muz.play().catch(() => {});
}
export function zetMuziek(aan) { geluid.muziekAan = aan; if (muz) aan ? muz.play().catch(() => {}) : muz.pause(); }
export function zetEffect(aan) { geluid.effectAan = aan; if (fx) fx.gain.value = aan ? .9 : 0; }
export function volgendNummer() { geluid.nummer = 1 - geluid.nummer; geluid.muziekAan = true; speelMuziek(); }

export function speel(n, vol = 1, toon = 1, lus = false) {
  if (!ac || !(buf[n] instanceof AudioBuffer)) return null;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf[n]; s.playbackRate.value = toon * (1 + (Math.random() - .5) * .06); s.loop = lus; g.gain.value = vol;
  s.connect(g).connect(fx); s.start();
  return { stop(t = .3) { g.gain.setTargetAtTime(0, ac.currentTime, t / 3); s.stop(ac.currentTime + t); }, vol(v) { g.gain.setTargetAtTime(v, ac.currentTime, .1); } };
}
let ruisBuf;
function ruis(duur, freq, q, vol, type = 'bandpass') {
  if (!ac) return;
  if (!ruisBuf) { ruisBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = ruisBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
  s.buffer = ruisBuf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + duur);
  s.connect(f).connect(g).connect(fx); s.start(t, Math.random() * .8); s.stop(t + duur);
}
function toon(f0, f1, duur, vol, type = 'sine', wacht = 0) {
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + wacht;
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + duur);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + duur);
  o.connect(g).connect(fx); o.start(t); o.stop(t + duur + .02);
}
export const fxs = {
  pootje: k => ruis(.05, 500 + Math.random() * 200, 1.5, .05 * k),
  plof: k => { ruis(.12, 180, .8, .35 * k, 'lowpass'); toon(110, 55, .12, .18 * k); },
  tik: k => { ruis(.04, 1900, 2, .16 * k); toon(420, 240, .06, .07 * k); },
  stuiter: k => { toon(230, 120, .09, .22 * k); ruis(.03, 900, 1, .08 * k); },
  zwiep: () => ruis(.16, 1300, .7, .13),
  krab: () => { ruis(.13, 2600, 1.2, .22); ruis(.13, 900, 1, .12); },
  spring: () => ruis(.13, 500, .7, .09),
  bel: () => { toon(2100, 2080, .5, .06); toon(3170, 3150, .35, .03); },
  punt: () => { toon(660, 660, .12, .07, 'triangle'); toon(990, 990, .2, .07, 'triangle', .08); },
  feest: () => [523, 659, 784, 1047, 1319].forEach((f, i) => toon(f, f, .35, .09, 'triangle', i * .09)),
  mis: () => toon(260, 150, .22, .1, 'triangle'),
  bericht: () => { toon(880, 880, .1, .06); toon(1175, 1175, .16, .06, 'sine', .1); },
  water: () => ruis(.35, 1700, .5, .06),
  zoem: () => toon(95, 92, .3, .03, 'sawtooth'),
  sneeuw: k => ruis(.07, 2300 + Math.random() * 900, .8, .05 * k),
  tjilp: k => { for (let i = 0; i < 4; i++) toon(2600 + Math.random() * 1500, 3400 + Math.random() * 1200, .06, .035 * k, 'sine', i * .075 + Math.random() * .03); },
  piep: () => { toon(3800, 4600, .07, .03); toon(4400, 3600, .08, .025, 'sine', .09); },
  boing: v => { toon(90 + v * 9, 210 + v * 26, .22, .16); ruis(.08, 240, .8, .1, 'lowpass'); },
  kwak: k => { for (let i = 0; i < 3; i++) { toon(520 - i * 30, 330, .11, .06 * k, 'sawtooth', i * .15); toon(1250 - i * 60, 800, .1, .02 * k, 'square', i * .15); } },
  kra: (k = 1) => { for (let i = 0; i < 2; i++) { toon(430, 280, .2, .05 * k, 'sawtooth', i * .28); toon(445, 300, .2, .04 * k, 'square', i * .28); } },
  meeuw: () => { for (let i = 0; i < 3; i++) toon(1150 - i * 70, 760, .24, .012, 'sawtooth', i * .3); },
  dingdong: () => { toon(660, 655, .7, .14, 'triangle'); toon(1320, 1310, .4, .04); toon(523, 520, 1, .14, 'triangle', .42); toon(1046, 1040, .5, .04, 'sine', .42); },
  blad: () => { ruis(.5, 3200, .6, .2); ruis(.3, 1500, .8, .14); },
  schaats: () => ruis(.22, 3800, 1.4, .03),
  val: () => { ruis(.7, 300, .5, .5, 'lowpass'); for (let i = 0; i < 9; i++) toon(1500 + Math.random() * 1800, 1200, .2, .04, 'sine', .1 + i * .07); },
};
