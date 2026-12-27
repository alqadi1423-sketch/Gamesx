// «سكة الخطر»: the rules and the page. look.js draws the state.
// 2 players drive two trains each; 3 and 4 share the small field, 5 to 8 the big one. Every gate has the same shortest way.
import {makeLook,COLORS} from './look.js';
{
const SPEED=2.5,GAP=.86,CARS=3,DRAW=20,HOLD=1.1,GOAL=3;
const NAMES=['أنت','الأزرق','الأصفر','الأخضر','البنفسجي','البرتقالي','الوردي','الفيروزي'],AR=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
// this game's own map: as many cells as the finger can follow, tall on a phone and wide on a computer (the same map, turned)
const all4=(W,H,L)=>[...new Map(L.flatMap(([x,y])=>[[x,y],[W-1-x,y],[x,H-1-y],[W-1-x,H-1-y]]).map(c=>[c+'',c])).values()];
const FIELDS=[{W:9,H:13,gates:[[2,12],[6,12],[2,0],[6,0]],blocks:[[[4,2],[1,6],[1,3]],[[4,3],[0,5],[2,6]],[[3,3],[0,2],[1,6]]]},
  {W:11,H:17,gates:[[2,16],[8,16],[2,0],[8,0],[0,2],[10,2],[0,14],[10,14]],blocks:[[[5,3],[1,8],[3,5]],[[5,1],[5,4],[2,8],[1,5]],[[4,3],[3,8],[1,6]]]}]
  .map(f=>({...f,blocks:f.blocks.map(b=>all4(f.W,f.H,b))}));
const turned=f=>({W:f.H,H:f.W,gates:f.gates.map(([x,y])=>[y,x]),blocks:f.blocks.map(b=>b.map(([x,y])=>[y,x]))});
const $=i=>document.getElementById(i),key=c=>c[0]+','+c[1],same=(a,b)=>a[0]===b[0]&&a[1]===b[1],far=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]),pick=a=>a[Math.floor(Math.random()*a.length)];
let S,F,EXIT,look,players=4,wins=[],last=0,clock=0;

function pos(P,u){// where a train is: u counts cells along the way
  const k=Math.max(0,Math.min(P.length-1,Math.round(u))),t=u-k+.5,s=1-t,B=P[k],A=P[k-1]||[2*B[0]-P[k+1][0],2*B[1]-P[k+1][1]],C=P[k+1]||[2*B[0]-A[0],2*B[1]-A[1]];
  const p=[(A[0]+B[0])/2,(A[1]+B[1])/2],q=[(C[0]+B[0])/2,(C[1]+B[1])/2];
  return {x:s*s*p[0]+2*s*t*B[0]+t*t*q[0],y:s*s*p[1]+2*s*t*B[1]+t*t*q[1],a:Math.atan2(s*(B[1]-p[1])+t*(q[1]-B[1]),s*(B[0]-p[0])+t*(q[0]-B[0]))};}
const out=g=>g[1]===0?[0,-1]:g[1]===F.H-1?[0,1]:g[0]===0?[-1,0]:[1,0];
const closed=(s,c)=>c[0]<0||c[1]<0||c[0]>=F.W||c[1]>=F.H||S.blocks.some(b=>same(b,c))||S.gates.some((g,i)=>i!==s&&same(g,c));
function route(s,a,b,used,wild){// a way with random costs
  const cost={},dist={[key(a)]:0},from={},open=[a],goal=key(b);
  while(open.length){open.sort((p,q)=>dist[key(p)]-dist[key(q)]);const c=open.shift();if(key(c)===goal)break;
    for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){const n=[c[0]+d[0],c[1]+d[1]],k=key(n);if(closed(s,n)||used.has(k)||(same(n,EXIT)&&k!==goal))continue;
      cost[k]??=1+Math.random()*wild;const v=dist[key(c)]+cost[k];if(v<(dist[k]??1e9)){dist[k]=v;from[k]=c;if(!open.some(o=>key(o)===k))open.push(n);}}}
  if(dist[goal]==null)return null;const o=[b];while(!same(o[0],a))o.unshift(from[key(o[0])]);return o;}
function plan(s,wild,round,w0){// round: by way of a cell on the side, later but often empty. w0: goes on from there
  for(let i=0;i<80;i++){const o=round&&i<60?[Math.floor(Math.random()*F.W),Math.floor(Math.random()*F.H)]:null;let w=w0?[...w0]:[S.gates[s]];
    if(o&&(closed(s,o)||same(o,EXIT)||same(o,S.stops[s])||w.some(c=>same(c,o))))continue;
    for(const v of [...(o?[o]:[]),...(w.some(c=>same(c,S.stops[s]))?[]:[S.stops[s]]),EXIT]){const q=route(s,w[w.length-1],v,new Set(w.slice(0,-1).map(key)),wild);if(!q){w=null;break;}w.push(...q.slice(1));}if(w)return w;}return null;}

function field(n){// the gates in use, a set of blocks, and stations that make every shortest way equally long
  F=FIELDS[n>4?1:0];{const s=$('stage');if(s.clientWidth>s.clientHeight)F=turned(F);}EXIT=[(F.W-1)/2,(F.H-1)/2];const mir=(c,x,y)=>[x?F.W-1-c[0]:c[0],y?F.H-1-c[1]:c[1]];
  // some gates have more neighbours: the seats are drawn by lot every round, so nobody is better off
  const all=[...F.gates.keys()],ids=n===4?all:all.map(i=>[Math.random(),i]).sort((a,b)=>a[0]-b[0]).slice(0,n).map(x=>x[1]);
  for(;;){const blocks=pick(F.blocks),gates=ids.map(i=>F.gates[i]);S={blocks,gates:F.gates,stops:[]};
    const rand=()=>[Math.floor(Math.random()*F.W),Math.floor(Math.random()*F.H)],ok=c=>!blocks.some(b=>same(b,c))&&!F.gates.some(g=>far(g,c)<2)&&far(c,EXIT)>1;
    const a=rand(),b=rand();if(!ok(a)||!ok(b))continue;// a: for the gates above and below, b: for those on the sides, each with its three mirrors
    const stops=gates.map(g=>{const side=(g[0]===0||g[0]===F.W-1)&&n>4;return mir(side?b:a,g[0]>EXIT[0],g[1]>EXIT[1]);});
    if(stops.some((s,i)=>stops.some((t,j)=>j<i&&far(s,t)<(n>4?1:2))))continue;
    S={W:F.W,H:F.H,blocks,gates,stops};const len=gates.map((g,i)=>(plan(i,0)||[]).length);if(!len[0]||len.some(l=>l!==len[0])||len[0]>(n>4?18:14))continue;return;}}
function start(){const n=players===2?4:players;field(n);if(wins.length!==players||wins.some(x=>x>=GOAL))wins=Array(players).fill(0);
  const who=players===2?[0,0,1,1]:[...Array(n).keys()];// whose train; with two players the second train is a lighter mix of its own
  Object.assign(S,{who,hue:players===2?[0,5,1,7]:who,mine:who.map((w,i)=>w===0?i:-1).filter(i=>i>=0),exit:EXIT,way:S.gates.map((g,i)=>who[i]?null:[g]),halt:Array(n).fill(null),phase:'draw',reveal:0,trains:null,crash:[],time:0,rev:0,win:null});
  clock=0;say(players===2?'ارسم سكة لكل قطار من قطاريك':'ارسم سكتك: من بوابتك، لمحطتك، للمخرج');look.setup(S);ui();}
const ready=s=>same(S.way[s][S.way[s].length-1],EXIT),done=()=>S.mine.every(ready),say=t=>{$('say').textContent=t;};
const over=()=>wins.some(x=>x>=GOAL);
function ui(){const g=$('go');g.disabled=S.phase==='run'||(S.phase==='draw'&&!done());g.textContent=S.phase==='end'?(over()?'لعبة جديدة':S.win==null?'إعادة الجولة':'الجولة التالية'):clock&&S.phase==='draw'?`انطلق ${AR(Math.max(0,Math.ceil(DRAW-clock)))}`:'انطلق';$('auto').disabled=S.phase!=='draw';
  const gone=p=>S.trains&&S.trains.filter(t=>S.who[t.s]===p).every(t=>t.out);
  $('score').innerHTML=wins.map((x,p)=>`<li style="--c:${COLORS[p]}" class="${gone(p)?'off':''}"><b>${players>4&&p?'&nbsp;':NAMES[p]}</b><i>${[...Array(GOAL).keys()].map(i=>`<u class="${i<x?'on':''}"></u>`).join('')}</i></li>`).join('');}

/* ---------- drawing ---------- */
let pen=null;// {s: the train, c: where the finger came down, moved}
function step(s,c){const w=S.way[s],i=w.findIndex(x=>same(x,c));
  if(i>=0){if(i<w.length-1){w.length=i+1;S.rev++;}return true;}
  const e=w[w.length-1];if(far(e,c)!==1||closed(s,c)||same(e,EXIT))return false;
  if(same(c,EXIT)&&!w.some(x=>same(x,S.stops[s]))){say('لازم تمر على محطتك أول');return false;}
  w.push(c);S.rev++;return true;}
function trace(s,c){for(let n=0;n<30;n++){const w=S.way[s],e=w[w.length-1];if(same(e,c))return;if(w.some(x=>same(x,c))){step(s,c);return;}
    const dx=c[0]-e[0],dy=c[1]-e[1],h=dx&&[e[0]+Math.sign(dx),e[1]],v=dy&&[e[0],e[1]+Math.sign(dy)];if(!(Math.abs(dx)>=Math.abs(dy)?[h,v]:[v,h]).filter(Boolean).some(q=>step(s,q)))return;}}
function drawTo(c){const s=pen.s,r=S.rev;if(!clock)clock=.001;if(!pen.moved){pen.moved=true;step(s,pen.c);}trace(s,c);if(S.rev===r)return;
  const h=S.halt[s];if(h&&!S.way[s].some(x=>same(x,h)))S.halt[s]=null;
  say(done()?'المس سكتك إذا تبي وقفة سرية':ready(s)?'باقي قطارك الثاني':S.way[s].some(x=>same(x,S.stops[s]))?'الحين وصلها للمخرج':'مر على محطتك');ui();}
const at=e=>{const r=$('stage').getBoundingClientRect();return look.pick(e.clientX-r.left,e.clientY-r.top);},stage=$('stage');
stage.addEventListener('pointerdown',e=>{if(S.phase!=='draw')return;const c=at(e);if(!c)return;
  const end=s=>S.way[s][S.way[s].length-1],on=S.mine.filter(s=>S.way[s].some(x=>same(x,c)));let s=on.find(i=>same(end(i),c)&&!ready(i))??on[0];
  if(s==null)s=S.mine.filter(i=>!ready(i)&&far(end(i),c)<=2).sort((a,b)=>far(end(a),c)-far(end(b),c))[0];if(s==null)return;
  pen={s,c:on.includes(s)?c:end(s),moved:false,tap:on.includes(s)};stage.setPointerCapture(e.pointerId);if(!pen.tap)drawTo(c);});
stage.addEventListener('pointermove',e=>{if(!pen)return;const c=at(e);if(c&&(pen.moved||!same(c,pen.c)))drawTo(c);});
stage.addEventListener('pointerup',()=>{// a tap on a finished track: the secret halt
  if(pen&&pen.tap&&!pen.moved&&S.phase==='draw'&&ready(pen.s)&&!same(pen.c,EXIT)&&!same(pen.c,S.gates[pen.s])){const h=S.halt[pen.s];S.halt[pen.s]=h&&same(h,pen.c)?null:pen.c;S.rev++;say(S.halt[pen.s]?'قطارك بيوقف هنا لحظة':'انلغت الوقفة');}pen=null;});
stage.addEventListener('pointercancel',()=>{pen=null;});
function finish(s){S.way[s]=ready(s)?S.way[s]:plan(s,1.6,false,S.way[s])||plan(s,1.6);}

/* ---------- the run ---------- */
function launch(){pen=null;S.mine.forEach(finish);
  S.way.forEach((w,s)=>{if(!w){S.way[s]=plan(s,1.6,Math.random()<.7)||plan(s,0);if(Math.random()<.3)S.halt[s]=S.way[s][2+Math.floor(Math.random()*(S.way[s].length-4))];}});
  S.trains=S.way.map((w,s)=>{const o=out(S.gates[s]),g=w[0],h=S.halt[s];return {s,path:[[g[0]+2*o[0],g[1]+2*o[1]],[g[0]+o[0],g[1]+o[1]],...w],u:0,out:0,held:0,halt:h?w.findIndex(c=>same(c,h))+2:-1};});
  S.phase='run';S.time=0;S.rev++;say('انكشفت السكك');ui();}
const nm=s=>S.who[s]?NAMES[S.who[s]]:'قطارك';
function run(dt){S.time+=dt;S.reveal=Math.min(1,S.time/.9);if(S.time<1.1)return;
  for(let left=Math.min(dt,.1);left>1e-4;left-=.02){const d=Math.min(left,.02);
    for(const t of S.trains){if(t.out)continue;if(t.held>0){t.held-=d;continue;}t.held=0;const n=t.u+d*SPEED;if(t.halt>=0&&n>=t.halt){t.u=t.halt;t.halt=-1;t.held=HOLD;}else t.u=Math.min(t.path.length-1,n);}
    const L=S.trains.filter(t=>!t.out).map(t=>({t,cars:[...Array(CARS).keys()].map(k=>pos(t.path,t.u-k*GAP))})),hit=new Map();
    for(const a of L)for(const b of L){if(a===b||a.t.u<1.6||a.t.held>0)continue;// who stands still rams nobody
      b.cars.forEach((c,k)=>{if(b.t.u-k*GAP<1.4||hit.has(a.t))return;if(Math.hypot(a.cars[0].x-c.x,a.cars[0].y-c.y)<(k?.46:.56))hit.set(a.t,{by:b.t.s,x:(a.cars[0].x+c.x)/2,y:(a.cars[0].y+c.y)/2,head:k===0&&!(b.t.held>0)});});}
    for(const [t,h] of hit){t.out=S.time;S.crash.push({...h,s:t.s,t:S.time});}
    if(hit.size){const [t,h]=[...hit].find(([q])=>S.who[q.s]===0)||[...hit][0];say(h.head?`${nm(t.s)} و${nm(h.by)} تصادموا وطلعوا`:`${nm(t.s)} صدم ${nm(h.by)} وطلع`);ui();}
    const w=S.trains.find(t=>!t.out&&t.u>=t.path.length-1);
    if(w){S.win=w.s;const p=S.who[w.s];wins[p]++;S.phase='end';S.endAt=S.time;say(over()?(p?`${NAMES[p]} فاز باللعبة`:'فزت باللعبة'):p?`${NAMES[p]} وصل أول`:'وصلت أول، الجولة لك');ui();return;}
    if(S.trains.every(t=>t.out)){S.phase='end';S.endAt=S.time;say('الكل طلع، تنعاد الجولة');ui();return;}}}

/* ---------- the page ---------- */
$('count').innerHTML=[2,3,4,5,6,7,8].map(n=>`<option value="${n}">${n===2?'لاعبين':AR(n)+' لاعبين'}</option>`).join('');
function seats(n){players=n;wins=[];$('count').value=n;start();}
$('count').addEventListener('change',e=>seats(+e.target.value));
$('go').addEventListener('click',()=>{if(S.phase==='end')start();else if(S.phase==='draw'&&done())launch();});
$('auto').addEventListener('click',()=>{for(const s of S.mine){S.way[s]=plan(s,1.6,Math.random()<.5)||plan(s,0);S.halt[s]=null;}S.rev++;clock||=.001;say('المس سكتك إذا تبي وقفة سرية');ui();});
function tags(){const on=S.phase==='draw'&&S.mine.every(s=>S.way[s].length<2)&&players>2;[S.gates[0],S.stops[0],EXIT].forEach((c,i)=>{const t=$('t'+i);t.hidden=!on;if(!on)return;
  const p=look.project(c[0],c[1]),w=stage.clientWidth,h=t.offsetWidth/2;t.style.transform=`translate(${Math.max(4,Math.min(w-2*h-4,p[0]-h))}px,${p[1]-p[2]*.62-t.offsetHeight}px)`;});}
function frame(now){const real=Math.min(2,(now-last)/1000),dt=Math.min(.05,real);last=now;
  if(S.phase==='draw'&&clock){const a=Math.ceil(DRAW-clock);clock+=real;if(clock>=DRAW)launch();else if(Math.ceil(DRAW-clock)!==a)ui();}
  if(S.phase==='run')run(dt);else if(S.phase==='end')S.time+=dt;look.draw(S,dt,now/1000);tags();requestAnimationFrame(frame);}
look=makeLook($('c'),pos,out);
let wide=null;const size=()=>{const r=stage.getBoundingClientRect(),w=r.width>r.height;if(wide!==null&&w!==wide){wide=w;start();}wide=w;look.size(r.width,r.height,Math.min(2,devicePixelRatio||1));};
self.demo={plan:s=>plan(s,1.6),get S(){return S;},get look(){return look;},seats,sim(n){const l=look;look={setup(){}};players=n;wins=[];start();for(const s of S.mine)S.way[s]=plan(s,1.6,Math.random()<.7)||plan(s,0);launch();while(S.phase==='run')run(.05);const r=S.win==null?-1:S.who[S.win];look=l;return r;}};
seats(4);size();new ResizeObserver(size).observe(stage);requestAnimationFrame(frame);
}
