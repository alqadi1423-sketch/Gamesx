'use strict';
/* ================= online room: one acting host, everyone else sends intents =================
   Only the acting host publishes the game (h = its epoch, g, s, d, sc, cfg, ids, pp, vw, bk, ack). Every other device
   publishes its name, chat, and a queue q of moves sealed to the host; the host plays them in order and acks each sender.
   Seats belong to device keys (ids[role] = fp), so a seat, its score and a kick follow the person, not the colour. */
// 2: teams, and the rebuilt draw and guess, categories, sea battle, bomb, lucky boxes, camel race and higher or lower
// 4: acks name each move turned down and why (x: [[n, code]]), the host says which seats a bot plays (ab), forfeit ('out')
const NETV=4,HOLD=180000,TAKE_FAST=4000,TAKE_SLOW=15000,JOIN_WAIT=4000,RESUME_WAIT=1500,PEND_MS=8000,PUB_MS=40,QMAX=6;
// every phone publishes at least every HB_MS (hb = its clock); a peer whose presence has not changed for HB_DEAD is taken as asleep
const HB_MS=4000,HB_DEAD=12000,TAKE_NEXT=6000;
/* a phone whose screen is off or that is in another app says so (aw) in what it publishes. It is taken as asleep after AW_DEAD
   without a new message instead of HB_DEAD (a phone that sleeps stops at once; one still running keeps its heartbeat), and the
   bot plays its seat once it has been away GRACE_AW on its turn */
const AW_DEAD=6500,GRACE_AW=8000,TAKE_AW=1500;
const TAKE_HEARD=10000;
const HOSTK=['h','g','s','d','sc','cfg','ids','pp','vw','bk','ack','ab'];
/* ---------- a log of this phone's connection, for a freeze report ----------
   The last NLOG_N events: what happened (a short name), when, and a number or a short code. Never a name, a chat line, a key
   or a game's content. A long press on the room code copies it, so a player can paste it to us after a real freeze */
const NLOG_N=300,NLOG=[];
function NETLOG(ev,a,b){const x=v=>v==null?null:typeof v==='number'?(isFinite(v)?Math.round(v):null):String(v).slice(0,16);
  NLOG.push([Date.now(),String(ev).slice(0,10),x(a),x(b)]);if(NLOG.length>NLOG_N)NLOG.shift();}
window.NETLOG=NETLOG;
// kept for this tab across a reload (the phone may have dropped the page while it was in the background)
try{const o=JSON.parse(sessionStorage.getItem('alaabna.nlog')||'null');if(Array.isArray(o))NLOG.push(...o.filter(e=>Array.isArray(e)&&e.length===4).slice(-NLOG_N));NETLOG('load',performance.navigation?performance.navigation.type:null);}catch(e){}
const nlogKeep=()=>{try{sessionStorage.setItem('alaabna.nlog',JSON.stringify(NLOG));}catch(e){}};
try{addEventListener('pagehide',nlogKeep);document.addEventListener('visibilitychange',()=>{if(document.hidden)nlogKeep();});setInterval(nlogKeep,15000);}catch(e){}
function netlogText(){const t0=NLOG.length?NLOG[0][0]:Date.now(),ua=navigator.userAgent||'';
  const os=(ua.match(/Android [\d.]+|iPhone OS [\d_]+|CPU OS [\d_]+|Windows NT [\d.]+|Mac OS X [\d_.]+/)||[''])[0],br=(ua.match(/(?:CriOS|Chrome|Firefox|Version)\/\d+/)||[''])[0];
  let a=null;try{a={v:NETV,ver:((document.querySelector('script[src*="net.js"]')||{}).src||'').split('v=')[1]||null,os,br,app:!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform()),
    t0:new Date(t0).toISOString(),now:Date.now()-t0,mode:S.mode,me:S.me,host:typeof actingHost==='function'?actingHost():null,amHost:amHost(),ep:S.epoch,g:S.st.g,s:S.st.s,
    off:S.offline||false,q:S.outQ.length,ev:NLOG.map(e=>[e[0]-t0,e[1],e[2],e[3]])};}catch(e){a={err:String(e)};}
  return 'alaabna-netlog '+JSON.stringify(a);}
function copyNetlog(){const t=netlogText(),done=()=>toast('نسخنا سجل الاتصال، أرسله لنا 👍');
  const old=()=>{const el=document.createElement('textarea');el.value=t;el.setAttribute('readonly','');el.style.cssText='position:fixed;top:-1000px;opacity:0';document.body.appendChild(el);el.select();let ok=false;try{ok=document.execCommand('copy');}catch(e){}el.remove();if(ok)done();else toast('ما قدرنا ننسخ السجل');};
  try{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(done,old);else old();}catch(e){old();}}
// a long press (0.8 s) on the room code
try{let lpT=null;const up=()=>{clearTimeout(lpT);lpT=null;};
  document.addEventListener('pointerdown',e=>{const el=e.target&&e.target.closest&&e.target.closest('.rb-code');if(!el)return;up();lpT=setTimeout(()=>{lpT=null;copyNetlog();},800);},true);
  ['pointerup','pointercancel','scroll'].forEach(n=>document.addEventListener(n,up,true));
  document.addEventListener('contextmenu',e=>{if(e.target&&e.target.closest&&e.target.closest('.rb-code'))e.preventDefault();},true);}catch(e){}
const FPRE=/^[\w-]{12}$/;
const isFp=x=>typeof x==='string'&&FPRE.test(x);
function validIds(a){if(!Array.isArray(a)||a.length!==MAXP||!a.every(x=>x===null||isFp(x)))return null;const f=a.filter(Boolean);return new Set(f).size===f.length?a.slice():null;}
function netReset(){S.seenHost=false;clearTimeout(S.takeT);clearTimeout(S.pubT);
  Object.assign(S,{ids:Array(MAXP).fill(null),epoch:0,hostFp:null,hostK:null,hst:null,pp:{},outQ:[],pend:false,lastN:{},rejN:{},ack:{},lastAck:{},bk:null,bkC:null,
    needUpd:false,hostGoneAt:null,vgen:0,peersByFp:{},qByFp:{},lostAt:Date.now(),hostSince:0,badC:new Set(),oldSeen:false,ackN:0,sentN:0,hostKeyC:null,vwC:{},bkCache:null,seatGone:{},
    restore:null,takeT:null,pubT:null,pubBusy:false,pubAgain:false,pubRx:null,procBusy:false,procAgain:false,sendTimes:[],bigWarn:false,
    hbSeen:{},vh:{},vtry:{},fpPeer:{},vwSig:null,lastPubAt:0,tickAt:Date.now(),rxAt:Date.now(),myPv:null,resend:null,selfPubLast:undefined,dRef:null,dS:0,
    hist:[],ab:{},abR:[],abQ:{},synced:false,clickSnap:null,prevHost:null,splitAt:null,awSince:{},expT:0,pkAt:{}});}
netReset();
const amHost=()=>S.mode==='online'&&!!S.hostFp&&S.hostFp===SEAL.fp;
const roleOfFp=fp=>fp?S.ids.indexOf(fp):-1;
const present=fp=>!!fp&&(fp===SEAL.fp||!!S.peersByFp[fp]);
const kickedFp=fp=>(cfg().kick||[]).includes(fp);
// a device this room gives no seat: one its owner put out, or, while the room is locked, one that is neither a member nor seated
const barredFp=fp=>kickedFp(fp)||!!cfg().lock&&!(cfg().members||[]).includes(fp)&&!S.ids.includes(fp);
// a peer (relay connection) is awake while its presence keeps changing (heartbeat hb)
const fresh=peer=>{const x=S.hbSeen[String(peer)];return !!x&&Date.now()-x.at<(x.aw?AW_DEAD:HB_DEAD);};
const freshFp=fp=>fp===SEAL.fp||!!(S.peersByFp[fp]&&fresh(S.peersByFp[fp].peer));
/* host messages count only once verified: the view sealed to this phone opens with the sender's key and exactly the public
   fields next to it (hostAad), and its hb is newer than the last verified one from that key. S.vh[fp] = the newest such message.
   A copied key cannot make one, and an old one played again is not newer. A key is awake as a host while new verified ones come */
// (away: said in its last verified message, or since then by the same connection: a phone going to sleep says it at once,
// before it can seal a new message; it only shortens how long the others wait for it)
const awOf=(fp,x)=>x.pr.aw===1||!!(S.peersByFp[fp]&&String(S.peersByFp[fp].peer)===x.peer&&S.peersByFp[fp].pr.aw===1);
const vhLive=fp=>{const x=fp&&S.vh[fp];return !!x&&Date.now()-x.at<(awOf(fp,x)?AW_DEAD:HB_DEAD)&&lastPeers.some(p=>!p.sameTab&&String(p.peer)===x.peer);};
const hostLive=()=>!!S.hostFp&&vhLive(S.hostFp);
/* what the host's sealed views vouch for: every public field of its presence, in a canonical form (keys sorted), used as
   the AES-GCM additional data of each view. A copied key cannot publish other host fields: no view would open with them */
function canon(v){if(v===null||v===undefined)return 'null';if(Array.isArray(v))return '['+v.map(canon).join(',')+']';
  if(typeof v==='object')return '{'+Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+canon(v[k])).join(',')+'}';return JSON.stringify(v);}
function hostAad(pr){let a;try{a=JSON.parse(JSON.stringify([pr.h,pr.g,pr.s,pr.d,pr.sc,pr.cfg,pr.ids,pr.pp,pr.ack,pr.hb,pr.ab]));}catch(e){return null;}return 'v'+S.code+canon(a);}
// the state this phone shows: the host shows its own seat's view of the whole state, the others already hold only theirs
function dView(){const d=S.st.d;if(!amHost()||!d)return d;const G=GAMES[S.st.g],seat=mySeat(d);
  const c=S.dvC;if(c&&c.d===d&&c.seat===seat&&c.g===S.st.g)return c.v;let v=d;try{v=viewOf(G,d,seat);}catch(e){console.error(e);}S.dvC={d,seat,g:S.st.g,v};return v;}
function privView(){if(!amHost()||!S.st.d)return S.priv;const G=GAMES[S.st.g],d=S.st.d,seat=mySeat(d);
  return S.priv.map((p,r)=>{try{return privFor(G,d,seat,r,p);}catch(e){return null;}});}
const lastPendingNdN=()=>{const x=S.outQ.filter(q=>q.m.t==='nd');return x.length?x[x.length-1].m.n:0;};
const nextN=()=>(S.sentN=Math.max(Date.now(),S.sentN+1));

/* ---------- a player's side ---------- */
// a move in a public game: shown at once, sent to the host as the change from the state it was made on
function propose(nd){
  const G=GAMES[S.st.g];if(isSecretG(G)){console.warn('act() in a secret game on a non-host phone');return;}
  if(!queueIntent({t:'nd',base:S.st.s,dep:lastPendingNdN(),dp:dPatch(S.st.d,nd)}))return;S.outQ[S.outQ.length-1].bd=S.st.d;
  S.st={...S.st,s:S.st.s+1,d:nd};S.wild=null;S.dside=null;sfx('tap');render();}
function queueIntent(m){
  if(S.mode!=='online')return false;
  // (a private part that is not there is nothing to send: the host would only turn it down)
  if(m.t==='pv'&&(!m.p||typeof m.p!=='object'))return false;
  // a private part is sent whole every time: a newer one replaces those still waiting at the end of the queue (typing, drawing).
  // One with a tap or a move after it stays, so the host reads them in the order they were made
  let snap=S.clickSnap||null;
  if(m.t==='pv'){let k=S.outQ.length;while(k>0&&S.outQ[k-1].m.t==='pv')k--;const gone=S.outQ.slice(k);S.outQ=S.outQ.slice(0,k);
    if(!snap){const g=gone.find(x=>x.snap);if(g)snap=g.snap;}}
  if(S.outQ.length>=QMAX){toast('استنى شوي، حركاتك ما وصلت للحين');return false;}
  // what was typed when the move was made: put back if the host turns the move down (unsent words are never lost)
  m.n=nextN();S.outQ.push({m,c:null,k:null,at:Date.now(),snap});NETLOG('q',m.t,m.n%1e5);if(m.t==='ck')S.pend=true;if(m.t==='pv')S.myPv=m.p;
  reseal();return true;}
// this phone's typing (not the chat, search or names) when a tap is made
function draftSnap(){const o={};for(const k of Object.keys(S.draft||{}))if(!DRAFT_OWN.test(k)&&typeof S.draft[k]==='string'&&S.draft[k].trim())o[k]=S.draft[k];return Object.keys(o).length?o:null;}
// a move that did not count: what was typed for it comes back in its box (unless something new was typed there since)
function putBack(items){let any=false;for(const it of items){const sn=it.snap;if(!sn)continue;
    for(const k in sn)if(!(S.draft[k]||'').trim()){S.draft[k]=sn[k];any=true;const el=app.querySelector(`[data-draft="${CSS.escape(k)}"]`);if(el&&!el.value)el.value=sn[k];}}
  return any;}
// every waiting move sealed to the current host (again after a host change)
async function reseal(){const k=S.hostK;
  if(k&&!amHost())for(const it of S.outQ.slice()){if(it.k===k&&it.c)continue;let c=null;try{c=await SEAL.seal(k,it.m,'q'+S.code);}catch(e){}if(S.hostK!==k)return;if(c){it.c=c;it.k=k;}}
  publish();}
// a tap in a secret game: tried here first on this phone's view; what needs the hidden state is played by the host
function netClick(G,a,i){
  if(S.pend)return;const d=S.st.d,ctx=mkCtx(),net=G.net||{};
  // a tap in a first-tap-wins window carries this player's reaction time, timed on this phone (fair.js)
  let rt;try{const k=G.fair&&G.fair(d);if(k!=null&&typeof FAIR!=='undefined'){const x=FAIR.since(k);if(x!=null)rt=x;}}catch(e){}
  const ck=ui=>({t:'ck',base:S.st.s,gid:d.gid,a:String(a).slice(0,20),i:Number.isFinite(i)?i:null,ui,...(rt!=null?{rt}:{})});
  // a local tap (selection, typing) stays here, unless it turns out to make a move: that one goes to the host like any tap
  if((net.local||[]).includes(a)){const u0=uiSnap(G),c0=NET_CAP;NET_CAP={v:undefined,pv:null};let mv=false;
    let pv=null;try{G.click(a,i,d,ctx);}finally{mv=NET_CAP.v!==undefined;pv=NET_CAP.pv;NET_CAP=c0;}
    if(mv){uiLoad(G,u0);if(queueIntent(ck(u0)))render();return;}
    if(pv)setPriv(pv.role,pv.p);return;}
  const ui0=uiSnap(G),buf=[],tt=window.toast,cap0=NET_CAP;window.toast=t=>buf.push(t);NET_CAP={v:undefined,pv:null};let threw=false;
  try{G.click(a,i,d,ctx);}catch(e){threw=true;}finally{window.toast=tt;}
  const cap=NET_CAP;NET_CAP=cap0;const same=jsEq(ui0,uiSnap(G));
  const send=cap.v!==undefined||(net.host||[]).includes(a)||(ctx.my&&(threw||(!cap.pv&&same)));
  if(send){uiLoad(G,ui0);if(queueIntent(ck(ui0)))render();return;}
  buf.slice(0,3).forEach(t=>toast(t));
  if(cap.pv&&cap.pv.role===S.me){S.priv[S.me]=cap.pv.p;queueIntent({t:'pv',p:cap.pv.p});}
  render();}
// waiting moves the host never took: dropped after PEND_MS
function expireIntents(){const t=Date.now(),dt=t-(S.expT||t);S.expT=t;if(S.mode!=='online'||amHost()||!S.outQ.length)return;
  // a move waits as long as this phone is reconnecting or the host is away: it is still in this phone's message, and the
  // host (this one back, or the one that takes over) plays it then. Only a host that is here and does not take it lets it go
  if(S.offline||!hostLive()){for(const x of S.outQ)x.at+=dt;return;}
  const now=t,old=S.outQ.filter(x=>now-x.at>PEND_MS);if(!old.length)return;
  NETLOG('expire',old.length,old[0].m.t);S.outQ=S.outQ.filter(x=>now-x.at<=PEND_MS);if(old.some(x=>x.m.t==='nd')){S.outQ=S.outQ.filter(x=>x.m.t!=='nd');if(S.hst)S.st={...S.hst};}
  S.pend=S.outQ.some(x=>x.m.t==='ck');toast(putBack(old)?'ما وصلت حركتك، كتابتك باقية جرّب مرة ثانية':'ما وصلت حركتك، جرّب مرة ثانية');publish();render();}

// why a move did not count, as the player reads it ('' = say nothing: the round it was for is over and the screen shows it)
const REJ_MSG={stale:'اللعبة تغيّرت قبل ما توصل حركتك، جرّبها مرة ثانية',turn:'راح الدور قبل ما توصل حركتك',over:'',dep:'',
  pick:'اختيارك انحسب من قبل، ما يتغيّر',seat:'تتفرج الحين، تلعب معهم الجولة الجاية',bad:'هالحركة ما تنفع الحين',pv:'ما قدرنا نحسبها، جرّب مرة ثانية',
  busy:'الجولة ما خلصت للحين',host:'صاحب الغرفة 👑 هو اللي يبدأ المباراة الجديدة',game:'صاحب الغرفة 👑 هو اللي يختار اللعبة',err:'صار خطأ، جرّب مرة ثانية'};

/* ---------- reading the room ---------- */
function onPeers(ch){
  if(S.mode!=='online')return;tickGap();if(S.mode!=='online')return;
  const peers=ch&&Array.isArray(ch.peers)?ch.peers:[];lastPeers=peers;const C={},Q={},now=Date.now(),live=new Set();let old=false;
  for(const p of peers){if(p.sameTab){S.myPeer=p.peer;continue;}if(p.kind!=='viewer')continue;const pr=p.presence;if(!pr||typeof pr!=='object')continue;
    if(pr.v!==NETV){if(pr.v==null&&('s' in pr||'r' in pr||'g' in pr)||Number.isInteger(pr.v)&&pr.v<NETV)old=true;else if(Number.isInteger(pr.v)&&pr.v>NETV&&pr.h!=null&&!S.needUpd){S.needUpd=true;}continue;}
    const fp=SEAL.fpOf(pr.k);if(!fp||pr.id!==fp||fp===SEAL.fp)continue;
    // a key that is not a real P-256 point can never be sealed to: that peer is not in the room (checked once per key)
    if(SEAL.keyOk(pr.k,recheckPeers)!==true)continue;
    const pk=String(p.peer);live.add(pk);const sn=S.hbSeen[pk];if(!sn||sn.hb!==pr.hb||sn.fp!==fp){S.hbSeen[pk]={hb:pr.hb,fp,at:now,aw:pr.aw===1};S.rxAt=now;}else sn.aw=pr.aw===1;
    // since when this key's phone is away (screen off, another app)
    if(pr.aw===1){if(!S.awSince[fp])S.awSince[fp]=now;}else delete S.awSince[fp];
    // a copied key may show up twice: the moves of both are tried, only the real device's ones open
    (Q[fp]=Q[fp]||[]).push(pr);(C[fp]=C[fp]||[]).push({peer:p.peer,pr});}
  for(const pk in S.hbSeen)if(!live.has(pk)){delete S.hbSeen[pk];delete S.vtry[pk];}
  // one connection per key: the one whose verified host message is the newest, then the one followed so far, then the lower peer id
  const P={};
  for(const fp in C){const cs=C[fp];
    for(const c of cs){if(Number.isInteger(c.pr.h)&&c.pr.h>0)verifyHost(c.peer,fp,c.pr);
      // the connection that was publishing the game no longer does (it stepped down): its last message no longer counts
      else if(S.vh[fp]&&S.vh[fp].peer===String(c.peer))delete S.vh[fp];}
    const sc=c=>[S.vh[fp]&&S.vh[fp].peer===String(c.peer)?1:0,S.fpPeer[fp]===c.peer?1:0,fresh(c.peer)?1:0];
    P[fp]=cs.length===1?cs[0]:cs.slice().sort((a,b)=>{const x=sc(a),y=sc(b);for(let i=0;i<3;i++)if(x[i]!==y[i])return y[i]-x[i];return String(a.peer)<String(b.peer)?-1:1;})[0];
    S.fpPeer[fp]=P[fp].peer;}
  for(const fp in S.fpPeer)if(!C[fp])delete S.fpPeer[fp];
  for(const fp in S.awSince)if(!C[fp])delete S.awSince[fp];
  S.peersByFp=P;S.qByFp=Q;
  // the host is the awake key with a verified host message of the highest epoch; at the same epoch the lower role, then the lower key
  // (the role is the one in this phone's seat table when it has one, so a peer cannot move itself up by its own table)
  // A device the room gives no seat (barredFp) is never the host, whatever it claims: a kicked phone, or one that only knows
  // the code of a locked room, could otherwise take the room after any short cut and put its owner out with its own settings
  const rank=fp=>{if(barredFp(fp)||!vhLive(fp))return null;const pr=S.vh[fp].pr;if(!(Number.isInteger(pr.h)&&pr.h>0))return null;const ids=validIds(pr.ids);if(!ids||ids.indexOf(fp)<0)return null;const m=S.ids.indexOf(fp);return [pr.h,m>=0?m:ids.indexOf(fp),fp];};
  const better=(a,b)=>!b||a[0]>b[0]||a[0]===b[0]&&(a[1]<b[1]||a[1]===b[1]&&a[2]<b[2]);
  let H=null,hr=null;for(const fp in P){const r=rank(fp);if(r&&better(r,hr)){H=fp;hr=r;}}
  // a host that is here stays the host: someone takes over only while it is away (or asleep), and a newer host counts once the old one steps down
  if(!amHost()&&S.hostFp&&P[S.hostFp]){const r=rank(S.hostFp);if(r){H=S.hostFp;hr=r;}}
  // the host steps down only for a takeover that could have happened: it was cut off (or came back) lately, or two phones took over at once
  if(amHost()&&H){const mine=[S.epoch,roleOfFp(SEAL.fp),SEAL.fp];
    const could=hr[0]>S.epoch?now-(S.lostAt||0)<60000:hr[0]===S.epoch&&now-(S.hostSince||0)<30000;
    if(could&&better(hr,mine))demote();else H=null;}
  /* two hosts that both stay (one was not heard for a while without knowing it: its sends were lost, so the others took over).
     Each player says which host it follows (hf). The host fewer seated players follow steps down; with as many on each side,
     the newer one (higher epoch) does, and with nobody on either side the one that took over gives the room back to the host it
     followed before. A peer that only claims to be host never wins this: nobody else follows it, and it was nobody's host before */
  if(amHost()){let worse=null;const mine=[S.epoch,roleOfFp(SEAL.fp),SEAL.fp];
    const sup=fp=>Object.keys(P).filter(q=>q!==fp&&P[q].pr.hf===fp&&roleOfFp(q)>=0&&freshFp(q)).length,me=sup(SEAL.fp);
    for(const fp in P){const r=rank(fp);if(!r)continue;const o=sup(fp);
      if(o>me||o===me&&o>0&&(r[0]<S.epoch||r[0]===S.epoch&&better(r,mine))||o===me&&fp===S.prevHost&&r[0]<S.epoch)worse=fp;}
    if(worse){S.splitAt=S.splitAt||now;if(now-S.splitAt>4000){S.splitAt=null;NETLOG('split');demote();}}else S.splitAt=null;}
  if(H&&!amHost())followHost(H);
  else if(!H&&!amHost())maybeTakeOver();
  if(S.mode!=='online')return;
  // names, avatars, reactions and chat; a peer speaks only for the seat its key holds. A reaction or a sticker is an index into
  // our own emoji (checked), a line of text is cut to CHAT_MAX and only ever shown escaped
  for(const fp in P){const pr=P[fp].pr,r=roleOfFp(fp),n=typeof pr.n==='string'?pr.n.slice(0,14):'';
    if(r>=0){if(typeof pr.n==='string')S.names[r]=n;S.avs[r]=EMJ_AV.includes(pr.av)?pr.av:-1;
      const rx=pr.rx;if(rx&&typeof rx==='object'&&emoOk(rx.e)&&typeof rx.t==='number'&&isFinite(rx.t)&&rx.t>(S.rxSeen[r]||0)){S.rxSeen[r]=rx.t;if(Math.abs(Date.now()-rx.t)<8000)setTimeout(()=>floatRx(r,rx.e),0);}}
    if(Array.isArray(pr.ch))for(const m of pr.ch.slice(-CHAT_N)){if(!m||typeof m!=='object'||typeof m.i!=='string'||!/^\w{1,40}$/.test(m.i)||m.s===1)continue;
      const stk=emoOk(m.k),txt=typeof m.x==='string'&&m.x.trim()!=='';if(stk===txt)continue;
      const o=S.chat[m.i];if(o){if(o.r===-1&&r>=0&&o.f===fp)o.r=r;continue;}
      if(S.chatSkip.has(m.i))continue;
      // the host closed the chat: what is sent meanwhile is never shown, not even when it opens again
      if(!chatOn()){S.chatSkip.add(m.i);continue;}
      // one phone gets at most 10 new lines in 10 s here, so a flood cannot bury the chat
      const now=Date.now(),inT=(S.chatIn[fp]||[]).filter(t=>now-t<10000);if(inT.length>=10){S.chatSkip.add(m.i);S.chatIn[fp]=inT;continue;}inT.push(now);S.chatIn[fp]=inT;
      const t=typeof m.t==='number'&&isFinite(m.t)&&m.t<=now&&m.t>now-864e5?m.t:now;
      S.chat[m.i]={i:m.i,r:r>=0?r:-1,n,f:fp,t,...(stk?{k:m.k}:{x:m.x.slice(0,CHAT_MAX)})};
      if(S.chatReady&&S.modal!=='chat'&&!(S.browse||!S.st.g)&&!hideSet().has(fp))chatPop(S.chat[m.i]);}}
  {const ks=Object.keys(S.chat);if(ks.length>300){ks.sort((a,b)=>S.chat[a].t-S.chat[b].t);for(const k of ks.slice(0,ks.length-300))delete S.chat[k];}if(S.chatSkip.size>500)S.chatSkip=new Set([...S.chatSkip].slice(-200));}
  recomputeRoles();S.chatReady=true;if(peers.some(p=>!p.sameTab))S.roomEmpty=false;
  if(amHost()){seatPeers();processIntents();
    // a peer that came back (or changed its key) has no view in the last message: publish one for it now
    if(vwSigNow()!==S.vwSig)publish();
    if(old&&!S.oldSeen){S.oldSeen=true;S.myChat=[...S.myChat,{i:'upd'+rid(),t:Date.now(),x:'⚠️ فيه جهاز بنسخة قديمة من ألعابنا، حدّثوا التطبيق عشان تلعبون مع بعض',s:1}].slice(-10);toast('فيه جهاز بنسخة قديمة من ألعابنا');publish();}}
  render();queueSimul();
}
let recheckT=null;
function recheckPeers(){if(recheckT)return;recheckT=setTimeout(()=>{recheckT=null;if(S.mode==='online')onPeers({peers:lastPeers});},0);}
const vwSigNow=()=>Object.keys(S.peersByFp).map(fp=>fp+':'+S.peersByFp[fp].pr.k).sort().join();
function verifyHost(peer,fp,pr){const v=pr.vw&&typeof pr.vw==='object'?pr.vw[SEAL.fp]:null;peer=String(peer);
  if(typeof v!=='string'||S.vtry[peer]===v||!Number.isFinite(pr.hb))return;S.vtry[peer]=v;
  const aad=hostAad(pr),nr=S.nr,hb=pr.hb,h=pr.h;if(!aad)return;
  SEAL.open(pr.k,v,aad).then(o=>{if(S.nr!==nr||S.mode!=='online'||!o||typeof o!=='object')return;const x=S.vh[fp];
    if(x&&!(h>x.pr.h||h===x.pr.h&&hb>x.hb))return;S.vh[fp]={hb,at:Date.now(),peer,pr,o,v};recheckPeers();});}
// this page did not run for a while (frozen in the background, phone asleep): what it saw of the others is old, and if it was
// the host, someone may have taken over meanwhile, so it may step down
function tickGap(){const now=Date.now();if(now-(S.tickAt||now)>HB_DEAD){NETLOG('gap',now-S.tickAt);S.lostAt=now;for(const k in S.hbSeen)S.hbSeen[k].at=now;for(const k in S.vh)S.vh[k].at=now;S.tickAt=now;tabTick();}S.tickAt=now;}
function demote(){NETLOG('demote',S.epoch);S.hostFp=null;S.hostK=null;S.hostKeyC=null;S.vwC={};S.bkCache=null;S.outQ=[];S.pend=false;S.ab={};S.abQ={};S.hist=[];publish();}
// the newest verified message of the host: what it says, and the view sealed to this phone in it
function followHost(fp){
  const V=S.vh[fp],pr=V.pr,ids=validIds(pr.ids),v=V.v;if(!ids)return;
  const newHost=S.hostFp!==fp||S.hostK!==pr.k;
  if(newHost)NETLOG('host',ids.indexOf(fp),pr.h);S.seenHost=true;S.hostFp=fp;S.hostK=pr.k;S.hostGoneAt=null;S.epoch=pr.h;clearTimeout(S.takeT);S.restore=null;
  S.ids=ids;const me=ids.indexOf(SEAL.fp);S.me=me<0?null:me;if(S.me!=null||Date.now()-(S.joinT||0)>JOIN_WAIT)S.pending=false;
  const c=cleanCfg(pr.cfg);
  if((c.kick||[]).includes(SEAL.fp)){try{localStorage.removeItem(LSK.room);}catch(e){}leaveRoom('صاحب الغرفة طلّعك منها');return;}
  S.needUpd=pr.g!=null&&!(typeof pr.g==='string'&&Object.prototype.hasOwnProperty.call(GAMES,pr.g));
  if(pr.ack&&typeof pr.ack==='object')S.lastAck=pr.ack;
  if(newHost){S.hostKeyC=null;S.bk=null;S.bkC=null;
    // a new host may not have this phone's pick or own entry: offered again once its state is known (applyHost);
    // a part the host made (dice, cards, a character) is never sent back
    const mp=S.me!=null&&S.priv[S.me];S.resend=mp&&S.myPv&&jsEq(mp,S.myPv)?mp:null;reseal();}
  const bk=pr.bk;if(bk&&typeof bk==='object'&&bk.to===SEAL.fp&&typeof bk.c==='string'&&bk.c!==S.bkC){S.bkC=bk.c;const k=pr.k,ep=pr.h;
    // only the cleaned copy is kept (core.js inBk); one that is not a state this app could have made is no copy at all, and a
    // takeover goes on without it (the round dealt again, or the public state this phone has)
    SEAL.open(k,bk.c,'b'+S.code).then(o=>{if(o&&typeof o==='object'&&o.ep===ep&&S.hostK===k)S.bk=inBk(o);});}
  // the parts the host marks '@' are read from their owners' own messages: a change there is a change of what this phone shows
  const at=pr.pp&&typeof pr.pp==='object'?Object.keys(pr.pp).filter(r=>pr.pp[r]==='@').map(r=>{const o=S.peersByFp[ids[r]];return o?o.pr.pp:null;}):[];
  const key=JSON.stringify([fp,pr.h,pr.s,pr.g,pr.d,pr.sc,pr.cfg,pr.ids,pr.pp,v,pr.ack&&pr.ack[SEAL.fp],at]);if(key===S.hostKeyC)return;S.hostKeyC=key;
  applyHost(pr,c,V.o,S.peersByFp);
}
function applyHost(pr,cf,view,P){
  const c=cleanSt(pr);const s=Number.isInteger(pr.s)&&pr.s>=0?pr.s:0;const sc=cleanSc(pr.sc)||S.st.sc;
  if(!c){S.st={...S.st,sc,cfg:cf};render();return;}
  let d=c.d;const vok=view&&typeof view==='object'&&view.s===s;
  if(d&&vok&&view.dp&&typeof view.dp==='object')try{d=cleanD(applyPatch(c.d,cleanVal(view.dp,0)));}catch(e){d=c.d;}
  S.hst={g:c.g,s,d,sc,cfg:cf};
  // the host's answer to this phone's waiting moves
  const a=pr.ack&&typeof pr.ack==='object'?pr.ack[SEAL.fp]:null;let rej=false;
  if(a&&typeof a==='object'&&Number.isInteger(a.n)&&a.n>S.ackN){S.ackN=a.n;const done=S.outQ.filter(x=>x.m.n<=a.n);S.outQ=S.outQ.filter(x=>x.m.n>a.n);
    // the moves the host turned down, each with why (a.x = [[n, code]]); the rest of them counted
    const xs=new Map((Array.isArray(a.x)?a.x:[]).filter(e=>Array.isArray(e)&&Number.isInteger(e[0])&&typeof e[1]==='string').map(e=>[e[0],e[1].slice(0,8)]));
    const bad=done.filter(x=>xs.has(x.m.n));NETLOG('ack',a.n%1e5,bad.map(x=>xs.get(x.m.n)).join('|')||null);
    if(bad.length){let back=bad;
      // a public move turned down: the ones made on top of it go too (the host turns them down as well), the board is the host's again
      if(bad.some(x=>x.m.t==='nd')){back=[...bad,...S.outQ.filter(x=>x.m.t==='nd')];S.outQ=S.outQ.filter(x=>x.m.t!=='nd');rej=true;}
      const why=bad.map(x=>xs.get(x.m.n)).find(w=>REJ_MSG[w]!=='');const kept=putBack(back);
      if(why!=null)toast((REJ_MSG[why]||'ما انحسبت حركتك، جرّب مرة ثانية')+(kept?' (كتابتك باقية)':''));}
    if(done.some(x=>x.m.t==='ck'&&!xs.has(x.m.n))){if(Array.isArray(a.t))a.t.slice(0,3).forEach(t=>{if(typeof t==='string')toast(t.slice(0,120));});if(a.u)uiApply(GAMES[c.g],a.u);}
    S.pend=S.outQ.some(x=>x.m.t==='ck');publish();}
  // the seats a bot plays for now (their players are away)
  S.abR=Array.isArray(pr.ab)?[...new Set(pr.ab.filter(isRole))]:[];
  // this phone's own public move stays on screen until the host has played it (or played something else first)
  const pend=S.outQ.filter(x=>x.m.t==='nd');
  // (also while the host's board is still the one the move was made on: a settings change moves s, not the board)
  const keep=!rej&&pend.length&&S.st.g===c.g&&S.st.d&&d&&S.st.d.gid===d.gid&&pend.some(x=>x.m.base>=s||x.bd&&jsEq(x.bd,d));
  const oldG=S.st.g,oldGid=S.st.d&&S.st.d.gid;
  S.st=keep?{...S.st,sc,cfg:cf}:{g:c.g,s,d,sc,cfg:cf};
  // private parts: the host's sealed ones for this seat, the public markers for the rest, the owner's own copy for '@'
  let pp={};try{pp=pr.pp&&typeof pr.pp==='object'&&!Array.isArray(pr.pp)?cleanVal(pr.pp,0):{};}catch(e){}S.pp=pp;
  const pv=vok&&view.pv&&typeof view.pv==='object'?view.pv:{},keepMine=S.outQ.some(x=>x.m.t==='pv');
  for(let r=0;r<MAXP;r++){if(r===S.me&&(keepMine||pp[r]==='@'&&pv[r]===undefined))continue;let x=pv[r];
    if(x===undefined){x=pp[r];if(x==='@'){const o=P[S.ids[r]];x=o&&o.pr.pp&&typeof o.pr.pp==='object'?o.pr.pp:null;}}
    try{S.priv[r]=x==null||typeof x!=='object'?null:cleanVal(x,0);}catch(e){S.priv[r]=null;}}
  // after a host change: this phone's own pick or entry, if the new host does not have it for this round
  const rs=S.resend;S.resend=null;
  if(rs&&S.me!=null&&d&&rs.gid===d.gid&&!jsEq(S.priv[S.me],rs)&&!S.outQ.some(x=>x.m.t==='pv')){S.priv[S.me]=rs;queueIntent({t:'pv',p:rs});}
  // the host started another game: everyone goes to it. Not on the first message after coming in: a player who came back to the
  // room's list (reload, «ارجع لغرفتك») stays there, even when the game he had saved is not the one on now
  if(S.st.g!==oldG){resetUI();if(S.synced)S.browse=false;S.showResult=false;}else if((S.st.d&&S.st.d.gid)!==oldGid){resetUI();S.showResult=false;
    // whoever withdrew and waits in the list is back for the next round
    if(S.synced&&S.st.d&&S.me!=null&&S.st.d.pl.includes(S.me))S.browse=false;}
  S.synced=true;
  // a game whose players show their own part (selfPub): a new round changes what this phone shows of it
  const G=GAMES[S.st.g];if(G&&G.selfPub&&S.me!=null&&S.st.d){let x=null;try{x=S.priv[S.me]?privFor(G,S.st.d,-1,S.me,S.priv[S.me]):null;}catch(e){}if(!jsEq(x,S.selfPubLast))publish();}
  save();render();}

/* ---------- when the host is gone ---------- */
function maybeTakeOver(){
  if(S.mode!=='online'||amHost()||S.offline||S.needUpd)return;
  // only a phone that has been in this room can carry it on: a code nobody opened (a typo, a random guess) never becomes a room
  if(!S.seenHost&&!S.hst&&!(S.restore&&S.restore.host))return;
  const now=Date.now();
  /* a phone that hears nobody may be the one cut off (its socket died and it does not know yet): it would take the room over on
     its own, deal a new round, and split the room when it comes back. It takes over only while its socket answers (the room
     transport pings a quiet room every few seconds); otherwise it waits to be reconnected */
  if(S.nr&&typeof S.nr.heard==='function'&&now-S.nr.heard()>TAKE_HEARD){clearTimeout(S.takeT);S.takeT=setTimeout(()=>{if(S.mode==='online'&&!amHost())maybeTakeOver();},2000);return;}if(!S.hostGoneAt)S.hostGoneAt=S.hostFp?now:(S.joinT||now);
  // who takes over, in order: the seated phones by role, else (nobody seated here) any phone. Only phones that are awake count, and
  // never the key of the host that is gone (a copy of it, or the host's own page stuck, cannot take over). If the first one has
  // not taken over TAKE_NEXT after its turn came (asleep, or a copied key holding its place), the next one does
  const pres=[SEAL.fp,...Object.keys(S.peersByFp).filter(fp=>fp!==S.hostFp&&freshFp(fp))],bound=pres.filter(fp=>roleOfFp(fp)>=0);
  const order=bound.length?bound.sort((a,b)=>roleOfFp(a)-roleOfFp(b)):pres.length===1||now-S.hostGoneAt>2*TAKE_SLOW?pres.sort():[];
  const sv=S.restore,resume=!!(sv&&sv.host&&sv.st&&(sv.ep||0)>=S.epoch);
  const G=GAMES[S.st.g],d=S.hst?S.hst.d:S.st.d,secret=!resume&&isSecretG(G)&&!!d&&d.win==null;
  // a host that said it was going to sleep and is still connected (asleep, not reloading: a reload leaves the room and comes
  // back within a few seconds, so it gets the usual wait)
  const hv=S.hostFp&&S.vh[S.hostFp],asleep=!!(hv&&awOf(S.hostFp,hv)&&lastPeers.some(p=>!p.sameTab&&String(p.peer)===hv.peer));
  const bkOk=!!(S.bk&&S.hst&&S.bk.s===S.hst.s&&S.bk.ep===S.epoch);
  const i=order.indexOf(SEAL.fp),wait=(resume?RESUME_WAIT:(!secret||bkOk)?(asleep?TAKE_AW:TAKE_FAST):TAKE_SLOW)+Math.max(0,i)*TAKE_NEXT,left=wait-(now-S.hostGoneAt);
  if(i<0||left>0){clearTimeout(S.takeT);S.takeT=setTimeout(()=>{if(S.mode==='online'&&!amHost())maybeTakeOver();},i<0?2000:Math.max(left,500)+60);if(i!==0)render();return;}
  takeOver(resume?'resume':bkOk?'bk':secret?'redeal':'public');
}
function takeOver(mode){
  NETLOG('take',mode,(S.epoch||0)+1);clearTimeout(S.takeT);const sv=S.restore;S.restore=null;S.prevHost=S.hostFp!==SEAL.fp?S.hostFp:null;
  const prevAck=S.lastAck||{};
  // (sv and S.bk are cleaned copies: core.js inSaved and inBk are the only way a saved room or a host's backup gets here)
  if(mode==='resume'){S.epoch=Math.max(1,sv.ep||1);S.st={...sv.st};S.priv=sv.priv.slice();S.lastN={...sv.lastN};S.ids=sv.ids||S.ids;}
  else{S.epoch=(S.epoch||0)+1;if(S.hst)S.st={...S.hst};S.lastN={};for(const fp in prevAck)if(prevAck[fp]&&Number.isInteger(prevAck[fp].n))S.lastN[fp]=prevAck[fp].n;
    if(mode==='bk'){const b=S.bk;S.st={...S.st,g:b.g,s:b.s,d:b.d||S.st.d};S.priv=b.priv.slice();S.lastN={...S.lastN,...b.lastN};}
    else{const mine=S.me!=null?S.priv[S.me]:null;S.priv=Array(MAXP).fill(null);if(mode==='public'&&S.me!=null)S.priv[S.me]=mine;}}
  S.hostFp=SEAL.fp;S.hostK=SEAL.k;S.hostSince=Date.now();S.hostGoneAt=null;S.hostKeyC=null;S.outQ=[];S.pend=false;S.bk=null;S.bkC=null;S.ack={};S.vwC={};S.bkCache=null;S.rejN={};
  // the seats the last host's bot played go on with this one's
  S.hist=[];S.abQ={};S.ab={};for(const r of S.abR||[])if(r!==S.me)S.ab[r]={at:Date.now(),gid:S.st.d&&S.st.d.gid,fail:0};
  if(S.ids.indexOf(SEAL.fp)<0){const r=[1,2,3,4,5,6,7,0].find(r=>!S.ids[r]||!present(S.ids[r]));if(r!=null){S.ids[r]=SEAL.fp;S.st.sc=[...S.st.sc];S.st.sc[r]=0;}}
  S.me=roleOfFp(SEAL.fp);if(S.me<0)S.me=null;S.pending=false;recomputeRoles();
  if(mode==='redeal'){const G=GAMES[S.st.g],d=S.st.d;let nd=null;
    if(G&&G.redeal&&d)try{nd=cleanD(G.redeal(d));}catch(e){console.error(e);nd=null;}
    toast('صاحب الغرفة طلع، بدأنا الجولة من جديد');
    if(nd){S.st={...S.st,s:S.st.s+1,d:nd};resetUI();afterChange();return;}
    const gid=d&&d.gid;newRound();if(S.st.d&&S.st.d.gid===gid){S.st={...S.st,s:S.st.s+1,d:null};resetUI();afterChange();}return;}
  afterChange();
}

/* ---------- the host's side ---------- */
function seatPeers(){
  if(!amHost())return;const now=Date.now(),d=S.st.d,c=cfg();let ch=false;
  for(let r=0;r<MAXP;r++){const fp=S.ids[r];if(!fp||fp===SEAL.fp)continue;if(present(fp)){delete S.seatGone[fp];continue;}
    S.seatGone[fp]=S.seatGone[fp]||now;
    if(now-S.seatGone[fp]>=HOLD&&!(d&&d.win==null&&d.pl.includes(r))){S.ids[r]=null;delete S.seatGone[fp];S.st={...S.st,sc:[...S.st.sc]};S.st.sc[r]=0;ch=true;}}
  if(S.ids.indexOf(SEAL.fp)<0){const r=S.ids.indexOf(null);if(r>=0){S.ids[r]=SEAL.fp;S.me=r;ch=true;}}
  for(const fp of Object.keys(S.peersByFp).sort((a,b)=>String(S.peersByFp[a].peer)<String(S.peersByFp[b].peer)?-1:1)){
    if(S.ids.includes(fp)||barredFp(fp))continue;
    const r=[1,2,3,4,5,6,7,0].find(r=>!S.ids[r]);if(r==null)break;
    S.ids[r]=fp;S.st={...S.st,sc:[...S.st.sc]};S.st.sc[r]=0;ch=true;}
  if(ch){recomputeRoles();save();publish();}}
// the moves waiting in the players' queues, oldest first, one at a time
async function processIntents(){
  if(!amHost())return;if(S.procBusy){S.procAgain=true;return;}S.procBusy=true;const nr=S.nr;
  try{do{S.procAgain=false;let any=false;const batch={};
    for(const fp of Object.keys(S.qByFp||{}))for(const pr of S.qByFp[fp]){if(!S.peersByFp[fp]||!Array.isArray(pr.q))continue;
      const items=pr.q.filter(x=>x&&Number.isInteger(x.n)&&x.n>(S.lastN[fp]||0)&&typeof x.c==='string'&&x.c.length<=60000&&!S.badC.has(x.c)).sort((a,b)=>a.n-b.n).slice(0,QMAX);
      for(const it of items){const m=await SEAL.open(pr.k,it.c,'q'+S.code);if(!amHost()||S.nr!==nr)return;if(it.n<=(S.lastN[fp]||0))continue;
        // what does not open with this key was not sealed by its device (or to another host): no ack, it does not move lastN
        if(!m||typeof m!=='object'||m.n!==it.n){S.badC.add(it.c);if(S.badC.size>200)S.badC.delete(S.badC.values().next().value);continue;}
        S.lastN[fp]=it.n;let res;const r=roleOfFp(fp);
        {S.inIntent=true;try{res=handleIntent(fp,r,m)||{};}catch(e){console.error('intent',e);res={x:'err'};}finally{S.inIntent=false;}}
        // every move turned down is named in the ack with why (the last few, so one answer is never lost to the next)
        if(res.x){NETLOG('rej',String(res.x),r);const l=S.rejN[fp]||(S.rejN[fp]=[]);l.push([it.n,String(res.x)]);if(l.length>QMAX+2)l.shift();}
        // a player who plays again takes his seat back from the bot
        else if(S.ab[r]&&['nd','ck','pv','me'].includes(m.t)){delete S.ab[r];any=true;}
        const b=batch[fp]||(batch[fp]={t:[],u:{}});if(res.t)b.t.push(...res.t);if(res.u)Object.assign(b.u,res.u);
        const xs=(S.rejN[fp]||[]).filter(e=>e[0]<=it.n);
        S.ack[fp]={n:it.n,...(xs.length?{x:xs}:{}),...(b.t.length?{t:b.t.slice(0,3)}:{}),...(Object.keys(b.u).length?{u:b.u}:{})};any=true;}}
    if(any)afterChange();
  }while(S.procAgain&&amHost());}finally{S.procBusy=false;}}
const jsonLen=v=>{try{return JSON.stringify(v).length;}catch(e){return 1e9;}};
/* a public move made on an older board (base): the host's changes since then and the move's own changes must not touch the same
   thing (the same key, or the same places of a list). Then it means the same on the board now and is played there, checked like
   any other move. A clock, a hint or another player's answer elsewhere on the board no longer turns a move down */
function ndClash(old,cur,dp){const H=dPatch(old,cur),hk=new Map();for(const k of Object.keys(H))hk.set(k.replace(/^[@!]/,''),k[0]==='@'?new Set(Object.keys(H[k])):null);
  for(const k of Object.keys(dp)){const n=k.replace(/^[@!]/,'');if(!hk.has(n))continue;const hs=hk.get(n);
    if(k[0]!=='@'||!hs||!dp[k]||typeof dp[k]!=='object')return true;for(const i of Object.keys(dp[k]))if(hs.has(i))return true;}
  return false;}
// the board the host had at s (only the last ones are kept)
function histAt(s){if(!Number.isInteger(s)||s>S.st.s)return null;const H=S.hist;for(let k=H.length-1;k>=0;k--)if(H[k].s<=s)return H[k].d;return null;}
const HIST_N=40;
function handleIntent(fp,r,m){
  if(!isRole(r))return {x:'seat'};
  const G=GAMES[S.st.g],d=S.st.d;
  switch(m.t){
    case 'nd':{if(!G||!d)return {x:'over'};if(m.dep&&(S.rejN[fp]||[]).some(e=>e[0]===m.dep))return {x:'dep'};
      if(isSecretG(G))return {x:'over'};if(!m.dp||typeof m.dp!=='object'||jsonLen(m.dp)>40000)return {x:'bad'};
      // in a round everyone plays at once a phone hands in its own pick (pv) and the host makes the board: no app sends one
      // there, so a board that comes is not a move (it could end the round, with a winner, before anyone answered)
      if(isSimul(G,d))return {x:'bad'};
      const seat=d.pl.indexOf(r);if(seat<0)return {x:'seat'};
      if(!baseOk(m.base)){const old=histAt(m.base);if(!old)return {x:'stale'};if(old.gid!==d.gid)return {x:'over'};
        if(ndClash(old,d,m.dp))return {x:canPropose(d,d,seat)?'stale':'turn'};}
      const c=cleanSt({g:S.st.g,d:applyPatch(d,m.dp)});if(!c||!c.d)return {x:'bad'};if(c.d.gid!==d.gid)return {x:'over'};
      if(!validateProposal(d,c.d,r))return {x:canPropose(d,c.d,seat)?'bad':'turn'};
      // a turn handed to a seat that left meanwhile is not a move the player made
      let nt=G.noTurn;try{if(typeof nt==='function')nt=nt(c.d);}catch(e){nt=false;}
      if(c.d.win==null&&!nt&&c.d.turn!==d.turn&&c.d.out[c.d.turn]==='1')return {x:'stale'};
      act(c.d);return {};}
    // a private part (an answer, a pick, typing, a drawing). One for a round that is over is let go quietly
    case 'pv':{if(!d||!m.p||typeof m.p!=='object'||jsonLen(m.p)>16384)return {x:'pv'};if(!d.pl.includes(r))return {x:'seat'};let p;try{p=cleanVal(m.p,0);}catch(e){return {x:'pv'};}
      if(p.gid!==d.gid)return {x:'over'};const o=S.priv[r];if(o&&jsEq(o,p))return {};
      /* a pick counts for the round it names. One made for the round being played is final: a later part cannot change it
         (turned down), nor drop it or move it to another round (it stays, the rest of the part is taken). And a pick that
         names another round is no pick here: it stays only when it is the one already held (carried along with a part's
         other fields); otherwise it is left out, so nothing can wait in a part for a round that has not come */
      const made=!!o&&o.gid===d.gid&&o.rd===d.rd&&o.pick!=null;
      if(made&&p.rd===d.rd&&!jsEq(o.pick,p.pick))return {x:'pick'};
      if(made&&p.rd!==d.rd)p={...p,rd:o.rd,pick:o.pick};
      else if(p.pick!=null&&p.rd!==d.rd&&!(o&&o.gid===d.gid&&o.rd===p.rd&&jsEq(o.pick,p.pick))){p={...p};delete p.pick;}
      if(o&&jsEq(o,p))return {};
      if(G&&G.privOk&&!G.privOk(d,r,o,p))return {x:'pv'};
      // when the host saw this pick come in, counted from the moment it had the round (core.js pickSeen)
      if(p.pick!=null&&p.rd===d.rd&&!made)S.pkAt[r]={k:d.gid+':'+d.rd,ms:Date.now()-roundAt()};
      setPriv(r,p);return {};}
    case 'ck':{if(!G||!d||m.gid!==d.gid)return {x:'over'};if(!isSecretG(G))return {x:'over'};const seat=d.pl.indexOf(r);if(seat<0)return {x:'seat'};
      let ui={};if(m.ui&&typeof m.ui==='object'&&jsonLen(m.ui)<=2048)try{ui=cleanVal(m.ui,0);}catch(e){ui={};}
      const a=String(m.a).slice(0,20),i=Number.isFinite(m.i)?m.i:null;
      // a tap made on an older board (a clock, a hint, someone's guess came in meanwhile) counts when the button the player
      // tapped is still there for him, the same: it is played on the board now, by the game's own rules like any tap
      if(!baseOk(m.base)){const old=histAt(m.base);if(!old)return {x:'stale'};if(old.gid!==d.gid)return {x:'over'};
        const was=seatBtn(G,old,seat,a,i,ui);if(was==null||was!==seatBtn(G,d,seat,a,i,ui)){let my=false;try{my=ctxFor(viewOf(G,d,seat),seat,seatPriv(G,d,seat)).my;}catch(e){}return {x:my?'stale':'turn'};}}
      // the player's own reaction time goes with the tap (fair.js): the game reads it as this tap's time
      const R=FAIR.as(Number.isFinite(m.rt)?m.rt:null,()=>sandboxClick(G,d,seat,a,i,ui));
      if(R.err)console.warn('sandbox click',R.err);
      if(R.pv&&R.pv.role===r)setPriv(r,R.pv.p);
      // (the cleaned copy is what is kept and published, not the object the replay made)
      if(R.v!==undefined&&R.v&&R.v!==d){try{act(cleanD(R.v));}catch(e){return {x:'bad',t:R.toasts};}}
      return {t:R.toasts,u:R.u};}
    case 'skip':skipAbsent(6000);return {};
    // forfeit: the seat leaves this round, the others play on
    case 'out':{if(!d||m.gid!==d.gid||d.win!=null)return {x:'over'};const s=d.pl.indexOf(r);if(s<0)return {x:'seat'};if(d.out[s]!=='1')forfeit(s);return {};}
    // back from being away: the bot stops playing this seat (processIntents)
    case 'me':return {};
    case 'new':{if(!S.st.g)return {x:'over'};if(d&&d.win==null)return {x:'busy'};if(matchOver())return {x:'host'};if(!fitN(S.st.g,players().length))return {x:'game'};newRound();return {};}
    case 'game':{const g=m.g;if(cfg().pick!=='all'||typeof g!=='string'||!Object.prototype.hasOwnProperty.call(GAMES,g))return {x:'game'};
      if(S.st.g===g&&d&&d.win==null)return {};
      // nobody replaces a game in play for the others: wait for the round to end (the owner can still change it, after a yes)
      if(S.st.g&&d&&d.win==null)return {x:'busy'};
      if(!fitN(g,players().length))return {x:'game'};
      setGame(g);return {};}
  }
  return {x:'err'};}

/* ---------- a bot for a player who is away ----------
   On the host only. A seat whose phone has been out of the room for GRACE (asleep, app closed, no signal) is played by a medium
   bot, and every phone marks it «🤖». It stops when its player is back and taps «رجعت» or makes a move himself. The bot sees
   only what that seat sees (its view of the state and of the private parts); in a game with secrets its move is a tap that the
   host plays for the seat by the game's own rules, as it plays the player's own taps */
const AB_LV=2,AB_FAIL=3;
// a seat whose phone has said it is away (screen off, another app) for GRACE_AW
const awayLong=r=>{const fp=S.ids[r],t=fp&&S.awSince[fp];return !!t&&Date.now()-t>=GRACE_AW;};
// the seats a bot plays now, as the host publishes them (ab)
function abList(){const d=S.st.d;if(!d||!amHost())return [];
  return Object.keys(S.ab).map(Number).filter(r=>isRole(r)&&(S.ab[r].fail||0)<AB_FAIL&&d.pl.includes(r)&&d.out[d.pl.indexOf(r)]!=='1').sort((a,b)=>a-b);}
const abRoles=()=>S.mode!=='online'?[]:amHost()?abList():(S.abR||[]);
const abOn=r=>abRoles().includes(r);
// runs fn as seat s on what that seat sees (v, pv): the whole state and the other parts are out of its reach meanwhile
function abSee(G,v,s,pv,ui,fn){const st=S.st,pr=S.priv;
  return asSeat(G,v,s,ui,()=>{S.st={...st,d:v};S.priv=pv;try{return fn();}finally{S.st=st;S.priv=pr;}});}
function abTick(){if(!amHost()||S.offline)return;const d=S.st.d,G=GAMES[S.st.g];let ch=false;
  if(!d||!G){if(Object.keys(S.ab).length){S.ab={};publish();render();}return;}
  for(const k of Object.keys(S.ab)){const r=+k,x=S.ab[k];
    // not in this game any more, or back for a new round
    if(!d.pl.includes(r)||!S.ids[r]||S.roles.has(r)&&x.gid!==d.gid){delete S.ab[k];ch=true;continue;}
    if(x.gid!==d.gid){x.gid=d.gid;x.fail=0;}}
  if(d.win==null)d.pl.forEach((r,s)=>{if(S.ab[r]||d.out[s]==='1'||!S.ids[r]||!(r===S.me?S.away&&Date.now()-S.awayAt>=GRACE_AW&&S.awayAt>0:goneLong(r)||awayLong(r)))return;S.ab[r]={at:Date.now(),gid:d.gid,fail:0};NETLOG('bot',r);ch=true;});
  if(ch){publish();render();}
  if(d.win!=null||!abList().length)return;
  const sim=isSimul(G,d),now=Date.now(),live=new Set(),on=s=>abList().includes(d.pl[s]);
  const who=sim?aliveSeats(d).filter(s=>on(s)&&!hasPicked(d,s)):(on(d.turn)&&d.out[d.turn]!=='1'?[d.turn]:[]);
  for(const s of who){const k=S.st.g+d.gid+':'+S.st.s+':'+s;live.add(k);
    if(!(k in S.abQ)){let w=BOTMS[AB_LV]+rnd(sim?2500:700);try{if(G.botDelay)w=Math.min(8000,G.botDelay(d,s,AB_LV));}catch(e){}S.abQ[k]=now+w;continue;}
    if(now>=S.abQ[k]){delete S.abQ[k];abMove(G,d,s);return;}}
  for(const k in S.abQ)if(!live.has(k))delete S.abQ[k];
  // what a game needs from every seat whatever the turn (sea battle: «جاهز» once the ships are placed): G.abOff names those taps
  if(G.abOff&&!sim)for(const s of aliveSeats(d)){const r=d.pl[s];if(!on(s)||now-(S.ab[r].off||0)<2500)continue;S.ab[r].off=now;
    S.inIntent=true;try{const v=isSecretG(G)?viewOf(G,d,s):d;if(FAIR.as(null,()=>abTap(G,d,s,v,seatPriv(G,d,s),undefined,G.abOff)))return;}catch(e){console.error('autobot',e);}finally{S.inIntent=false;}}}
function abMove(G,d,s){FAIR.as(null,()=>abMove1(G,d,s));}
// (a bot reports no reaction time of its own: in a first-tap-wins window the host counts what it saw, its wait)
function abMove1(G,d,s){const r=d.pl[s],sec=isSecretG(G),sim=isSimul(G,d);let did=false;
  S.inIntent=true;
  try{const v=sec?viewOf(G,d,s):d,pv=seatPriv(G,d,s);
    if(sim&&G.botPick){const p=abSee(G,v,s,pv,{},()=>G.botPick(v,s,AB_LV));simulPick(d,s,p==null?NOPICK:p);did=true;}
    else{const want=sim?undefined:abSee(G,v,s,pv,{},()=>G.bot?G.bot(v,s,AB_LV):undefined);
      // the game's own bot waits here (this game moves on by itself, on the host)
      if(want===v)did=true;
      else{if(want&&!sec){try{const w=cleanD(want);if(w.gid===d.gid&&validateProposal(d,w,r)){act(w);did=true;}}catch(e){}}
        if(!did)did=abTap(G,d,s,v,pv,want);}}}
  catch(e){console.error('autobot',e);}finally{S.inIntent=false;}
  const x=S.ab[r];if(x){x.fail=did?0:(x.fail||0)+1;if(x.fail>=AB_FAIL){publish();render();}}}
// the tap the bot makes: of the buttons this seat has, the one that makes the bot's move (or the nearest to it), else any that
// moves the game; a tap that only selects (a card, a target) is followed by the next one. The host then plays it on the real state
function abTap(G,d,s,v,pv,want,only){let ui={};const r=d.pl[s];
  for(let step=0;step<6;step++){
    const best=abSee(G,v,s,pv,ui,()=>{const c=ctxFor(v,s,pv);let h='';try{h=G.render(v,c);}catch(e){return null;}
      TPL.innerHTML=h;const els=[...TPL.content.querySelectorAll('[data-ga]')].filter(e=>!e.hasAttribute('disabled')&&(!only||only.includes(e.dataset.ga)));TPL.innerHTML='';
      const ui0=uiSnap(G),seen=new Set(),opts=[];
      for(const e of els){const a=e.dataset.ga,i=e.dataset.i!=null?+e.dataset.i:null,k=a+':'+i;if(seen.has(k)||seen.size>=30)continue;seen.add(k);
        uiLoad(G,ui0);NET_CAP={v:undefined,pv:null};ACT_CAP={v:null};try{G.click(a,i,v,c);}catch(x){}
        const nv=ACT_CAP.v||NET_CAP.v,np=NET_CAP.pv;ACT_CAP=null;const u=uiSnap(G);
        const moved=!!(nv&&nv!==v)||!!(np&&np.role===r);let sc=moved?1:jsEq(u,ui0)?-1:0;
        if(moved&&want&&nv){if(jsEq(nv,want))sc=1e6;else sc+=Object.keys(want).filter(q=>jsEq(nv[q],want[q])).length;}
        opts.push({a,i,u,ui0,sc:sc+Math.random()*.5});}
      uiLoad(G,ui0);opts.sort((x,y)=>y.sc-x.sc);return opts[0]&&opts[0].sc>-1?opts[0]:null;});
    if(!best)return false;
    if(best.sc<1){ui=best.u;continue;}
    const R=sandboxClick(G,d,s,best.a,best.i,best.ui0);
    if(R.pv&&R.pv.role===r)setPriv(r,R.pv.p);
    if(R.v!==undefined&&R.v&&R.v!==d){try{act(cleanD(R.v));}catch(e){return false;}return true;}
    return !!(R.pv&&R.pv.role===r);}
  return false;}
setInterval(()=>{if(S.mode==='online')abTick();},300);

/* ---------- publishing ---------- */
/* the s at which the board (d) last changed: a move made on that board still counts after a settings change or a score
   reset, which move s but not the board */
function dSeq(){if(S.st.d!==S.dRef){S.dRef=S.st.d;S.dS=S.st.s;
    // the boards the host had lately, so a move made on one of them can still be read (histAt)
    if(amHost()&&S.st.d){S.hist.push({s:S.st.s,d:S.st.d});if(S.hist.length>HIST_N)S.hist.shift();}}return S.dS;}
const baseOk=b=>Number.isInteger(b)&&b>=dSeq()&&b<=S.st.s;
// after a quiet moment (a move) it goes out at once; during a burst (drawing, typing, a busy room) it waits PUB_MS so the burst
// goes out as fewer messages: sending each change at once there let the players' phones fall behind the host
function schedulePublish(rx){dSeq();if(rx)S.pubRx=rx;if(S.pubT)return;S.pubT=setTimeout(runPublish,Date.now()-(S.lastPubAt||0)>250?0:PUB_MS);}
async function runPublish(){S.pubT=null;if(S.pubBusy){S.pubAgain=true;return;}S.pubBusy=true;
  try{await doPublish();}catch(e){console.warn('publish',e);}finally{S.pubBusy=false;if(S.pubAgain){S.pubAgain=false;schedulePublish();}}}
const RATE_N=100,RATE_W=10000;
async function doPublish(){
  const nr=S.nr;if(S.mode!=='online'||!nr)return;
  // this tab was asleep and the same browser opened the room in a newer tab meanwhile: give way before saying anything
  {const x=otherTab(S.code);if(x&&(x.since||0)>(S.tabSince||0)){tabMark(null);leaveRoom(TAB_MSG);return;}}
  const hb=Math.max(Date.now(),(S.lastHb||0)+1);S.lastHb=hb;
  const o={v:NETV,id:SEAL.fp,k:SEAL.k,n:S.myName.slice(0,14),ch:S.myChat.slice(-CHAT_N),hb};o.aw=S.away?1:null;const av=myAv();if(av>=0)o.av=av;
  if(S.pubRx){o.rx=S.pubRx;S.pubRx=null;}
  if(amHost()){const G=GAMES[S.st.g],d=S.st.d,me=SEAL.fp,small=(nr.max||3800)<8000;
    const pubD=d?viewOf(G,d,-1):null;const pp={},pubX={};
    // a part its owner shows in its own message (selfPub) is only marked '@' here: always in a small (Claude) room, where
    // carrying everyone's entry would not fit, otherwise once the owner's message already shows exactly it
    if(d)for(let r=0;r<MAXP;r++){const p=S.priv[r];if(!p||p.gid!==d.gid)continue;const x=privFor(G,d,-1,r,p);if(x==null)continue;pubX[r]=x;
      const own=G&&G.selfPub&&S.peersByFp[S.ids[r]];pp[r]=own&&(small||jsEq(own.pr.pp,x))?'@':x;}
    // an answer stays until its sender's queue no longer holds what it answers (the sender has seen it)
    const ack={};for(const fp in S.ack){if(!S.peersByFp[fp])continue;const n=S.ack[fp].n;if((S.qByFp[fp]||[]).some(pr=>Array.isArray(pr.q)&&pr.q.some(x=>x&&x.n<=n)))ack[fp]=S.ack[fp];}S.ack=ack;
    const pub={h:S.epoch,g:S.st.g,s:S.st.s,d:pubD,sc:S.st.sc,cfg:S.st.cfg,ids:S.ids.slice(),pp,ack,hb,ab:abList()};
    const aad=hostAad(pub);if(!aad)return;
    // every phone here gets a view sealed to it, bound to all the public fields above (even when it holds nothing more than them)
    const vw={},sig=Object.keys(S.peersByFp).map(fp=>fp+':'+S.peersByFp[fp].pr.k).sort().join();const jobs=[];
    for(const fp of Object.keys(S.peersByFp)){const r=roleOfFp(fp),pk=S.peersByFp[fp].pr.k,seat=d&&r>=0?d.pl.indexOf(r):-1;
      let dp={};if(d&&seat>=0)dp=dPatch(pubD,viewOf(G,d,seat));const pv={};
      if(d&&seat>=0)for(let q=0;q<MAXP;q++){const p=S.priv[q];if(!p||p.gid!==d.gid)continue;const x=privFor(G,d,seat,q,p);if(!jsEq(x,pubX[q]))pv[q]=x;}
      const view={s:S.st.s};if(Object.keys(dp).length)view.dp=dp;if(Object.keys(pv).length)view.pv=pv;
      // all views are sealed at the same time; one peer that cannot be sealed to never stops the others getting theirs
      jobs.push(SEAL.seal(pk,view,aad).then(ct=>{vw[fp]=ct;},e=>console.warn('seal view',e)));}
    // a sealed copy of the whole game for the player who takes over if this phone leaves (sealed alongside the views)
    let bk=null;const succ=Object.keys(S.peersByFp).filter(fp=>roleOfFp(fp)>=0&&freshFp(fp)).sort((a,b)=>roleOfFp(a)-roleOfFp(b))[0];
    if(succ&&d){const plain=JSON.stringify({ep:S.epoch,s:S.st.s,g:S.st.g,d:isSecretG(G)?d:null,priv:S.priv,lastN:S.lastN}),pk=S.peersByFp[succ].pr.k,bc=S.bkCache;
      if(bc&&bc.plain===plain&&bc.pk===pk)bk=bc.bk;
      else jobs.push(SEAL.seal(pk,JSON.parse(plain),'b'+S.code).then(c=>{bk={to:succ,c};S.bkCache={plain,pk,bk};},e=>console.warn('seal backup',e)));}
    await Promise.all(jobs);if(S.nr!==nr||!amHost())return;
    S.vwSig=sig;
    Object.assign(o,{q:null,hf:null,...pub,vw,bk});}
  else{for(const k of HOSTK)o[k]=null;o.hf=S.hostFp||null;o.q=S.outQ.filter(x=>x.c&&x.k===S.hostK).map(x=>({n:x.m.n,c:x.c}));
    const G=GAMES[S.st.g],d=S.st.d;o.pp=G&&G.selfPub&&d&&S.me!=null&&S.priv[S.me]?privFor(G,d,-1,S.me,S.priv[S.me]):null;S.selfPubLast=o.pp;}
  // Claude rooms take about 4 KB per player: drop the backup copy, then (only while still too big) the oldest chat lines, then the self-published part
  const max=nr.max||3800;const size=()=>new Blob([JSON.stringify(o)]).size;let sz=size();
  if(sz>max&&o.bk){o.bk=null;sz=size();}
  while(sz>max&&o.ch.length){o.ch=o.ch.slice(1);sz=size();}
  if(sz>max&&o.pp&&!amHost()){o.pp=null;sz=size();}
  if(sz>20000)NETLOG('big',sz,!!o.bk);if(sz>max&&!S.bigWarn){S.bigWarn=true;console.warn('presence over the room limit',sz,max);toast('اللعبة صارت أكبر من حد الغرفة، يمكن ما توصل للباقين');}
  // stay under the room server's message rate (worker RATE_MAX): wait for the window instead of being cut off
  const now=Date.now();S.sendTimes=S.sendTimes.filter(t=>now-t<RATE_W);
  if(S.sendTimes.length>=RATE_N){NETLOG('rwait',RATE_W-(now-S.sendTimes[0]));S.pubAgain=true;await new Promise(r=>setTimeout(r,RATE_W-(now-S.sendTimes[0])+20));if(S.nr!==nr)return;S.pubAgain=false;return doPublish();}
  S.sendTimes.push(now);
  if(S.nr!==nr)return;S.lastPubAt=now;nr.presence(o).catch(e=>console.warn('presence',e));
}
// every 2 s: a host that left, seats to free, moves that never got through
// and a heartbeat: every phone publishes at least every HB_MS, so a frozen or asleep one is noticed (HB_DEAD)
setInterval(()=>{if(S.mode!=='online')return;tickGap();if(S.mode!=='online')return;expireIntents();if(S.pending&&S.hostFp&&Date.now()-(S.joinT||0)>JOIN_WAIT){S.pending=false;render();}
  {const r0=[...S.roles].join();recomputeRoles();if([...S.roles].join()!==r0)render();}
  if(amHost())seatPeers();else if(!hostLive()){const was=S.hostGoneAt;maybeTakeOver();if(!was&&S.hostGoneAt)render();}
  // the heartbeat says this phone hears the room too: one that has heard nothing from anyone for HB_DEAD (its page or
  // connection is stuck one way) stays quiet, so the others go on without it; it counts as cut off when it hears them again
  const deaf=Object.keys(S.peersByFp).length&&Date.now()-(S.rxAt||0)>HB_DEAD;if(deaf)S.lostAt=Date.now();if(!!deaf!==!!S.deafW){S.deafW=!!deaf;NETLOG('deaf',deaf?1:0);}
  {const hl=amHost()?2:hostLive()?1:0;if(hl!==S.hlW){S.hlW=hl;NETLOG('hlive',hl);}}
  // (an away phone that still runs says so more often: the others give it only AW_DEAD)
  if(S.nr&&!deaf&&Date.now()-(S.lastPubAt||0)>=(S.away?1500:HB_MS))schedulePublish();
  tabTick();},2000);
// away: said at once (the phone may sleep in a moment), and again when it is back
const setAway=a=>{if(!!S.away===a)return;S.away=a;S.awayAt=a?Date.now():0;if(S.mode==='online'&&S.nr){
  // the last message again with the mark, sent now (a new one needs sealing, which a phone going to sleep may not finish)
  if(a)try{S.nr.presence({aw:1}).catch(()=>{});}catch(e){}
  clearTimeout(S.pubT);S.pubT=null;dSeq();runPublish();}};
try{document.addEventListener('visibilitychange',()=>{NETLOG('vis',document.hidden?'h':'v');setAway(!!document.hidden);if(S.mode==='online'&&!document.hidden){tickGap();tabTick();}});
  addEventListener('pagehide',()=>setAway(true));addEventListener('pageshow',()=>{if(!document.hidden)setAway(false);});document.addEventListener('resume',()=>{if(S.mode==='online')tickGap();});}catch(e){}
// is the room's host here (this phone, or a peer publishing the game)?
const hostHere=()=>amHost()||hostLive()&&S.hostGoneAt==null;
/* ---------- the same browser in two tabs ----------
   Both tabs hold the same device key, so the room would see one player twice (and two hosts). Each tab in a room notes
   itself in localStorage every 2 s; a tab does not open a room another live tab of this browser is in, and if two find
   each other anyway (the older one was asleep when the new one came in), the one that came in first gives way. */
const TABK='alaabna.tabs',TAB_ID=Math.random().toString(36).slice(2,10),TAB_DEAD=5000;
function tabsRead(){try{const o=JSON.parse(localStorage.getItem(TABK)||'{}');return o&&typeof o==='object'&&!Array.isArray(o)?o:{};}catch(e){return {};}}
function tabMark(code){try{const o=tabsRead(),now=Date.now();for(const k in o)if(!o[k]||typeof o[k].t!=='number'||now-o[k].t>TAB_DEAD*4)delete o[k];
  if(code)o[TAB_ID]={c:code,t:now,since:S.tabSince||now};else delete o[TAB_ID];localStorage.setItem(TABK,JSON.stringify(o));}catch(e){}}
// another live tab of this browser in room `code`
function otherTab(code){const o=tabsRead(),now=Date.now();for(const k in o){const x=o[k];if(k!==TAB_ID&&x&&x.c===code&&typeof x.t==='number'&&now-x.t<TAB_DEAD)return x;}return null;}
function tabEnter(code){S.tabSince=Date.now();tabMark(code);}
function tabTick(){if(S.mode!=='online'||!S.code)return;const x=otherTab(S.code);
  if(x&&(x.since||0)>(S.tabSince||0)){tabMark(null);leaveRoom(TAB_MSG);return;}tabMark(S.code);}
const TAB_MSG='اللعبة مفتوحة في تبويب ثاني';
try{addEventListener('pagehide',()=>tabMark(null));}catch(e){}
