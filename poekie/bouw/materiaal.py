"""Maakt van losse foto's naadloze materialen met relief voor buiten. Gebruik: python materiaal.py <map met foto's> <uitvoermap>"""
import sys, os, numpy as np
from PIL import Image, ImageFilter
W, U = sys.argv[1], sys.argv[2]; os.makedirs(U, exist_ok=True)
def lees(n, m): return np.asarray(Image.open(f'{W}/{n}.png').convert('RGB').resize((m, m), Image.LANCZOS), np.float32)/255
def vaag(a, r):  # zacht maken met doorlopende randen
    p = np.pad(a, ((r*3,)*2, (r*3,)*2)+((0, 0),)*(a.ndim-2), 'wrap'); k = np.exp(-.5*(np.arange(-r*3, r*3+1)/r)**2); k /= k.sum()
    for as_ in (0, 1): p = np.apply_along_axis(lambda v: np.convolve(v, k, 'same'), as_, p)
    return p[r*3:-r*3, r*3:-r*3]
def gelijk(a, r=.12):  # grote licht en donkerverschillen eruit, anders zie je herhaling
    m = a.shape[0]; kl = np.asarray(Image.fromarray((a*255).astype('uint8')).resize((64, 64), Image.BOX), np.float32)/255
    v = vaag(kl, max(2, int(64*r))); v = np.asarray(Image.fromarray((np.clip(v, 0, 1)*255).astype('uint8')).resize((m, m), Image.BICUBIC), np.float32)/255
    return np.clip(a*(a.mean((0, 1))/np.maximum(v, .02))**.8, 0, 1)
def naad(a, b):  # rand laten overlopen in de andere kant
    m = a.shape[0]; n = int(m*b)
    for as_ in (0, 1):
        a = np.moveaxis(a, as_, 0).copy(); t = (np.arange(n)/n)[:, None, None]; t = t*t*(3-2*t); k = m-n
        c = a[:k].copy(); c[:n] = a[:n]*t+a[k:]*(1-t); a = np.asarray([np.interp(np.linspace(0, k-1, m), np.arange(k), c[:, j, q]) for j in range(c.shape[1]) for q in range(3)]).reshape(c.shape[1], 3, m).transpose(2, 0, 1).astype(np.float32); a = np.moveaxis(a, 0, as_)
    return a
def relief(a, kracht, fijn=1, m=512):
    g = a@np.array([.3, .59, .11], np.float32); g = np.asarray(Image.fromarray(g).resize((m, m), Image.BOX)); h = vaag(g, fijn)*.6+vaag(g, fijn*4)*.8
    x = (np.roll(h, 1, 1)-np.roll(h, -1, 1))*kracht; y = (np.roll(h, -1, 0)-np.roll(h, 1, 0))*kracht; n = np.dstack([x, y, np.ones_like(x)]); return n/np.linalg.norm(n, axis=2, keepdims=True)*.5+.5
def bewaar(a, n, q=82): Image.fromarray((np.clip(a, 0, 1)*255+.5).astype('uint8')).save(f'{U}/{n}.jpg', quality=q, optimize=True)
#          naam       maat naad  relief
for n, m, b, k in (('steen', 1024, 0, 7), ('pan', 1024, 0, 6), ('dakgrijs', 512, 0, 7), ('plank', 1024, 0, 6), ('heg', 1024, .12, 9), ('schors', 512, .15, 8), ('ijs', 1024, .15, 2.5),
                   ('klinker', 1024, 0, 8), ('gras', 1024, .12, 7), ('tegel', 512, .1, 9), ('aarde', 1024, .12, 8), ('grind', 1024, .12, 7), ('sneeuw', 512, .12, 14)):
    a = lees(n, m); a = gelijk(a) if n not in ('ijs',) else a
    if b: a = naad(a, b)
    bewaar(a, n); bewaar(relief(a, k), n+'_n', 86)
bewaar(lees('kamers', 1024), 'kamers', 86)
d = Image.open(f'{W}/deuren.png').convert('RGB').resize((1024, 640), Image.LANCZOS); d.save(f'{U}/deuren.jpg', quality=84)
# lucht: horizon precies in het midden, naad achter ons wegwerken
l = np.asarray(Image.open(f'{W}/lucht.png').convert('RGB'), np.float32)/255; h, w = l.shape[:2]; n = 160; t = (np.arange(n)/n)[None, :, None]; l[:, :n] = l[:, :n]*t+l[:, w-n:]*(1-t); l = l[:, :w-n]
Image.fromarray((l*255).astype('uint8')).resize((2048, 878), Image.LANCZOS).save(f'{U}/lucht.jpg', quality=86)
# uitgeknipte planten: elk kwart strak bijsnijden, zodat elk plaatje zijn vak vult
def knip(n, uit, maat, onder):
    im = Image.open(f'{W}/{n}.png').convert('RGBA'); s = im.width//2; o = Image.new('RGBA', (maat*2, maat*2))
    for j in (0, 1):
        for i in (0, 1):
            q = im.crop((i*s, j*s, i*s+s, j*s+s)); q = q.crop(q.getchannel('A').point(lambda v: 255*(v > 40)).getbbox()); f = min((maat-8)/q.width, (maat-8)/q.height); q = q.resize((int(q.width*f), int(q.height*f)), Image.LANCZOS); print(n, i, j, q.size); o.paste(q, (i*maat+(maat-q.width)//2, j*maat+(maat-q.height if onder else (maat-q.height)//2)))
    klaar(o, uit)
def klaar(o, uit):  # kleur onder het doorzichtige deel doortrekken, anders komt er een lichte rand
    a = np.asarray(o, np.float32)/255; al = a[..., 3:]; k = a[..., :3]*al; g = al.copy()
    for r in (2, 6, 20): k2, g2 = vaag(k, r), vaag(g, r); v = (g < .5).astype(np.float32)[..., :1]; k = k*(1-v)+k2/np.maximum(g2, 1e-4)*v*.999; g = np.maximum(g, v*(g2 > 1e-3))
    kl = np.where(al > .5, a[..., :3], np.clip(k/np.maximum(g, 1e-3), 0, 1)); Image.fromarray((np.dstack([kl, al])*255).astype('uint8')).save(f'{U}/{uit}.webp', quality=82, method=6)
knip('blad', 'blad', 256, False); knip('planten', 'planten', 512, True)
t = Image.open(f'{W}/twijg.png').convert('RGBA'); t = t.crop(t.getchannel('A').point(lambda v: 255*(v > 40)).getbbox()); print('twijg', t.size); klaar(t.resize((512, 512), Image.LANCZOS), 'twijg')
