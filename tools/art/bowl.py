import sys;sys.path.insert(0,'.');from kit import *
# the lane: x -1..1, y 0..12, the camera is the exact one behind the game's own map (40/(1+.13y))
part=sys.argv[1];W=int(sys.argv[2]);S=int(sys.argv[3])
ph=math.radians(38);H=5.005*math.cos(ph);Z0=math.cos(ph)/.13;s0=(Z0-H*math.sin(ph))/math.cos(ph);f=40*Z0
def cam(w=100,h=142):
    c=bpy.data.cameras.new('c');c.sensor_fit='HORIZONTAL';c.sensor_width=36;c.lens=f/100*36;o=bpy.data.objects.new('c',c);o.location=(0,-s0,H);o.rotation_euler=(math.pi/2-ph,0,0);bpy.context.collection.objects.link(o);bpy.context.scene.camera=o
    v0=s0*math.sin(ph)-H*math.cos(ph);cy=136+f*v0/Z0;c.shift_y=(cy-71)/100;c.clip_end=200;return o
def pinmat():return mat('pin','#FFFFFF',.18,coat=.8),mat('ring','#E8372F',.25,coat=.8)
PIN=[(0,0),(.052,0),(.062,.03),(.075,.1),(.117,.28),(.115,.36),(.085,.5),(.052,.62),(.047,.68),(.058,.76),(.063,.82),(.05,.89),(.025,.925),(0,.93)]
def pin(x=0,y=0,z=0,k=1.0):
    a,b=pinmat();o=lathe([(p*k,q*k) for p,q in PIN],a,x,y,z);ss=o.modifiers.new('s','SUBSURF');ss.levels=ss.render_levels=1
    r=[lathe([(q*k+.004,zz*k) for q,zz in [(.054,.6),(.05,.62),(.05,.64),(.053,.66)]] if j else [((.0465+.004)*k,.675*k),(.0525*k+.003,.72*k)],b,x,y,z) for j in (0,)]
    return [o]+r
def lamp():sun((30,18,0),2.2,14);area((0,3,7),(0,8,0),5,260,(1,.93,.82));area((-5,-2,5),(0,6,0),4,120,(.8,.88,1))
if part=='lane':
    s=reset(W,int(W*1.42),S);s.world.node_tree.nodes['Background'].inputs[0].default_value=(.05,.05,.12,1);cam()
    wd=[mat(f'w{i}',c,.16,coat=1,noise=d,bump=.03,scale=3,stretch=(6,.35,1)) for i,(c,d) in enumerate([('#E9BE82','#DDA968'),('#E2B173','#D39C58'),('#EFC88F','#E1B173')])]
    for i in range(20):box(-1+i*.1+.001,-1.2,-.1,-1+(i+1)*.1-.001,12.7,0,wd[(i*7+i//3)%3],0)
    gut=mat('gut','#3A3F57',.35,coat=.5);cap=mat('cap','#7A4BB8',.3,coat=.7);dk=mat('dk','#171A2B',.6);pk=mat('pk','#5A2D91',.35,coat=.5)
    for sg in (-1,1):
        me=bpy.data.meshes.new('g');n=10;vs=[];fs=[]
        for a in range(n+1):
            t=math.pi*a/n
            for y in (-1.3,12.7):vs.append((sg*1.13-.12*math.cos(t),y,-.11*math.sin(t)))
        for a in range(n):fs.append((2*a,2*a+1,2*a+3,2*a+2))
        me.from_pydata(vs,[],fs);o=bpy.data.objects.new('g',me);bpy.context.collection.objects.link(o);add(o,gut)
        x=sg*1.25;box(min(x,x+sg*.22),-1.3,-.15,max(x,x+sg*.22),12.7,.09,cap,.05)
        box(min(sg*1.47,sg*4),-1.4,-.3,max(sg*1.47,sg*4),14,-.05,dk,0)
        em=mat('em','#FFFFFF',.5);b=em.node_tree.nodes['Principled BSDF'];b.inputs['Emission Color'].default_value=srgb('#FFB347' if sg<0 else '#FF7AC6');b.inputs['Emission Strength'].default_value=5;cyl((sg*1.52,-1.3,.02),(sg*1.52,12.7,.02),.02,em)
    ar=mat('ar','#7B3FC0',.2,coat=1)
    for k in range(-3,4):
        me=bpy.data.meshes.new('t');x=k*.26;y=4-abs(k)*-.0-abs(k)*.18;me.from_pydata([(x-.05,y,.002),(x+.05,y,.002),(x,y+.42,.002)],[],[(0,1,2)]);o=bpy.data.objects.new('t',me);bpy.context.collection.objects.link(o);add(o,ar)
    box(-1,1.27,-.05,1,1.33,.003,mat('ln','#C23A34',.2,coat=1),0)
    # the pit: dark back, side walls, the masking board above
    box(-1.5,12.7,-.6,1.5,12.8,1.6,dk,0);box(-1.62,9.4,-.1,-1.36,12.8,1.25,pk,.06);box(1.36,9.4,-.1,1.62,12.8,1.25,pk,.06);box(-1.62,12.2,1.0,1.62,12.5,2.6,cap,.08)
    area((0,11.2,1.9),(0,11,0),1.6,60,(1,.96,.9));lamp();area((0,3,6),(0,5,0),6,160,(1,.95,.88));render('lane.png')
elif part=='pin':
    # one pin in the middle of its own picture, seen by the same camera: standing, then lying in 8 directions
    k=int(sys.argv[4]);s=reset(W,W,S,True);cam();c=s.camera.data
    a=pin(0,0,0,.95);e=bpy.data.objects.new('e',None);bpy.context.collection.objects.link(e)
    for o in a:o.parent=e
    if k:A=math.tau*(k-1)/8;e.rotation_euler=(math.pi/2,0,A);e.location=(-.42*math.sin(A),11+.42*math.cos(A),.11)
    else:e.location=(0,11,0)
    lamp();c.shift_y=0;co=s.camera;co.location=(0,11-7.9*math.cos(ph),.45+7.9*math.sin(ph));c.lens=36/(1.35/7.9);render(f'pin{k}.png')
elif part=='ball':
    k=int(sys.argv[4]);s=reset(W,W,S,True);m=mat('b','#1769D8',.12,coat=1,noise='#3FA4FF',scale=5.5);m.node_tree.nodes['Principled BSDF'].inputs['Coat Roughness'].default_value=.02
    b=ball(0,0,.215,.215,m);d=mat('h','#08152B',.8);e=bpy.data.objects.new('e',None);bpy.context.collection.objects.link(e);e.location=(0,0,.215)
    bpy.context.view_layer.update()
    for dx,dy in [(-.045,.03),(.045,.03),(0,-.06)]:
        v=Vector((dx,dy,.2)).normalized()*.206;q=cyl(v,v*1.055,.024,d);q.parent=e
    b.location=(0,0,0);b.parent=e;e.rotation_euler=(math.radians(20)-math.tau*k/12,0,.25)
    cam();lamp();area((-1.2,-1.5,2.2),(0,0,.2),.8,26,shine=True);co=s.camera;c=co.data;c.shift_y=0;co.location=(0,-7.9*math.cos(ph),.215+7.9*math.sin(ph));c.lens=36/(.47/7.9);render(f'ball{k:02d}.png')
