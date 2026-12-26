import sys;sys.path.insert(0,'.');from kit import *
part=sys.argv[1];W=int(sys.argv[2]);S=int(sys.argv[3])
if part=='chess':
    reset(W,W,S);L=[mat('l','#F2D9AE',.35,coat=.4,noise='#E6C692',scale=.5,stretch=(.3,1.6,1)),mat('d','#A8693A',.35,coat=.4,noise='#8F5429',scale=.5,stretch=(.3,1.6,1))]
    fr=mat('f','#6E3F20',.35,coat=.6,noise='#55300F',scale=.35,stretch=(.2,1,1));box(-6,-86,-4,86,6,2.2,fr,1.6);box(-1,-81,0,81,1,2.3,mat('in','#C99A5B',.4,coat=.5),.2)
    for r in range(8):
        for c in range(8):box(c*10,-(r+1)*10,0,c*10+10,-r*10,2.6,L[(r+c)%2],.12)
    A=(mat('wh','#FBF3E2',.3,coat=.6),mat('bk','#33394A',.28,coat=.7));Z=2.6
    BASE=[(0,0),(3.5,0),(3.6,.7),(3.1,1.3),(3.2,1.8),(2.3,2.5)]
    P={'p':BASE+[(1.35,5),(1.2,6),(2.1,6.5),(1.3,7)],'r':BASE+[(1.9,5),(1.75,8.6),(2.7,9.2),(2.8,11.2),(2,11.2),(2,10.4),(0,10.4)],'b':BASE+[(1.5,6),(1.25,9),(2.3,9.5),(1.4,10),(2.1,11.6),(1.7,13.2),(.6,14.4),(0,14.5)],'q':BASE+[(1.7,6),(1.35,11),(2.5,11.6),(1.6,12.1),(2.6,15.2),(1.8,15),(0,15.4)],'k':BASE+[(1.8,6),(1.45,11.5),(2.7,12.1),(1.7,12.7),(2.5,15.4),(1.2,16.2),(0,16.3)]}
    def piece(t,c,r,m):
        x,y=c*10+5,-(r*10+6.6)
        if t=='n':
            lathe(BASE+[(1.8,3.4),(0,3.6)],m,x,y,Z);bpy.ops.object.select_all(action='DESELECT')
            Q=[ball(x+.3,y,Z+5,2.5,m,(1,.75,1.2)),ball(x+.1,y,Z+8,2.2,m,(1,.7,1.2)),ball(x-.5,y,Z+10.6,2,m,(1.1,.7,1)),ball(x-2.3,y,Z+10,1.45,m,(1.3,.75,.85)),ball(x-3.4,y,Z+9.5,1.1,m,(1,.8,.85)),cyl((x+.7,y,Z+11.6),(x+1.1,y,Z+14),.8,m,.1),ball(x+1.8,y,Z+8.6,1.2,m,(.7,.6,2.2))]
            for o in Q:o.select_set(True)
            bpy.context.view_layer.objects.active=Q[0];bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);bpy.ops.object.join();o=bpy.context.object;o.modifiers.clear();q=o.modifiers.new('r','REMESH');q.mode='VOXEL';q.voxel_size=.22;q=o.modifiers.new('s','SMOOTH');q.iterations=6;add(o,m);return
        o=lathe(P[t],m,x,y,Z);u=o.modifiers.new('u','SUBSURF');u.levels=u.render_levels=1
        if t=='p':ball(x,y,Z+8.4,1.9,m)
        if t=='q':
            ball(x,y,Z+16,.9,m)
            for i in range(8):ball(x+2.3*math.cos(i*math.tau/8),y+2.3*math.sin(i*math.tau/8),Z+15.4,.55,m)
        if t=='k':box(x-.4,y-.4,Z+16,x+.4,y+.4,Z+19.6,m,.15);box(x-1.3,y-.4,Z+17.6,x+1.3,y+.4,Z+18.5,m,.15)
        if t=='b':ball(x,y,Z+14.9,.6,m)
    for r,row in enumerate(['r.bqkb.r','pppp.ppp','..n..n..','....p...','..B.P...','.....N..','PPPP.PPP','RNBQ.RK.']):
        for c,t in enumerate(row):
            if t!='.':piece(t.lower(),c,r,A[0 if t.isupper() else 1])
    oblique(.5);sun((32,28,0),4,8);area((40,60,120),(40,-40,0),70,60000);ortho(40,-39.5,94);render('chess.png')
else:
    reset(W,int(W*1.7),S);cl=mat('c','#1E9A63',.95,noise='#1A8E5A',bump=.35,scale=4);wd=mat('w','#7A4220',.3,coat=.8,noise='#5C2E12',scale=.3,stretch=(1,.12,1));wh=mat('wx','#7A4220',.3,coat=.8,noise='#5C2E12',scale=.3,stretch=(.12,1,1));cu=mat('cu','#157A4D',.85,bump=.2,scale=4);blk=mat('b','#0B0D10',.9);au=mat('au','#E9C15A',.3,metal=.8);iv=mat('iv','#FFF6DF',.3)
    box(0,-200,-3,100,0,0,cl,0)
    H=[(1,-1),(99,-1),(-1,-100),(101,-100),(1,-199),(99,-199)]
    for a in ((-3.5,-200,0,0),(100,-200,103.5,0)):
        for y0,y1 in ((-96,-6),(-194,-104)):box(a[0],y0,-1,a[2],y1,3.6,cu,1.2)
    for y in (0,-203.5):box(6,y,-1,94,y+3.5,3.6,cu,1.2)
    for x in (-13,3.4+100):box(x,-213,-3,x+9.6,13,5,wd,1.8)
    for y in (3.4,-213):box(-13,y,-3,113,y+9.6,5,wh,1.8)
    for x,y in H:
        lathe([(0,.3),(6,.3)],blk,x,y,0);lathe([(5.8,-.5),(5.8,5.3),(7.4,5.3),(7.6,4.6),(7.6,-.5)],au,x,y,0)
    for x in (-8,108):
        for y in (-25,-50,-75,-125,-150,-175):ball(x,y,5,.9,iv,(1,1,.3))
    col=['#F6C32E','#2163D6','#E4382E','#7A3BB0','#F07A22','#1F8F4E','#8E1F2A','#15181D','#F6C32E'];p=[(50,-52)]+[(50,-52+k) for k in ()];R=3.6
    lay=[(50,-60),(46.3,-53.6),(53.7,-53.6),(42.6,-47.2),(50,-47.2),(57.4,-47.2),(46.3,-40.8),(53.7,-40.8),(50,-34.4)];o9=[1,2,3,4,9,5,6,7,8];fnt=None
    for (x,y),n in zip(lay,o9):
        m=mat(f'n{n}',col[n-1],.08,coat=1);ball(x,y,R,R,m)
        if n==9:
            for q in (-1,1):
                w=mat('ww','#FFFFFF',.08,coat=1);b=ball(x,y,R,R*1.004,w);bm=bmesh.new();bm.from_mesh(b.data);bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.y*q<R*.5],context='VERTS');bm.to_mesh(b.data);bm.free()
        cyl((x,y,R*1.9),(x,y,R*2.004),1.75,mat('wd'+str(n),'#FFFFFF',.15,coat=1));bpy.ops.object.text_add(location=(x,y,R*2.012));t=bpy.context.object;t.data.body=str(n);t.data.size=2.6;t.data.align_x='CENTER';t.data.align_y='CENTER';t.data.materials.append(blk)
    ball(50,-148,R,R,mat('q','#FFFDF6',.08,coat=1))
    d=Vector((.1,1,0)).normalized();a=Vector((50,-148,R))-d*6;cyl(a,a-d*2,1.05,mat('tp','#3B7DD8',.7));cyl(a-d*2,a-d*5,1.1,iv);cyl(a-d*5,a-d*58,1.15,mat('cue','#E3B878',.25,coat=.8,noise='#D3A35F',scale=.3),1.7)
    sun((30,26,0),2.8,10,(1,.96,.9));area((50,-60,110),(50,-60,0),60,70000,(1,.94,.84));area((50,-150,110),(50,-150,0),60,50000,(1,.94,.84));ortho(50,-100,130);render('pool.png')
