import sys;sys.path.insert(0,'.');from kit import *
HO=[dict(t=(72,112),c=(24,24),w=[(0,64,62,6)],s=[(66,28,26,13)]),dict(t=(50,114),c=(50,20),w=[(32,58,36,6)],s=[(8,74,20,16)]),dict(t=(20,112),c=(78,26),w=[(46,40,6,54)],s=[(62,60,26,14)])]
i=int(sys.argv[1]);W=int(sys.argv[2]);S=int(sys.argv[3]);h=HO[i];B=6
s=reset(W,int(W*(130+2*B)/(100+2*B)),S)
g1=mat('g1','#5FC46F',.95,noise='#4DB563',bump=.5,scale=3.2);g2=mat('g2','#4FB566',.95,noise='#42A65A',bump=.5,scale=3.2)
wood=mat('wood','#B77840',.42,coat=.35,noise='#96592B',bump=.12,scale=1.1,stretch=(.12,1,1));woodv=mat('woodv','#B77840',.42,coat=.35,noise='#96592B',bump=.12,scale=1.1,stretch=(1,.12,1))
sand=mat('sand','#F2DDA4',1,noise='#E5C988',bump=.7,scale=2.2);rim=mat('rim','#7ED488',.9,noise='#66C176',bump=.4,scale=2);dark=mat('dark','#10301B',.9);white=mat('white','#FFFFFF',.3,coat=.4);red=mat('red','#F0483E',.5)
Y=lambda y:-y
for k in range(13):box(-1,Y(k*10+10),-2,101,Y(k*10),0,g1 if k%2 else g2,0)
# the frame and the walls: one rounded plank style
for a in [(-B,Y(-B),101+B-1,Y(0)),(-B,Y(130),101+B-1,Y(130+B))]:box(a[0],min(a[1],a[3]),-2,a[2],max(a[1],a[3]),4.2,wood,1.3)
for x in (-B,100):box(x,Y(130.6),-2,x+B,Y(-.6),4.2,woodv,1.3)
for x,y,w,q in h['w']:box(x if x else -1,Y(y+q),-1,x+w,Y(y),5,wood if w>q else woodv,1.2)
for x,y,w,q in h['s']:
    blob(x+w/2,Y(y+q/2),w/2+1.3,q/2+1.3,-.5,rim,1.1,seed=i+3);blob(x+w/2,Y(y+q/2),w/2,q/2,-.2,sand,1.15,seed=i+3)
cx,cy=h['c'][0],Y(h['c'][1])
lathe([(0,.06),(3.05,.06)],dark,cx,cy);lathe([(3,.02),(3,.35),(3.7,.35),(3.7,.02)],white,cx,cy)
cyl((cx,cy,0),(cx,cy,24),.42,white)
me=bpy.data.meshes.new('f');n=10;vs=[];fs=[]
for a in range(n+1):
    u=a/n
    for v in (0,1):vs.append((cx+.3+u*12.5,cy+math.sin(u*5.2)*1.1*u,23.4-(3.6*u if not v else 9-3.6*u)))
for a in range(n):fs.append((2*a,2*a+1,2*a+3,2*a+2))
me.from_pydata(vs,[],fs);o=bpy.data.objects.new('f',me);bpy.context.collection.objects.link(o);add(o,red);sd=o.modifiers.new('s','SOLIDIFY');sd.thickness=.4;ss=o.modifiers.new('q','SUBSURF');ss.levels=ss.render_levels=2
box(h['t'][0]-7,Y(h['t'][1]+4.5),-.5,h['t'][0]+7,Y(h['t'][1]-4.5),.5,mat('tee','#3B9A55',.95,noise='#348C4D',bump=.4,scale=3),.5)
# little plants on the frame's corners
leaf=mat('leaf','#3FA45A',.6,noise='#5DC070',scale=.6,sss=.2)
for x,y,r in [(-2,3,4.2),(3,4,2.8),(101,-131,4),(97,-133,2.7)]:ball(x,y,2+r*.4,r,leaf,(1,1,.8))
oblique();sun((34,30,0),4.2,7);ortho(50,-65,100+2*B);render(f'{sys.argv[4]}golf{i}.png')
