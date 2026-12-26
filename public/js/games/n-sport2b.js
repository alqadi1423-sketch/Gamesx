'use strict';
/* n-sport2b: سباق الخيل، الصقور، الحداق، سباق السفن الشراعية، قفز الحواجز، الحجلة. Uses the helpers of n-sport2.js
   (the stop meter r2*, the round order, the winners with teams). The luck is drawn on the host, from the player's input. */

/* =================================================================
   سباق الخيل: 5 races. Before each race everyone bets at the same time (hidden until the race): a horse, win or place
   (first two), and how much. The book prices the horses on their rating and form only; the going suits some horses
   more than others, so a careful reader finds value. The race is run on the host. The richest after 5 races wins.
   ================================================================= */
const HR_NM=['البرق','الريح','الشهاب','الأصيل','العاصفة','السهم','النجم','الغزال','الفارس','الصقر','الوميض','الظافر','الكحيلة','الدهماء'];
const HR_C=['#E5483F','#2F80ED','#F2C230','#2E9A62','#9C7BD6','#F28C28','#E57AAE','#1E2328'];
const HR_G=['☀️ جاف','🌦️ لين','🌧️ ثقيل'];
const hrPerf=(h,tc,g)=>h[1]+h[2]+(h[3]===tc?5:Math.abs(h[3]-tc)===2?-4:0)+g*7;
// the chances of each horse to win and to be in the first two, played out a number of times (seeded, so the same everywhere)
function hrProb(hs,tc,R,N,book){const w=hs.map(()=>0),p=hs.map(()=>0);const g=()=>{let u=0;while(!u)u=R();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*R());};
  for(let k=0;k<N;k++){const pf=hs.map(h=>book?h[1]+h[2]+g()*7:hrPerf(h,tc,g()));const o=pf.map((_,i)=>i).sort((a,b)=>pf[b]-pf[a]);w[o[0]]++;p[o[0]]++;p[o[1]]++;}
  return {w:w.map(x=>x/N),p:p.map(x=>x/N)};}
function hrNew(d,rd){const R=Math.random,used=new Set(),hs=[];while(hs.length<6){const k=Math.floor(R()*HR_NM.length);if(used.has(k))continue;used.add(k);hs.push([k,62+Math.floor(R()*16),Math.floor(R()*5)-2,Math.floor(R()*3)]);}
  const tc=Math.floor(R()*3),B=hrProb(hs,tc,mulberry(seedOf(d.gid+':hb'+rd)),1500,true);
  return {hs,tc,od:B.w.map(p=>Math.max(12,Math.floor(9/Math.max(p,.01)))),po:B.p.map(p=>Math.max(11,Math.floor(9/Math.max(p,.01))))};}
const hrDec=p=>Number.isInteger(p)&&p>=0?{a:Math.floor(p/12),h:Math.floor(p%12/2),t:p%2}:null;
const hrMin=c=>Math.min(10,c);
// the track seen from above, the horses upright on it as figures are on the map of the street. A unit is 7 cm (3 px a
// unit): a horse is 34 long, a lane 22, the rail and the kids behind it their real height
const HR_COAT=[['#B5703A','#8F5429','#4A2C1A'],['#8F5429','#6E3F20','#2B1A10'],['#D9B38C','#B58E63','#F6EBD0'],['#5B4636','#3F2F24','#17131A'],['#C9CED6','#9AA5AF','#F3F5F8'],['#3A2E2A','#241C1A','#17131A']];
const HR_Y=i=>30+i*22+9.3,hrPic=(i,k)=>SCN.horse(k,{coat:HR_COAT[i][0],coat2:HR_COAT[i][1],mane:HR_COAT[i][2],shirt:HR_C[i]});
function hrScene(P,nt){const S=SCN,o=S.o,k=.43;let s=`<rect width="900" height="90" fill="${P.earth}"/>`;
  [0,1,2,3,4,5,6,7,0,3,5,1].forEach((who,j)=>{s+=S.kidAt(40+j*74+(j%3)*6,70,k,{who,pose:j%3===1?'cheer':j%4===2?'wave':'stand',mood:j%2?'g':'k'},'top');});
  s+=S.railF(-10,910,88,k);
  for(let i=0;i<6;i++)s+=`<rect y="${90+i*66}" width="900" height="66" fill="${i%2?P.sand2:P.sand}"/>`;for(let i=0;i<=6;i++)s+=`<path d="M0 ${90+i*66}h900" stroke="#fff" stroke-width="2.4" opacity=".7"/>`;
  for(let j=0;j<30;j++)s+=`<ellipse cx="${(j*157)%900}" cy="${104+(j*67)%380}" rx="8" ry="2.6" fill="${P.earth2}" opacity=".5"/>`;
  // the finish: a chequered line across the lanes and its post, which throws a shadow
  for(let j=0;j<33;j++)s+=`<rect x="${804+(j%2)*9}" y="${90+j*12}" width="9" height="12" fill="#17233A" opacity=".85"/><rect x="${813-(j%2)*9}" y="${90+j*12}" width="9" height="12" fill="#fff" opacity=".9"/>`;
  s+=S.cast('M-3 0V-70h6V0zM3-70h30v-22h-30z',813,90,1,'top',.26)+`<rect x="810" y="18" width="6" height="72" rx="2" fill="#fff"${o(2)}/><path d="M816 20h30l-7 10 7 10h-30z" fill="#EC6158"${o(2)}/>`;
  return s+`<rect y="486" width="900" height="24" fill="${P.gr}"${o()}/>`;}
GAMES.r_horse={name:'سباق الخيل',cat:'sport',lbc:'#7B4A2A',
  icon:`<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#8FCB72"/><rect width="100" height="40" fill="#9BD3F0"/><path d="M0 62h100M0 80h100" stroke="#fff" stroke-width="2.5"/><path d="M78 40v60" stroke="#fff" stroke-width="3" stroke-dasharray="5 4"/><path d="M20 58q6-16 22-14l6-8 4 3-2 6q8 2 10 10l-6 1-3-5-14 3-6 8-5-1 4-8z" fill="#6B3E1F"/><path d="M33 44l6-6 6 3-2 5z" fill="#E5483F"/><circle cx="38" cy="36" r="3.4" fill="#F2C9A0"/><path d="M40 70q6-12 20-10l5-7 4 3-2 5q7 2 9 9l-5 1-3-4-12 2-5 7-5-1 3-7z" fill="#2B1B10"/><path d="M52 58l5-5 5 3-2 4z" fill="#2F80ED"/></svg>`,
  init:n=>({rd:0,R:5,co:Array(n).fill(100),hs:[],tc:0,od:[],po:[],lr:null,last:''}),
  start:d=>({...d,...hrNew(d,0)}),
  privOk:(d,r,o,p)=>{if(p.pick==null||p.pick===NOPICK)return true;const s=d.pl.indexOf(r),x=hrDec(p.pick);return !!x&&x.h<6&&(x.a===0?d.co[s]<1:x.a>=hrMin(d.co[s])&&x.a<=d.co[s]);},
  viewer:d=>simulViewer(d),coverMsg:d=>d.last||'',
  points:d=>d.co.map(c=>c+' 🪙'),
  status:(d,ctx)=>r2SimStat({...d,last:''},ctx,`<small>الشوط ${Math.min(d.rd+1,d.R)} من ${d.R} • الأرض ${HR_G[d.tc]}</small><br>`,'تراهن'),
  winExtra:d=>d.pl.map((r,s)=>`${nm(d,s)} ${d.co[s]} 🪙`).join('، '),
  render(d,ctx){const v=ctx.v,me=v!=null&&v>=0&&d.out[v]!=='1',my=ctx.my&&d.win==null,L=d.lr;const k=d.gid+':'+d.rd+':'+v;if(!S.r2hr||S.r2hr.k!==k)S.r2hr={k,h:null,t:0,a:10};const U=S.r2hr;
    let s=`<div class="r2-root r2hr">`;
    // the track: the last race as it ended (it is run again once), or the horses of the first race waiting at the start
    const H=L?L.hs:d.hs,hx=i=>L?270-L.ord.indexOf(i)*15:24;
    s+=`<svg class="hr-svg ${SCN.bg('horse','1',900,510,hrScene)}" viewBox="0 0 300 170" data-k="hrs" data-key="${L?d.gid+'r'+d.rd:''}">${H.map((h,i)=>`<g class="hr-h" data-i="${i}" style="transform:translate(${cssV(hx(i))}px,${cssV(HR_Y(i))}px)"><ellipse cx="2.400" cy="9.300" rx="14" ry="2.200" fill="#0B1522" opacity=".24"/><g transform="scale(.095)"><use href="#${hrPic(i,11)}"/></g>${L?`<text x="-24" y="6" class="hr-n">${L.ord.indexOf(i)+1}</text>`:''}</g>`).join('')}</svg>`;
    if(L)s+=`<div class="hr-res">${L.bets.map(([s0,h,t,a,w])=>a?`<span class="${w>0?'ok':'no'}"><b style="color:${tcol(d,s0)}">${nm(d,s0)}</b> ${HR_NM[L.hs[h][0]]} ${t?'مركز':'فوز'} ${a} ← ${w>0?'+'+w:'−'+a}</span>`:'').join('')}</div>`;
    if(d.win!=null)return s+'</div>';
    s+=`<div class="hr-card"><p class="r2lbl">الشوط ${d.rd+1}: الأرض ${HR_G[d.tc]}</p>${d.hs.map((h,i)=>`<button class="hr-row ${U.h===i?'on':''}" data-ga="hh" data-i="${i}" ${my?'':'disabled'} style="--c:${HR_C[i]}"><i class="hr-silk"></i><b>${HR_NM[h[0]]}</b><span class="hr-st">⭐${h[1]} ${h[2]>0?'📈'.repeat(h[2]):h[2]<0?'📉'.repeat(-h[2]):'➖'}</span><span class="hr-gp">يحب ${HR_G[h[3]].split(' ')[0]}</span><span class="hr-od"><b>${(d.od[i]/10).toFixed(1)}</b><small>${(d.po[i]/10).toFixed(1)}</small></span></button>`).join('')}<small class="r2tip">⭐ المستوى • 📈 الفورمة • الأرقام: ربح الفوز / ربح المركز (أول أو ثاني) لكل 1 🪙</small></div>`;
    if(my){const co=d.co[v],mn=hrMin(co),amts=[...new Set([10,25,50,100].filter(x=>x<=co&&x>=mn).concat(co>0?[co]:[]))];if(!amts.includes(U.a))U.a=amts[0]||0;
      s+=co>0?`<div class="pn-pick">${r2Seg('ht',['🏆 فوز','🥈 مركز'],U.t,true)}<div class="segs r2seg">${amts.map(a=>`<button class="seg ${U.a===a?'on':''}" data-ga="ha" data-i="${a}">${a===co&&co>100?'الكل '+a:a} 🪙</button>`).join('')}</div>
        <button class="btn red wide" data-ga="go" ${U.h!=null?'':'disabled'}>${U.h!=null?`راهن ${U.a} على ${HR_NM[d.hs[U.h][0]]} (${U.t?'مركز':'فوز'})`:'اختر حصان من فوق'}</button></div>`:`<button class="btn soft wide" data-ga="go">ما عندي فلوس، أتفرج على الشوط</button>`;}
    else if(me)s+=`<p class="note">${hasPicked(d,v)?'راهنت، ننتظر الباقين…':''}</p>`;
    return s+'</div>';},
  click(a,i,d,ctx){if(!ctx.my||d.win!=null)return;const U=S.r2hr;if(!U||U.k!==d.gid+':'+d.rd+':'+ctx.v)return;
    if(a==='hh'&&i>=0&&i<6){U.h=i;render();return;}if(a==='ht'&&(i===0||i===1)){U.t=i;render();return;}if(a==='ha'&&Number.isInteger(i)&&i>0&&i<=d.co[ctx.v]){U.a=i;render();return;}
    if(a==='go'){const co=d.co[ctx.v];if(co<1){simulPick(d,ctx.v,0);return;}if(U.h==null)return;const am=r2Clamp(U.a,hrMin(co),co);simulPick(d,ctx.v,am*12+U.h*2+U.t);}},
  net:{local:['hh','ht','ha']},redeal:d=>d,
  resolve(d,picks){const pf=d.hs.map(h=>hrPerf(h,d.tc,r2N())),ord=pf.map((_,i)=>i).sort((a,b)=>pf[b]-pf[a]),co=[...d.co],bets=[];
    picks.forEach((p,s)=>{const x=hrDec(p);if(!x||d.out[s]==='1'||x.h>5)return;let a=r2Clamp(x.a,0,co[s]);if(co[s]>0&&a<hrMin(co[s]))a=hrMin(co[s]);if(!a){bets.push([s,0,0,0,0]);return;}
      const win=x.t?ord.indexOf(x.h)<2:ord[0]===x.h,got=win?Math.floor(a*(x.t?d.po[x.h]:d.od[x.h])/10):0;co[s]+=got-a;bets.push([s,x.h,x.t,a,got-a]);});
    const lr={hs:d.hs,ord,bets},rd=d.rd+1,last=`فاز ${HR_NM[d.hs[ord[0]][0]]}، والثاني ${HR_NM[d.hs[ord[1]][0]]}`;
    const x={...d,co,lr,rd,last};if(rd>=d.R||co.every((c,s)=>d.out[s]==='1'||c<1))return {...x,win:r2Best(x,co.map((c,s)=>x.out[s]==='1'?null:c))};
    return {...x,...hrNew(x,rd)};},
  // a bot: the hard one reads the going (its own chances), the middle one trusts the book now and then, the easy one guesses
  botPick(d,s,lv){const co=d.co[s];if(co<1)return 0;const mn=hrMin(co);if(lv===1)return r2Clamp([10,25,50][rnd(3)],mn,co)*12+rnd(6)*2+rnd(2);
    const P=hrProb(d.hs,d.tc,mulberry(seedOf(d.gid+s+':hp'+d.rd)),lv===3?700:300,lv===2&&Math.random()<.5);let best=null;
    for(let h=0;h<6;h++)for(const t of [0,1]){const p=t?P.p[h]:P.w[h],o=(t?d.po[h]:d.od[h])/10,ev=p*o-1;if(!best||ev>best[0])best=[ev,h,t,p,o];}
    const [ev,h,t,p,o]=best,left=d.R-d.rd,lead=Math.max(...d.co.filter((_,j)=>j!==s&&d.out[j]!=='1'));
    let f=ev>0?Math.min(.5,(p*o-1)/(o-1)*.6):0;if(lead>co&&left<=2)f=Math.max(f,lv===3?.6:.4);
    return r2Clamp(Math.round(co*f),mn,co)*12+h*2+t;},
  after(d){const el=app.querySelector('.hr-svg');if(!el||!el.dataset.key||!once('hr'+el.dataset.key))return;const L=d.lr;if(!L)return;
    // the race is run again: each horse gallops to where it finished, a little ahead or behind on the way
    const R=mulberry(seedOf(el.dataset.key));r2Play(1150,ms=>{const t0=performance.now(),G=[...el.querySelectorAll('.hr-h')].map(g=>{const i=+g.dataset.i,end=270-L.ord.indexOf(i)*15;return {g,i,u:g.querySelector('use'),end,fin:g.style.transform,P:[24,...[.3,.55,.8].map(f=>24+(end-24)*f+(R()-.5)*26),end],f:-1};});
      const tick=()=>{const e=Math.min(1,(performance.now()-t0)/ms),on=e<1&&el.isConnected&&S.holdRender;
        for(const h of G){const q=e*4,a=Math.min(3,Math.floor(q)),x=h.P[a]+(h.P[a+1]-h.P[a])*(q-a),k=on?Math.floor(e*16+h.i)%8:11;if(k!==h.f){h.f=k;h.u.setAttribute('href','#'+hrPic(h.i,k));}h.g.style.transform=on?`translate(${x.toFixed(1)}px,${HR_Y(h.i)}px)`:h.fin;}
        if(on)requestAnimationFrame(tick);};tick();},el);}
};
HELP.r_horse='سباق خيل فيه 5 أشواط، وكل لاعب يبدأ بـ100 🪙. قبل كل شوط الكل يراهن بالسر مع بعض: اختر حصان، ونوع الرهان (فوز: لازم يجي الأول، أو مركز: يجي الأول أو الثاني بربح أقل)، وكم تحط (أقل شي 10). لو كسبت تاخذ رهانك مضروب في الرقم المكتوب، ولو خسرت يروح. الأرقام محسوبة على مستوى الحصان وفورمته بس، لكن كل حصان يحب نوع أرض (جاف أو لين أو ثقيل): الحصان اللي يحب أرض اليوم يركض أحسن من رقمه، واللي يحبها عكسها يركض أسوأ، وهنا الفرصة. السباق فيه حظ، فلا تحط كل شي إلا لو تحتاج تلحق. بعد 5 أشواط الأغنى يفوز.'+R2TM;

/* =================================================================
   الصقور: 5 days of hunting. On your turn you take the falcon out: three quarries show up, pick one and stop the release
   meter in its window. A catch goes in the day's bag and you may fly again (each flight after the first is harder) or
   go back to camp and keep the bag. A near miss ends the day (the bag is kept); a wild miss loses the falcon for the day,
   and the bag with it. Every flight tires the falcon; it gets 2 back each morning (5 at most).
   ================================================================= */
const FC_P=[['حبارى',7,110,950,2,'🪶'],['كروان',5,150,1050,1,'🐦'],['قطا',4,175,1100,1,'🕊️'],['أرنب بري',3,210,1200,1,'🐇'],['حمام',2,260,1300,1,'🕊️']];
const fcW=(d,k)=>Math.round(FC_P[k][2]*Math.pow(.85,d.fl));
const fcC=d=>230+Math.floor(mulberry(seedOf(d.gid+':fc'+(d.sid||0)))()*540);
function fcOpts(){const o=new Set();while(o.size<3)o.add(Math.min(4,Math.floor(Math.random()*5.6)));return [...o].sort((a,b)=>a-b);}
// the next falconer (a new day when the round ends: the falcons rest)
function fcNext(x,t){const nx=r2Adv(x,t),rn=x.rn+(nx.nr?1:0);if(rn>=x.D)return {...x,rn,bag:0,fl:0,win:r2Best(x,x.pts.map((p,s)=>x.out[s]==='1'?null:p))};
  const sta=nx.nr?x.sta.map(v=>Math.min(5,v+2)):x.sta;return {...x,rn,sta,turn:nx.turn,bag:0,fl:0,pr:fcOpts()};}
function fcFly(d,t,k,v){const c=fcC(d),w=fcW(d,k)/2,e=Math.abs(v-c),[n0,p0,,,cost]=FC_P[k],sta=[...d.sta],sid=(d.sid||0)+1;sta[t]=Math.max(0,sta[t]-cost);
  const lx={s:t,k,r:e<=w?0:e<=w*1.9?1:2,id:sid};
  if(lx.r===0){const x={...d,sta,sid,lx,bag:d.bag+p0,fl:d.fl+1,pr:fcOpts(),last:`${nm(d,t)}: الصقر صاد ${n0}! (+${p0})`};
    return Math.min(...x.pr.map(q=>FC_P[q][4]))>sta[t]?fcHome(x,t,' • الصقر تعب'):x;}
  if(lx.r===1)return fcHome({...d,sta,sid,lx,last:`${nm(d,t)}: فاته ${n0} ورجع`},t,'');
  sta[t]=Math.max(0,sta[t]-1);return fcNext({...d,sta,sid,lx,last:`${nm(d,t)}: الصقر ما رجع إلا بالليل، راحت الحصيلة (${d.bag})`},t);}
function fcHome(d,t,why){const pts=[...d.pts];pts[t]+=d.bag;return fcNext({...d,pts,last:d.last+why+(d.bag?` • رجع المخيم بـ${d.bag}`:'')},t);}
const fcOk=(d,t,k)=>Number.isInteger(k)&&d.pr.includes(k)&&FC_P[k][4]<=d.sta[t];
// the chance a stop lands in [0,w] off the centre for a hand that scatters by sig
const r2Pin=(w,sig)=>{const F=x=>{const t=1/(1+.3275911*Math.abs(x)/Math.SQRT2),y=1-((((1.061405429*t-1.453152027)*t+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-x*x/2);return x>=0?(1+y)/2:(1-y)/2;};return F(w/sig)-F(-w/sig);};
function fcBot(d,s,lv){const ok=d.pr.filter(k=>fcOk(d,s,k));if(!ok.length)return -1;
  if(lv===1)return d.fl>0&&Math.random()<.35?-1:ok[rnd(ok.length)];
  const sig=R2SIG[lv],daysLeft=d.D-d.rn-1;let best=[-.2-(d.fl?0:-.2),-1];
  for(const k of ok){const w=fcW(d,k)/2,pin=r2Pin(w,sig),pfar=1-r2Pin(w*1.9,sig),cost=FC_P[k][4],tire=d.sta[s]-cost<2&&daysLeft>0?.6*cost:0;
    const ev=pin*FC_P[k][1]-pfar*d.bag-tire+(lv===2?Math.random()*.8-.4:0);if(ev>best[0])best=[ev,k];}
  return best[1];}
// the hunt from eye level. The falconer is a kid of 125 cm, 0.82 px a centimetre where he stands (3 px a unit); the tent is
// 25 m behind him and the dunes far behind that. The quarry runs across the flat: v is where it is
const FC_X=v=>24+v*.252,FC_G=124;
function fcScene(P,nt){const S=SCN,o=S.o,kt=.36,ty=318;let s=S.sky(900,330,P);
  s+=`<path d="M0 318q150-60 330-24t330-30 240 26V460H0z" fill="${P.sand2}"${o()}/><path d="M0 340q220-34 470-8t430-12V460H0z" fill="${P.sand}"${o()}/>`;
  // the tent of goat hair, its poles and ropes, and its shadow
  const tw=520*kt,th=230*kt,tx=282;s+=S.cast(`M${-tw/2} 0L${-tw*.3} ${-th}H${tw*.3}L${tw/2} 0z`,tx,ty,1,'front',.2)+`<path d="M${tx-tw/2-14} ${ty}L${tx-tw*.3} ${ty-th}M${tx+tw/2+14} ${ty}L${tx+tw*.3} ${ty-th}" stroke="${KH.OL}" stroke-width="1.6"/><path d="M${tx-tw/2} ${ty}L${tx-tw*.3} ${ty-th}H${tx+tw*.3}L${tx+tw/2} ${ty}z" fill="#3A3038"${o()}/><path d="M${tx-tw*.36} ${ty-th*.62}H${tx+tw*.36}" stroke="#EC6158" stroke-width="5"/><path d="M${tx-tw*.39} ${ty-th*.5}H${tx+tw*.39}" stroke="#F6EBD0" stroke-width="2.4"/><path d="M${tx-12} ${ty}v${-th*.42}h24V${ty}z" fill="#17131A"${o(1.8)}/>`;
  s+=`<rect y="${FC_G*3-22}" width="900" height="${450-FC_G*3+22}" fill="${P.sand}"/>`;for(let k=0;k<26;k++)s+=`<ellipse cx="${(k*157)%900}" cy="${FC_G*3-10+(k*29)%84}" rx="9" ry="3" fill="${P.sand2}"/>`;
  for(const x of [250,470,640,820])s+=`<path d="M${x} ${FC_G*3+8+x%23}q-5-12-11-13M${x} ${FC_G*3+8+x%23}q1-13 6-17M${x} ${FC_G*3+8+x%23}q7-9 13-9" fill="none" stroke="#7A8F4E" stroke-width="2.6" stroke-linecap="round"/>`;
  return s;}
// a quarry, drawn (not a picture from the phone): 0..2 and 4 are birds of their size, 3 the hare. It faces right, feet at 0,0
const fcPrey=k=>{const sz=[1.25,.95,.8,1,.75][k],c=[['#B9A27C','#7A6248'],['#B58E63','#6E5236'],['#C9B28A','#8A7150'],['#B9A07E','#7B644A'],['#9FB0C2','#5F7186']][k],st=`stroke="#17233A" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round"`;
  return `<g transform="scale(${sz})"><ellipse cx="2" cy=".6" rx="9" ry="1.8" fill="#0B1522" opacity=".22"/>`+(k===3?`<path d="M-8-1q-2-7 5-8q6-1 8 3l3-1q3 1 2 4q-1 3-5 3h-12z" fill="${c[0]}" ${st}/><path d="M6-6l1-7q2 0 2 3l-1 5M8-6l3-6q2 1 1 3l-2 4" fill="${c[0]}" ${st}/><circle cx="-8.4" cy="-3" r="1.8" fill="#fff" ${st}/><circle cx="8.6" cy="-4" r=".8" fill="#17233A"/>`
    :`<path d="M-1 0v-3M3 0v-3" ${st}/><path d="M-9-6q4-6 10-5q3-5 6-2q2 2 0 4q1 5-4 7q-7 2-12-4z" fill="${c[0]}" ${st}/><path d="M-9-6l-5-1 4 4" fill="${c[1]}" ${st}/><path d="M-5-7q5 0 7 3" fill="none" stroke="${c[1]}" stroke-width="1.6" stroke-linecap="round"/><path d="M8-10l4 1-4 1.5z" fill="#F6C445" ${st}/><circle cx="5.6" cy="-10.6" r=".8" fill="#17233A"/>`)+'</g>';};
// the falcon: wings up or folded, its feet at 0,0
const fcBird=up=>`<path d="M-4-2q-3-7 0-12q4-3 7 0q3 5 1 11z" fill="#6B4A2E" stroke="#17233A" stroke-width="1.1" stroke-linejoin="round"/>${up?`<path d="M-2-9q-10-9-18-6q7 2 10 9zM3-9q9-10 18-7q-8 2-10 9z" fill="#8A6540" stroke="#17233A" stroke-width="1.1" stroke-linejoin="round"/>`:''}<path d="M-1.4-10q1.8-2.4 4 0l-1.6 3.6z" fill="#F6EBD0" stroke="#17233A" stroke-width=".8" stroke-linejoin="round"/><path d="M.6-8.6l1.6.6-1.4 1.2z" fill="#F6C445"/><circle cx="-.4" cy="-9.6" r=".6" fill="#17233A"/><circle cx="2.4" cy="-9.6" r=".6" fill="#17233A"/>`;
SCN.mover.falcon=(el,v)=>{const e=Math.abs(v-+el.dataset.c),w=+el.dataset.h,x=FC_X(v),g=el.firstElementChild;g.style.transform=`translate(${x.toFixed(1)}px,0px) scale(${el._d===1?-1:1},1)`;if(el._v!=null&&v!==el._v)el._d=v<el._v?1:0;el._v=v;el.dataset.z=e<=w?'in':e<=w*1.9?'near':'';};
GAMES.r_falcon={name:'الصقور',cat:'sport',lbc:'#A0522D',
  icon:`<svg viewBox="0 0 100 100"><defs><linearGradient id="r2fc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6C27A"/><stop offset="1" stop-color="#E8955A"/></linearGradient></defs><rect width="100" height="100" fill="url(#r2fc)"/><circle cx="74" cy="26" r="11" fill="#FFF1C9"/><path d="M0 78q25-14 50-6t50-4V100H0z" fill="#C98B4E"/><path d="M0 88q30-8 60-2t40 0V100H0z" fill="#B0763D"/><path d="M30 46q10-14 26-10q10-12 26-8q-12 4-14 12q10 2 14 10q-14-4-22 2l-8 10-6-4 4-8q-10 0-20-4z" fill="#5A3A22"/><path d="M52 40l6-3 2 3-5 2z" fill="#F0B429"/><circle cx="55" cy="38" r="1.4" fill="#111"/></svg>`,
  onSkip:r2Gone(fcNext),
  init:n=>({rn:0,D:5,pts:Array(n).fill(0),sta:Array(n).fill(5),bag:0,fl:0,pr:[],sid:0,lx:null,last:''}),
  start:d=>({...d,pr:fcOpts()}),
  net:{host:['fly','home','rest'],local:['fp']},redeal:d=>d,
  points:d=>d.pts,
  status:(d,ctx)=>r2StatL(d,ctx,`<small>اليوم ${Math.min(d.rn+1,d.D)} من ${d.D}</small><br>`),
  winExtra:d=>d.pl.map((r,s)=>`${nm(d,s)} ${d.pts[s]}`).join('، '),
  render(d,ctx){const t=d.turn,my=ctx.my&&d.win==null,key=d.gid+':'+(d.sid||0),sv=r2Stopped(key),L=d.lx;
    const sel=r2Dr('fp',0,4,-1),k=fcOk(d,t,sel)?sel:-1,m0=r2mPar(key,k>=0?FC_P[k][3]:1000);
    const ks=+(SCN.kidS(.816)/3).toFixed(3),c=fcC(d),w=k>=0?fcW(d,k)/2:0,who=d.win==null?t:L?L.s:t;
    let s=`<div class="r2-root r2fit r2fc"><div class="r2sc"><svg class="fc-svg ${SCN.bg('falcon','1',900,450,fcScene)} ${my&&k>=0&&sv==null?'can':''}" viewBox="0 0 300 150" data-k="fcs" data-key="${L?d.gid+L.id:''}">
      ${my&&k>=0?`<g class="fc-ring" transform="translate(${FC_X(c).toFixed(1)} ${FC_G})"><ellipse rx="${(w*1.9*.252).toFixed(1)}" ry="${(w*1.9*.06+1.5).toFixed(1)}" class="fc-r1"/><ellipse rx="${(w*.252).toFixed(1)}" ry="${(w*.06+1).toFixed(1)}" class="fc-r0"/></g>`:''}
      ${SCN.kidSh(40,FC_G+4,ks,'front')}${r2Kid(d,who,{x:40,y:FC_G+4,s:ks,pose:'hold',acc:'r2-mitt',outfit:'thobe',mood:'hm'})}
      ${my&&k>=0?`<g class="sc-run ${sv==null?'run':''} fc-run" data-sc="falcon" data-mk="${key}" data-p="${m0.p}" data-pa="${m0.a}" data-q="${m0.q}" data-f="${m0.f}" data-c="${c}" data-h="${w}"><g style="transform:translate(${FC_X(sv==null?0:sv).toFixed(1)}px,0px)"><g transform="translate(0 ${FC_G})">${fcPrey(k)}</g></g></g>`:''}
      ${L&&L.r!==2?`<g class="fc-got" transform="translate(${L.r===0?212:236} ${FC_G})">${fcPrey(L.k)}</g>`:''}
      <g class="fc-bird" style="transform:translate(${L?(L.r===0?214:L.r===1?58:292):58}px,${L?(L.r===0?FC_G-7:L.r===1?FC_G-27:14):FC_G-27}px)">${fcBird(!!L&&L.r!==1)}</g>
      <g transform="translate(150 12)"><rect x="-27" y="-8" width="54" height="16" rx="8" fill="#fff" stroke="#17233A" stroke-width="1"/>${[0,1,2,3,4].map(j=>`<path transform="translate(${-18+j*9} 0)" d="M0-5q4 4 3 7.5a3 3 0 0 1-6 0q-1-3.500 3-7.500z" fill="${j<d.sta[t]?'#F2874B':'#DDE5EE'}" stroke="#17233A" stroke-width=".7"/>`).join('')}</g></svg></div>`;
    s+=`<div class="fc-bag"><span>حصيلة الطلعة: <b>${d.bag}</b></span><span>الطلعة رقم ${d.fl+1}${d.fl?' (أصعب)':''}</span></div>`;
    if(my){s+=`<div class="fc-pr">${d.pr.map(q=>{const [n0,p0,,,c0]=FC_P[q],ok=fcOk(d,t,q);return `<button class="fc-q ${q===k?'on':''}" data-ga="fp" data-i="${q}" ${ok?'':'disabled'}><svg viewBox="-14 -17 28 20" aria-hidden="true">${fcPrey(q)}</svg><b>${n0}</b><small>+${p0} • تعب ${c0}</small></button>`;}).join('')}</div>`;
      s+=k>=0?`<p class="r2lbl">اضغط لما الطريدة تدخل الدائرة</p>${sv==null?SCN.go('fly',0,'أطلق الصقر',key):''}`:`<p class="r2lbl">اختر الطريدة</p>`;
      if(d.fl>0)s+=`<button class="btn navy wide" data-ga="home">ارجع للمخيم بـ${d.bag}</button>`;
      else if(!d.pr.some(q=>fcOk(d,t,q)))s+=`<p class="r2lbl">صقرك تعبان اليوم</p><button class="btn navy wide" data-ga="rest">ريّحه للجولة الجاية</button>`;}
    return s+'</div>';},
  click(a,i,d,ctx){if(!ctx.my||d.win!=null)return;const t=d.turn;
    if(a==='fp'){if(fcOk(d,t,i)){S.draft.fp=String(i);render();}return;}
    if(a==='home'){if(d.fl>0)act(fcHome({...d,last:nm(d,t)+' اكتفى'},t,''));return;}
    if(a==='rest'){if(!d.fl&&!d.pr.some(q=>fcOk(d,t,q)))act(fcNext({...d,last:nm(d,t)+' ريّح صقره'},t));return;}
    if(a!=='fly')return;const k=r2Dr('fp',0,4,-1);if(!fcOk(d,t,k))return;const v=r2Read(i);r2Hold(d.gid+':'+(d.sid||0),v,ctx);S.draft.fp=undefined;act(fcFly(d,t,k,v));},
  bot(d,s,lv){const k=fcBot(d,s,lv);if(k<0)return d.fl>0?fcHome({...d,last:nm(d,s)+' اكتفى'},s,''):fcNext({...d,last:nm(d,s)+' ريّح صقره'},s);return fcFly(d,s,k,r2BotStop(fcC(d),lv));},
  onTimeout:d=>d.fl>0?fcHome({...d,last:nm(d,d.turn)+' رجع'},d.turn,''):fcNext({...d,last:`${nm(d,d.turn)} ما طلع`},d.turn),
  after(d){r2Spin();const el=app.querySelector('.fc-svg');if(!el)return;SCN.grab(el,el.classList.contains('can')?{down:()=>{r2Buzz(12);SCN.fire('fly');}}:null);
    if(!el.dataset.key||!once('fc'+el.dataset.key))return;const b=el.querySelector('.fc-bird');if(b)r2Play(620,ms=>{b.animate([{transform:`translate(58px,${FC_G-27}px)`},{transform:`translate(140px,26px)`,offset:.5},{transform:b.style.transform}],{duration:ms,easing:'ease-in-out'});},el);}
};
HELP.r_falcon='مقناص بالصقور 5 أيام. بدورك تطلع بصقرك: تطلع لك 3 طرائد، كل وحدة لها نقاط وتعب: الحبارى غالية وصعبة، والحمام سهل ورخيص. اختر الطريدة، وهي تروح وتجي قدامك: اضغط لما تدخل الدائرة عشان يصيدها الصقر. لو صاد تنضاف للحصيلة، وتقدر تطلقه مرة ثانية (كل طلعة أصعب من اللي قبلها) أو ترجع للمخيم وتحفظ حصيلتك. لو ضغطت وهي حول الدائرة يفوته ويرجع، وتنحفظ حصيلتك ويخلص دورك. لكن لو ضغطت وهي بعيد يلحق الطريدة بعيد ويضيع لين الليل: تروح حصيلة الطلعة كلها ويتعب أكثر. كل طلعة تتعب الصقر 🔥، وكل صبح يرتاح ويرجع له 2 (أكثر شي 5)، والصقر التعبان ما يطلع. بعد 5 أيام الأكثر نقاط يفوز.'+R2TM;

/* =================================================================
   الحداق: hand-line fishing in the Gulf. Each player has a few baits of three kinds. On your turn pick a spot and a bait
   and cast: what bites is drawn on the host (the spot, the bait, the tide and how much the spot has been fished decide
   it). If something bites, stop the strike meter in its window to land it. All baits used: the best catch wins.
   ================================================================= */
const FS_SP=['الشعب المرجانية','القاع العميق','عرض البحر'],FS_BA=['روبيان','حبّار','سردين'],FS_TD=['مدّ 🌊','جزر 🏝️','راكد 🌫️'];
// fish: name, value, window, meter pace, liking per spot, per bait
const FS_F=[['هامور',8,120,1000,[3,4,.5],[2,3,1]],['شعري',5,170,1150,[4,1.5,.5],[3,1.5,1]],['صافي',3,220,1250,[4,.5,.3],[3,.5,1]],
  ['كنعد',9,100,900,[.3,1,4],[.3,1.5,3]],['جش',6,140,1050,[.8,2,3],[.8,1.5,2.5]],['زبيدي',7,130,1000,[.5,3,1],[2,1,1.5]]];
const FS_TM=[[.8,1,1.4],[1.4,.9,.8],[.9,.9,.9]];
// what may bite at spot p with bait b: weights of nothing and of each fish
function fsW(d,p,b){const st=.3+.7*d.sk[p]/d.sk0;return [3.2,...FS_F.map(f=>f[4][p]*f[5][b]*FS_TM[d.td][p]*st)];}
const fsC=d=>260+Math.floor(mulberry(seedOf(d.gid+':fs'+(d.sid||0)))()*480);
const fsBaits=n=>n<=4?3:n<=6?2:2;
function fsNext(x,t){const left=s=>x.ba[s].reduce((a,b)=>a+b,0);const al=r2Ord(x).filter(s=>left(s)>0);
  if(!al.length)return {...x,ph:'cast',fi:-1,win:r2Best(x,x.kg.map((k,s)=>x.out[s]==='1'?null:k))};
  const nx=r2Adv(x,t);let tn=nx.turn,nr=nx.nr;for(let k=0;k<x.pl.length&&left(tn)<1;k++){const y=r2Adv(x,tn);nr=nr||y.nr;tn=y.turn;}
  return {...x,ph:'cast',fi:-1,turn:tn,rn:x.rn+(nr?1:0),td:nr?Math.floor(Math.random()*3):x.td};}
function fsCast(d,t,p,b){const ba=d.ba.map((q,s)=>s===t?q.map((v,j)=>j===b?v-1:v):q),W=fsW(d,p,b),tot=W.reduce((a,c)=>a+c,0);let r=Math.random()*tot,f=-1;
  for(let k=0;k<W.length;k++){r-=W[k];if(r<0){f=k-1;break;}}const sid=(d.sid||0)+1;
  if(f<0)return fsNext({...d,ba,sid,lx:{s:t,p,f:-1,r:0,id:sid},last:`${nm(d,t)} رمى في ${FS_SP[p]} بـ${FS_BA[b]}… وما أكل شي`},t);
  return {...d,ba,sid,ph:'bite',fi:f,fp:p,lx:{s:t,p,f,r:-1,id:sid},last:`${nm(d,t)}: فيه شي ماسك! 🎣 ${FS_F[f][0]}`};}
function fsPull(d,t,v){const f=d.fi,c=fsC(d),w=FS_F[f][2]/2,e=Math.abs(v-c),ok=e<=w||(e<=w*1.5&&Math.random()<.4),sid=(d.sid||0)+1;
  const kg=[...d.kg],sk=[...d.sk],nc=[...d.nc];if(ok){kg[t]+=FS_F[f][1];sk[d.fp]=Math.max(0,sk[d.fp]-1);nc[t]++;}
  return fsNext({...d,kg,sk,nc,sid,lx:{s:t,p:d.fp,f,r:ok?1:0,id:sid},last:`${nm(d,t)}: ${ok?`طلّع ${FS_F[f][0]}! (+${FS_F[f][1]})`:`${FS_F[f][0]} قطع الخيط وهرب`}`},t);}
const fsOk=(d,t,p,b)=>p>=0&&p<3&&b>=0&&b<3&&d.ba[t][b]>0;
function fsBot(d,s,lv){const opts=[];for(let p=0;p<3;p++)for(let b=0;b<3;b++)if(fsOk(d,s,p,b))opts.push([p,b]);if(lv===1)return opts[rnd(opts.length)];
  let best=null;for(const [p,b] of opts){const W=fsW(d,p,b),tot=W.reduce((a,c)=>a+c,0);let ev=0;FS_F.forEach((f,k)=>{ev+=W[k+1]/tot*f[1]*(r2Pin(f[2]/2,R2SIG[lv])+.4*(r2Pin(f[2]*.75,R2SIG[lv])-r2Pin(f[2]/2,R2SIG[lv])));});
    ev+=lv===2?Math.random()*.6:0;if(!best||ev>best[0])best=[ev,p,b];}
  return [best[1],best[2]];}
// the sea cut open from the side. The boat is a hoori of 3.5 m (a unit is 5.8 cm, 3 px a unit): the fisher is a kid of 125 cm in it.
// Only the fish are drawn larger than life, so they can be seen
const FS_X=[52,150,248],FS_Y=v=>82+v*.1,FS_K=.1;
function fsScene(P,nt){const S=SCN,o=S.o,sea=162;let s=S.sky(900,sea,P)+`<rect y="${sea}" width="900" height="${660-sea}" fill="${P.sea}"/><path d="M0 360h900v300H0z" fill="${P.sea3}" opacity=".55"/>`;
  // the bed: the reef on the left, the deep in the middle, open water on the right
  s+=`<path d="M0 660V482q70-26 150-12t150 118q150 54 300-6t300-42V660z" fill="${P.sand2}"${o()}/>`;
  for(const [x,y,c,k] of [[40,482,'#EC6158',1.2],[96,474,'#F2874B',1],[150,476,'#E57AAE',1.3],[206,500,'#EC6158',.9]])s+=S.T(x,y,k,`<path d="M0 0v-34M0-14q-16-6-18-24M0-20q14-6 16-26M-8-27q-2-8 2-14" fill="none" stroke="${KH.OL}" stroke-width="12" stroke-linecap="round"/><path d="M0 0v-34M0-14q-16-6-18-24M0-20q14-6 16-26M-8-27q-2-8 2-14" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"/>`);
  for(const x of [350,420,500,640,760])s+=`<path d="M${x} ${636-x%23}q-10-38 5-76q12 38 3 76" fill="#3E8F5A"${o(1.8)}/>`;
  for(let k=0;k<16;k++)s+=`<circle cx="${(k*211)%900}" cy="${210+(k*83)%330}" r="${3+k%3}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".35"/>`;
  return s+`<path d="M0 ${sea}q22-9 45 0t45 0 45 0 45 0 45 0 45 0 45 0 45 0 45 0 45 0 45 0 45 0 45 0 45 0 45 0 45 0 45 0 45 0 45 0 45 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"/>`;}
// a fish of the Gulf, drawn: it faces left, its mouth at 0,0
const fsFish=f=>{const [L,H]=[[1.3,1],[1,1],[.8,.9],[1.7,.62],[1.2,.9],[1,1.35]][f],c=[['#C0603A','#8E3F22'],['#E0A04A','#B3742A'],['#8FA86B','#62784A'],['#8FA3B8','#5F7186'],['#C9D5E2','#8FA3B8'],['#DDE5EE','#A9B8C8']][f],st=`stroke="#17233A" stroke-width="1.1" stroke-linejoin="round"`;
  return `<g transform="scale(${L} ${H})"><path d="M19 0l8-6.5v13z" fill="${c[1]}" ${st}/><path d="M0 0q10-10 22 0q-12 10-22 0z" fill="${c[0]}" ${st}/><path d="M8-5.4q4-4 8 0M9 5.4q3 3 6 0" fill="${c[1]}" ${st}/><path d="M6-3q2 3 0 6" fill="none" stroke="${c[1]}" stroke-width="1.2" stroke-linecap="round"/></g><circle cx="${3.6*L}" cy="${-1.4*H}" r="1.3" fill="#fff" stroke="#17233A" stroke-width=".7"/><circle cx="${3.3*L}" cy="${-1.4*H}" r=".6" fill="#17233A"/>`;};
// the fish pulls at the bait: it is at the hook when the reading is at c
SCN.mover.fish=(el,v)=>{const e=Math.abs(v-+el.dataset.c),w=+el.dataset.h;el.firstElementChild.style.transform=`translate(0px,${FS_Y(v).toFixed(1)}px)`;el.dataset.z=e<=w?'in':e<=w*1.5?'near':'';};
GAMES.r_fish={name:'الحداق',cat:'sport',lbc:'#1F6F8B',
  icon:`<svg viewBox="0 0 100 100"><defs><linearGradient id="r2fs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7CCBEA"/><stop offset=".42" stop-color="#BFE6F5"/><stop offset=".43" stop-color="#2F86B8"/><stop offset="1" stop-color="#16557D"/></linearGradient></defs><rect width="100" height="100" fill="url(#r2fs)"/><path d="M14 40q20 8 40 0l-4 8H18z" fill="#8A5A2B"/><path d="M30 40V18" stroke="#6B3E1F" stroke-width="2"/><path d="M30 18l14 18" stroke="#fff" stroke-width="1"/><path d="M44 36q8 20 8 40" stroke="#fff" stroke-width="1" fill="none"/><path d="M40 78q12-10 24 0q-12 10-24 0zM64 78l8-6v12z" fill="#F0B429"/><circle cx="46" cy="76" r="1.4" fill="#111"/></svg>`,
  onSkip:r2Gone(fsNext),
  init:n=>({rn:0,td:0,ph:'cast',fi:-1,fp:0,ba:Array(n).fill(0).map(()=>Array(3).fill(fsBaits(n))),kg:Array(n).fill(0),nc:Array(n).fill(0),sk:[10+n,10+n,10+n],sk0:10+n,sid:0,lx:null,last:''}),
  start:d=>({...d,td:rnd(3)}),
  net:{host:['cast','pull'],local:['fsp','fsb']},redeal:d=>d,
  points:d=>d.kg,
  status:(d,ctx)=>r2StatL(d,ctx,d.win==null?`<small>الطُعم الباقي ${d.ba[d.turn].reduce((a,b)=>a+b,0)}</small><br>`:''),
  winExtra:d=>d.pl.map((r,s)=>`${nm(d,s)} ${d.kg[s]} (${r2Cnt(d.nc[s],'سمكة','سمكتين','سمكات')})`).join('، '),
  render(d,ctx){const t=d.turn,my=ctx.my&&d.win==null,key=d.gid+':'+(d.sid||0),sv=r2Stopped(key),L=d.lx,p=r2Dr('fsp',0,2,0),b0=r2Dr('fsb',0,2,0),b=d.ba[t][b0]>0?b0:d.ba[t].findIndex(x=>x>0);
    const hk=d.ph==='bite'?d.fp:my?p:L?L.p:p,bx=FS_X[hk],ks=+(SCN.kidS(.517)/3).toFixed(3),who=d.win==null?t:L?L.s:t,c=fsC(d),bite=d.ph==='bite',w=bite?FS_F[d.fi][2]/2:0,m=bite?r2mPar(key,FS_F[d.fi][3]):null,hy=bite?FS_Y(c):84;
    let s=`<div class="r2-root r2fs"><svg class="fs-svg ${SCN.bg('fish','2',900,660,fsScene)} ${my&&bite&&sv==null?'can':''}" viewBox="0 0 300 220" data-k="fss" data-key="${L?d.gid+L.id:''}">
      ${FS_X.map((x,i)=>`<g class="fs-spot ${i===hk?'on':''}" ${my&&!bite?`data-ga="fsp" data-i="${i}"`:''}><rect x="${x-48}" y="56" width="96" height="164" fill="#fff" opacity="${i===hk?.1:0}"/><rect x="${x-40}" y="59" width="80" height="13" rx="6.5" class="fs-pill"/><text x="${x}" y="68.6" text-anchor="middle">${FS_SP[i]}</text>${[...Array(Math.ceil(d.sk[i]/d.sk0*4))].map((_,j,A)=>`<g transform="translate(${x-A.length*5.5+j*11+2} 79) scale(.36)">${fsFish(2)}</g>`).join('')}</g>`).join('')}
      <g class="fs-boat" style="transform:translateX(${cssV(bx)}px)"><ellipse cx="2" cy="57" rx="31" ry="2.6" fill="#0B1522" opacity=".22"/><path d="M-30 46q30 4 60 0l-7 9h-46z" fill="#A8693A" stroke="#17233A" stroke-width="1.2" stroke-linejoin="round"/><path d="M-28 48.5q28 3 56 0" fill="none" stroke="#C98F56" stroke-width="1.2" stroke-linecap="round"/>
        ${r2Kid(d,who,{x:-9,y:48.5,s:ks,pose:'hold',mood:bite?'o':'hm'})}<path d="M-2 38L22 20" stroke="#17233A" stroke-width="2.2" stroke-linecap="round"/><path d="M-2 38L22 20" stroke="#C98F56" stroke-width="1" stroke-linecap="round"/><path d="M22 20V${(hy-1).toFixed(1)}" stroke="#fff" stroke-width=".6" opacity=".9"/>${bite?'':`<path d="M22 ${hy-1}q0 4 2.4 4" fill="none" stroke="#C9D5E2" stroke-width=".9" stroke-linecap="round"/>`}
        ${bite?`<g class="fs-hook"><circle cx="22" cy="${hy.toFixed(1)}" r="${(w*1.5*FS_K).toFixed(1)}" class="fs-r1"/><circle cx="22" cy="${hy.toFixed(1)}" r="${(w*FS_K).toFixed(1)}" class="fs-r0"/></g><g class="sc-run ${sv==null?'run':''} fs-run" data-sc="fish" data-mk="${key}" data-p="${m.p}" data-pa="${m.a}" data-q="${m.q}" data-f="${m.f}" data-c="${c}" data-h="${w}"><g style="transform:translate(0px,${FS_Y(sv==null?0:sv).toFixed(1)}px)"><g transform="translate(22 0)">${fsFish(d.fi)}</g></g></g>`:''}
        ${!bite&&L&&L.f>=0&&L.r===1&&hk===L.p?`<g class="fs-f" style="transform:translate(22px,28px)"><g transform="rotate(-90)">${fsFish(L.f)}</g></g>`:''}</g><g class="fs-tide"><rect x="6" y="6" width="44" height="14" rx="7" class="fs-pill"/><text x="28" y="16" text-anchor="middle">${FS_TD[d.td].split(' ')[0]}</text></g></svg>`;
    if(my&&!bite){s+=`<p class="r2lbl">اضغط على مكان في البحر، واختر الطُعم</p><div class="segs r2seg">${FS_BA.map((x,j)=>`<button class="seg ${j===b?'on':''}" data-ga="fsb" data-i="${j}" ${d.ba[t][j]>0?'':'disabled'}>${x} (${d.ba[t][j]})</button>`).join('')}</div>
      <button class="btn red wide" data-ga="cast" ${b>=0?'':'disabled'}>ارمِ الخيط</button>`;}
    if(my&&bite)s+=`<p class="r2lbl">${FS_F[d.fi][0]} ماسك الطُعم! اضغط لما يوصل الصنارة</p>${sv==null?SCN.go('pull',0,'شُد',key):''}`;
    return s+'</div>';},
  click(a,i,d,ctx){if(!ctx.my||d.win!=null)return;const t=d.turn;
    if(a==='fsp'){if(i>=0&&i<3){S.draft.fsp=String(i);render();}return;}
    if(a==='fsb'){if(i>=0&&i<3&&d.ba[t][i]>0){S.draft.fsb=String(i);render();}return;}
    if(a==='cast'&&d.ph==='cast'){const p=r2Dr('fsp',0,2,0),b0=r2Dr('fsb',0,2,0),b=d.ba[t][b0]>0?b0:d.ba[t].findIndex(x=>x>0);if(fsOk(d,t,p,b))act(fsCast(d,t,p,b));return;}
    if(a==='pull'&&d.ph==='bite'){const v=r2Read(i);r2Hold(d.gid+':'+(d.sid||0),v,ctx);act(fsPull(d,t,v));}},
  bot(d,s,lv){if(d.ph==='bite')return fsPull(d,s,r2BotStop(fsC(d),lv));const [p,b]=fsBot(d,s,lv);return fsCast(d,s,p,b);},
  onTimeout:d=>{const t=d.turn;if(d.ph==='bite')return fsPull(d,t,0);const b=d.ba[t].findIndex(x=>x>0);const ba=d.ba.map((q,s)=>s===t?q.map((v,j)=>j===b?v-1:v):q);return fsNext({...d,ba,last:`${nm(d,t)} ضاع عليه دور`},t);},
  after(d){r2Spin();const el=app.querySelector('.fs-svg');if(!el)return;SCN.grab(el,el.classList.contains('can')?{down:()=>{r2Buzz(12);SCN.fire('pull');}}:null);
    if(!el.dataset.key||!once('fs'+el.dataset.key))return;const f=el.querySelector('.fs-f');if(f)r2Play(520,ms=>{f.animate([{transform:'translate(22px,150px)'},{transform:f.style.transform}],{duration:ms,easing:'cubic-bezier(.2,.8,.3,1)'});},el);}
};
HELP.r_fish='حداق (صيد بالخيط) في الخليج. كل لاعب معه كم طُعم من 3 أنواع: روبيان وحبّار وسردين. بدورك اضغط على المكان في البحر (الشعب المرجانية، القاع العميق، عرض البحر) واختر نوع الطُعم وارمِ الخيط. اللي يمسك يعتمد على المكان والطُعم والمد والجزر (يتغير كل جولة): الصافي والشعري يحبون الشعب والروبيان، والهامور والزبيدي في القاع، والكنعد والجش في عرض البحر ويحبون السردين. والمكان اللي ينصاد منه كثير يقل سمكه 🐟. لو مسك شي، السمكة تطلع وتنزل على الخيط: اضغط لما توصل الصنارة عشان تطلّعها (ولو قريبة منها يمكن تطلع). السمك الغالي مثل الكنعد والهامور أصعب. لما يخلص طُعم الكل، الأعلى قيمة صيد يفوز.'+R2TM;

/* =================================================================
   سباق السفن الشراعية: a dhow race round a mark and back. Every round all skippers at once pick a heading (12 points of
   the compass) and trim the sail on the meter; the boats move together on the host. A boat cannot sail into the wind
   (its speed falls off near it), turning through the wind (a tack) or across it downwind (a gybe) costs speed, and the
   wind shifts every round. Round the mark, then the first back across the line wins.
   ================================================================= */
const DH_M=[50,36],DH_LY=116,DH_POL=[[0,0],[30,.05],[40,.55],[55,.82],[90,1],[120,1],[150,.88],[180,.7]];
const dhPol=a=>{for(let k=1;k<DH_POL.length;k++)if(a<=DH_POL[k][0]){const [a0,v0]=DH_POL[k-1],[a1,v1]=DH_POL[k];return v0+(v1-v0)*(a-a0)/(a1-a0);}return .7;};
const dhDiff=(a,b)=>((a-b)%360+540)%360-180;
// one boat's move: b=[x,y,heading,side,leg]; h the new heading (0..11), v the trim meter, wd where the wind comes from
function dhMove(b,h,v,wd){const hd=h*30,tw=dhDiff(hd,wd),al=Math.abs(tw),side=tw>=0?1:-1,trim=.6+.4*Math.max(0,1-Math.abs(v-500)/350);
  let sp=14*dhPol(al)*trim,turn='';if(b[3]&&side!==b[3]){const was=Math.abs(dhDiff(b[2]*30,wd));if(was<95||al<95){sp*=.55;turn='tack';}else{sp*=.8;turn='gybe';}}
  return {x:b[0]+Math.sin(hd*Math.PI/180)*sp,y:b[1]-Math.cos(hd*Math.PI/180)*sp,side,sp,turn};}
const dhTarget=b=>b[4]?[50,DH_LY+4]:DH_M;
// distance from the mark to the segment a→b
const dhSeg=(ax,ay,bx,by,px,py)=>{const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy,t=l?r2Clamp(((px-ax)*dx+(py-ay)*dy)/l,0,1):0;return Math.hypot(ax+dx*t-px,ay+dy*t-py);};
const dhOk=p=>Number.isInteger(p)&&p>=0&&p<12*1001&&p%1001<=1000;
// the race seen from above: a unit is a metre (the dhows are 9 m). The mark is a tower of 8 m on its rock: it is drawn
// upright and throws its shadow on the water, as the buoys of the line do
function dhScene(P,nt){const S=SCN,o=S.o,X=v=>(v+10)*4,Y=v=>(v+8)*4;let s=`<rect width="480" height="608" fill="${P.sea}"/>`+S.waves(0,40,480,564,P,34);
  // the shore along the top, with its foam and the crowns of its palms (4 m across, seen from above)
  s+=`<path d="M0 0h480v40q-60 16-120 0t-120 0t-120 0t-120 0z" fill="${P.sand}"${o()}/><path d="M0 50q60 16 120 0t120 0t120 0t120 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>`;
  for(const x of [50,130,300,410])s+=S.T(x,20,.4,KH.art.palm(0,0,1,0));
  // the line, and the mark with the ring a boat must pass inside
  s+=`<path d="M${X(28)} ${Y(DH_LY)}H${X(72)}" stroke="#fff" stroke-width="2.4" stroke-dasharray="9 7" opacity=".9"/>`;
  for(const x of [28,72])s+=S.cast('M-4 0V-14h8V0z',X(x),Y(DH_LY),1,'top',.28)+`<ellipse cx="${X(x)}" cy="${Y(DH_LY)}" rx="6.5" ry="4" fill="#fff"${o(1.8)}/><path d="M${X(x)-4.6} ${Y(DH_LY)}v-11q4.600-4 9.200 0v11z" fill="#F2874B"${o(1.8)}/>`;
  const mx=X(DH_M[0]),my=Y(DH_M[1]);s+=`<circle cx="${mx}" cy="${my}" r="32" fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="5 6" opacity=".8"/>`+S.cast('M-7 0L-5-34h10L7 0zM-7-34h14v-8h-14z',mx,my,1,'top',.3)+`<ellipse cx="${mx}" cy="${my+1}" rx="13" ry="7" fill="#8E6B45"${o(2)}/><path d="M${mx-7} ${my}l2-33h10l2 33z" fill="#fff"${o(2)}/><path d="M${mx-6.400} ${my-11}h12.800l-.5-8h-11.800z" fill="#EC6158"/><path d="M${mx-7} ${my}l2-33h10l2 33z" fill="none"${o(2)}/><rect x="${mx-7}" y="${my-42}" width="14" height="9" rx="2" fill="#F6C445"${o(2)}/><path d="M${mx-8} ${my-42}l8-7 8 7z" fill="#EC6158"${o(2)}/>`;
  return s;}
// the sail fills and empties with the trim: full when the reading is in the middle
SCN.mover.sail=(el,v)=>{const e=Math.abs(v-500);el.lastElementChild.style.transform=`scale(${(.22+.78*Math.max(0,1-e/500)).toFixed(2)},1)`;el.dataset.z=e<=120?'in':e<=280?'near':'';};
GAMES.r_dhow={name:'سباق السفن الشراعية',cat:'sport',lbc:'#1D6FA3',
  icon:`<svg viewBox="0 0 100 100"><defs><linearGradient id="r2dh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ED0F2"/><stop offset=".55" stop-color="#CBEBF9"/><stop offset=".56" stop-color="#2F86B8"/><stop offset="1" stop-color="#16557D"/></linearGradient></defs><rect width="100" height="100" fill="url(#r2dh)"/><path d="M18 64h56l-8 12H28z" fill="#8A5A2B"/><path d="M46 64V14" stroke="#6B3E1F" stroke-width="2.5"/><path d="M47 16L76 58H47z" fill="#F7F1E1"/><path d="M30 22L70 12" stroke="#6B3E1F" stroke-width="2"/><path d="M0 84q12-4 25 0t25 0 25 0 25 0" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/><path d="M8 20h14M14 14l8 6-8 6" stroke="#fff" stroke-width="2.5" fill="none"/></svg>`,
  init:n=>({rd:0,bt:[],pv:[],wd:0,wn:0,last:''}),
  start:d=>{const n=d.pl.length,R=mulberry(seedOf(d.gid+':dh'));return {...d,wd:Math.round(R()*30-15),bt:d.pl.map((_,s)=>[+(30+(n>1?s*40/(n-1):20)).toFixed(1),DH_LY+6,0,0,0]),pv:d.pl.map(()=>null)};},
  privOk:(d,r,o,p)=>p.pick==null||p.pick===NOPICK||dhOk(p.pick),
  viewer:d=>simulViewer(d),coverMsg:d=>d.last||'',
  points:d=>d.bt.map(b=>{const tg=dhTarget(b);return Math.round(Math.hypot(b[0]-tg[0],b[1]-tg[1]))+(b[4]?' للنهاية':' للمنارة');}),
  status:(d,ctx)=>r2SimStat({...d,last:''},ctx,`<small>الجولة ${d.rd+1} • الريح من ${dhWind(d.wd)}</small><br>`,'تختار اتجاهك'),
  winExtra:d=>d.last,
  render(d,ctx){const v=ctx.v,me=v!=null&&v>=0&&d.out[v]!=='1',my=ctx.my&&d.win==null,key=d.gid+':'+d.rd+':'+v,sv=r2Stopped(key);
    const b=me?d.bt[v]:null,h=me?r2Dr('dh',0,11,b[2]):0;
    // a dhow from above: the hull, the lateen sail on its lee side, and the shadow of both on the water
    const boat=(s,bb,cls)=>{const hd=bb[2]*30,sd=bb[3]||1;return `<g class="dh-b ${cls||''}" data-s="${s}" style="transform:translate(${bb[0].toFixed(1)}px,${bb[1].toFixed(1)}px)"><g transform="translate(1.3 1.6) rotate(${hd})"><path d="M0-5.5q2.6 2.500 2.400 8.500H-2.400Q-2.600-3 0-5.500z" fill="#0B1522" opacity=".28"/></g><g style="transform:rotate(${hd}deg)"><path d="M0-5.500q2.600 2.500 2.400 8.500H-2.400Q-2.600-3 0-5.500z" fill="#A8693A" stroke="#17233A" stroke-width=".7" stroke-linejoin="round"/><path d="M0-3.800V2.200" stroke="#C98F56" stroke-width=".7" stroke-linecap="round"/><path d="M0-4.600Q${sd*-5.6} 0 0 4.200z" fill="${col(d,s)}" stroke="#17233A" stroke-width=".7" stroke-linejoin="round"/></g></g>`;};
    const wa=d.wd*Math.PI/180,m=r2mPar(key,1150);
    let s=`<div class="r2-root r2fit r2dh"><div class="r2sc"><svg class="dh-svg ${SCN.bg('dhow','2',480,608,dhScene)} ${my&&sv==null?'can':''}" viewBox="-10 -8 120 152" data-k="dhs" data-key="${d.gid}r${d.rd}">
      <g transform="translate(-1 2)"><circle r="7.5" fill="#fff" stroke="#17233A" stroke-width=".9"/><g style="transform:rotate(${cssV(d.wd)}deg)"><path d="M0-5V3.500" stroke="#17233A" stroke-width="1.5" stroke-linecap="round"/><path d="M0 6l-2.800-3.800h5.600z" fill="#17233A"/></g><text y="13.5" text-anchor="middle" class="dh-wt">الريح</text></g>
      ${d.pv.map((p,s)=>p&&d.out[s]!=='1'?`<path d="M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${d.bt[s][0].toFixed(1)} ${d.bt[s][1].toFixed(1)}" stroke="#fff" stroke-width=".6" stroke-dasharray="1 1.2" opacity=".6"/>`:'').join('')}
      ${d.bt.map((bb,s)=>d.out[s]==='1'||s===v?'':boat(s,bb,'')).join('')}`;
    if(me&&my){// the twelve headings round this boat: a dot as large as the boat would be fast that way, a cross where the wind stops it
      const cur=b[2];s+=`<g class="dh-pts">${[...Array(12).keys()].map(k=>{const tw=Math.abs(dhDiff(k*30,d.wd)),sp=dhPol(tw),sd=dhDiff(k*30,d.wd)>=0?1:-1,tk=b[3]&&sd!==b[3],x=b[0]+Math.sin(k*Math.PI/6)*18,y=b[1]-Math.cos(k*Math.PI/6)*18,dead=sp<.3;
        return `<g class="dh-pt ${k===h?'on':''} ${dead?'dead':''}" data-ga="dh" data-i="${k}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="4.6" fill="transparent"/>${dead?`<path d="M-1.600-1.600l3.200 3.200M1.600-1.600l-3.200 3.200" stroke="#17233A" stroke-width="1.900" stroke-linecap="round"/><path d="M-1.600-1.600l3.200 3.200M1.600-1.600l-3.200 3.200" stroke="#FFB4AC" stroke-width=".9" stroke-linecap="round"/>`:`<circle r="${(1+sp*2.200).toFixed(1)}" class="dh-dot"/>`}${k===h?`<text y="${y<b[1]?-5:8.200}" text-anchor="middle" class="dh-sp">${dead?'واقف':Math.round(sp*10)+(tk?' ↺':'')}</text>`:''}</g>`;}).join('')}
        <path d="M${b[0].toFixed(1)} ${b[1].toFixed(1)}l${(Math.sin(h*Math.PI/6)*14).toFixed(1)} ${(-Math.cos(h*Math.PI/6)*14).toFixed(1)}" stroke="#17233A" stroke-width="2"/><path d="M${b[0].toFixed(1)} ${b[1].toFixed(1)}l${(Math.sin(h*Math.PI/6)*14).toFixed(1)} ${(-Math.cos(h*Math.PI/6)*14).toFixed(1)}" stroke="#FFD84D" stroke-width="1" stroke-dasharray="1.600 1"/></g>`;}
    if(me&&d.out[v]!=='1')s+=boat(v,b,'me');
    if(me&&my)s+=`<g class="sc-run ${sv==null?'run':''} dh-trim" data-sc="sail" data-mk="${key}" data-p="${m.p}" data-pa="${m.a}" data-q="${m.q}" data-f="${m.f}" transform="translate(98 8)"><rect x="-7.500" y="-13" width="19" height="25" rx="4" fill="#fff" stroke="#17233A" stroke-width=".9"/><path d="M-3-10V8M-6 8.500h13" stroke="#17233A" stroke-width="1.400" stroke-linecap="round"/><g class="dh-sl" style="transform:scale(${sv==null?.3:(.22+.78*Math.max(0,1-Math.abs(sv-500)/500)).toFixed(2)},1)"><path d="M0-9.500Q13-2 0 6.500z"/></g></g>`;
    s+='</svg></div>';
    if(my)s+=`<p class="r2lbl">${b[4]?'ارجع لخط النهاية':'روح للمنارة'}: اختر نقطة، واضغط البحر والشراع مليان</p>${sv==null?SCN.go('sail',0,'أبحر',key):''}`;
    else if(me&&d.win==null)s+=`<p class="note">${hasPicked(d,v)?'اخترت، ننتظر الباقين…':''}</p>`;
    return s+'</div>';},
  click(a,i,d,ctx){if(!ctx.my||d.win!=null)return;
    if(a==='dh'){if(Number.isInteger(i)&&i>=0&&i<12){S.draft.dh=String(i);render();}return;}
    if(a==='sail'){const v=r2Read(i);r2Hold(d.gid+':'+d.rd+':'+ctx.v,v,ctx);simulPick(d,ctx.v,r2Dr('dh',0,11,d.bt[ctx.v][2])*1001+v);S.draft.dh=undefined;}},
  net:{local:['dh']},redeal:d=>d,
  resolve(d,picks){const bt=d.bt.map(b=>[...b]),pv=d.bt.map(b=>[b[0],b[1]]),fin=[];
    picks.forEach((p,s)=>{if(d.out[s]==='1')return;const b=bt[s],h=dhOk(p)?Math.floor(p/1001):b[2],v=dhOk(p)?p%1001:250,m=dhMove(b,h,v,d.wd);
      let x=r2Clamp(m.x,3,97),y=r2Clamp(m.y,3,127);
      if(!b[4]&&dhSeg(b[0],b[1],x,y,DH_M[0],DH_M[1])<8)b[4]=1;
      else if(b[4]&&b[1]<DH_LY&&y>=DH_LY){const f=(DH_LY-b[1])/(y-b[1]),cx=b[0]+(x-b[0])*f;if(cx>=18&&cx<=82)fin.push([f,s]);}
      b[0]=+x.toFixed(2);b[1]=+y.toFixed(2);b[2]=h;b[3]=m.side;});
    const wn=r2Clamp((d.wn||0)+r2N()*3,-6,6),wd=Math.round(r2Clamp(d.wd+wn+r2N()*4,-45,45)),rd=d.rd+1;
    let x={...d,bt,pv,wn:+wn.toFixed(2),wd,rd,last:`الريح صارت من ${dhWind(wd)}`};
    // two boats over the line at the very same point of the move share the win (never the lower seat)
    if(fin.length){fin.sort((a,b)=>a[0]-b[0]);const ws=fin.filter(f=>f[0]===fin[0][0]).map(f=>f[1]);return {...x,win:ws[0],...(ws.length>1?{wins:ws}:{}),last:`${ws.map(s=>nm(d,s)).join(' و')} ${ws.length>1?'قطعوا':'قطع'} خط النهاية أول! ⛵`};}
    if(rd>=40)return {...x,win:r2Best(x,bt.map((b,s)=>x.out[s]==='1'?null:b[4]*1000-Math.hypot(b[0]-dhTarget(b)[0],b[1]-dhTarget(b)[1])))};
    return x;},
  // a skipper: every heading tried at a fair trim, the one that ends nearest the next target (the easy one is careless)
  botPick(d,s,lv){const b=d.bt[s],tg=dhTarget(b);let best=[];
    for(let h=0;h<12;h++){const m=dhMove(b,h,500,d.wd);let x=m.x,y=m.y,sc=-Math.hypot(x-tg[0],y-tg[1]);if(!b[4]&&dhSeg(b[0],b[1],x,y,DH_M[0],DH_M[1])<8)sc+=30;
      if(lv===3&&!b[4]){const nx=dhMove([x,y,h,m.side,0],h,500,d.wd);sc+=.4*(-Math.hypot(nx.x-tg[0],nx.y-tg[1])+Math.hypot(x-tg[0],y-tg[1]));}
      best.push([sc+(lv===2?Math.random()*3:lv===1?Math.random()*9:0),h]);}
    best.sort((p,q)=>q[0]-p[0]);return best[0][1]*1001+r2BotStop(500,lv);},
  after(d){r2Spin();const el=app.querySelector('.dh-svg');if(!el)return;SCN.grab(el,el.classList.contains('can')?{down:()=>{r2Buzz(12);SCN.fire('sail');}}:null);
    if(!once('dh'+el.dataset.key)||!d.rd)return;r2Play(620,ms=>{el.querySelectorAll('.dh-b').forEach(g=>{const s=+g.dataset.s,p=d.pv[s];if(p)g.animate([{transform:`translate(${p[0]}px,${p[1]}px)`},{transform:g.style.transform}],{duration:ms,easing:'ease-out'});});},el);}
};
function dhWind(w){const a=((w%360)+360)%360;return a<23||a>337?'الشمال ⬇':a<68?'الشمال الشرقي ↙':a<113?'الشرق ⬅':a<158?'الجنوب الشرقي ↖':a<203?'الجنوب ⬆':a<248?'الجنوب الغربي ↗':a<293?'الغرب ➡':'الشمال الغربي ↘';}
HELP.r_dhow='سباق سفن شراعية (أبوام) حول المنارة. كل جولة الكل يختار مع بعض: اضغط على نقطة من النقط اللي حول سفينتك عشان تختار اتجاهها، وبعدين اضغط على البحر لما الشراع يمتلي (كل ما كان مليان أكثر صرت أسرع)، والسفن تتحرك كلها مع بعض. الريح هي كل شي: ما تقدر تبحر عكسها مباشرة (علامة ×)، وأسرع شي لما تكون الريح على جنبك: كل ما كبرت النقطة كان الاتجاه أسرع، والرقم يوريك سرعة الاتجاه اللي اخترته. عشان تطلع عكس الريح لازم «تعرّج» يمين ويسار، وكل ما غيّرت جهة الشراع (↺) تبطّي جولة. الريح تتغير شوي كل جولة، فراقبها واستغلها. أول شي روح للمنارة فوق ومرّ جنبها (قريب منها)، وبعدين ارجع، وأول سفينة تقطع خط النهاية تفوز. ولو لعبتوا فرق، يفوز فريق السفينة الأولى.';

/* =================================================================
   قفز الحواجز: a course of 8 fences, all riders fence by fence. Pick a pace and stop the take-off meter: in the green a
   clean jump; in the yellow a rail (or a foot in the water) is likely, 4 faults; far out the horse refuses (4 faults and
   time, jump again; a second refusal eliminates). A slow pace is easier but the clock counts: one fault for each second
   over the time allowed. Fewest faults win, then the fastest time.
   ================================================================= */
const SJ_T=[['عمودي',150,'#E5483F'],['عريض',130,'#2F80ED'],['ثلاثي',140,'#F2C230'],['حوض ماء',120,'#4AB1E8'],['مزدوج',110,'#2E9A62']];
const SJ_P=[['🐢 هادي',1.25,56],['🐎 متوسط',1,48],['⚡ سريع',.75,40]];
const SJ_N=8,SJ_TA=49*SJ_N;
function sjCourse(gid){const R=mulberry(seedOf(gid+':sj')),a=[1,2,0,1,2,0].sort(()=>R()-.5);a.splice(2+Math.floor(R()*3),0,3);a.splice(5+Math.floor(R()*2),0,4);return [0,...a].slice(0,SJ_N);}
const sjC=d=>240+Math.floor(mulberry(seedOf(d.gid+':sjc'+(d.sid||0)))()*520);
const sjTF=t=>Math.max(0,Math.ceil((t-SJ_TA)/10));
const sjScore=(d,s)=>(d.ft[s]+sjTF(d.tt[s]))*100000+d.tt[s];
function sjJump(d,t,pc,v){const ty=d.cs[d.fx],w=SJ_T[ty][1]*SJ_P[pc][1]/2,e=Math.abs(v-sjC(d)),sid=(d.sid||0)+1;
  const r=e<=w?0:e<=w*2.3?(Math.random()<.7?1:0):2;const ft=[...d.ft],tt=[...d.tt],rf=[...d.rf];let out=d.out;
  // the clock: the pace, a little more for an awkward take-off, a few tenths of luck (drawn on the host)
  tt[t]+=SJ_P[pc][2]+Math.round(Math.min(e/w,3)*2)+rnd(3)+(r===2?60:0);let tx;
  if(r===0)tx=`${nm(d,t)} قفز ${SJ_T[ty][0]} نظيف ✓`;
  else if(r===1){ft[t]+=4;tx=`${nm(d,t)}: ${ty===3?'رجله في الماي 💦':'طاح العارض'} (+4)`;}
  else{ft[t]+=4;rf[t]++;tx=`${nm(d,t)}: الحصان رفض القفزة! (+4)`;if(rf[t]>=2){out=setAt(out,t,'1');tx+=' • ثاني رفض: خرج من المسابقة';}}
  const x={...d,ft,tt,rf,out,sid,lx:{s:t,f:d.fx,r,id:sid},last:tx};
  if(r===2&&out[t]!=='1')return {...x,last:tx+' • يعيد'};
  return sjNext(x,t);}
function sjNext(x,t){const al=aliveSeats(x);if(!al.length)return {...x,win:'d'};const nx=r2Adv(x,t),fx=x.fx+(nx.nr?1:0);
  if(fx>=SJ_N)return {...x,fx:SJ_N-1,win:r2Best(x,x.pl.map((_,s)=>x.out[s]==='1'?99e5+x.tt[s]:sjScore(x,s)),true)};
  return {...x,turn:nx.turn,fx};}
function sjBotPace(d,s,lv){if(lv===1)return rnd(3);const sig=R2SIG[lv],w0=SJ_T[d.cs[d.fx]][1],left=SJ_N-d.fx,spent=d.tt[s],need=(SJ_TA-spent)/left;let best=null;
  for(let p=0;p<3;p++){const w=w0*SJ_P[p][1]/2,pin=r2Pin(w,sig),pmid=r2Pin(w*2.3,sig)-pin,pref=1-pin-pmid;
    const cost=pmid*.7*4+pref*(d.rf[s]?40:10)+Math.max(0,SJ_P[p][2]-need)*.1+SJ_P[p][2]*.002+(lv===2?Math.random()*.6:0);if(!best||cost<best[0])best=[cost,p];}
  return best[1];}
// the arena from the side. The horse is 160 cm at the shoulder: 0.65 pixels a centimetre where it runs (the ground line
// 552). The rail of the arena is 5 m behind it (0.54, line 536) with the kids of the street at it, the houses and the
// palms 55 m behind (0.2, line 480): what is farther is smaller and higher
function sjScene(P,nt){const S=SCN,kf=.203,fy=480,kr=.54,ry=536;let s=S.sky(600,fy,P)+S.palmF(52,fy,kf,P)+S.palmF(486,fy,kf*1.08,P,{lean:-1})+S.palmF(566,fy,kf*.94,P);
  s+=S.wallF(96,fy,200,kf,P,{h:330,win:[40,150],door:[[96,'#7A4A2A']]})+S.wallF(320,fy,130,kf,P,{h:280,win:[38,92]})+S.wallF(-30,fy,104,kf,P,{h:260,win:[60]})+`<rect y="${fy}" width="600" height="${ry-fy}" fill="${P.earth}"/>`+S.foot(-30,fy,104,kf)+S.foot(96,fy,200,kf)+S.foot(320,fy,130,kf);
  s+=`<rect x="-6" y="${ry}" width="612" height="${690-ry}" fill="${P.sand}"${S.o()}/>`;for(let k=0;k<34;k++)s+=`<ellipse cx="${(k*157)%600}" cy="${ry+18+(k*67)%(680-ry-24)}" rx="9" ry="3" fill="${P.sand2}"/>`;
  [0,1,2,3,4,5,6,7].forEach((who,k)=>{s+=S.kidAt(34+k*76,ry-3+(k%2)*2,kr,{who,pose:k%3===1?'cheer':k%4===2?'wave':'stand',mood:k%3?'g':'k'});});
  return s+S.railF(-10,610,ry,kr)+(nt?S.lights(-6,400,606,400,34,18):'');}
// the fence stands at SJ_FX; the horse takes off at SJ_ZX, SJ_K units a step of the meter. A unit is 6.15 cm here
const SJ_FX=92,SJ_ZX=57,SJ_K=.115,SJ_U=.1625,SJ_UP=27;
// one element of a fence, h cm high, seen a little from the side: the far standard and the poles (bk), then the near standard
// (fr), so the horse passes between them. dn: its top pole lies on the sand
function sjEl(x,h,c,dn){const U=SJ_U,ph=(h+38)*U,fx=x-3.4,fy=134.6,nx=x+3.4,ny=139.6,post=(px,py)=>`<rect x="${(px-1.3).toFixed(1)}" y="${(py-ph).toFixed(1)}" width="2.6" height="${ph.toFixed(1)}" rx=".9" fill="#fff" stroke="#17233A" stroke-width=".8"/><circle cx="${px}" cy="${(py-ph-.6).toFixed(1)}" r="1.9" fill="#F6C445" stroke="#17233A" stroke-width=".8"/><rect x="${(px-3.4).toFixed(1)}" y="${(py-1.4).toFixed(1)}" width="6.8" height="2.4" rx=".9" fill="#fff" stroke="#17233A" stroke-width=".8"/>`;
  const pole=(hh,cls)=>{const a=`M${fx} ${(fy-hh*U).toFixed(1)}L${nx} ${(ny-hh*U).toFixed(1)}`;return `<g class="${cls||''}"><path d="${a}" stroke="#17233A" stroke-width="3.4" stroke-linecap="round"/><path d="${a}" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="${a}" stroke="${c}" stroke-width="2" stroke-dasharray="1.9 1.9" stroke-dashoffset="-.9"/></g>`;};
  const sh=`<path d="M${fx} ${fy}l${(ph*.6).toFixed(1)} ${(ph*.1).toFixed(1)}l${nx-fx} ${ny-fy}L${nx} ${ny}z" fill="#0B1522" opacity=".2"/>`;
  return {bk:sh+post(fx,fy)+(h>75?pole(h-48):'')+pole(h,dn?'sj-down':''),fr:post(nx,ny)};}
// the fences: upright 110 cm, a spread of two, a triple that climbs, water 3 m wide behind a low hedge, a double
function sjFence(ty,dn){const c=SJ_T[ty][2],x=SJ_FX,E=(q,h,d)=>sjEl(q,h,c,d),L=ty===1?[E(x-5,100,dn),E(x+6,110)]:ty===2?[E(x-9,70),E(x,95),E(x+9,120,dn)]:ty===4?[E(x-9,105,dn),E(x+24,105)]:ty===3?[]:[E(x,110,dn)];
  if(ty===3)return {bk:`<path d="M${x-12} 133h44l6 9h-56z" fill="#4DB3DB" stroke="#17233A" stroke-width=".9" stroke-linejoin="round"/><path d="M${x-8} 137.5q3-2.4 6 0t6 0M${x+10} 137.5q3-2.4 6 0t6 0M${x+1} 140q3-2.4 6 0t6 0" fill="none" stroke="#fff" stroke-width=".9" stroke-linecap="round"/><path d="M${x-25} 141v-9q6-6 12 0v9z" fill="#4CB97F" stroke="#17233A" stroke-width=".9"/>`,fr:''};
  return {bk:L.map(e=>e.bk).join(''),fr:L.map(e=>e.fr).join('')};}
const sjH=(d,s,k)=>SCN.horse(k,{shirt:col(d,s),skin:KH.CAST[KH.kidOf(d.pl[s])].skin});
const sjHorse=(d,s,k,cls,x,y,r)=>`<g class="${cls}" data-s="${s}" style="transform:translate(${x}px,${y}px)"><ellipse cx="7" cy="${138.2-y}" rx="21" ry="3" fill="#0B1522" opacity=".24"/><g class="sj-lean" style="transform:translate(0px,116.4px) rotate(${cssV(r||0)}deg) scale(.23)"><use href="#${sjH(d,s,k)}"/></g></g>`;
// the gallop to the fence: the horse is where the meter is, and passes by it when nobody asks for the jump
SCN.mover.jump=(el,v)=>{const c=+el.dataset.c,rel=((v-c+1757)%1000)-757,x=SJ_ZX+rel*SJ_K,k=Math.floor(((v-c+2000)%1000)/45)%8,s=+el.dataset.s,d=S.st.d;el.style.transform=`translate(${x.toFixed(1)}px,${(-Math.abs(Math.sin(v/90))*1.4).toFixed(1)}px)`;el.style.opacity=Math.max(0,Math.min(1,(243-rel)/70)).toFixed(2);
  if(el._f!==k&&d&&d.pl){el._f=k;const u=el.querySelector('use');if(u)u.setAttribute('href','#'+sjH(d,s,k));}const z=el.ownerSVGElement.querySelector('.sj-zone');if(z)z.classList.toggle('on',Math.abs(rel)<=+el.dataset.h);};
GAMES.r_jump={name:'قفز الحواجز',cat:'sport',lbc:'#6E8B3D',
  icon:`<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#E7CF9C"/><rect width="100" height="40" fill="#9BD3F0"/><path d="M16 84V50M84 84V50" stroke="#fff" stroke-width="4"/><path d="M14 58h72M14 70h72" stroke="#E5483F" stroke-width="5" stroke-dasharray="10 8"/><path d="M28 50q8-18 26-16l8-10 5 4-3 7q10 3 12 13l-7 2-4-6-16 4-8 10-6-2 5-9z" fill="#6B3E1F"/><path d="M44 30l6-6 6 3-2 5z" fill="#2F80ED"/><circle cx="48" cy="22" r="3.6" fill="#F2C9A0"/></svg>`,
  init:n=>({cs:[],fx:0,ft:Array(n).fill(0),tt:Array(n).fill(0),rf:Array(n).fill(0),sid:0,lx:null,last:''}),
  start:d=>({...d,cs:sjCourse(d.gid)}),
  net:{host:['jump'],local:['jp']},redeal:d=>d,
  points:d=>d.ft.map((f,s)=>d.out[s]==='1'?'خرج':f+sjTF(d.tt[s])),
  status:(d,ctx)=>r2StatL(d,ctx,`<small>الوقت المسموح ${SJ_TA/10} ث</small><br>`),
  winExtra:d=>d.pl.map((r,s)=>`${nm(d,s)} ${d.out[s]==='1'?'خرج':`${r2Cnt(d.ft[s]+sjTF(d.tt[s]),'خطأ','خطأين','أخطاء')}، ${(d.tt[s]/10).toFixed(1)} ث`}`).join('، '),
  render(d,ctx){const t=d.turn,my=ctx.my&&d.win==null,key=d.gid+':'+(d.sid||0),sv=r2Stopped(key),L=d.lx,pc=r2Dr('jp',0,2,1);
    // the jump just made (its fence, and how it ended) and the fence that waits; one of them shows, the replay shows the first
    const old=L&&!my,ty=d.cs[d.fx],w0=SJ_T[ty][1]*SJ_P[pc][1]/2,c0=sjC(d),m=r2mPar(key,[1300,1100,900][pc]),r=L?L.r:-1;
    const F0=L?sjFence(d.cs[L.f],L.r===1):null,F1=sjFence(ty,false);
    let s=`<div class="r2-root r2fit r2sj"><div class="r2sc"><svg class="sj-svg ${SCN.bg('jump','2',600,680,sjScene)} ${my&&sv==null?'can':''}" viewBox="0 0 150 170" data-k="sjs" data-key="${L?d.gid+L.id:''}">
      ${L?`<g class="sj-old ${my?'off':''}">${F0.bk}${sjHorse(d,L.s,11,'sj-h',L.r===2?62:132,0)}${F0.fr}<text class="sc-say ${r===0?'ok':'no'} sj-tag" x="75" y="34" text-anchor="middle">${r===0?'نظيفة!':r===1?(d.cs[L.f]===3?'في الماي!':'طاح العمود!'):'رفض!'}</text></g>`:''}
      <g class="sj-new ${old?'off':''}">${my?`<ellipse class="sj-zone" cx="${SJ_ZX}" cy="139" rx="${(w0*SJ_K+1.5).toFixed(1)}" ry="3.6"/>`:''}${F1.bk}
      ${my?`<g class="sc-run ${sv==null?'run':''} sj-run" data-sc="jump" data-w="1" data-o="${((c0+243)%1000/1000).toFixed(3)}" data-s="${t}" data-c="${c0}" data-h="${w0}" data-mk="${key}" data-p="${m.p}" style="transform:translate(${cssV(sv==null?-60:SJ_ZX+(((sv-c0+1757)%1000)-757)*SJ_K)}px,0px)"><ellipse cx="7" cy="138.2" rx="21" ry="3" fill="#0B1522" opacity=".24"/><g style="transform:translate(0px,116.4px) scale(.23)"><use href="#${sjH(d,t,sv==null?0:8)}"/></g></g>`:L?'':sjHorse(d,t,11,'sj-h',32,0)}${F1.fr}</g></svg></div>`;
    s+=`<div class="sj-course">${d.cs.map((c,k)=>`<i class="${k<d.fx?'done':k===d.fx?'on':''}" style="--c:${SJ_T[c][2]}">${k+1}</i>`).join('')}</div>`;
    if(my)s+=`${r2Seg('jp',SJ_P.map(p=>`${p[0]} ${(p[2]/10).toFixed(1)}ث`),pc,true)}<p class="r2lbl">اضغط لما الحصان يدخل الأخضر${d.rf[t]?' (عندك رفض، الثاني يطلّعك)':''}</p>${sv==null?SCN.go('jump',0,'انقز',key):''}`;
    return s+'</div>';},
  click(a,i,d,ctx){if(!ctx.my||d.win!=null)return;
    if(a==='jp'){if(i>=0&&i<3){S.draft.jp=String(i);render();}return;}
    if(a!=='jump')return;const v=r2Read(i);r2Hold(d.gid+':'+(d.sid||0),v,ctx);act(sjJump(d,d.turn,r2Dr('jp',0,2,1),v));},
  bot(d,s,lv){const p=sjBotPace(d,s,lv);return sjJump(d,s,p,r2BotStop(sjC(d),lv));},
  onTimeout:d=>sjJump(d,d.turn,1,sjC(d)+400>1000?sjC(d)-400:sjC(d)+400),
  onSkip:(nd,d)=>nd,
  after(d){r2Spin();const el=app.querySelector('.sj-svg');if(!el)return;SCN.grab(el,el.classList.contains('can')?{down:()=>{r2Buzz(12);SCN.fire('jump');}}:null);
    if(!el.dataset.key||!once('sj'+el.dataset.key))return;const L=d.lx,old=el.querySelector('.sj-old'),h=old&&old.querySelector('.sj-h');if(!L||!h)return;
    r2Play(1200,ms=>{const t0=performance.now(),u=h.querySelector('use'),ln=h.querySelector('.sj-lean'),sh=h.firstElementChild,end=h.style.transform,back=old.classList.contains('off');let f=-1;
      const set=k=>{if(k!==f){f=k;u.setAttribute('href','#'+sjH(d,L.s,k));}};
      const tick=()=>{const e=Math.min(1,(performance.now()-t0)/ms);let x,y=0,r=0;
        if(L.r===2){const q=Math.min(1,e/.45);x=24+38*(1-(1-q)*(1-q));set(q<1?Math.floor(e*30)%8:11);}
        else{const q=Math.min(1,e/.62);if(q<1){x=SJ_ZX+q*66;y=Math.sin(Math.PI*q)*SJ_UP;r=-17*Math.cos(Math.PI*q);set(q<.3?8:q<.72?9:10);}else{x=SJ_ZX+66+(e-.62)/.38*(back?74:7);set(back||e<.95?Math.floor(e*30)%8:11);}}
        h.style.transform=`translate(${x.toFixed(1)}px,0px)`;sh.setAttribute('rx',(21-y*.2).toFixed(1));ln.style.transform=`translate(0px,${(116.4-y).toFixed(1)}px) rotate(${r.toFixed(1)}deg) scale(.23)`;
        if(e<1&&h.isConnected&&S.holdRender)requestAnimationFrame(tick);else{h.style.transform=end;set(11);ln.style.transform='translate(0px,116.4px) rotate(0deg) scale(.23)';}};tick();
      const rl=old.querySelector('.sj-down');if(rl)rl.animate([{transform:'none'},{transform:'none',offset:.35},{transform:'translate(0,17px) rotate(5deg)'}],{duration:ms*.7});
      const tg=old.querySelector('.sj-tag');if(tg)tg.animate([{opacity:0},{opacity:0,offset:.3},{opacity:1,offset:.38},{opacity:1}],{duration:ms});},el);}
};
HELP.r_jump='قفز حواجز على مسار فيه 8 حواجز (عمودي، عريض، ثلاثي، حوض ماء، مزدوج)، والكل يقفز الحاجز نفسه بالدور وبعدين ينتقلون للي بعده. قبل كل قفزة اختر السرعة: الهادي أسهل (المنطقة الخضراء أعرض) بس ياخذ وقت أكثر، والسريع أصعب ويوفّر وقت. وبعدين اضغط لما الحصان يدخل الدائرة الخضراء قدام الحاجز: في الأخضر قفزة نظيفة، وقريب منه غالبًا يطيح العمود أو تنزل رجله في الماي (4 أخطاء)، وبعيد يرفض الحصان القفزة (4 أخطاء وتضيع وقت وتعيد)، وثاني رفض يطلّعك من المسابقة. الوقت المسموح 39.2 ثانية، وكل ثانية زيادة عليها بخطأ. الأقل أخطاء يفوز، ولو تعادلوا الأسرع.'+' ولو لعبتوا فرق، الفريق اللي معدّل أخطائه أقل يفوز.';

/* =================================================================
   الحجلة: squares 1 to 10. Throw the stone onto the next square (stop the throw meter in its band; a line is a miss),
   then hop there and back (stop the balance meter in the window). Each success moves you on; up to 2 a turn. Bold: throw
   two squares on and hop both at once. Once a game you may make a square you just finished your house: the others must
   hop over it, which is harder for them, and easier for you. First past square 10 wins.
   ================================================================= */
const HS_XY=[[80,268],[80,232],[80,196],[54,160],[106,160],[80,124],[54,88],[106,88],[80,52],[80,2]];
const hsC=d=>200+Math.floor(mulberry(seedOf(d.gid+':hs'+(d.sid||0)))()*600);
// the hop window: narrower the further you go and for every other player's house on the way; your own house is a rest
function hsW(d,t,tg,bold){let w=270-16*tg-(bold?50:0);d.hs.forEach((h,s)=>{if(h&&h<=tg)w+=s===t?50:sameTeam(d,s,t)?0:-45;});return r2Clamp(w,80,330);}
const hsTg=(d,t,bold)=>Math.min(10,d.pr[t]+(bold?2:1));
function hsEnd(x,t,why){const nx=nextSeat(x,t),tn=(x.tn||0)+1;const y={...x,ph:'throw',ok:0,jc:-1,tg:0,turn:nx,tn,last:why};
  if(tn>=40*x.pl.length)return {...y,win:r2Best(y,y.pr.map((p,s)=>y.out[s]==='1'?null:p))};return y;}
function hsThrow(d,t,bold,v){const tg=hsTg(d,t,bold),vv=r2Clamp(v+r2N()*10,0,999),sq=Math.floor(vv/100)+1,inb=vv%100>=8&&vv%100<=92,sid=(d.sid||0)+1;
  const lx={s:t,sq:inb?sq:0,tg,k:'t',id:sid,v:Math.round(vv)};
  if(inb&&sq===tg)return {...d,sid,lx,ph:'hop',tg,last:`${nm(d,t)}: الحجر نزل في ${tg} ✓ الحين انقز`};
  return hsEnd({...d,sid,lx},t,`${nm(d,t)}: الحجر ${inb?`نزل في ${sq} بدل ${tg}`:'طاح على الخط'} ✗`);}
function hsHop(d,t,v){const w=hsW(d,t,d.tg,d.tg-d.pr[t]>1)/2,e=Math.abs(v-hsC(d)),sid=(d.sid||0)+1,ok=e<=w;const lx={s:t,sq:d.tg,k:'h',r:ok?1:0,id:sid};
  if(!ok)return hsEnd({...d,sid,lx},t,`${nm(d,t)} فقد توازنه وهو ينقز ✗`);
  const pr=[...d.pr];pr[t]=d.tg;const x={...d,pr,sid,lx,ok:d.ok+1,jc:d.tg,ph:'throw',last:`${nm(d,t)} خلّص المربع ${d.tg} 👣`};
  if(pr[t]>=10)return {...x,win:t,last:`${nm(d,t)} خلّص الحجلة كلها! 🏆`};
  if(x.ok>=2)return hsEnd(x,t,x.last+' • خلص دوره');return x;}
const hsCanHouse=(d,t)=>d.ph==='throw'&&d.jc>0&&!d.hs[t]&&!d.hs.includes(d.jc);
function hsBot(d,s,lv){if(lv===1)return [Math.random()<.3,Math.random()<.4];const sig=R2SIG[lv],thr=r2Pin(38,Math.hypot(sig,10));
  const val=b=>{const tg=hsTg(d,s,b);return thr*r2Pin(hsW(d,s,tg,b)/2,sig)*(tg-d.pr[s])*(b?1.05:1);};const bold=d.pr[s]<=8&&val(true)>val(false)+(lv===2?Math.random()*.1-.05:0);
  const house=hsCanHouse(d,s)&&d.jc>=3&&d.pr.some((p,o)=>o!==s&&d.out[o]!=='1'&&p<d.jc&&!sameTeam(d,s,o));return [bold,house];}
// the court is chalked on the ground of the street and seen from above, life-size: a unit is a centimetre (a square is 52
// by 34, a stone 7, a kid's sandal 20). Chalk lies flat; the stones and the sandal throw a shadow
function hsScene(P,nt){const c=`fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".7"`;let s=SCN.ground(480,0,900,P.earth,P.earth2,60);
  // what kids chalk beside a court: a sun, a star, a heart
  s+=`<g ${c}><circle cx="52" cy="640" r="20"/><path d="M52 606v-14M52 674v14M18 640H4M86 640h14M28 616l-10-10M76 616l10-10M28 664l-10 10M76 664l10 10"/><path d="M430 250l8 22h23l-18 14 7 22-20-13-20 13 7-22-18-14h23z"/><path d="M426 716q-22-22-8-34q10-6 8 8q-2-14 8-8q14 12-8 34z"/></g>`;
  return s;}
// where the thrown stone would land for a reading v of the throw: it runs up the court, square by square
const hsAt=v=>{const q=Math.min(9,Math.floor(v/100)),fr=(v-q*100)/100,[x,y]=HS_XY[q];return q===9?[x,y+33-17*fr]:[x,y+17-34*fr];};
SCN.mover.hopT=(el,v)=>{const [x,y]=hsAt(v),fr=v%100;el.style.transform=`translate(${x}px,${y.toFixed(1)}px)`;el.dataset.z=Math.min(9,Math.floor(v/100))+1===+el.dataset.t&&fr>=8&&fr<=92?'in':'';};
// the hop: the sandal rocks on its square and is level when the reading is at c
SCN.mover.hopB=(el,v)=>{const e=v-+el.dataset.c;el.lastElementChild.style.transform=`rotate(${(e/500*40).toFixed(1)}deg)`;el.dataset.z=Math.abs(e)<=+el.dataset.h?'in':'';};
const hsStone=(c,k=1)=>`<ellipse cx="${1.8*k}" cy="${2.2*k}" rx="${6*k}" ry="${4*k}" fill="#0B1522" opacity=".28"/><path d="M${-6*k} ${.5*k}q${-.5*k} ${-4.5*k} ${5*k} ${-4.5*k}q${7*k} ${.5*k} ${7*k} ${4*k}q${-.5*k} ${4.5*k} ${-6.5*k} ${4*k}q${-5.5*k} 0 ${-5.5*k} ${-3.5*k}z" fill="${c}" stroke="#17233A" stroke-width="1.1" stroke-linejoin="round"/><path d="M${-2.5*k} ${-1.6*k}q${2.5*k} ${-1.4*k} ${5*k} ${-.4*k}" fill="none" stroke="#fff" stroke-width=".9" stroke-linecap="round" opacity=".55"/>`;
const hsSandal=c=>`<path d="M-5.5 9q-1-12 1-16q4-5 8-1q3 5 2 17q-1 5-5.5 5t-5.5-5z" fill="#0B1522" opacity=".28" transform="translate(2.2 2.8)"/><path d="M-5.5 9q-1-12 1-16q4-5 8-1q3 5 2 17q-1 5-5.5 5t-5.5-5z" fill="${c}" stroke="#17233A" stroke-width="1.2" stroke-linejoin="round"/><path d="M-4.8-1q5-4 10 0M0-6v5" fill="none" stroke="#17233A" stroke-width="2.6" stroke-linecap="round"/><path d="M-4.8-1q5-4 10 0M0-6v5" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>`;
GAMES.r_hop={name:'الحجلة',cat:'sport',lbc:'#C2577A',
  icon:`<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#B9C3CC"/><rect width="100" height="100" fill="#A9B4BE" opacity=".5"/>${[[38,78,24,18,'1'],[38,60,24,18,'2'],[26,42,24,18,'3'],[50,42,24,18,'4'],[38,24,24,18,'5']].map(([x,y,w,h,t])=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#fff" stroke-width="2.4"/><text x="${x+w/2}" y="${y+13}" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">${t}</text>`).join('')}<path d="M38 24a12 10 0 0 1 24 0" fill="none" stroke="#fff" stroke-width="2.4"/><ellipse cx="62" cy="51" rx="5" ry="3.4" fill="#C2577A"/><path d="M70 92q2-12 8-14q4 6-2 14z" fill="#EC6158"/></svg>`,
  onSkip:r2Gone((x,t)=>hsEnd(x,t,x.last)),
  init:n=>({pr:Array(n).fill(0),hs:Array(n).fill(0),ph:'throw',tg:0,ok:0,jc:-1,tn:0,sid:0,lx:null,last:''}),
  net:{host:['throw','hop','house'],local:['hb']},redeal:d=>d,
  points:d=>d.pr,
  status:(d,ctx)=>r2StatL(d,ctx,d.win==null?`<small>${d.ph==='hop'?`انقز للمربع ${d.tg} وارجع`:`ارمِ الحجر`} • نجاحات هالدور ${d.ok} من 2</small><br>`:''),
  winExtra:d=>d.pl.map((r,s)=>`${nm(d,s)} ${d.pr[s]}/10`).join('، '),
  render(d,ctx){const t=d.turn,my=ctx.my&&d.win==null,key=d.gid+':'+(d.sid||0),sv=r2Stopped(key),L=d.lx,bold=r2Dr('hb',0,1,0)===1&&d.pr[t]<=8,tg=d.ph==='hop'?d.tg:hsTg(d,t,bold);
    const own=k=>d.hs.findIndex(h=>h===k);
    let s=`<div class="r2-root r2fit r2hs"><div class="r2sc"><svg class="hs-svg ${SCN.bg('hop','1',480,900,hsScene)} ${my&&sv==null?'can':''}" viewBox="0 0 160 300" data-k="hss" data-key="${L?d.gid+L.id:''}">
      ${HS_XY.map(([x,y],k)=>{const sq=k+1,o=own(sq),cls=sq===tg&&d.win==null?'tg':sq<=d.pr[t]?'done':'';return `<g class="hs-sq ${cls}"><${sq===10?`path d="M${x-26} ${y+33}V${y+16}a26 16 0 0 1 52 0V${y+33}z"`:`rect x="${x-26}" y="${y-17}" width="52" height="34"`} fill="${o>=0?col(d,o):'rgba(255,255,255,.06)'}" fill-opacity="${o>=0?.4:1}" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/><text x="${x}" y="${y+(sq===10?28:5)}" text-anchor="middle">${sq}</text>${o>=0?`<path class="hs-h" transform="translate(${x+17} ${y+(sq===10?26:-8)})" d="M-6 0l6-6 6 6v6h-12z" fill="${col(d,o)}" stroke="#17233A" stroke-width="1.1" stroke-linejoin="round"/>`:''}</g>`;}).join('')}
      ${d.pl.map((_,i)=>{const p=d.pr[i],[x,y]=p?HS_XY[p-1]:[80,284];return d.out[i]==='1'?'':`<g class="hs-p" transform="translate(${x-18+i*5} ${y+(p===10?24:10)})">${hsStone(col(d,i),.72)}</g>`;}).join('')}
      ${L&&L.k==='t'?`<g class="hs-st" style="transform:translate(${L.sq?HS_XY[L.sq-1][0]+10:80+((L.v%100)-50)/2}px,${L.sq?HS_XY[L.sq-1][1]+(L.sq===10?22:0):r2Clamp(280-L.v*.27,20,280)}px)">${hsStone('#8A6A4A')}</g>`:d.ph==='hop'?`<g class="hs-st" style="transform:translate(${HS_XY[d.tg-1][0]+10}px,${HS_XY[d.tg-1][1]+(d.tg===10?22:0)}px)">${hsStone('#8A6A4A')}</g>`:''}`;
    if(my){const m=r2mPar(key,d.ph==='hop'?1050:1900),run=`data-mk="${key}" data-p="${m.p}" data-pa="${m.a}" data-q="${m.q}" data-f="${m.f}"`;
      if(d.ph==='throw')s+=`<g class="sc-run ${sv==null?'run':''} hs-aim" data-sc="hopT" data-t="${tg}" ${run} style="transform:translate(${cssV(+hsAt(sv==null?0:sv)[0].toFixed(1))}px,${cssV(+hsAt(sv==null?0:sv)[1].toFixed(1))}px)"><circle r="9" fill="none" stroke="#17233A" stroke-width="3"/><circle r="9" fill="none" stroke="#fff" stroke-width="1.5"/><circle r="1.8" fill="#EC6158" stroke="#17233A" stroke-width=".6"/></g>`;
      else{const w=hsW(d,t,d.tg,d.tg-d.pr[t]>1)/2,c=hsC(d),[x,y]=HS_XY[d.tg-1];s+=`<g class="sc-run ${sv==null?'run':''} hs-foot" data-sc="hopB" data-c="${c}" data-h="${w}" ${run} style="transform:translate(${cssV(x-9)}px,${cssV(y+(d.tg===10?24:1))}px)"><circle r="14" class="hs-ok"/><g style="transform:rotate(${sv==null?-30:((sv-c)/500*40).toFixed(1)}deg)">${hsSandal(col(d,t))}</g></g>`;}}
    s+='</svg></div>';
    if(my){if(d.ph==='throw')s+=`${d.pr[t]<=8?r2Seg('hb',[`عادي: المربع ${hsTg(d,t,false)}`,`جريء: المربع ${hsTg(d,t,true)} مرة وحدة`],bold?1:0,true):''}
        ${hsCanHouse(d,t)?`<button class="btn navy wide" data-ga="house">خلّ المربع ${d.jc} بيتك (مرة باللعبة)</button>`:''}
        <p class="r2lbl">ارمِ الحجر: اضغط لما العلامة توصل المربع ${tg}</p>${sv==null?SCN.go('throw',0,'ارمِ الحجر',key):''}`;
      else s+=`<p class="r2lbl">انقز: اضغط لما النعال يستقيم</p>${sv==null?SCN.go('hop',0,'انقز',key):''}`;}
    return s+'</div>';},
  click(a,i,d,ctx){if(!ctx.my||d.win!=null)return;const t=d.turn;
    if(a==='hb'){if(i===0||i===1){S.draft.hb=String(i);render();}return;}
    if(a==='house'){if(hsCanHouse(d,t)){const hs=[...d.hs];hs[t]=d.jc;act({...d,hs,jc:-1,last:`${nm(d,t)} خلّى المربع ${d.jc} بيته 🏠`});}return;}
    if(a==='throw'&&d.ph==='throw'){const v=r2Read(i);r2Hold(d.gid+':'+(d.sid||0),v,ctx);act(hsThrow(d,t,r2Dr('hb',0,1,0)===1&&d.pr[t]<=8,v));return;}
    if(a==='hop'&&d.ph==='hop'){const v=r2Read(i);r2Hold(d.gid+':'+(d.sid||0),v,ctx);act(hsHop(d,t,v));}},
  bot(d,s,lv){if(d.ph==='hop')return hsHop(d,s,r2BotStop(hsC(d),lv));const [bold,house]=hsBot(d,s,lv);
    if(house&&hsCanHouse(d,s)){const hs=[...d.hs];hs[s]=d.jc;return {...d,hs,jc:-1,last:`${nm(d,s)} خلّى المربع ${d.jc} بيته 🏠`};}
    const tg=hsTg(d,s,bold);return hsThrow(d,s,bold,r2BotStop((tg-1)*100+50,lv));},
  onTimeout:d=>hsEnd(d,d.turn,`${nm(d,d.turn)} ضاع عليه الدور`),
  after(d){r2Spin();const el=app.querySelector('.hs-svg');if(!el)return;SCN.grab(el,el.classList.contains('can')?{down:()=>{r2Buzz(12);SCN.fire(S.st.d&&S.st.d.ph==='hop'?'hop':'throw');}}:null);
    if(!el.dataset.key||!once('hs'+el.dataset.key))return;const st=el.querySelector('.hs-st'),L=d.lx;
    if(st&&L&&L.k==='t')r2Play(460,ms=>{st.animate([{transform:'translate(80px,296px) scale(1.5)'},{transform:st.style.transform}],{duration:ms,easing:'cubic-bezier(.3,.7,.4,1)'});},el);}
};
HELP.r_hop='الحجلة: مربعات من 1 إلى 10. بدورك ارمِ الحجر على المربع اللي بعدك: العلامة تمشي على المربعات من 1 إلى 10 وترجع، واضغط لما تكون داخل مربعك (لو وقفت على الخط أو مربع ثاني تخسر الدور). لو نزل الحجر صح، النعال يتمايل على المربع: اضغط لما يستقيم عشان تنقز وترجع، وتتقدم مربع. تقدر تنجح مرتين بالدور. «الجريء» ترمي على المربع اللي بعد اللي بعدك وتنقزهم مرة وحدة (تتقدم مربعين، بس الرمية والنقزة أصعب). ومرة باللعبة تقدر تخلي مربع خلّصته «بيتك» 🏠: الباقين لازم ينقزون فوقه فيصير توازنهم أصعب، وأنت ترتاح فيه. كل ما بعدت صار التوازن أصعب. أول واحد يخلّص المربع 10 يفوز. ولو لعبتوا فرق، يفوز فريق اللي يخلّص أول.';
