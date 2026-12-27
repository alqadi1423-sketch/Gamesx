// the ink cartoon look of «سكة الخطر» (the owner's pick, 2026-12-25). Every shape is built here, nothing is loaded.
// Bundled with three.js into public/js/rail3d.js by tools/rail/build.sh; the page loads it the first time the game opens.
import * as T from 'three';
const {PI,sin,cos,abs,min,max,hypot,random}=Math,V=(x,y,z)=>new T.Vector3(x,y,z),col=c=>new T.Color(c),mix=(a,b,t)=>col(a).lerp(col(b),t);
const smooth=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x);};

// many small shapes in one mesh, each vertex with its colour and a rounded normal (for the ink line)
class Batch{
  constructor(){this.p=[];this.n=[];this.c=[];this.s=[];}
  add(geo,color,o={}){const g=geo.index?geo.toNonIndexed():geo,P=g.attributes.position,N=g.attributes.normal,m=new T.Matrix4().compose(V(...(o.p||[0,0,0])),new T.Quaternion().setFromEuler(new T.Euler(...(o.r||[0,0,0]),'YXZ')),V(...(typeof o.s==='number'?[o.s,o.s,o.s]:o.s||[1,1,1])));
    if(o.m)m.premultiply(o.m);const nm=new T.Matrix3().getNormalMatrix(m),av={},k=i=>P.getX(i).toFixed(3)+P.getY(i).toFixed(3)+P.getZ(i).toFixed(3),a=V(),b=V(),e=V(),f=V();
    const fn=[];for(let i=0;i<P.count;i+=3){a.fromBufferAttribute(P,i);b.fromBufferAttribute(P,i+1).sub(a);e.fromBufferAttribute(P,i+2).sub(a);f.crossVectors(b,e).normalize();fn.push(f.clone());for(let j=0;j<3;j++)(av[k(i+j)]??=V()).add(f);}
    const cc=typeof color==='function'?null:col(color);
    for(let i=0;i<P.count;i++){a.fromBufferAttribute(P,i);const q=a.clone().applyMatrix4(m);this.p.push(q.x,q.y,q.z);
      b.copy(o.flat?fn[i/3|0]:e.fromBufferAttribute(N,i)).applyMatrix3(nm).normalize();this.n.push(b.x,b.y,b.z);
      e.copy(av[k(i)]).normalize().applyMatrix3(nm).normalize();this.s.push(e.x,e.y,e.z);const c=cc||color(q,b,i);this.c.push(c.r,c.g,c.b);}
    return this;}
  quad(a,b,c,d,color,out){const n=V().crossVectors(d.clone().sub(a),b.clone().sub(a)).normalize();for(const [q,o] of [[a,0],[d,3],[c,2],[a,0],[c,2],[b,1]]){this.p.push(q.x,q.y,q.z);this.n.push(n.x,n.y,n.z);const s=out?out[o]:n;this.s.push(s.x,s.y,s.z);this.c.push(color.r,color.g,color.b);}}
  // a bar from A to B: top and both sides
  bar(A,B,na,nb,w,y0,y1,color){const f=(q,n,k,y)=>V(q.x+n.x*k,y,q.z+n.z*k),o=(n,k,y)=>V(n.x*k,y,n.z*k).normalize();
    this.quad(f(A,na,-w,y1),f(B,nb,-w,y1),f(B,nb,w,y1),f(A,na,w,y1),color,[o(na,-1,1),o(nb,-1,1),o(nb,1,1),o(na,1,1)]);
    this.quad(f(A,na,w,y1),f(B,nb,w,y1),f(B,nb,w,y0),f(A,na,w,y0),color,[o(na,1,1),o(nb,1,1),o(nb,1,0),o(na,1,0)]);
    this.quad(f(B,nb,-w,y1),f(A,na,-w,y1),f(A,na,-w,y0),f(B,nb,-w,y0),color,[o(nb,-1,1),o(na,-1,1),o(na,-1,0),o(nb,-1,0)]);}
  mesh(mat,ink){const g=new T.BufferGeometry();for(const [n,a] of [['position',this.p],['normal',this.n],['color',this.c],['sn',this.s]])g.setAttribute(n,new T.Float32BufferAttribute(a,3));
    const m=new T.Mesh(g,mat);m.castShadow=m.receiveShadow=true;if(ink){const o=new T.Mesh(g,ink);m.add(o);}return m;}
}
const box=(w,h,d)=>new T.BoxGeometry(w,h,d),cyl=(a,b,h,n=12)=>new T.CylinderGeometry(a,b,h,n),ball=(r,n=1)=>new T.IcosahedronGeometry(r,n);
const slab=(w,d,h,r,b=.03)=>{const s=new T.Shape(),x=w/2-b,y=d/2-b;r=min(r,x,y);s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.absarc(x-r,-y+r,r,-PI/2,0);s.lineTo(x,y-r);s.absarc(x-r,y-r,r,0,PI/2);s.lineTo(-x+r,y);s.absarc(-x+r,y-r,r,PI/2,PI);s.lineTo(-x,-y+r);s.absarc(-x+r,-y+r,r,PI,PI*1.5);
  const g=new T.ExtrudeGeometry(s,{depth:max(.001,h-2*b),bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:5});g.rotateX(-PI/2);g.translate(0,b,0);return g;};
const arch=(w,h,d,t)=>{const s=new T.Shape();s.moveTo(-w,0);s.lineTo(-w,h-w);s.absarc(0,h-w,w,PI,0,true);s.lineTo(w,0);const q=w-t,o=new T.Path();s.lineTo(q,0);s.lineTo(q,h-w);s.absarc(0,h-w,q,0,PI,false);s.lineTo(-q,0);const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:8});g.translate(0,0,-d/2);return g;};

const SKIN=['#F2C39B','#C98A5E','#E8B088','#8E5A3A','#F2C39B','#C98A5E','#E8B088','#8E5A3A'];

function make(cv,pos,out,low){
  const R=new T.WebGLRenderer({canvas:cv,antialias:true});R.shadowMap.enabled=!low;R.shadowMap.type=T.BasicShadowMap;
  const scene=new T.Scene();scene.background=col('#F4CE86');const cam=new T.PerspectiveCamera(16,1,1,300);
  let w=1,h=1,S,world,tracks=[],trains=[],dust=[],signs=[],rev=-1,pins=[],flagTop;
  const X=c=>c-(S.W-1)/2,Z=r=>r-(S.H-1)/2;
  const inkMat=t=>new T.ShaderMaterial({side:T.BackSide,uniforms:{t:{value:t}},vertexShader:'attribute vec3 sn;uniform float t;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position+sn*t,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(.075,.045,.11,1.);}'});
  const steps=(()=>{const d=new Uint8Array([150,150,150,255,255,255,255,255,255,255,255,255]);const t=new T.DataTexture(d,3,1);t.needsUpdate=true;return t;})();
  const paint=(n,f)=>{const c=document.createElement('canvas');c.width=c.height=n;f(c.getContext('2d'),n);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;};

  const ink=inkMat(.022),thin=inkMat(.011),M=new T.MeshToonMaterial({vertexColors:true,gradientMap:steps}),keep=new Set([ink,thin,M]);
  {const s=new T.DirectionalLight('#FFFFFF',2.2);s.position.set(-10,20,8);s.castShadow=true;s.shadow.mapSize.set(2048,2048);Object.assign(s.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:1,far:60});s.shadow.bias=-.0006;s.shadow.normalBias=.02;scene.add(s,new T.HemisphereLight('#FFFFFF','#B9AFA0',1.5));}
  const sand=(()=>{let q=9;const r=()=>(q=q*16807%2147483647)/2147483647,t=paint(1024,(c,n)=>{c.fillStyle='#F4CE86';c.fillRect(0,0,n,n);for(let i=0;i<34;i++){c.fillStyle=i%2?'#EFC374':'#F9D998';c.beginPath();c.ellipse(r()*n,r()*n,30+r()*90,14+r()*34,r()*3,0,7);c.fill();}c.fillStyle='#8A5B35';for(let i=0;i<150;i++){c.beginPath();c.ellipse(r()*n,r()*n,1.5+r()*2.4,1.2+r()*1.4,r()*3,0,7);c.fill();}});t.repeat.set(8,5.4);return new T.MeshToonMaterial({map:t,gradientMap:steps});})();keep.add(sand);
  function palm(b,x,z,k,dark,leaf,trunk,y=0){const lean=(abs(sin(x*7+z*3))-.5)*.5,H=.85*k;for(let i=0;i<5;i++)b.add(cyl(.05*k,.065*k,H/5+.02,7),i%2?trunk:dark,{p:[x+lean*k*(i/5)**2*.5,y+H*(i+.5)/5,z],flat:1});const tx=x+lean*k*.45;
    for(let i=0;i<8;i++){const a=i*PI/4+x,g=new T.ConeGeometry(.12*k,.62*k,4,3);const P=g.attributes.position;for(let v=0;v<P.count;v++){const t=(P.getY(v)+.31*k)/(.62*k);P.setX(v,P.getX(v)*(.45+sin(t*PI)*.9));P.setZ(v,P.getZ(v)*.22-t*t*.26*k);}g.computeVertexNormals();
      b.add(g,mix(leaf,'#000000',i%2*.12),{p:[tx+cos(a)*.27*k,y+H+.06*k,z-sin(a)*.27*k],r:[0,a-PI/2,0],flat:1,m:null,s:1,...{r:[-PI/2+.12,a-PI/2,0]}});}}
  const inField=(x,z,m)=>abs(x)<S.W/2+m&&abs(z)<S.H/2+m||S.gates.some(g=>{const o=out(g),gx=X(g[0])+o[0]*1.4,gz=Z(g[1])+o[1]*1.4;return hypot(gx-x,gz-z)<1.25+m;});
  function scenery(){
    const b=new Batch();{const g=new T.PlaneGeometry(90,60);g.rotateX(-PI/2);const m=new T.Mesh(g,sand);m.receiveShadow=true;world.add(m);}
    {let q=77;const r=()=>(q=q*16807%2147483647)/2147483647,o=[];for(let i=0;i<6000&&o.length<(S.W>S.H?80:34);i++){const x=(r()*2-1)*(S.W/2+(S.W>S.H?9:2.2)),z=(r()*2-1)*(S.H/2+4);if(inField(x,z,.3)||o.some(p=>hypot(p[0]-x,p[1]-z)<.8))continue;const k=r();o.push([x,z]);
      k<.62?palm(b,x,z,1+k*.55,'#A2622F','#3E9A56','#C98444'):b.add(ball(.2+k*.13,0),k>.8?'#B99A86':'#CDB09A',{p:[x,.06,z],r:[k*9,k*5,0],s:[1.2,.8,1],flat:1});}}
    S.blocks.forEach(([c,r],i)=>{const x=X(c),z=Z(r);if((c+r)%2){b.add(ball(.36,0),'#C6A58F',{p:[x-.06,.12,z],r:[i,i*2,0],s:[1.05,.95,.95],flat:1});b.add(ball(.2,0),'#A98872',{p:[x+.26,.06,z+.2],r:[1,i,0],flat:1});}
      else for(const [dx,dy] of [[0,.3],[.21,.3],[-.21,.38]]){const k=dx?.75:1;b.add(cyl(.095*k,.1*k,dx?.3:.66,8),'#4FAE62',{p:[x+dx,dy+(dx?.05:.03),z]});b.add(ball(.095*k,1),'#69C57A',{p:[x+dx,dy+(dx?.2:.36),z]});if(dx)b.add(cyl(.05,.05,.2,6),'#4FAE62',{p:[x+dx/2,dy-.05,z],r:[0,0,PI/2]});}});
    for(let x=0;x<=S.W;x++)for(let z=0;z<=S.H;z++)b.add(cyl(.035,.035,.004,10),'#C99A5C',{p:[x-S.W/2,.006,z-S.H/2]});
    // a tunnel for every train, in its colour
    S.gates.forEach((g,s)=>{const o=out(g),k=S.col[s],m=new T.Matrix4().makeRotationY(Math.atan2(o[0],o[1])).setPosition(X(g[0]),0,Z(g[1])),low=o[1]>0?.86:1,rock='#A98872';
      b.add(arch(.46,.8*low,.16,.13),k,{p:[0,0,.62],m});b.add(arch(.45,.78*low,.96,.07),rock,{p:[0,0,1.13],m});b.add(slab(.86,.1,.62*low,.04,.02),rock,{p:[0,0,1.6],m});b.add(slab(.36,.66,.07,.1,.02),k,{p:[0,.78*low-.02,1.15],m});b.add(box(.66,.01,1),'#15111C',{p:[0,.012,1.13],m});});
    S.stops.forEach(([c,r],s)=>{const x=X(c),z=Z(r),k=S.col[s],my=S.mine.includes(s),q=my?1:.8;b.add(cyl(.46*q,.46*q,.02,28),'#FFFFFF',{p:[x,.012,z]});b.add(cyl(.38*q,.38*q,.024,28),k,{p:[x,.014,z]});
      b.add(cyl(.026,.026,.5,8),'#5A4636',{p:[x+.4,.25,z-.4]});b.add(cyl(.14,.14,.05,20),'#FFFFFF',{p:[x+.4,.56,z-.4],r:[PI/2-.6,0,0]});b.add(cyl(.095,.095,.07,20),k,{p:[x+.4,.565,z-.395],r:[PI/2-.6,0,0]});});
    const A='#FFC93C',D='#4A3B5C';b.add(cyl(.52,.54,.03,36),A,{p:[0,.015,0]});b.add(cyl(.42,.42,.036,36),D,{p:[0,.017,0]});b.add(cyl(.2,.2,.04,24),A,{p:[0,.018,0]});
    for(const i of [-1,1])for(const j of [-1,1]){b.add(cyl(.03,.045,.36,8),D,{p:[i*.45,.18,j*.45]});b.add(ball(.075,1),A,{p:[i*.45,.4,j*.45]});}b.add(cyl(.022,.022,1,8),D,{p:[-.45,.5,-.45]});
    world.add(b.mesh(M,ink));const f=new Batch();for(let i=0;i<6;i++)f.add(box(.085,.27,.025),i%2?'#FFFFFF':A,{p:[.05+i*.083,0,0]});flagTop=f.mesh(M,ink);flagTop.position.set(-.45,.86,-.45);world.add(flagTop);}

  // a track, laid in order so it can grow
  function track(s,cells){const g=S.gates[s],o=out(g),P=[[g[0]+2*o[0],g[1]+2*o[1]],[g[0]+o[0],g[1]+o[1]],...cells],b=new Batch(),K=S.col[s],y=.03+s*.0045,rail=col('#FFF6E4'),tie=mix(K,'#B9743C',.15),Q=10;
    const at=u=>{const p=pos(P,u);return {x:X(p.x),z:Z(p.y),n:{x:-sin(p.a),z:cos(p.a)},a:p.a};},off=(p,k)=>({x:p.x+p.n.x*k,z:p.z+p.n.z*k}),n=Math.round((P.length-2.35)*Q);if(n<1)return null;let next=0;
    for(let i=0;i<n;i++){const A=at(1.35+i/Q),B=at(1.35+(i+1)/Q);if(i>=next){next+=2.5;b.add(box(.1,.035,.52),tie,{p:[0,.0175,0],m:new T.Matrix4().makeRotationY(-A.a).setPosition(A.x,y,A.z)});}
      for(const k of [-1,1])b.bar(off(A,k*.145),off(B,k*.145),A.n,B.n,.034,y+.03,y+.075,rail);}
    const m=b.mesh(M,thin);m.geometry.userData.n=b.p.length/3;return m;}

  // the trains, nose to +x; a kid in a cap drives each
  function car(s,k){const b=new Batch(),K=S.col[s],dk=mix(K,'#000000',.32),lt=mix(K,'#FFFFFF',.5),I='#3A3144',add=(g,c,x,y,z,r,sc,flat)=>b.add(g,c,{p:[x,y,z],r,s:sc,flat});
    for(const x of [-.24,.24])for(const z of [-1,1]){add(cyl(.08,.08,.05,14),'#2A2630',x,.08,z*.16,[PI/2,0,0]);add(cyl(.04,.04,.056,10),lt,x,.08,z*.162,[PI/2,0,0]);}
    if(k===0){add(slab(.74,.38,.09,.05),I,0,.09,0);add(cyl(.15,.15,.4,18),K,.14,.32,0,[0,0,PI/2]);add(cyl(.155,.155,.05,18),I,.35,.32,0,[0,0,PI/2]);add(ball(.06,1),'#FFF2B0',.39,.34,0);
      add(slab(.32,.42,.24,.06),K,-.2,.17,0);add(slab(.24,.33,.02,.04),dk,-.2,.405,0);// an open cab
      const f=SKIN[S.who[s]];add(ball(.125,2),f,-.19,.53,0);add(new T.SphereGeometry(.137,16,8,0,PI*2,0,PI*.5),lt,-.2,.555,0);add(slab(.12,.2,.025,.05),dk,-.075,.56,0);
      add(cyl(.08,.05,.17,12),I,.25,.52,0);add(cyl(.09,.09,.035,12),'#FFC93C',.25,.6,0);add(ball(.055,1),'#FFC93C',.08,.49,0);add(new T.ConeGeometry(.2,.17,4),'#FFC93C',.42,.1,0,[0,PI/4,-PI/2],[.55,1,1],1);}
    else{add(slab(.66,.4,.3,.07),K,0,.1,0);add(slab(.7,.45,.08,.08),dk,0,.4,0);add(slab(.5,.24,.035,.06),lt,0,.475,0);for(const z of [-1,1])for(const x of [-.17,0,.17])add(box(.11,.12,.012),'#BFE9FF',x,.29,z*.202);}
    return b.mesh(M,ink);}
  function stopSign(){const b=new Batch(),r=[PI/2-.6,0,0];b.add(cyl(.026,.026,.62,8),'#5A4636',{p:[0,.31,0]});b.add(cyl(.21,.21,.05,8),'#FFFFFF',{p:[0,.7,0],r});b.add(cyl(.17,.17,.07,8),'#E8443A',{p:[0,.705,.005],r});b.add(box(.2,.09,.05),'#FFFFFF',{p:[0,.722,.03],r:[-.6,0,0]});return b.mesh(M,ink);}

  const puffG=ball(.1,1);
  function puff(x,y,z,c,v,life,size,grow){let d=dust.find(q=>q.t>=q.life);if(!d){if(dust.length>110)return;d={m:new T.Mesh(puffG,new T.MeshStandardMaterial({transparent:true,roughness:1}))};world.add(d.m);dust.push(d);}
    Object.assign(d,{t:0,life,v,size,grow});d.m.material.color.set(c);d.m.position.set(x,y,z);d.m.visible=true;}
  function boom(c){for(let i=0;i<24;i++){const a=i*2.4,q=.6+random()*1.5;puff(X(c.x),.35,Z(c.y),['#FFD23F','#FF7A2E','#FFFFFF',S.col[c.s],S.col[c.by],'#4A4048'][i%6],V(cos(a)*q,1.2+random()*2,sin(a)*q),.7+random()*.5,1+random()*1.3,.2);}}
  function clear(){if(world){scene.remove(world);world.traverse(o=>{if(o.geometry&&o.geometry!==puffG)o.geometry.dispose();if(o.material&&!keep.has(o.material))o.material.dispose();});}world=new T.Group();scene.add(world);tracks=[];trains=[];dust=[];signs=[];rev=-1;}
  // the closest place from which the whole field is in sight, under the message bar
  function fit(){if(!S)return;cam.aspect=w/h;cam.updateProjectionMatrix();const e=PI/3,D=V(0,sin(e),cos(e)),top=1-2*6/h,pts=[],c=V(0,0,0),q=V();for(const x of [-1,1])for(const z of [-1,1])pts.push(V(x*(S.W/2+.05),0,z*(S.H/2-.1)));
    S.gates.forEach(g=>{const o=out(g),x=X(g[0]),z=Z(g[1]);if(o[1])pts.push(V(x,.7,z+o[1]*1.6),V(x,0,z+o[1]*1.68));else pts.push(V(x+o[0]*(S.W>S.H?1.75:.85),.4,z));});
    const put=d=>{cam.position.copy(c).addScaledVector(D,d);cam.lookAt(c);cam.updateMatrixWorld();let a=[9,-9,9,-9];for(const p of pts){q.copy(p).project(cam);a=[min(a[0],q.x),max(a[1],q.x),min(a[2],q.y),max(a[3],q.y)];}return a;};
    let lo=8,hi=160;for(let i=0;i<26;i++){const d=(lo+hi)/2;let a;for(let j=0;j<5;j++){a=put(d);c.z-=((a[2]+a[3])/2-(top-1)/2)*d*Math.tan(PI*8/180)/sin(e);}a=put(d);if(a[1]-a[0]<=1.985&&a[3]-a[2]<=top+.985)hi=d;else lo=d;}put(hi);}
  const ray=new T.Raycaster(),plane=new T.Plane(V(0,1,0),0);
  return {
    size(a,b,d){w=a;h=b;R.setPixelRatio(d);R.setSize(a,b,false);fit();},
    setup(s){S=s;clear();scenery();pins=S.mine.map(i=>{const g=new T.TorusGeometry(.34,.05,8,30);g.rotateX(PI/2);const m=new T.Mesh(g,new T.MeshBasicMaterial({color:S.col[i],transparent:true}));m.position.set(X(S.gates[i][0]),.08,Z(S.gates[i][1]));const n=new T.Mesh(new T.OctahedronGeometry(.14),new T.MeshBasicMaterial({color:S.col[i]}));world.add(m,n);return [i,m,n];});fit();},
    pick(px,py){ray.setFromCamera(new T.Vector2(px/w*2-1,1-py/h*2),cam);const p=V();if(!ray.ray.intersectPlane(plane,p))return null;const c=Math.round(p.x+(S.W-1)/2),r=Math.round(p.z+(S.H-1)/2);return c>=0&&r>=0&&c<S.W&&r<S.H?[c,r]:null;},
    project(c,r){const p=V(X(c),.25,Z(r)).project(cam);return [(p.x+1)/2*w,(1-p.y)/2*h,w/(S.W+1.5)];},
    draw(s,dt,now){S=s;
      if(rev!==s.rev){rev=s.rev;for(const t of [...tracks,...signs])if(t){world.remove(t);t.geometry.dispose();}tracks=s.way.map((c,i)=>c&&c.length>1?track(i,c):null);signs=s.halt.map((c,i)=>{if(!c||(s.phase==='draw'&&!s.mine.includes(i)))return null;const m=stopSign();m.position.set(X(c[0])-.36,0,Z(c[1])-.3);return m;});for(const t of [...tracks,...signs])if(t)world.add(t);}
      tracks.forEach((t,i)=>{if(t)t.geometry.setDrawRange(0,s.mine.includes(i)?Infinity:Math.floor(t.geometry.userData.n*s.reveal/6)*6);});signs.forEach((m,i)=>{if(m)m.visible=s.mine.includes(i)||s.reveal===1;});
      const f=now%1.2/1.2;for(const [i,m,n] of pins){const c=s.stops[i];m.visible=s.phase==='draw'&&s.way[i].length<2;m.scale.setScalar(.7+f*.6);m.material.opacity=1-f;n.visible=s.phase==='draw'&&!s.way[i].some(q=>q[0]===c[0]&&q[1]===c[1]);n.position.set(X(c[0]),.55+sin(now*4)*.07,Z(c[1]));n.rotation.y=now*2;}
      flagTop.rotation.y=sin(now*2.2)*.22-.1;
      if(s.trains&&!trains.length)trains=s.trains.map(t=>[0,1,2].map(k=>{const m=car(t.s,k);world.add(m);return m;}));
      if(s.trains)s.trains.forEach((t,i)=>trains[i].forEach((m,k)=>{const u=t.u-k*.86,p=pos(t.path,u),a=t.out?s.time-t.out:0;m.visible=u>.92&&a<1.1;if(!m.visible)return;
        m.position.set(X(p.x),.095+i*.0045,Z(p.y));m.rotation.set(0,-p.a,0);
        if(t.out){m.position.y+=max(0,sin(min(1,a/.6)*PI)*(.9-k*.25));m.rotation.x=a*(k%2?5:-4)*max(0,1-a*.4);m.scale.setScalar(max(.001,1-smooth(.6,1.1,a)));}
        else if(s.phase==='run'&&t.u>1.5&&!t.held){m.position.y+=abs(sin(t.u*9+k))*.01;if(k===0&&random()<dt*8)puff(X(p.x)+cos(p.a)*.24,.74,Z(p.y)+sin(p.a)*.24,'#FFFFFF',V((random()-.5)*.2,.7,(random()-.5)*.2),1,.6,1.5);}
        if(s.win===t.s&&k===0)m.position.y+=abs(sin(now*6))*.09;}));
      s.crash.forEach(c=>{if(!c.seen){c.seen=1;boom(c);}});
      if(s.win!=null&&s.time-s.endAt<4&&random()<dt*30)puff((random()-.5)*1.2,.4,(random()-.5)*1.2,[S.col[s.win],'#FFC93C','#FFFFFF'][random()*3|0],V((random()-.5)*2,2.4+random()*1.5,(random()-.5)*2),1,.7,.1);
      for(const d of dust){if(d.t>=d.life){d.m.visible=false;continue;}d.t+=dt;const q=d.t/d.life;d.m.position.addScaledVector(d.v,dt);d.v.y-=dt*(d.grow<1?5:0);d.v.multiplyScalar(1-dt*1.2);d.m.scale.setScalar(d.size*(1+d.grow*q));d.m.material.opacity=1-q*q;}
      R.render(scene,cam);},
    free(){clear();for(const m of keep)m.dispose();sand.map.dispose();R.dispose();R.forceContextLoss();}};
}
window.RAIL3D=make;
