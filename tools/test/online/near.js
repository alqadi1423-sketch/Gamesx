// Usage: node tools/test/online/near.js <port> [game,game,...] [players=3] [shots-dir]
//   Nearby rooms on plain Bluetooth (BtRoom) with no phones: every page gets a stand-in for the native plugin, and this
//   script is the air between them (rooms found by name, links, messages in order, cuts). It checks:
//     1. a room opens and the others find it in the list and join it;
//     2. each game plays to its end with bot moves and all phones agree;
//     3. a cut link comes back by the room's address even when the room can no longer be found (Android hid it);
//     4. «خلّ غرفتك تظهر» shows when the room's phone is hidden and goes away after a tap;
//     5. refusing Android's "let nearby devices see this phone" gives a clear line and no room;
//     6. a message bigger than the app ever sends is dropped (counted in bytes, so Arabic text too), the biggest one it does
//        send still gets round in pieces, and the room keeps working;
//     7. the room's phone keeps one unfinished message per phone: a second one replaces the first;
//     8. a flood from one phone is passed on up to the limit only (NEARROOM.RATE_MAX in RATE_MS), the room's phone stays up,
//        the other phones are still heard, and the flooding one too once its time is over.
//   It also counts the native messages: after each game it prints the most one phone sent in any 10 s (and the most the room's
//   phone sent to one phone, and the biggest one), and it fails when a phone in play comes within half of the limit of 8.
//   The busiest play: k_snap and tanks with 8 phones; with 2 phones a phone's turn comes so often that it reaches what
//   net.js lets it send at all (RATE_N, 100 in 10 s).
//   Prints NEAR OK or NEAR FAILURES n. With a shots dir it saves the screens of 4 and 5.
//   Phones other than the room's play secret games by random taps (as net.js asks), so a long game (hand) may not end in time.
const L = require('./lib');
const path = require('path');
const port = +process.argv[2]; const GAMES_ = (process.argv[3] || 'c4,uno,k_fives').split(','); const NP = +(process.argv[4] || 3); const SHOTS = process.argv[5];
const fails = []; const fail = (...a) => { fails.push(a.join(' ')); console.log('FAIL', ...a); };

// the native plugin's calls and events (BtRoomPlugin.java), answered by the air below
const FAKE = () => {
  const Lsn = {};
  window.__btin = (ev, o) => { for (const f of (Lsn[ev] || []).slice()) { try { f(o); } catch (e) { console.error(e); } } };
  const air = m => window.__air(m);
  const F = {
    status: async () => ({ sdk: 34, via: 'bt', gmsOk: true, loc: true, locNeeded: false, hasBt: true, bt: true, perm: true, visible: false }),
    ensure: async () => ({ granted: true }), settings: async () => {},
    addListener: async (ev, fn) => { (Lsn[ev] = Lsn[ev] || []).push(fn); return { remove: async () => { Lsn[ev] = (Lsn[ev] || []).filter(x => x !== fn); } }; },
    advertise: async ({ name }) => { if (window.__refuse) { const e = new Error('DISCOVERABLE_REFUSED'); throw e; } await air({ t: 'adv', name }); return { visible: true }; },
    stopAdvertising: async () => { await air({ t: 'unadv' }); },
    show: async () => { await air({ t: 'show' }); return { visible: true }; },
    visible: async () => ({ visible: true }),
    discover: async () => { await air({ t: 'disc' }); },
    stopDiscovery: async () => { await air({ t: 'undisc' }); },
    connect: async ({ id }) => { await air({ t: 'conn', to: id }); },
    send: async ({ ids, data }) => { await air({ t: 'send', ids: ids || [], data }); },
    disconnect: async ({ id }) => { await air({ t: 'drop', id }); },
    stop: async () => { await air({ t: 'stop' }); },
  };
  Capacitor.isNativePlatform = () => true;
  Capacitor.isPluginAvailable = n => n === 'BtRoom';
  Capacitor.Plugins.BtRoom = F;
  NEARROOM._p = null; NEARROOM.via = null;
};

const phones = []; const links = new Set();
// 6 to 8: a stranger is a phone that is not in the game, only an address the room's phone hears from (anyone nearby can open
// a link to a room). What it says carries a mark (zz), and the air notes every marked message a phone passes on
const MARK = '"zz":"', marks = [];
const fake = (tag, pad = '') => JSON.stringify({ t: 'p', p: { zz: tag + pad } });
const passed = (tag, q) => marks.filter(x => x[0] === phones[0].addr && x[1] === q.addr && x[2].includes(MARK + tag)).length;
// the phone hears these native messages from that address, in order, as fast as they come
const hear = (p, from, list) => { p.q = p.q.then(() => p.evaluate(([id, list]) => { for (const data of list) window.__btin('message', { id, data }); }, [from, list]).catch(() => {})); return p.q.then(() => L.sleep(250)); };
const key = (a, b) => [a, b].sort().join('|');
const byAddr = a => phones.find(p => p.addr === a);
// events reach each page in the order they were sent, like one Bluetooth link
const deliver = (p, ev, o) => { p.q = p.q.then(() => p.evaluate(([ev, o]) => window.__btin(ev, o), [ev, o]).catch(() => {})); };
const linked = p => [...links].filter(k => k.split('|').includes(p.addr)).map(k => byAddr(k.split('|').find(x => x !== p.addr))).filter(Boolean);
function cut(a, b) { if (!links.delete(key(a.addr, b.addr))) return; deliver(a, 'disconnected', { id: b.addr }); deliver(b, 'disconnected', { id: a.addr }); }
function onAir(p, m) {
  if (m.t === 'adv') { p.adv = m.name; p.hidden = false; for (const q of phones) if (q !== p && q.searching) deliver(q, 'found', { id: p.addr, name: p.adv }); }
  else if (m.t === 'unadv') { p.adv = null; for (const q of phones) if (q !== p && q.searching) deliver(q, 'lost', { id: p.addr }); }
  else if (m.t === 'show') { p.hidden = false; deliver(p, 'visible', { on: true }); if (p.adv) for (const q of phones) if (q !== p && q.searching) deliver(q, 'found', { id: p.addr, name: p.adv }); }
  else if (m.t === 'disc') { p.searching = true; for (const q of phones) if (q !== p && q.adv && !q.hidden) deliver(p, 'found', { id: q.addr, name: q.adv }); }
  else if (m.t === 'undisc') p.searching = false;
  else if (m.t === 'conn') { const q = byAddr(m.to); p.searching = false;
    // a hidden room still takes a link to its address (connectable, only not findable), as on Android
    if (q && q.adv && !p.block) { links.add(key(p.addr, q.addr)); setTimeout(() => { deliver(p, 'connected', { id: q.addr }); deliver(q, 'connected', { id: p.addr }); }, 40); }
    else setTimeout(() => deliver(p, 'failed', { id: m.to, code: -1, msg: 'CONNECT_FAILED no room' }), 300); }
  else if (m.t === 'send') { const to = m.ids.length ? m.ids.map(byAddr).filter(Boolean) : linked(p), now = Date.now();
    p.out.push(now); p.big = Math.max(p.big, Buffer.byteLength(m.data));
    for (const q of to) if (links.has(key(p.addr, q.addr))) { q.inn.push(now); if (m.data.includes(MARK)) marks.push([p.addr, q.addr, m.data]); deliver(q, 'message', { id: p.addr, data: m.data }); } }
  else if (m.t === 'drop') { const q = byAddr(m.id); if (q && links.delete(key(p.addr, q.addr))) deliver(q, 'disconnected', { id: p.addr }); }
  else if (m.t === 'stop') { p.adv = null; p.searching = false; for (const q of linked(p)) { links.delete(key(p.addr, q.addr)); deliver(q, 'disconnected', { id: p.addr }); } }
}

async function phone(b, name, i) {
  const p = await L.newPlayer(b, port, name, String.fromCharCode(65 + i));
  p.addr = 'AA:BB:CC:00:00:' + String(10 + i); p.q = Promise.resolve(); p.adv = null; p.searching = false; p.hidden = false;
  p.out = []; p.inn = []; p.big = 0;
  await p.exposeBinding('__air', (src, m) => onAir(p, m));
  await p.evaluate(`(${FAKE})()`); await p.evaluate(() => render());
  phones.push(p); return p;
}
const errs = p => p.evaluate(() => window.__errs.slice()).then(e => e.concat(p.pageErrors));
// the most native messages in any 10 s among these times (the air stamps every message a phone sends and gets)
const peak = ts => { let best = 0; for (let i = 0, j = 0; i < ts.length; i++) { while (ts[i] - ts[j] >= 10000) j++; best = Math.max(best, i - j + 1); } return best; };
const wait = (p, fn, arg, ms = 15000) => p.waitForFunction(fn, arg, { timeout: ms });

(async () => {
  const srv = await L.startServer(port); const b = await L.newBrowser();
  try {
    const A = await phone(b, 'Ali', 0); const P = [A];
    // 1. open a room, the others find it and come in
    await A.click('[data-a="near"]'); await wait(A, () => S.mode === 'near');
    await A.click('[data-a="ncreate"]'); await wait(A, () => S.mode === 'online' && S.via === 'near' && NEARROOM.hosting);
    await A.evaluate(() => { S.modal = null; render(); });
    for (let i = 1; i < NP; i++) { const p = await phone(b, 'P' + i, i); P.push(p);
      await p.click('[data-a="near"]'); await wait(p, () => app.querySelector('.nroom'));
      await p.click('.nroom'); await wait(p, () => S.mode === 'online' && S.via === 'near' && !S.pending && S.me != null); }
    const n = await A.evaluate(() => players().length); if (n !== NP) fail('join', 'host sees', n, 'players of', NP); else console.log('ok join', NP, 'phones');
    if (await P[1].evaluate(() => NEARROOM.via) !== 'bt') fail('via', 'not the Bluetooth plugin');

    // 2. games to their end with bot moves
    let busy = 0, flow = 0, big = 0;
    for (const g of GAMES_) {
      for (const p of P) { p.out = []; p.inn = []; p.big = 0; }
      await L.pickGame(A, g); await L.sleep(800);
      let moves = 0, idle = 0;
      for (let t = 0; t < 600 * NP && idle < 60; t++) {
        const win = await A.evaluate(() => !!(S.st.d && S.st.d.win != null)); if (win) break;
        // a phone that is not the room's cannot hand a whole move to the host in a secret game (net.js): it taps instead
        let moved = 0; for (const p of P) {
          const tap = p !== A && await p.evaluate(() => isSecretG(GAMES[S.st.g]));
          const r = tap ? (await L.canMove(p) === true ? await L.randomMove(p) : null) : await L.botMove(p).catch(e => 'ERR ' + e.message);
          if (r && !/^ERR/.test(r)) moved++; else if (r) fail(g, p.label, r); }
        moves += moved; idle = moved ? 0 : idle + 1; await L.sleep(moved ? 60 : 200);
      }
      const win = await A.evaluate(() => !!(S.st.d && S.st.d.win != null));
      const cv = await L.converge(P, 8000);
      if (!win) fail(g, 'no end after', moves, 'moves'); if (!cv.ok) fail(g, 'phones disagree', JSON.stringify(cv.st.map(x => [x.s, x.g, x.me])));
      const pk = Math.max(...P.slice(1).map(p => peak(p.out))), fl = Math.max(...P.slice(1).map(p => peak(p.inn))), bg = Math.max(...P.map(p => p.big));
      busy = Math.max(busy, pk); flow = Math.max(flow, fl); big = Math.max(big, bg);
      if (win && cv.ok) console.log('ok', g, moves, 'moves');
      console.log('   busiest phone', pk, 'messages in 10 s, the room phone', peak(A.out) + ', most to one phone', fl + ', biggest', bg, 'bytes');
    }
    const LIM = await A.evaluate(() => NEARROOM.LIM), RMAX = await A.evaluate(() => NEARROOM.RATE_MAX), RMS = await A.evaluate(() => NEARROOM.RATE_MS);
    if (!(RMAX > 0) || busy * 2 > RMAX) fail('rate', 'a phone sent', busy, 'messages in 10 s of play, too near the', RMAX, 'the room passes on');
    else console.log('ok busiest phone', busy, 'messages in 10 s, the room passes on', RMAX, '(most to one phone', flow + ', biggest', big, 'bytes)');

    // 3. a cut while the room cannot be found: back by its address
    const C = P[1]; A.hidden = true; deliver(A, 'visible', { on: false });
    cut(A, C);
    await wait(C, () => S.offline, null, 5000).catch(() => fail('cut', 'the phone did not notice the cut'));
    await wait(C, () => !S.offline && S.nr, null, 20000).then(() => console.log('ok back after a cut, room hidden')).catch(() => fail('cut', 'not back within 20 s'));
    // the same step, game and host on every phone (a secret game shows each phone its own view, so not the whole state)
    const agree = async () => { let cv = { ok: false }; for (let t = 0; t < 80 && !cv.ok; t++) { const ss = await Promise.all(P.map(L.snap)); cv = { ok: ss.every(x => x.s === ss[0].s && x.g === ss[0].g && x.host === ss[0].host), st: ss }; if (!cv.ok) await L.sleep(100); } return cv; };
    await L.pickGame(A, GAMES_[0]); await L.sleep(1500);
    let cv = await agree();
    if (!cv.ok) { fail('cut', 'phones disagree after coming back', JSON.stringify(cv.st.map(x => [x.s, x.g, x.me, x.host]))); console.log(JSON.stringify(await C.evaluate(() => ({ nl: NLOG.slice(-25).map(e => [e[0] % 100000, e[1], e[2], e[3]]), log: NEARROOM.log.slice(-12) })))); }

    // 4. hidden room: the room's phone gets the button, a tap shows it again
    await A.evaluate(() => { S.modal = null; setGame(null); render(); }).catch(() => {});
    await L.sleep(300);
    const has = await A.evaluate(() => !!app.querySelector('[data-a="nshow"]'));
    if (!has) fail('show', 'no button while hidden'); else {
      if (SHOTS) await A.screenshot({ path: path.join(SHOTS, 'near-hidden.png') });
      await A.click('[data-a="nshow"]'); await L.sleep(400);
      if (await A.evaluate(() => !!app.querySelector('[data-a="nshow"]'))) fail('show', 'button still there after showing', JSON.stringify(await A.evaluate(() => ({ h: NEARROOM.hidden, host: NEARROOM.hosting, log: NEARROOM.log.slice(-4) })))); else console.log('ok show button');
    }
    const others = await P[1].evaluate(() => !!app.querySelector('[data-a="nshow"]')); if (others) fail('show', 'a player who is not the room phone sees the button');

    // 5. refusing to be seen: a clear line, no room
    const R = await phone(b, 'Refuse', 9); await R.evaluate(() => { window.__refuse = true; });
    await R.click('[data-a="near"]'); await wait(R, () => S.mode === 'near'); await R.click('[data-a="ncreate"]');
    await wait(R, () => !S.joining && S.roomErr, null, 8000).catch(() => {});
    const re = await R.evaluate(() => ({ err: S.roomErr, mode: S.mode, hosting: NEARROOM.hosting }));
    if (!re.err || !/يظهر/.test(re.err) || re.mode !== 'near' || re.hosting) fail('refuse', JSON.stringify(re)); else console.log('ok refused:', re.err);
    if (SHOTS) await R.screenshot({ path: path.join(SHOTS, 'near-refused.png') });

    // 6. too big for a message of ours: dropped, nothing of it kept. The size is in bytes: an Arabic letter is two
    const X = 'AA:BB:CC:00:00:98', Y = 'AA:BB:CC:00:00:99', B = P[1], xs = n => 'x'.repeat(n), ar = n => 'ع'.repeat(n);
    const kept = id => A.evaluate(id => { const p = NEARROOM.parts[id]; return p ? p.k + ' ' + p.got : null; }, id);
    const got = (p, id) => p.evaluate(id => { const q = lastPeers.find(x => x.peer === id); return q && q.presence && typeof q.presence.zz === 'string' ? q.presence.zz.slice(0, 2) + q.presence.zz.length : null; }, id);
    deliver(A, 'connected', { id: X }); deliver(A, 'connected', { id: Y });
    const room = LIM - Buffer.byteLength(fake('EQ')), half = Math.floor(room / 2);
    await hear(A, X, [fake('OV', xs(room + 1)), fake('AV', ar(half + 1)), '\u0001b1|0|2|' + xs(LIM)]);
    if (passed('OV', B) || passed('AV', B) || await kept(X)) fail('big', 'a message over', LIM, 'bytes was passed on or kept', passed('OV', B), passed('AV', B), await kept(X));
    await hear(A, X, ['\u0001b1|1|2|x', '\u0001b2|0|' + (await A.evaluate(() => NEARROOM.PMAX + 1)) + '|x']);
    if (await kept(X) !== 'b1 1') fail('big', 'after a lost piece and a message of too many pieces the room phone keeps', await kept(X));
    // as big as the app sends (LIM bytes; then the same in Arabic): passed on, in two pieces, and whole on every phone
    await hear(A, X, [fake('EQ', xs(room)), fake('AR', ar(half))]); await Promise.all(P.map(p => p.q)); await L.sleep(300);
    const far = await Promise.all(P.slice(1).map(p => got(p, X)));
    if (!far.every(v => v === 'AR' + (2 + half)) || P.slice(1).some(p => passed('EQ', p) !== 1 || passed('AR', p) !== 1)) fail('big', 'a message of', LIM, 'bytes did not get round whole', JSON.stringify(far), passed('EQ', B), passed('AR', B));
    else console.log('ok too big: dropped over', LIM, 'bytes, a message of', LIM, 'gets round in pieces');

    // 7. one unfinished message per phone: a new one replaces it, and only a whole message is passed on
    const two = (id, s) => ['\u0001' + id + '|0|2|' + s.slice(0, 9), '\u0001' + id + '|1|2|' + s.slice(9)], m1 = two('m1', fake('ONE')), m2 = two('m2', fake('TWO'));
    await hear(A, X, [m1[0]]); const k1 = await kept(X); await hear(A, X, [m2[0]]); const k2 = await kept(X);
    await hear(A, X, [m2[1], m1[1]]);
    await hear(A, X, Array.from({ length: 50 }, (_, i) => '\u0001u' + i + '|0|2|x'));
    const held = await A.evaluate(() => Object.keys(NEARROOM.parts).length);
    if (k1 !== 'm1 1' || k2 !== 'm2 1' || passed('TWO', B) !== 1 || passed('ONE', B) || held !== 1) fail('pieces', 'kept', k1, 'then', k2, '; passed on TWO', passed('TWO', B), 'ONE', passed('ONE', B), '; unfinished messages kept after 50 starts:', held);
    else console.log('ok one unfinished message per phone, the second replaces the first');

    // 8. a flood: the room's phone passes on RATE_MAX messages of that phone in RATE_MS and no more, and stays up
    const FL = (RMAX || 300) * 5; await hear(A, Y, Array.from({ length: FL }, (_, i) => fake('F' + i))); const t0 = Date.now();
    await Promise.all(P.map(p => p.q)); await L.sleep(300);
    const through = passed('F', B), up = await A.evaluate(() => NEARROOM.hosting && S.mode === 'online' && NEARROOM.log.some(l => /too many messages/.test(l)));
    await hear(A, X, [fake('LIVE')]);
    if (through !== RMAX || !up || passed('LIVE', B) !== 1) fail('flood', 'of', FL, 'messages the room phone passed on', through, '(limit', RMAX + '); up and noted:', up, '; another phone passed on meanwhile:', passed('LIVE', B));
    await L.sleep(Math.max(0, t0 + RMS + 300 - Date.now())); await hear(A, Y, [fake('AGAIN')]);
    if (passed('AGAIN', B) !== 1) fail('flood', 'the phone is not heard again after', RMS, 'ms');
    else if (through === RMAX && up) console.log('ok flood:', through, 'of', FL, 'messages passed on, the phone is heard again after', RMS / 1000, 's');
    deliver(A, 'disconnected', { id: X }); deliver(A, 'disconnected', { id: Y });
    // and the room still plays
    await L.pickGame(A, GAMES_[0]); await L.sleep(1500); cv = await agree();
    if (!cv.ok) fail('after', 'phones disagree after the flood', JSON.stringify(cv.st.map(x => [x.s, x.g, x.me, x.host]))); else console.log('ok the room still plays');

    for (const p of phones) { const e = await errs(p); if (e.length) fail('errors', p.label, e.slice(0, 3).join(' | ')); }
  } catch (e) { fail('crash', e.stack || e); }
  await b.close(); srv.kill();
  console.log(fails.length ? 'NEAR FAILURES ' + fails.length : 'NEAR OK');
  process.exit(fails.length ? 1 : 0);
})();
