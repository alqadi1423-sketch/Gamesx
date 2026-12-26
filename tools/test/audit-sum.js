'use strict';
// Reads the files of tools/test/audit.js and groups what was found: by rule, then by the place in the page it comes from
// (parent class > element.class). One line a kind with the number of games that have it, so a fault shows as a class.
// node tools/test/audit-sum.js a1.json [a2.json …] [--top=14] [--json]
const fs = require('fs'); const files = process.argv.slice(2).filter(a => !a.startsWith('--'));
const A = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const m = /^--([^=]+)(?:=(.*))?$/.exec(a); return [m[1], m[2] ?? '1']; })); const TOP = +(A.top || 14);
const R = {}; let E = []; for (const f of files) { const d = JSON.parse(fs.readFileSync(f, 'utf8')); Object.assign(R, d.res); E = E.concat(d.errs); }
const both = r => ['a', 'b'].map(k => r[k]).filter(m => m && !m.none); const out = {};
console.log(`games ${Object.keys(R).length}, page errors ${E.length}${E.length ? ' ' + JSON.stringify(E.slice(0, 5)) : ''}`);
const failed = Object.keys(R).filter(g => R[g].fail); if (failed.length) console.log('could not be looked at:', failed.join(' '));
function table(name, key, fmt) { const by = new Map();
  for (const g in R) { const seen = new Set(); for (const m of both(R[g])) for (const sig in (m[key] || {})) { if (seen.has(sig)) continue; seen.add(sig); const e = by.get(sig) || [new Set(), null]; e[0].add(g); e[1] = m[key][sig]; by.set(sig, e); } }
  const rows = [...by].sort((a, b) => b[1][0].size - a[1][0].size), games = new Set(rows.flatMap(r => [...r[1][0]])); out[key] = { kinds: rows.length, games: games.size };
  console.log(`\n== ${name}: ${rows.length} kinds in ${games.size} games`);
  for (const [sig, [gs, v]] of rows.slice(0, TOP)) console.log(`  ${String(gs.size).padStart(3)} games  ${sig.padEnd(44)} ${fmt(v)}  e.g. ${[...gs].sort().slice(0, 6).join(' ')}`); }
table('tiny text (under 10.5 px)', 'tiny', v => `min ${v[1]}px «${v[2]}»`);
table('low contrast', 'contrast', v => `${v[1]}:1 «${v[2]}»`);
table('small controls (under 32 px)', 'tap', v => `min ${v[1]}px`);
table('phone emoji left', 'emoji', v => `«${v[1]}»`);
table('not the house font', 'font', v => String(v));
table('controls cut by the board', 'cut', v => String(v));
table('an outline that is cut', 'clip', v => String(v));
const over = [...new Set(Object.keys(R).filter(g => both(R[g]).some(m => m.over[0] > 2 || m.over[1] > 2)))]; out.over = over.length; console.log(`\n== the board scrolls: ${over.length} ${over.join(' ')}`);
const gap = Object.keys(R).map(g => [Math.max(0, ...both(R[g]).map(m => m.gap[0])), g]).sort((a, b) => b[0] - a[0]); out.gap = gap.filter(x => x[0] > .35).length;
console.log(`\n== largest empty band over 35% of the board: ${out.gap} games; ${gap.slice(0, 30).map(x => x[1] + ' ' + x[0]).join(', ')}`);
const loops = new Set(); for (const g in R) for (const m of both(R[g])) for (const s of m.loops || []) loops.add(g + ' ' + s); out.loops = loops.size; console.log(`\n== animations that never end: ${loops.size} ${[...loops].slice(0, 20).join(', ')}`);
console.log(`\n== main-thread ms in a still second: ${Object.keys(R).map(g => [R[g].idle || 0, g]).sort((a, b) => b[0] - a[0]).slice(0, 12).map(x => x[1] + ' ' + x[0]).join(', ')}`);
const kit = new Set(), other = new Set(); for (const g in R) for (const m of both(R[g])) for (const x of m.svg || []) (x[4] ? kit : other).add(g); for (const g of kit) other.delete(g);
console.log(`\n== drawn scenes from the scene kit: ${kit.size}; other large drawings: ${other.size} ${[...other].sort().join(' ')}`);
if (A.json) fs.writeFileSync(A.json === '1' ? 'audit-sum.json' : A.json, JSON.stringify(out));
