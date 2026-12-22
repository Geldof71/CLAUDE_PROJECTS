"""Bouwt de woonkamer van Poekie. Gamecoordinaten: x keuken naar erker, y omhoog, z naar de taupe muur.
Gebruik: python kamer.py <werkmap met texturen> <uitvoermap> [samples] [lightmapmaat]"""
import bpy, bmesh, sys, math, random, json, os
from mathutils import Matrix, Vector
WERK, UIT = sys.argv[1], sys.argv[2]
SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 48
LM = int(sys.argv[4]) if len(sys.argv) > 4 else 2048
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
G2B = Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))   # game naar blender

# ---------- materialen: kleur (sRGB), textuur, tegels per meter
def s2l(c): return tuple((v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4) for v in c)
def hexc(h): return s2l(tuple(int(h[i:i+2],16)/255 for i in (0,2,4)))
MAT = {
 'vloer':('ffffff','oak.jpg',.45), 'muur':('efe9df',None,1), 'taupe':('85776c',None,1), 'plafond':('f1ece2',None,1),
 'kast':('45454a',None,1), 'zwart':('17171a',None,1), 'zwartglans':('0c0d10',None,1), 'staal':('b9b7b2',None,1),
 'beton':('ffffff','beton.jpg',.8), 'velours':('ffffff','velours.jpg',1.6), 'bank':('ffffff','bank.jpg',1.2),
 'deur':('f3f0ea',None,1), 'kleed':('ffffff','kleed.jpg',1.0), 'bamboe':('ffffff','bamboe.jpg',1.5), 'hout':('8a5a35',None,1),
 'drijfhout':('9c6a42',None,1), 'goud':('a8864e',None,1), 'groen':('4d6b4a',None,1), 'groen2':('6f8f5c',None,1),
 'bloem':('dd8f72',None,1), 'room':('efe3cd',None,1), 'plaid':('ffffff','plaid.jpg',1.5), 'rood':('b3222c',None,1),
 'kunst':('ffffff','kunst.jpg',0), 'wit':('f7f5f0',None,1), 'pot':('565a5e',None,1), 'scherm':('050608',None,1),
 'petrol':('1f5a5c',None,1), 'aarde':('3a2a20',None,1), 'blauw':('2d6f86',None,1), 'kraft':('b98a57',None,1), 'glas':('9fb4b8',None,1),
 'gloei':('ffd9a0',None,1), 'led':('7fd0ff',None,1),
}
mats = {}
for n,(c,t,_) in MAT.items():
    m = bpy.data.materials.new(n); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*hexc(c),1); b.inputs['Roughness'].default_value = .8
    if t:
        im = m.node_tree.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.join(WERK,t), check_existing=True)
        m.node_tree.links.new(im.outputs[0], b.inputs['Base Color'])
    if n == 'gloei': b.inputs['Emission Color'].default_value=(1,.7,.4,1); b.inputs['Emission Strength'].default_value=0
    mats[n] = m
MI = {n:i for i,n in enumerate(MAT)}

class Bak:
    def __init__(s, naam): s.naam=naam; s.bm=bmesh.new(); s.uv=s.bm.loops.layers.uv.new('UVMap')
    def voeg(s, src, mat, M=Matrix(), glad=False, uvkeep=False):
        """kopieer bmesh src (gamecoordinaten) met UV op wereldschaal"""
        sc = MAT[mat][2]; vm = {}
        suv = src.loops.layers.uv.active if uvkeep else None
        for v in src.verts: vm[v] = s.bm.verts.new(M @ v.co)
        for f in src.faces:
            try: nf = s.bm.faces.new([vm[v] for v in f.verts])
            except ValueError: continue
            nf.material_index = MI[mat]; nf.smooth = glad; nf.normal_update(); n = nf.normal
            a = max(range(3), key=lambda i: abs(n[i]))
            for l,sl in zip(nf.loops, f.loops):
                p = l.vert.co
                if suv: l[s.uv].uv = sl[suv].uv; continue
                l[s.uv].uv = ((p.z,p.x),(p.z,p.y),(p.x,p.y))[(1,0,2).index(a)] if False else ((p.z*sc,p.y*sc) if a==0 else (p.z*sc,p.x*sc) if a==1 else (p.x*sc,p.y*sc))
        src.free()
    def klaar(s):
        me = bpy.data.meshes.new(s.naam); s.bm.transform(G2B); s.bm.to_mesh(me); s.bm.free()
        for n in MAT: me.materials.append(mats[n])
        o = bpy.data.objects.new(s.naam, me); bpy.context.scene.collection.objects.link(o); return o

schil, meub = Bak('schil'), Bak('meubels')
B = meub
bots = []   # botsblokken [x0,y0,z0,x1,y1,z1,soort]
def col(x0,y0,z0,x1,y1,z1,s=''): bots.append([round(v,3) for v in (min(x0,x1),min(y0,y1),min(z0,z1),max(x0,x1),max(y0,y1),max(z0,z1))]+[s])

def box(x0,y0,z0,x1,y1,z1,mat,bev=0,seg=2,M=Matrix(),glad=None,c=None,naar=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    bmesh.ops.scale(bm,vec=(abs(x1-x0),abs(y1-y0),abs(z1-z0)),verts=bm.verts)
    if bev: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=seg,affect='EDGES',profile=.5)
    bmesh.ops.translate(bm,vec=((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),verts=bm.verts)
    (naar or B).voeg(bm,mat,M,glad if glad is not None else bev>0)
    if c is not None: col(x0,y0,z0,x1,y1,z1,c)
def cyl(x,y0,z,y1,r0,mat,r1=None,seg=20,M=Matrix(),glad=True,c=None):
    r1 = r0 if r1 is None else r1
    draai([(0,y0),(r0,y0),(r1,y1),(0,y1)],x,z,mat,seg,M,glad)
    if c is not None: k=max(r0,r1)*.88; col(x-k,y0,z-k,x+k,y1,z+k,c)
def draai(prof,x,z,mat,seg=24,M=Matrix(),glad=True):
    """omwentelingslichaam uit [(r,y)]"""
    bm = bmesh.new(); ringen=[]
    for r,y in prof:
        ringen.append([bm.verts.new((x,y,z))] if r<1e-5 else [bm.verts.new((x+r*math.cos(a*2*math.pi/seg),y,z+r*math.sin(a*2*math.pi/seg))) for a in range(seg)])
    for a,b in zip(ringen,ringen[1:]):
        for i in range(seg):
            j=(i+1)%seg
            if len(a)==1 and len(b)==1: break
            if len(a)==1: bm.faces.new((a[0],b[i],b[j]))
            elif len(b)==1: bm.faces.new((a[i],b[0],a[j]))
            else: bm.faces.new((a[i],b[i],b[j],a[j]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); B.voeg(bm,mat,M,glad)
def bol(x,y,z,r,mat,sub=2,sch=(1,1,1),ruw=0):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=r)
    for v in bm.verts:
        v.co = Vector((v.co.x*sch[0],v.co.y*sch[1],v.co.z*sch[2]))*(1+random.uniform(-ruw,ruw)) + Vector((x,y,z))
    B.voeg(bm,mat,glad=True)
def staaf(p,q,r,mat,seg=6,r1=None):
    p,q=Vector(p),Vector(q); d=q-p
    if d.length<1e-4: return
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r if r1 is None else r1,depth=d.length)
    B.voeg(bm,mat,Matrix.Translation((p+q)/2)@d.to_track_quat('Z','Y').to_matrix().to_4x4(),glad=True)
def blad(p,richt,l,b,mat,buig=.3):
    """los blad, dubbelzijdig getekend in de game"""
    p=Vector(p); r=Vector(richt).normalized(); z=r.cross(Vector((0,1,0)));
    if z.length<.01: z=Vector((1,0,0))
    z.normalize(); bm=bmesh.new(); pts=[]
    for t,w in ((0,.15),(.35,1),(.7,.8),(1,.05)):
        c=p+r*l*t-Vector((0,buig*l*t*t,0)); pts.append((bm.verts.new(c-z*b*w/2),bm.verts.new(c+z*b*w/2)))
    for a,c in zip(pts,pts[1:]): bm.faces.new((a[0],a[1],c[1],c[0]))
    B.voeg(bm,mat,glad=True)
def kunst(p,u,v,vak):
    """vlak met een kwart van het kunstblad; p linksonder, u breedte, v hoogte"""
    bm=bmesh.new(); L=bm.loops.layers.uv.new('a'); p,u,v=map(Vector,(p,u,v))
    q=[bm.verts.new(c) for c in (p,p+u,p+u+v,p+v)]; f=bm.faces.new(q); ox,oy=((0,.5),(.5,.5),(0,0),(.5,0))[vak]; e=.004
    W=.5-2*e; asp=u.length/v.length; w=W*min(1,asp); h=W*min(1,1/asp); ox+=e+(W-w)/2; oy+=e+(W-h)/2
    for l,c in zip(f.loops,((ox,oy),(ox+w,oy),(ox+w,oy+h),(ox,oy+h))): l[L].uv=c
    B.voeg(bm,'kunst',uvkeep=True)

# ---------- schil
H=2.75; D=.3
def wand(as_,vast,a0,a1,uit,gaten,mat,y1=H,c=True):
    """muur langs x (as_='x', vaste z) of langs z; uit = +1/-1 buitenkant; gaten [(a0,a1,y0,y1)]"""
    def st(p0,p1,q0,q1):
        if p1-p0<.001 or q1-q0<.001: return
        v0,v1=vast,vast+uit*D
        k=(p0,q0,v0,p1,q1,v1) if as_=='x' else (v0,q0,p0,v1,q1,p1)
        box(*k,mat,naar=schil,c='muur' if c else None)
    x=a0
    for g0,g1,h0,h1 in sorted(gaten): st(x,g0,0,y1); st(g0,g1,0,h0); st(g0,g1,h1,y1); x=g1
    st(x,a1,0,y1)
def vlak(x0,z0,x1,z1,y,mat,op):
    bm=bmesh.new(); q=[(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)]
    if op: q=q[::-1]
    bm.faces.new([bm.verts.new(p) for p in q]); schil.voeg(bm,mat)
for m,y,op in (('vloer',0,1),('plafond',H,0)):
    vlak(0,-2.2,11.3,2.2,y,m,op); vlak(5.5,-6.7,10,-2.2,y,m,op)
wand('z',0,-2.2,2.2,-1,[],'muur')
wand('x',2.2,-.3,3.3,1,[(1.3,3.0,0,2.2)],'muur')
wand('x',2.2,3.3,10,1,[(6.7,8.3,.95,2.25)],'taupe')
wand('z',10,1.3,2.5,1,[],'muur')
wand('z',10,-7,-1.3,1,[(-5.4,-3.5,.8,2.3)],'muur')
wand('x',-6.7,5.2,10,-1,[(6.9,8.0,.85,2.3)],'muur')
wand('z',5.5,-6.7,-2.5,-1,[],'muur')
wand('x',-2.2,-.3,5.5,-1,[],'muur')
wand('z',11,-.95,.95,1,[(-.75,.75,.75,2.35)],'muur')
for s in (1,-1):                                # schuine erkerwanden
    dx,dz=1,-.4*s; L=math.hypot(dx,dz)
    M=Matrix.Translation((10,0,1.3*s))@Matrix.Rotation(math.atan2(-dz,dx),4,'Y')
    for a,b,h0,h1 in ((0,.3,0,H),(.8,L+.1,0,H),(.3,.8,0,.75),(.3,.8,2.35,H)): box(a,h0,0,b,h1,.2*s,'muur',M=M,naar=schil)
    B=schil; box(.27,.72,-.14*s,.83,.75,.2*s,'deur',M=M); B=meub
    for i in range(20): box(.31,1.5+i*.042,.05*s,.79,1.506+i*.042,.1*s,'bamboe',M=M)
    for i in range(6): col(10+i*dx/6,0,1.3*s+i*dz/6,10+(i+1)*dx/6,H,1.3*s+(i+1)*dz/6+.25*s,'muur')
# plinten en balken
B=schil
for x0,z0,x1,z1 in ((0,-2.2,.015,-1.6),(0,-.6,.015,-.2),(1.15,-2.2,5.5,-2.185),(3.3,2.185,10,2.2),(9.985,-6.7,10,-1.3),(5.5,-6.7,10,-6.685),(5.5,-3.65,5.515,-2.2),(5.5,-6.7,5.515,-4.65)):
    box(x0,0,z0,x1,.09,z1,'deur')
for i in range(12): box(.35+i*.92,2.56,-2.2,.49+i*.92,H,2.2,'plafond',bev=.006,seg=1)
for i in range(5): box(5.95+i*.85,2.58,-6.7,6.08+i*.85,H,-2.2,'plafond',bev=.006,seg=1)
box(5.5,2.5,-2.32,10,H,-2.12,'plafond')
def deur(as_,v,a0,a1,naar_):
    e=.03*naar_
    def d(p0,q0,p1,q1,dik,mat='deur',bev=.004):
        k=(p0,q0,v,p1,q1,v+dik*naar_) if as_=='x' else (v,q0,p0,v+dik*naar_,q1,p1); box(*k,mat,bev=bev,seg=1)
    d(a0-.07,0,a0,2.12,.035); d(a1,0,a1+.07,2.12,.035); d(a0-.075,2.05,a1+.075,2.13,.038); d(a0,0,a1,2.05,.012)
    w=.1
    for q0,q1 in ((0,.18),(.55,.64),(1.0,1.09),(1.45,1.54),(1.93,2.05)): d(a0+.09,q0,a1-.09,q1,.028)
    d(a0,0,a0+w,2.05,.03); d(a1-w,0,a1,2.05,.03); d(a0+.03,.98,a0+.15,1.0,.07,'zwart')
deur('z',0,-1.55,-.65,1); deur('x',-2.2,.25,1.1,1); deur('z',5.5,-4.6,-3.7,1)
# ramen
def raam(as_,v,a0,a1,y0,y1,uit,blinds,sill=.22,sch=2):
    def d(p0,q0,p1,q1,v0,v1,mat='deur',c=None):
        k=(p0,q0,v+uit*v0,p1,q1,v+uit*v1) if as_=='x' else (v+uit*v0,q0,p0,v+uit*v1,q1,p1); box(*k,mat,c=c)
    for p0,q0,p1,q1 in ((a0,y0,a0+.05,y1),(a1-.05,y0,a1,y1),(a0+.05,y0,a1-.05,y0+.05),(a0+.05,y1-.05,a1-.05,y1),(a0+.05,(y0+y1)/2-.025,a1-.05,(y0+y1)/2+.025)): d(p0,q0,p1,q1,.2,.26)
    d(a0-.06,y0,a0,y1+.06,-.015,.02); d(a1,y0,a1+.06,y1+.06,-.015,.02); d(a0-.063,y1,a1+.063,y1+.063,-.019,.02)
    d(a0-.05,y0-.03,a1+.05,y0+.003,-sill,.28,'deur','sill')
    B0=B
    if blinds: 
        y=y1-.08; d(a0+.02,y,a1-.02,y1-.01,.04,.1,'bamboe')
        n=int((y-blinds)/.045)
        for i in range(n): d(a0+.03,y-.045*(i+1),a1-.03,y-.045*(i+1)+.006,.045,.095,'bamboe')
        d(a0+.02,blinds-.04,a1-.02,blinds,.04,.1,'bamboe')
raam('x',2.2,6.7,8.3,.95,2.25,1,1.55); raam('z',10,-5.4,-3.5,.8,2.3,1,1.2); raam('x',-6.7,6.9,8.0,.85,2.3,-1,1.5); raam('z',11,-.75,.75,.75,2.35,1,1.55)
# schuifpui met gordijn
for p in (1.3,2.1,2.95): box(p,0,2.36,p+.06,2.2,2.42,'deur')
box(1.3,2.14,2.36,3.0,2.2,2.42,'deur'); box(1.3,0,2.36,3.0,.05,2.42,'deur'); col(1.3,0,2.36,3.0,2.2,2.5,'muur')
staaf((1.05,2.32,2.1),(3.25,2.32,2.1),.013,'zwart')
B=meub
for i in range(12):
    cyl(2.72+i*.035,.03,2.1+.018*(-1)**i,2.31,.024,'pot',seg=7)

# ---------- keuken
zk=[-.2,.62,1.42,2.2]   # vlnr gezien vanaf het eiland: koffie, koelkast, ovens
box(0,.1,-.2,.6,2.2,2.2,'kast',c='kast'); box(0,0,-.2,.55,.1,2.2,'zwart')
def front(z0,z1,y0,y1,mat='kast',x=.6,dik=.02): box(x,y0+.004,z0+.004,x+dik,y1-.004,z1-.004,mat,bev=.003,seg=1)
for z0,z1 in ((-.2,.5),(.5,1.42),(1.42,2.2)): front(z0,z1,1.82,2.2)
for z0,z1 in ((-.2,.5),(1.42,2.2)):
    front(z0,z1,.1,.62); front(z0,z1,.62,1.18,'zwartglans'); front(z0,z1,1.18,1.8,'zwartglans')
    for y in (1.1,1.68): box(.62,y,z0+.05,.66,y+.012,z1-.05,'staal'); 
    box(.621,1.72,(z0+z1)/2-.05,.622,1.745,(z0+z1)/2+.05,'led')
box(.6,1.28,.0,.63,1.6,.3,'zwart',bev=.01); box(.63,1.3,.1,.67,1.42,.2,'staal',bev=.005)
box(.6,.06,.52,.74,1.8,.955,'kast',bev=.012); box(.6,.06,.965,.74,1.8,1.4,'kast',bev=.012); col(.6,0,.5,.74,1.8,1.42,'kast')
box(.74,.93,.53,.745,1.72,.9,'zwartglans'); box(.74,.95,1.08,.75,1.3,1.3,'zwart',bev=.01); box(.735,.88,.52,.755,.9,1.4,'staal')
bol(.3,2.29,1.1,.09,'zwart',3,(1,1.1,1))
# eiland
box(1.9,.86,-.6,4.3,.96,.6,'beton',bev=.004,seg=1); box(4.2,0,-.6,4.3,.86,.6,'beton'); box(1.95,.08,-.56,4.2,.86,.56,'kast'); box(2.0,0,-.5,4.2,.08,.5,'zwart')
col(1.9,0,-.6,4.3,.96,.6,'aanrecht')
for s in (-1,1):
    for i in range(4):
        a=1.96+i*.56
        for y0,y1 in ((.1,.44),(.46,.8)): box(a+.004,y0,s*.56,a+.552,y1,s*.58,'kast',bev=.003,seg=1)
box(2.08,.955,.0,2.62,.964,.5,'zwart'); box(2.12,.9641,.04,2.58,.9645,.46,'zwartglans')
staaf((2.35,.96,-.08),(2.35,1.28,-.08),.018,'zwart',10)
for i in range(8):
    a0,a1=math.pi*(1-i/8),math.pi*(1-(i+1)/8); staaf((2.35,1.28+.09*math.sin(a0),.01+.09*math.cos(a0)),(2.35,1.28+.09*math.sin(a1),.01+.09*math.cos(a1)),.014,'zwart',8)
staaf((2.35,1.28,.1),(2.35,1.2,.1),.016,'zwart',8)
box(3.4,.96,-.3,4.05,.968,.45,'zwartglans')
for x,z in ((3.56,-.1),(3.88,-.1),(3.56,.25),(3.88,.25)): cyl(x,.968,z,.969,.1,'pot',seg=24)
box(2.75,.965,.22,3.05,1.14,.4,'room',bev=.03,seg=3,c='ding'); box(2.79,1.14,.27,3.01,1.142,.29,'zwart'); box(2.79,1.14,.33,3.01,1.142,.35,'zwart')
for z in (-.32,-.4): cyl(2.2,.96,z,1.08,.03,'room',seg=12); cyl(2.2,1.08,z,1.12,.008,'zwart',seg=8)
cyl(3.2,0,1.98,.68,.17,'zwart',c='ding'); cyl(3.2,.68,1.98,.73,.175,'zwartglans')
box(.2,.002,-1.5,.75,.012,-.7,'pot')
# tafel
box(4.3,.7,-.52,7.5,.78,.52,'beton',bev=.004,seg=1); box(7.38,0,-.5,7.46,.7,.5,'beton'); col(4.3,.7,-.52,7.5,.78,.52,'tafel'); col(7.38,0,-.5,7.46,.7,.5,'tafel')
# stoelen
def stoel(x,z,r):
    M=Matrix.Translation((x,0,z))@Matrix.Rotation(r,4,'Y')
    box(-.25,.38,-.24,.25,.5,.26,'velours',bev=.045,seg=3,M=M)
    T=M@Matrix.Translation((0,.44,-.22))@Matrix.Rotation(-.13,4,'X'); box(-.26,0,-.06,.26,.46,.05,'velours',bev=.045,seg=3,M=T)
    box(-.06,.34,-.085,.06,.355,-.065,'zwart',M=T)
    for s in (-1,1):
        for a,b in (((.22*s,.38,-.18),(.22*s,.01,-.22)),((.22*s,.38,.2),(.22*s,.01,.22)),((.22*s,.012,-.22),(.22*s,.012,.22))): staaf(M@Vector(a),M@Vector(b),.012,'zwart',4)
    c,s=math.cos(r),math.sin(r); 
    col(x-.23,.4,z-.23,x+.23,.5,z+.23,'stoel'); bx,bz=x-s*.27,z-c*.27; w=.24*abs(c)+.05; d=.24*abs(s)+.05; col(bx-w,.5,bz-d,bx+w,.9,bz+d,'rug')
for x in (4.95,5.85,6.75): stoel(x,-.8,0); stoel(x,.8,math.pi)
stoel(8.0,-.55,-2.0)
# lampen met plankje
def lamp(x0,x1,y,z=0):
    b=.13; r=.011
    for s in (-1,1):
        staaf((x0,y,z+s*b),(x1,y,z+s*b),r,'zwart',4); staaf((x0,y+.2,z+s*b),(x1,y+.2,z+s*b),r,'zwart',4); staaf((x0,y+.28,z+s*b),(x1,y+.28,z+s*b),r*.7,'zwart',4)
        for x in (x0,x0+.16,x1-.16,x1):
            staaf((x,y,z+s*b),(x,y+(.45 if x in (x0,x1) else .28),z+s*b),r,'zwart',4)
        for x in (x0,x1): staaf((x,y+.45,z+s*b),(x,H,z+s*b),.0015,'staal',3)
    for x in (x0,x1): 
        for h in (0,.2,.45): staaf((x,y+h,z-b),(x,y+h,z+b),r,'zwart',4)
    box(x0,y+.19,z-b,x1,y+.21,z+b,'zwart'); col(x0,y+.17,z-b-.02,x1,y+.215,z+b+.02,'lamp')
    for i in range(4):
        x=x0+(x1-x0)*(i+.5)/4; cyl(x,y+.11,z,y+.19,.02,'zwart',seg=10); draai([(0,y+.02),(.022,y+.03),(.03,y+.055),(.018,y+.09),(.012,y+.11)],x,z,'gloei',12); gloei.append((x,y+.05,z))
gloei=[]
lamp(2.4,3.8,1.62); lamp(5.2,6.6,1.55)
def sprieten(x,y,z,n,h,mat,r=.0025,sp=.5):
    for _ in range(n):
        a=random.uniform(0,6.28); p=Vector((x,y,z)); d=Vector((math.cos(a)*sp*random.random(),1,math.sin(a)*sp*random.random()))
        for k in range(4):
            q=p+d*h/4; staaf(p,q,r,mat,3); p=q; d=(d+Vector((random.uniform(-.7,.7),random.uniform(-.5,.1),random.uniform(-.7,.7)))*.7)
for x in (2.75,3.0): cyl(x,1.83,0,1.96,.055,'pot',.07); sprieten(x,1.95,0,26,.28,'groen')
# stellingkast
rx0,rx1,rz0,rz1=4.75,6.15,1.84,2.18
for x in (rx0,(rx0+rx1)/2-.2,(rx0+rx1)/2+.2,rx1):
    for z in (rz0,rz1): box(x-.011,0,z-.011,x+.011,1.86,z+.011,'zwart')
for y in (.3,.72,1.2,1.85): box(rx0,y-.015,rz0,rx1,y,rz1,'zwart',c='plank')
draai([(0,1.85),(.09,1.85),(.115,1.97),(.1,2.08),(.06,2.14),(.075,2.18)],5.85,2.0,'goud')
def roos(p,r,m):
    for _ in range(9):
        a=random.uniform(0,6.28); bol(p[0]+math.cos(a)*r*.55,p[1]+random.uniform(-.3,.6)*r,p[2]+math.sin(a)*r*.55,r*.55,m,1,(1,.75,1),.15)
def boeket(x,y,z,n,r,h):
    for i in range(n):
        a=random.uniform(0,6.28); e=random.uniform(.1,1.1); d=Vector((math.cos(a)*math.sin(e),math.cos(e),math.sin(a)*math.sin(e))); p=Vector((x,y,z))+Vector((d.x*r,d.y*h,d.z*r))*random.uniform(.5,1)
        staaf((x,y,z),p,.002,'groen',3)
        if i%6==0: roos(p,.036,'bloem')
        elif i%9==1: roos(p,.028,'room')
        else:
            for k in range(5): blad(p-d*.05*k,(random.uniform(-1,1),random.uniform(-.2,.6),random.uniform(-1,1)),.075,.055,random.choice(('groen','groen','groen2')))
boeket(5.85,2.16,2.0,34,.26,.34)
draai([(0,1.2),(.05,1.2),(.13,1.27),(.125,1.27),(.04,1.215),(0,1.215)],5.7,2.0,'room')
cyl(5.05,1.2,2.0,1.22,.09,'hout'); cyl(5.05,1.22,2.0,1.36,.03,'goud',seg=12)
for x in (5.2,5.38,5.62): 
    M=Matrix.Translation((x,.72,2.02))@Matrix.Rotation(.2,4,'X'); box(-.07,0,-.006,.07,.17,.006,'zwart',M=M); box(-.055,.015,-.008,.055,.155,-.0061,'room',M=M)
draai([(0,.3),(.07,.3),(.09,.36),(.03,.43),(.012,.5)],5.4,2.0,'zwart')
box(5.75,.72,1.92,6.0,.76,2.1,'wit'); box(5.77,.76,1.93,5.98,.79,2.09,'taupe')
box(3.45,1.0,2.165,4.55,2.1,2.199,'hout'); kunst((4.55,1.0,2.164),(-1.1,0,0),(0,1.1,0),0)
box(6.2,1.95,2.17,6.55,2.4,2.199,'zwart',bev=.02); kunst((6.53,2.02,2.168),(-.31,0,0),(0,.31,0),3)
# radiator, thermostaat
box(2.7,.12,-2.13,4.3,.72,-2.08,'wit',bev=.01)
for i in range(38): box(2.73+i*.041,.15,-2.08,2.75+i*.041,.69,-2.07,'wit')
box(2.68,.72,-2.17,4.32,.735,-2.07,'wit'); col(2.68,0,-2.2,4.32,.735,-2.05,'radiator')
box(4.4,1.45,-2.199,4.6,1.58,-2.17,'wit',bev=.01); box(4.43,1.47,-2.17,4.57,1.56,-2.168,'zwartglans'); box(4.66,1.46,-2.199,4.76,1.57,-2.175,'wit',bev=.01)
# wandborden en dressoir
for z,y,r in ((-2.75,1.95,.17),(-3.15,1.65,.09),(-2.85,1.42,.11),(-3.2,1.2,.13)):
    bm=bmesh.new(); bmesh.ops.create_circle(bm,cap_ends=True,segments=28,radius=r); L=bm.loops.layers.uv.new('a')
    for f in bm.faces:
        for l in f.loops: l[L].uv=(.25+l.vert.co.x/r*.2+(.5 if r>.12 else 0),.25+l.vert.co.y/r*.2)
    B.voeg(bm,'kunst',Matrix.Translation((5.535,y,z))@Matrix.Rotation(math.pi/2,4,'Y'),uvkeep=True)
    draai([(0,0),(r,0),(r+.012,.02),(r,.03)],0,0,'zwartglans',28,Matrix.Translation((5.502,y,z))@Matrix.Rotation(-math.pi/2,4,'Z'))
for x in (5.56,5.9):
    for z in (-3.35,-2.4): box(x-.012,0,z-.012,x+.012,.9,z+.012,'zwart')
for y in (.12,.5,.9): box(5.54,y-.02,-3.37,5.92,y,-2.38,'zwart',c='plank')
bol(5.72,.62,-2.65,.09,'zwart',3,(1,1.1,1))
for i,(m,d) in enumerate((('wit',.0),('taupe',.01),('room',.02))): box(5.6+d,.5+i*.035,-3.25+d,5.85-d,.532+i*.035,-3.0-d,m)
draai([(0,.12),(.08,.12),(.12,.25),(.06,.36),(.05,.4)],5.73,-2.9,'zwartglans')
draai([(0,.9),(.1,.9),(.15,1.0),(.15,1.14),(.11,1.24),(.12,1.25)],5.73,-3.12,'goud'); boeket(5.73,1.22,-3.12,40,.27,.33)
# tv
box(5.52,.12,-6.35,5.92,.42,-4.85,'zwart',bev=.01,c='tvkast'); box(5.68,.47,-6.2,5.71,1.22,-5.0,'zwartglans',bev=.004,seg=1); box(5.711,.485,-6.185,5.7125,1.205,-5.015,'scherm'); box(5.62,.42,-5.75,5.8,.47,-5.45,'zwart'); col(5.67,.42,-6.2,5.72,1.22,-5.0,'tv')
# schilderij en subwoofer
box(9.96,.8,-2.65,9.999,2.35,-1.75,'zwart'); kunst((9.959,.8,-2.65),(0,0,.9),(0,1.55,0),1)
cyl(9.6,0,-1.75,.38,.24,'zwartglans',seg=32,c='ding')
# bank
def kus(x0,y0,z0,x1,y1,z1,b=.06,mat='bank',c=None): box(x0,y0,z0,x1,y1,z1,mat,bev=b,seg=4,c=c)
box(6.8,.03,-6.5,9.72,.26,-5.5,'bank',bev=.02); box(8.72,.03,-5.5,9.72,.26,-3.0,'bank',bev=.02); box(7.6,.03,-3.98,8.72,.26,-3.0,'bank',bev=.02)
for x0,x1 in ((6.8,7.78),(7.78,8.74)): kus(x0,.24,-6.4,x1,.46,-5.48)
kus(8.74,.24,-6.4,9.6,.46,-5.48)
for z0,z1 in ((-5.48,-4.74),(-4.74,-4.0)): kus(8.7,.24,z0,9.6,.46,z1)
kus(7.58,.24,-4.0,9.6,.46,-2.98)
for x0,x1 in ((6.82,7.78),(7.78,8.74),(8.74,9.55)): kus(x0,.4,-6.62,x1,.86,-6.36,.07)
for z0,z1 in ((-6.35,-5.48),(-5.48,-4.74),(-4.74,-4.0),(-4.0,-3.0)): kus(9.52,.4,z0,9.78,.86,z1,.07)
col(6.8,0,-6.5,9.72,.45,-5.5,'bank'); col(8.72,0,-5.5,9.72,.45,-3.0,'bank'); col(7.6,0,-3.98,8.72,.45,-3.0,'bank'); col(6.82,.4,-6.62,9.55,.85,-6.38,'bank'); col(9.54,.4,-6.62,9.78,.85,-3.0,'bank')
def sierk(x,y,z,rx,ry,mat='bank',s=.42):
    M=Matrix.Translation((x,y,z))@Matrix.Rotation(ry,4,'Y')@Matrix.Rotation(rx,4,'X'); bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=20,v_segments=12,radius=1)
    for v in bm.verts:
        x_,y_,z_=v.co; k=max(abs(x_),abs(y_))/max(1e-6,math.hypot(x_,y_)); f=math.hypot(x_,y_)/max(abs(x_),abs(y_),1e-6) ; f=1+(f-1)*.75
        v.co=Vector((x_*f*s/2,y_*f*s/2,z_*.085))
    B.voeg(bm,mat,M,True)
sierk(7.35,.66,-6.26,-.25,.1,'rood'); sierk(7.08,.66,-6.3,-.2,.3); sierk(8.9,.64,-6.2,-.3,-.5); sierk(9.4,.64,-5.6,-.25,-1.4); sierk(9.38,.64,-4.3,-.3,-1.7); sierk(9.36,.64,-3.35,-.3,-1.5,'rood')
# plaid op de chaise
bm=bmesh.new(); bmesh.ops.create_grid(bm,x_segments=44,y_segments=26,size=.5)
for v in bm.verts:
    u,w=v.co.x,v.co.y; x=8.15+u*1.15; z=-3.42+w*1.02; y=.475+.022*abs(math.sin(u*38))+.012*math.sin(w*9+u*5)
    if z>-2.98: y-= (z+2.98)*2.2; z=-2.97+(z+2.98)*.25
    if x<7.6: y-=(7.6-x)*2.2; x=7.585-(7.6-x)*.1
    v.co=Vector((x,y,z))
bm.normal_update()
if sum(f.normal.y for f in bm.faces)<0: bmesh.ops.reverse_faces(bm,faces=bm.faces[:])
B.voeg(bm,'plaid',glad=True); col(7.6,.45,-3.93,8.72,.497,-2.98,'zacht')
# salontafel, kleed
box(6.35,.0,-5.35,8.6,.022,-3.35,'kleed',bev=.01)
for i in range(26):
    a=i*2.4; r=.1+.12*random.random(); staaf((7.45+r*math.cos(a),.02,-4.6+r*math.sin(a)),(7.45+.24*math.cos(a+1.1),.44,-4.6+.24*math.sin(a+1.1)),.035,'drijfhout',6,.022)
draai([(0,.44),(.42,.44),(.425,.445),(.42,.45),(0,.45)],7.45,-4.6,'glas',40); col(7.09,.4,-4.96,7.81,.45,-4.24,'glas'); col(7.28,0,-4.77,7.62,.4,-4.43,'ding')
cyl(7.42,.45,-4.62,.465,.14,'hout')
# kattenmand met plaid
draai([(0,.02),(.3,.02),(.34,.14),(.33,.22),(.28,.22),(.26,.12),(0,.1)],6.3,-6.2,'petrol',28); draai([(0,.13),(.22,.14),(.3,.2),(.34,.235),(.37,.2),(.375,.08)],6.3,-6.2,'plaid',36)
for i in range(9): a=i*.7; bol(6.3+.31*math.cos(a),.21,-6.2+.31*math.sin(a),.07,'plaid',2,(1.2,.6,1.2),.06)
for s0,s1,t0,t1 in ((-.32,-.24,-.32,.32),(.24,.32,-.32,.32),(-.32,.32,-.32,-.24)): col(6.3+s0,0,-6.2+t0,6.3+s1,.2,-6.2+t1,'mand')
col(6.06,0,-6.44,6.54,.12,-5.96,'mand')
# wand A: ronde prenten, plankje, vensterbank
for i,(x,y,r,m) in enumerate(((8.45,1.85,.2,'bloem'),(9.0,1.65,.14,'room'),(8.6,1.4,.17,'taupe'),(9.05,1.2,.11,'groen2'))):
    draai([(0,0),(r,0),(r,.008),(0,.008)],0,0,'wit',36,Matrix.Translation((x,y,-6.699))@Matrix.Rotation(math.pi/2,4,'X'))
    for k in range(7):
        a=1.57+(k-3)*.16; q=(x+math.cos(a)*r*.75,y-r*.7+math.sin(a)*r*(1.0+.1*(k%3)),-6.688); staaf((x+(k-3)*.008,y-r*.85,-6.688),q,.0015,'aarde',3); bol(*q,.016+.006*(k%2),m,1,(1,1,.2))
box(6.2,.95,-6.7,6.5,.97,-6.5,'zwart',c='plank'); bol(6.35,1.07,-6.6,.085,'zwart',3,(1,1.15,1))
cyl(7.05,.853,-6.62,.9,.07,'hout'); draai([(.05,.9),(.055,.92),(.055,1.08),(.03,1.13)],7.05,-6.62,'glas',16); draai([(0,.93),(.02,.95),(.022,.99),(0,1.03)],7.05,-6.62,'gloei',10)
box(6.95,.12,-6.66,7.95,.72,-6.62,'wit')
# bol lamp
cyl(7.45,2.71,-4.6,2.75,.07,'goud'); staaf((7.45,2.1,-4.6),(7.45,2.71,-4.6),.005,'zwart'); cyl(7.45,2.03,-4.6,2.13,.03,'goud'); draai([(0,1.86),(.03,1.88),(.035,1.92),(.018,1.98),(0,2.03)],7.45,-4.6,'gloei',14)
# palm
draai([(0,0),(.17,0),(.2,.3),(.17,.32),(.15,.28),(0,.27)],8.95,1.8,'aarde',24); col(8.8,0,1.65,9.1,.3,1.95,'pot')
for i in range(15):
    a=i*2.4; p=Vector((8.95,.28,1.8)); d=Vector((math.cos(a)*.35,1,math.sin(a)*.35)); L=random.uniform(.9,1.35)
    for k in range(9):
        q=p+d.normalized()*L/9; q.z=min(q.z,2.15); staaf(p,q,.005,'groen2',4)
        if k>2:
            for s in (-1,1): 
                e=Vector((-math.sin(a)*s,.1,math.cos(a)*s))+d.normalized()*.9; 
                if (q+e*.2).z<2.18: blad(q,e,.26,.022,random.choice(('groen','groen2')),.5)
        p=q; d+=Vector((math.cos(a)*.17,-.13,math.sin(a)*.17))
# cadeaus
for x,z,b,h,d,m,r in ((9.35,1.0,.3,.2,.24,'kraft',.2),(9.7,1.45,.34,.26,.26,'blauw',-.1),(9.35,1.5,.26,.14,.2,'rood',.5),(9.3,-.95,.32,.24,.3,'blauw',.3),(9.65,-1.2,.24,.17,.2,'kraft',-.4),(9.72,1.45,.2,.12,.18,'wit',.4),(9.15,.6,.22,.12,.18,'rood',-.3)):
    y=.26 if m=='wit' else 0; M=Matrix.Translation((x,y,z))@Matrix.Rotation(r,4,'Y'); box(-b/2,0,-d/2,b/2,h,d/2,m,M=M); s='wit' if m!='wit' else 'rood'
    box(-.015,-.0,-d/2-.002,.015,h+.002,d/2+.002,s,M=M); box(-b/2-.002,0,-.015,b/2+.002,h+.002,.015,s,M=M)
    for t in (-.5,.5): blad(M@Vector((0,h,0)),(M.to_3x3()@Vector((t*2,.8,.6))),.09,.05,s,-.2)
    k=.85; col(x-b/2*k,y,z-d/2*k,x+b/2*k,y+h,z+d/2*k,'cadeau')
# de kerstboom zelf is los en wordt door de game gemaakt (hij kan omvallen)

# ---------- objecten, lichtkaart
O=[schil.klaar(),meub.klaar()]
json.dump(bots,open(os.path.join(UIT,'botsing.json'),'w'),separators=(',',':'))
print('driehoeken',[sum(len(p.vertices)-2 for p in o.data.polygons) for o in O],'botsblokken',len(bots))
def licht(p,kleur,w,r=.03,soort='POINT'):
    l=bpy.data.lights.new('l',soort); l.color=kleur; l.energy=w; l.shadow_soft_size=r; o=bpy.data.objects.new('l',l); o.location=G2B@Vector(p); bpy.context.scene.collection.objects.link(o); return o
warm=(1,.72,.45)
for p in gloei: licht((p[0],p[1]-.0,p[2]),warm,9,.03)
licht((7.45,1.93,-4.6),warm,42,.1); licht((7.05,1.0,-6.52),warm,5,.04)
for y,r in ((.5,.75),(1.0,.55),(1.5,.35),(2.0,.15)):
    for i in range(5): a=i*1.257+y; licht((10.1+r*math.cos(a)-.05,y,r*math.sin(a)),(1,.8,.42),2.4,.12)
licht((10.4,2.6,0),(1,.85,.5),10,.06)
for x,z in ((1.2,0),(3,0),(8.6,0),(7.6,-4.6)): licht((x,2.45,z),(1,.84,.68),13,.4)
S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=SPP; S.cycles.use_denoising=False; S.cycles.max_bounces=5; S.cycles.diffuse_bounces=4; S.cycles.caustics_reflective=False; S.cycles.caustics_refractive=False
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.03,.045,.09,1); w.node_tree.nodes['Background'].inputs[1].default_value=1
import numpy as np
for o in O:
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    uv=o.data.uv_layers.new(name='LM'); o.data.uv_layers.active=uv
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.0028,area_weight=.0,scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
    img=bpy.data.images.new('LM_'+o.name,LM,LM,float_buffer=True,alpha=False)
    for m in mats.values():
        n=m.node_tree.nodes.get('BAK') or m.node_tree.nodes.new('ShaderNodeTexImage'); n.name='BAK'; n.image=img; m.node_tree.nodes.active=n
    S.render.bake.use_pass_direct=True; S.render.bake.use_pass_indirect=True; S.render.bake.use_pass_color=False; S.render.bake.margin=4
    bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=4)
    a=np.empty(LM*LM*4,dtype=np.float32); img.pixels.foreach_get(a); np.save(os.path.join(WERK,'lm_'+o.name+'.npy'),a.reshape(LM,LM,4)[::-1,:,:3]); print(o.name,'licht',a.reshape(-1,4)[:,:3].mean(0),np.percentile(a.reshape(-1,4)[:,0],[50,95,99.5]))
for m in mats.values(): m.node_tree.nodes.remove(m.node_tree.nodes['BAK'])
for o in O: o.data.uv_layers.active_index=0; o.data.uv_layers[0].active_render=True
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in O]
bpy.ops.export_scene.gltf(filepath=os.path.join(UIT,'kamer.glb'),use_selection=True,export_format='GLB',export_yup=True,export_image_format='JPEG',export_jpeg_quality=85,export_normals=True,export_lights=False)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WERK,'kamer.blend')); print('klaar')
