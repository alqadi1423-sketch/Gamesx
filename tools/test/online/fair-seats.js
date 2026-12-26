// Usage: node tools/test/online/fair-seats.js <port>
//   «بدون أفضلية» (design.md «قواعد الغرفة»): no seat number and no place in a list decides anything. On one page with the
//   games loaded, checks the rules that used to favour seat 0 (mostly the room's host) or the lower seat:
//     the first game of a choice starts with a random seat; seatRot games move the players round the seats every round
//     (partners stay partners); equal slap times (k_snap) go to a random seat; two hiders on one place (hide) the same;
//     equal hands when everyone is out (c_scat) and teams level on points (gs_*) share the win; a phone time under the
//     human floor counts as the floor (speed games); the potato's fuse burns in the holder's own time (p_potato); equal
//     right guesses share the first place («ارسم وخمّن», «تمثيل صامت»); a dead heat in r_dhow shares the win.
//   Ends with FAIR-SEATS OK or FAIR-SEATS FAILURES n.
const L = require('./lib');
const port = +process.argv[2];
(async () => {
  const srv = await L.startServer(port); const b = await L.newBrowser(); let fails = [];
  try {
    const p = await L.newPlayer(b, port, 'A', 'A');
    await p.waitForFunction(() => typeof GREADY !== 'undefined' && GREADY, null, { timeout: 20000 });
    fails = await p.evaluate(() => {
      const F = []; const ok = (c, m, ...x) => { if (!c) F.push(m + ' ' + x.map(v => typeof v === 'string' ? v : JSON.stringify(v)).join(' ')); };
      S.mode = 'local'; S.bots = {}; S.localN = 4; S.localNames = ['أ', 'ب', 'ج', 'د']; S.st = { ...S.st, cfg: { ...CFG0 } };
      const cnt = (a, n) => { const c = Array(n).fill(0); a.forEach(x => c[x]++); return c; };
      // 1. the first game of a choice: a random starter (it was always seat 0)
      { const st = []; for (let t = 0; t < 400; t++) { setGame('c4'); st.push(S.st.d.st); } const c = cnt(st, 4); ok(c.every(x => x > 60), 'setGame: random first starter', c); }
      // 2. seatRot: every player opens in turn, and partners stay partners
      { S.localN = 2; const w = []; for (let st = 0; st < 6; st++) { const d = newD('chess', st, [0, 1]); w.push(d.pl[0]); ok(d.turn === 0, 'chess: white (seat 0) opens'); }
        ok(w.join('') === '010101', 'chess: white goes round the players', w.join(''));
        const s0 = []; for (let st = 0; st < 8; st++) { const d = newD('c_tarneeb', st, [0, 1, 2, 3]); s0.push(d.pl[0]);
          const pair = [d.pl.indexOf(0), d.pl.indexOf(2)]; ok(Math.abs(pair[0] - pair[1]) === 2, 'tarneeb: partners sit opposite', d.pl); }
        ok(s0.join('') === '01230123', 'tarneeb: seat 0 goes round the players', s0.join(''));
        const d1 = newD('c4', 3, [0, 1, 2, 3]); ok(d1.pl.join('') === '0123' && d1.turn === 3, 'a game without seatRot keeps the seats and moves the starter'); }
      // 3. k_snap: two right slaps in the very same time: a random one takes the piles
      { S.localN = 3; const won = [0, 0, 0]; for (let t = 0; t < 300; t++) { let d = newD('k_snap', 0, [0, 1, 2]);
          d = { ...d, ph: 'slap', up: ['5h', '5s', '9c'], sk: ['2h3h', '2s3s', '2c3c'] }; const x = GAMES.k_snap.resolve(d, [{ ms: 300 }, { ms: 300 }, null]); won[x.lw]++; }
        ok(won[0] > 100 && won[1] > 100 && won[2] === 0, 'k_snap: an equal slap goes to a random seat', won);
        let d = newD('k_snap', 0, [0, 1, 2]); d = { ...d, ph: 'slap', up: ['5h', '5s', '9c'], sk: ['2h', '2s', '2c'] };
        ok(GAMES.k_snap.resolve(d, [{ ms: 260 }, { ms: 250 }, null]).lw === 1, 'k_snap: the smaller time takes it');
        // 5 and 100 ms are both under the floor of 120: equal, so either may take it; 125 is over it and loses to 5
        const w = [0, 0]; for (let t = 0; t < 200; t++) w[GAMES.k_snap.resolve(d, [{ ms: 5 }, { ms: 100 }, null]).lw]++;
        ok(w[0] > 60 && w[1] > 60 && GAMES.k_snap.resolve(d, [{ ms: 5 }, { ms: 125 }, null]).lw === 0, 'k_snap: a time under the floor counts as the floor', w); }
      // 4. speed games: a claimed time under the human floor counts as the floor, and a tie has no fastest
      { S.localN = 2; const d = newD('react', 0, [0, 1]); const x = GAMES.react.resolve(d, [{ ok: true, ms: 3 }, { ok: true, ms: 60 }]);
        ok(!/الأسرع/.test(x.res) && x.pts[0] === x.pts[1], 'speed: 3 ms and 60 ms both count as the floor, no fastest', x.res, x.pts); }
      // 5. hide: two hiders on one place: a random one gets it
      { S.localN = 3; const got = [0, 0, 0]; for (let t = 0; t < 300; t++) { let d = newD('hide', 0, [0, 1, 2]); const sk = d.sk; const hs = [0, 1, 2].filter(s => s !== sk);
          const picks = [null, null, null]; hs.forEach(s => picks[s] = 7); const x = hdPlace({ ...d, at: d.at.map(() => -1) }, picks); hs.forEach(s => { if (x.at[s] === 7) got[s]++; }); }
        const hs = got.filter(x => x > 0); ok(hs.length === 2 && hs.every(x => x > 90), 'hide: one place, two hiders: a random one gets it', got); }
      // 6. c_scat: everyone out at once with equal hands: they share the win
      { S.localN = 2; let d = newD('c_scat', 0, [0, 1]); d = { ...d, lives: [1, 1], hands: ['KhQh9h', 'KsQs9s'], kn: -1 };
        const x = c2scShow(d, -1); ok(x.win != null && Array.isArray(x.wins) && x.wins.length === 2, 'c_scat: equal hands share the win', x.win, x.wins); }
      // 7. p_potato: the fuse burns in the holder's own time, and what is left goes on
      { const d = { ph: 'play', gid: 'g', rb: 1, pc: 3, win: null, tt: 1000, fz: 6000 }; const k = p2PotKey(d);
        ok(FAIR.as(4600, () => p2PotFuse(d, 6400)) === 6400 + (6000 - 1000 - 4600), 'potato: passed in time by his own clock (reached the host after the fuse): the rest of the fuse goes on');
        ok(FAIR.as(5200, () => p2PotFuse(d, 6400)) === null, 'potato: held past the fuse by his own clock');
        ok(FAIR.as(100, () => p2PotFuse(d, 7400)) === null, 'potato: no more than NET of network time');
        ok(FAIR.as(null, () => p2PotFuse(d, 3000)) === 6000 && k, 'potato: the host\'s own pass leaves the fuse as it was'); }
      // 8. typed guesses: the window is ranked by counted time; equal time and arrival share the first place
      { const base = { gid: 'g', k: 0, wn: 1, w: 3, ac: 3, pts: [0, 0, 0, 0], got: [], used: [], feed: [], t0: Date.now(), out: '0000', pl: [0, 1, 2, 3], win: null };
        let x = p2GtSettle({ ...base, fq: [{ s: 0, r: 500, a: 10 }, { s: 2, r: 300, a: 50 }] }); ok(x.got[0][1] === 2 && x.pts[2] === 1 && x.pts[0] === 0 && x.pts[3] === 1, 'mime: the smaller time gets the word', x.got, x.pts);
        x = p2GtSettle({ ...base, fq: [{ s: 2, r: 300, a: 50 }, { s: 0, r: 300, a: 50 }] }); ok(x.pts[0] === 1 && x.pts[2] === 1 && x.pts[3] === 1, 'mime: a full tie scores both', x.got, x.pts);
        const tb = { gid: 'g', q: 0, t0: 1000, T: 80, wm: 100, pts: [0, 0, 0, 0], got: [], feed: [], out: '0000', pl: [0, 1, 2, 3] };
        let y = pFzSettle({ ...tb, fz: [{ s: 1, r: 900, a: 5 }, { s: 2, r: 700, a: 9 }] }); const P = Object.fromEntries(y.got);
        ok(y.got[0][0] === 2 && P[2] > P[1] && !y.fz, 'tele: the smaller time gets the +2', y.got);
        y = pFzSettle({ ...tb, fz: [{ s: 1, r: 700, a: 9 }, { s: 2, r: 700, a: 9 }] }); const Q = Object.fromEntries(y.got); ok(Q[1] === Q[2] && Q[1] >= 12, 'tele: a full tie gives both the +2', y.got);
        y = pFzSettle({ ...tb, got: [[0, 9]], fz: [{ s: 1, r: 700, a: 9 }] }); ok(Object.fromEntries(y.got)[1] < 12, 'tele: no +2 after the first', y.got); }
      // 9. guess games with teams level on points: the win is shared
      { const gid = Object.keys(GAMES).find(id => /^gs_/.test(id)); S.localN = 4; let d = newD(gid, 0, [0, 1, 2, 3]); d = { ...d, tm: [0, 1, 0, 1], pt: [2, 1, 1, 2] };
        const x = gsFinish(d, null); ok(Array.isArray(x.wins) && x.wins.length === 4, 'gs: teams level share the win', gid, x.win, x.wins); }
      // 10. r_dhow: two boats over the line at the very same point share the win
      { S.localN = 2; let d = newD('r_dhow', 0, [0, 1]); let x = null;
        for (let h = 0; h < 12 && !(x && x.win != null); h++) { const b = [50, DH_LY - 2, h, 0, 1]; x = GAMES.r_dhow.resolve({ ...d, bt: [b.slice(), b.slice()] }, [h * 1001 + 1000, h * 1001 + 1000]); }
        ok(x && x.win != null && Array.isArray(x.wins) && x.wins.length === 2, 'r_dhow: a dead heat shares the win', x && x.win, x && x.wins); }
      return F; });
  } catch (e) { fails.push('crash ' + e.stack); }
  finally { await b.close(); srv.kill(); }
  for (const f of fails) console.log('FAIL', f);
  console.log(fails.length ? `FAIR-SEATS FAILURES ${fails.length}` : 'FAIR-SEATS OK'); process.exit(fails.length ? 1 : 0);
})();
