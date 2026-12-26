import sys;sys.path.insert(0,'.');from kit import *
part=sys.argv[1];W=int(sys.argv[2]);S=int(sys.argv[3])
RC=['#FFFFFF','#FFFFFF','#2A2E36','#2A2E36','#38A1E6','#38A1E6','#EE4136','#EE4136','#FFC93A','#FFC93A']
def front(w=100,h=130):
    c=bpy.data.cameras.new('c');c.sensor_fit='HORIZONTAL';d=420;c.lens=36*d/100;c.clip_end=5000;o=bpy.data.objects.new('c',c);o.location=(50,-d,-65);o.rotation_euler=(math.pi/2,0,0);bpy.context.collection.objects.link(o);bpy.context.scene.camera=o;return o
if part=='bg':
    s=reset(W,int(W*1.3),S);front();w=s.world.node_tree;bg=w.nodes['Background'];bg.inputs[1].default_value=.9
    sky=mat('sky','#8FD0F6',1);n=sky.node_tree;b=n.nodes['Principled BSDF'];tc=n.nodes.new('ShaderNodeTexCoord');sp=n.nodes.new('ShaderNodeSeparateXYZ');r=n.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=srgb('#E4F5FD');r.color_ramp.elements[1].color=srgb('#5DB4EE');r.color_ramp.elements[0].position=.35;n.links.new(tc.outputs['Generated'],sp.inputs[0]);n.links.new(sp.outputs['Z'],r.inputs[0]);n.links.new(r.outputs[0],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=1;b.inputs['Base Color'].default_value=(0,0,0,1)
    box(-200,300,-140,300,302,60,sky,0)
    cl=mat('cl','#FFFFFF',1,sss=.3)
    for x,z,k in [(14,-14,1),(84,-30,.8)]:
        for dx,dz,r in [(-9,0,5),(-2,3,7.5),(6,1,6),(12,-1,4)]:ball(x+dx*k,220,z+dz*k,r*k,cl,(1,.6,.75))
    h1=mat('h1','#67BE62',.95,noise='#55AD55',scale=.25);h2=mat('h2','#8AD37A',.95,noise='#78C76C',scale=.2);tr=mat('tr','#3E9E57',.8,noise='#55B96A',scale=.5);tk=mat('tk','#8A5A34',.7)
    ball(8,190,-176,90,h2,(1.5,.5,1));ball(98,170,-178,88,h2,(1.4,.5,1));box(-200,-60,-190,300,170,-112,h1,0);ball(50,40,-158,52,h1,(3,1.6,1))
    for x,y,z,k in [(6,120,-92,1),(17,140,-90,.8),(92,120,-94,1.05),(81,150,-91,.75)]:
        cyl((x,y,z-6),(x,y,z+6*k),1.3*k,tk);ball(x,y,z+11*k,7*k,tr,(1,1,1.05));ball(x-4*k,y-2,z+8*k,4.6*k,tr);ball(x+4*k,y-2,z+9*k,4.4*k,tr)
    wd=mat('wd','#C08A50',.5,coat=.3,noise='#9F6A36',bump=.15,scale=.6,stretch=(1,1,.15))
    cyl((30,14,-118),(45,8,-20),2,wd);cyl((70,14,-118),(55,8,-20),2,wd);cyl((50,40,-116),(50,10,-24),1.9,wd);cyl((34,9,-92),(66,9,-92),1.6,wd)
    st=mat('st','#E9C67E',.95,noise='#CDA254',bump=1,scale=.9);cyl((50,1,-50),(50,11,-50),39.4,st,v=96)
    rope=mat('rp','#A8763C',.9,bump=.6,scale=1.6);bpy.ops.mesh.primitive_torus_add(major_radius=38.6,minor_radius=1.5,location=(50,1.2,-50),rotation=(math.pi/2,0,0),major_segments=96);add(bpy.context.object,rope)
    for k in range(10):cyl((50,1.1,-50),(50,.55-k*.12,-50),36-k*3.6,mat(f'r{k}',RC[k],.85,bump=.12,scale=2.5),v=96)
    ln=mat('ln','#8C97A3',.8)
    for k in range(10):bpy.ops.mesh.primitive_torus_add(major_radius=36-k*3.6-.1,minor_radius=.11,location=(50,.5-k*.12,-50),rotation=(math.pi/2,0,0),major_segments=96,minor_segments=6);add(bpy.context.object,ln)
    sun((52,16,18),4,8);area((20,-220,60),(50,0,-60),120,240000,(1,.98,.95));render('arch.png')
elif part=='arrow':
    # an arrow stuck in the target, seen from the archer: its tail comes out towards us, down and to the left
    s=reset(W,W,S,True);front();c=s.camera;c.location=(0,-420,0);c.data.lens=36*420/17
    sh=mat('s','#F0C27B',.4,coat=.4);r=mat('v','#EE4136',.5);y=mat('v2','#FFD23F',.5);e=Vector((-3.4,-14,-5.6));cyl((0,0,0),e,.55,sh)
    for a in range(3):
        ang=math.tau*a/3+.6;d=e.normalized();u=d.cross(Vector((0,0,1))).normalized();v=d.cross(u);w=u*math.cos(ang)+v*math.sin(ang);p=e*.62;q=e*.98;me=bpy.data.meshes.new('q');me.from_pydata([p,p+w*1.9+d*1.4,q+w*1.9+d*.6,q],[],[(0,1,2,3)]);o=bpy.data.objects.new('q',me);bpy.context.collection.objects.link(o);add(o,r if a else y);so=o.modifiers.new('s','SOLIDIFY');so.thickness=.16
    cyl(e,e*1.05,.5,mat('n','#2A2E36',.4));sun((52,16,18),4,8);area((-10,-60,20),(0,0,0),20,9000);render('arrow.png')
elif part=='bow':
    # the bow in the hand, from relaxed to full draw (4 steps)
    k=int(sys.argv[4])/3;s=reset(W,int(W*.5),S,True);c=bpy.data.cameras.new('c');c.sensor_fit='HORIZONTAL';c.lens=36*420/100;o=bpy.data.objects.new('c',c);o.location=(0,-420,0);o.rotation_euler=(math.pi/2,0,0);bpy.context.collection.objects.link(o);s.camera=o
    wd=mat('w','#A5652F',.32,coat=.7,noise='#7F4A1F',scale=.5,stretch=(.3,1,1));gp=mat('g','#33384A',.6,bump=.4,scale=2);gold=mat('au','#F3BE45',.25,metal=.7);stg=mat('st','#FFFFFF',.5)
    pts=[];n=36
    for i in range(n+1):
        t=i/n*2-1;pts.append(Vector((t*(42-3.5*k),0,17-(20+9*k)*abs(t)**2.05+(3.2*max(0,abs(t)-.86)/.14))))
    for a,b in zip(pts,pts[1:]):
        t=abs((a.x+b.x)/2)/42;cyl(a,b,(2.25-1.25*t),wd,(2.25-1.25*t),20);ball(b.x,b.y,b.z,(2.25-1.25*t)*.995,wd)
    cyl(pts[15],pts[21],2.9,gp);cyl(pts[14],pts[15],3,gold);cyl(pts[21],pts[22],3,gold)
    nock=Vector((0,-2,pts[0].z+1-13*k));cyl(pts[0]+Vector((0,-1,.6)),nock,.32,stg);cyl(pts[-1]+Vector((0,-1,.6)),nock,.32,stg)
    sh=mat('s','#F0C27B',.4,coat=.4);tip=Vector((0,-3,nock.z+37));cyl(nock,tip,.75,sh);cyl(tip,tip+Vector((0,0,5.5)),1.7,mat('h','#AEB9C6',.22,metal=.9),.05)
    for sg in (-1,1):
        me=bpy.data.meshes.new('q');z=nock.z;me.from_pydata([(0,-3,z+1),(sg*3.2,-3.4,z-.5),(sg*3.2,-3.4,z+6),(0,-3,z+9)],[],[(0,1,2,3)]);q=bpy.data.objects.new('q',me);bpy.context.collection.objects.link(q);add(q,mat('v','#EE4136',.5));so=q.modifiers.new('s','SOLIDIFY');so.thickness=.3
    sun((48,14,18),4,8);area((-30,-120,60),(0,0,0),50,60000);render(f'bow{int(sys.argv[4])}.png')
elif part=='flag':
    # the wind flag, three strengths (a stronger wind lifts and straightens it)
    k=int(sys.argv[4]);s=reset(W,W,S,True);front();c=s.camera;c.location=(0,-420,0);c.data.lens=36*420/40
    cyl((-14,0,-20),(-14,0,14),.75,mat('w','#FFFFFF',.3,coat=.6));ball(-14,0,15,1.5,mat('au','#F3BE45',.25,metal=.7))
    n=16;L=16+4*k;dr=(9,4.5,1.2)[k-1];vs=[];fs=[]
    for a in range(n+1):
        u=a/n
        for v in (0,1):vs.append((-13.4+u*L,math.sin(u*7+k)*2.2*u,(13 if v else 3.4)-dr*u*u*1.4-(0 if not v else 3.2*u)+(3.2*u if not v else 0)*.4))
    for a in range(n):fs.append((2*a,2*a+1,2*a+3,2*a+2))
    me=bpy.data.meshes.new('f');me.from_pydata(vs,[],fs);o=bpy.data.objects.new('f',me);bpy.context.collection.objects.link(o);add(o,mat('r','#F0483E',.55));sd=o.modifiers.new('s','SOLIDIFY');sd.thickness=.5;q=o.modifiers.new('q','SUBSURF');q.levels=q.render_levels=2
    sun((52,16,18),4,8);area((-10,-120,40),(0,0,0),50,60000);render(f'flag{k}.png')
