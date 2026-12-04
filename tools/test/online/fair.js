// Usage: node tools/test/online/fair.js <port> [trials=20] [lag=250]
//   «تحدي الخلية» online with 4 phones: the fastest press of «أعرفها!» answers, not the room's host (fair.js). Phone B has a
//   slow line (every message it sends and gets waits <lag> ms more, a harness hook: lib.js LAG). In each trial the question
//   opens and two phones press, each a set time after the question showed on its own screen:
//     slow-wins  B presses after 300 ms, the host after 550 ms: B must answer (its press reaches the host after the host's)
//     host-wins  the host presses after 300 ms, B after 550 ms: the host must answer
//     both-slow  B (slow) after 350 ms, C (normal line) after 600 ms: B must answer
//     near-wins  C (normal line) after 400 ms, the host after 480 ms: C must answer (the owner's case: close presses)
//     host-near  the host after 400 ms, C after 480 ms: the host must answer
//   Prints each kind's score and the gap between reported and seen times, and ends with FAIR OK or FAIR FAILURES n.
const L = require('./lib');
const port = +process.argv[2]; const N = +(process.argv[3] || 20); const LAG = +(process.argv[4] || 250);
const fails = []; const fail = (...a) => { fails.push(a.join(' ')); console.log('FAIL', ...a); };
// press «أعرفها!» on this page `ms` after the question first showed on it (FAIR.since on its own screen), once per question
const arm = (p, ms) => p.evaluate(ms => { const k0 = GAMES.q_cell.fair(dView()); window.__armed = { ms, done: null, old: k0 };
  const f = () => { const a = window.__armed; if (!a || a.done) return; const d = dView(); const k = d && GAMES.q_cell.fair(d);
    if (k && k !== a.old) { const x = FAIR.since(k); if (x != null && x >= a.ms) { const b = app.querySelector('[data-ga="bz"]'); if (b) { a.done = x; b.click(); return; } } }
    setTimeout(f, 2); }; f(); }, ms);
const disarm = p => p.evaluate(() => { window.__armed = null; });
(async () => {
  const srv = await L.startServer(port, { LAT_MIN: 10, LAT_MAX: 30 }); const b = await L.newBrowser(); const sum = {};
  try {
    const A = await L.newPlayer(b, port, 'Host', 'A'); const code = await L.createRoom(A); const P = [A];
    for (let i = 1; i < 4; i++) { const p = await L.newPlayer(b, port, 'P' + i, String.fromCharCode(65 + i), { lag: i === 1 }); await L.joinRoom(p, code); P.push(p); }
    await L.sleep(1200); await L.pickGame(A, 'q_cell'); await L.sleep(800);
    await A.evaluate(() => { act(QC.begin(S.st.d, Math.random)); });
    if (!(await L.converge(P, 8000)).ok) fail('no converge at start');
    await P[1].evaluate(l => { window.__lag = l; }, LAG);
    const seatOf = p => p.evaluate(() => S.st.d.pl.indexOf(S.me));
    const seats = []; for (const p of P) seats.push(await seatOf(p));
    // [name, [[page, ms after the question showed]...], page that must answer, presses that must be in the window (0: any)]
    const kinds = [['slow-wins', [[1, 300], [0, 550]], 1, 2], ['host-wins', [[0, 300], [1, 550]], 0, 0], ['both-slow', [[1, 350], [2, 600]], 1, 2],
      ['near-wins', [[2, 400], [0, 480]], 2, 2], ['host-near', [[0, 400], [2, 480]], 0, 2]];
    for (const [name, taps, want, inW] of kinds) { sum[name] = { won: 0, n: 0, gaps: [] };
      for (let t = 0; t < N; t++) {
        // back to picking: let the open question run out on the host's clocks
        await A.evaluate(() => { for (let k = 0; k < 4 && S.st.d.ph !== 'pick' && S.st.d.win == null; k++) { const d = S.st.d;
          if (d.ph === 'rend') act(QC.next(d, Math.random)); else if (d.q) act(QC.tick(d, Math.random, Math.max(d.q.dl || 0, d.q.bw || 0, Date.now()) + 1)); } });
        await L.sleep(300 + LAG * 2);
        for (const p of P) await disarm(p);
        for (const [pi, ms] of taps) await arm(P[pi], ms);
        // the picking side picks a free cell (on the host: it is not what is tested)
        const opened = await A.evaluate(() => { const d = S.st.d; if (d.ph !== 'pick' || d.win != null) return false; const c = [...d.o].findIndex(x => x === '.');
          if (c < 0) return false; act(QC.choose(d, QC.seatOf(d, d.sd), c, Math.random, Date.now())); return S.st.d.ph === 'q'; });
        if (!opened) { fail(name, t, 'question did not open'); continue; }
        let r = null; for (let w = 0; w < 60 && !r; w++) { await L.sleep(100); r = await A.evaluate(() => S.st.d.ph === 'ans' && S.st.d.q ? { by: S.st.d.q.by, bz: S.st.d.q.bz } : null); }
        const did = []; for (const [pi] of taps) did.push(await P[pi].evaluate(() => window.__armed && window.__armed.done));
        sum[name].n++;
        if (!r) { fail(name, t, 'nobody got the turn'); continue; }
        const wantSeat = seats[want]; if (r.by === wantSeat) sum[name].won++; else fail(name, t, 'answered by seat', r.by, 'wanted', wantSeat, JSON.stringify(r.bz), 'pressed at', did.join(','));
        if (inW && r.bz.length !== inW) fail(name, t, 'presses in the window', r.bz.length, JSON.stringify(r.bz));
        // how much later the press reached the host than the press itself (what the old rule gave the host as a head start)
        const ar = Object.fromEntries(r.bz.map(e => [e.s, e]));const e0 = ar[seats[taps[0][0]]], e1 = ar[seats[taps[1][0]]];
        if (e0 && e1) sum[name].gaps.push((e0.a - e1.a));
      }
      for (const p of P) await disarm(p);
      const g = sum[name].gaps; console.log(name.padEnd(10), `${sum[name].won}/${sum[name].n} right`, g.length ? `arrival of the first tapper minus the second: min ${Math.min(...g)} max ${Math.max(...g)} ms` : '');
    }
    for (const p of P) if (p.pageErrors.length) fail(p.label, 'page errors', p.pageErrors.slice(0, 3).join(' | '));
  } catch (e) { fail('crash', e.stack); }
  finally { await b.close(); srv.kill(); }
  console.log(fails.length ? `FAIR FAILURES ${fails.length}` : 'FAIR OK'); process.exit(fails.length ? 1 : 0);
})();
