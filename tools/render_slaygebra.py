# Draws the Slaygebra product pictures. Needs Python 3.11 with: pip install bpy==4.5.18 pillow
# python tools/render_slaygebra.py hero 1800 1080 48 _f     (name, width, height, samples, file ending)
# Names: hero, fractions, equations, geometry, pi, and each topic with -gel for the small round picture.
import bpy,math,sys,os
from mathutils import Vector
from PIL import Image,ImageDraw,ImageFont
D=os.path.abspath('renders')+'/'  # needs renders/f.ttf: Hanken Grotesk, variable weight, from Google Fonts
which=sys.argv[1]; solo=which.endswith('-gel'); out=which; which=which.replace('-gel',''); W,H=int(sys.argv[2]),int(sys.argv[3]); N=int(sys.argv[4])
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=N; sc.cycles.use_denoising=True
sc.cycles.max_bounces=10; sc.cycles.transmission_bounces=10; sc.cycles.caustics_refractive=False;sc.cycles.caustics_reflective=False
sc.render.resolution_x,sc.render.resolution_y=W,H; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
def srgb(h): 
    v=[int(h[i:i+2],16)/255 for i in (1,3,5)]; return tuple(c/12.92 if c<.04045 else ((c+.055)/1.055)**2.4 for c in v)+(1,)
def mat(name,col,rough=.4,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=srgb(col); b.inputs['Roughness'].default_value=rough
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m
def label(sym):
    im=Image.new('RGBA',(1024,2048),(40,36,35,0)); d=ImageDraw.Draw(im)
    f=ImageFont.truetype(D+'f.ttf',118); f.set_variation_by_axes([500]); g=ImageFont.truetype(D+'f.ttf',46); g.set_variation_by_axes([500])
    d.text((512,980),'slaygebra',font=f,fill=(40,36,35,255),anchor='mm'); d.text((512,1090),sym,font=g,fill=(40,36,35,255),anchor='mm')
    p=D+sym+'.png'; im.save(p); return bpy.data.images.load(p)
def smooth(o):
    for p in o.data.polygons: p.use_smooth=True
def tube(sym,col,cap,loc=(0,0,0),rot=(0,0,0),s=1):
    # stands on its cap, crimp on top, front faces -Y. total height ~3.5
    n=96; rings=[]; V=[];Fc=[]
    prof=[(0,.30,.30),(.02,.40,.40),(.06,.47,.47),(.14,.505,.505)]
    for i in range(1,41):
        t=i/40; prof.append((.14+2.36*t, .505+.115*t**1.3, .505*(1-t**1.55)+.035))
    z=2.5
    prof+= [(z+.02,.622,.036),(z+.30,.622,.036),(z+.312,.618,.03),(z+.312,0.001,.001)]
    for (zz,a,b) in prof:
        t=min(max((zz-.14)/2.36,0),1); e=2+0*t
        for j in range(n):
            th=2*math.pi*j/n; V.append((a*math.cos(th),b*math.sin(th),zz+.62))
    for i in range(len(prof)-1):
        for j in range(n): Fc.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    me=bpy.data.meshes.new('t'); me.from_pydata(V,[],Fc); o=bpy.data.objects.new('t',me); sc.collection.objects.link(o); smooth(o)
    m=mat('tb'+sym,col,.36,Coat_Weight=.25,Coat_Roughness=.2,Subsurface_Weight=.12,Subsurface_Scale=.12); nt=m.node_tree; b=nt.nodes['Principled BSDF']
    tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeSeparateXYZ'); cb=nt.nodes.new('ShaderNodeCombineXYZ')
    def math_(op,x,y=0,c=None):
        q=nt.nodes.new('ShaderNodeMath'); q.operation=op; nt.links.new(x,q.inputs[0]); q.inputs[1].default_value=y
        if c is not None:q.inputs[2].default_value=c
        return q.outputs[0]
    nt.links.new(tc.outputs['Object'],mp.inputs[0])
    nt.links.new(math_('MULTIPLY_ADD',mp.outputs[0],1/1.3,.5),cb.inputs[0]); nt.links.new(math_('MULTIPLY_ADD',mp.outputs[2],1/2.6,-.27),cb.inputs[1])
    tx=nt.nodes.new('ShaderNodeTexImage'); tx.image=label(sym); tx.extension='CLIP'; nt.links.new(cb.outputs[0],tx.inputs[0])
    front=math_('LESS_THAN',mp.outputs[1],0); mu=nt.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; nt.links.new(front,mu.inputs[0]); nt.links.new(tx.outputs['Alpha'],mu.inputs[1])
    mx=nt.nodes.new('ShaderNodeMixRGB'); nt.links.new(mu.outputs[0],mx.inputs[0]); mx.inputs[1].default_value=srgb(col); mx.inputs[2].default_value=srgb('#2a2524'); nt.links.new(mx.outputs[0],b.inputs['Base Color'])
    # fine ribs on the crimp
    wv=nt.nodes.new('ShaderNodeMath'); wv.operation='SINE'; nt.links.new(math_('MULTIPLY',mp.outputs[2],150),wv.inputs[0])
    gt=math_('GREATER_THAN',mp.outputs[2],3.14); m2=nt.nodes.new('ShaderNodeMath'); m2.operation='MULTIPLY'; nt.links.new(wv.outputs[0],m2.inputs[0]); nt.links.new(gt,m2.inputs[1])
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.5; bp.inputs['Distance'].default_value=.012; nt.links.new(m2.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
    me.materials.append(m)
    bpy.ops.mesh.primitive_cylinder_add(vertices=128,radius=.44,depth=.6,location=(0,0,.3)); c=bpy.context.object
    bv=c.modifiers.new('b','BEVEL'); bv.width=.06; bv.segments=6; bv.limit_method='ANGLE'; smooth(c); c.data.materials.append(mat('cap'+sym,cap,.3,Coat_Weight=.4,Coat_Roughness=.12))
    e=bpy.data.objects.new('e',None); sc.collection.objects.link(e); o.parent=e; c.parent=e
    e.location=loc; e.rotation_euler=rot; e.scale=(s,s,s); return e
def gel(strokes,col,loc,s=1,rad=.2,rotz=0):
    # strokes in the XY plane, squeezed onto the floor, then fused and softened
    obs=[]
    for st in strokes:
        cu=bpy.data.curves.new('c','CURVE'); cu.dimensions='3D'; cu.bevel_depth=rad; cu.bevel_resolution=10; cu.use_fill_caps=True; cu.resolution_u=24
        closed=st[0]=='o'; pts=st[1:] if closed else st
        sp=cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1); sp.use_cyclic_u=closed
        for i,(bpnt,p) in enumerate(zip(sp.bezier_points,pts)):
            bpnt.co=(p[0],p[1],rad*.8); bpnt.radius=p[2] if len(p)>2 else 1; bpnt.handle_left_type=bpnt.handle_right_type='AUTO'
        o=bpy.data.objects.new('g',cu); sc.collection.objects.link(o); obs.append(o)
        if not closed:
            for p in (pts[0],pts[-1]):
                r=rad*(p[2] if len(p)>2 else 1); bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=(p[0],p[1],rad*.8),segments=48,ring_count=24); obs.append(bpy.context.object)
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active=obs[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); g=bpy.context.object
    r=g.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=.018; r.use_smooth_shade=True
    sm=g.modifiers.new('s','SMOOTH'); sm.factor=.5; sm.iterations=40
    tx=bpy.data.textures.new('n','CLOUDS'); tx.noise_scale=.55; dm=g.modifiers.new('d','DISPLACE'); dm.texture=tx; dm.strength=.06; dm.mid_level=.5; dm.texture_coords='GLOBAL'
    g.location=loc; g.scale=(s,s,s*.75); g.rotation_euler[2]=rotz
    m=mat('gel',col,.02,Transmission_Weight=1,IOR=1.36); nt=m.node_tree; nn=nt.nodes; out=nn['Material Output']
    lp=nn.new('ShaderNodeLightPath'); mx=nn.new('ShaderNodeMath'); mx.operation='MAXIMUM'; nt.links.new(lp.outputs['Is Shadow Ray'],mx.inputs[0]); nt.links.new(lp.outputs['Is Diffuse Ray'],mx.inputs[1])
    tr=nn.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=srgb(col); ms=nn.new('ShaderNodeMixShader'); nt.links.new(mx.outputs[0],ms.inputs[0]); nt.links.new(nn['Principled BSDF'].outputs[0],ms.inputs[1]); nt.links.new(tr.outputs[0],ms.inputs[2]); nt.links.new(ms.outputs[0],out.inputs['Surface'])
    g.data.materials.clear(); g.data.materials.append(m); return g
BG='#dcd7d2'
pf=[(-40,0)]+[(6+5*math.sin(a*math.pi/40),5-5*math.cos(a*math.pi/40)) for a in range(21)]+[(11,40)]
me=bpy.data.meshes.new('f'); me.from_pydata([(x,y,z) for y,z in pf for x in(-60,60)],[],[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(pf)-1)]); fo=bpy.data.objects.new('f',me); sc.collection.objects.link(fo); smooth(fo); me.materials.append(mat('floor',BG,.8))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.93,.91,.89,1); w.node_tree.nodes['Background'].inputs[1].default_value=.62
def area(loc,to,size,power,sy=None):
    l=bpy.data.lights.new('l','AREA'); l.energy=power; l.size=size
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
def cam(loc,to,lens):
    c=bpy.data.cameras.new('c'); c.lens=lens; o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.camera=o; return c
C={'fractions':('#d9d0c7','#cbc0b6','#f6dccb'),'equations':('#dccac6','#cdb8b4','#f4d0d0'),'geometry':('#b9aca3','#a89a91','#dfc3b1'),'pi':('#c9c8ca','#b7b6b9','#ead0da')}
SY={'fractions':[[(-.75,-1.0),(0,0),(.75,1.0,.9)],['o',(-.62,.98),(-.98,.62),(-.62,.26),(-.26,.62)],['o',(.62,-.26),(.26,-.62),(.62,-.98),(.98,-.62)]],
 'equations':[[(-.85,.95),(-.1,.1),(.85,-.95,.85)],[(.85,1.0),(.05,.0),(-.85,-.95,.8)]],
 'geometry':[[(-1.05,-.8),(0,1.0),(0.02,1.0)],[(0,1.0),(1.05,-.8),(1.05,-.82)],[(1.05,-.8),(0,-.86),(-1.05,-.8)]],
 'pi':[[(-1.05,.55,.8),(-.7,.85),(0,.78),(1.05,.88,.8)],[(-.42,.8),(-.45,.0),(-.75,-.95,.85)],[(.42,.8),(.42,-.2),(.6,-.88),(.98,-.8,.75)]]}
if which=='hero':
    for i,(k,x,y,r) in enumerate([('fractions',-2.35,.25,.12),('equations',-.8,-.35,-.06),('geometry',.78,.2,.08),('pi',2.3,-.3,-.12)]):
        a,b,c=C[k]; tube(k,a,b,(x,y,0),(0,0,r))
    area((-6,-3,7),(0,0,1.4),3,620,6); area((6,-5,5),(0,0,1.5),1.2,170,6); area((0,6,8),(0,0,1),5,260)
    cam((0,-15,2.9),(0,0,2.55),56) if W>H else cam((0,-15,2.9),(0,0,3.35),66)
else:
    a,b,c=C[which]
    tube(which,a,b,(1.35,1.75,.5),(math.radians(-90),0,math.radians(0))) if False else None
    e=tube(which,a,b,(0,0,0),(0,0,0),1.1); e.rotation_euler=(math.radians(-90),0,math.radians(14)); 
    # lying on its back: front (-Y) now faces up
    e.location=(1.75,-2.0,.46)
    strokes=[[p if p=='o' else p for p in s] for s in SY[which]]
    gel(strokes,c,(0,0,0) if solo else (-1.35,.0,0),1.3,.17,.05)
    area((-5,5,6),(0,0,0),2.2,680,5); area((6,2,5),(0,0,0),1,120,5)
    cam((0,-2.2,11.5),(0,0,0.1),105 if solo else 62)
    if solo: e.location=(30,0,0)
sc.render.image_settings.file_format='PNG'; sc.render.filepath=D+out+sys.argv[5]+'.png'; bpy.ops.render.render(write_still=True)
