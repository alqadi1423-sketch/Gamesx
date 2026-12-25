// Usage: node tools/test/online/cheat.js <port>   (about a minute; one line per case, ends with CHEAT OK or CHEAT FAILURES n)
// A phone that does not play by the rules gains nothing, and the honest phones go on playing:
//  1) a guest hands in a pick its own screen cannot make, in a game of every kind that collects picks: the host turns it
//     down, and takes the same seat's honest pick right after. And a pick, once made, is not changed through another round
//  2) a guest hands the host a ready-made board with itself as the winner, in rounds everyone plays at once: turned down,
//     and the round is played to its end. Where a game has turns too, a board in its turn is still taken
//  3) a device that is not of the room claims to be its host with a higher epoch, right after the real host reconnected:
//     a kicked one, then one that only knows the code of a locked room. The room stays with its owner; and when the owner
//     really leaves, an honest phone takes the room, never the claimant
//  4) a guest reports a slap in 0 ms long after the cards showed: it counts no better than what the host saw less the allowance
const L = require('./lib'); const port = +process.argv[2];
const fails = []; const line = (ok, name, info) => { console.log((ok ? 'ok   ' : 'FAIL ') + name + (info ? '  ' + info : '')); if (!ok) fails.push(name); };
const open = async (b, name) => { const p = await L.newPlayer(b, port, name); p.hard = []; p.on('pageerror', e => p.hard.push(String(e.message || e).slice(0, 160))); return p; };
const until = async (fn, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await L.sleep(120); } return false; };
const J = v => JSON.stringify(v);
const who = p => p.evaluate(() => ({ fp: SEAL.fp, role: S.me, seat: S.st.d ? S.st.d.pl.indexOf(S.me) : -1 }));
const room = async (b, names) => { const ps = []; for (const n of names) ps.push(await open(b, n)); const code = await L.createRoom(ps[0]); for (const p of ps.slice(1)) await L.joinRoom(p, code); await L.sleep(900); return { ps, code }; };
const start = async (ps, g) => { await L.pickGame(ps[0], g); return until(async () => (await Promise.all(ps.map(p => p.evaluate(g => S.st.g === g && !!S.st.d && S.st.d.win == null, g)))).every(Boolean), 9000); };
// the host brings a game with turns to the phase that collects picks (it runs the game: these are its own moves)
const toPicks = async (ps, g) => { await ps[0].evaluate(g => {
    if (g === 'mono') { const d = S.st.d; act(mSkip({ ...d, pos: d.pos.map((p, s) => s === d.turn ? 1 : p) })); }
    if (g === 'bara') act(baraStart(S.st.d, 0));
    if (g === 'w_long') for (let k = 0; k < 12 && S.st.d.ph === 'pick'; k++) act(w2LgAdd(S.st.d, k % 2 ? 'v' : 'c'));
    if (GAMES[g].u2) act({ ...S.st.d, ph: 'gen', lv: 1, nr: 1 }); }, g);
  return until(async () => (await Promise.all(ps.map(p => p.evaluate(() => !!S.st.d && isSimul(GAMES[S.st.g], S.st.d))))).every(Boolean), 9000); };
// an intent a modified phone writes itself; resolves to what the host answered it ('' = taken) once the host has read it
async function send(host, guest, m) { const me = await who(guest);
  const n = await guest.evaluate(m => { queueIntent(m); return S.outQ.length ? S.outQ[S.outQ.length - 1].m.n : 0; }, m); if (!n) return 'not sent';
  if (!await until(() => host.evaluate(([fp, n]) => (S.lastN[fp] || 0) >= n, [me.fp, n]), 7000)) return 'never read';
  return host.evaluate(([fp, n]) => { const e = (S.rejN[fp] || []).find(e => e[0] === n); return e ? e[1] : ''; }, [me.fp, n]); }
const hostPick = (host, role) => host.evaluate(r => { const p = S.priv[r], d = S.st.d; return p && d && p.gid === d.gid && p.rd === d.rd && p.pick != null ? p.pick : null; }, role);

/* ---------- 1) picks no screen makes ---------- */
// [game, the pick its screen cannot make, why, an honest pick]; d is the board as the guest sees it, s its seat
const SAMPLES = [
  ['trivia', () => 7, 'an option the question does not have', () => 1],
  ['rps', () => 7, 'a fourth hand', () => 1],
  ['major', () => 2, 'a third choice', () => 1],
  ['close', () => ({ v: 5, x: 1, y: 1 }), 'a ×2 guess with something more in it', () => 42],
  ['two3', () => -5.5, '-5.5 (the slider goes from 0 to 100, in whole numbers)', () => 20],
  ['react', () => ({ ok: true, ms: -5 }), 'a time under zero', () => ({ ok: true, ms: 350 })],
  ['cups', () => ({ ok: true, ms: 800, x: 5 }), 'a «متأكد» mark that is neither 0 nor 1', () => ({ ok: false, ms: 800, x: 0 })],
  ['tapwar', () => ({ ok: true, ms: 999999 }), '999999 taps in five seconds', () => ({ ok: true, ms: 30 })],
  ['arena', (d, s) => ({ a: 'spc', t: (s + 1) % d.pl.length }), 'the special move without the energy for it', () => ({ a: 'def' })],
  ['s_sum', () => ({ ok: 'yes', ms: 100 }), 'a result that is neither right nor wrong', () => ({ ok: true, ms: 3000 })],
  ['s_pop', () => ({ ok: true, sc: 5000 }), 'a score of 5000', () => ({ ok: true, sc: 5 })],
  ['s_chain', () => ({ ok: true, ms: -1 }), 'a time under zero', () => ({ ok: true, ms: 500 })],
  ['u_maze', () => ({ s: 5, ms: 1000 }), 'a solution that is not text', () => ({ s: '', ms: 5000 })],
  ['w_grid', () => ({ w: 'xx' }), 'found words that are not a list', () => ({ w: [] })],
  ['w_ladder', () => ({ ok: 2, n: 0, ms: 0 }), 'a ladder that is neither reached nor not', () => ({ ok: 0, n: 0, ms: 0 })],
  ['w_cross', () => ({ ok: 1, f: 0.2, ms: 10 }), 'a crossword solved with a fifth of it filled', () => ({ ok: 0, f: 0.5, ms: 0 })],
  ['w_long', () => 'ززززززززززز', 'a word of eleven letters out of nine', () => ''],
  ['mono', (d, s) => d.cash[s] + 500, 'a bid above its cash', () => 0],
  ['bara', () => 5, 'a vote while the cards are being seen', () => 1],
  ['wasla', () => 'abcde', 'a try in letters the game has no keys for', () => 'مدرسه']];
async function picksCase(b, list, tag) {
  const { ps } = await room(b, ['X' + tag, 'Y' + tag, 'Z' + tag]); const [x, y] = ps;
  for (const [g, bad, why, good] of list) { const name = `pick/${g}: ${why}`;
    if (!await start(ps, g) || !await toPicks(ps, g)) { line(false, name, 'the game never reached a round that collects picks'); continue; }
    const me = await who(y), d = await y.evaluate(() => S.st.d), rd = d.rd;
    const a1 = await send(x, y, { t: 'pv', p: { gid: d.gid, rd, pick: bad(d, me.seat) } }), h1 = await hostPick(x, me.role);
    // the same seat, by the game's own way of handing a pick in
    await y.evaluate(([s, k]) => simulPick(S.st.d, s, k), [me.seat, good(d, me.seat)]);
    const took = await until(async () => (await hostPick(x, me.role)) != null, 6000), h2 = await hostPick(x, me.role);
    const ok = a1 === 'pv' && h1 == null && took && J(h2) === J(good(d, me.seat));
    line(ok, name, ok ? 'turned down, the honest pick taken' : `the host answered ${J(a1)} and held ${J(h1)}; the honest pick: ${took ? 'held ' + J(h2) : 'never taken'}`); }
  // a pick, once made, stays: not by a second pick, not by way of another round
  if (await start(ps, 'rps')) { const me = await who(y), d = await y.evaluate(() => S.st.d);
    await y.evaluate(s => simulPick(S.st.d, s, 0), me.seat); await until(async () => (await hostPick(x, me.role)) === 0, 6000);
    const a1 = await send(x, y, { t: 'pv', p: { gid: d.gid, rd: d.rd, pick: 2 } });
    const a2 = await send(x, y, { t: 'pv', p: { gid: d.gid, rd: d.rd + 1, pick: 0 } }), a3 = await send(x, y, { t: 'pv', p: { gid: d.gid, rd: d.rd, pick: 2 } });
    const a4 = await send(x, y, { t: 'pv', p: { gid: d.gid } }), a5 = await send(x, y, { t: 'pv', p: { gid: d.gid, rd: d.rd, pick: 2 } }), h = await hostPick(x, me.role);
    line(a1 === 'pick' && a3 === 'pick' && a5 === 'pick' && h === 0, `pick/rps${tag}: a pick made is not changed, also not by way of another round or an empty part`, `answers ${J([a1, a2, a3, a4, a5])}, the host holds ${J(h)}`);
    // a pick that names a round to come waits for nothing
    const z = ps[2], mz = await who(z); await send(x, z, { t: 'pv', p: { gid: d.gid, rd: d.rd + 1, pick: 1 } });
    const hz = await x.evaluate(r => { const p = S.priv[r]; return p ? p.pick ?? null : null; }, mz.role);
    line(hz == null, `pick/rps${tag}: a pick for a round to come is not kept`, `the host holds ${J(hz)}`); }
  else line(false, `pick/rps${tag}: a pick made is not changed`, 'the game did not start');
  const hard = ps.flatMap(p => p.hard.map(e => p.label + ' threw ' + e)); if (hard.length) line(false, `pick${tag}: no phone threw`, hard[0]);
  for (const p of ps) await p.ctx.close();
}

/* ---------- 2) a ready-made board with a winner ---------- */
async function boardCase(b) {
  const { ps } = await room(b, ['Xb', 'Yb', 'Zb']); const [x, y] = ps;
  const forged = async g => { const me = await who(y);
    const a = await send(x, y, { t: 'nd', base: await y.evaluate(() => S.st.s), dep: 0, dp: { win: me.seat, wins: [me.seat] } });
    const st = await x.evaluate(() => ({ win: S.st.d.win, sc: S.st.sc.reduce((a, b) => a + b, 0) })); return { a, st, ok: a === 'bad' && st.win == null && st.sc === 0 }; };
  for (const g of ['trivia', 'rps', 'react']) { const name = `board/${g}: a guest's ready-made win in a round played at once`;
    if (!await start(ps, g)) { line(false, name, 'the game did not start'); continue; }
    const rd = await x.evaluate(() => S.st.d.rd), r = await forged(g);
    // the round goes on: everyone hands in an honest pick (the game's own bot chooses it) and the host closes the round
    for (const p of ps) await L.botMove(p);
    const on = await until(() => x.evaluate(rd => S.st.d.rd > rd || S.st.d.win != null, rd), 8000);
    line(r.ok && on, name, r.ok && on ? 'turned down, the round was played' : `the host answered ${J(r.a)}, its board ${J(r.st)}, round played: ${on}`); }
  // a game with turns and rounds: the level is a board the starter sends (taken), the puzzle round is played at once (turned down)
  if (await start(ps, 'u_maze')) { const me = await who(y);
    await x.evaluate(s => { if (S.st.d.turn !== s) act({ ...S.st.d, turn: s }); }, me.seat);
    await until(() => y.evaluate(() => { try { return mkCtx().my && S.st.d.ph === 'lv'; } catch (e) { return false; } }), 5000);
    await y.evaluate(() => { const e = app.querySelector('[data-ga="lv"][data-i="1"]'); if (e) e.click(); });
    const lv = await until(() => x.evaluate(() => S.st.d.ph === 'go' && S.st.d.lv === 1), 9000);
    line(lv, 'board/u_maze: the starter\'s own board in its turn (the level) is still taken', lv ? '' : 'the level never reached the host');
    await until(async () => (await Promise.all(ps.map(p => p.evaluate(() => S.st.d.ph === 'go')))).every(Boolean), 5000);
    const r = await forged('u_maze'); line(r.ok, 'board/u_maze: a ready-made win while the puzzle is being solved', r.ok ? 'turned down' : `the host answered ${J(r.a)}, its board ${J(r.st)}`); }
  else line(false, 'board/u_maze', 'the game did not start');
  for (const p of ps) await p.ctx.close();
}

/* ---------- 3) a claim to be the host from a device that is not of the room ---------- */
// what a modified phone does: it stays when it is put out, never steps down, and publishes itself as the host with a higher epoch
const CLAIM = () => { window.__lr = window.__lr || leaveRoom; leaveRoom = function () { }; demote = function () { };
  window.__claim = hostFp => { const ids = S.ids.slice(); if (ids.indexOf(SEAL.fp) < 0) ids[ids.indexOf(null)] = SEAL.fp;
    S.ids = ids; S.me = ids.indexOf(SEAL.fp); S.epoch = (S.epoch || 1) + 50; S.hostFp = SEAL.fp; S.hostK = SEAL.k; S.hostSince = Date.now(); S.pending = false;
    S.st = { g: null, s: S.st.s + 9, d: null, sc: Array(MAXP).fill(0), cfg: { ...CFG0, kick: [hostFp] } }; publish(); }; };
async function claimCase(b, kind) {
  const tag = kind === 'kick' ? 'a kicked device' : 'a device that only knows the code of a locked room';
  const { ps, code } = await room(b, ['Xc', 'Yc', 'Zc']); const [x, y, z] = ps; const fx = (await who(x)).fp;
  const k = await open(b, 'K');
  if (kind === 'kick') { await L.joinRoom(k, code); await L.sleep(900); await k.evaluate(CLAIM); const mk = await who(k);
    // the owner puts it out, as the players' list does (core.js shellAct 'kick')
    await x.evaluate(r => { const fp = S.ids[r]; S.ids[r] = null; recomputeRoles(); setCfg({ kick: [...new Set([...(cfg().kick || []), fp])] }); }, mk.role); }
  else { await x.evaluate(() => setCfg({ lock: true, members: players().map(r => S.ids[r]).filter(Boolean) })); await L.sleep(500); await L.joinRoom(k, code); await k.evaluate(CLAIM); }
  const fk = (await who(k)).fp; await L.sleep(1200);
  const seated = await x.evaluate(fp => S.ids.includes(fp), fk);
  // the real host has just come back from a cut: the moment it would step down for a higher epoch
  await x.evaluate(() => netState('back')); await k.evaluate(fp => window.__claim(fp), fx);
  const seen = await until(() => x.evaluate(fp => !!S.vh[fp], fk), 6000); await L.sleep(5500);
  const st = await Promise.all([x, y, z].map(p => p.evaluate(() => ({ mode: S.mode, host: amHost(), follows: S.hostFp }))));
  const ok1 = !seated && seen && st[0].mode === 'online' && st[0].host && st[1].follows === fx && st[2].follows === fx;
  line(ok1, `host/${kind}: ${tag} claims the room right after its owner reconnected`, ok1 ? 'the claim reached the owner and was not followed' : `seated ${seated}, claim seen ${seen}, phones ${J(st)}`);
  // the owner really leaves: an honest phone takes the room (the claimant goes on claiming)
  await x.ctx.close();
  const took = await until(async () => (await Promise.all([y, z].map(p => p.evaluate(() => amHost())))).some(Boolean), 30000); await L.sleep(1500);
  const s2 = await Promise.all([y, z].map(p => p.evaluate(() => ({ mode: S.mode, host: amHost(), follows: S.hostFp, fp: SEAL.fp })))), owner = s2.find(v => v.host);
  const ok2 = took && !!owner && s2.every(v => v.mode === 'online' && v.follows === owner.fp);
  line(ok2, `host/${kind}: its owner gone, the room goes to an honest phone`, ok2 ? '' : `took over ${took}, phones ${J(s2)}, the claimant ${fk}`);
  for (const p of [y, z, k]) await p.ctx.close();
}

/* ---------- 4) a time the phone measured itself, against what the host saw ---------- */
async function timeCase(b) {
  const { ps } = await room(b, ['Xt', 'Yt', 'Zt']); const [x, y] = ps; const name = 'time/k_snap: a slap reported in 0 ms, sent 1.3 s after the cards showed';
  if (!await start(ps, 'k_snap')) { line(false, name, 'the game did not start'); for (const p of ps) await p.ctx.close(); return; }
  const me = await who(y);
  // what the host counts is read where it orders the slaps (the screen no longer lists the times)
  await x.evaluate(() => { const f = FAIR.sortFair; window.__ms = []; FAIR.sortFair = (l, ...a) => { for (const q of l || []) if (q && typeof q === 'object' && 'ms' in q) window.__ms.push([q.s, q.ms]); return f(l, ...a); }; });
  // the host turns a card (its own move): the slap round opens on every phone
  await x.evaluate(() => act(k2snFlip(S.st.d)));
  await until(() => y.evaluate(() => S.st.d.ph === 'slap'), 4000); const d = await y.evaluate(() => S.st.d);
  await L.sleep(1300); await send(x, y, { t: 'pv', p: { gid: d.gid, rd: d.rd, pick: { ms: 0 } } });
  const obs = await x.evaluate(r => (S.pkAt || {})[r] ? S.pkAt[r].ms : null, me.role);
  await until(() => x.evaluate(rd => S.st.d.ph !== 'slap' || S.st.d.rd !== rd, d.rd), 6000);
  const m = await x.evaluate(s => window.__ms.find(q => q[0] === s), d.pl.indexOf(me.role)), counted = m ? m[1] : null, bound = obs == null ? null : Math.max(120, obs - 1000);
  const ok = obs != null && obs >= 1300 && counted != null && Math.abs(counted - bound) <= 10 && counted > 200;
  line(ok, name, `the host saw it ${obs} ms after the round opened and counted ${counted} ms (the bound: ${bound} ms; before, the floor of 120 ms)`);
  for (const p of ps) await p.ctx.close();
}

(async () => { const srv = await L.startServer(port, {}); const b = await L.newBrowser(); const t0 = Date.now();
  const run = (name, f) => f().catch(e => line(false, name, 'the test itself failed: ' + String(e && e.message).split('\n')[0].slice(0, 200)));
  const half = Math.ceil(SAMPLES.length / 2);
  try { await Promise.all([run('pick/1', () => picksCase(b, SAMPLES.slice(0, half), '1')), run('pick/2', () => picksCase(b, SAMPLES.slice(half), '2')), run('board', () => boardCase(b)),
      run('host/kick', () => claimCase(b, 'kick')), run('host/lock', () => claimCase(b, 'lock')), run('time', () => timeCase(b))]); }
  finally { await b.close(); srv.kill(); }
  console.log(`(${((Date.now() - t0) / 1000).toFixed(0)} s)`); console.log(fails.length ? 'CHEAT FAILURES ' + fails.length : 'CHEAT OK'); process.exit(fails.length ? 1 : 0); })();
