/* =====================================================================================================
   سكة الخطر (rail), the owner's game. Everyone draws a track in secret at the same time: from their gate, by way of their
   station, to the exit all share. Then every train leaves at once. Who runs into another train is out (head on: both), the
   first one in takes the round, three rounds win. One secret halt on a track. Two players drive two trains each.
   The host decides the run (rlwSim) and every phone plays the same picture of it. The picture is js/rail3d.js (tools/rail),
   loaded when the game first opens; a phone that cannot show it gets the plain one (rlwFlat).
   ===================================================================================================== */
const RLW={SPEED:2.5,GAP:.86,CARS:3,DRAW:20,HOLD:1.1,LEAD:1.1,GOAL:3,MAXRD:25,SHOW:3.4,LATE:8};
const rlwMirror=(W,H,L)=>[...new Map(L.flatMap(([x,y])=>[[x,y],[W-1-x,y],[x,H-1-y],[W-1-x,H-1-y]]).map(c=>[c+'',c])).values()];
// the two fields (up to four trains, and up to eight): size, gates (each with the same shortest way) and three sets of rocks
const RLW_F=[{W:9,H:13,gates:[[2,12],[6,12],[2,0],[6,0]],blocks:[[[4,2],[1,6],[1,3]],[[4,3],[0,5],[2,6]],[[3,3],[0,2],[1,6]]]},
  {W:11,H:17,gates:[[2,16],[8,16],[2,0],[8,0],[0,2],[10,2],[0,14],[10,14]],blocks:[[[5,3],[1,8],[3,5]],[[5,1],[5,4],[2,8],[1,5]],[[4,3],[3,8],[1,6]]]}]
  .map(f=>({...f,blocks:f.blocks.map(b=>rlwMirror(f.W,f.H,b))}));
const RLW_D={U:[0,-1],D:[0,1],L:[-1,0],R:[1,0]};
const rlwKey=c=>c[0]+','+c[1],rlwSame=(a,b)=>a[0]===b[0]&&a[1]===b[1],rlwFar=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);
const rlwTrains=n=>n===2?4:n,rlwWho=(d,t)=>d.pl.length===2?t>>1:t,rlwMine=(d,s)=>s>=0&&s<d.pl.length?(d.pl.length===2?[2*s,2*s+1]:[s]):[];
// the field of a round as the rules see it
function rlwField(d){const f=RLW_F[d.fi]||RLW_F[0];return {W:f.W,H:f.H,exit:[(f.W-1)/2,(f.H-1)/2],blocks:f.blocks[d.bi]||f.blocks[0],gates:d.gt.map(i=>f.gates[i]),stops:d.st0};}
const rlwShut=(F,t,c)=>c[0]<0||c[1]<0||c[0]>=F.W||c[1]>=F.H||F.blocks.some(b=>rlwSame(b,c))||F.gates.some((g,i)=>i!==t&&rlwSame(g,c));
// a track as letters (the steps from the gate) and back as cells
const rlwCells=(F,t,w)=>{const o=[F.gates[t]];for(const k of w){const v=RLW_D[k],e=o[o.length-1];o.push([e[0]+v[0],e[1]+v[1]]);}return o;};
const rlwSteps=P=>P.slice(1).map((c,i)=>{const a=P[i],x=c[0]-a[0],y=c[1]-a[1];return x>0?'R':x<0?'L':y>0?'D':'U';}).join('');
// the shortest way from a to b on random costs (wild 0: truly the shortest)
function rlwRoute(F,t,a,b,used,wild){const N=F.W*F.H,id=c=>c[1]*F.W+c[0],dist=Array(N).fill(1e9),from=Array(N).fill(-1),cost=Array(N).fill(0),done=Array(N).fill(false),goal=id(b);
  const shut=Array(N).fill(false);for(const c of F.blocks)shut[id(c)]=true;F.gates.forEach((g,i)=>{if(i!==t)shut[id(g)]=true;});used.forEach(c=>{shut[id(c)]=true;});if(!rlwSame(b,F.exit))shut[id(F.exit)]=true;
  dist[id(a)]=0;const open=[id(a)];while(open.length){let m=0;for(let i=1;i<open.length;i++)if(dist[open[i]]<dist[open[m]])m=i;const c=open.splice(m,1)[0];if(done[c])continue;done[c]=true;if(c===goal)break;const x=c%F.W,y=(c-x)/F.W;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=F.W||Y>=F.H)continue;const n=Y*F.W+X;if(shut[n]||done[n])continue;cost[n]=cost[n]||1+Math.random()*wild;const v=dist[c]+cost[n];if(v<dist[n]){dist[n]=v;from[n]=c;open.push(n);}}}
  if(!done[goal])return null;const o=[];for(let c=goal;c>=0;c=from[c])o.unshift([c%F.W,(c-c%F.W)/F.W]);return o;}
// a whole track for train t. round: by way of a cell off the straight way. w0: goes on from what is drawn
function rlwPlan(F,t,wild,round,w0){for(let i=0;i<60;i++){const o=round&&i<45?[rnd(F.W),rnd(F.H)]:null;let w=w0?w0.slice():[F.gates[t]];const st=F.stops[t];
    if(o&&(rlwShut(F,t,o)||rlwSame(o,F.exit)||rlwSame(o,st)||w.some(c=>rlwSame(c,o))))continue;
    for(const v of [...(o?[o]:[]),...(w.some(c=>rlwSame(c,st))?[]:[st]),F.exit]){const q=rlwRoute(F,t,w[w.length-1],v,w.slice(0,-1),wild);if(!q){w=null;break;}w.push(...q.slice(1));}if(w)return w;if(!round&&!wild)return null;}return null;}
const rlwAny=(F,t,round)=>rlwPlan(F,t,1.6,round)||rlwPlan(F,t,0);
// a round's field: gates drawn by lot (some have more neighbours), rocks, and stations that make every shortest way equally long
function rlwRound(d){const n=rlwTrains(d.pl.length),fi=n>4?1:0,f=RLW_F[fi],ex=[(f.W-1)/2,(f.H-1)/2],all=f.gates.map((_,i)=>i),mir=(c,x,y)=>[x?f.W-1-c[0]:c[0],y?f.H-1-c[1]:c[1]];
  for(;;){const gt=shuffle(all).slice(0,n),bi=rnd(f.blocks.length),bl=f.blocks[bi],at=()=>[rnd(f.W),rnd(f.H)],ok=c=>!bl.some(b=>rlwSame(b,c))&&!f.gates.some(g=>rlwFar(g,c)<2)&&rlwFar(c,ex)>1,a=at(),b=at();if(!ok(a)||!ok(b))continue;
    // a: the station of the gates above and below, b: of those on the sides, each with its three mirrors
    const st0=gt.map(i=>{const g=f.gates[i],side=fi&&(g[0]===0||g[0]===f.W-1);return mir(side?b:a,g[0]>ex[0],g[1]>ex[1]);});
    if(st0.some((s,i)=>st0.some((t,j)=>j<i&&rlwFar(s,t)<(fi?1:2))))continue;
    const x={...d,fi,bi,gt,st0},F=rlwField(x),len=gt.map((_,t)=>(rlwPlan(F,t,0)||[]).length);if(!len[0]||len.some(l=>l!==len[0])||len[0]>(fi?18:14))continue;
    return {...x,ph:'draw',w:[],h:[],res:null,ts:0};}}
// a track somebody handed in: steps from the gate to the exit by way of the station, no cell twice, nothing shut
function rlwOk(F,t,w,h){if(typeof w!=='string'||w.length<2||w.length>F.W*F.H||!/^[UDLR]+$/.test(w))return false;const P=rlwCells(F,t,w),seen=new Set();
  for(let i=0;i<P.length;i++){const k=rlwKey(P[i]);if(seen.has(k)||i&&rlwShut(F,t,P[i])||i<P.length-1&&rlwSame(P[i],F.exit))return false;seen.add(k);}
  return rlwSame(P[P.length-1],F.exit)&&seen.has(rlwKey(F.stops[t]))&&(h===-1||Number.isInteger(h)&&h>0&&h<P.length-1);}
const rlwPick=(d,s,p)=>{if(d.ph!=='draw'||!pObj(p)||!Array.isArray(p.w)||!Array.isArray(p.h))return false;const m=rlwMine(d,s),F=rlwField(d);return p.w.length===m.length&&p.h.length===m.length&&m.every((t,i)=>rlwOk(F,t,p.w[i],p.h[i]));};

/* ---------- the run: where a train is at a time is one formula, so every phone sees the same ---------- */
const rlwOut=(F,g)=>g[1]===0?[0,-1]:g[1]===F.H-1?[0,1]:g[0]===0?[-1,0]:[1,0];
// the way of a train: two cells inside its tunnel, then its track
const rlwWay=(F,t,cells)=>{const g=F.gates[t],o=rlwOut(F,g);return [[g[0]+2*o[0],g[1]+2*o[1]],[g[0]+o[0],g[1]+o[1]],...cells];};
function rlwPos(P,u){const k=Math.max(0,Math.min(P.length-1,Math.round(u))),t=u-k+.5,s=1-t,B=P[k],A=P[k-1]||[2*B[0]-P[k+1][0],2*B[1]-P[k+1][1]],C=P[k+1]||[2*B[0]-A[0],2*B[1]-A[1]];
  const p=[(A[0]+B[0])/2,(A[1]+B[1])/2],q=[(C[0]+B[0])/2,(C[1]+B[1])/2];
  return {x:s*s*p[0]+2*s*t*B[0]+t*t*q[0],y:s*s*p[1]+2*s*t*B[1]+t*t*q[1],a:Math.atan2(s*(B[1]-p[1])+t*(q[1]-B[1]),s*(B[0]-p[0])+t*(q[0]-B[0]))};}
// how far along (in cells) at time t, and whether it stands at its halt (halt: a place on the way, or -1)
function rlwAt(len,halt,t){let x=(t-RLW.LEAD)*RLW.SPEED;if(x<=0)return [0,false];if(halt>=0&&x>=halt){if(x<halt+RLW.HOLD*RLW.SPEED)return [halt,true];x-=RLW.HOLD*RLW.SPEED;}return [Math.min(len-1,x),false];}
function rlwSim(F,ways,halts,dt=.02){const T=ways.map((w,t)=>w?{t,P:rlwWay(F,t,w),h:halts[t]>0?halts[t]+2:-1,out:false}:null).filter(Boolean),crash=[];
  for(let i=1;i<9000&&T.some(t=>!t.out);i++){const now=i*dt,L=T.filter(t=>!t.out);for(const q of L){[q.u,q.still]=rlwAt(q.P.length,q.h,now);q.cars=[0,1,2].map(k=>rlwPos(q.P,q.u-k*RLW.GAP));}
    const hit=[];for(const a of L){if(a.u<1.6||a.still)continue;// who stands still rams nobody
      let f=null;for(const b of L){if(a===b||f)continue;for(let k=0;k<RLW.CARS&&!f;k++){if(b.u-k*RLW.GAP<1.4)continue;const c=b.cars[k],e=a.cars[0];if(Math.hypot(e.x-c.x,e.y-c.y)<(k?.46:.56))f=[a.t,b.t,+now.toFixed(2),+((e.x+c.x)/2).toFixed(2),+((e.y+c.y)/2).toFixed(2),k===0&&!b.still?1:0];}}if(f)hit.push([a,f]);}
    for(const [a,f] of hit){a.out=true;crash.push(f);}
    const w=L.find(q=>!q.out&&q.u>=q.P.length-1);if(w)return {crash,win:w.t,t:+now.toFixed(2)};}
  return {crash,win:-1,t:crash.length?crash[crash.length-1][2]:RLW.LEAD};}

/* ---------- this phone: the drawing finger, the clock, the picture ---------- */
const RLWU={};// box (the picture's own element, moved into the page's stage), look, key, V (what the picture shows), way, halt, end, say
const rlwDone=()=>{const U=RLWU;return !!U.F&&U.mine.length>0&&U.mine.every(t=>rlwSame(U.way[t][U.way[t].length-1],U.F.exit));};
const rlwReady=t=>rlwSame(RLWU.way[t][RLWU.way[t].length-1],RLWU.F.exit);
function rlwSay(t){if(RLWU.say===t)return;RLWU.say=t;RLWU.dirty=true;}
function rlwTurn(c){return c&&RLWU.wide?[c[1],c[0]]:c;}
const RLW_VER=(()=>{try{const s=document.querySelector('script[src*="n-rail.js"]');return (/\?v=\d+/.exec(s.getAttribute('src'))||[''])[0];}catch(e){return '';}})();
function rlwLoad(cb){if(window.RAIL3D)return cb(window.RAIL3D);if(RLWU.wait)return;RLWU.wait=true;const s=document.createElement('script'),go=()=>{RLWU.wait=false;cb(window.RAIL3D||rlwFlat);};s.onload=go;s.onerror=go;s.src='js/rail3d.js'+RLW_VER;document.head.appendChild(s);}
function rlwBox(){const U=RLWU;if(U.box)return;const b=document.createElement('div');b.style.cssText='position:absolute;inset:0;touch-action:none';
  U.tags=['بوابتك','محطتك','المخرج'].map(t=>{const e=document.createElement('span');e.textContent=t;e.style.cssText='position:absolute;left:0;top:0;padding:2px 9px;border-radius:9px;background:#17233A;color:#fff;font:700 13px/1.4 inherit;font-family:inherit;pointer-events:none;white-space:nowrap;visibility:hidden';b.appendChild(e);return e;});
  U.box=b;const at=e=>{const r=b.getBoundingClientRect();return U.look?rlwTurn(U.look.pick(e.clientX-r.left,e.clientY-r.top)):null;};
  b.addEventListener('pointerdown',e=>{if(!U.can)return;const c=at(e);if(!c)return;const end=t=>U.way[t][U.way[t].length-1],on=U.mine.filter(t=>U.way[t].some(x=>rlwSame(x,c)));let t=on.find(i=>rlwSame(end(i),c)&&!rlwReady(i))??on[0];
    if(t==null)t=U.mine.filter(i=>!rlwReady(i)&&rlwFar(end(i),c)<=2).sort((p,q)=>rlwFar(end(p),c)-rlwFar(end(q),c))[0];if(t==null)return;
    U.pen={t,c:on.includes(t)?c:end(t),moved:false,tap:on.includes(t)};try{b.setPointerCapture(e.pointerId);}catch(x){}if(!U.pen.tap)rlwDraw(c);e.preventDefault();});
  b.addEventListener('pointermove',e=>{if(!U.pen||!U.can)return;const c=at(e);if(c&&(U.pen.moved||!rlwSame(c,U.pen.c)))rlwDraw(c);});
  b.addEventListener('pointerup',()=>{const p=U.pen;U.pen=null;// a tap on a finished track: the secret halt
    if(p&&p.tap&&!p.moved&&U.can&&rlwReady(p.t)){const i=U.way[p.t].findIndex(x=>rlwSame(x,p.c));if(i>0&&i<U.way[p.t].length-1){U.halt[p.t]=U.halt[p.t]===i?-1:i;U.rev++;rlwSay(U.halt[p.t]>0?'قطارك بيوقف هنا لحظة':'انلغت الوقفة');}}rlwFlush();});
  b.addEventListener('pointercancel',()=>{U.pen=null;});}
function rlwFlush(){if(RLWU.dirty){RLWU.dirty=false;render();}}
// one cell more, or back to a cell already drawn
function rlwStep(t,c){const U=RLWU,w=U.way[t],i=w.findIndex(x=>rlwSame(x,c));
  if(i>=0){if(i<w.length-1){w.length=i+1;U.rev++;}return true;}
  const e=w[w.length-1];if(rlwFar(e,c)!==1||rlwShut(U.F,t,c)||rlwSame(e,U.F.exit))return false;
  if(rlwSame(c,U.F.exit)&&!w.some(x=>rlwSame(x,U.F.stops[t]))){rlwSay('لازم تمر على محطتك أول');return false;}
  w.push(c);U.rev++;return true;}
function rlwDraw(c){const U=RLWU,t=U.pen.t,r=U.rev;if(!U.pen.moved){U.pen.moved=true;rlwStep(t,U.pen.c);}
  for(let n=0;n<30;n++){const w=U.way[t],e=w[w.length-1];if(rlwSame(e,c))break;if(w.some(x=>rlwSame(x,c))){rlwStep(t,c);break;}
    const dx=c[0]-e[0],dy=c[1]-e[1],h=dx&&[e[0]+Math.sign(dx),e[1]],v=dy&&[e[0],e[1]+Math.sign(dy)];if(!(Math.abs(dx)>=Math.abs(dy)?[h,v]:[v,h]).filter(Boolean).some(q=>rlwStep(t,q)))break;}
  if(U.rev!==r){if(U.halt[t]>=U.way[t].length-1)U.halt[t]=-1;U.dirty=true;rlwSay(rlwDone()?'المس سكتك إذا تبي وقفة سرية':rlwReady(t)?'باقي قطارك الثاني':U.way[t].some(x=>rlwSame(x,U.F.stops[t]))?'الحين وصلها للمخرج':'مر على محطتك');}rlwFlush();}
// hand the tracks in; what is not finished when the time is up is finished for the player
function rlwSend(d,v){const U=RLWU;U.can=false;U.pen=null;U.mine.forEach(t=>{if(!rlwReady(t)){U.way[t]=rlwPlan(U.F,t,1.6,false,U.way[t])||rlwAny(U.F,t);if(U.halt[t]>=U.way[t].length-1)U.halt[t]=-1;U.rev++;}});
  U.sent=U.key;simulPick(d,v,{w:U.mine.map(t=>rlwSteps(U.way[t])),h:U.mine.map(t=>U.halt[t])});}
// a new round, a new phase or another player holding the phone: the picture starts afresh
function rlwSetup(d,v,key){const U=RLWU,F=U.F=rlwField(d),n=F.gates.length,run=d.ph==='run',m=run?rlwMine(d,v):d.out[v]==='1'?[]:rlwMine(d,v),T=rlwTurn;U.key=key;U.pen=null;U.rev=1;U.mine=m;U.t0=0;U.seen=0;
  U.way=F.gates.map((g,t)=>run?(d.w[t]?rlwCells(F,t,d.w[t]):null):m.includes(t)?[g]:null);U.halt=F.gates.map((_,t)=>run?d.h[t]??-1:-1);U.end=run?0:Date.now()+RLW.DRAW*1000;U.say=run?'انكشفت السكك':'';
  const who=F.gates.map((_,t)=>rlwWho(d,t)),lite=c=>{const k=parseInt(c.slice(1),16),f=x=>Math.round(x+(255-x)*.45);return '#'+[k>>16,k>>8&255,k&255].map(x=>f(x).toString(16).padStart(2,'0')).join('');};
  U.V={W:U.wide?F.H:F.W,H:U.wide?F.W:F.H,exit:T(F.exit),blocks:F.blocks.map(T),gates:F.gates.map(T),stops:F.stops.map(T),who,mine:m,col:who.map((s,t)=>d.pl.length===2&&t%2?lite(COLS[d.pl[s]]):COLS[d.pl[s]]),phase:run?'run':'draw',reveal:0,trains:null,crash:[],time:0,win:null,endAt:0};
  rlwSync();if(run)U.V.trains=U.way.map((w,t)=>w?{s:t,path:rlwWay(F,t,w).map(T),halt:U.halt[t]>0?U.halt[t]+2:-1,u:0,out:0,held:0}:null).filter(Boolean);U.look.setup(U.V);}
function rlwSync(){const U=RLWU;U.V.way=U.way.map(w=>w&&w.map(rlwTurn));U.V.halt=U.halt.map((h,t)=>h>0&&U.way[t]?rlwTurn(U.way[t][h]):null);U.V.rev=U.rev;}
function rlwFrame(now){const U=RLWU,d=S.st.d;if(!U.box.isConnected||S.st.g!=='rail'||!d||!U.look){U.on=false;setTimeout(()=>{if(!U.on&&U.look){U.look.free();U.cv.remove();U.look=null;U.key=null;}},8000);return;}
  requestAnimationFrame(rlwFrame);if(fxLite()&&now-U.last<30)return;const dt=Math.min(.05,(now-(U.last||now))/1000);U.last=now;const V=U.V;if(!V)return;
  if(U.can&&Date.now()>=U.end){rlwSend(d,U.v);return;}if(V.rev!==U.rev)rlwSync();
  if(V.phase==='run'&&d.res){if(!U.t0)U.t0=now;const t=V.time=(now-U.t0)/1000,R=d.res,T=V.win==null?Math.min(t,R.t):R.t;V.reveal=Math.min(1,t/.9);
    for(const q of V.trains){const c=R.crash.find(x=>x[0]===q.s),e=c&&c[2]<=t?c[2]:T;[q.u,q.held]=rlwAt(q.path.length,q.halt,e);if(c&&c[2]<=t)q.out=c[2];}
    while(U.seen<R.crash.length&&R.crash[U.seen][2]<=t){const c=R.crash[U.seen++],p=rlwTurn([c[3],c[4]]);V.crash.push({s:c[0],by:c[1],x:p[0],y:p[1]});if(U.mine.includes(c[0]))buzz();sfx('pop');const N=x=>nm(d,V.who[x]);rlwSay(c[5]?`${N(c[0])} و${N(c[1])} تصادموا وطلعوا`:`${N(c[0])} صدم ${N(c[1])} وطلع`);}
    if(!V.endAt&&t>=R.t){V.endAt=t;if(R.win>=0){V.win=R.win;rlwSay(`${nm(d,V.who[R.win])} وصل أول`);sfx(U.mine.includes(R.win)?'win':'turn');}else rlwSay('الكل طلع، تنعاد الجولة');}
    rlwFlush();}
  U.look.draw(V,dt,now/1000);rlwTags();}
function rlwTags(){const U=RLWU,V=U.V,on=V.phase==='draw'&&U.can&&U.mine.length===1&&U.way[U.mine[0]].length<2,m=U.mine[0];[on&&V.gates[m],on&&V.stops[m],on&&V.exit].forEach((c,i)=>{const e=U.tags[i];e.style.visibility=on?'visible':'hidden';if(!on)return;
  const p=U.look.project(c[0],c[1]),w=U.box.clientWidth,h=e.offsetWidth/2;e.style.transform=`translate(${Math.max(4,Math.min(w-2*h-4,p[0]-h)).toFixed(1)}px,${Math.max(2,p[1]-p[2]*.62-e.offsetHeight).toFixed(1)}px)`;});}
function rlwSize(){const U=RLWU,w=U.box.clientWidth,h=U.box.clientHeight;if(!w||!h||!U.look)return;const wide=w>h*1.1;if(U.w===w&&U.h===h&&U.wide===wide)return;U.w=w;U.h=h;const turn=U.wide!==wide;U.wide=wide;
  U.look.size(w,h,Math.min(fxLite()?1.5:2,window.devicePixelRatio||1));if(turn&&U.V){// the same map, turned: what is drawn stays
    const o=[U.way,U.halt,U.end,U.say,U.t0];rlwSetup(S.st.d,U.v,U.key);[U.way,U.halt,U.end,U.say,U.t0]=o;U.rev++;}else if(U.V)U.look.draw(U.V,0,(U.last||0)/1000);}
function rlwStart(d,v,my){const U=RLWU,host=app.querySelector('.rlw-stage');if(!host)return;rlwBox();
  const root=host.shadowRoot||host.attachShadow({mode:'open'});if(U.box.parentNode!==root)root.appendChild(U.box);
  if(!U.look){rlwLoad(mk=>{if(U.look||!U.box.isConnected)return;const make=f=>{U.cv=document.createElement('canvas');U.cv.style.cssText='position:absolute;inset:0;width:100%;height:100%';U.box.insertBefore(U.cv,U.box.firstChild);return f(U.cv,rlwPos,g=>rlwOut(U.V,g),fxLite());};
      try{U.look=make(mk);}catch(e){if(U.cv)U.cv.remove();U.look=make(rlwFlat);}U.w=0;U.key=null;render();});return;}
  const key=[d.gid,d.rd,d.ph,v].join(':');U.v=v;if(U.wide==null)U.wide=U.box.clientWidth>U.box.clientHeight*1.1;const fresh=U.key!==key;if(fresh)rlwSetup(d,v,key);rlwSize();U.can=my&&d.ph==='draw'&&U.mine.length>0&&U.sent!==key;
  if(!U.ro&&window.ResizeObserver){U.ro=new ResizeObserver(rlwSize);U.ro.observe(U.box);}if(!U.on){U.on=true;U.last=0;requestAnimationFrame(rlwFrame);}if(fresh)render();}
// the plain picture (no 3D on this phone): the same field from above
function rlwFlat(cv,pos,out){const g=cv.getContext('2d');let S,w=1,h=1,k=10,ox=0,oy=0,r=1;const X=c=>ox+(c+.5)*k,Y=c=>oy+(c+.5)*k,INK='#17233A',dot=(x,y,z,c,l)=>{g.beginPath();g.arc(x,y,z,0,7);if(c){g.fillStyle=c;g.fill();}if(l){g.lineWidth=l;g.strokeStyle=INK;g.stroke();}};
  const fit=()=>{if(!S)return;k=Math.min(w/(S.W+.6),h/(S.H+1.6));ox=(w-k*S.W)/2;oy=(h-k*S.H)/2;};
  return {size(a,b,d){w=a;h=b;r=d;cv.width=a*d;cv.height=b*d;fit();},setup(s){S=s;fit();},pick(x,y){const c=Math.floor((x-ox)/k),e=Math.floor((y-oy)/k);return c>=0&&e>=0&&c<S.W&&e<S.H?[c,e]:null;},project:(c,e)=>[X(c),Y(e),k],free(){},
    draw(s){S=s;g.setTransform(r,0,0,r,0,0);g.fillStyle='#F4CE86';g.fillRect(0,0,w,h);for(let x=0;x<=s.W;x++)for(let y=0;y<=s.H;y++)dot(ox+x*k,oy+y*k,1.4,'#C99A5C');
      s.blocks.forEach(c=>dot(X(c[0]),Y(c[1]),k*.36,'#B99A86',2));dot(X(s.exit[0]),Y(s.exit[1]),k*.46,'#FFC93C',2.5);dot(X(s.exit[0]),Y(s.exit[1]),k*.2,INK);
      s.gates.forEach((c,i)=>{const o=out(c);g.fillStyle=s.col[i];g.strokeStyle=INK;g.lineWidth=2;const x=X(c[0]+o[0]*.62),y=Y(c[1]+o[1]*.62),a=o[0]?k*.3:k*.8,b=o[0]?k*.8:k*.3;g.fillRect(x-a/2,y-b/2,a,b);g.strokeRect(x-a/2,y-b/2,a,b);});
      s.stops.forEach((c,i)=>{const m=s.mine.includes(i);dot(X(c[0]),Y(c[1]),k*(m?.36:.26),'#fff',2);dot(X(c[0]),Y(c[1]),k*(m?.24:.16),s.col[i]);});
      s.way.forEach((P,i)=>{if(!P)return;const all=s.mine.includes(i)?1:s.reveal,o=out(s.gates[i]),n=P.length*all;g.lineCap=g.lineJoin='round';for(const [c,z] of [[INK,.24],[s.col[i],.14]]){g.beginPath();g.moveTo(X(s.gates[i][0]+o[0]*.5),Y(s.gates[i][1]+o[1]*.5));P.forEach((q,j)=>{if(j<n)g.lineTo(X(q[0]),Y(q[1]));});g.lineWidth=k*z;g.strokeStyle=c;g.stroke();}
        const q=s.halt[i];if(q&&(s.mine.includes(i)||s.reveal===1)){dot(X(q[0]),Y(q[1]),k*.2,'#EC6158',2);}});
      if(s.trains)for(const t of s.trains)for(let c=2;c>=0;c--){const u=t.u-c*.86;if(u<.92||t.out&&s.time-t.out>.6)continue;const p=pos(t.path,u);g.save();g.translate(X(p.x),Y(p.y));g.rotate(p.a);g.fillStyle=s.col[t.s];g.strokeStyle=INK;g.lineWidth=2;g.fillRect(-k*.36,-k*.22,k*.72,k*.44);g.strokeRect(-k*.36,-k*.22,k*.72,k*.44);if(!c)dot(k*.1,0,k*.1,'#FFC93C',1.5);g.restore();}}};}

GAMES.rail={name:'سكة الخطر',cat:'party',lbc:'#C9803A',teams:'none',noTimer:true,noTurn:true,
  icon:`<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#F4CE86"/><path d="M-6 78H46Q62 78 62 62V-6" fill="none" stroke="#17233A" stroke-width="21"/><path d="M-6 78H46Q62 78 62 62V-6" fill="none" stroke="#F4CE86" stroke-width="15"/><path d="M4 66v24M18 66v24M32 66v24M50 52h24M50 38h24M50 24h24M50 10h24" stroke="#A2622F" stroke-width="4"/><path d="M-6 71H46Q55 71 55 62V-6M-6 85H46Q69 85 69 62V-6" fill="none" stroke="#17233A" stroke-width="3"/><g stroke="#17233A" stroke-width="3" stroke-linejoin="round"><rect x="46" y="6" width="32" height="26" rx="5" fill="#4AB1E8"/><rect x="8" y="52" width="40" height="30" rx="6" fill="#EC6158"/><rect x="12" y="38" width="17" height="18" rx="3" fill="#EC6158"/><rect x="16" y="42" width="9" height="8" rx="1.500" fill="#FFF2CF"/><path d="M36 52V40h8v12" fill="#17233A"/><circle cx="18" cy="84" r="6" fill="#FFC93C"/><circle cx="38" cy="84" r="6" fill="#FFC93C"/><path d="M48 70l9 12H48z" fill="#FFC93C"/></g></svg>`,
  init:n=>({rd:0,ph:'draw',fi:0,bi:0,gt:[],st0:[],pts:Array(n).fill(0),w:[],h:[],res:null,ts:0,last:''}),
  start:d=>rlwRound(d),
  simulNow:d=>d.ph==='draw',viewer:d=>d.ph==='draw'?simulViewer(d):null,
  privOk:pickOk(rlwPick),net:{local:['auto']},redeal:d=>d,
  points:d=>d.pts,
  status(d,ctx){if(d.win!=null)return '';const U=RLWU,v=ctx.v,key=[d.gid,d.rd,d.ph,v].join(':'),say=U.key===key?U.say:'';if(d.ph==='run')return say||'انكشفت السكك';
    return ctx.my&&v>=0&&d.out[v]!=='1'?say||(d.pl.length===2?'ارسم سكة لكل قطار من قطاريك':'ارسم لمحطتك ثم المخرج'):'ننتظر الباقين يرسمون';},
  render(d,ctx){const U=RLWU,v=ctx.v,key=[d.gid,d.rd,d.ph,v].join(':'),my=ctx.my&&d.win==null&&d.ph==='draw'&&v>=0&&d.out[v]!=='1',up=U.key===key;
    return `<div class="rlw"><div class="rlw-stage" data-k="rlw"></div><div class="acts rlw-acts ${my?'':'off'}"><button class="btn soft" data-ga="auto" ${my?'':'disabled'}>ارسم لي</button><button class="btn navy" data-ga="go" ${my&&up&&rlwDone()?'':'disabled'}>انطلق ${my&&up&&U.end?`<b data-until="${U.end}">${Math.max(0,Math.ceil((U.end-Date.now())/1000))}</b>`:''}</button></div></div>`;},
  click(a,i,d,ctx){if(!ctx.my||d.win!=null||d.ph!=='draw')return;const U=RLWU,v=ctx.v;if(U.key!==[d.gid,d.rd,d.ph,v].join(':'))return;
    if(a==='auto'){U.pen=null;for(const t of U.mine){U.way[t]=rlwAny(U.F,t,Math.random()<.5);U.halt[t]=-1;}U.rev++;U.say='المس سكتك إذا تبي وقفة سرية';render();return;}
    if(a==='go'&&rlwDone())rlwSend(d,v);},
  resolve(d,picks){const F=rlwField(d),n=F.gates.length,w=Array(n).fill(''),h=Array(n).fill(-1);
    d.pl.forEach((_,s)=>{if(d.out[s]==='1')return;const p=rlwPick(d,s,picks[s])?picks[s]:null;rlwMine(d,s).forEach((t,j)=>{w[t]=p?p.w[j]:rlwSteps(rlwAny(F,t));h[t]=p?p.h[j]:-1;});});
    return {...d,ph:'run',w,h,res:rlwSim(F,w.map((x,t)=>x?rlwCells(F,t,x):null),h),ts:Date.now(),last:''};},
  // the host's clock: a phone that never handed in is not waited for, and after the run the next round comes
  host(d){if(d.win!=null)return null;if(d.ph==='draw'){if(S.mode!=='online'||Date.now()-roundAt()<(RLW.DRAW+RLW.LATE)*1000)return null;return this.resolve(d,simulPicks(d).map(x=>x===undefined?null:x));}
    if(d.ph!=='run'||!d.res||Date.now()-d.ts<(d.res.t+RLW.SHOW)*1000)return null;const pts=[...d.pts],s=d.res.win>=0?rlwWho(d,d.res.win):-1;if(s>=0&&d.out[s]!=='1')pts[s]++;const x={...d,pts,rd:d.rd+1};
    if(s>=0&&pts[s]>=RLW.GOAL)return {...d,pts,win:s};if(x.rd>=RLW.MAXRD)return {...d,pts,win:mostPts(pts,d)};return rlwRound(x);},
  bot:d=>d,
  // the easy bot draws any way there; the others run their ideas against tracks the rest might draw, and take the one that gets in most
  botPick(d,s,lv){const F=rlwField(d),m=rlwMine(d,s),n=F.gates.length,idea=()=>({w:m.map(t=>rlwAny(F,t,Math.random()<.6)),h:null}),halt=q=>{q.h=q.w.map(w=>Math.random()<.35&&w.length>5?2+rnd(w.length-4):-1);return q;},pack=q=>({w:q.w.map(rlwSteps),h:q.h});
    if(lv===1)return pack(halt(idea()));const big=n>4,K=lv===3?big?9:14:4,N=lv===3?big?7:12:4,others=[...Array(N)].map(()=>F.gates.map((_,t)=>m.includes(t)||d.out[rlwWho(d,t)]==='1'?null:{w:rlwAny(F,t,Math.random()<.5),h:Math.random()<.2?3:-1}));
    let best=null;for(let k=0;k<K;k++){const q=halt(k?idea():{w:m.map(t=>rlwPlan(F,t,.6))}),v=others.reduce((a,o)=>{const W=o.map(x=>x&&x.w),H=o.map(x=>x?x.h:-1);m.forEach((t,j)=>{W[t]=q.w[j];H[t]=q.h[j];});const r=rlwSim(F,W,H,.08);return a+(m.includes(r.win)?1:0)-.1*r.crash.filter(c=>m.includes(c[0])).length;},0);if(!best||v>best[0])best=[v,q];}
    return pack(best[1]);},
  botDelay:(d,s,lv)=>5000+rnd(5000),
  after(d){const c=mkCtx();rlwStart(d,c.v==null?-1:c.v,!!c.my&&d.win==null);}
};
HELP.rail='قطارات عيال الحارة كلها رايحة لنفس المخرج. ارسم سكتك بإصبعك وبالسر: من بوابتك، وتمر على محطتك، وتنتهي عند المخرج اللي بالوسط. عندك 20 ثانية، ولو ما كمّلتها تنرسم لك. ما تمر سكتك على الصخور ولا على بوابة غيرك ولا على نفسها، بس تقدر تقاطع سكك الباقين. تبي تخدعهم؟ المس سكتك بعد ما تخلص وحط وقفة سرية وحدة، وقطارك يوقف عندها لحظة. بعدها تنكشف السكك وتنطلق القطارات سوا بنفس السرعة: اللي يصدم قطار غيره يطلع، ولو تصادموا راس براس يطلعون الاثنين، واللي واقف ما ينحسب صادم. أول قطار يدخل المخرج ياخذ الجولة، ولو طلع الكل تنعاد. أول من ياخذ 3 جولات يفوز، ولو طالت إلى 25 جولة يفوز الأكثر، ولو تساووا تعادل. مع لاعبين اثنين كل واحد عنده قطارين وسكتين. المحطات والبوابات تتغير كل جولة، وطريق الكل أقصره نفس الطول.';
