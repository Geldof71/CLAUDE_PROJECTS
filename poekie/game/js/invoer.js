// Invoer: toetsenbord en muis, aanraakscherm en controller komen hier samen.
export const inv = { x: 0, y: 0, ren: false, sluip: false, camX: 0, camY: 0, zoom: 0, druk: new Set(), vast: new Set(), touch: matchMedia('(pointer: coarse)').matches };
const $ = s => document.querySelector(s), k = new Set();
const kaart = { Space: 'spring', KeyE: 'doe', KeyF: 'tik', KeyQ: 'miauw', KeyR: 'gek', KeyM: 'lijst', Tab: 'lijst', Escape: 'pauze', KeyG: 'kast' };
let actief = () => false; export function zetActief(f) { actief = f; }
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey && e.code !== 'ControlLeft') return; if (actief() && ['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.repeat) return; k.add(e.code); const a = kaart[e.code]; if (a) { inv.druk.add(a); inv.vast.add(a); } });
addEventListener('keyup', e => { k.delete(e.code); const a = kaart[e.code]; if (a) inv.vast.delete(a); });
addEventListener('blur', () => { k.clear(); inv.vast.clear(); });

const cv = $('#beeld'); let muis = null;
cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') { if (document.pointerLockElement === cv) { if (e.button === 0) inv.druk.add('tik'); return; } muis = { x: e.clientX, y: e.clientY, d: 0 }; if (actief() && !inv.geenSlot) { try { const p = cv.requestPointerLock?.(); p?.catch?.(() => { inv.geenSlot = true; }); } catch { inv.geenSlot = true; } } }
  else inv.touch = true;
});
addEventListener('pointerup', e => { if (e.pointerType === 'mouse' && muis) { if (inv.geenSlot && muis.d < 5) inv.druk.add('tik'); muis = null; } });
addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; if (document.pointerLockElement === cv || muis) { inv.camX += e.movementX * .0026; inv.camY += e.movementY * .0022; if (muis) muis.d += Math.abs(e.movementX) + Math.abs(e.movementY); } });
cv.addEventListener('wheel', e => { e.preventDefault(); inv.zoom += e.deltaY * .001; }, { passive: false });
cv.addEventListener('contextmenu', e => e.preventDefault());

// aanraken: links lopen, rechts kijken
const joy = $('#joy'), knop = $('#joy i'); let jid = null, jx = 0, jy = 0, cid = null, cx = 0, cy = 0, tx = 0, ty = 0;
const laag = $('#aanraak');
laag.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; if (e.target.closest('button')) return; e.preventDefault(); if (e.clientX < innerWidth * .45 && jid === null) { jid = e.pointerId; jx = e.clientX; jy = e.clientY; joy.style.left = jx + 'px'; joy.style.top = jy + 'px'; joy.classList.add('aan'); } else if (cid === null) { cid = e.pointerId; cx = e.clientX; cy = e.clientY; } });
addEventListener('pointermove', e => { if (e.pointerId === jid) { let dx = e.clientX - jx, dy = e.clientY - jy; const d = Math.hypot(dx, dy), m = 52; if (d > m) { dx *= m / d; dy *= m / d; } knop.style.transform = `translate(${dx}px,${dy}px)`; tx = dx / m; ty = dy / m; } else if (e.pointerId === cid) { inv.camX += (e.clientX - cx) * .0062; inv.camY += (e.clientY - cy) * .005; cx = e.clientX; cy = e.clientY; } });
const los = e => { if (e.pointerId === jid) { jid = null; tx = ty = 0; joy.classList.remove('aan'); knop.style.transform = ''; } if (e.pointerId === cid) cid = null; };
addEventListener('pointerup', los); addEventListener('pointercancel', los);
document.querySelectorAll('[data-knop]').forEach(b => { b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const a = b.dataset.knop; if (a === 'sluip') { inv.sluipVast = !inv.sluipVast; b.classList.toggle('vast', inv.sluipVast); return; } inv.druk.add(a); inv.vast.add(a); b.setPointerCapture?.(e.pointerId); }); const u = () => inv.vast.delete(b.dataset.knop); b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); });

const pad = {}; 
export function lees(dt) {
  let x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0), y = (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0); let ren = k.has('ShiftLeft') || k.has('ShiftRight');
  if (jid !== null) { x = tx; y = ty; ren = Math.hypot(tx, ty) > .93; }
  inv.sluip = k.has('KeyC') || k.has('ControlLeft') || !!inv.sluipVast;
  const g = (navigator.getGamepads?.() || []).find(q => q && q.connected && q.mapping === 'standard');
  if (g) { const dz = v => Math.abs(v) < .16 ? 0 : v, B = i => g.buttons[i]?.pressed; if (dz(g.axes[0]) || dz(g.axes[1])) { x = dz(g.axes[0]); y = dz(g.axes[1]); } inv.camX += dz(g.axes[2]) * 2.6 * dt; inv.camY += dz(g.axes[3]) * 1.9 * dt; ren ||= B(7) || B(5); inv.sluip ||= B(6) || B(4);
    for (const [i, a] of [[0, 'spring'], [2, 'tik'], [1, 'miauw'], [3, 'doe'], [11, 'gek'], [8, 'lijst'], [9, 'pauze']]) { if (B(i) && !pad[i]) { inv.druk.add(a); inv.vast.add(a); } if (!B(i) && pad[i]) inv.vast.delete(a); pad[i] = B(i); } }
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } inv.x = x; inv.y = y; inv.ren = ren;
}
export const nam = a => inv.druk.delete(a);
