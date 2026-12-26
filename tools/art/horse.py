import sys;sys.path.insert(0,'.');from kit import *
# side view: x to the right, z up; 1 unit = 1 game unit. part: bg | h<frame>
part=sys.argv[1];W=int(sys.argv[2]);S=int(sys.argv[3])
def side(cx,cz,w):
    c=bpy.data.cameras.new('c');c.sensor_fit='HORIZONTAL';d=520;c.lens=36*d/w;c.clip_end=4000;o=bpy.data.objects.new('c',c);o.location=(cx,-d,cz);o.rotation_euler=(math.pi/2,0,0);bpy.context.collection.objects.link(o);bpy.context.scene.camera=o
def clay(parts,m,vox=.55,sm=8):
    """rounded shapes melted into one body, like a clay toy"""
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:o.select_set(True)
    bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);bpy.ops.object.join();o=bpy.context.object;o.modifiers.clear()
    r=o.modifiers.new('r','REMESH');r.mode='VOXEL';r.voxel_size=vox;s=o.modifiers.new('s','SMOOTH');s.iterations=sm;s.factor=.6;u=o.modifiers.new('u','SUBSURF');u.levels=u.render_levels=1;return add(o,m)
def limb(pts,m):
    """pts: (x,y,z,r): a chain of tapered capsules"""
    L=[]
    for a,b in zip(pts,pts[1:]):
        L.append(cyl(a[:3],b[:3],a[3],m,b[3],24));L[-1].modifiers.clear()
    for p in pts:L.append(ball(*p[:3],p[3],m))
    return L
if part=='bg':
    s=reset(W,int(W*170/150),S);side(75,-85,150)
    sky=mat('sky','#8FD0F6',1);n=sky.node_tree;b=n.nodes['Principled BSDF'];tc=n.nodes.new('ShaderNodeTexCoord');sp=n.nodes.new('ShaderNodeSeparateXYZ');r=n.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=srgb('#EAF7FD');r.color_ramp.elements[1].color=srgb('#5DB4EE');r.color_ramp.elements[0].position=.45;n.links.new(tc.outputs['Generated'],sp.inputs[0]);n.links.new(sp.outputs['Z'],r.inputs[0]);n.links.new(r.outputs[0],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=1;b.inputs['Base Color'].default_value=(0,0,0,1)
    box(-200,300,-190,400,302,60,sky,0);cl=mat('cl','#FFFFFF',1,sss=.3)
    for x,z,k in [(26,-18,1.1),(118,-28,.9)]:
        for dx,dz,q in [(-9,0,5),(-2,3,7.5),(6,1,6),(12,-1,4)]:ball(x+dx*k,240,z+dz*k,q*k,cl,(1,.6,.7))
    # the stand and its crowd of round-headed fans
    st=mat('st','#5B7FB4',.6);rl=mat('rl','#FFFFFF',.35,coat=.4);cols=['#F0483E','#FFC93A','#38A1E6','#4CC06E','#B06BE0','#FF8A3D','#FFFFFF'];M=[mat('c'+c,c,.6) for c in cols];sk=[mat('k'+c,c,.6) for c in ('#F3C79F','#D79B6B','#9A6238')];random.seed(4)
    for row in range(3):
        y=110+row*14;z=-84+row*8;box(-60,y-7,-140,210,y+7,z,st,.6)
        for k in range(30):
            x=-50+k*8.6+random.uniform(-1,1)+row*3;m=random.choice(M);ball(x,y-1,z+2.6,2.9,m,(1,.8,1.15));ball(x,y-1.4,z+7.3,2.1,random.choice(sk));
            if random.random()<.55:ball(x,y-1,z+8.5,2.15,random.choice(M),(1,1,.62))
    box(-60,137,-140,210,140,-46,mat('bk','#48699B',.7),.5)
    for k in range(9):cyl((-30+k*26,132,-60),(-30+k*26,132,-34),.8,rl);
    box(-60,124,-36,210,142,-32,mat('rf','#F0483E',.4,coat=.4),1)
    # rails, hedge, sand
    hd=mat('hd','#3F9E58',.9,noise='#58B86C',bump=1,scale=.8);box(-60,70,-104,210,82,-92,hd,3)
    box(-200,56,-160,400,300,-103,mat('gr','#79C96C',.95,noise='#69BA60',bump=.3,scale=.5),0)
    for z in (-94,-101):cyl((-60,56,z),(210,56,z),1.05,rl)
    for k in range(10):cyl((-40+k*24,56,-108),(-40+k*24,56,-91),1.2,rl)
    sd=mat('sd','#EBCB92',1,noise='#DDB979',bump=.8,scale=.7);box(-200,-220,-190,400,60,-134.6,sd,0)
    # the fence: striped poles on white stands, seen a little from above by its depth
    a,b2=mat('p1','#F0483E',.3,coat=.7),mat('p2','#FFFFFF',.3,coat=.7);X=92
    for x,y in ((X-5,-13),(X+5,13)):
        cyl((x,y,-135),(x,y,-82),1.6,b2);ball(x,y,-80.6,2.1,a);box(x-5,y-1.8,-135.5,x+5,y+1.8,-133,b2,.7)
    sun((50,14,24),4,7);area((20,-200,40),(75,0,-90),90,130000,(1,.97,.92));render('jump.png')
elif part=='pole':
    s=reset(W,int(W*.35),S,True);side(0,0,34);a,b2=mat('p1','#F0483E',.3,coat=.7),mat('p2','#FFFFFF',.3,coat=.7);L=15
    for k in range(5):cyl((-L+k*6,0,0),(-L+(k+1)*6,0,0),2.1,a if k%2==0 else b2)
    sun((50,14,24),4,7);render('pole.png')
else:
    k=int(part[1:]);s=reset(W,W,S,True);side(0,0,78)
    br=mat('br','#A25A2B',.5,coat=.15,noise='#8E4B22',scale=.12);dk=mat('dk','#3A2115',.6);wh=mat('wh','#FFF3E2',.5);hf=mat('hf','#2B2320',.4)
    # legs: the hip and shoulder swing, the knees fold. frames 0-7 gallop, 8 take-off, 9 over the fence, 10 landing, 11 standing
    def leg(x,y,z,a,b,m,fore):
        A=math.radians(a);B=math.radians(a+b);l1,l2,l3=(9.5,8.5,3) if fore else (10,9,3);kx,kz=x+l1*math.sin(A),z-l1*math.cos(A);fx,fz=kx+l2*math.sin(B),kz-l2*math.cos(B);tx,tz=fx+l3*math.sin(B+.5),fz-l3*math.cos(B+.5)
        P=[(x,y,z,4.6 if fore else 5.6),(kx,y,kz,2.5),(fx,y,fz,1.9)];return limb(P,m),(fx,y,fz,tx,tz)
    if k<8:
        t=math.tau*k/8;f=lambda ph,am,of:am*math.sin(t+ph)+of;bend=lambda ph,fo:(-1 if fo else -1)*(18+34*max(0,math.cos(t+ph+(.5 if fo else .3))))
        L=[(f(0,36,6),bend(0,1)),(f(.7,36,6),bend(.7,1)),(f(2.9,34,-4),bend(2.9,0)),(f(3.6,34,-4),bend(3.6,0))];pitch=5*math.sin(t+1.2);neck=6*math.sin(t+.6)
    else:L,pitch,neck={8:([(62,-95),(54,-100),(-24,-8),(-32,-6)],0,-6),9:([(66,-112),(58,-118),(-52,-22),(-60,-26)],0,10),10:([(34,-4),(22,-6),(8,-62),(0,-66)],0,4),11:([(6,-4),(-4,-4),(4,-10),(-6,-8)],0,-4)}[k]
    far=mat('far','#7C4320',.55);hoofs=[]
    P=[ball(-9,0,0,9.6,br,(1.15,.86,1)),ball(2,0,.6,9.2,br,(1.3,.84,.95)),ball(12,0,1,8.8,br,(1,.84,1.05))]
    a=math.radians(neck);R=lambda x,z:(14+(x-14)*math.cos(a)-(z-4)*math.sin(a),4+(x-14)*math.sin(a)+(z-4)*math.cos(a))
    q=[(15,4,7),(20,11,5.6),(25,18,4.8)];P+=limb([(*[R(x,z)[0]],0,R(x,z)[1],r) for x,z,r in q],br);h=[(26,19.5,5),(31,16.5,4),(35.5,13,3.1)];P+=limb([(R(x,z)[0],0,R(x,z)[1],r) for x,z,r in h],br)
    near=[];farp=[]
    for i,(x,z,fo) in enumerate([(13,-3,1),(13,-3,1),(-12,-1,0),(-12,-1,0)]):
        y=(-4.6 if i%2==0 else 4.6);l,hh=leg(x,y,z,*L[i],br if i%2==0 else far,fo);(near if i%2==0 else farp).extend(l);hoofs.append(hh)
    clay(P+near,br,.7,6);clay(farp,far,.7,5)
    for fx,y,fz,tx,tz in hoofs:cyl((fx,y,fz),(tx,y,tz),2.15,hf,2.7)
    for e in (-1.9,1.9):
        x,z=R(24.5,23);x2,z2=R(25.5,28.8);cyl((x,e,z),(x2,e*1.25,z2),1.6,br,.25)
    x,z=R(29.2,19.6);ball(x,-3.75,z,1.05,hf);ball(x+.3,-4.6,z+.35,.34,mat('gl','#FFFFFF',.1));x,z=R(36.6,13.4);ball(x,-1.9,z,.5,hf)
    x,z=R(33.5,16.9);x2,z2=R(27.5,21.6);cyl((x,0,z),(x2,0,z2),1.5,wh,1.1)
    # mane and tail flow back with the speed
    fl=(0 if k==11 else 1);wv=math.sin(math.tau*k/8) if k<8 else .5;mn=[]
    for i in range(7):
        x,z=R(24.6-i*1.75,24.4-i*2.9);mn+=limb([(x,0,z,2.1),(x-3.2-2.2*fl,-.6,z+(1.6*fl-1.6)+wv*.8,1.5),(x-5-4.5*fl,-.9,z-2+(2.2*fl)+wv*1.6,.6)],dk)
    clay(mn,dk,.5,3);tl=[(-19,0,4,2),(-24,0,5+wv,2.8),(-30-3*fl,0,1+4*fl+wv*2,2.6),(-33-6*fl,0,-6+9*fl+wv*3,.8)];clay(limb(tl,dk),dk,.5,3)
    # tack and rider
    sd=mat('sd','#2F6FD0',.5,coat=.3);b=ball(0,0,7.6,6.4,sd,(1.15,1.25,.5));lt=mat('lt','#5A2D18',.4,coat=.5);ball(0,0,9.8,4.4,lt,(1.25,1,.45))
    ln=(16 if k in (8,9) else 8) if k!=11 else 2;c,s2=math.cos(math.radians(ln)),math.sin(math.radians(ln));U=lambda x,z:(x*c+z*s2,11+z*c-x*s2)
    rd=mat('rd','#F0483E',.5);wt=mat('wt','#FFFFFF',.5);skn=mat('skn','#F0BE93',.5,sss=.2);bk=mat('bk','#20242E',.25,coat=.8)
    x0,z0=U(0,1.5);x1,z1=U(0,9.5);clay(limb([(x0,0,z0,4),(x1,0,z1,4.3)],rd),rd,.5,4)
    clay(limb([(x0,-4.2,z0-.5,3),(6.5,-6.6,6,2.4),(3.5,-7,0,2)],wt),wt,.5,3);clay(limb([(3.7,-7.2,1.5,2.2),(2,-7.4,-5,2),(4.6,-7.6,-6.2,1.5)],bk),bk,.5,2)
    hx,hz=R(23,15);xs,zs=U(.6,11.4);clay(limb([(xs,-4.4,zs,2.1),(xs+5.5,-5.6,zs-4.6,1.8),(xs+11,-3.6,zs-3.8,1.6)],rd),rd,.45,3);ball(xs+12,-3.4,zs-3.7,1.6,skn);cyl((xs+12,-3.4,zs-3.7),(*[R(33,12.6)[0]],-3.3,R(33,12.6)[1]),.3,lt)
    xh,zh=U(1.2,18);ball(xh,0,zh,4.7,skn);ball(xh-.3,0,zh+1.1,5.1,bk,(1,1,.86));ball(xh+4.2,0,zh+.7,2.5,bk,(1.1,1.35,.28));ball(xh+3.7,-2.5,zh-.6,.62,hf);ball(xh+4.8,-.4,zh-1.5,.75,skn)
    sun((50,14,24),4,7);area((-20,-200,60),(0,0,0),70,80000,(1,.97,.92));render(f'h{k:02d}.png')
