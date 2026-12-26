# One art kit for every drawn game: the same light, the same materials, the same rounded toy shapes (Blender, Cycles)
import bpy,bmesh,math,random,sys
from mathutils import Vector,Matrix
C=bpy.context
def srgb(h):
    h=h.lstrip('#');v=[int(h[i:i+2],16)/255 for i in (0,2,4)];return tuple((c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4) for c in v)+(1,)
def reset(w,h,samples=48,transparent=False):
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=samples;s.cycles.use_denoising=True;s.cycles.max_bounces=5
    s.render.resolution_x=w;s.render.resolution_y=h;s.render.film_transparent=transparent;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA' if transparent else 'RGB'
    try:s.view_settings.view_transform='Khronos PBR Neutral'
    except Exception:s.view_settings.view_transform='Standard'
    wd=bpy.data.worlds.new('w');s.world=wd;wd.use_nodes=True;bg=wd.node_tree.nodes['Background'];bg.inputs[0].default_value=(.75,.87,1,1);bg.inputs[1].default_value=.75;return s
def mat(name,col,rough=.45,coat=0,noise=None,bump=0,scale=20,stretch=(1,1,1),metal=0,sss=0):
    """noise: a second colour mixed in; bump: how deep the surface texture is"""
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree;b=n.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=srgb(col);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    if coat:b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.08
    if sss:b.inputs['Subsurface Weight'].default_value=sss
    if noise or bump:
        tc=n.nodes.new('ShaderNodeTexCoord');mp=n.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=stretch;nz=n.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=scale;nz.inputs['Detail'].default_value=6
        n.links.new(tc.outputs['Object'],mp.inputs[0]);n.links.new(mp.outputs[0],nz.inputs['Vector'])
        if noise:
            r=n.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.36;r.color_ramp.elements[1].position=.64;r.color_ramp.elements[0].color=srgb(col);r.color_ramp.elements[1].color=srgb(noise);n.links.new(nz.outputs[0],r.inputs[0]);n.links.new(r.outputs[0],b.inputs['Base Color'])
        if bump:
            bp=n.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=bump;bp.inputs['Distance'].default_value=.3;n.links.new(nz.outputs[0],bp.inputs['Height']);n.links.new(bp.outputs[0],b.inputs['Normal'])
    return m
def add(o,m=None,smooth=True):
    if m:o.data.materials.clear();o.data.materials.append(m)
    if smooth:
        for p in o.data.polygons:p.use_smooth=True
    return o
def box(x0,y0,z0,x1,y1,z1,m,r=.5,seg=4):
    bpy.ops.mesh.primitive_cube_add(size=1,location=((x0+x1)/2,(y0+y1)/2,(z0+z1)/2));o=bpy.context.object;o.scale=(x1-x0,y1-y0,z1-z0);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if r:
        b=o.modifiers.new('b','BEVEL');b.width=min(r,.49*min(abs(x1-x0),abs(y1-y0),abs(z1-z0)));b.segments=seg
    return add(o,m,bool(r))
def ball(x,y,z,r,m,sc=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=(x,y,z),segments=48,ring_count=24);o=bpy.context.object;o.scale=sc;return add(o,m)
def cyl(a,b,r,m,r2=None,v=40):
    a,b=Vector(a),Vector(b);d=b-a;bpy.ops.mesh.primitive_cone_add(radius1=r,radius2=r if r2 is None else r2,depth=d.length,location=(a+b)/2,vertices=v);o=bpy.context.object;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();bv=o.modifiers.new('b','BEVEL');bv.width=min(r,d.length)*.12;bv.segments=2;bv.limit_method='ANGLE';return add(o,m)
def lathe(pts,m,x=0,y=0,z=0,v=48):
    me=bpy.data.meshes.new('l');bm=bmesh.new();vs=[bm.verts.new((p[0],0,p[1])) for p in pts]
    for i in range(len(vs)-1):bm.edges.new((vs[i],vs[i+1]))
    bmesh.ops.spin(bm,geom=bm.verts[:]+bm.edges[:],cent=(0,0,0),axis=(0,0,1),angle=math.tau,steps=v,use_duplicate=False);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free();o=bpy.data.objects.new('l',me);bpy.context.collection.objects.link(o);o.location=(x,y,z);return add(o,m)
def blob(cx,cy,rx,ry,z,m,h=.6,seed=1,n=48):
    random.seed(seed);ph=[random.random()*6.28 for _ in range(3)];pts=[]
    for i in range(n):
        a=math.tau*i/n;k=1+.07*math.sin(2*a+ph[0])+.05*math.sin(3*a+ph[1]);p=abs(math.cos(a))**.7*math.copysign(1,math.cos(a)),abs(math.sin(a))**.7*math.copysign(1,math.sin(a));pts.append((cx+rx*k*p[0],cy+ry*k*p[1]))
    me=bpy.data.meshes.new('b');bm=bmesh.new();f=bm.faces.new([bm.verts.new((x,y,z)) for x,y in pts]);r=bmesh.ops.extrude_face_region(bm,geom=[f]);bmesh.ops.translate(bm,verts=[e for e in r['geom'] if isinstance(e,bmesh.types.BMVert)],vec=(0,0,h));bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free();o=bpy.data.objects.new('b',me);bpy.context.collection.objects.link(o);b=o.modifiers.new('b','BEVEL');b.width=abs(h)*.8;b.segments=4;return add(o,m)
def sun(rot=(38,-28,0),e=3.6,ang=9,col=(1,.95,.86)):
    l=bpy.data.lights.new('s','SUN');l.energy=e;l.angle=math.radians(ang);l.color=col;o=bpy.data.objects.new('s',l);o.rotation_euler=[math.radians(a) for a in rot];bpy.context.collection.objects.link(o);return o
def area(loc,to,size,e,col=(1,1,1),shine=False):
    l=bpy.data.lights.new('a','AREA');l.size=size;l.energy=e;l.color=col;o=bpy.data.objects.new('a',l);o.visible_glossy=shine;o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();bpy.context.collection.objects.link(o);return o
def ortho(cx,cy,width,z=300):
    c=bpy.data.cameras.new('c');c.type='ORTHO';c.sensor_fit='HORIZONTAL';c.ortho_scale=width;c.clip_end=1000;o=bpy.data.objects.new('c',c);o.location=(cx,cy,z);bpy.context.collection.objects.link(o);bpy.context.scene.camera=o;return o
def oblique(k=.62):
    """heights lean up the screen, the ground stays where the game puts it: the picture and the game share one map"""
    e=bpy.data.objects.new('ob',None);bpy.context.collection.objects.link(e)
    sh=Matrix(((1,0,0,0),(0,1,k,0),(0,0,1,0),(0,0,0,1)))
    bpy.context.view_layer.update()
    for o in list(bpy.context.scene.objects):
        if o.type=='MESH':
            dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg));me.transform(sh@o.matrix_world);
            o.modifiers.clear();o.data=me;o.matrix_world=Matrix.Identity(4)
def render(path):
    bpy.context.scene.render.filepath=path;bpy.ops.render.render(write_still=True)
