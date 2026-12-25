// Usage: node tools/test/online/limits.js [port=18961]
//   Player limits (docs/players.md): a game opens only with a number of players it takes (minP / maxP / nP in its definition).
//   Checks the tiles (dimmed, with the game's number), the refusal on the room's phone and on a guest's, the room's phone refusing
//   a guest's request sent past its own check, a new round after the room's number changed, and the same at one phone.
//   Ends with LIMITS OK or LIMITS FAILURES n. Starts its own relay.mjs on <port>.
const L = require('./lib');
const port = +process.argv[2] || 18961;
const fails = []; const ok = (c, what, ...a) => { if (c) console.log('ok', what); else { fails.push(what); console.log('FAIL', what, ...a); } };
(async () => {
  const srv = await L.startServer(port); const b = await L.newBrowser();
  try {
    const A = await L.newPlayer(b, port, 'Ali', 'A'); const code = await L.createRoom(A); const P = [A];
    const join = async () => { const p = await L.newPlayer(b, port, 'P' + P.length, String.fromCharCode(65 + P.length)); await L.joinRoom(p, code); P.push(p); await L.sleep(900); };
    const g = () => A.evaluate(() => S.st.g), gid = () => A.evaluate(() => S.st.d && S.st.d.gid);
    const pick = async (p, x) => { await L.pickGame(p, x); await L.sleep(900); return g(); };
    const end = async () => { await A.evaluate(() => act({ ...S.st.d, win: 0 })); await L.sleep(700); };
    await join(); await join();
    ok(await A.evaluate(() => players().length) === 3, 'a room of three');
    // 1. the tiles: a game that does not take three is dimmed, and every limited game shows its number
    const t = await A.evaluate(() => { S.modal = null; render(); const o = {};
      for (const k of ['chess', 'baloot', 'c_kout', 'c_hearts', 'ttt', 'hand', 'bara', 'uno']) { const e = app.querySelector(`[data-k="t-${k}"]`); o[k] = e ? [e.classList.contains('dim'), (e.querySelector('.minb') || {}).textContent || ''] : null; } return o; });
    const want = { chess: [true, '2'], baloot: [true, '4'], c_kout: [true, '4/6'], c_hearts: [false, '3–5'], ttt: [false, '2–4'], hand: [false, '2–6'], bara: [false, '3+'], uno: [false, ''] };
    for (const k in want) ok(JSON.stringify(t[k]) === JSON.stringify(want[k]), 'tile ' + k + ' with three', JSON.stringify(t[k]));
    // 2. the room's phone: a game outside its number does not open
    for (const x of ['chess', 'baloot', 'c_kout']) ok(await pick(A, x) == null, x + ' does not open with three');
    // 3. a guest who may pick: refused on its own phone, and by the room's phone when the request is sent past that check
    await A.evaluate(() => setCfg({ pick: 'all' })); await L.sleep(800);
    ok(await pick(P[1], 'chess') == null, 'a guest cannot open chess with three');
    await P[1].evaluate(() => queueIntent({ t: 'game', g: 'baloot' })); await L.sleep(1200);
    ok(await g() == null, 'the room refuses a guest request for baloot with three');
    // 4. a game that takes three opens
    ok(await pick(A, 'c_hearts') === 'c_hearts', 'hearts opens with three'); await end();
    // 5. four: baloot opens; then a fifth comes in and a new round of it is refused, from the room's phone and from a guest
    await join();
    ok(await pick(A, 'baloot') === 'baloot', 'baloot opens with four'); await end();
    await join(); const g0 = await gid();
    await A.evaluate(() => newRound()); await L.sleep(800);
    ok(await gid() === g0, 'no new round of baloot with five');
    await P[1].evaluate(() => queueIntent({ t: 'new' })); await L.sleep(1200);
    ok(await gid() === g0, 'the room refuses a guest request for a new round with five');
    ok(await pick(A, 'uno') === 'uno', 'a game for any number opens with five');
    for (const p of P) { const e = await p.evaluate(() => (window.__errs || []).map(x => x.msg || String(x))); ok(!e.length && !p.pageErrors.length, 'no page errors ' + p.label, JSON.stringify(e).slice(0, 300), String(p.pageErrors).slice(0, 300)); }
    // 6. one phone: the same rule with the table's number
    const Z = await L.newPlayer(b, port, 'Zed', 'Z'); await Z.click('[data-a=local]'); await L.sleep(300);
    const lg = async x => { await Z.locator(`[data-a=pick][data-g="${x}"]`).click(); await L.sleep(300); return Z.evaluate(() => S.st.g); };
    ok(await lg('baloot') == null, 'one phone: baloot does not open with two');
    ok(await lg('chess') === 'chess', 'one phone: chess opens with two');
  } catch (e) { ok(false, 'ERR', String(e.stack || e).slice(0, 500)); } finally { await b.close(); srv.kill(); }
  console.log(fails.length ? 'LIMITS FAILURES ' + fails.length : 'LIMITS OK');
  process.exit(fails.length ? 1 : 0);
})();
