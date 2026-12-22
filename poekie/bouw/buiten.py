"""Maakt game/assets/buurt.json uit open data: hoogtes (AHN), kaartvlakken en bomen (BGT) en dakvormen (3DBAG).
De ruwe bestanden en de ligging van het huis staan bewust niet in deze map. Gebruik: python buiten.py <map met ruwe data>
In die map: ligging.json {"rd":[x,y],"hoek":[x,y],"zuid":[x,y],"west":[x,y]}, dtm.npy, bgt_*.json, bag3d*.json.
Uitkomst in spelmaten: x naar het zuiden, z naar het westen, y omhoog, het terras is hoogte 0."""
import json, glob, sys, numpy as np
D = sys.argv[1]; L = json.load(open(D + '/ligging.json')); RD, C, S, W = (np.array(L[k], float) for k in ('rd', 'hoek', 'zuid', 'west')); NUL = -1.5; MID = np.array([12., -2.]); STRAAL = 92
def spel(p): d = np.asarray(p, float)[..., :2] - RD - C; return np.stack([10.2 + d @ S, 2.5 + d @ W], -1)
def dun(p, tol=.06):
    q = [p[0]]
    for a in p[1:]:
        if np.hypot(*(a - q[-1])[:2]) > tol: q.append(a)
    return q
def laad(n):
    F = json.load(open(f'{D}/bgt_{n}.json'))['features']
    return [f for f in F if not f['properties'].get('eind_registratie')]
def ringen(g):
    return [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates'] if g['type'] == 'MultiPolygon' else []
vl = []
for n, soort in (('begroeidterreindeel', None), ('onbegroeidterreindeel', None), ('ondersteunendwegdeel', 'berm'), ('wegdeel', None), ('waterdeel', 'water')):
    for f in laad(n):
        p = f['properties']; fy, pl = p.get('fysiek_voorkomen'), p.get('plus_fysiek_voorkomen')
        k = soort or {'erf': 'erf', 'gesloten verharding': 'asfalt', 'open verharding': 'tegel', 'onverhard': 'grind', 'groenvoorziening': 'gras', 'bouwland': 'gras'}.get(fy, 'gras')
        if n == 'wegdeel' and pl and 'klinker' in pl or pl == 'betonstraatstenen': k = 'klinker'
        if pl in ('heesters', 'bosplantsoen'): k = 'struik'
        for r in ringen(f['geometry']):
            q = [dun(spel(h)) for h in r]
            if np.hypot(*(np.clip(MID, np.min(q[0], 0), np.max(q[0], 0)) - MID)) < STRAAL + 10: vl.append([k, [np.round(h, 1).tolist() for h in q]])
bomen = [np.round(spel(f['geometry']['coordinates']), 1).tolist() for f in laad('vegetatieobject_punt')]
huizen = []; gezien = set()
for f in sorted(glob.glob(D + '/bag3d*.json')):
    d = json.load(open(f)); t = d['metadata']['transform']
    for q in d['features']:
        if q['id'] in gezien: continue
        gezien.add(q['id']); V = np.array(q['vertices']) * t['scale'] + t['translate']; dak, muur = [], []
        for v in q['CityObjects'].values():
            for g in v.get('geometry', []):
                if g['lod'] != '2.2': continue
                for sh, vals in zip(g['boundaries'], g['semantics']['values']):
                    for ring, a in zip(sh, vals):
                        s = g['semantics']['surfaces'][a]['type']
                        if s == 'GroundSurface': continue
                        r = [np.round(np.c_[spel(V[h]), V[h][:, 2] - NUL][:, [0, 2, 1]], 2).tolist() for h in ring]; (dak if s == 'RoofSurface' else muur).append(r)
        if dak: huizen.append({'d': dak, 'm': muur, 'c': np.round(np.mean([p for r in dak for p in r[0]], 0), 1).tolist()})
huizen = [h for h in huizen if np.hypot(h['c'][0] - 12, h['c'][2] + 2) < STRAAL]
# hoogtes: gaten opvullen en glad maken, elke 2 meter een punt
T = np.load(D + '/dtm.npy'); m = np.isnan(T); T = np.where(m, 0, T); w = (~m).astype(float)
for r in (1, 2, 4, 8, 16, 32):
    k = np.ones(2 * r + 1); f = lambda a: np.apply_along_axis(np.convolve, 0, np.apply_along_axis(np.convolve, 1, a, k, 'same'), k, 'same'); a, b = f(T * w), f(w); g = (w == 0) & (b > 0); T[g] = (a / np.maximum(b, 1e-9))[g]; w[g] = 1
k = np.ones(5) / 5; T = np.apply_along_axis(np.convolve, 0, np.apply_along_axis(np.convolve, 1, np.pad(T, 2, 'edge'), k, 'valid'), k, 'valid')
x0, z0, st, n = -84, -98, 2, 97; H = []
for j in range(n):
    for i in range(n):
        e = C + (x0 + i * st - 10.2) * S + (z0 + j * st - 2.5) * W; a = np.clip(int((100 - e[1]) / .5), 0, 399), np.clip(int((e[0] + 100) / .5), 0, 399); H.append(round(float(T[a] - NUL), 2))
uit = {'veld': {'x': x0, 'z': z0, 'st': st, 'n': n, 'h': H}, 'vlak': vl, 'boom': bomen, 'huis': huizen}
s = json.dumps(uit, separators=(',', ':')); open(__file__.replace('bouw/buiten.py', 'game/assets/buurt.json'), 'w').write(s)
from collections import Counter
print(len(s) // 1024, 'KB', Counter(v[0] for v in vl), len(bomen), 'bomen', len(huizen), 'huizen', 'hoogte', min(H), max(H))
