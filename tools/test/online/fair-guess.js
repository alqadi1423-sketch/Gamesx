// Usage: node tools/test/online/fair-guess.js <port> [trials=20] [lag=250] [games=tele,p_mime,p_forbid]
//   The race to a word, online with 5 phones (fair.js, «بدون أفضلية»): the fastest right typed guess scores first, not the
//   room's host and not the lower seat. Phone B has a slow line (every message it sends and gets waits <lag> ms more, a
//   harness hook: lib.js LAG). Phone D draws / acts (and in «الكلمات الممنوعة» E is the judge), the others guess. In each
//   trial the host puts up a new word and two phones type the right word, each a set time after it showed on its own screen:
//     slow-wins  B after 300 ms, the host after 550 ms: B must score first (its guess reaches the host after the host's)
//     host-wins  the host after 300 ms, B after 550 ms: the host must score first
//     near-wins  C (normal line) after 400 ms, the host after 480 ms: C must score first (close guesses)
//     host-near  the host after 400 ms, C after 480 ms: the host must score first
//     tight      C after 300 ms, the host (seat 0) after 340 ms: C must score first (40 ms apart, both reach the host in time)
//   «ارسم وخمّن»: the first gets the +2 (more points); «تمثيل صامت» and «الكلمات الممنوعة»: only the first scores the word.
//   In slow-wins, near-wins, host-near and tight both guesses must be in the window. Ends with FAIR-GUESS OK or FAIR-GUESS FAILURES n.
const L = require('./lib');
const port = +process.argv[2]; const N = +(process.argv[3] || 20); const LAG = +(process.argv[4] || 250);
const GAMESL = (process.argv[5] || 'tele,p_mime,p_forbid').split(',').filter(Boolean);
const fails = []; const fail = (...a) => { fails.push(a.join(' ')); console.log('FAIL', ...a); };
// type `word` and send it on this page `ms` after the word (drawing) first showed on it, once per word. The page's own
// clock times it here (the word's key, polled every 2 ms), so the old rule can be run against the same test
const wkey = () => { const d = dView(); if (!d || d.win != null) return null; return S.st.g === 'tele' ? (d.ph === 'draw' ? `${d.gid}:${d.q}:${d.t0}` : null) : (d.ph === 'act' ? `${d.gid}:${d.k}:${d.wn}` : null); };
const arm = (p, ms, word) => p.evaluate(({ ms, word, wk }) => { const key = eval(wk); window.__armed = { ms, done: null, old: key(), k: null, t: 0 };
  const box = S.st.g === 'tele' ? 'pg' : 'p2g';
  const f = () => { const a = window.__armed; if (!a || a.done != null) return; const k = key();
    if (k && k !== a.old) { if (a.k !== k) { a.k = k; a.t = performance.now(); } const x = performance.now() - a.t;
      if (x >= a.ms) { const b = app.querySelector('[data-ga="send"]'); if (b) { S.draft[box] = word; a.done = Math.round(x); b.click(); return; } } }
    setTimeout(f, 2); }; f(); }, { ms, word, wk: wkey.toString() });
const disarm = p => p.evaluate(() => { window.__armed = null; });
(async () => {
  const srv = await L.startServer(port, { LAT_MIN: 10, LAT_MAX: 30 }); const b = await L.newBrowser(); const sum = {};
  try {
    const A = await L.newPlayer(b, port, 'Host', 'A'); const code = await L.createRoom(A); const P = [A];
    for (let i = 1; i < 5; i++) { const p = await L.newPlayer(b, port, 'P' + i, String.fromCharCode(65 + i), { lag: i === 1 }); await L.joinRoom(p, code); P.push(p); }
    await L.sleep(1200);
    for (const g of GAMESL) {
      await P[1].evaluate(() => { window.__lag = 0; });
      await L.pickGame(A, g); await L.sleep(800);
      // (each phone sees its own masked view: the same game and round is enough)
      { let same = false; for (let w = 0; w < 80 && !same; w++) { const k = []; for (const p of P) k.push(await p.evaluate(() => S.st.g + ':' + (S.st.d && S.st.d.gid)));
          same = k.every(x => x === k[0] && x.startsWith(g + ':')); if (!same) await L.sleep(100); } if (!same) fail(g, 'the phones are not on the game'); }
      const seats = []; for (const p of P) seats.push(await p.evaluate(() => S.st.d.pl.indexOf(S.me)));
      // the host records every window it settles (who was in it) before scoring it
      await A.evaluate(() => { window.__win = [];
        if (typeof pFzSettle === 'function' && !pFzSettle.__w) { const o = pFzSettle; pFzSettle = function (d) { if (d.fz && d.fz.length) window.__win.push(d.fz); return o(d); }; pFzSettle.__w = 1; }
        if (typeof p2GtSettle === 'function' && !p2GtSettle.__w) { const o = p2GtSettle; p2GtSettle = function (d) { if (d.fq && d.fq.length) window.__win.push(d.fq); return o(d); }; p2GtSettle.__w = 1; } });
      await P[1].evaluate(l => { window.__lag = l; }, LAG);
      // [name, [[page, ms after the word showed]...], page that must score first, guesses that must be in the window (0: any)]
      const kinds = [['slow-wins', [[1, 300], [0, 550]], 1, 2], ['host-wins', [[0, 300], [1, 550]], 0, 0], ['near-wins', [[2, 400], [0, 480]], 2, 2],
        ['host-near', [[0, 400], [2, 480]], 0, 2], ['tight', [[2, 300], [0, 340]], 2, 2]];
      for (const [name, taps, want, inW] of kinds) { const key = g + ' ' + name; sum[key] = { won: 0, n: 0 };
        for (let t = 0; t < N; t++) {
          for (const p of P) await disarm(p);
          // a new word: D draws / acts (in «الكلمات الممنوعة» E, the next seat, is the judge); the word is chosen here
          const word = await A.evaluate(({ g, ac }) => { const d = S.st.d; const now = Date.now();
            if (g === 'tele') { let wi; do { wi = Math.floor(Math.random() * PW.length); } while (PW[wi].w.includes(' ')); window.__next = wi; return PW[wi].w; }
            let wi; do { wi = Math.floor(Math.random() * P2W.length); } while (P2W[wi].w.includes(' ')); window.__next = wi; return P2W[wi].w; }, { g, ac: seats[3] });
          for (const [pi, ms] of taps) await arm(P[pi], ms, word);
          const ok = await A.evaluate(({ g, ac }) => { const d = S.st.d, now = Date.now(), wi = window.__next; window.__win = [];
            if (g === 'tele') { window.__tq = (window.__tq || 0) + 1; const q = ((ac - d.st) % d.pl.length + d.pl.length) % d.pl.length + d.pl.length * window.__tq; let x = pStart({ ...d, q, ph: 'pick', got: [], feed: [], gn: {}, hl: [] }, wi); delete x.bt; act(x); return S.st.d.ph === 'draw' && pDrawer(S.st.d) === ac; }
            let x = { ...d, ac, turn: ac, ph: 'act', t0: now, got: [], feed: [], last: '' }; x = p2GtWord(x, now); x = { ...x, w: wi }; delete x.bt; act(x);
            return S.st.d.ph === 'act' && S.st.d.ac === ac; }, { g, ac: seats[3] });
          if (!ok) { fail(key, t, 'the word did not start'); continue; }
          // the result: who scored the word first
          let r = null; for (let w = 0; w < 40 && !r; w++) { await L.sleep(100); r = await A.evaluate(g => { const d = S.st.d;
            if (g === 'tele') return d.got.length >= 2 ? { first: d.got.reduce((a, b) => b[1] > a[1] ? b : a)[0], got: d.got, win: window.__win } : null;
            const l = d.got[d.got.length - 1]; return l && l[0] === window.__next ? { first: l[1], also: l.slice(2), got: d.got, win: window.__win } : null; }, g); }
          const did = []; for (const [pi] of taps) did.push(await P[pi].evaluate(() => window.__armed && window.__armed.done));
          sum[key].n++;
          if (!r) { fail(key, t, 'nobody scored', 'typed at', did.join(',')); continue; }
          if (r.first === seats[want] && !(r.also && r.also.length)) sum[key].won++; else fail(key, t, 'first was seat', r.first, 'wanted', seats[want], JSON.stringify(r.got), JSON.stringify(r.win), 'typed at', did.join(','));
          if (!r.win.length || inW && r.win[0].length !== inW) fail(key, t, 'guesses in the window', JSON.stringify(r.win));
          // «ارسم وخمّن»: both got it, the first with the +2
          if (g === 'tele') { const pts = Object.fromEntries(r.got); if (!(pts[seats[taps[0][0]]] > pts[seats[taps[1][0]]])) fail(key, t, 'the first did not get more', JSON.stringify(r.got)); }
        }
        console.log(key.padEnd(20), `${sum[key].won}/${sum[key].n} right`);
      }
      for (const p of P) await disarm(p);
    }
    for (const p of P) if (p.pageErrors.length) fail(p.label, 'page errors', p.pageErrors.slice(0, 3).join(' | '));
  } catch (e) { fail('crash', e.stack); }
  finally { await b.close(); srv.kill(); }
  console.log(fails.length ? `FAIR-GUESS FAILURES ${fails.length}` : 'FAIR-GUESS OK'); process.exit(fails.length ? 1 : 0);
})();
