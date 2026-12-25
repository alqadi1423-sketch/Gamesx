// node tools/test/q-cell-unit.js : «تحدي الخلية» rules with no browser (q-cell-core.js, q-cell-data.js). Ends with QCELL OK.
'use strict';
global.QC_BANK = require('../../public/js/games/q-cell-data.js');
const FAIR = require('../../public/js/fair.js');
const QC = require('../../public/js/games/q-cell-core.js');
// the big bank: every letter file, as the game loads it
{ const fs = require('fs'), dir = require('path').join(__dirname, '../../public/data/qcell'); let n = 0;
  if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir).filter(f => /^\d+\.txt$/.test(f))) n += QC.add(fs.readFileSync(require('path').join(dir, f), 'utf8'));
  console.log('big bank', n, 'questions'); }
let fails = 0; const ok = (c, ...m) => { if (!c) { fails++; console.log('FAIL', ...m); } };
let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const eng = n => ({ pl: [...Array(n).keys()], out: '0'.repeat(n), st: 0, gid: 1, turn: 0, win: null });

// 1. the bank: every letter has questions, every choice starts with its letter, one right choice, no answer twice
const B = QC.bank(); const per = {}; const seen = new Map();
const fl = s => { const f = QC.first(s); return 'أإآ'.includes(f) ? 'ا' : f; };
for (const [k, q] of B.entries()) { per[q.L] = (per[q.L] || 0) + 1;
  for (const o of [q.a, ...q.w]) ok(fl(o) === q.L, 'bank', k, o, 'does not start with', q.L);
  ok(new Set([q.a, ...q.w].map(QC.key)).size === 4, 'bank', k, 'choices repeat');
  ok(q.t.endsWith('؟'), 'bank', k, 'question mark'); ok(QC.typedOk(q.a, q.a, q.v, q.w), 'bank', k, 'answer fails itself');
  for (const w of q.w) ok(!QC.typedOk(w, q.a, q.v, q.w), 'bank', k, 'wrong choice passes', w);
  const ak = QC.key(q.a); ok(!seen.has(ak), 'bank', k, 'answer twice', q.a, seen.get(ak)); seen.set(ak, k); }
for (const L of QC.LETTERS) ok((per[L] || 0) >= 10, 'letter', L, 'has', per[L] || 0, 'questions');
console.log('bank', B.length, 'questions,', Object.keys(per).length, 'letters');

// 2. typed answers
ok(QC.typedOk('الرياض', 'الرياض', []), 'typed exact'); ok(QC.typedOk('رياض', 'الرياض', []), 'typed without ال');
ok(QC.typedOk('الرّياض', 'الرياض', []), 'typed with tashkeel'); ok(QC.typedOk('مكه', 'مكة', []), 'typed ه for ة');
ok(QC.typedOk('اسطنبول', 'إسطنبول', []), 'typed hamza'); ok(QC.typedOk('اسطمبول', 'إسطنبول', []), 'one slip in 5+ letters');
ok(!QC.typedOk('طريف', 'الطائف', [], ['طريف']), 'a wrong choice never passes'); ok(!QC.typedOk('', 'الرياض', []), 'empty');
ok(!QC.typedOk('جده', 'جدة', [], ['جازان']) === false, 'جده is جدة'); ok(!QC.typedOk('بيت', 'بنت', []), 'no slip in 3 letters');

// 3. the hex rule: a full board has exactly one joined side
for (const n of [4, 5]) for (let t = 0; t < 3000; t++) { let o = ''; for (let i = 0; i < n * n; i++) o += rnd() < .5 ? '0' : '1';
  const a = !!QC.path(o, n, 0), b = !!QC.path(o, n, 1); if (a === b) { ok(false, 'hex rule', n, o); break; } }
ok(QC.need('.'.repeat(25), 5, 0) === 5 && QC.need('.'.repeat(25), 5, 1) === 5, 'need on an empty board');

// 4. a buzz round, step by step
const T0 = 1e6; let d = QC.setup(eng(4), { md: 'buzz', rnd });
ok(d.ph === 'set' && d.sx.join('') === '0101', 'setup sides', d.sx);
d = QC.setOpt(d, 'n', 4); d = QC.setOpt(d, 'am', 'opt'); ok(d.n === 4, 'board 4'); ok(QC.setOpt(d, 'gm', 'host') === d, 'online has no presenter');
d = QC.begin(d, rnd); ok(d.ph === 'pick' && d.L.length === 16 && new Set(d.L).size === 16, 'board letters');
const pick = d.sd; const other = 1 - pick; const pSeat = d.sx.indexOf(pick), oSeat = d.sx.indexOf(other);
ok(QC.choose(d, oSeat, 0, rnd, T0) === d, 'the other side cannot pick');
d = QC.choose(d, pSeat, 5, rnd, T0); ok(d.ph === 'q' && d.q.c === 5 && d.q.o.length === 4 && d.q.o[d.q.A] === d.q.a, 'question open');
ok(fl(d.q.a) === d.L[5], 'question for the cell letter');
const m = QC.mask(d); ok(m.q.A === -1 && m.q.a === '' && m.q.k === -1 && m.q.v.length === 0, 'mask hides the answer');
ok(m.q.o.length === 4 && m.q.t === d.q.t, 'mask keeps the question and choices');
d = QC.buzz(d, oSeat, T0 + 100); ok(d.ph === 'q' && d.q.bz.length === 1 && d.q.bw === T0 + 100 + FAIR.W, 'a press opens the window');
ok(QC.tick(d, rnd, T0 + 100 + FAIR.W - 1) === d, 'the window stays open until W');
d = QC.tick(d, rnd, T0 + 100 + FAIR.W); ok(d.ph === 'ans' && d.q.by === oSeat && d.q.at === other, 'buzz');
ok(QC.buzz(d, pSeat, T0 + 120 + FAIR.W) === d, 'a press after the window does nothing');
ok(QC.answer(d, pSeat, d.q.A, rnd, T0 + 200) === d, 'only the buzzer answers');
const wrong = [0, 1, 2, 3].find(j => j !== d.q.A);
d = QC.answer(d, oSeat, wrong, rnd, T0 + 300); ok(d.ph === 'ans' && d.q.at === pick && d.q.by === -1 && d.q.x.includes(wrong), 'steal to the other side');
ok(QC.answer(d, pSeat, wrong, rnd, T0 + 350) === d, 'a crossed choice cannot be tapped');
const A = d.q.A; d = QC.answer(d, pSeat, A, rnd, T0 + 400); ok(d.o[5] === String(pick) && d.ph === 'pick' && d.sd === pick, 'steal wins the cell, winner picks', d.o, d.sd);
ok(d.lg && d.lg.w === pick && d.lg.a, 'last question shown');
// nobody presses: the clock
d = QC.choose(d, pSeat, 6, rnd, T0 + 1000); d = QC.tick(d, rnd, T0 + 1000 + QC.T.buzz + 1); ok(d.ph === 'pick' && d.o[6] === '.' && d.lg.how === 'time', 'buzz clock');
ok(d.sd === 1 - pick, 'nobody won: the other side picks');
// a typed answer
let ty = QC.setOpt(QC.setup(eng(2), { md: 'buzz', rnd }), 'am', 'type'); ty = QC.begin(ty, rnd);
ty = QC.choose(ty, ty.sx.indexOf(ty.sd), 0, rnd, T0); ty = QC.buzz(ty, 0, T0); ty = QC.tick(ty, rnd, T0 + FAIR.W); const tyAns = ty.q.a;
ty = QC.answer(ty, 0, tyAns.replace(/^ال/, ''), rnd, T0 + 10); ok(ty.o[0] === String(ty.sx[0]), 'typed right answer takes the cell');

// 4b. the fastest press answers, not the first to reach the host (fair.js; the owner: «صاحب الغرفه دائم ضغطته تسبق الباقين»)
ok(FAIR.eff(500, 900) === 500, 'eff: a plausible report counts as sent');
ok(FAIR.eff(40, 900) === Math.max(FAIR.FLOOR, 900 - FAIR.NET), 'eff: no more network delay than NET');
ok(FAIR.eff(40, 150) === FAIR.FLOOR, 'eff: under the human floor counts as the floor');
ok(FAIR.eff(2000, 900) === 900, 'eff: never more than the host saw');
ok(FAIR.eff(null, 700) === 700 && FAIR.eff(undefined, 700) === 700 && FAIR.eff(NaN, 700) === 700 && FAIR.eff(-5, 700) === 700, 'eff: no report (old app, bot) counts what the host saw');
ok(FAIR.eff(300, null) === 300, 'eff: no host time, the report');
ok(FAIR.pick([{ s: 1, r: 400, a: 10 }, { s: 2, r: 300, a: 50 }, { s: 3, r: 350, a: 5 }]).s === 2, 'pick: smallest time');
ok(FAIR.pick([{ s: 1, r: 300, a: 50 }, { s: 2, r: 300, a: 20 }]).s === 2, 'pick: a tie goes to the earlier arrival');
ok(FAIR.pick([{ s: 1, r: 300, a: 20 }, { s: 2, r: 300, a: 20 }]).s === 1, 'pick: a full tie goes to the one listed first');
ok(FAIR.pick([{ s: 1, r: 200, a: 20 }, { s: 2, r: 300, a: 20 }], s => s !== 1).s === 2, 'pick: a seat that left is passed over');
ok(FAIR.pick([]) === null, 'pick: none');
{ const l = FAIR.add([], 1, 300, 400, 10); ok(FAIR.add(l, 1, 100, 400, 11) === l, 'add: a seat presses once'); ok(FAIR.closeAt(l) === 10 + FAIR.W, 'closeAt'); }
const fq = () => { let x = QC.begin(QC.setup(eng(4), { md: 'buzz', rnd }), rnd); return QC.choose(x, x.sx.indexOf(x.sd), 3, rnd, T0); };
{ // the host (seat 0) presses at 900 ms; a player on a slow line (seat 1) pressed at 700 ms on his phone, it reaches the host 250 ms later
  let x = fq(); x = QC.buzz(x, 0, T0 + 900, 900, 900); x = QC.buzz(x, 1, T0 + 1150, 700, 1150);
  ok(x.ph === 'q' && x.q.bz.length === 2, 'two presses in the window'); x = QC.tick(x, rnd, T0 + 900 + FAIR.W);
  ok(x.ph === 'ans' && x.q.by === 1, 'the faster player beats the host', x.q.by);
  // the reverse: the host is faster
  let y = fq(); y = QC.buzz(y, 1, T0 + 1000, 800, 1000); y = QC.buzz(y, 0, T0 + 1100, 1100 - 400, 1100); y = QC.tick(y, rnd, T0 + 1000 + FAIR.W);
  ok(y.q.by === 0, 'the faster host beats the player', y.q.by);
  // the same rule for the host's own press: a host that claims too little is clamped like anyone
  let z = fq(); z = QC.buzz(z, 1, T0 + 2900, 1950, 2900); z = QC.buzz(z, 0, T0 + 3000, 50, 3000); z = QC.tick(z, rnd, T0 + 2900 + FAIR.W);
  ok(z.q.bz[1].r === 3000 - FAIR.NET && z.q.by === 1, 'a claim of more network delay than NET is clamped', z.q.bz);
  // floor: two claims under the floor both count as the floor, then the earlier arrival
  let f = fq(); f = QC.buzz(f, 2, T0 + 300, 10, 300); f = QC.buzz(f, 3, T0 + 320, 1, 320); f = QC.tick(f, rnd, T0 + 300 + FAIR.W);
  ok(f.q.bz.every(e => e.r === FAIR.FLOOR) && f.q.by === 2, 'floor, then the earlier arrival', f.q.bz);
  // a late press (after the window) with a smaller time does not overturn the answer given
  let l = fq(); l = QC.buzz(l, 2, T0 + 2000, 1500, 2000); const lw = l.q.bw; l = QC.buzz(l, 3, lw + 1, 200, lw + 1 - T0);
  ok(l.ph === 'ans' && l.q.by === 2, 'a press after the window closes does not count', l.q.by);
  ok(QC.buzz(l, 3, lw + 50, 100, 2100) === l, 'and nothing after');
  // a duplicate press does not move the time or the window
  let u = fq(); u = QC.buzz(u, 1, T0 + 500, 500, 500); const u1 = QC.buzz(u, 1, T0 + 600, 130, 600); ok(u1 === u, 'a second press of the same seat is ignored');
  // no report (an older app, or a bot): the host's own sight of it (since t0 by default)
  let b = fq(); b = QC.buzz(b, 3, T0 + 1300); ok(b.q.bz[0].r === 1300, 'no report counts the time since the question', b.q.bz);
  // the buzzer left during the window: the next fastest answers; nobody left: the question stays open
  let g = fq(); g = QC.buzz(g, 1, T0 + 500, 400, 500); g = QC.buzz(g, 2, T0 + 600, 450, 600); g = QC.tick({ ...g, out: '0100' }, rnd, T0 + 500 + FAIR.W);
  ok(g.q.by === 2, 'a buzzer who left is passed over', g.q.by);
  let n = fq(); n = QC.buzz(n, 1, T0 + 500, 400, 500); n = QC.tick({ ...n, out: '0100' }, rnd, T0 + 500 + FAIR.W); ok(n.ph === 'q' && !n.q.bz.length && !n.q.bw, 'nobody left: still open');
  // the window closes even on the question clock, and the press still counts
  let c = fq(); c = QC.buzz(c, 1, T0 + QC.T.buzz - 10, 9000, QC.T.buzz - 10); c = QC.tick(c, rnd, T0 + QC.T.buzz + 1); ok(c.ph === 'ans' && c.q.by === 1, 'a press just before the clock counts');
  // the window key: only while a question waits for presses, and the answer stays hidden with presses in
  ok(QC.fairKey(fq()) && QC.fairKey(x) === null, 'fairKey');
  const mk = QC.mask(QC.buzz(fq(), 1, T0 + 500, 400, 500)); ok(mk.q.A === -1 && mk.q.a === '' && mk.q.bz.length === 1, 'mask with presses in');
  ok(QC.canBuzz(QC.buzz(fq(), 1, T0 + 500, 400, 500), 1) === false && QC.canBuzz(QC.buzz(fq(), 1, T0 + 500, 400, 500), 2), 'canBuzz once a seat');
  // 1000 random rounds: the winner is always the smallest counted time among the presses that reached the window
  let bad = 0; for (let t = 0; t < 1000; t++) { let r = fq(); const P = [0, 1, 2, 3].map(s => ({ s, rt: 150 + Math.floor(rnd() * 900), lat: s === 0 ? 0 : Math.floor(rnd() * 300) }));
    const arr = P.map(p => ({ ...p, at: T0 + p.rt + p.lat * 2 })).sort((a, b) => a.at - b.at); const close = arr[0].at + FAIR.W;
    for (const p of arr) r = QC.buzz(r, p.s, p.at, p.rt, p.at - T0);
    r = QC.tick(r, rnd, close); const inW = arr.filter(p => p.at < close); const best = inW.reduce((b, p) => p.rt < b.rt || p.rt === b.rt && p.at < b.at ? p : b);
    if (r.q.by !== best.s) bad++; }
  ok(bad === 0, 'random windows pick the fastest', bad); }

// 4b. no advantage for anyone (fair.js): typed guesses ranked by counted time, equal ones share the rank, ties never by seat
{ const R = FAIR.rank([{ s: 0, r: 500, a: 10 }, { s: 3, r: 300, a: 40 }, { s: 1, r: 300, a: 40 }, { s: 2, r: 300, a: 20 }]);
  ok(R.map(x => x.s).join() === '2,3,1,0' && R.map(x => x.k).join() === '0,1,1,3', 'rank: time, then arrival; full ties share a rank', JSON.stringify(R));
  ok(FAIR.rank([{ s: 0, r: 200, a: 5 }, { s: 1, r: 100, a: 9 }], s => s !== 1)[0].s === 0, 'rank: a seat that left is left out');
  const l = FAIR.add([], 2, 300, 400, 1000); ok(FAIR.open(l, 1000 + FAIR.W - 1) && !FAIR.due(l, 1000 + FAIR.W - 1) && FAIR.due(l, 1000 + FAIR.W) && !FAIR.open([], 5), 'open / due');
  ok(FAIR.own(40) === FAIR.FLOOR && FAIR.own(300.4) === 300 && FAIR.own(-1) === null && FAIR.own('x') === null, 'own: a phone time never under the floor');
  ok(FAIR.own(0, 1500) === 1500 - FAIR.NET && FAIR.own(300, 1200) === 300 && FAIR.own(0, 400) === FAIR.FLOOR && FAIR.own(900, 200) === 900 && FAIR.own(0, null) === FAIR.FLOOR && FAIR.own('x', 500) === null, 'own: where the host saw the round, never better than what it saw less NET (and what it saw is no ceiling)');
  // equal entries come out in a random order: over many runs each seat is first about as often (never the lower seat always)
  const first = [0, 0, 0]; for (let t = 0; t < 3000; t++) first[FAIR.sortFair([{ s: 0, ms: 200 }, { s: 1, ms: 200 }, { s: 2, ms: 200 }, { s: 3, ms: 900 }], (a, b) => a.ms - b.ms)[0].s]++;
  ok(first.every(x => x > 850), 'sortFair: a tie goes to a random seat', first.join());
  ok(FAIR.sortFair([{ s: 1, ms: 300 }, { s: 0, ms: 200 }], (a, b) => a.ms - b.ms)[0].s === 0, 'sortFair: still in the game\'s order');
  ok(FAIR.sortFair(null, () => 0).length === 0, 'sortFair: nothing'); }

// 5. turn mode: picking goes side by side; host mode: the presenter judges
let tu = QC.begin(QC.setup(eng(2), { md: 'turn', rnd }), rnd); const s0 = tu.sd;
tu = QC.choose(tu, tu.turn, 0, rnd, T0); ok(tu.ph === 'ans' && tu.q.at === s0 && tu.turn === tu.sx.indexOf(s0), 'turn: the picking side answers');
tu = QC.answer(tu, tu.turn, tu.q.A, rnd, T0 + 1); ok(tu.o[0] === String(s0) && tu.sd === 1 - s0, 'turn: the other side picks next even after a right answer');
let ho = QC.setOpt(QC.setup(eng(4), { md: 'turn', rnd }), 'gm', 'host'); ok(ho.gm === 'host', 'local presenter'); ho = QC.begin(ho, rnd);
ho = QC.choose(ho, -1, 3, rnd, T0); ok(ho.ph === 'ans' && !ho.q.dl, 'host: no clock');
const k1 = ho.q.k; ho = QC.another(ho, rnd, T0); ok(ho.q.c === 3 && ho.uk.length === 2, 'host: another question', k1, ho.q.k);
ho = QC.judge(ho, 1, rnd, T0); ok(ho.o[3] === '1' && ho.sd === 1, 'host: judged to side 1, it picks');
let hb = QC.setOpt(QC.setup(eng(2), { md: 'turn', bots: { 1: true }, rnd }), 'gm', 'host'); ok(hb.gm === 'turn', 'no presenter against bots');

// 6. rounds and the match: a side that joins its edges takes the round, two rounds the match
let r = QC.begin(QC.setup(eng(2), { md: 'host', rnd }), rnd); r = { ...r, gm: 'host' };
const fill = (d, side) => { const n = d.n; for (let y = 0; y < n; y++) { const c = side === 0 ? y * n : y; if (d.o[c] !== '.') continue; d = QC.choose({ ...d, sd: side }, -1, c, rnd, T0); d = QC.judge(d, side, rnd, T0); if (d.ph !== 'pick') break; } return d; };
r = fill(r, 0); ok(r.ph === 'rend' && r.rw[0] === 1 && r.hl && r.hl.length >= r.n, 'round to side 0', r.ph, r.rw);
r = QC.tick(r, rnd, T0 + QC.T.rend + 1); ok(r.ph === 'pick' && r.rn === 2 && r.sd === 1 && r.o === '.'.repeat(25), 'next round, the loser picks');
r = fill(r, 0); ok(r.win != null && r.wins.every(s => r.sx[s] === 0) && r.rw[0] === 2, 'match to side 0');

// 7. a player leaves
let lv = QC.begin(QC.setup(eng(2), { md: 'buzz', rnd }), rnd); lv = QC.onLeave({ ...lv, out: '10' }); ok(lv.win === 1 && lv.en === 'lf', 'side with nobody left loses');
let lv4 = QC.begin(QC.setup(eng(4), { md: 'buzz', rnd }), rnd); lv4 = QC.onLeave({ ...lv4, out: '1000' }); ok(lv4.win == null && lv4.turn !== 0, 'turn moves off a gone seat');

// 8. bots: whole matches end, and the hard bot beats the easy one
function botMatch(l0, l1, n) { let d = QC.begin(QC.setOpt(QC.setup(eng(2), { md: 'turn', bots: { 0: true, 1: true }, rnd }), 'n', n), rnd); let t = T0;
  for (let k = 0; k < 2000 && d.win == null; k++) { t += 3000; const s = d.turn, lv = d.sx[s] === 0 ? l0 : l1;
    if (d.ph === 'pick') d = QC.choose(d, s, QC.botCell(d, d.sd, lv, rnd), rnd, t);
    else if (d.ph === 'ans') d = QC.answer(d, s, QC.botAnswer(d, lv, rnd), rnd, t);
    else if (d.ph === 'rend') d = QC.next(d, rnd); }
  return d.win == null ? -1 : d.sx[d.win]; }
let w3 = 0, end = 0; const N = 300; for (let g = 0; g < N; g++) { const a = g % 2, w = botMatch(a ? 1 : 3, a ? 3 : 1, g % 3 ? 5 : 4); if (w >= 0) end++; if (w === (a ? 1 : 0)) w3++; }
ok(end === N, 'every bot match ends', end); ok(w3 / N >= .75, 'hard bot beats easy', w3 / N); console.log('hard vs easy', (w3 / N).toFixed(2));
let w2 = 0; for (let g = 0; g < N; g++) { const a = g % 2, w = botMatch(a ? 2 : 3, a ? 3 : 2, 5); if (w === (a ? 1 : 0)) w2++; } ok(w2 / N >= .55, 'hard bot beats medium', w2 / N); console.log('hard vs medium', (w2 / N).toFixed(2));

console.log(fails ? 'QCELL FAILURES ' + fails : 'QCELL OK'); process.exit(fails ? 1 : 0);
