// Usage: node tools/test/online/rail.js <port>
//   «سكة الخطر» with three phones: a track handed in stays secret, an impossible one is turned down, turning the phone keeps the
//   drawing, the time runs out for whoever did not press, the same run on every phone, a reload, a player who withdraws, and
//   three rounds win. Ends with RAIL OK or RAIL FAILURES n.
const L=require('./lib'),port=+process.argv[2]||18995;let bad_=0;const ok=(c,t,...a)=>{if(!c)bad_++;console.log(c?'ok':'FAIL',t,c?'':JSON.stringify(a));};
(async()=>{const srv=await L.startServer(port,{}),b=await L.newBrowser();try{const P=await Promise.all(['H','G','K'].map(n=>L.newPlayer(b,port,n)));const [h,g,k]=P;const code=await L.createRoom(h);await L.joinRoom(g,code);await L.joinRoom(k,code);await L.sleep(1200);await L.pickGame(h,'rail');
const wait=(p,f,ms=30000,a)=>p.waitForFunction(f,a,{timeout:ms}).then(()=>1,()=>0);for(const p of P)ok(await wait(p,()=>S.st.g==='rail'&&RLWU.look&&RLWU.can),'the game shows and can be drawn');
// what a guest knows of the others while drawing
const leak=await g.evaluate(()=>JSON.stringify([S.st.d.w,S.priv.filter((p,r)=>r!==S.me&&p&&p.pick)]));await h.click('[data-ga=auto]');await h.click('[data-ga=go]');await L.sleep(900);const leak2=await g.evaluate(()=>JSON.stringify([S.st.d.w,S.st.d.h,S.priv.filter((p,r)=>r!==S.me&&p&&p.pick&&typeof p.pick==='object')]));ok(leak2==='[[],[],[]]','a track handed in is not on the other phones',leak,leak2);
// a pick through a rock is turned down
const bad=await g.evaluate(()=>{const d=S.st.d,F=rlwField(d);return rlwPick(d,d.pl.indexOf(S.me),{w:['UUUUUUUUUUUUUUUUUUUUUUUU'],h:[-1]});});ok(bad===false,'an impossible track is turned down');
await g.setViewportSize({width:900,height:420});await L.sleep(700);await g.click('[data-ga=auto]');await g.setViewportSize({width:390,height:844});await L.sleep(700);ok(await g.evaluate(()=>rlwDone()),'turning the phone keeps the drawing');await g.click('[data-ga=go]');
ok(await wait(h,()=>S.st.d.ph==='run',34000),'the third never pressed: the time ran out and all left');ok((await h.evaluate(()=>S.st.d.w.every(x=>x.length>1))),'the unfinished track was finished');
for(const p of P)await wait(p,()=>S.st.d.ph==='run',9000);const W=await Promise.all(P.map(p=>p.evaluate(()=>JSON.stringify(S.st.d.res))));ok(new Set(W).size===1,'the same run on every phone');await g.reload();ok(await wait(g,()=>S.st.g==='rail'&&S.me!=null&&RLWU.look),'back after a reload');
ok(await wait(h,()=>S.st.d.rd===1&&S.st.d.ph==='draw',30000),'the next round came');await wait(g,()=>S.st.d.rd===1&&RLWU.can);
await k.click('.top .ib[data-a=browse]');await k.click('[data-a=ffgo]');for(const p of [h,g]){await wait(p,()=>RLWU.can);await p.click('[data-ga=auto]');await p.click('[data-ga=go]');}ok(await wait(h,()=>S.st.d.ph==='run',9000),'who withdrew is not waited for');ok(await h.evaluate(()=>S.st.d.w.filter(x=>!x).length===1),'and has no train');
// from two rounds each, so the end does not hang on luck: two tracks drawn by the button meet head on in 4 rounds of 10, and that round is played again
await wait(h,()=>S.st.d.ph==='draw'&&S.st.d.rd>1,40000);await h.evaluate(()=>act({...S.st.d,pts:S.st.d.pts.map(()=>2)}));
for(let r=0;r<14;r++){if(await h.evaluate(()=>S.st.d.win!=null))break;if(!await wait(h,()=>S.st.d.win!=null||S.st.d.ph==='draw'&&RLWU.can,40000))break;for(const p of [h,g])if(await wait(p,()=>S.st.d.win!=null||RLWU.can,9000))await p.evaluate(()=>{if(S.st.d.win==null){app.querySelector('[data-ga=auto]').click();app.querySelector('[data-ga=go]').click();}});await L.sleep(1500);}
const e=await h.evaluate(()=>({win:S.st.d.win,pts:S.st.d.pts}));ok(e.win!=null&&e.pts[e.win]===3,'three rounds win the game',e);for(const p of P)ok(!p.pageErrors.length,'no page errors '+p.label,p.pageErrors);}catch(e){ok(false,'ERR',String(e.stack).slice(0,400));}finally{await b.close();srv.kill();}console.log(bad_?'RAIL FAILURES '+bad_:'RAIL OK');process.exit(bad_?1:0);})();
