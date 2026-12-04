// Usage: node tools/test/online/fair-chase.js <port> [trials=20] [lag=250]
//   The chase in «طاق طاق طاقية» (taqiya), online with 4 phones (fair.js, «بدون أفضلية»): the faster runner wins the chase,
//   not the room's host. Phone B has a slow line (every message it sends and gets waits <lag> ms more, a harness hook:
//   lib.js LAG). In each trial the host starts a chase (the walker 150 milli-laps ahead of the cap, 850 from the empty
//   place, a touch at 60), and each runner's phone runs at a set pace from the moment the chase showed on ITS screen:
//     slow-walker   B walks away at 500, the host chases at 440: B must reach the place (esc)
//     slow-chaser   B chases at 500, the host walks at 420: B must touch him (tag)
//     host-walker   the host walks at 500, B chases at 440: the host must reach the place (esc)
//     host-chaser   the host chases at 500, B walks at 440: the host must touch him (tag)
//     near-walker   C (normal line) walks at 480, the host chases at 455: C must reach the place (close paces)
//   With the old rule (positions as they reached the host) the host's runner was a whole round trip ahead: slow-walker,
//   slow-chaser went to the host every time (and a close pace on a normal line now and then). Ends with FAIR-CHASE OK or FAIR-CHASE FAILURES n.
const L = require('./lib');
const port = +process.argv[2]; const N = +(process.argv[3] || 20); const LAG = +(process.argv[4] || 250);
const fails = []; const fail = (...a) => { fails.push(a.join(' ')); console.log('FAIL', ...a); };
// run this page's runner at v milli-laps a second from when the chase first showed on it (polled every 2 ms); the page's own
// stream (tqStream) sends it to the host as a real finger would
const arm = (p, v) => p.evaluate(v => { window.__run = { v, k: null, t: 0, sent: 0 };
  const f = () => { const R = window.__run; if (!R) return; const d = S.st.d;
    if (d && d.ph === 'chase' && d.win == null) { const k = tqAK(d); if (R.k !== k) { R.k = k; R.t = performance.now(); }
      if (!S.tqRn || S.tqRn.k !== k) S.tqRn = { k, rn: 0, ts: 0, sent: 0, sp: 0 };
      S.tqRn.rn = R.v * (performance.now() - R.t) / 1000; }
    setTimeout(f, 2); }; f(); }, v);
const disarm = p => p.evaluate(() => { window.__run = null; });
(async () => {
  const srv = await L.startServer(port, { LAT_MIN: 10, LAT_MAX: 30 }); const b = await L.newBrowser(); const sum = {};
  try {
    const A = await L.newPlayer(b, port, 'Host', 'A'); const code = await L.createRoom(A); const P = [A];
    for (let i = 1; i < 4; i++) { const p = await L.newPlayer(b, port, 'P' + i, String.fromCharCode(65 + i), { lag: i === 1 }); await L.joinRoom(p, code); P.push(p); }
    await L.sleep(1200);
    await L.pickGame(A, 'taqiya'); await L.sleep(1000);
    { let same = false; for (let w = 0; w < 80 && !same; w++) { const k = []; for (const p of P) k.push(await p.evaluate(() => S.st.g + ':' + (S.st.d && S.st.d.gid)));
        same = k.every(x => x === k[0] && x.startsWith('taqiya:')); if (!same) await L.sleep(100); } if (!same) fail('the phones are not on the game'); }
    const seats = []; for (const p of P) seats.push(await p.evaluate(() => S.st.d.pl.indexOf(S.me)));
    await P[1].evaluate(l => { window.__lag = l; }, LAG);
    // [name, walker page, its pace, chaser page, its pace, the result wanted]
    const kinds = [['slow-walker', 1, 500, 0, 440, 'esc'], ['slow-chaser', 0, 420, 1, 500, 'tag'], ['host-walker', 0, 500, 1, 440, 'esc'],
      ['host-chaser', 1, 440, 0, 500, 'tag'], ['near-walker', 2, 480, 0, 455, 'esc']];
    for (const [name, wp, wv, cp, cv, want] of kinds) { sum[name] = { ok: 0, n: 0 };
      for (let t = 0; t < N; t++) {
        for (const p of P) await disarm(p);
        await arm(P[wp], wv); await arm(P[cp], cv);
        // the host starts a chase: the walker 150 ahead of the cap dropped behind the chaser, who has just turned round
        const rk = await A.evaluate(({ W, C }) => { const d = S.st.d, now = Date.now();
          const cr = d.pl.map((_, s) => s).filter(s => s !== W); let x = tqRound({ ...d, cr, end: now + 600000, rn: d.rn + 1 }, W, 0, now);
          const c0 = tqTh(x, C) + 2000; x = { ...x, w0: c0 - 100, wp: c0 + 150, dp: { s: C, p: c0 }, lk: x.lk.map(() => 0) }; x = tqLook(x, C, now);
          if (x.ph !== 'chase') return null; tqPush(x); return x.rk; }, { W: seats[wp], C: seats[cp] });
        sum[name].n++;
        if (rk == null) { fail(name, t, 'the chase did not start'); continue; }
        let r = null; for (let w = 0; w < 60 && !r; w++) { await L.sleep(100); r = await A.evaluate(rk => { const d = S.st.d; return d.rk === rk && d.ph === 'res' && d.rs ? { o: d.rs.o, T: d.ch.T, w: d.ch.w, cc: d.ch.cc, pw: d.ch.pw, pc: d.ch.pc } : null; }, rk); }
        if (!r) { fail(name, t, 'the chase did not end'); continue; }
        if (r.o === want) sum[name].ok++; else fail(name, t, 'got', r.o, 'wanted', want, JSON.stringify(r));
      }
      console.log(name.padEnd(14), `${sum[name].ok}/${sum[name].n} right`);
    }
    for (const p of P) await disarm(p);
    for (const p of P) if (p.pageErrors.length) fail(p.label, 'page errors', p.pageErrors.slice(0, 3).join(' | '));
  } catch (e) { fail('crash', e.stack); }
  finally { await b.close(); srv.kill(); }
  console.log(fails.length ? `FAIR-CHASE FAILURES ${fails.length}` : 'FAIR-CHASE OK'); process.exit(fails.length ? 1 : 0);
})();
