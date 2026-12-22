"""Maakt van het ruwe kattenmodel een speelbare Poekie: schaal, botgewichten, vachtlengte en kleur.
Gebruik: python kat.py <ruw.glb> <uitvoermap> [proefbeeld]"""
import bpy, sys, json, os, math, numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree
SRC, UIT = sys.argv[1:3]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=SRC)
o = [q for q in bpy.data.objects if q.type == 'MESH'][0]; bpy.context.view_layer.objects.active = o; o.select_set(True)
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for q in list(bpy.data.objects):
    if q is not o: bpy.data.objects.remove(q)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.0002); bpy.ops.object.mode_set(mode='OBJECT')
K = .003657; S = .31; GR = .5344
def J(px, py, dx=0): return ((dx*K)*S, ((280-py)*K+GR)*S, ((280-px)*K)*S)   # beeldpunt zijaanzicht naar gamecoordinaten
# wereld: blender (x, y, z) = game (x, -z, y)
for v in o.data.vertices: v.co = Vector((v.co.x*S, v.co.y*S, (v.co.z+GR)*S))
G = {'bekken': J(345,224), 'rug': J(255,218), 'borst': J(168,224), 'nek': J(122,204), 'kop': J(90,174)}
for s, t in ((1,'L'),(-1,'R')):
    G.update({'oor'+t: J(70,158,26*s), 'schouder'+t: J(140,262,27*s), 'elleboog'+t: J(157,322,30*s), 'pols'+t: J(136,394,28*s), 'teenv'+t: J(119,421,28*s),
              'heup'+t: J(338,258,27*s), 'knie'+t: J(311,320,34*s), 'hak'+t: J(374,366,31*s), 'teena'+t: J(328,421,32*s)})
st = [(373,224),(391,254),(408,291),(431,325),(463,347),(501,350),(536,333)]
for i, p in enumerate(st[:6]): G[f'staart{i+1}'] = J(*p)
OUD = [('bekken',None),('rug','bekken'),('borst','rug'),('nek','borst'),('kop','nek')]
for t in 'LR': OUD += [('oor'+t,'kop'),('schouder'+t,'borst'),('elleboog'+t,'schouder'+t),('pols'+t,'elleboog'+t),('heup'+t,'bekken'),('knie'+t,'heup'+t),('hak'+t,'knie'+t)]
OUD += [(f'staart{i}', 'bekken' if i == 1 else f'staart{i-1}') for i in range(1,7)]
EIND = {'bekken':G['rug'],'rug':G['borst'],'borst':G['nek'],'nek':G['kop'],'kop':J(35,196),'staart6':J(*st[6])}
for i in range(1,6): EIND[f'staart{i}'] = G[f'staart{i+1}']
for s,t in ((1,'L'),(-1,'R')): EIND.update({'oor'+t:J(62,136,33*s),'schouder'+t:G['elleboog'+t],'elleboog'+t:G['pols'+t],'pols'+t:G['teenv'+t],'heup'+t:G['knie'+t],'knie'+t:G['hak'+t],'hak'+t:G['teena'+t]})
b = lambda p: Vector((p[0], -p[2], p[1]))
# minder driehoeken, kop houdt detail
vg = o.vertex_groups.new(name='dicht')
for v in o.data.vertices: vg.add([v.index], 1.0 if -v.co.y > G['nek'][2] else .0, 'REPLACE')
d = o.modifiers.new('d','DECIMATE'); d.ratio = .46; d.vertex_group = 'dicht'; d.invert_vertex_group = True; d.vertex_group_factor = .6; d.use_symmetry = False
bpy.ops.object.modifier_apply(modifier='d'); o.vertex_groups.clear()
# rimpels in het lijf gladstrijken, de kop blijft scherp
sm = o.vertex_groups.new(name='lijf')
for v in o.data.vertices: sm.add([v.index], max(0, min(1, (G['nek'][2]+.0-(-v.co.y))/.03))*max(0, min(1, (v.co.z-.03)/.05)), 'REPLACE')
q = o.modifiers.new('s','SMOOTH'); q.factor = .5; q.iterations = 7; q.vertex_group = 'lijf'; bpy.ops.object.modifier_apply(modifier='s'); o.vertex_groups.clear()
# automatische gewichten op tienvoudige schaal (rekent nauwkeuriger)
arm = bpy.data.armatures.new('a'); ao = bpy.data.objects.new('a', arm); bpy.context.scene.collection.objects.link(ao)
for v in o.data.vertices: v.co *= 10
bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT')
for n, p in OUD:
    e = arm.edit_bones.new(n); e.head = b(G[n])*10; e.tail = b(EIND[n])*10
bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); ao.select_set(True); bpy.context.view_layer.objects.active = ao
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
N = len(o.data.vertices); namen = [n for n, _ in OUD]; W = np.zeros((N, len(namen))); gi = {g.index: namen.index(g.name) for g in o.vertex_groups}
for v in o.data.vertices:
    for g in v.groups: W[v.index, gi[g.group]] = g.weight
leeg = W.sum(1) < .01; print('punten', N, 'driehoeken', sum(len(p.vertices)-2 for p in o.data.polygons), 'zonder gewicht', int(leeg.sum()))
P = np.array([(v.co.x/10, v.co.z/10, -v.co.y/10) for v in o.data.vertices])
def seg(p, a, c): a, c = np.array(a), np.array(c); u = c-a; t = np.clip(((p-a)@u)/(u@u), 0, 1); return np.linalg.norm(p-(a+t[:,None]*u), axis=1)
if leeg.any():
    D = np.stack([seg(P, G[n], EIND[n]) for n in namen], 1); W[leeg] = np.exp(-(D[leeg]-D[leeg].min(1, keepdims=True))/.008)
# links en rechts mogen elkaar niet meetrekken
for i, n in enumerate(namen):
    if n[-1] in 'LR' and n[:3] != 'oor': W[:, i] *= np.clip(.5+(P[:,0] if n[-1] == 'L' else -P[:,0])/.012, 0, 1)
kopz = P[:,2] > G['kop'][2]+.012
for i, n in enumerate(namen):
    if n[:3] == 'oor': W[:, i] *= np.clip((P[:,1]-(G['oorL'][1]-.004))/.014, 0, 1)
W[kopz & (P[:,1] > .2)] *= np.array([1. if n == 'kop' or n[:3] == 'oor' else 0. for n in namen]); W[W.sum(1) < 1e-4, namen.index('kop')] = 1
buur = [[] for _ in range(N)]
for e in o.data.edges: a, c = e.vertices; buur[a].append(c); buur[c].append(a)
W /= W.sum(1, keepdims=True)
for _ in range(3): W = np.stack([W[i]*.5+W[buur[i]].mean(0)*.5 if buur[i] else W[i] for i in range(N)])
ix = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, ix, 1); w4 /= w4.sum(1, keepdims=True)
# vachtlengte: kort op snuit, oren en poten, nul op ogen en neus; tweede kanaal hoeveel de vacht kan opzetten
ss = lambda x, a, c: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(c-a), 0, 1))
l = np.ones(N); f = P[:,2] > G['kop'][2]
l = np.where(P[:,1] > .2, l*(1-.62*ss(P[:,2], G['kop'][2]+.004, G['kop'][2]+.03)), l)
for x in (18.5,-18.5):
    d2 = np.hypot(P[:,0]-x*K*S, P[:,1]-J(0,183)[1]); l = np.where(f, l*ss(d2, .0085, .02), l)
nz = np.linalg.norm(P-np.array([0, J(0,205)[1], P[:,2].max()]), axis=1); l *= ss(nz, .008, .03)*.999
o_ = np.maximum(W[:, namen.index('oorL')], W[:, namen.index('oorR')]); l *= 1-.72*ss(o_, .2, .7)
l *= .34+.66*ss(P[:,1], .025, .085); pl = np.zeros(N); pl += sum(W[:, namen.index(f'staart{i}')] for i in range(1,7))*1.3; pl = np.maximum(pl, .75*ss(P[:,1], .17, .21)*(P[:,2] < G['kop'][2]))
for v, p in zip(o.data.vertices, P): v.co = (p[0], -p[2], p[1])
def attr(n, a):
    A = o.data.attributes.new(n, 'FLOAT_COLOR', 'POINT'); A.data.foreach_set('color', np.asarray(a, dtype=np.float32).ravel())
attr('_BOT', ix); attr('_GEWICHT', w4); attr('_VACHT', np.c_[l, pl, np.zeros(N), np.ones(N)])
# kleur: donkerder en blauwer, ogen en neus blijven
im = next(i for i in bpy.data.images if 'diffuse' in i.name); w, h = im.size; a = np.empty(w*h*4, dtype=np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)[::-1, :, :3]
from PIL import Image, ImageFilter
ch = a.max(2)-a.min(2); lum = a@np.array([.3,.59,.11]); print('kleur gemiddeld', a.reshape(-1,3).mean(0))
kl = np.clip((ch-.1)/.1, 0, 1)*(a[...,1] >= a[...,0]*.98); kl = np.asarray(Image.fromarray((kl*255).astype('uint8')).filter(ImageFilter.GaussianBlur(2)))/255.
m = lum[(ch < .12)].mean(); r_ = lum/m; t = np.clip(np.where(r_ < .62, r_*r_/.62+.0, 1+(r_-1)*.62), .03, 1.5); t = np.where(r_ < .62, t*.763/.62, t); roze = np.clip((a[...,0]-a[...,2]-.07)/.1, 0, 1)[...,None]
blauw = np.stack([t*.44, t*.472, t*.494], 2); roz = a*np.array([.62,.55,.56]); uit = blauw*(1-roze)+roz*roze; oog = np.clip(a*np.array([1.0,1.16,.86])*1.12, 0, 1); uit = uit*(1-kl[...,None])+oog*kl[...,None]
Image.fromarray((np.clip(uit,0,1)*255).astype('uint8')).resize((1024,1024), Image.LANCZOS).save(f'{UIT}/poekie_kleur.png')
for mt in list(o.data.materials): pass
mat = bpy.data.materials.new('poekie'); mat.use_nodes = True; n = mat.node_tree.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(f'{UIT}/poekie_kleur.png'); mat.node_tree.links.new(n.outputs[0], mat.node_tree.nodes['Principled BSDF'].inputs['Base Color']); o.data.materials.clear(); o.data.materials.append(mat)
o.modifiers.clear(); o.parent = None; o.vertex_groups.clear(); bpy.data.objects.remove(ao); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
for p in o.data.polygons: p.use_smooth = True
bpy.ops.export_scene.gltf(filepath=f'{UIT}/poekie.glb', use_selection=True, export_format='GLB', export_yup=True, export_attributes=True, export_image_format='JPEG', export_jpeg_quality=90, export_skins=False)
os.remove(f'{UIT}/poekie_kleur.png')
top = P[(np.abs(P[:,0]) < .006) & (P[:,2] > G['kop'][2]-.01)]; ky = top[:,1].max(); kz = top[top[:,1].argmax(), 2]; print('kruin', ky, kz)
g = lambda p: [round(float(x), 5) for x in p]; kp = np.array(G['kop']); nk = np.array(G['nek']); mid = nk*.55+kp*.45
json.dump({'gewrichten': {n: g(p) for n, p in G.items()}, 'ouders': OUD, 'vacht': .0075, 'kruin': {'p': g([0, ky-kp[1]-.001, kz-kp[2]-.004]), 'hoek': -.12, 'r': .03}, 'hals': {'p': g(mid-nk+np.array([0,-.004,.0])), 'hoek': .75, 'r': .046, 'sx': .84}}, open(f'{UIT}/poekie.json','w'))
