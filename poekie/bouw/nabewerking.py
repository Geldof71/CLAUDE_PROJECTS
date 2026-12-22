"""Zet de gebakken lichtkaarten om naar jpg en maakt de vloerlichtkaart. Gebruik: python nabewerking.py <werkmap> <uitvoermap>"""
import sys, os, json, numpy as np, bpy
from PIL import Image, ImageFilter
W, U = sys.argv[1], sys.argv[2]
def enc(x): return np.where(x <= .0031308, x*12.92, 1.055*np.power(np.maximum(x, 1e-9), 1/2.4)-.055)
def zeef(e, st, tol=.05):
    som, gew = np.zeros_like(e), np.zeros(e.shape[:2], np.float32)
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            q = np.roll(e, (dy*st, dx*st), (0, 1)); w = np.exp(-((q-e)**2).sum(2)/(2*tol*tol)-(dx*dx+dy*dy)/4).astype(np.float32); som += q*w[..., None]; gew += w
    return som/gew[..., None]
info = {}; data = {}
for n in ('schil', 'meubels'):
    a = np.load(f'{W}/lm_{n}.npy'); data[n] = a
    g = a@np.array([.35, .5, .15]); a = g[..., None]+(a-g[..., None])*.5; data[n] = a   # witbalans: ogen wennen aan warm licht
    s = float(np.percentile(a.max(2), 99.6)); info[n] = round(s, 4)
    # lege punten rond elk vlak opvullen met de buren, anders zie je zwarte naden
    vol = a.max(2) > .004; bin_ = vol.copy()
    for d in ((0,1),(0,-1),(1,0),(-1,0)): bin_ &= np.roll(vol, d, (0, 1))   # randpunt zelf is ook onbetrouwbaar
    a = a*bin_[..., None]; vol = bin_
    for _ in range(12):
        som, n_ = np.zeros_like(a), np.zeros(vol.shape, np.float32)
        for d in ((0,1),(0,-1),(1,0),(-1,0),(1,1),(1,-1),(-1,1),(-1,-1)): m_ = np.roll(vol, d, (0, 1)); som += np.roll(a, d, (0, 1))*m_[..., None]; n_ += m_
        nieuw = ~vol & (n_ > 0); a[nieuw] = som[nieuw]/n_[nieuw][:, None]; vol |= nieuw
    md = np.median(np.stack([np.roll(a, (y, x), (0, 1)) for y in (-1, 0, 1) for x in (-1, 0, 1)]), 0); lk = a.max(2) > md.max(2)*1.35+.01; a = np.where(lk[..., None], md, a)   # losse lichtspikkels weg
    e = enc(np.clip(a/s, 0, 1)).astype(np.float32)
    for st in (1, 2, 4): e = zeef(e, st)   # korrel weg, schaduwranden blijven
    im = Image.fromarray((np.clip(e, 0, 1)*255+.5).astype('uint8'))
    im.save(f'{U}/licht_{n}.jpg', quality=90, subsampling=0)
bpy.ops.wm.open_mainfile(filepath=f'{W}/kamer.blend')
me = bpy.data.objects['schil'].data; lm = me.uv_layers['LM'].data; a = data['schil']; N = a.shape[0]
B, H = 113, 89; out = np.zeros((H, B, 3))
for p in me.polygons:
    if me.materials[p.material_index].name != 'vloer': continue
    P = np.array([me.vertices[v].co[:] for v in p.vertices]); T = np.array([lm[l].uv[:] for l in p.loop_indices])
    G = np.c_[P[:, 0], -P[:, 1], np.ones(len(P))]; A, *_ = np.linalg.lstsq(G, T, rcond=None)
    x0, x1, z0, z1 = G[:, 0].min(), G[:, 0].max(), G[:, 1].min(), G[:, 1].max()
    for j in range(H):
        for i in range(B):
            x, z = (i+.5)*11.3/B, -6.7+(j+.5)*8.9/H
            if x0 <= x <= x1 and z0 <= z <= z1:
                u, v = np.array([x, z, 1]) @ A; cx, cy = int(u*N), int((1-v)*N); out[j, i] = a[max(0, cy-3):cy+4, max(0, cx-3):cx+4].reshape(-1, 3).mean(0)
s = float(np.percentile(out.max(2), 99)); info['vloer'] = round(s, 4)
im = Image.fromarray((np.sqrt(np.clip(out/s, 0, 1))*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.6)); im.save(f'{U}/vloerlicht.png')
json.dump(info, open(f'{U}/licht.json', 'w')); print(info)
