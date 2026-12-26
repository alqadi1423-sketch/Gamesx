// Players who leave at any moment, in every game that goes by turns, alone and in teams: no rule throws, the turn never stops at
// a seat that is out, the round comes to an end, and the winner (or the winner's team) is still in. Bots play, no page.
//   node tools/test/leave.js [--games=a,b] [--seed=1] [--ms=400] [--jobs=3]      exit 1 when something is wrong
const cp = require('child_process'), vm = require('vm'), A = Object.fromEntries(process.argv.slice(2).map(a => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? '1']; }));
if (!A.part) { const J = +(A.jobs || 3); let left = J, bad = 0, games = 0, runs = 0; const t0 = Date.now();
  for (let i = 0; i < J; i++) { const c = cp.fork(__filename, [...process.argv.slice(2), `--part=${i}/${J}`]); c.on('message', m => { games += m.games; runs += m.runs; bad += m.bad; for (const l of m.lines) console.log('  ' + l); });
    c.on('exit', code => { if (code) bad++; if (!--left) { console.log(`${bad ? '✗' : '✓'} leave: ${games} games, ${runs} rounds with players leaving, ${bad} faults (${Math.round((Date.now() - t0) / 1000)} s)`); process.exit(bad ? 1 : 0); } }); }
} else {
  const [pi, pn] = A.part.split('/').map(Number), ctx = require('../guards/load.js').load(), run = s => vm.runInContext(s, ctx);
  let rs = (+(A.seed || 1) * 7919 + pi) >>> 0; const rnd = () => { rs = rs + 0x6D2B79F5 | 0; let t = Math.imul(rs ^ rs >>> 15, 1 | rs); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  ctx.Math = Object.assign(Object.create(Math), { random: rnd });
  run('stopGames();render=function(){};window.render=render;publish=function(){};queueSimul=function(){};sfx=function(){};buzz=function(){};toast=function(){};window.toast=toast;');
  const S = ctx.__G.S, GAMES = ctx.__G.GAMES, [CFG0, MAXP, out, fitN, isSimul] = ['CFG0', 'MAXP', 'outSeats', 'fitN', 'isSimul'].map(run), fix = run('teamFix'), lines = []; let games = 0, runs = 0, bad = 0;
  const ids = Object.keys(GAMES).filter(g => !GAMES[g].off && GAMES[g].bot && (!A.games || A.games.split(',').includes(g))).filter((_, i) => i % pn === pi);
  for (const g of ids) { const G = GAMES[g], F = {}; let k = 0; const hit = (x, ex) => { (F[x] = F[x] || [0, ex])[0]++; };
    for (const [n, teams] of [[3, 0], [4, 2], [6, 2]]) { if (!fitN(g, n) || teams && G.teams === 'none') continue;
      for (const end = Date.now() + +(A.ms || 250); Date.now() < end;) { S.mode = 'local'; S.me = null; S.localN = n; S.bots = {}; for (let i = 0; i < n; i++) S.bots[i] = 2; S.priv = Array(MAXP).fill(null); S.st = { g, s: 1, d: null, sc: Array(MAXP).fill(0), cfg: { ...CFG0, teams } }; ctx.resetUI();
        let d = ctx.newD(g, k % n, [...Array(n).keys()]), i = 0, odd = false; S.st.d = d; ctx.ensurePriv(); if (teams && !d.tm || isSimul(G, d)) break;
        try { for (; i < 4000 && d.win == null && Date.now() < end + 1500; i++) { if (isSimul(G, d)) { odd = true; break; } let nd; const al = d.pl.map((_, s) => s).filter(s => d.out[s] !== '1');
          if (rnd() < .04 && al.length > 1) nd = out(d, [al[Math.floor(rnd() * al.length)]]);
          else { nd = G.bot(d, d.turn, 2); if (!nd || nd === d) nd = G.host && G.host(d) || G.onTimeout && G.onTimeout(d); if (!nd || nd === d) { odd = true; break; } }// (waits for its clock or for a tap: not for this test)
          nd = fix(nd); if (nd.win == null && nd.out[nd.turn] === '1' && !G.noTurn) hit('turn', `turn ${nd.turn}, out ${nd.out}`); d = nd; S.st = { ...S.st, s: S.st.s + 1, d }; ctx.ensurePriv(); }
          if (!odd) { if (d.win == null) { if (i >= 4000) hit('ends', `${n} players${teams ? ' in teams' : ''}, out ${d.out}`); } else if (typeof d.win === 'number' && !G.outDone && !d.pl.some((_, s) => d.out[s] !== '1' && (s === d.win || d.tm && d.tm[s] === d.tm[d.win]))) hit('winner', `out ${d.out}, won ${d.win}`); }
        } catch (e) { hit('threw', String(e && e.stack || e).split('\n').slice(0, 2).join(' ').slice(0, 170)); }
        k++; if (odd && k > 3) break; } }
    if (k) games++; runs += k; for (const x in F) { bad++; lines.push(`${x.padEnd(7)} ${g.padEnd(10)} ${F[x][0]} of ${k}: ${F[x][1]}`); } }
  process.send({ games, runs, bad, lines }, () => process.exit(0)); }
