'use strict';
/* =====================================================================================================
   Fair taps (FAIR): where the first tap wins something (a buzzer), the fastest finger wins, not the phone that holds the room.
   The owner: «وصاحب الغرفه دائم ضغطته تسبق الباقين». The host applies its own tap at once while everyone else's travels over
   the network first, so on close taps the host always won. Now:
   1. Every phone times its own player: from the moment the window (the question) first showed on THAT screen to the tap
      (seen / since). Network delay is not in it. The time goes with the tap to the host (net.js: the 'ck' intent's rt).
   2. The host collects the taps of a window: the first one to reach it opens a collection window of W ms, and every tap that
      comes in before it closes is in. When it closes, the smallest reaction time wins; equal times go to the earlier arrival.
      The host's own tap goes the same way, with its own measured time: no shortcut.
   3. What the host believes (eff): a reported time is never more than what the host saw (obs: from when the window showed on
      the host to when the tap reached it), never less than obs - NET (a phone cannot claim more network delay than NET), and
      never less than FLOOR (a human cannot react faster; a smaller claim counts as FLOOR, it is not thrown away). No report
      (an older app, a bot) counts as obs.
   4. A tap that comes after the window closed does not overturn the turn already given, whatever its time. A seat taps once
      per window (a second tap is ignored).
   The rule (eff, add, pick, closeAt) is pure and runs in node (tools/test/q-cell-unit.js); seen, since, rep, as and wake are
   the phone's side. A game names its window with G.fair(d) (a key, or null when no window is open): the engine marks when it
   shows (core.js render) and sends the time with a tap made while it is open (net.js netClick).
   ===================================================================================================== */
const FAIR=(()=>{
  const W=400,FLOOR=120,NET=1000;
  const num=x=>typeof x==='number'&&isFinite(x)&&x>=0;
  // the reaction time the host counts for a tap: rep (reported by the phone, ms) checked against obs (what the host saw, ms)
  function eff(rep,obs){const o=num(obs)?obs:null;let r=num(rep)?rep:o;if(r==null)r=60000;
    if(o!=null){r=Math.min(r,o);r=Math.max(r,o-NET);}
    return Math.max(FLOOR,Math.round(r));}
  // a window's taps, in the order they reached the host: {s seat, r counted time, a arrival (host clock)}; a seat once
  function add(list,seat,rep,obs,now){list=Array.isArray(list)?list:[];if(list.some(x=>x.s===seat))return list;return [...list,{s:seat,r:eff(rep,obs),a:now}];}
  // when the window closes: W after the first tap reached the host (0: no tap yet)
  const closeAt=list=>Array.isArray(list)&&list.length?list[0].a+W:0;
  // the winner: the smallest counted time, then the earlier arrival, then the one listed first; ok(seat) leaves out a seat
  // that cannot take it any more (left the room)
  function pick(list,ok){let b=null;for(const x of Array.isArray(list)?list:[]){if(ok&&!ok(x.s))continue;if(!b||x.r<b.r||x.r===b.r&&x.a<b.a)b=x;}return b;}

  /* ---------- typed guesses (a word to guess: «ارسم وخمّن», «تمثيل صامت», «الكلمات الممنوعة») ----------
     The same rule for a right guess: the phone sends its time with the guess, the first right guess to reach the host opens a
     window of W, and every right guess in before it closes is ranked by its counted time (eff), then by arrival. No seat
     number ever decides: guesses with the very same counted time and arrival share the rank (both score as first). */
  // the right guesses of a window in rank order, each with its rank k (0 = first; equal time and arrival share a rank)
  function rank(list,ok){const l=(Array.isArray(list)?list:[]).filter(x=>!ok||ok(x.s)).slice().sort((x,y)=>x.r-y.r||x.a-y.a);
    let k=0;return l.map((x,i)=>{if(i&&(x.r!==l[i-1].r||x.a!==l[i-1].a))k=i;return {...x,k};});}
  // is the window open at `now` (a right guess read at this moment still goes in)? due: it has closed and must be settled
  const open=(list,now)=>Array.isArray(list)&&list.length>0&&now<closeAt(list);
  const due=(list,now)=>Array.isArray(list)&&list.length>0&&now>=closeAt(list);
  // a list in an order no seat number decides: what compares equal comes in a random order (cmp: the game's own order)
  function sortFair(list,cmp,rnd){const a=(Array.isArray(list)?list:[]).slice(),R=typeof rnd==='function'?rnd:Math.random;
    for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a.sort(cmp);}
  /* a time a phone measured itself (a slap, a race): never under the human floor. Where the phone's clock starts when the
     round shows, the host saw it too: obs is its own ms from the moment it had the round to the moment the pick reached it
     (core.js pickSeen), and the time then counts as never better than obs - NET, as in eff (obs is not a ceiling here:
     after a new host took the room over it is shorter than the round).
     What a modified phone can still gain: where the host saw the round open, up to NET off its real time, down to the
     floor. Where the phone opens its own window (the speed and puzzle rounds that start on «جاهز، ابدأ», each phone when
     its player is ready, some after a wait of their own) the host saw nothing between the round and the answer, so obs is
     null and nothing but the floor bounds the claim: it can always report the floor. That, and a phone saying itself
     whether the answer was right, ends only when the host opens the window and reads the answer (a change in how a round
     starts and in what a phone sends) */
  const own=(ms,obs)=>num(ms)?Math.max(FLOOR,Math.round(num(obs)?Math.max(ms,obs-NET):ms)):null;

  /* ---------- the phone's side ---------- */
  const clock=()=>typeof performance!=='undefined'&&performance.now?performance.now():Date.now();
  const T={};let cur=null;
  // the window `key` is on this screen now: remember the first moment (a few dozen windows are kept)
  function seen(key){if(key==null)return;key=String(key);if(key in T)return;T[key]=clock();const ks=Object.keys(T);if(ks.length>40)delete T[ks[0]];}
  // ms since window `key` first showed here (null: never shown here)
  function since(key){key=String(key);return key in T?Math.round(clock()-T[key]):null;}
  // the reaction time of the tap being played: the one a player's phone sent (the host runs that tap inside as()), else this
  // phone's own time on window `key`
  function rep(key){return cur?cur.rt:since(key);}
  // what the host saw: since the window showed on the host, else from the time stamp the window carries (t0, host clock)
  function obs(key,t0,now){const x=since(key);return x!=null?x:num(t0)&&num(now)&&now>=t0?now-t0:null;}
  // run fn as a tap whose reported time is rt (null: none, the host counts what it saw)
  function as(rt,fn){const c=cur;cur={rt:num(rt)&&rt<=600000?rt:null};try{return fn();}finally{cur=c;}}
  // the host checks the window right when it closes (instead of on its next 400 ms tick)
  let wt=null;
  function wake(at){if(!num(at)||typeof setTimeout!=='function')return;clearTimeout(wt);
    wt=setTimeout(()=>{wt=null;if(typeof tryHost==='function')tryHost();},Math.max(0,Math.min(5000,at-Date.now()))+5);}
  return {W,FLOOR,NET,eff,add,closeAt,pick,rank,open,due,sortFair,own,seen,since,rep,obs,as,wake};
})();
if(typeof module!=='undefined')module.exports=FAIR;
