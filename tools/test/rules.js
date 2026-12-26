'use strict';
// The rules of every game, checked from the outside: the game's own bots play it to its end, many times, with several numbers
// of players (no browser: tools/guards/load.js), and what a rule book promises is compared with what happened:
//   ends     every game comes to an end                       outwin   nobody who is out of the game wins it
//   best     the winner is the best by the game's own points  tie      equal best points go to one player only when the help says how
//   lead     no draw is called while one player leads alone   outturn  the turn never stops at a player who is out
//   points   points are numbers                               threw    no rule throws
//   opener   the rounds inside a game are not all opened by the same player
// and, for a person to judge (not faults by themselves): how often the one who starts wins, and players with fewer turns.
//   node tools/test/rules.js [--games=a,b] [--jobs=4] [--budget=1500] [--seed=N] [--json=file]     exits 1 on a fault
// The games are split over --jobs processes that run at the same time; --budget is the milliseconds each game may use.
const cp = require('child_process'), os = require('os'), fs = require('fs');
const args = Object.fromEntries(process.argv.slice(2).map(a => { const m = /^--([^=]+)(?:=(.*))?$/.exec(a); return m ? [m[1], m[2] ?? '1'] : [a, '1']; }));
// Reviewed by hand: the number on the players' strip is not what decides these games, or a win holds players who are out
const KNOWN = {
  arena: { outwin: 'all fell in the same round: the one with more health before it wins (its help says so)' }, mafia: { outwin: 'a side wins, with the players it lost' },
  domino: { best: 'the strip counts tiles, a blocked game is decided by their pips', tie: 'pips', lead: 'pips' }, jakaro: { tie: 'partners win together when both are home', best: 'partners' },
  hide: { best: 'two sides: the ones who hid against the one who seeks', tie: 'two sides', opener: 'its rounds are the steps of one search, by the one who seeks' },
  bingo: { lead: 'two who complete their five lines on the same number draw, whatever lines they have beyond five', best: 'the one who called the number wins it, whatever lines the others have beyond five (its help says so)' },
  b_halma: { best: 'the far corner is full, with some of the others\' balls still in it (its help says so)' }, d_balut: { best: 'the strip counts the dice, the points come from them (its help says how)' },
  g_hacken: { tie: 'who must cut and has no stick loses, whatever the other has left' }, taqiya: { ends: 'its clock runs in the page (tqHostTick), played by smoke.js' },
  c_konkan: { best: 'the strip leads with the cards in hand, the lowest total of five rounds wins (its help says so)' },
  r_dhow: { best: 'the strip shows the distance of the leg a boat is on', tie: 'the same' } };
// a goal reached does not end these before the round is complete: everyone has had the same number of turns (goalPass, gsPass, dtNext)
const EVEN = /^(pig|hilo|r_darts|guess|gs_.*)$/;
const SEED = args.seed ? +args.seed : 20261226, BUDGET = +(args.budget || 1500), CAP = 6000;
if (!args.part) parent(); else child();

function parent() { const J = Math.max(1, +(args.jobs || Math.min(4, os.cpus().length))), all = {}; let left = J, crashed = 0; const t0 = Date.now();
  for (let i = 1; i <= J; i++) { const c = cp.fork(__filename, [...process.argv.slice(2), `--part=${i}/${J}`], { stdio: ['ignore', 'ignore', 'inherit', 'ipc'] });
    c.on('message', m => Object.assign(all, m)); c.on('exit', code => { if (code) crashed++; if (!--left) done(); }); }
  function done() { const F = {}; let runs = 0; for (const g in all) { runs += all[g].runs; for (const k in all[g].faults) (F[k] = F[k] || []).push([g, all[g].faults[k]]); }
    for (const k in F) F[k] = F[k].filter(([g]) => !(KNOWN[g] || {})[k]);
    const TX = { threw: 'a rule threw', early: 'ended before everyone had the same number of turns', ends: 'never came to an end', outwin: 'a player who is out won', best: 'the winner is not the best by points', tie: 'equal best points given to one player, and the help does not say why', lead: 'a draw though one player leads', outturn: 'the turn stopped at a player who is out', points: 'points that are not numbers', opener: 'the same player opens every round' };
    let n = 0; for (const k in TX) for (const [g, f] of (F[k] || []).sort()) { n++; console.log(`  ${k.padEnd(8)} ${g.padEnd(10)} ${f.n} of ${all[g].runs}: ${TX[k]}; ${f.ex}`); }
    const adv = Object.entries(all).filter(([, r]) => r.adv).sort((a, b) => b[1].adv.z - a[1].adv.z);
    if (adv.length) console.log(`  -- the one who starts wins more often than chance in ${adv.length} games (rounds take turns starting): ` + adv.slice(0, 40).map(([g, r]) => `${g} ${Math.round(r.adv.rate * 100)}%/${Math.round(100 / r.adv.n)}%`).join(', '));
    const un = Object.entries(all).filter(([, r]) => r.uneven >= .3); if (un.length) console.log(`  -- a player had fewer turns when points decided in ${un.length} games: ` + un.map(([g, r]) => `${g} ${Math.round(r.uneven * 100)}%`).join(', '));
    const no = Object.keys(all).filter(g => !all[g].ended); if (no.length) console.log(`  -- not played to an end in the time given: ${no.join(' ')}`);
    if (args.json) fs.writeFileSync(args.json, JSON.stringify(all));
    console.log(`${n || crashed ? '✗' : '✓'} rules: ${Object.keys(all).length} games, ${runs} played to the end or the limit in ${Math.round((Date.now() - t0) / 1000)} s, ${n} faults${crashed ? `, ${crashed} parts crashed` : ''} (seed ${SEED})`); process.exit(n || crashed ? 1 : 0); } }

function child() { const vm = require('vm'), { load } = require('../guards/load.js'), [pi, pn] = args.part.split('/').map(Number), real = Date.now;
  let rs = (SEED + pi * 7919) >>> 0; const rnd = () => { rs = rs + 0x6D2B79F5 | 0; let t = Math.imul(rs ^ rs >>> 15, 1 | rs); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, ri = n => Math.floor(rnd() * n);
  // the app with a clock and timers moved by hand, as in tools/guards/check-picks.js
  const ctx = load(), run = s => vm.runInContext(s, ctx); let now = 1.7e12; const T0 = now - 60000, timers = []; let tid = 0;
  ctx.Date = class extends Date { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } }; ctx.Math = Object.assign(Object.create(Math), { random: rnd }); ctx.performance = { now: () => now - T0 };
  ctx.setTimeout = (f, ms) => { if (typeof f !== 'function') return 0; timers.push({ id: ++tid, f, at: now + Math.max(0, +ms || 0) }); return tid; }; ctx.clearTimeout = id => { const i = timers.findIndex(t => t.id === id); if (i >= 0) timers.splice(i, 1); };
  function advance(ms) { const end = now + ms; for (let n = 0; n < 200; n++) { timers.sort((a, b) => a.at - b.at || a.id - b.id); const t = timers[0]; if (!t || t.at > end) break; timers.shift(); now = Math.max(now, t.at); try { t.f(); } catch (e) {} } now = end; }
  run(`stopGames();render=function(){};window.render=render;publish=function(){};queueSimul=function(){};sfx=function(){};buzz=function(){};toast=function(){};window.toast=toast;`);
  const S = ctx.__G.S, GAMES = ctx.__G.GAMES, [isSimul, NOPICK, MAXP, CFG0, botCtx, fitN] = ['isSimul', 'NOPICK', 'MAXP', 'CFG0', 'botCtx', 'fitN'].map(run);
  const num = x => { if (typeof x === 'number') return Number.isFinite(x) ? x : NaN; const m = /-?\d+(?:\.\d+)?/.exec(String(x ?? '')); return m ? +m[0] : null; };
  function offered(html) { const o = []; for (const m of String(html).matchAll(/<[a-z]+\b[^<>]*\bdata-ga="([^"]*)"[^<>]*>/gi)) { if (/\sdisabled(?=[\s=>/])/.test(m[0])) continue; const i = /\bdata-i="([^"]*)"/.exec(m[0]); o.push([m[1], i ? +i[1] : null]); } return o; }
  // a player with no head of his own: taps what the screen offers until it makes a move (core.js botClick, without a page)
  function tap(G, d, s, sim) { const c = botCtx(d, s); for (let k = 0; k < 10; k++) { const L = offered(G.render(d, c)); if (!L.length) return null; const [a, i] = L[ri(L.length)]; run('ACT_CAP={v:null}'); let nd; try { G.click(a, i, d, c); } finally { nd = run('ACT_CAP&&ACT_CAP.v'); run('ACT_CAP=null'); }
      if (sim) { const p = S.priv[d.pl[s]]; if (p && p.gid === d.gid && p.rd === d.rd && p.pick != null) return true; } else if (nd) return nd; } return null; }
  function play(g, n, starter, until) { const G = GAMES[g]; S.mode = 'local'; S.me = null; S.localN = n; S.bots = {}; for (let i = 0; i < n; i++) S.bots[i] = 2; S.priv = Array(MAXP).fill(null); S.st = { g, s: 1, d: null, sc: Array(MAXP).fill(0), cfg: { ...CFG0 } }; timers.length = 0;
    try { ctx.resetUI(); } catch (e) {} let d = ctx.newD(g, starter, [...Array(n).keys()]); S.st.d = d; ctx.ensurePriv(); const turns = Array(n).fill(0), bad = {}, opens = new Map(); let steps = 0, idle = 0;
    for (; steps < CAP && d.win == null; steps++) { if (!(steps & 15) && real() > until) return null; const sim = isSimul(G, d); let nd = null;
      if (sim) { for (let s = 0; s < n; s++) { if (d.out[s] === '1') continue; let p; if (G.botPick) p = G.botPick(d, s, 2); else if (tap(G, d, s, true)) continue; const o = S.priv[d.pl[s]] || { gid: d.gid }; S.priv[d.pl[s]] = { ...o, gid: d.gid, rd: d.rd, pick: p == null ? NOPICK : p }; } advance(400); nd = G.resolve(d, ctx.simulPicks(d).map(x => x === undefined ? null : x)); }
      else { if (typeof d.rd === 'number' && !opens.has(d.rd)) opens.set(d.rd, d.turn); const skip = typeof G.noTurn === 'function' ? G.noTurn(d) : G.noTurn; if (!skip && d.out[d.turn] === '1') bad.outturn = `turn ${d.turn}, out ${d.out}`;
        if (G.bot) nd = G.bot(d, d.turn, 2); if (!nd || nd === d) nd = tap(G, d, d.turn, false); if (!nd || nd === d) { advance(1000); if (G.host) nd = G.host(d); } if (!nd || nd === d) nd = G.onTimeout ? G.onTimeout(d) : { ...d, turn: ctx.nextSeat(d, d.turn) }; }
      if (!nd || nd === d) { if (++idle > 60) break; advance(700); continue; } idle = 0; if (!sim && (nd.turn !== d.turn || nd.win != null)) turns[d.turn]++; d = nd; S.st = { ...S.st, s: S.st.s + 1, d }; ctx.ensurePriv(); advance(700);
      if (G.host && d.win == null) { const h = G.host(d); if (h && h !== d) { d = h; S.st = { ...S.st, s: S.st.s + 1, d }; ctx.ensurePriv(); } } }
    let pts = null; if (G.points) { const p = G.points(d); if (Array.isArray(p)) { pts = p.map(num); if (pts.some(x => x !== null && Number.isNaN(x))) bad.points = JSON.stringify(p).slice(0, 80); if (pts.some(x => x === null)) pts = null; } }
    return { n, starter, win: d.win, wins: d.wins, out: d.out, pts, turns, steps, rd: typeof d.rd === 'number' ? d.rd : null, opens: [...opens.values()], ended: d.win != null, last: String(d.last || '').slice(0, 50), bad }; }
  const ids = Object.keys(GAMES).filter(g => !GAMES[g].off && (!args.games || args.games.split(',').includes(g))).filter((_, i) => i % pn === pi - 1), out = {};
  for (const g of ids) { const G = GAMES[g], R = [], faults = {}, bad = (k, ex) => { (faults[k] = faults[k] || { n: 0, ex }).n++; }, end = real() + BUDGET, ns = [2, 3, 4, 6].filter(n => fitN(g, n)); if (!ns.length) ns.push(G.nP ? G.nP[0] : G.minP || 2); let runs = 0, cut = 0;
    for (let r = 0; r < 400 && real() < end; r++) { const n = ns[r % ns.length]; let x; try { x = play(g, n, Math.floor(r / ns.length) % n, end); } catch (e) { bad('threw', `${n} players: ${String(e && e.stack || e).split('\n').slice(0, 2).join(' ').slice(0, 150)}`); runs++; if (faults.threw.n > 3) break; continue; }
      if (!x) { cut = 1; break; } runs++; for (const k in x.bad) bad(k, `${n} players: ${x.bad[k]}`); if (!x.ended) { bad('ends', `${n} players, ${x.steps} moves, last «${x.last}»`); continue; } R.push(x); }
    // which way do the points decide? the way most of the winners show (a race to the fewest cards counts down); a dozen winners
    // at least, or a slow machine guesses from a handful
    const dec = R.filter(x => typeof x.win === 'number' && x.pts && new Set(x.pts).size > 1), W = x => x.wins && x.wins.length ? x.wins : [x.win], live = x => x.pts.map((_, s) => s).filter(s => x.out[s] !== '1' || W(x).includes(s)), ext = (x, f) => f(...live(x).map(s => x.pts[s]));
    const up = dec.filter(x => W(x).some(s => x.pts[s] === ext(x, Math.max))).length, dn = dec.filter(x => W(x).some(s => x.pts[s] === ext(x, Math.min))).length, way = dec.length < 12 ? 0 : up >= .8 * dec.length && up > dn ? 1 : dn >= .8 * dec.length && dn > up ? -1 : 0;
    const say = x => `${x.n} players, points ${x.pts.join('/')}${x.out.includes('1') ? ', out ' + x.out : ''}, won ${x.win}, last «${x.last}»`;
    for (const x of R) { if (typeof x.win === 'number' && x.out[x.win] === '1' && !G.outDone) bad('outwin', `${x.n} players, out ${x.out}, won ${x.win}, last «${x.last}»`); if (!way || !x.pts) continue; const b = ext(x, way > 0 ? Math.max : Math.min), top = live(x).filter(s => x.pts[s] === b);
      if (typeof x.win === 'number') { if (!W(x).some(s => x.pts[s] === b)) bad('best', say(x)); else if (top.some(s => !W(x).includes(s)) && !/تعادل|تعادلوا|تساو/.test(ctx.__G.HELP[g] || '')) bad('tie', say(x)); } else if (x.win === 'd' && top.length === 1 && live(x).length > 1) bad('lead', say(x)); }
    if (EVEN.test(g)) for (const x of R) if (!x.out.includes('1') && Math.max(...x.turns) !== Math.min(...x.turns)) bad('early', `${x.n} players, turns ${x.turns.join('/')}, started by ${x.starter}, won ${x.win}, last «${x.last}»`);
    // a game with rounds of its own: the same player opening every round is an advantage nobody else gets
    const long = R.filter(x => x.opens.length >= 4 && !x.out.includes('1')), same = long.filter(x => new Set(x.opens).size === 1).length;
    if (long.length >= 6 && same >= .9 * long.length) { const x = long[0]; faults.opener = { n: same, ex: `${x.n} players, ${x.opens.length} rounds all opened by seat ${x.opens[0]} (the one who started: ${x.starter})` }; }
    // the start: over the runs with a winner, how often did the one who started win (against 1 in n)?
    let e = 0, v = 0, w = 0, k = 0, inv = 0; for (const x of R) if (typeof x.win === 'number' && !(x.wins && x.wins.length > 1)) { const p = 1 / x.n; e += p; v += p * (1 - p); inv += p; k++; if (x.win === x.starter) w++; } const z = v ? (w - e) / Math.sqrt(v) : 0;
    const un = way ? R.filter(x => !x.out.includes('1') && Math.max(...x.turns) > 0 && Math.max(...x.turns) !== Math.min(...x.turns)).length / Math.max(1, R.length) : 0;
    out[g] = { runs, ended: R.length, cut, way, faults, uneven: +un.toFixed(2), draws: R.filter(x => x.win === 'd').length, rd: R.length && R.every(x => x.rd != null) ? [Math.min(...R.map(x => x.rd)), Math.max(...R.map(x => x.rd))] : null, top: way && dec.length ? [Math.min(...dec.map(x => ext(x, way > 0 ? Math.max : Math.min))), Math.max(...dec.map(x => ext(x, way > 0 ? Math.max : Math.min)))] : null, adv: k >= 20 && z > 3.5 ? { rate: +(w / k).toFixed(2), n: +(k / inv).toFixed(1), z: +z.toFixed(1), k } : null }; }
  process.send(out, () => process.exit(0)); }
