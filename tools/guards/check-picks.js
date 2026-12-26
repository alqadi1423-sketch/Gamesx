#!/usr/bin/env node
// Pick guards for docs/rules.md (the host checks whatever a phone hands in): loads every game the way the page does
// (tools/guards/load.js, no browser) and plays the rounds that collect picks, with 2 to 8 players, on a clock of its own:
//   1. every pick a game's own bot makes passes the game's validator (privOk);
//   2. every pick the game's own screen makes passes it too: a stand-in player taps what the screen offers (it fills the
//      boxes and the sliders, and lets the round's own timers run) until the phone hands a pick in;
//   3. the validator turns down what no screen makes (an object of unknown keys, true, a list, a long run of text);
//   4. while a round collects picks, the screen of a game without secrets hands in picks only, never a board: the host
//      turns every board down there (net.js handleIntent 'nd'), so a game that began to send one would lose those moves.
// A validator stricter than the game's own screen would freeze that game for everyone: 1 and 2 are the point of this file.
// The run is repeatable: the seed it prints gives the same play again.
//   node tools/guards/check-picks.js [--games=a,b] [--runs=N] [--seed=N] [-v]
'use strict';
const vm = require('vm');
const { load } = require('./load.js');
const args = Object.fromEntries(process.argv.slice(2).map(a => { const m = /^--?([^=]+)(?:=(.*))?$/.exec(a); return m ? [m[1], m[2] ?? '1'] : [a, '1']; }));
const SEED = args.seed ? +args.seed : Math.floor(Math.random() * 1e9), RUNS = +(args.runs || 2), VERB = !!args.v;
const ONLY = args.games ? new Set(args.games.split(',')) : null;

// one stream of random numbers for the games and for the stand-in player (mulberry32)
let rs = SEED >>> 0;
const rnd = () => { rs = rs + 0x6D2B79F5 | 0; let t = Math.imul(rs ^ rs >>> 15, 1 | rs); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const ri = n => Math.floor(rnd() * n), pick = a => a[ri(a.length)];

// the app, with a clock and timers this file moves by hand
const ctx = load(), run = s => vm.runInContext(s, ctx);
let now = 1.7e12; const T0 = now - 60000, timers = []; let tid = 0;
ctx.Date = class extends Date { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } };
ctx.Math = Object.assign(Object.create(Math), { random: rnd });
ctx.performance = { now: () => now - T0 };
ctx.setTimeout = (f, ms) => { if (typeof f !== 'function') return 0; timers.push({ id: ++tid, f, at: now + Math.max(0, +ms || 0) }); return tid; };
ctx.clearTimeout = id => { const i = timers.findIndex(t => t.id === id); if (i >= 0) timers.splice(i, 1); };
ctx.requestAnimationFrame = f => ctx.setTimeout(() => f(now - T0), 16);
const errs = [];
function advance(ms) { const end = now + ms; for (let n = 0; n < 400; n++) { timers.sort((a, b) => a.at - b.at || a.id - b.id); const t = timers[0]; if (!t || t.at > end) break; timers.shift(); now = Math.max(now, t.at); try { t.f(); } catch (e) { errs.push('timer: ' + String(e).slice(0, 100)); } } now = end; }
run(`stopGames();render=function(){};window.render=render;sfx=function(){};buzz=function(){};toast=function(){};window.toast=toast;`);
const S = ctx.__G.S, GAMES = ctx.__G.GAMES;
const [isSimul, isSecretG, NOPICK, MAXP, CFG0, cleanVal] = ['isSimul', 'isSecretG', 'NOPICK', 'MAXP', 'CFG0', 'cleanVal'].map(run);
const cap = () => run('NET_CAP'), capOn = () => run('NET_CAP={v:undefined,pv:null};ACT_CAP=null'), capOff = () => run('NET_CAP=null;ACT_CAP=null');
const wire = v => cleanVal(JSON.parse(JSON.stringify(v)), 0);   // what reaches the host: through JSON, then the cleaner

// what the screen offers: the game's buttons that are not off, the boxes its keyboard types into, its sliders
const HOLD = new Set(['undo', 'clr', 'cancel', 'shuffle', 'bk', 'kdel', 'del', 'mix']);
function offered(html) { const btn = [], box = [], rng = [], seen = new Set();
  for (const m of String(html).matchAll(/<[a-z]+\b[^<>]*>/gi)) { const t = m[0], at = n => { const x = new RegExp('\\b' + n + '="([^"]*)"').exec(t); return x ? x[1] : null; };
    const ga = at('data-ga'), gk = at('data-gk'), dr = at('data-draft');
    if (ga != null && !/\sdisabled(?=[\s=>/])/.test(t)) { const i = at('data-i'), k = ga + ':' + i; if (!seen.has(k)) { seen.add(k); btn.push({ a: ga, i: i == null ? null : +i }); } }
    if (gk != null) box.push({ k: gk, max: +(at('data-max') || 30), num: /\bdir="ltr"/.test(t) });
    if (dr != null && /type="range"/.test(t)) rng.push({ k: dr, min: +(at('min') || 0), max: +(at('max') || 100) }); }
  return { btn, box, rng }; }
const WORDS = ['كتاب', 'باب', 'قلم', 'شمس', 'بحر', 'جمل', 'ورد', 'نور'];

const fails = [], note = (g, what, p) => { if (fails.length < 60) fails.push(`${g}: ${what}${p === undefined ? '' : ' ' + JSON.stringify(p).slice(0, 140)}`); };
const stat = {};
// the host's question, asked the way net.js handleIntent asks it: the part a phone would hand in, as it arrives
function ask(g, G, d, role, part, how) { const o = S.priv[role] || null; let p, ok;
  try { p = wire(part); } catch (e) { note(g, how + ': the part did not pass the cleaner', part); return null; }
  try { ok = G.privOk(d, role, o, p); } catch (e) { note(g, how + ': privOk threw ' + String(e).slice(0, 80), p.pick); return null; }
  if (ok !== true && ok !== false) note(g, how + ': privOk answered neither true nor false', p.pick);
  return { ok: !!ok, p }; }
function honest(g, G, d, role, part, how) { const r = ask(g, G, d, role, part, how); if (!r) return null; stat[g][how]++;
  if (!r.ok) note(g, `privOk turned down a pick its own ${how} made (round ${d.rd}, ${d.pl.length} players)`, r.p.pick); return r.p; }
// what no screen makes
const JUNK = [{ zz: 1 }, true, [null], 'zz'.repeat(40)];
function junk(g, G, d, role) { for (const j of JUNK) { const o = S.priv[role] || { gid: d.gid }; const r = ask(g, G, d, role, { ...o, gid: d.gid, rd: d.rd, pick: j }, 'junk'); if (!r) continue; stat[g].junk++;
    if (r.ok) note(g, 'privOk let through a pick no screen makes', j); } }

// a stand-in player on the phone of seat s: taps until the phone hands a part in (null: it never did)
function screen(g, G, d, s) { const role = d.pl[s];
  S.mode = 'online'; S.me = role; S.hostFp = 'h'.repeat(12); S.offline = false;
  try { ctx.resetUI(); } catch (e) {} S.sp = null; S.u2 = null; S.w2r = null; S.draft = {}; S.qx = null; S.clx = null; S.gkOn = null;
  capOn();
  try { for (let step = 0; step < 60; step++) {
      let c, html; try { c = ctx.ctxFor(d, s, S.priv); if (!c.my) return null; html = G.render(d, c); if (G.after) G.after(d, c); } catch (e) { errs.push(g + ' render: ' + String(e).slice(0, 80)); return null; }
      const { btn, box, rng } = offered(html);
      for (const b of box) if (!String(S.draft[b.k] ?? '').trim() || rnd() < .1) S.draft[b.k] = b.num ? String(ri(rnd() < .8 ? 300 : 99999)).slice(0, b.max) : pick(WORDS).slice(0, b.max);
      for (const r of rng) S.draft[r.k] = String(r.min + ri(r.max - r.min + 1));
      let bs = btn.filter(b => !HOLD.has(b.a)); if (!bs.length) bs = btn;
      // a way out of the round («استسلم», «خلصت») is taken late, so the round is played first
      const out = bs.filter(b => b.a === 'quit' || b.a === 'go' && bs.length > 1), rest = bs.filter(b => !out.includes(b));
      const b = rest.length && (step < 25 || !out.length || rnd() < .6) ? pick(rest) : out.length ? pick(out) : null;
      if (b) { try { G.click(b.a, b.i, d, c); } catch (e) { errs.push(g + ' click ' + b.a + ': ' + String(e).slice(0, 80)); } }
      // a tap the host plays for the seat (net.js netClick: one that moves the game, or one the game names in net.host)
      // hands no part in: the host makes the part itself, by the game's own click
      if (cap().v !== undefined && !isSecretG(G)) { note(g, `its screen made a board in a round that collects picks (tap ${b.a}): the host turns boards down there`); return null; }
      if (cap().pv) return isSecretG(G) && (cap().v !== undefined || ((G.net || {}).host || []).includes(b.a)) ? { ...cap().pv, byHost: true } : cap().pv;
      advance(b ? ri(700) : 300 + ri(1500)); if (cap().pv) return cap().pv;
      if (step > 30) { advance(4000 + ri(8000)); if (cap().pv) return cap().pv; } }
    // a round that only its clock ends
    for (let k = 0; k < 12; k++) { advance(30000); if (cap().pv) return cap().pv; }
    if (cap().v !== undefined && !isSecretG(G)) note(g, 'a timer of its screen made a board in a round that collects picks: the host turns boards down there');
    return null;
  } finally { capOff(); timers.length = 0; S.mode = 'local'; S.me = null; S.hostFp = null; }
}

function play(g, n, starter, useScreen) { const G = GAMES[g];
  S.mode = 'local'; S.me = null; S.localN = n; S.bots = {}; for (let i = 0; i < n; i++) S.bots[i] = 1 + i % 3;
  S.priv = Array(MAXP).fill(null); S.st = { g, s: 1, d: null, sc: Array(MAXP).fill(0), cfg: { ...CFG0 } };
  let d = ctx.newD(g, starter % n, [...Array(n).keys()]); S.st.d = d; ctx.ensurePriv(); let rounds = 0;
  for (let step = 0; step < 300 && d && d.win == null; step++) {
    if (isSimul(G, d)) { rounds++; const seats = d.pl.map((_, s) => s).filter(s => d.out[s] !== '1'); let scr = useScreen && rounds <= 3;
      for (const s of seats) { const role = d.pl[s], o = S.priv[role] || { gid: d.gid };
        if (rounds <= 2) junk(g, G, d, role);
        let part = null;
        if (scr) { const pv = screen(g, G, d, s); if (pv && pv.role === role && pv.p && pv.p.pick != null) { if (pv.byHost) { part = wire(pv.p); stat[g].host++; } else part = honest(g, G, d, role, pv.p, 'screen'); } }
        if (!part) { let p; try { p = G.botPick ? G.botPick(d, s, 1 + ri(3)) : null; } catch (e) { errs.push(g + ' botPick: ' + String(e).slice(0, 80)); p = null; }
          part = p == null ? { ...o, gid: d.gid, rd: d.rd, pick: NOPICK } : honest(g, G, d, role, { ...o, gid: d.gid, rd: d.rd, pick: p }, 'bot') || { ...o, gid: d.gid, rd: d.rd, pick: NOPICK }; }
        S.priv[role] = part; }
      let nd; try { nd = G.resolve(d, ctx.simulPicks(d).map(x => x === undefined ? null : x)); } catch (e) { errs.push(g + ' resolve: ' + String(e).slice(0, 80)); return; }
      d = nd; }
    else { let nd = null; try { if (G.host) nd = G.host(d); if ((!nd || nd === d) && G.bot) nd = G.bot(d, d.turn, 2); if (!nd || nd === d) { advance(1000); nd = G.host ? G.host(d) : null; }
        if (!nd || nd === d) nd = G.onTimeout ? G.onTimeout(d) : { ...d, turn: ctx.nextSeat(d, d.turn) }; } catch (e) { errs.push(g + ' turn: ' + String(e).slice(0, 80)); return; }
      if (!nd || nd === d) return; d = nd; }
    S.st = { ...S.st, d }; try { ctx.ensurePriv(); } catch (e) {} }
}

const ids = Object.keys(GAMES).filter(g => GAMES[g].resolve && (!ONLY || ONLY.has(g)));
for (const g of ids) { const G = GAMES[g]; stat[g] = { bot: 0, screen: 0, junk: 0, host: 0 };
  if (typeof G.privOk !== 'function') { note(g, 'collects picks (resolve) but has no privOk'); continue; }
  const lo = G.minP || 2, hi = G.maxP || 8, ns = [...new Set([lo, Math.min(hi, 3), Math.min(hi, 4), Math.min(hi, 6), hi])].filter(n => n >= lo);
  for (let r = 0; r < RUNS; r++) for (const n of ns) { play(g, n, r + n, false); if (n === ns[0] || n === ns[ns.length - 1] || r === 0 && n === ns[1]) play(g, n, r, true); } }

const tot = k => ids.reduce((a, g) => a + stat[g][k], 0), noScr = ids.filter(g => !stat[g].screen && !stat[g].host), noBot = ids.filter(g => !stat[g].bot);
if (VERB) for (const g of ids) console.log(`    ${g.padEnd(10)} bot ${String(stat[g].bot).padStart(5)}  screen ${String(stat[g].screen).padStart(4)}  junk ${stat[g].junk}${stat[g].host ? '  (' + stat[g].host + ' picks made by taps the host plays)' : ''}`);
if (VERB && errs.length) { console.log(`    (${errs.length} play errors outside the validators, the first ones:)`); for (const e of [...new Set(errs)].slice(0, 8)) console.log('      ' + e); }
for (const g of noBot) if (!stat[g].screen && !stat[g].host) note(g, 'no pick was made at all: the validator was never asked');
if (fails.length) { console.log(`✗ picks: ${fails.length} (seed ${SEED})`); for (const x of fails) console.log('    ' + x); process.exit(1); }
console.log(`✓ picks: ${ids.length} games, ${tot('bot')} bot picks and ${tot('screen')} screen picks passed their validators, ${tot('junk')} made-up ones were turned down (seed ${SEED})` + (noScr.length ? `; the stand-in player made no pick on the screens of ${noScr.length}: ${noScr.join(' ')}` : ''));
