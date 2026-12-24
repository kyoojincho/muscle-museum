# The logo as a 3D scene. Needs Blender as a Python module (pip install bpy). The colours are in settings.json.
#   python3 src/logo/scene.py logo 1024 64 src/icon.png
#   python3 src/logo/scene.py round 512 64 src/icon-round.png     (smaller M: Android cuts the picture into its own shape)
#   python3 src/logo/sizes.py
import bpy,bmesh,math,os,sys,time
from mathutils import Vector
import json
P=json.loads(sys.argv[1]) if sys.argv[1][0]=='{' else json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'settings.json')))[sys.argv[1]]
size,spp,out=int(sys.argv[2]),int(sys.argv[3]),os.path.abspath(sys.argv[4])
crop=[float(v) for v in sys.argv[5].split(',')] if len(sys.argv)>5 else None

t0=time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene;C=S.collection
def lin(h):
    h=h.lstrip('#');v=[int(h[i:i+2],16)/255 for i in(0,2,4)]
    return tuple(c/12.92 if c<=.04045 else((c+.055)/1.055)**2.4 for c in v)+(1,)
def mat(name,col,rough=.4,metal=0,coat=0,coat_rough=.08,spec=.5,bump=0,scale=60,aniso=0):
    m=bpy.data.materials.new(name)
    if not m.node_tree:m.use_nodes=True
    n=m.node_tree.nodes;b=next(x for x in n if x.type=='BSDF_PRINCIPLED');i=b.inputs
    i['Base Color'].default_value=lin(col);i['Roughness'].default_value=rough;i['Metallic'].default_value=metal;i['Coat Weight'].default_value=coat;i['Coat Roughness'].default_value=coat_rough;i['Specular IOR Level'].default_value=spec
    if bump:
        x=n.new('ShaderNodeTexNoise');x.inputs['Scale'].default_value=scale;x.inputs['Detail'].default_value=3;u=n.new('ShaderNodeBump');u.inputs['Strength'].default_value=bump;u.inputs['Distance'].default_value=.01
        m.node_tree.links.new(x.outputs['Fac'],u.inputs['Height']);m.node_tree.links.new(u.outputs['Normal'],i['Normal'])
    return m
def obj(name,me,m,loc=(0,0,0),smooth=False):
    o=bpy.data.objects.new(name,me);C.objects.link(o);o.location=loc;me.materials.append(m)
    if smooth:
        for p in me.polygons:p.use_smooth=True
    return o
def bevel(o,w,seg=4,angle=30):
    b=o.modifiers.new('b','BEVEL');b.width=w;b.segments=seg;b.limit_method='ANGLE';b.angle_limit=math.radians(angle);b.harden_normals=True
    for p in o.data.polygons:p.use_smooth=True
def prism(name,rings,n,turn,m,loc,bev): # rings of (radius, z): a six-sided head with sloping ends
    bm=bmesh.new();R=[[bm.verts.new((r*math.sin(turn+2*math.pi*k/n),-r*math.cos(turn+2*math.pi*k/n),z)) for k in range(n)] for r,z in rings]
    for a,b in zip(R,R[1:]):
        for k in range(n):bm.faces.new((a[k],a[(k+1)%n],b[(k+1)%n],b[k]))
    bm.faces.new(list(reversed(R[0])));bm.faces.new(R[-1]);bm.normal_update()
    me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free();o=obj(name,me,m,loc);bevel(o,bev);return o
def lathe(name,prof,m,loc,n=160,bev=0): # (radius, z) turned round the upright axis
    bm=bmesh.new();R=[[bm.verts.new((r*math.sin(2*math.pi*k/n),-r*math.cos(2*math.pi*k/n),z)) for k in range(n)] for r,z in prof]
    for a,b in zip(R,R[1:]):
        for k in range(n):bm.faces.new((a[k],a[(k+1)%n],b[(k+1)%n],b[k]))
    bm.faces.new(list(reversed(R[0])));bm.faces.new(R[-1]);bm.normal_update()
    me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free();o=obj(name,me,m,loc)
    if bev:bevel(o,bev,5,25)
    else:
        for p in me.polygons:p.use_smooth=True
    return o
GRIP={}
def grip(name,r,h,m,loc,bulge=.09,nu=15,depth=.045): # steel handle with a real cut diamond pattern in the middle
    import numpy as np
    key=(r,h)
    if key not in GRIP:
        A,Z=nu*18,int(h*110);z=np.linspace(-h/2,h/2,Z+1)[:,None];a=(2*np.pi*np.arange(A)/A)[None,:]
        t=np.abs(z)/(h/2);rr=r*(1+bulge*np.cos(np.minimum(1,t)*np.pi/2)**2);w=np.clip((.66-t)/.03,0,1)
        u=a/(2*np.pi)*nu;v=z/(2*np.pi*r)*nu*.8;d=np.maximum(np.abs(((u+v)%1)-.5),np.abs(((u-v)%1)-.5))*2
        q=rr-depth*w*np.maximum(0,d-.42)/.58-.02*((t>.66)&(t<.685));V=np.stack([q*np.sin(a),-q*np.cos(a),np.broadcast_to(z,q.shape)],-1).reshape(-1,3)
        j,k=np.meshgrid(np.arange(Z),np.arange(A),indexing='ij');k2=(k+1)%A;F=np.stack([j*A+k,j*A+k2,(j+1)*A+k2,(j+1)*A+k],-1).reshape(-1,4)
        me=bpy.data.meshes.new(name);me.from_pydata(V.tolist(),[],F.tolist());me.materials.append(m)
        for p in me.polygons:p.use_smooth=True
        GRIP[key]=me
    o=bpy.data.objects.new(name,GRIP[key]);C.objects.link(o);o.location=loc;return o
def vee(m,ax,ay,by,t,y0,depth,ridge=0,bev=.05): # the V, seen from the front
    dx,dy=0-ax,by-ay;L=math.hypot(dx,dy);u,v=dx/L,dy/L;k=t/abs(u);n=(-v*t,u*t)
    A,B=(ax,ay),(0,by);inL=(A[0]+n[0],A[1]+n[1]);outL=(A[0]-n[0],A[1]-n[1])
    front=[inL,(0,by+k),(-inL[0],inL[1]),(-outL[0],outL[1]),(0,by-k),outL]
    bm=bmesh.new()
    if ridge:
        f=[bm.verts.new((x,y0,z)) for x,z in front];b=[bm.verts.new((x,y0+depth,z)) for x,z in front];c=[bm.verts.new((x,y0-ridge,z)) for x,z in((ax,ay),(0,by),(-ax,ay))]
        for q in((f[0],f[1],c[1],c[0]),(c[0],c[1],f[4],f[5]),(f[1],f[2],c[2],c[1]),(c[1],c[2],f[3],f[4])):bm.faces.new(q)
        for i in range(6):
            j=(i+1)%6
            if(i,j)in((2,3),(5,0)):bm.faces.new((f[i],c[2] if i==2 else c[0],f[j],b[j],b[i]))
            else:bm.faces.new((f[i],f[j],b[j],b[i]))
        bm.faces.new(b)
    else:
        f=[bm.verts.new((x,y0,z)) for x,z in front];b=[bm.verts.new((x,y0+depth,z)) for x,z in front];bm.faces.new(f);bm.faces.new(list(reversed(b)))
        for i in range(6):bm.faces.new((f[i],b[i],b[(i+1)%6],f[(i+1)%6]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);me=bpy.data.meshes.new('v');bm.to_mesh(me);bm.free();o=obj('v',me,m);bevel(o,bev,5,20);return o
def light(kind,loc,aim,power,col,sx,sy=None,spread=180):
    d=bpy.data.lights.new('l','AREA');d.energy=power;d.color=lin(col)[:3];d.shape='RECTANGLE';d.size=sx;d.size_y=sy or sx;d.spread=math.radians(spread);o=bpy.data.objects.new('l',d);C.objects.link(o);o.location=loc;o.rotation_euler=(Vector(aim)-Vector(loc)).to_track_quat('-Z','Y').to_euler();o.visible_camera=False;return o

def glow(m,col,k):
    b=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED').inputs;b['Emission Color'].default_value=lin(col);b['Emission Strength'].default_value=k;return m
def box(name,x0,x1,y0,y1,z0,z1,m,bev=.05):
    bm=bmesh.new();v=[bm.verts.new((x,y,z)) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)]
    for q in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)):bm.faces.new([v[i] for i in q])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free();o=obj(name,me,m)
    if bev:bevel(o,bev,4,30)
    return o

def glow(m,col,k):
    b=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED').inputs;b['Emission Color'].default_value=lin(col);b['Emission Strength'].default_value=k;return m
g=P.get
steel=glow(mat('steel',g('hcol','#f6f8fc'),g('hrough',.22),g('hmetal',1)),'#dfe9ff',g('hglow',0));steel2=mat('steel2',g('trim','#e3e8ef'),g('trough',.22),g('tmetal',1));seamm=mat('seam',g('seamcol','#e3e8ef'),g('seamrough',.22),g('seammetal',1));dark=mat('dark','#04070d',.6)
black=mat('black',g('head','#0f1218'),g('brough',.38),0,g('bcoat',.45),.2,.5,.12,140)
if g('headglow'):glow(black,g('head','#0f1218'),g('headglow'))
band=glow(mat('band',g('band','#0a80ff'),g('bandrough',.3),0,g('bandcoat',.5)),g('band','#0a78ff'),g('bandglow',.16))
VM={'yellow':lambda:glow(mat('v','#ffb01a',.36,0,.4,.16),'#ffd030',.32),
 'white':lambda:glow(mat('v','#f3f6fb',.34,0,.4,.16),'#dfeaff',.16),
 'steel':lambda:mat('v','#eef2f7',.24,1),
 'satin':lambda:glow(mat('v','#f4f7fb',.38,.75,0),'#e6eeff',g('vglow',.14)),
 'pearl':lambda:glow(mat('v',g('vcol','#e3e9f2'),g('vrough',.34),g('vmet',0),g('vcoat',.35),.2),'#eef3fb',g('vglow',.06)),
 'ice':lambda:glow(mat('v','#63c6ff',.34,0,.4,.16),'#63c6ff',.22),
 'blue':lambda:glow(mat('v','#0a80ff',.34,0,.45,.14),'#0a78ff',.22),
 'orange':lambda:glow(mat('v','#ff6a1a',.36,0,.4,.16),'#ff7a2a',.30),
 'gold':lambda:mat('v','#ffc545',.26,1),
 'black':lambda:mat('v','#12151b',.42,0,.25,.25)}
vm=VM[g('v','yellow')]()
X=g('x',2.62);HR=g('hr',.52)
def roundbell(x):
    for s in(1,-1):
        z=2.70*s;lathe('head',[(1.08,-1.08),(1.25,-1.0),(1.30,-.86),(1.30,.86),(1.25,1.0),(1.08,1.08)],black,(x,0,z),bev=.04)
        lathe('band',[(1.335,-.27),(1.335,.27)],band,(x,0,z),bev=.035);lathe('cap',[(.78,-.10),(.78,.10)],glow(mat('cap',g('cap'),g('brough',.38),0,g('bcoat',.45),.2),g('cap'),g('headglow',0)) if g('cap') else steel2,(x,0,z+1.12*s),bev=.045);lathe('ring',[(.72,-.09),(.72,.09)],steel2,(x,0,(2.70-1.15)*s),bev=.035)
        for q in(-.66,.66):
            if g('seams',1):lathe('seam',[(g('seamr',1.318),-g('seamh',.035)),(g('seamr',1.318),g('seamh',.035))],seamm,(x,0,z+q))
    grip('grip',HR,3.3,steel,(x,0,0),depth=g('knurl',.045))
for x in(-X,X):roundbell(x)
def tube(m,ax,ay,by,r,y): # the V as a round bar, its two halves joined in a clean point
    for sg in(-1,1):
        A=Vector((sg*ax,y,ay));B=Vector((0,y,by));d=(B-A);E=A+d*1.5;q=d.to_track_quat('Z','Y');bm=bmesh.new();N=96;R=[]
        for c in(A,E):R.append([bm.verts.new(c+q@Vector((r*math.cos(2*math.pi*k/N),r*math.sin(2*math.pi*k/N),0))) for k in range(N)])
        for k in range(N):bm.faces.new((R[0][k],R[0][(k+1)%N],R[1][(k+1)%N],R[1][k]))
        bm.faces.new(list(reversed(R[0])));bm.faces.new(R[1]);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
        bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,0),plane_no=(-sg,0,0),clear_outer=True)
        me=bpy.data.meshes.new('tube');bm.to_mesh(me);bm.free();obj('tube',me,m,smooth=True)
t=g('t',.64)
if g('shape')=='tube':tube(vm,X-.27,g('ay',3.05),g('by',-1.75),g('tr',.56),.42)
else:vee(vm,-(X-.27),g('ay',3.05),g('by',-1.35),t,.1,.5,g('ridge',.42),.03)
# the backdrop: light in the middle, deeper at the edges
bm=bmesh.new()
for x,z in((-30,-30),(30,-30),(30,30),(-30,30)):bm.verts.new((x,0,z))
bm.verts.ensure_lookup_table();bm.faces.new(bm.verts);me=bpy.data.meshes.new('wall');bm.to_mesh(me);bm.free()
w=mat('wall','#000000',.7,0,0,.2,.08);n=w.node_tree.nodes;L=w.node_tree.links;pb=next(x for x in n if x.type=='BSDF_PRINCIPLED')
tc=n.new('ShaderNodeTexCoord');ln=n.new('ShaderNodeVectorMath');ln.operation='LENGTH';mp=n.new('ShaderNodeMapping');mp.inputs['Location'].default_value=(0,0,-g('cy',.8));L.new(tc.outputs['Object'],mp.inputs['Vector']);L.new(mp.outputs['Vector'],ln.inputs[0])
mr=n.new('ShaderNodeMapRange');mr.inputs['From Max'].default_value=g('spread',7.2);mr.interpolation_type='SMOOTHSTEP';L.new(ln.outputs['Value'],mr.inputs['Value'])
cr=n.new('ShaderNodeValToRGB');cr.color_ramp.elements[0].color=lin(g('mid','#0c6bff'));cr.color_ramp.elements[1].color=lin(g('edge','#06278c'));L.new(mr.outputs['Result'],cr.inputs['Fac']);L.new(cr.outputs['Color'],pb.inputs['Base Color'])
if g('wglow',0):L.new(cr.outputs['Color'],pb.inputs['Emission Color']);pb.inputs['Emission Strength'].default_value=g('wglow')
o=obj('wall',me,w,(0,1.75,0))
k=g('k',1.0)
so=g('soft',1.0);light('A',(-6.5,-9.5,8.5),(0,0,.5),1900*k,'#ffffff',6.5*so,6.5*so);light('A',(8,-8,1),(0,0,0),520*k*g('side',1),g('sidecol','#b9d3ff'),3.5*so,9);light('A',(0,-3.5,10),(0,0,1),950*k*g('top',1),g('topcol','#e6efff'),9,2*so);light('A',(-8,-6.5,0),(0,0,0),320*k*g('edgelight',1),'#ffffff',1.2*so,9)
if g('rim',0): # blue light from behind on both outer edges
    for sg in(-1,1):light('A',(sg*8.2,1.2,0),(sg*2.6,-.6,0),g('rim'),g('rimcol','#2f86ff'),1.0,9)
W=bpy.data.worlds.new('w');S.world=W
if not W.node_tree:W.use_nodes=True
bgn=next(x for x in W.node_tree.nodes if x.type=='BACKGROUND');bgn.inputs[0].default_value=lin(g('sky','#5f7398'));bgn.inputs[1].default_value=.6
cam=bpy.data.cameras.new('c');cam.type='PERSP';cam.lens=g('lens',107);cam.sensor_width=36;co=bpy.data.objects.new('c',cam);C.objects.link(co);co.location=(0,-30,g('camz',3.0));co.rotation_euler=(Vector((0,0,0))-co.location).to_track_quat('-Z','Y').to_euler();S.camera=co
S.render.engine='CYCLES';S.render.threads_mode='FIXED';S.render.threads=g('threads',4);S.cycles.device='CPU';S.cycles.samples=spp;S.cycles.use_denoising=True;S.cycles.denoiser='OPENIMAGEDENOISE';S.cycles.max_bounces=5;S.cycles.caustics_reflective=False;S.cycles.caustics_refractive=False;S.cycles.use_adaptive_sampling=True;S.cycles.adaptive_threshold=.03 if size<700 else .012
S.render.resolution_x=S.render.resolution_y=size;S.render.image_settings.file_format='PNG';S.render.filepath=out
if crop:S.render.use_border=S.render.use_crop_to_border=True;S.render.border_min_x,S.render.border_max_x,S.render.border_min_y,S.render.border_max_y=crop
S.view_settings.view_transform='Standard';S.view_settings.exposure=g('exp',-.12)
t1=time.time();bpy.ops.render.render(write_still=True);print('done',out.split('/')[-1],'built in',round(t1-t0,1),'s, drawn in',round(time.time()-t1,1),'s')
