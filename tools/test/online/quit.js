// Usage: node tools/test/online/quit.js <port>
//   A round in play is left only by withdrawing: the back arrow and the phone's back button ask first, on one phone and online.
//   Nobody is trapped: a finished round, someone already out and a phone that lost the room leave freely. Whoever withdrew is
//   back for the next round. Ends with QUIT OK or QUIT FAILURES n. SHOT=<dir> keeps pictures of the two sheets.
const L = require('./lib'); const port = +process.argv[2] || 18964, SHOT = process.env.SHOT;
const fails = []; const ok = (c, what, ...a) => { if (c) console.log('ok', what); else { fails.push(what); console.log('FAIL', what, ...a); } };
const at = p => p.evaluate(() => ({ mode: S.mode, g: S.st.g, browse: !!S.browse, modal: S.modal, win: S.st.d ? S.st.d.win : null, out: S.st.d && S.st.d.out, seat: S.st.d && S.me != null ? S.st.d.pl.indexOf(S.me) : -1 }));
const inPlay = s => s.g && !s.browse && s.win == null; const until = (p, f, a) => p.waitForFunction(f, a, { timeout: 12000 }).then(() => true, () => false);
const arrow = p => p.click('.top .ib[data-a=grid], .top .ib[data-a=browse], .top .ib[data-a=leave]');
(async () => { const srv = await L.startServer(port, {}); const b = await L.newBrowser();
  try { const [h, g, k] = await Promise.all(['H', 'G', 'K'].map(n => L.newPlayer(b, port, n))); let s;
    const local = (n, bots) => h.evaluate(([n, bots]) => { S.modal = null; S.mode = 'local'; S.me = null; S.localN = n; S.bots = bots; S.browse = false; S.st = { g: null, s: 0, d: null, sc: Array(MAXP).fill(0), cfg: { ...CFG0 } }; setGame('pig'); }, [n, bots]);
    // one phone, two people
    await local(2, {}); await arrow(h); s = await at(h); ok(inPlay(s) && s.modal === 'ff', 'one phone: the arrow asks', JSON.stringify(s));
    await h.evaluate(() => backAction(null)); s = await at(h); ok(inPlay(s) && !s.modal, 'one phone: back closes the question, the game goes on');
    await h.evaluate(() => backAction(null)); await h.evaluate(() => backAction(null)); s = await at(h); ok(inPlay(s), 'one phone: back and back again does not leave');
    await local(3, {}); await arrow(h); if (SHOT) { await L.sleep(900); await h.screenshot({ path: SHOT + '/quit-local.png' }); }
    ok(await h.evaluate(() => document.querySelectorAll('[data-a=ffgo]').length) === 3, 'one phone: everyone has their own button');
    await h.click('[data-a=ffgo][data-i="1"]'); s = await at(h); ok(inPlay(s) && s.out === '010' && !s.modal, 'one phone: only that person is out, the others play on', JSON.stringify(s));
    await arrow(h); await h.click('[data-a=ffgo][data-i="0"]'); s = await at(h); ok(s.g && s.win === 2, 'one phone: the last one wins', JSON.stringify(s));
    // against bots
    await local(3, { 1: 2, 2: 2 }); await arrow(h); await h.click('[data-a=ffgo]'); s = await at(h); ok(!s.g, 'against bots: withdrawing opens the list', JSON.stringify(s));
    // a finished round leaves freely
    await local(2, {}); await h.evaluate(() => act({ ...S.st.d, win: 0 })); await h.evaluate(() => { S.showResult = false; render(); }); await arrow(h); s = await at(h); ok(!s.modal && !s.g, 'a finished round is left freely', JSON.stringify(s));
    await h.evaluate(() => { S.mode = null; S.st = { g: null, s: 0, d: null, sc: Array(MAXP).fill(0), cfg: { ...CFG0 } }; S.bots = {}; render(); });
    // online, three phones
    const code = await L.createRoom(h); await L.joinRoom(g, code); await L.joinRoom(k, code); await L.sleep(1200); await L.pickGame(h, 'pig'); for (const p of [g, k]) await until(p, () => S.st.g === 'pig' && S.st.d && S.st.d.pl.length === 3);
    await arrow(g); s = await at(g); ok(inPlay(s) && s.modal === 'ff', 'online guest: the arrow asks', JSON.stringify(s)); if (SHOT) await L.sleep(900), await g.screenshot({ path: SHOT + '/quit-online.png' });
    await g.click('[data-a=closemodal].btn'); s = await at(g); ok(inPlay(s) && !s.modal, 'online guest: «no» stays in the game');
    await arrow(g); await g.click('[data-a=ffgo]'); const seat = s.seat; ok(await until(h, i => S.st.d.out[i] === '1', seat), 'online guest: the seat is out for everyone');
    s = await at(g); ok(s.browse && s.mode === 'online', 'online guest: in the list, still in the room', JSON.stringify(s)); s = await at(h); ok(inPlay(s), 'the others play on');
    await until(g, i => S.st.d.out[i] === '1', seat); await arrow(g).catch(() => {}); s = await at(g); ok(!s.modal, 'someone already out is not asked again', JSON.stringify(s));
    if ((await at(g)).mode !== 'online') { await L.joinRoom(g, code); await L.sleep(800); }
    await arrow(h); s = await at(h); ok(inPlay(s) && s.modal === 'ff', 'online owner: the arrow asks too', JSON.stringify(s)); await h.click('[data-a=ffgo]'); ok(await until(k, () => S.st.d.win != null), 'the last one left wins');
    await h.evaluate(() => newRound()); ok(await until(g, () => S.st.d && S.st.d.win == null && !S.browse && S.st.d.pl.includes(S.me)), 'the next round brings back who withdrew', JSON.stringify(await at(g)));
    await k.evaluate(() => { S.offline = true; S.modal = null; render(); }); await k.evaluate(() => { const b = app.querySelector('.top .ib'); if (b) b.click(); }); s = await at(k); ok(s.modal !== 'ff', 'a phone that lost the room is not held', JSON.stringify(s));
    for (const p of [h, g, k]) ok(!p.pageErrors.length, 'no page errors ' + p.label, String(p.pageErrors).slice(0, 300));
  } catch (e) { ok(false, 'ERR', String(e.stack || e).slice(0, 500)); } finally { await b.close(); srv.kill(); }
  console.log(fails.length ? 'QUIT FAILURES ' + fails.length : 'QUIT OK'); process.exit(fails.length ? 1 : 0); })();
