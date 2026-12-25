'use strict';
/* two-sided board games: chess and Arabic dama. With more than two players the seats split into two teams
   (even seats against odd seats) and the members of a team take turns moving for their side. */

/* ---------- teams ---------- */
// members still playing (seats that left or were skipped are out)
const tmSeats=(d,side)=>d.pl.map((_,s)=>s).filter(s=>s%2===side&&(d.out||'')[s]!=='1');
const tmNow=(d,side)=>{const m=tmSeats(d,side);return m.length?m[(d.tr[side]||0)%m.length]:d.turn;};
// after `side` moved: its next member moves next time, and the other side's current member moves now
function tmPass(d,side){const tr=[...d.tr];tr[side]=(tr[side]+1)%(tmSeats(d,side).length||1);return {tr,turn:tmNow({...d,tr},1-side)};}
// three or more on a side: the one whose move it is "and team", so the status line never runs past two lines
const tmName=(d,side)=>{const m=tmSeats(d,side);return m.length===1?nameTag(d,m[0]):m.length===2?m.map(s=>nameTag(d,s)).join(' و'):`${nameTag(d,tmNow(d,side))} وفريقه`;};
const tmWin=(d,side)=>{let m=tmSeats(d,side);if(!m.length)m=d.pl.map((_,s)=>s).filter(s=>s%2===side);return {win:m[0],wins:m};};
// a member left (skip or kick): each side keeps its rotation on the member due next (or the next one still here);
// a side with nobody left loses. While a double is offered (tavla) the asked side acts
function tmSkip(nd,d){d=d||nd;if(nd.win!=null)return {...nd,end:'left'};
  for(const side of [0,1])if(!tmSeats(nd,side).length)return {...nd,...tmWin(nd,1-side),end:'left'};
  const tr=[0,1].map(side=>{const o=tmSeats(d,side),m=tmSeats(nd,side),k=(d.tr[side]||0)%(o.length||1);
    for(let j=0;j<o.length;j++){const x=o[(k+j)%o.length];if(m.includes(x))return m.indexOf(x);}return 0;});
  const x={...nd,tr};return {...x,turn:tmNow(x,x.ph==='dbl'?1-x.sd:x.sd)};}
const tmMySide=(d,ctx)=>ctx.local?d.sd:(ctx.v>=0?ctx.v%2:0);

/* ---------- chess ---------- */
// board: 64 chars, row 0 is rank 8. Upper case white (side 0), lower case black (side 1)
const CH0='rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR';
const chSide=p=>p==='.'?-1:(p<'a'?0:1);
const N8=[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]],K8=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
const RD=[[-1,0],[1,0],[0,-1],[0,1]],BD=[[-1,-1],[-1,1],[1,-1],[1,1]];
function chAttacked(b,sq,by){
  const r=sq>>3,c=sq&7,at=(rr,cc)=>rr<0||rr>7||cc<0||cc>7?null:b[rr*8+cc];
  const P=by?'p':'P',Nn=by?'n':'N',Kk=by?'k':'K',B=by?'b':'B',R=by?'r':'R',Q=by?'q':'Q';
  const pr=by?r-1:r+1;if(at(pr,c-1)===P||at(pr,c+1)===P)return true;
  for(const [dr,dc] of N8)if(at(r+dr,c+dc)===Nn)return true;
  for(const [dr,dc] of K8)if(at(r+dr,c+dc)===Kk)return true;
  for(const [dirs,a,q] of [[RD,R,Q],[BD,B,Q]])for(const [dr,dc] of dirs){let rr=r+dr,cc=c+dc;while(rr>=0&&rr<8&&cc>=0&&cc<8){const v=b[rr*8+cc];if(v!=='.'){if(v===a||v===q)return true;break;}rr+=dr;cc+=dc;}}
  return false;}
const chKing=(b,s)=>b.indexOf(s?'k':'K');
const chCheck=(b,s)=>chAttacked(b,chKing(b,s),1-s);
function chPseudo(d,s){const b=d.b,out=[];
  for(let f=0;f<64;f++){const p=b[f];if(chSide(p)!==s)continue;const r=f>>3,c=f&7,t=p.toLowerCase();
    const add=(to,x)=>out.push({f,t:to,...(x||{})});
    const ok=(rr,cc)=>rr>=0&&rr<8&&cc>=0&&cc<8;
    if(t==='p'){const dr=s?1:-1,start=s?1:6,last=s?7:0;const one=(r+dr)*8+c;
      const push=(to,x)=>{if((to>>3)===last)for(const pr of 'qrbn')add(to,{...x,pr});else add(to,x);};
      if(ok(r+dr,c)&&b[one]==='.'){push(one);if(r===start&&b[one+dr*8]==='.')add(one+dr*8,{dbl:1});}
      for(const dc of [-1,1]){if(!ok(r+dr,c+dc))continue;const to=(r+dr)*8+c+dc;
        if(chSide(b[to])===1-s)push(to);else if(to===d.ep)add(to,{ep:1});}}
    else if(t==='n'||t==='k'){for(const [dr,dc] of (t==='n'?N8:K8)){const rr=r+dr,cc=c+dc;if(!ok(rr,cc))continue;const to=rr*8+cc;if(chSide(b[to])!==s)add(to);}
      if(t==='k'&&f===(s?4:60)&&!chAttacked(b,f,1-s)){const K=s?'k':'K',Qs=s?'q':'Q';
        if(d.cr.includes(K)&&b[f+1]==='.'&&b[f+2]==='.'&&b[f+3]===(s?'r':'R')&&!chAttacked(b,f+1,1-s)&&!chAttacked(b,f+2,1-s))add(f+2,{cs:'k'});
        if(d.cr.includes(Qs)&&b[f-1]==='.'&&b[f-2]==='.'&&b[f-3]==='.'&&b[f-4]===(s?'r':'R')&&!chAttacked(b,f-1,1-s)&&!chAttacked(b,f-2,1-s))add(f-2,{cs:'q'});}}
    else{const dirs=t==='r'?RD:t==='b'?BD:[...RD,...BD];
      for(const [dr,dc] of dirs){let rr=r+dr,cc=c+dc;while(ok(rr,cc)){const to=rr*8+cc,v=b[to];if(v==='.')add(to);else{if(chSide(v)!==s)add(to);break;}rr+=dr;cc+=dc;}}}}
  return out;}
function chApply(d,m){let b=[...d.b];const p=b[m.f],s=chSide(p),cap=b[m.t]!=='.'||m.ep;
  b[m.t]=m.pr?(s?m.pr:m.pr.toUpperCase()):p;b[m.f]='.';
  if(m.ep)b[m.t+(s?-8:8)]='.';
  if(m.cs==='k'){b[m.f+1]=b[m.f+3];b[m.f+3]='.';}if(m.cs==='q'){b[m.f-1]=b[m.f-4];b[m.f-4]='.';}
  let cr=d.cr;const strip=ch=>{cr=cr.replace(ch,'');};
  if(p==='K'){strip('K');strip('Q');}if(p==='k'){strip('k');strip('q');}
  for(const [sq,ch] of [[63,'K'],[56,'Q'],[7,'k'],[0,'q']])if(m.f===sq||m.t===sq)strip(ch);
  // en passant is part of the position only when an enemy pawn stands beside the one that ran, so the same position
  // is counted as the same (threefold) after a two-step move
  const by=x=>x>=0&&x<64&&(x>>3)===(m.t>>3)&&b[x]===(s?'P':'p');
  return {b:b.join(''),cr,ep:m.dbl&&(by(m.t-1)||by(m.t+1))?(m.f+m.t)/2:-1,hm:(p.toLowerCase()==='p'||cap)?0:d.hm+1,cap};}
function chLegal(d,s){return chPseudo(d,s).filter(m=>!chCheck(chApply(d,m).b,s));}
function chKey(b,sd,cr,ep){let h=2166136261;const t=b+sd+cr+ep;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(36);}
function chNoMate(b){const p=[...b].filter(x=>x!=='.'&&x.toLowerCase()!=='k');
  if(!p.length)return true;if(p.length===1&&'bnBN'.includes(p[0]))return true;
  if(p.every(x=>x.toLowerCase()==='b')){const cols=new Set();[...b].forEach((x,i)=>{if(x.toLowerCase()==='b')cols.add(((i>>3)+(i&7))%2);});return cols.size===1;}
  return false;}
const CHN={k:'الملك',q:'الوزير',r:'القلعة',b:'الفيل',n:'الحصان',p:'الجندي'};
function chMove(d,m){const s=d.sd,a=chApply(d,m),ns=1-s;const key=chKey(a.b,ns,a.cr,a.ep);
  const hist=a.hm===0?[key]:[...(d.hist||[]),key].slice(-110);
  // an own draw offer stays for the opponent's turn; moving instead of accepting declines the opponent's offer
  const nd={...d,b:a.b,cr:a.cr,ep:a.ep,hm:a.hm,hist,sd:ns,lm:[m.f,m.t],offer:d.offer===s?s:null,...tmPass(d,s)};
  const p=d.b[m.f].toLowerCase();const sq='abcdefgh'[m.t&7]+(8-(m.t>>3));
  nd.last=m.cs?`${tmName(d,s)} بيّت ${m.cs==='k'?'قصير':'طويل'}`:`${CHN[p]} إلى ${sq}${a.cap?' وأكل '+CHN[(m.ep?'p':d.b[m.t]).toLowerCase()]:''}${m.pr?' وترقى '+CHN[m.pr]:''}`;
  const moves=chLegal(nd,ns),chk=chCheck(a.b,ns);
  if(!moves.length){if(chk)return {...nd,...tmWin(d,s),end:'mate'};return {...nd,win:'d',end:'stale'};}
  if(chNoMate(a.b))return {...nd,win:'d',end:'mat'};
  if(a.hm>=100)return {...nd,win:'d',end:'50'};
  if(hist.filter(k=>k===key).length>=3)return {...nd,win:'d',end:'rep'};
  if(chk)nd.last+=' • كش ملك';
  return nd;}
// piece drawings (40x40, shared base); .cut lines are details drawn with the outline colour
// the base, with a flat shadow drawn under it (no filter: 32 filtered pieces cost a layer each)
const CHB='<path class="gs" d="M9.2 37.8c0-2.9 2-4.8 4.8-4.8h12c2.8 0 4.8 1.9 4.8 4.8z"/><path d="M9.4 36.2c0-2.9 2-4.8 4.8-4.8h11.6c2.8 0 4.8 1.9 4.8 4.8z"/>';
const CHP={
  p:'<circle cx="20" cy="11.4" r="5.4"/><rect x="14.4" y="16.4" width="11.2" height="3.2" rx="1.6"/><path d="M16.6 19.6h6.8c1.6 3.6 3.8 7.4 4.8 11.8H11.8c1-4.4 3.2-8.2 4.8-11.8z"/>'+CHB,
  r:'<path d="M11.4 6.6h4.2v3.4h2.7V6.6h3.4v3.4h2.7V6.6h4.2v7.2l-2.9 2.3v12.1l2.6 3.2H11.7l2.6-3.2V16.1l-2.9-2.3z"/><path d="M14.3 16.1h11.4M14.3 28.2h11.4" class="cut"/>'+CHB,
  n:'<path d="M13.2 31.4c-.1-4.4 1.5-7.4 4.5-9.9-2.5.3-4.3 1.3-5.7 2.7-1.5.6-2.8-.3-2.9-1.7-.1-1.2.4-2.3 1.3-3.1l5.2-6.4c.4-1.7 1.1-3 2.1-4l-.4-3.6 2.8 1.9 1.6-2.4.9 3c4.9 1.3 8.3 5.8 8.7 12.6.3 4.3-.4 8.1-1.5 10.9z"/><path d="M25.2 10.4c2.9 2.2 4.6 5.6 4.8 10.4" class="cut"/><circle cx="18.4" cy="13" r="1.3" class="eye"/>'+CHB,
  b:'<circle cx="20" cy="6.2" r="2.4"/><path d="M20 8.7c-4.5 3.3-7.3 7.1-7.3 10.7 0 3.2 2 5.4 4 6.2h6.6c2-.8 4-3 4-6.2 0-3.6-2.8-7.4-7.3-10.7z"/><path d="M21.9 13.4l-3.8 4.6" class="cut"/><path d="M15 25.6h10l2.2 5.8H12.8z"/>'+CHB,
  q:'<path d="M9 13.8l3.6 12h14.8L31 13.8l-4.8 4.4-.7-7.1-3.6 6.1L20 9.3l-1.9 7.9-3.6-6.1-.7 7.1z"/><circle cx="9" cy="12.6" r="2"/><circle cx="14.5" cy="9.9" r="2"/><circle cx="20" cy="7.6" r="2"/><circle cx="25.5" cy="9.9" r="2"/><circle cx="31" cy="12.6" r="2"/><path d="M12.6 25.8h14.8l1.3 5.6H11.3z"/>'+CHB,
  k:'<path d="M18.6 2.6h2.8v2.7h2.7v2.7h-2.7v3.4h-2.8V8h-2.7V5.3h2.7z"/><path d="M20 11.6c-6.7 0-10.7 2.5-10.7 6.3 0 2.6 1.6 5 3.5 7.9h14.4c1.9-2.9 3.5-5.3 3.5-7.9 0-3.8-4-6.3-10.7-6.3z"/><path d="M20 12v13.6" class="cut"/><path d="M12.8 25.8h14.4l1.3 5.6H11.5z"/>'+CHB};
// shared shading for the pieces: one hidden set of gradients per board
const CHDEFS='<svg class="bd-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs><linearGradient id="chgw" x1="0" y1="0" x2="1" y2=".35"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#F2ECE0"/><stop offset="1" stop-color="#D3C6AE"/></linearGradient><linearGradient id="chgb" x1="0" y1="0" x2="1" y2=".35"><stop offset="0" stop-color="#66788F"/><stop offset=".45" stop-color="#2E3B4C"/><stop offset="1" stop-color="#151C26"/></linearGradient></defs></svg>';
const chPiece=p=>{const s=chSide(p),t=p.toLowerCase();return `<svg viewBox="0 0 40 40" class="chp ${s?'bk':'wh'}">${CHP[t]}</svg>`;};
GAMES.chess={maxP:2,teams:'native',teamsOk:z=>z.length===2&&Math.abs(z[0]-z[1])<=1,name:'شطرنج',cat:'board',lbc:'#5B4632',
  icon:`<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#C9A66B"/>${[0,1,2,3].map(r=>[0,1,2,3].map(c=>(r+c)%2?`<rect x="${c*25}" y="${r*25}" width="25" height="25" fill="#8B6B43"/>`:'').join('')).join('')}<g transform="translate(18 14) scale(1.6)" fill="#fff" stroke="#2D4763" stroke-width="1.6" stroke-linejoin="round">${CHP.k}</g></svg>`,
  init:n=>({b:CH0,sd:0,cr:'KQkq',ep:-1,hm:0,hist:[chKey(CH0,0,'KQkq',-1)],tr:[0,0],lm:null,offer:null,last:''}),
  start:d=>({...d,turn:0}),// white (seat 0) always opens, also in later rounds
  onSkip:tmSkip,
  onTimeout(d){const ms=chLegal(d,d.sd);return chMove(d,ms[rnd(ms.length)]);},
  points:d=>d.pl.map((_,s)=>s%2?'الأسود':'الأبيض'),
  winText(d){if(d.win==='d')return ({stale:'تعادل: ما عنده حركة وملكه مو مكشوش',mat:'تعادل: القطع ما تكفي لكش مات',50:'تعادل: 50 نقلة بدون أكل ولا حركة جندي',rep:'تعادل: نفس الوضع تكرر 3 مرات',agree:'تعادل بالاتفاق'})[d.end]||'تعادل';
    const side=d.win%2;return `فاز ${side?'الأسود':'الأبيض'}${d.end==='mate'?' كش مات':d.end==='resign'?' بالاستسلام':d.end==='left'?'، الخصم طلع':''}`;},
  status(d,ctx){let s=d.last?`<small>${d.last}</small><br>`:'';
    s+=`${ctx.local||d.turn!==ctx.v?`دور ${tmName(d,d.sd)}`:'<b class="yt">دورك</b>'} <span class="chside ${d.sd?'bk':''}">${d.sd?'الأسود':'الأبيض'}</span>`;
    if(chCheck(d.b,d.sd))s+=' <b class="chk">كش!</b>';return s;},
  render(d,ctx){const my=ctx.my,s=d.sd,flip=!ctx.local&&tmMySide(d,ctx)===1;
    const sel=S.chSel!=null&&S.chSel.k===d.hist.length+':'+d.b?S.chSel.f:null;
    const legal=my?chLegal(d,s):[];const tg=sel!=null?legal.filter(m=>m.f===sel):[];
    const kc=chCheck(d.b,s)?chKing(d.b,s):-1;
    const order=[...Array(64).keys()];if(flip)order.reverse();
    let h=`<div class="chwrap bd-ch">${CHDEFS}${chTaken(d,flip?0:1)}<div class="chb ${my?'my':''}">`;
    for(const i of order){const r=i>>3,c=i&7,dark=(r+c)%2,p=d.b[i];
      const t=tg.find(m=>m.t===i),mv=legal.some(m=>m.f===i);
      const cls=['sq',dark?'dk':'lt',d.lm&&d.lm.includes(i)?'lm':'',d.lm&&d.lm[1]===i?'lmt':'',sel===i?'sel':'',i===kc?'kc':'',t?(p!=='.'||t.ep?'cap':'to'):''].join(' ');
      const lab=(flip?r===0:r===7)?`<i class="fl">${'abcdefgh'[c]}</i>`:'',lab2=(flip?c===7:c===0)?`<i class="rk">${8-r}</i>`:'';
      const can=my&&(t||mv||sel!=null);
      h+=`<${can?'button':'div'} class="${cls}" data-q="${i}" ${can?`data-ga="sq" data-i="${i}"`:''}>${p!=='.'?chPiece(p):''}${lab}${lab2}</${can?'button':'div'}>`;}
    h+=`</div>${chTaken(d,flip?1:0)}</div>`;
    if(my&&S.chPromo&&S.chPromo.k===d.hist.length+':'+d.b)h+=`<p class="lbl" style="text-align:center">رقّ الجندي إلى</p><div class="chpro">${'qrbn'.split('').map(x=>`<button data-ga="pro" data-i="${'qrbn'.indexOf(x)}">${chPiece(s?x:x.toUpperCase())}<span>${CHN[x]}</span></button>`).join('')}</div>`;
    if(my){h+=`<div class="row chact">${d.offer!=null&&d.offer!==s?'<button class="btn green" data-ga="draw" data-i="1">أقبل التعادل</button>':`<button class="btn" data-ga="draw" data-i="0" ${d.offer===s?'disabled':''}>${d.offer===s?'عرضت تعادل':'اعرض تعادل'}</button>`}<button class="btn" data-ga="resign">استسلم</button></div>`;}
    else if(d.offer!=null&&d.win==null)h+=`<p class="note">${d.offer?'الأسود':'الأبيض'} عرض تعادل</p>`;
    return h;},
  // the piece that just moved slides from its old square (and the rook too when castling)
  after(d){const k=d.gid+':'+d.hist.length+':'+d.b;if(S.chFx===k)return;S.chFx=k;if(!d.lm)return;const [f,t]=d.lm,q=x=>app.querySelector(`.chb [data-q="${x}"]`);
    const go=(a,b)=>{const el=q(b),from=q(a);if(el&&from)bdFly(el.querySelector('.chp'),[from],240);};go(f,t);
    if('Kk'.includes(d.b[t])&&Math.abs(t-f)===2)go(t>f?f+3:f-4,t>f?f+1:f-1);},
  click(a,i,d,ctx){if(!ctx.my)return;const s=d.sd,k=d.hist.length+':'+d.b;
    if(a==='resign'){if(!S.chSure){S.chSure=1;toast('اضغط استسلم مرة ثانية للتأكيد');setTimeout(()=>{S.chSure=0;},2500);return;}S.chSure=0;act({...d,...tmWin(d,1-s),end:'resign',last:`${tmName(d,s)} استسلم`});return;}
    if(a==='draw'){if(i===1&&d.offer===1-s){act({...d,win:'d',end:'agree'});return;}if(d.offer==null)act({...d,offer:s,last:`${tmName(d,s)} عرض تعادل`});return;}
    if(a==='pro'){const P=S.chPromo;if(!P||P.k!==k)return;S.chPromo=null;S.chSel=null;const m=chLegal(d,s).find(x=>x.f===P.f&&x.t===P.t&&x.pr==='qrbn'[i]);if(m)act(chMove(d,m));return;}
    if(a!=='sq')return;const legal=chLegal(d,s);const sel=S.chSel&&S.chSel.k===k?S.chSel.f:null;
    if(sel!=null){const ms=legal.filter(m=>m.f===sel&&m.t===i);
      if(ms.length){if(ms[0].pr){S.chPromo={k,f:sel,t:i};render();return;}S.chSel=null;S.chPromo=null;act(chMove(d,ms[0]));return;}}
    S.chPromo=null;S.chSel=legal.some(m=>m.f===i)&&sel!==i?{k,f:i}:null;render();}
};
function chTaken(d,side){// pieces of `side` that are off the board
  const full={p:8,n:2,b:2,r:2,q:1};const on={};for(const p of d.b)if(chSide(p)===side){const t=p.toLowerCase();on[t]=(on[t]||0)+1;}
  let h='';for(const t of 'qrbnp'){const k=Math.max(0,full[t]-(on[t]||0));for(let j=0;j<k;j++)h+=chPiece(side?t:t.toUpperCase());}
  return `<div class="chtk">${h}</div>`;}

/* ---------- chess bot: a small engine (negamax alpha-beta, quiescence on captures, killer moves) on a plain array.
   It thinks for a short, fixed time only (the bot runs on the page itself). Easy sees one move ahead and nothing of the
   recapture, with a lot of noise; medium sees two moves and the exchanges; hard searches deeper with the same time cap ---------- */
const CHV={p:100,n:320,b:330,r:500,q:900,k:0};
// squares from white's side, index 0 = a8 (black reads them mirrored)
const CHT={
  p:[0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
  n:[-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
  b:[-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
  r:[0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
  q:[-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
  k:[-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20],
  e:[-50,-40,-30,-20,-20,-30,-40,-50,-30,-20,-10,0,0,-10,-20,-30,-30,-10,20,30,30,20,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,20,30,30,20,-10,-30,-30,-30,0,0,0,0,-30,-30,-50,-30,-30,-30,-30,-30,-30,-50]};
// the position from white's side: material, squares, the bishop pair; the king walks to the centre as the pieces come off
function chScore(B){let v=0,npm=0,bw=0,bb=0,kw=0,kb=0;
  for(let i=0;i<64;i++){const p=B[i];if(p==='.')continue;const t=p.toLowerCase(),w=p!==t;
    if(t==='k'){if(w)kw=i;else kb=i;continue;}if(t!=='p')npm+=CHV[t];if(t==='b'){if(w)bw++;else bb++;}
    const x=CHV[t]+CHT[t][w?i:i^56];v+=w?x:-x;}
  const ph=Math.min(1,npm/5200);v+=Math.round((CHT.k[kw]-CHT.k[kb^56])*ph+(CHT.e[kw]-CHT.e[kb^56])*(1-ph));
  if(bw>1)v+=30;if(bb>1)v-=30;return v;}
const CHMATE=100000;
function chThink(d,lv){
  const B=[...d.b],K=[B.indexOf('K'),B.indexOf('k')];let side=d.sd,cr=d.cr,ep=d.ep,nodes=0,lim=Infinity;
  const STOP={},kill=[],qsOn=lv>1,t0=performance.now(),budget=[0,50,150,300][lv]||150;
  const gen=()=>chPseudo({b:B,cr,ep},side).filter(m=>!m.pr||m.pr==='q');
  function make(m){const p=B[m.f],cs=m.ep?m.t+(side?-8:8):m.t,u={m,p,cap:B[cs],cs,cr,ep,k0:K[0],k1:K[1]};
    B[m.t]=m.pr?(side?m.pr:m.pr.toUpperCase()):p;B[m.f]='.';if(m.ep)B[cs]='.';
    if(m.cs==='k'){B[m.f+1]=B[m.f+3];B[m.f+3]='.';}else if(m.cs==='q'){B[m.f-1]=B[m.f-4];B[m.f-4]='.';}
    if(p==='K'){K[0]=m.t;cr=cr.replace('K','').replace('Q','');}else if(p==='k'){K[1]=m.t;cr=cr.replace('k','').replace('q','');}
    if(cr)for(const [sq,ch] of [[63,'K'],[56,'Q'],[7,'k'],[0,'q']])if(m.f===sq||m.t===sq)cr=cr.replace(ch,'');
    ep=m.dbl?(m.f+m.t)/2:-1;side=1-side;return u;}
  function undo(u){const m=u.m;side=1-side;B[m.f]=u.p;B[m.t]='.';B[u.cs]=u.cap;
    if(m.cs==='k'){B[m.f+3]=B[m.f+1];B[m.f+1]='.';}else if(m.cs==='q'){B[m.f-4]=B[m.f-1];B[m.f-1]='.';}
    cr=u.cr;ep=u.ep;K[0]=u.k0;K[1]=u.k1;}
  const ev=()=>{const v=chScore(B);return side?-v:v;};
  const val=m=>{const c=m.ep?'p':B[m.t];return (c!=='.'?10000+CHV[c.toLowerCase()]*10-CHV[B[m.f].toLowerCase()]/10:0)+(m.pr?9000:0);};
  const order=(ms,ply)=>{const k=kill[ply];for(const m of ms)m.o=val(m)+(k===m.f*64+m.t?5000:0);ms.sort((a,b)=>b.o-a.o);return ms;};
  // a node cap too, so a stalled clock (or a very slow phone) can never keep it thinking
  const cap=[0,4000,40000,150000][lv]||40000,tick=()=>{if(!(++nodes&255)&&(performance.now()>lim||lim<Infinity&&nodes>cap))throw STOP;};
  function qs(a,b,ply){tick();const st=ev();if(!qsOn||st>=b||ply>24)return st;if(st>a)a=st;
    for(const m of order(gen().filter(m=>B[m.t]!=='.'||m.ep||m.pr),ply)){const u=make(m);
      if(chAttacked(B,K[1-side],side)){undo(u);continue;}const v=-qs(-b,-a,ply+1);undo(u);if(v>=b)return v;if(v>a)a=v;}
    return a;}
  function nega(dep,a,b,ply){tick();const inC=chAttacked(B,K[side],1-side);if(inC&&ply<8)dep++;
    if(dep<=0)return qs(a,b,ply);let any=false,best=-Infinity;
    for(const m of order(gen(),ply)){const u=make(m);if(chAttacked(B,K[1-side],side)){undo(u);continue;}any=true;
      const v=-nega(dep-1,-b,-a,ply+1);undo(u);if(v>best)best=v;if(v>a)a=v;if(a>=b){if(u.cap==='.')kill[ply]=m.f*64+m.t;break;}}
    if(!any)return inC?-(CHMATE-ply):0;return best;}
  // root: every legal move with a fixed nudge for this level; a move that repeats the position a third time is a draw
  const ns=[0,170,35,6][lv]||35,root=[];
  for(const m of order(gen(),0)){const u=make(m);const ok=!chAttacked(B,K[1-side],side);const rep=ok&&(d.hist||[]).filter(k=>k===chKey(B.join(''),side,cr,ep)).length>=2;undo(u);if(ok)root.push({m,n:Math.random()*ns,v:0,rep});}
  if(!root.length)return null;if(root.length===1)return root[0].m;
  let best=root[0].m;const maxD=[0,1,2,6][lv]||2;
  for(let dep=1;dep<=maxD;dep++){lim=dep===1?Infinity:t0+budget;let bv=-Infinity,bm=null;
    try{for(const o of root){if(o.rep){o.v=o.n;}else{const u=make(o.m);try{o.v=-nega(dep-1,-Infinity,-(bv-o.n),1)+o.n;}finally{undo(u);}}if(o.v>bv){bv=o.v;bm=o.m;}}}
    catch(e){if(e!==STOP)throw e;if(bm)best=bm;break;}
    best=bm;root.sort((x,y)=>y.v-x.v);if(Math.abs(bv)>CHMATE-100||performance.now()-t0>budget*.45)break;}
  return best;}
GAMES.chess.bot=(d,s,lv)=>{const side=d.sd;
  // a draw offered by the other side is taken when the bot stands worse
  if(d.offer!=null&&d.offer!==side){const v=chScore([...d.b]);if((side?-v:v)<(lv===1?-60:-180))return {...d,win:'d',end:'agree'};}
  const m=chThink(d,lv);return m?chMove(d,m):GAMES.chess.onTimeout(d);};
GAMES.chess.botDelay=(d,s,lv)=>500+rnd(500);

/* ---------- dama (Arabic / Turkish draughts) ---------- */
// board: 64 chars, '0'/'1' men of side 0 (bottom, moves up) / side 1, 'A'/'B' kings, '.' empty
const DM0='........'+'11111111'+'11111111'+'........'+'........'+'00000000'+'00000000'+'........';
const dmSide=p=>p==='0'||p==='A'?0:p==='1'||p==='B'?1:-1,dmKing=p=>p==='A'||p==='B';
const DMD=[[-1,0],[1,0],[0,-1],[0,1]];
function dmDirs(p){if(dmKing(p))return DMD;return dmSide(p)===0?[[-1,0],[0,-1],[0,1]]:[[1,0],[0,-1],[0,1]];}
// all capture sequences from square f: each is {path:[squares], caps:[squares]}; pieces leave as they are jumped
function dmCaps(b,f,p,last){const r0=f>>3,c0=f&7,s=dmSide(p),out=[];
  for(const [dr,dc] of dmDirs(p)){if(last&&dmKing(p)&&dr===-last[0]&&dc===-last[1])continue;
    let r=r0+dr,c=c0+dc;
    if(dmKing(p))while(r>=0&&r<8&&c>=0&&c<8&&b[r*8+c]==='.'){r+=dr;c+=dc;}
    if(!(r>=0&&r<8&&c>=0&&c<8)||dmSide(b[r*8+c])!==1-s)continue;const cap=r*8+c;
    let lr=r+dr,lc=c+dc;const lands=[];
    while(lr>=0&&lr<8&&lc>=0&&lc<8&&b[lr*8+lc]==='.'){lands.push(lr*8+lc);if(!dmKing(p))break;lr+=dr;lc+=dc;}
    for(const to of lands){const nb=[...b];nb[f]='.';nb[cap]='.';nb[to]=p;const more=dmCaps(nb.join(''),to,p,[dr,dc]);
      if(more.length)for(const m of more)out.push({path:[to,...m.path],caps:[cap,...m.caps]});else out.push({path:[to],caps:[cap]});}}
  return out;}
function dmMoves(b,s){let caps=[];for(let f=0;f<64;f++){const p=b[f];if(dmSide(p)!==s)continue;for(const m of dmCaps(b,f,p))caps.push({f,...m});}
  if(caps.length){const mx=Math.max(...caps.map(m=>m.caps.length));return caps.filter(m=>m.caps.length===mx);}
  const out=[];for(let f=0;f<64;f++){const p=b[f];if(dmSide(p)!==s)continue;const r0=f>>3,c0=f&7;
    for(const [dr,dc] of dmDirs(p)){let r=r0+dr,c=c0+dc;while(r>=0&&r<8&&c>=0&&c<8&&b[r*8+c]==='.'){out.push({f,path:[r*8+c],caps:[]});if(!dmKing(p))break;r+=dr;c+=dc;}}}
  return out;}
function dmApply(d,m){const b=[...d.b];const p=b[m.f];b[m.f]='.';m.caps.forEach(x=>b[x]='.');const to=m.path[m.path.length-1];
  const s=dmSide(p),row=to>>3;b[to]=(!dmKing(p)&&row===(s?7:0))?(s?'B':'A'):p;return {b:b.join(''),crown:b[to]!==p};}
const DMCROWN='<svg viewBox="0 0 24 24" class="crw"><path d="M3.5 8.5l4.3 3.8L12 5.2l4.2 7.1 4.3-3.8-1.9 9.7H5.4z" fill="#F4C542" stroke="#8C5E0C" stroke-width="1.3" stroke-linejoin="round"/><path d="M5.8 15.4h12.4" stroke="#8C5E0C" stroke-width="1.1"/><circle cx="12" cy="4.4" r="1.4" fill="#F4C542" stroke="#8C5E0C" stroke-width=".9"/></svg>';
const dmCount=(b,s)=>[...b].filter(p=>dmSide(p)===s).length;
GAMES.dama={maxP:2,teams:'native',teamsOk:z=>z.length===2&&Math.abs(z[0]-z[1])<=1,name:'داما',cat:'board',lbc:'#7A3B2E',
  icon:`<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#E8C994"/>${[1,2,3].map(k=>`<path d="M${k*25} 0V100M0 ${k*25}H100" stroke="#A97D45" stroke-width="2"/>`).join('')}<circle cx="37.5" cy="37.5" r="10" fill="#2D4763"/><circle cx="62.5" cy="37.5" r="10" fill="#2D4763"/><circle cx="37.5" cy="62.5" r="10" fill="#fff" stroke="#A97D45" stroke-width="2"/><circle cx="62.5" cy="62.5" r="10" fill="#fff" stroke="#A97D45" stroke-width="2"/><circle cx="62.5" cy="62.5" r="4" fill="#EDB02F"/></svg>`,
  init:()=>({b:DM0,sd:0,tr:[0,0],lm:null,quiet:0,last:''}),
  start:d=>({...d,turn:0}),
  onSkip:tmSkip,
  onTimeout(d){const ms=dmMoves(d.b,d.sd);return dmDo(d,ms[rnd(ms.length)]);},
  points:d=>d.pl.map((_,s)=>(s%2?'الأسود ':'الأبيض ')+dmCount(d.b,s%2)),
  winText(d){if(d.win==='d')return d.end==='q'?'تعادل: 50 نقلة بدون أكل':'تعادل';return `فاز ${d.win%2?'الأسود':'الأبيض'}${d.end==='block'?'، الخصم ما عنده حركة':''}${d.end==='km'?'، شيخ ضد قطعة وحدة':''}${d.end==='resign'?' بالاستسلام':''}${d.end==='left'?'، الخصم طلع':''}`;},
  status(d,ctx){let s=d.last?`<small>${d.last}</small><br>`:'';s+=`${ctx.local||d.turn!==ctx.v?`دور ${tmName(d,d.sd)}`:'<b class="yt">دورك</b>'}`;
    const ms=dmMoves(d.b,d.sd);if(ms[0]&&ms[0].caps.length)s+=`<br><small>الأكل إجباري${ms[0].caps.length>1?`، وبأكبر عدد (${ms[0].caps.length})`:''}</small>`;return s;},
  render(d,ctx){const my=ctx.my,s=d.sd,flip=!ctx.local&&tmMySide(d,ctx)===1;
    const k=d.b+d.sd;const ms=my?dmMoves(d.b,s):[];const P=S.dm&&S.dm.k===k?S.dm:null;
    // the move is built one jump at a time: P.f start, P.path squares chosen so far
    const okNow=ms.filter(m=>P&&m.f===P.f&&P.path.every((x,j)=>m.path[j]===x));
    const at=P?(P.path.length?P.path[P.path.length-1]:P.f):null;
    const nexts=new Set(okNow.map(m=>m.path[P.path.length]).filter(x=>x!=null));
    const starts=new Set(ms.map(m=>m.f));
    const gone=new Set();if(P)okNow[0]&&okNow[0].caps.slice(0,P.path.length).forEach(x=>gone.add(x));
    const order=[...Array(64).keys()];if(flip)order.reverse();const lc={};for(const [q,x] of d.lc||[])lc[q]=x;
    let h=`<div class="chwrap bd-ch"><div class="chb dmb ${my?'my':''}">`;
    for(const i of order){let p=d.b[i];if(P&&i===P.f&&P.path.length)p='.';if(P&&i===at&&P.path.length)p=d.b[P.f];
      const can=my&&(nexts.has(i)||(!P||!P.path.length)&&starts.has(i));
      const cls=['sq',d.lm&&d.lm.includes(i)?'lm':'',d.lm&&d.lm[d.lm.length-1]===i?'lmt':'',at===i?'sel':'',nexts.has(i)?'to':'',gone.has(i)?'gone':'',can&&at!==i&&!nexts.has(i)?'mv':''].join(' ');
      // a piece taken by the last move fades out where it stood (drawn invisible when there is no motion)
      const gh=p==='.'&&d.b[i]==='.'&&lc[i]?`<span class="dmp ${dmSide(lc[i])?'bk':'wh'} ghost" data-k="g${d.mvn||0}"></span>`:'';
      h+=`<${can?'button':'div'} class="${cls}" data-q="${i}" ${can?`data-ga="sq" data-i="${i}"`:''}>${p!=='.'?`<span class="dmp ${dmSide(p)?'bk':'wh'} ${dmKing(p)?'kg':''}">${dmKing(p)?DMCROWN:''}</span>`:gh}</${can?'button':'div'}>`;}
    h+='</div></div>';
    if(my&&P&&P.path.length)h+='<div class="row chact"><button class="btn" data-ga="undo">تراجع عن الأكلة</button></div>';
    if(my)h+=`<div class="row chact"><button class="btn" data-ga="resign">استسلم</button></div>`;
    return h;},
  // the piece that just moved hops along its whole path, one square of the jump after the other
  after(d){const k=d.gid+':'+(d.mvn||0)+':'+d.b;if(S.dmFx===k)return;S.dmFx=k;const L=d.lm;if(!L||L.length<2)return;const q=x=>app.querySelector(`.dmb [data-q="${x}"]`);
    const el=q(L[L.length-1]),via=L.slice(0,-1).map(q);if(el&&via.every(Boolean))bdFly(el.querySelector('.dmp'),via,Math.min(450,190+110*(L.length-2)));},
  click(a,i,d,ctx){if(!ctx.my)return;const s=d.sd,k=d.b+d.sd,ms=dmMoves(d.b,s);
    if(a==='resign'){if(!S.chSure){S.chSure=1;toast('اضغط استسلم مرة ثانية للتأكيد');setTimeout(()=>{S.chSure=0;},2500);return;}S.chSure=0;act({...d,...tmWin(d,1-s),end:'resign',last:`${tmName(d,s)} استسلم`});return;}
    if(a==='undo'){S.dm=null;render();return;}
    let P=S.dm&&S.dm.k===k?S.dm:null;
    if(!P||!P.path.length){if(ms.some(m=>m.f===i)&&(!P||P.f!==i)){S.dm={k,f:i,path:[]};render();return;}if(!P){return;}}
    const okNow=ms.filter(m=>m.f===P.f&&P.path.every((x,j)=>m.path[j]===x)&&m.path[P.path.length]===i);
    if(!okNow.length){if(!P.path.length){S.dm=null;render();}return;}
    const path=[...P.path,i];const done=okNow.find(m=>m.path.length===path.length);
    if(done&&okNow.every(m=>m.path.length===path.length)){S.dm=null;act(dmDo(d,done));return;}
    S.dm={k,f:P.f,path};render();}
};
function dmDo(d,m){const s=d.sd,a=dmApply(d,m),ns=1-s;const to=m.path[m.path.length-1];
  const quiet=m.caps.length?0:d.quiet+1;
  const nd={...d,b:a.b,sd:ns,lm:[m.f,...m.path],lc:m.caps.map(x=>[x,d.b[x]]),mvn:(d.mvn||0)+1,quiet,...tmPass(d,s),last:`${tmName(d,s)}${m.caps.length?` أكل ${m.caps.length}`:' تحرك'}${a.crown?' وصار عنده شيخ':''}`};
  if(!dmMoves(a.b,ns).length)return {...nd,...tmWin(d,s),end:dmCount(a.b,ns)?'block':'all'};
  const pc=s=>[...a.b].filter(p=>dmSide(p)===s);const w=pc(0),k=pc(1);
  if((w.length===1&&k.length===1)&&(dmKing(w[0])!==dmKing(k[0]))){
    // a king against one man wins at once, unless the man's side is to move and can take the king
    const ks=dmKing(w[0])?0:1;if(ns===ks||!dmMoves(a.b,ns)[0].caps.length)return {...nd,...tmWin(d,ks),end:'km'};}
  if(quiet>=100)return {...nd,win:'d',end:'q'};
  return nd;}

/* ---------- dama bot: alpha-beta that plays every capture out before it judges a position, for a short fixed time.
   A man is worth more the closer it gets to crowning, a king (flying) is worth three men, and men left on the home row guard it ---------- */
function dmScore(b,side){let v=0,n0=0,n1=0;for(let i=0;i<64;i++){const p=b[i],sd=dmSide(p);if(sd<0)continue;const r=i>>3,c=i&7;
    let x;if(dmKing(p))x=300;else{const adv=sd?r-1:6-r;x=100+adv*adv*2+(adv>=5?20:0)+(c>1&&c<6?3:0)+((sd?r===1:r===6)?4:0);}
    if(sd)n1++;else n0++;v+=sd===side?x:-x;}
  // ahead in material: trading down helps
  const me=side?n1:n0,op=side?n0:n1;if(me!==op)v+=(me-op)*Math.round(120/(me+op));return v;}
function dmThink(d,lv){const side=d.sd,ms=dmMoves(d.b,side);if(ms.length===1)return ms[0];
  const t0=performance.now(),budget=[0,40,120,300][lv]||120,STOP={};let lim=Infinity,nodes=0;
  const cap=[0,3000,30000,120000][lv]||30000;
  function srch(b,turn,dep,a,z,q){if(!(++nodes&127)&&(performance.now()>lim||lim<Infinity&&nodes>cap))throw STOP;const mv=dmMoves(b,turn);
    if(!mv.length)return -(9000+dep);
    // a position with a capture to make is never judged: the captures are played out first
    if(dep<=0&&(!mv[0].caps.length||q>6))return dmScore(b,turn);
    const qn=dep<=0?q+1:q;let best=-Infinity;
    for(const m of mv){const v=-srch(dmApply({b},m).b,1-turn,dep-1,-z,-a,qn);if(v>best)best=v;if(v>a)a=v;if(a>=z)break;}return best;}
  const ns=[0,90,25,4][lv]||25,ord=ms.map(m=>({m,n:Math.random()*ns,v:0}));let best=ms[0];const maxD=[0,1,3,9][lv]||3;
  for(let dep=1;dep<=maxD;dep++){lim=dep===1?Infinity:t0+budget;let bv=-Infinity,bm=null;
    try{for(const o of ord){o.v=-srch(dmApply(d,o.m).b,1-side,dep-1,-Infinity,-(bv-o.n),0)+o.n;if(o.v>bv){bv=o.v;bm=o.m;}}}
    catch(e){if(e!==STOP)throw e;if(bm)best=bm;break;}
    best=bm;ord.sort((x,y)=>y.v-x.v);if(Math.abs(bv)>8000||performance.now()-t0>budget*.45)break;}
  return best;}
GAMES.dama.bot=(d,s,lv)=>{const ms=dmMoves(d.b,d.sd);if(!ms.length)return GAMES.dama.onTimeout(d);
  // easy misses things now and then: a random move, but it still takes what it must
  if(lv===1&&Math.random()<.3)return dmDo(d,ms[rnd(ms.length)]);return dmDo(d,dmThink(d,lv));};
GAMES.dama.botDelay=(d,s,lv)=>450+rnd(450);

// no advantage for a seat (design.md «قواعد الغرفة»): seat 0 opens by these games' rules, so the players move round the seats
// every round (core.js newD) and the first move goes round them too
['chess','dama'].forEach(id=>{GAMES[id].seatRot=true;});
