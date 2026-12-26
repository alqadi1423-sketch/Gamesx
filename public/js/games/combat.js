'use strict';
/* combat games: arena brawl, tank artillery, dice wars, sword duel, tapping battle */

function fighterSVG(c,pose){
  const dk=shade(c,-.32),lt=shade(c,.4),O='stroke="#1F2A36" stroke-width="1.5" stroke-linejoin="round"';
  const def=pose==='def',atk=pose==='atk'||pose==='spc';
  const shield=`<path d="M0 0H15V12C15 18 7.5 22 7.5 22S0 18 0 12Z" fill="${c}" ${O}/><path d="M7.5 3V18M2.5 9H12.5" stroke="#F0B429" stroke-width="2"/>`;
  const sword=`<path d="M0 0L2 -27L4 0Z" fill="${pose==='spc'?'#FFE08A':'#DDE3E8'}" stroke="#1F2A36" stroke-width="1.2"/><rect x="-3" y="0" width="10" height="3" rx="1.5" fill="#6B4B2E"/><rect x="0.6" y="3" width="2.8" height="6" fill="#3B2A1A"/>`;
  return `<svg viewBox="0 0 80 84" class="fsvg ${pose||''}">
  ${pose==='heal'?'<circle cx="40" cy="44" r="34" fill="#3FAE5C" opacity=".18"/><text x="10" y="22" font-size="11" fill="#3FAE5C" font-weight="900">+</text><text x="64" y="30" font-size="13" fill="#3FAE5C" font-weight="900">+</text>':''}
  ${pose==='spc'?'<circle cx="40" cy="44" r="34" fill="#F5B041" opacity=".22"/>':''}
  <ellipse cx="40" cy="80" rx="22" ry="3.5" fill="rgba(0,0,0,.18)"/>
  <path d="M27 34L19 70Q40 64 61 70L53 34Z" fill="${dk}"/>
  <path d="M32 58L30 76H37.5L39.5 60M40.5 60L42.5 76H50L48 58" fill="#3B4A5C" ${O}/><path d="M28 76H38.5V79.5H27ZM41.5 76H52V79.5H41.5Z" fill="#1F2A36"/>
  <path d="M27 36Q40 30 53 36L51 60H29Z" fill="${c}" ${O}/><path d="M33 38Q40 35 47 38L46 51H34Z" fill="${lt}" opacity=".55"/>
  <rect x="29" y="55.5" width="22" height="4.5" rx="2" fill="#6B4B2E"/><rect x="37.8" y="55" width="4.4" height="5.5" rx="1" fill="#F0B429"/>
  <circle cx="40" cy="24" r="10" fill="#F2D2B6" ${O}/>
  <path d="M29.5 25C28.5 12 51.5 12 50.5 25L50.5 21C50.5 9.5 29.5 9.5 29.5 21Z" fill="#B7C2CC" ${O}/><path d="M30 21.5H50V24.5H30Z" fill="#7F8C99"/>
  <path d="M40 11C40 6 44 3 48 4C45 5 43 8 43 11" fill="${c}" ${O}/>
  <circle cx="36" cy="27.5" r="1.4" fill="#1F2A36"/><circle cx="44" cy="27.5" r="1.4" fill="#1F2A36"/><path d="M37 31.5Q40 ${pose==='dead'?'30':'33'} 43 31.5" stroke="#1F2A36" stroke-width="1.2" fill="none" stroke-linecap="round"/>
  <g transform="${def?'translate(32.5 34)':'translate(12 38)'}">${shield}</g>
  <g class="sw" transform="${atk?'translate(56 40) rotate(-62)':'translate(56 46) rotate(8)'}">${sword}</g>
  <circle cx="${atk?56:57}" cy="${atk?41:47}" r="3" fill="#F2D2B6" ${O}/></svg>`;
}

/* ---------- arena brawl (everyone picks an action at once) ---------- */
const ARA={atk:['⚔️','هجوم'],def:['🛡️','دفاع'],heal:['❤️','علاج'],spc:['💥','خاصة ⚡3']};
GAMES.arena={name:'حلبة القتال',cat:'fight',lbc:'#922B21',
  icon:`<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#B03A2E"/><circle cx="50" cy="50" r="38" fill="#E6B0AA"/><circle cx="50" cy="50" r="30" fill="#F5B7B1"/><path d="M28 72L62 30M38 72L72 30" stroke="#2D4763" stroke-width="6" stroke-linecap="round"/><path d="M26 68l10 6M60 26l10 6" stroke="#F0B429" stroke-width="6" stroke-linecap="round"/></svg>`,
  init:n=>({rd:0,hp:Array(n).fill(100),en:Array(n).fill(1),anim:null,res:'',maxRd:20}),
  viewer:d=>simulViewer(d),coverMsg:d=>d.res||'',
  status:(d,ctx)=>simulStatus(d,ctx,`<small>جولة ${d.rd+1} من ${d.maxRd}</small><br>`),
  winExtra:d=>d.res,
  render(d,ctx){const v=ctx.v;const fresh=d.anim&&once('ar'+d.gid+d.rd);const choosing=ctx.my&&S.arA&&(S.arA==='atk'||S.arA==='spc');
    const n=d.pl.length,cols=n<=2?n:n<=4?2:n<=6?3:4;
    let s=`<div class="arena" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${d.pl.map((r,i)=>{const a=d.anim&&d.anim[i];const dead=d.out[i]==='1';const pose=dead?'dead':a?a.a:'';
      const tg=choosing&&!dead&&i!==v&&!sameTeam(d,i,v);
      return `<${tg?'button':'div'} class="fcard ${dead?'dead':''} ${tg?'tgt':''} ${fresh&&a&&a.dmg?'hit':''}" ${tg?`data-ga="tgt" data-i="${i}"`:''} style="--c:${col(d,i)};--ci:${tcol(d,i)}">
        ${fighterSVG(col(d,i),pose)}${fresh&&a&&(a.dmg||a.heal)?`<span class="dmg ${a.heal&&!a.dmg?'heal':''}">${a.dmg?'-'+a.dmg:'+'+a.heal}</span>`:''}
        <b>${!ctx.local&&i===v?'أنت':nm(d,i)}</b><div class="hpb ${d.hp[i]<=25?'low':''}"><i style="width:${Math.max(0,d.hp[i])}%;background:${d.hp[i]>50?'#3FAE5C':d.hp[i]>25?'#F0B429':'#E5483F'}"></i><em>${Math.max(0,d.hp[i])}</em></div>
        <div class="enp">${[0,1,2].map(k=>`<i class="${k<d.en[i]?'on':''}"></i>`).join('')}</div></${tg?'button':'div'}>`;}).join('')}</div>`;
    if(d.win!=null)return s;
    if(ctx.my){if(choosing)s+=`<p class="hint" style="text-align:center">اختار مين تهاجم</p><div class="acts"><button class="btn navy" data-ga="cancel">رجوع</button></div>`;
      else s+=`<div class="acts">${Object.entries(ARA).map(([k,[e,t]])=>`<button class="btn ${k==='atk'?'red':k==='def'?'navy':k==='heal'?'':'blue'}" style="${k==='heal'?'background:#3FAE5C':''}" data-ga="act" data-i="${['atk','def','heal','spc'].indexOf(k)}" ${k==='spc'&&d.en[v]<3?'disabled':''}>${e} ${t}</button>`).join('')}</div>`;}
    else if(v>=0&&hasPicked(d,v))s+='<p class="note" style="text-align:center">✓ اخترت حركتك، ننتظر الباقين</p>';
    return s;},
  click(a,i,d,ctx){if(!ctx.my)return;
    if(a==='cancel'){S.arA=null;render();return;}
    if(a==='act'){const k=['atk','def','heal','spc'][i];if(k==='atk'||k==='spc'){const ts=targets(d,ctx.v);if(ts.length===1){S.arA=null;simulPick(d,ctx.v,{a:k,t:ts[0]});return;}S.arA=k;render();return;}S.arA=null;simulPick(d,ctx.v,{a:k});return;}
    if(a==='tgt'&&S.arA){const k=S.arA;S.arA=null;simulPick(d,ctx.v,{a:k,t:i});}},
  // a pick is one of the four actions; an attack or the special names a foe still standing, and the special needs full energy
  // (a bot's defence or healing carries a foe too: it is not read)
  privOk:pickOk((d,s,k)=>{if(!pObj(k)||!['atk','def','heal','spc'].includes(k.a))return false;const foe=k.t!=null&&targets(d,s).includes(k.t);
    return k.a==='def'||k.a==='heal'?k.t==null||foe:foe&&(k.a==='atk'||d.en[s]>=3);}),
  resolve(d,picks){const n=d.pl.length,R=srng(d,'ar'+d.rd);const hp=[...d.hp],en=[...d.en];const dmg=Array(n).fill(0),heal=Array(n).fill(0);
    const def=picks.map(p=>p&&p.a==='def');
    picks.forEach((p,s)=>{if(!p||d.out[s]==='1')return;if(p.a==='heal')heal[s]=Math.min(15,100-hp[s]);});
    picks.forEach((p,s)=>{if(!p||d.out[s]==='1')return;let a=p.a;if(a==='spc'&&en[s]<3)a='atk';const t=p.t;if((a==='atk'||a==='spc')&&t!=null&&d.out[t]!=='1'){
      if(a==='spc'){dmg[t]+=28+Math.floor(R()*6);}else{const base=12+Math.floor(R()*7);if(def[t]){dmg[t]+=Math.round(base/3);dmg[s]+=4;}else dmg[t]+=base;}}});
    let out=d.out;const anim=[];
    for(let s=0;s<n;s++){if(d.out[s]==='1'){anim.push(null);continue;}hp[s]=Math.min(100,hp[s]+heal[s])-dmg[s];const p=picks[s];
      en[s]=p&&p.a==='spc'&&d.en[s]>=3?0:Math.min(3,en[s]+1);if(hp[s]<=0){hp[s]=0;out=setAt(out,s,'1');}anim.push({a:p?p.a:'',dmg:dmg[s],heal:heal[s]});}
    const al=aliveSeats(d,out);const rd=d.rd+1;let win=null;
    if(al.length===1)win=al[0];else if(!al.length)win=mostPts(d.hp.map((h,s)=>d.out[s]==='1'?-1:h));else if(rd>=d.maxRd)win=mostPts(hp.map((h,s)=>out[s]==='1'?-1:h));
    const res=d.pl.map((r,s)=>anim[s]&&anim[s].dmg?`${nm(d,s)} -${anim[s].dmg}`:'').filter(Boolean).join('، ')||'محد انضرب';
    return {...d,hp,en,out,rd,anim,res,win};}
};

/* ---------- tanks (aim, fire, watch the shell fly) ---------- */
const TK_G=20,TKS=1.6;
function tkHeight(h,x){x=Math.max(0,Math.min(100,x));const a=Math.floor(x),b=Math.min(100,a+1);return h[a]+(h[b]-h[a])*(x-a);}
function tkY(d,s){return tkHeight(d.h,d.tx[s]);}
const tkAng=(d,t)=>S.draft.angs!=null?180-(+S.draft.angs):(d.ang[t]??45);
// like the angle, each tank keeps the power it last fired with, so a bot's aim never shows up on a human's slider
const tkPow=(d,t)=>+(S.draft.pow??(d.pw||[])[t]??60);
const tkAngTxt=a=>a<=90?`${a}° →`:`${180-a}° ←`;
function tkTip(d,s,ang){const r=ang*Math.PI/180,x=d.tx[s],g=tkY(d,s);return {x:x+Math.cos(r)*3.4*TKS,y:g+3.1*TKS+Math.sin(r)*3.4*TKS};}
// hv: a heavy shell (two per tank): a wider blast that hits harder and digs a bigger crater
function tkFire(d,s,ang,pow,hv){const R=hv?11:8,DM=hv?58:45;
  const rad=ang*Math.PI/180,v=pow*0.45;const tp=tkTip(d,s,ang);let x=tp.x,y=tp.y,vx=Math.cos(rad)*v,vy=Math.sin(rad)*v;const ax=d.wind*0.6,dt=0.02;const path=[[+x.toFixed(1),+y.toFixed(1)]];let hit=null;
  for(let k=0;k<900;k++){vx+=ax*dt;vy-=TK_G*dt;x+=vx*dt;y+=vy*dt;if(k%2===0)path.push([+x.toFixed(1),+y.toFixed(1)]);
    if(x<-5||x>105||y<-10)break;
    for(let t=0;t<d.pl.length;t++){if(d.out[t]==='1'||(t===s&&k<12))continue;if(Math.hypot(x-d.tx[t],y-(tkY(d,t)+1.6*TKS))<2.2*TKS){hit={x,y};break;}}
    if(hit)break;if(x>=0&&x<=100&&y<=tkHeight(d.h,x)){hit={x,y:tkHeight(d.h,x)};break;}}
  path.push(hit?[+hit.x.toFixed(1),+hit.y.toFixed(1)]:[+x.toFixed(1),+y.toFixed(1)]);
  if(path.length>60){const st=(path.length-1)/59;const q=[];for(let j=0;j<60;j++)q.push(path[Math.round(j*st)]);path.length=0;path.push(...q);}
  const hp=[...d.hp],h=[...d.h];const hits=[];
  if(hit){for(let t=0;t<d.pl.length;t++){if(d.out[t]==='1')continue;const dist=Math.hypot(hit.x-d.tx[t],hit.y-(tkY(d,t)+1.6*TKS));if(dist<R){const dm=Math.round(DM*(1-dist/R))+(dist<3?10:0);if(dm>0){hp[t]=Math.max(0,hp[t]-dm);hits.push({s:t,dmg:dm});}}}
    const CR=hv?8.5:6;for(let xx=Math.max(0,Math.floor(hit.x-CR));xx<=Math.min(100,Math.ceil(hit.x+CR));xx++){const dz=Math.sqrt(Math.max(0,CR*CR-(xx-hit.x)**2))*0.7;h[xx]=+Math.max(2,Math.min(h[xx],hit.y-dz+2)).toFixed(1);}}
  return {path,hit,hp,h,hits};
}
// the field from the side: a unit is 0.7 m (the field is 70 m across, a tank 7 m long, 6 px a unit in the still scene:
// 0.086 px a centimetre). A village and its palms stand on the dunes behind the field, a little smaller for being farther
function tkScene(P,nt){const S=SCN,kf=.06,fy=214;let s=S.sky(600,360,P);
  s+=`<path d="M0 226q90-26 200-12t200-14t200 20V360H0z" fill="${P.sand2}"${S.o(1.6)}/>`;
  for(const [x,w,h,y] of [[62,58,300,222],[128,40,260,220],[402,66,330,208],[474,38,250,210]])s+=S.wallF(x,y,w,kf,P,{h,band:false,win:[w/2]});
  for(const [x,l,y] of [[34,1,226],[196,-1,216],[378,1,208],[548,-1,216]])s+=S.palmF(x,y,kf,P,{lean:l});
  return s+`<path d="M0 250q150-22 300-4t300-8V360H0z" fill="${P.sand}"${S.o(1.6)}/>`;}
// where a shell would start for an aim (no wind in it: reading the wind is the gunner's work)
function tkArc(d,s,ang,pow){const rad=ang*Math.PI/180,v=pow*.45,tp=tkTip(d,s,ang),dt=.02;let x=tp.x,y=tp.y,vx=Math.cos(rad)*v,vy=Math.sin(rad)*v;const P=[];for(let k=0;k<33;k++){vy-=TK_G*dt;x+=vx*dt;y+=vy*dt;if(k%3===2)P.push(x.toFixed(1)+','+(60-y).toFixed(1));}return P.join(' ');}
function tankSVG(d,i,ang,on){const x=d.tx[i],y=60-tkY(d,i),c=col(d,i),O='stroke="#17233A" stroke-width=".3" stroke-linejoin="round"',hp=d.hp[i];
  return `<g class="tank ${on?'on':''}" transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${TKS})">
    <ellipse cx=".9" cy=".1" rx="3.7" ry=".6" fill="#0B1522" opacity=".26"/>${on?'<ellipse rx="4.5" ry=".95" fill="none" stroke="#FFD84D" stroke-width=".36"/>':''}
    <g class="tk-gun" transform="translate(0 -3.1) rotate(${(-ang).toFixed(1)})"><rect y="-.42" width="3.5" height=".84" rx=".3" fill="#2D4763" ${O}/><rect x="2.9" y="-.58" width=".85" height="1.16" rx=".22" fill="#2D4763" ${O}/></g>
    <path d="M-1.6 -2.5A1.6 1.6 0 0 1 1.6 -2.5Z" fill="${c}" ${O}/><path d="M-2.9 -1.2H2.9L2.1 -2.6H-2.1Z" fill="${c}" ${O}/><path d="M-1.8 -2.22H1.8" stroke="${shade(c,.4)}" stroke-width=".25" stroke-linecap="round"/>
    <rect x="-3.2" y="-1.35" width="6.4" height="1.45" rx=".72" fill="#22374F" ${O}/>${[-2.25,-.75,.75,2.25].map(w=>`<circle cx="${w}" cy="-.62" r=".42" fill="#C9D5E2" stroke="#17233A" stroke-width=".16"/>`).join('')}
    <rect x="-3.1" y="-5.7" width="6.2" height="1.1" rx=".55" fill="#fff" ${O}/><rect x="-2.86" y="-5.47" width="${(5.72*hp/100).toFixed(2)}" height=".64" rx=".32" fill="${hp>50?'#4CB97F':hp>25?'#F6C445':'#EC6158'}"/>${on?'<path class="tkon" d="M-1.05 -8.7H1.05L0 -7.1Z" fill="#FFD84D" stroke="#17233A" stroke-width=".25" stroke-linejoin="round"/>':''}</g>`;}
// after 12 turns each the healthiest tank wins
const tkEnd=x=>x.turns>=12*x.pl.length?{...x,win:mostPts(x.hp.map((h,s)=>x.out[s]==='1'?-1:h))}:x;
GAMES.tanks={name:'معركة الدبابات',cat:'fight',lbc:'#4D5656',
  // online each shot (and each drive, which also brings a new wind) is made on the host's phone; the shell choice is the phone's own
  net:{host:['fire','mv'],local:['wpn']},redeal:d=>d,
  icon:`<svg viewBox="0 0 100 100"><defs><linearGradient id="tks" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#85C1E9"/><stop offset="1" stop-color="#D6EAF8"/></linearGradient></defs><rect width="100" height="100" fill="url(#tks)"/><path d="M0 76Q25 60 50 72T100 66V100H0Z" fill="#58D68D"/><path d="M0 84Q30 76 60 84T100 80V100H0Z" fill="#45B39D"/><rect x="18" y="60" width="20" height="9" rx="3" fill="#EC6158"/><path d="M28 62L40 52" stroke="#2D4763" stroke-width="3"/><path d="M42 50Q60 20 74 52" stroke="#2D4763" stroke-width="2" stroke-dasharray="3 3" fill="none"/><circle cx="76" cy="58" r="6" fill="#F5B041"/></svg>`,
  init:n=>{const ph=[Math.random()*6,Math.random()*6,Math.random()*6];const h=[];for(let x=0;x<=100;x++)h.push(+Math.max(6,Math.min(36,20+7*Math.sin(x/9+ph[0])+5*Math.sin(x/4.3+ph[1])+3*Math.sin(x/2.1+ph[2]))).toFixed(1));
    const slots=shuffle(Array(n).fill(0).map((_,i)=>n===1?50:8+i*(84/(n-1))));return {h,tx:slots,hp:Array(n).fill(100),ang:slots.map(x=>x<50?50:130),wind:rnd(9)-4,shot:null,sid:0,turns:0,hv:Array(n).fill(2),fu:Array(n).fill(2),mvd:null};},
  points:d=>d.hp.map(h=>h+' ❤'),
  status:(d,ctx)=>(d.shot&&d.shot.msg?`<small>${d.shot.msg}</small><br>`:'')+turnTxt(d,ctx),
  // a turn that passed by (time) counts in the 12 turns each too
  onTimeout:d=>tkEnd({...d,turns:d.turns+1,turn:nextSeat(d,d.turn),wind:rnd(9)-4}),
  // a turn can also be spent driving (fu: two drives a game): 9 steps along the ground, never onto another tank or off the field
  tkDrive(d,t,dir){const x=d.tx[t],to=Math.max(4,Math.min(96,x+dir*9));if(Math.abs(to-x)<2||d.tx.some((o,k)=>k!==t&&d.out[k]!=='1'&&Math.abs(o-to)<6&&Math.sign(o-x)===dir))return null;return to;},
  render(d,ctx){const my=ctx.my;const t=d.turn;const ang=tkAng(d,t),pow=tkPow(d,t);
    const Y=y=>60-y,ridge='M'+d.h.map((y,x)=>`${x} ${Y(y).toFixed(1)}`).join(' L'),w=d.wind,fx=50,fy=Y(tkHeight(d.h,fx));
    // the ground is the game's own (a blast digs it), so it is drawn here; the sky and what is far are the still scene
    let s=`<svg viewBox="0 0 100 60" preserveAspectRatio="xMidYMax meet" class="tanks ${SCN.bg('tanks','2',600,360,tkScene,'foot')} ${my&&d.win==null?'can sc-grab':''}" id="tkf"><path class="tk-gr" d="${ridge} L100 61H0Z"/><path class="tk-gr2" d="${'M'+d.h.map((y,x)=>`${x} ${(Y(y)+1.7).toFixed(1)}`).join(' L')}"/>
      <g transform="translate(${fx} ${fy.toFixed(1)}) scale(.1)"><path d="M0 0l${(60*SCN.SHV.front[0]).toFixed(0)} ${(60*SCN.SHV.front[1]).toFixed(0)}" stroke="#0B1522" stroke-width="5" stroke-linecap="round" opacity=".24"/>${SCN.windFlag(w,60)}</g><text x="${fx+(w<0?2.6:-2.6)}" y="${(fy-2.2).toFixed(1)}" text-anchor="middle" class="sc-say tk-w">${w?Math.abs(w):''}</text>`;
    d.pl.forEach((r,i)=>{if(d.out[i]==='1')return;s+=`<g id="tkw${i}">${tankSVG(d,i,i===t&&my?ang:d.ang[i],i===t&&d.win==null)}</g>`;});
    if(my)s+=`<polyline id="aim" class="tk-arc" points="${tkArc(d,t,ang,pow)}"/>`;
    s+=`<g id="fx"></g></svg>`;
    if(my){const hl=(d.hv||[])[t]||0,fl=(d.fu||[])[t]||0,heavy=S.draft.tkw==='h'&&hl>0,mv=(dir,tx)=>fl?`<button class="btn navy" data-ga="mv" data-i="${dir}" ${GAMES.tanks.tkDrive(d,t,dir)==null?'disabled':''}>${tx}</button>`:'';
      s+=`<p class="tklbl">اسحب للخلف عكس الهدف، وأفلت للإطلاق</p>
      <div class="row tkrow">${mv(-1,'تحرّك ⬅')}<div class="segs tkw">${[['n','قذيفة عادية'],['h',`ثقيلة (${hl})`]].map(([k,tx])=>`<button class="seg ${(k==='h')===heavy?'on':''}" data-ga="wpn" data-i="${k==='h'?1:0}" ${k==='h'&&!hl?'disabled':''}>${tx}</button>`).join('')}</div>${mv(1,'➡ تحرّك')}</div>${fl?`<small class="note tkfu">تقدر تتحرك ${fl===2?'مرتين':'مرة'} بدل ما تطلق</small>`:''}${SCN.go('fire',0,'أطلق')}`;}
    return s;},
  click(a,i,d,ctx){if(!ctx.my)return;const t=d.turn;
    if(a==='wpn'){S.draft.tkw=i&&((d.hv||[])[t]||0)>0?'h':'n';render();return;}
    if(a==='mv'){if(!((d.fu||[])[t]>0)||(i!==1&&i!==-1))return;const to=GAMES.tanks.tkDrive(d,t,i);if(to==null)return;const tx=[...d.tx],fu=[...d.fu];tx[t]=to;fu[t]--;
      act(tkEnd({...d,tx,fu,mvd:[t,d.tx[t],(d.mvd?d.mvd[2]:0)+1],shot:{msg:`${nm(d,t)} حرّك دبابته 🚜`},turns:d.turns+1,wind:rnd(9)-4,turn:nextSeat(d,t)}));return;}
    if(a!=='fire')return;const ang=tkAng(d,t),pow=tkPow(d,t),hv=S.draft.tkw==='h'&&((d.hv||[])[t]||0)>0;
    const r=tkFire(d,t,ang,pow,hv);let out=d.out;r.hp.forEach((h,s)=>{if(h<=0&&out[s]!=='1')out=setAt(out,s,'1');});
    const al=aliveSeats(d,out);const turns=d.turns+1;let win=null;if(al.length===1)win=al[0];else if(!al.length)win='d';else if(turns>=12*d.pl.length)win=mostPts(r.hp.map((h,s)=>out[s]==='1'?-1:h));
    const angs=[...d.ang];angs[t]=ang;const pw=d.pl.map((_,s)=>(d.pw||[])[s]??60);pw[t]=pow;const msg=`${nm(d,t)} أطلق`+(r.hits.length?`: ${r.hits.map(x=>`${nm(d,x.s)} -${x.dmg}`).join('، ')}`:' وما صاب');
    S.draft.angs=undefined;S.draft.pow=undefined;S.draft.tkw=undefined;const hvs=d.pl.map((_,k)=>(d.hv||[])[k]??2);if(hv)hvs[t]--;
    act({...d,h:r.h,hp:r.hp,out,ang:angs,pw,hv:hvs,shot:{path:r.path,hit:r.hit,hits:r.hits,msg:hv?msg.replace('أطلق','أطلق الثقيلة 💣'):msg,...(hv?{hv:1}:{})},sid:d.sid+1,turns,wind:rnd(9)-4,turn:win==null?nextSeat(d,t,out):t,win});},
  after(d,ctx){const f=document.getElementById('tkf');if(!f)return;const still=r2Rm(),lite=r2Lite();
    // a tank that drove rolls from where it stood (transform on its wrapper only; nothing moves with reduced motion)
    if(d.mvd&&once('tkm'+d.gid+':'+d.mvd[2])&&!still){const w=document.getElementById('tkw'+d.mvd[0]);if(w&&w.animate){const s0=d.mvd[0],dx=d.mvd[1]-d.tx[s0],dy=-(tkHeight(d.h,d.mvd[1])-tkY(d,s0));
      try{w.animate([{transform:`translate(${dx.toFixed(2)}px,${dy.toFixed(2)}px)`},{transform:'none'}],{duration:lite?300:420,easing:'cubic-bezier(.3,.7,.4,1)'});}catch(e){}}}
    // the aim: the gun of this phone's tank turns and the start of the shell's way is drawn, without a new render
    const upd=()=>{const d=S.st.d,ctx=mkCtx();if(!d||!d.tx)return;const t=d.turn,ang=tkAng(d,t),pow=tkPow(d,t),el=document.getElementById('aim'),g=f.querySelector('.tank.on .tk-gun');
      if(el){el.setAttribute('points',tkArc(d,t,ang,pow));el.style.stroke=G.p?r2Heat(G.p):'';}if(g&&ctx.my)g.setAttribute('transform',`translate(0 -3.1) rotate(${(-ang).toFixed(1)})`);};
    // pull back from anywhere: the gun points the other way, the longer the pull the harder the shot; let go to fire
    const G=f._g||(f._g={p:0});
    SCN.grab(f,f.classList.contains('can')?{down:q=>{G.from=q;G.p=0;},off:()=>{G.from=null;G.p=0;upd();},
      move:q=>{if(!G.from)return;const dx=G.from.x-q.x,dy=G.from.y-q.y,l=Math.hypot(dx,dy),was=G.p;G.p=l<2?0:Math.min(1,(l-2)/30);if(!G.p)return;let a=Math.round(Math.atan2(-dy,dx)*180/Math.PI);if(a<0)a=dx<0?180:0;
        S.draft.angs=String(180-a);S.draft.pow=String(Math.round(10+G.p*90));if(G.p===1&&was<1)r2Buzz(12);upd();},
      up:()=>{const v=G.p,was=G.from;G.from=null;G.p=0;if(!was||v<.04){upd();return;}r2Buzz(18);SCN.fire('fire');}}:null);
    // the shell flies along its path (0.7 s at most, shorter in light mode), then the blast: it tells where the shot went.
    // With reduced motion nothing flies, only where it hit is shown
    if(d.shot&&d.shot.path&&once('tk'+d.gid+d.sid)){const fx=document.getElementById('fx');if(!fx)return;S.holdRender=true;const P=d.shot.path;const ns='http://www.w3.org/2000/svg';
      const mk=(tag,at)=>{const e=document.createElementNS(ns,tag);for(const k in at)e.setAttribute(k,at[k]);fx.appendChild(e);return e;};
      const trail=mk('polyline',{fill:'none',stroke:'#fff','stroke-width':'.5','stroke-dasharray':'.1 1.2','stroke-linecap':'round'});
      const ball=mk('circle',{r:'1',fill:'#2D4763',stroke:'#17233A','stroke-width':'.3'});
      mk('circle',{cx:P[0][0],cy:60-P[0][1],r:'1.6',fill:'#FFD968',class:'flash'});sfx('tap');
      let k=still?P.length:0;const pts=[];const stepT=Math.max(8,(lite?450:700)/P.length);
      const go=()=>{if(k>=P.length){ball.remove();const h=d.shot.hit;if(h){const cx=h.x,cy=60-h.y;mk('circle',{cx,cy,r:d.shot.hv?'1.8':'1.2',fill:d.shot.hv?'#EC6158':'#F2874B',stroke:'#17233A','stroke-width':'.3',class:'boom'});mk('circle',{cx,cy,r:'1',fill:'none',stroke:'#fff','stroke-width':'.5',class:'shock'});
          for(let j=0;j<8;j++){const an=j/8*Math.PI*2;mk('circle',{cx,cy,r:'.45',fill:j%2?'#8E6B45':'#F6C445',class:'deb',style:`--dx:${(Math.cos(an)*6).toFixed(1)}px;--dy:${(Math.sin(an)*5-3).toFixed(1)}px`});}
          f.classList.add('quake');sfx('lose');}
        setTimeout(()=>{f.classList.remove('quake');S.holdRender=false;if(S.renderPending)render();},h?420:60);return;}
        const [x,y]=P[k++];ball.setAttribute('cx',x);ball.setAttribute('cy',60-y);pts.push(x+','+(60-y));trail.setAttribute('points',pts.join(' '));setTimeout(go,stepT);};
      go();}}
};

/* ---------- dice wars ---------- */
const DW_W=7,DW_H=8;
function dwNb(i){const r=Math.floor(i/DW_W),c=i%DW_W,o=r%2?[[-1,0],[-1,1],[0,-1],[0,1],[1,0],[1,1]]:[[-1,-1],[-1,0],[0,-1],[0,1],[1,-1],[1,0]];
  return o.map(([dr,dc])=>[r+dr,c+dc]).filter(([rr,cc])=>rr>=0&&rr<DW_H&&cc>=0&&cc<DW_W).map(([rr,cc])=>rr*DW_W+cc);}
function dwLargest(own,s){const seen=new Set();let best=0;const ss=String(s);for(let i=0;i<own.length;i++){if(own[i]!==ss||seen.has(i))continue;let n=0;const st=[i];seen.add(i);while(st.length){const k=st.pop();n++;for(const b of dwNb(k))if(own[b]===ss&&!seen.has(b)){seen.add(b);st.push(b);}}best=Math.max(best,n);}return best;}
/* end of turn: one new die for every land in the biggest joined block, dropped at random on lands that are not full. Dice that find no
   room wait in the store (stk, up to 64) and come out with the next turn's new dice, as in the classic game */
function dwEnd(d){const t=d.turn,ts=String(t);let dice=[...d.dice].map(Number);const stk=d.pl.map((_,k)=>(d.stk||[])[k]||0);const got=dwLargest(d.own,t);let add=got+stk[t];const mine=[...d.own].map((o,i)=>o===ts?i:-1).filter(i=>i>=0);
  const rf={};let guard=0;while(add>0&&guard++<600){const c=mine.filter(i=>dice[i]<8);if(!c.length)break;const k=c[rnd(c.length)];dice[k]++;rf[k]=(rf[k]||0)+1;add--;}stk[t]=Math.min(64,add);
  const turns=(d.turns||0)+1;let win=null;if(turns>=30*d.pl.length){const c=d.pl.map((r,s)=>d.out[s]==='1'?-1:[...d.own].filter(o=>o===String(s)).length);win=mostPts(c);}
  S.dwSel=null;return {...d,dice:dice.join(''),turns,win,stk,turn:nextSeat(d,t),sid:(d.sid||0)+1,last:{msg:`${nm(d,t)} خلّص دوره وأخذ ${got===1?'زهرة':got===2?'زهرتين':got<11?got+' زهرات':got+' زهرة'} تعزيز${stk[t]?`، وخزّن ${stk[t]}`:''}`,rf:Object.entries(rf).slice(0,30).map(([k,n])=>[+k,n])}};}
GAMES.dwars={name:'حرب الزهر',cat:'fight',lbc:'#1A5276',
  // online the attack dice and the new dice at the end of a turn are thrown on the host's phone
  net:{host:['end']},redeal:d=>d,
  icon:`<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#21618C"/>${[[24,30,'#EC6158'],[50,30,'#4AB1E8'],[76,30,'#EC6158'],[37,52,'#4AB1E8'],[63,52,'#4CB97F'],[24,74,'#4CB97F'],[50,74,'#EC6158'],[76,74,'#4AB1E8']].map(([x,y,c])=>`<path d="M${x} ${y-13}l11 6.5v13l-11 6.5l-11-6.5v-13z" fill="${c}" stroke="#fff" stroke-width="2"/>`).join('')}<rect x="44" y="44" width="12" height="12" rx="3" fill="#fff"/><circle cx="47.5" cy="47.5" r="1.4" fill="#2D4763"/><circle cx="52.5" cy="52.5" r="1.4" fill="#2D4763"/></svg>`,
  init:n=>{const N=DW_W*DW_H;const own=Array(N).fill('.');const cells=shuffle([...Array(N).keys()].filter(()=>Math.random()>0.1));const per=Math.floor(cells.length/n);
    cells.slice(0,per*n).forEach((c,k)=>own[c]=String(k%n));const dice=Array(N).fill(0);
    for(let s=0;s<n;s++){const mine=own.map((o,i)=>o===String(s)?i:-1).filter(i=>i>=0);mine.forEach(i=>dice[i]=1);let extra=Math.round(per*1.6);while(extra>0){const i=mine[rnd(mine.length)];if(dice[i]<8){dice[i]++;extra--;}}}
    return {own:own.join(''),dice:dice.join(''),last:null,sid:0,stk:Array(n).fill(0)};},
  points:d=>d.pl.map((r,s)=>[...d.own].filter(o=>o===String(s)).length+' ⬢'+((d.stk||[])[s]?` 📦${d.stk[s]}`:'')),
  onTimeout:d=>dwEnd(d),
  status:(d,ctx)=>(d.last&&d.last.msg?`<small>${d.last.msg}</small><br>`:'')+turnTxt(d,ctx),
  render(d,ctx){const my=ctx.my,t=d.turn,ts=String(t);let sel=my?S.dwSel:null;if(sel!=null&&(d.own[sel]!==ts||+d.dice[sel]<2))sel=null;const targets=sel!=null?new Set(dwNb(sel).filter(b=>d.own[b]!=='.'&&d.own[b]!==ts&&!sameTeam(d,+d.own[b],t))):new Set();
    const w=100/(DW_W+0.5),r=w/Math.sqrt(3),vh=(DW_H-1)*1.5*r+2*r;
    const hex=(cx,cy)=>[0,1,2,3,4,5].map(k=>{const a=Math.PI/180*(60*k-90);return (cx+r*0.97*Math.cos(a)).toFixed(2)+','+(cy+r*0.97*Math.sin(a)).toFixed(2);}).join(' ');
    let s=`<svg viewBox="0 0 100 ${vh.toFixed(1)}" class="dwmap">`;
    for(let i=0;i<d.own.length;i++){const o=d.own[i];if(o==='.')continue;const rr=Math.floor(i/DW_W),cc=i%DW_W;const cx=w/2+cc*w+(rr%2?w/2:0),cy=r+rr*1.5*r;const n=+d.dice[i];
      const mine=o===ts,can=my&&((mine&&n>1)||targets.has(i));const cls=`${sel===i?'sel':''} ${targets.has(i)?'tg':''} ${d.last&&(d.last.a===i||d.last.b===i)&&once('dw'+d.gid+d.sid+'_'+i)?'flash':''}`;
      s+=`<g class="hx ${cls}" ${can?`data-ga="cell" data-i="${i}"`:''}><polygon points="${hex(cx,cy)}" fill="${sel===i?COLS[d.pl[+o]]:LIGHT[d.pl[+o]]}" stroke="${COLS[d.pl[+o]]}" stroke-width="${sel===i||targets.has(i)?1.1:.5}"/>
        ${n>=4?`<rect x="${(cx-1.6).toFixed(2)}" y="${(cy-3.6).toFixed(2)}" width="4.8" height="4.8" rx="1" fill="#E3E9F0" stroke="#2D4763" stroke-width=".22"/>`:''}<rect x="${(cx-2.4).toFixed(2)}" y="${(cy-2.05).toFixed(2)}" width="4.8" height="4.8" rx="1" fill="#9FB0C2"/><rect x="${(cx-2.4).toFixed(2)}" y="${(cy-2.6).toFixed(2)}" width="4.8" height="4.8" rx="1" fill="#fff" stroke="#2D4763" stroke-width=".22"/><text x="${cx.toFixed(2)}" y="${(cy+1.2).toFixed(2)}" text-anchor="middle" font-size="3.6" font-weight="800" fill="#2D4763">${n}</text></g>`;}
    // the new dice of the turn just ended: a small «+n» rises from each land that got some
    if(d.last&&d.last.rf&&pigNew('dwf'+d.gid+':'+d.sid)){for(const [i,k] of d.last.rf){const rr=Math.floor(i/DW_W),cc=i%DW_W;const cx=w/2+cc*w+(rr%2?w/2:0),cy=r+rr*1.5*r;
      s+=`<text class="dwplus" x="${cx.toFixed(2)}" y="${(cy-3.2).toFixed(2)}" text-anchor="middle" font-size="3.4" font-weight="900" data-k="f${d.sid}_${i}">+${k}</text>`;}}
    s+='</svg>';
    if(d.last&&d.last.ra){const L=d.last;const sa=L.ra.reduce((a,b)=>a+b,0),sb=L.rb.reduce((a,b)=>a+b,0);const fresh=once('dwr'+d.gid+d.sid);
      s+=`<div class="dwroll ${fresh?'shake':''}"><div class="${L.win?'w':''}" style="--c:${col(d,L.sa)};--ci:${tcol(d,L.sa)}"><b>${nm(d,L.sa)}</b><span>${L.ra.map(x=>`<i class="dice ${fresh?'roll':''}">${diceSVG(x)}</i>`).join('')}</span><em>${sa}</em></div><strong>${L.win?'🏆':'🛡️'}</strong><div class="${L.win?'':'w'}" style="--c:${col(d,L.sb)};--ci:${tcol(d,L.sb)}"><b>${nm(d,L.sb)}</b><span>${L.rb.map(x=>`<i class="dice ${fresh?'roll':''}">${diceSVG(x)}</i>`).join('')}</span><em>${sb}</em></div></div>`;}
    if(my)s+=`<div class="acts">${sel!=null?'<button class="btn navy" data-ga="unsel">إلغاء</button>':''}<button class="btn blue" data-ga="end">إنهاء الدور ⏭</button></div>`;
    return s;},
  click(a,i,d,ctx){if(!ctx.my)return;const t=d.turn,ts=String(t);
    if(a==='unsel'){S.dwSel=null;render();return;}
    if(a==='end'){S.dwSel=null;act(dwEnd(d));return;}
    if(a!=='cell')return;
    if(d.own[i]===ts){S.dwSel=+d.dice[i]>1?(S.dwSel===i?null:i):null;render();return;}
    const from=S.dwSel;if(from==null||!dwNb(from).includes(i)||d.own[i]==='.'||d.own[i]===ts||sameTeam(d,+d.own[i],t))return;
    const na=+d.dice[from],nb=+d.dice[i];const ra=Array(na).fill(0).map(()=>1+rnd(6)),rb=Array(nb).fill(0).map(()=>1+rnd(6));const win=ra.reduce((x,y)=>x+y,0)>rb.reduce((x,y)=>x+y,0);
    const def=+d.own[i];let own=d.own,dice=d.dice;
    if(win){own=setAt(own,i,ts);dice=setAt(setAt(dice,i,String(na-1)),from,'1');}else dice=setAt(dice,from,'1');
    let out=d.out;if(!own.includes(String(def)))out=setAt(out,def,'1');const al=aliveSeats(d,out);
    S.dwSel=win&&na-1>1?i:null;
    act({...d,own,dice,out,sid:d.sid+1,last:{a:from,b:i,sa:t,sb:def,ra,rb,win,msg:`${nm(d,t)} هاجم ${nm(d,def)} و${win?'انتصر':'خسر'}`},win:al.length===1?al[0]:null});}
};

/* ---------- sword duel (quick draw) ---------- */
GAMES.duel=spdBase({name:'مبارزة السيوف',lbc:'#17202A',icon:`<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#1B2631"/><circle cx="70" cy="28" r="14" fill="#F9E79F"/><path d="M0 78H100V100H0Z" fill="#273746"/><path d="M22 80l10-30 6 30M70 80l-8-30-8 30" fill="#0B0F14"/><path d="M34 52l20-24M60 52l-18-22" stroke="#D5DBDB" stroke-width="3" stroke-linecap="round"/></svg>`,
  art:'<div class="duel prev"><span class="stars"></span><span class="moon"></span><span class="hills"></span><span class="sam l"></span><span class="sam r"></span></div>',
  title:'المبارزة تبدأ بصمت. لما تطلع «!» اسحب سيفك بأسرع ما يمكن. انتبه من «؟» الخادعة: اللي يسحب قبل «!» يخسر الجولة',
  // the wait and the feint come from the round (the same on every phone): in most rounds a «؟» flashes first to catch a hasty hand
  start(d,st){st.phase='wait';st.fk=false;const R=srng(d,'du'+d.rd),wait=1800+R()*3000,fake=R()<.65?Math.round(wait*(.3+R()*.4)):0;
    if(fake)st.t1=setTimeout(()=>{if(S.sp!==st||st.phase!=='wait')return;st.fk=true;render();st.t2=setTimeout(()=>{if(S.sp===st&&st.phase==='wait'){st.fk=false;render();}},420);},fake);
    st.timer=setTimeout(()=>{if(S.sp===st){st.phase='go';st.fk=false;st.t0=performance.now();render();}},wait);},
  view(d,ctx,st){if(st.phase==='wait'||st.phase==='go')return `<button class="duel ${st.phase} ${st.fk?'fake':''}" data-ga="tap"><span class="stars"></span><span class="moon"></span><span class="hills"></span><span class="sam l"></span><span class="sam r"></span><b>${st.phase==='go'?'!':st.fk?'؟':''}</b></button>`;return waitCard();},
  click(a,i,d,ctx,st){if(a!=='tap')return;if(st.phase==='wait'){clearTimeout(st.timer);clearTimeout(st.t1);clearTimeout(st.t2);st.t0=performance.now();toast(st.fk?'انخدعت! هذي مو الإشارة':'سحبت بدري! خسرت الجولة');spdSubmit(d,ctx,false);return;}if(st.phase==='go'){sfx('pop');spdSubmit(d,ctx,true);}}});
GAMES.duel.cat='fight';

/* ---------- tapping battle ----------
   Five rounds of 5 seconds, and the rounds change (the same on every phone, from the round's seed):
   0 the most taps wins; 1 hit an exact number: the counter hides for the last ten, so you count in your head, and the closest wins;
   2 two pads, left and right: only taps that change hands count */
// the most taps a round of five seconds can hold (a hundred a second: no hand comes near it)
const TW_MAX=500;
const twType=d=>(Math.floor(srng(d,'twt')()*3)+d.rd)%3;
const twGoal=d=>22+Math.floor(srng(d,'twg'+d.rd)()*14);
const TWT=[['👊','الأسرع','اضغط الزر بأسرع وأكثر ما تقدر خلال 5 ثواني'],['🎯','بالضبط',''],['🤲','يمين ويسار','زرّين: اضغط يمين ثم يسار بالتناوب. ضغطتين ورا بعض على نفس الزر ما تنحسب']];
const twTitle=d=>{const t=twType(d);return t===1?`اضغط ${twGoal(d)} ضغطة بالضبط خلال 5 ثواني. العدّاد يختفي قبل الهدف بعشر، كمّل العد في راسك. الأقرب يفوز`:TWT[t][2];};
const twHide=(d,n)=>twType(d)===1&&n>=twGoal(d)-10;
// the bar drains by itself (a css animation on the node made when the round starts), so nothing holds the screen
function twView(d,ctx,st){const t=twType(d),g=twGoal(d);
  const pads=t===2?`<div class="twpads">${[1,0].map(k=>`<button class="tapbtn tws ${st.side===k?'last':''}" data-ga="tap" data-i="${k}">${k?'🤚<small>يمين</small>':'✋<small>يسار</small>'}</button>`).join('')}</div>`:`<button class="tapbtn" data-ga="tap">${t===1?'🎯 اضغط!':'👊 اضغط!'}</button>`;
  return `<div class="spd tw t${t}">${t===1?`<div class="twgoal">الهدف <b>${g}</b></div>`:''}<div class="memnum" id="tapn">${twHide(d,st.n)?'؟':st.n||0}</div>${pads}<div class="tbar" style="margin-top:12px"><i id="tapt" class="twd"></i></div></div>`;}
function twClick(a,i,d,ctx,st){if(a!=='tap'||st.phase!=='go')return;
  if(twType(d)===2){const k=i?1:0;if(k===st.side)return;st.side=k;app.querySelectorAll('.tws').forEach(b=>b.classList.toggle('last',+b.dataset.i===k));}
  st.n++;const el=document.getElementById('tapn');if(el){el.textContent=twHide(d,st.n)?'؟':st.n;el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump');}}
const twTx=n=>n===1?'ضغطة':n===2?'ضغطتين':n>2&&n<11?n+' ضغطات':n+' ضغطة';
// last round's taps, best first (in the exact round: the closest to the goal)
function twBoard(d){if(!Array.isArray(d.lr))return '';const g=d.lg,k=v=>v<0?1e9:g?Math.abs(v-g):-v;
  const rows=seatsOf(d).filter(s=>d.lr[s]>=0||d.out[s]!=='1').map(s=>({s,v:d.lr[s]})).sort((a,b)=>k(a.v)-k(b.v));if(!rows.length)return '';
  const mx=Math.max(1,...rows.map(r=>r.v));
  return `<div class="spr" id="spr${d.rd}"><div class="spr-h">نتيجة الجولة ${d.win!=null?'الأخيرة':d.rd}${g?` • الهدف ${g}`:''}</div>${rows.map((r,j)=>`<div class="spr-r ${d.sg[r.s]?'w':''} ${r.v<0?'nt':''}" style="--c:${col(d,r.s)};--ci:${tcol(d,r.s)};--j:${j}"><i class="spr-m">${d.sg[r.s]?'⭐':r.v<0?'':j+1}</i><b>${nm(d,r.s)}</b><span class="spr-bar">${r.v>0?`<i style="width:${Math.max(8,Math.round(r.v/mx*100))}%"></i>`:''}</span><em>${r.v<0?'—':twTx(r.v)}</em>${d.sg[r.s]?'<u class="spr-g">+1</u>':''}</div>`).join('')}</div>`;}
const twMine=p=>`<div class="spd-me">ضغطت <b>${p.ms}</b></div>`;
GAMES.tapwar={...spdBase({name:'معركة الضغط',lbc:'#1E8449',icon:iconE('#27AE60','👊'),art:'<div class="tapbtn prev">👊</div>',title:'',
  start(d,st){st.phase='go';st.n=0;st.side=-1;st.t0=performance.now();const v=+st.key.split(':').pop();st.timer=setTimeout(()=>{if(S.sp!==st)return;// left the game or round meanwhile: the hold and the pick belong to something else now
    S.holdRender=false;st.phase='sent';const nd=S.st.d;if(nd&&nd.gid===d.gid&&nd.rd===d.rd)simulPick(d,v,{ok:true,ms:st.n});else render();},5000);},
  view:twView,click:twClick}),
  cat:'fight',
  // the start card names this round's kind
  render(d,ctx){if(d.win!=null)return `<div class="spd">${twBoard(d)}</div>`;if(!ctx.my)return ctx.v>=0&&hasPicked(d,ctx.v)?waitCard(d,ctx,twMine):'';const st=spdState(d,ctx.v);
    const t=twType(d);if(st.phase==='ready')return readyCard(`<b class="twk">${TWT[t][0]} ${TWT[t][1]}</b><br>${twTitle(d)}`,`<div class="tapbtn prev">${TWT[t][0]}</div>`,d,twBoard);return twView(d,ctx,st);},
  // easy is slow and counts badly, hard is quick and steady
  botPick(d,s,lv){const t=twType(d);if(t===1){const g=twGoal(d),e=[0,5,2,1][lv];return {ok:true,ms:Math.max(0,g+rnd(e*2+1)-e)};}
    const n=[0,18,27,35][lv]+rnd(8);return {ok:true,ms:t===2?Math.round(n*.7):n};},
  // a pick is the taps counted in the round's five seconds: a whole number no hand reaches the end of (TW_MAX)
  privOk:pickOk((d,s,k)=>pObj(k)&&k.ok===true&&pInt(k.ms,0,TW_MAX)),
  resolve(d,picks){const pts=[...d.pts],t=twType(d),g=twGoal(d);const v=picks.map(p=>p&&p.ok&&Number.isFinite(p.ms)?Math.max(0,Math.round(p.ms)):-1);
    const sc=v.map(x=>x<0?-1e9:t===1?-Math.abs(x-g):x),mx=Math.max(...sc);const top=sc.map((x,s)=>x===mx&&v[s]>0?s:-1).filter(s=>s>=0);
    // the exact round can have several winners (everyone who is as close); the others need a single best
    const won=top.length===1||(t===1&&top.length>0),sg=pts.map(()=>0);if(won)top.forEach(s=>{pts[s]++;sg[s]=1;});
    const rd=d.rd+1;return {...d,pts,rd,sg,lr:v,lg:t===1?g:0,res:`${TWT[t][0]} ${TWT[t][1]}${t===1?` (${g})`:''}: `+d.pl.map((r,s)=>v[s]>=0?`${nm(d,s)} ${twTx(v[s])}`:'').filter(Boolean).join('، ')+(won?`. الأقوى: ${top.map(s=>nm(d,s)).join(' و')}`:''),win:rd>=SPD_ROUNDS?mostPts(pts,d):null};},
};
