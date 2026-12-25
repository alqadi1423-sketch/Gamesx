#!/usr/bin/env node
// Game guards for docs/rules.md: loads every game the way the page does (tools/guards/load.js, no browser) and checks
//   1. each game has its rules in HELP and its log docs/games/<id>.md
//   2. player limits: minP between 2 and 8 (absent = 2), maxP absent or at most 8; nP (exact numbers, as 4 or 6) runs from minP to maxP
//   3. a game with something hidden from other seats uses one of the engine's secrecy hooks, and every field it names in
//      `hide` is in its first state (a name the state does not have hides nothing)
//   4. core.js names no game id outside the lists written below
//   5. a win is worth one session point in every game: no game sets its own (dsc, wpts)
//   6. a game whose rounds collect picks from the players (resolve) checks every pick a phone hands in (privOk): without
//      it the host takes whatever comes. That each validator lets through what its own game makes is check-picks.js
// Games stopped by the owner (STOPPED in core.js) are outside every guard; the one check on them is that each still has
// its code and its log, so it can be brought back.
//   node tools/guards/check-games.js
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), PUB = process.env.ROOT || path.join(ROOT, 'public');
const { load } = require('./load.js');

// How "it has a secret" is read from the engine (see docs/review-guards.md):
//  - viewer:  on one phone the screen is covered between players, so something must stay hidden online too
//  - privInit: the game keeps a private part per seat
//  - resolve / simulNow: players pick at the same time, the picks stay hidden until the reveal
// The engine keeps these secret through: privInit (each seat's part is sealed to it), resolve/simulNow (sealed picks),
// hide / mask / privShow (fields of the shared state hidden or shown per seat). `net` is not one of them: it says which taps
// the host plays for a seat and hides nothing by itself (views.js viewOf hides through mask and hide alone).
const SECRET_SIGNS = ['viewer', 'privInit', 'resolve', 'simulNow'];
const SECRET_HOOKS = ['privInit', 'resolve', 'simulNow', 'hide', 'mask', 'privShow'];
// What `hide` names and the game's first state (the engine's own newD) does not have: viewOf hides only the fields it finds,
// and a per-seat field only when it is a list, so a misspelt name would send the secret to every phone and nothing would say so.
const hideGaps = (ctx, id, g) => { const n = g.minP == null ? 2 : g.minP, NONE = ' (nothing would be hidden)'; let d;
  try { d = ctx.newD(id, 0, Array.from({ length: n }, (_, i) => i)); if (!d || typeof d !== 'object') throw new Error('no state'); } catch (e) { return [`cannot be checked: the game's first state could not be built (${String(e).slice(0, 80)})`]; }
  return [...(g.hide.seat || []).filter(f => !Array.isArray(d[f])).map(f => `names "${f}", which is not a list with a place for each seat in the game's first state${NONE}`),
    ...(g.hide.all || []).filter(f => !(f in d)).map(f => `names "${f}", which the game's first state does not have${NONE}`)]; };

// core.js may name a game id only inside these declarations (the per-mode lists) ...
const CORE_LISTS = /^\s*const\s+(NOLOCAL|NOBOT|NEWG|UPG|STOPPED)\s*=/;
// ... or where the word is not a game: CSS class or modal names that happen to match a game id.
const CORE_WORDS = { cats: 'CSS class of the category chips', react: 'name of the quick-reaction sheet and its button' };

const out = [];
const coreSrc = fs.readFileSync(path.join(PUB, 'js', 'core.js'), 'utf8');
const sm = /const\s+STOPPED\s*=\s*new Set\(\[([^\]]*)\]\)/.exec(coreSrc), STOPPED = new Set(sm ? [...sm[1].matchAll(/["']([a-z0-9_]+)["']/g)].map(m => m[1]) : []);
const gameSrc = fs.readdirSync(path.join(PUB, 'js', 'games')).map(f => fs.readFileSync(path.join(PUB, 'js', 'games', f), 'utf8')).join('\n');
for (const id of STOPPED) {
  if (!new RegExp(`GAMES\\.${id}\\s*=`).test(gameSrc)) out.push(`stopped game ${id}: its code is gone (GAMES.${id}= in public/js/games), it can no longer be brought back`);
  if (!fs.existsSync(path.join(ROOT, 'docs', 'games', id + '.md'))) out.push(`stopped game ${id}: its log docs/games/${id}.md is gone`); }
const ctx = load(), G = ctx.__G && ctx.__G.GAMES, H = (ctx.__G && ctx.__G.HELP) || {};
if (!G || !Object.keys(G).length) { console.log('✗ could not load the games'); process.exit(1); }
for (const [id, g] of Object.entries(G)) { if (STOPPED.has(id)) continue;
  if (!H[id] || !String(H[id]).trim()) out.push(`${id}: no rules in HELP`);
  if (!fs.existsSync(path.join(ROOT, 'docs', 'games', id + '.md'))) out.push(`${id}: no log docs/games/${id}.md`);
  const minP = g.minP == null ? 2 : g.minP;
  if (!(Number.isInteger(minP) && minP >= 2 && minP <= 8)) out.push(`${id}: minP ${g.minP} is not between 2 and 8`);
  if (g.maxP != null && !(Number.isInteger(g.maxP) && g.maxP >= minP && g.maxP <= 8)) out.push(`${id}: maxP ${g.maxP} is above 8 or below minP`);
  if (g.nP && !(Array.isArray(g.nP) && g.nP.length > 1 && g.nP[0] === minP && g.nP[g.nP.length - 1] === g.maxP)) out.push(`${id}: nP (the exact numbers of players) does not start at minP and end at maxP`);
  if (SECRET_SIGNS.some(k => g[k] != null) && !SECRET_HOOKS.some(k => g[k] != null)) out.push(`${id}: has a secret (${SECRET_SIGNS.filter(k => g[k] != null).join(', ')}) but no secrecy hook`);
  if (g.hide) for (const x of hideGaps(ctx, id, g)) out.push(`${id}: hide ${x}`);
  if (g.resolve && typeof g.privOk !== 'function') out.push(`${id}: its rounds collect picks (resolve) but it has no privOk to check a pick a player hands in`);
}
const ids = new Set(Object.keys(G).filter(i => !STOPPED.has(i))), core = coreSrc.split('\n');
core.forEach((l, n) => { if (CORE_LISTS.test(l)) return;
  for (const m of l.matchAll(/['"`]([a-z][a-z0-9_]{1,11})['"`]/g)) if (ids.has(m[1]) && !CORE_WORDS[m[1]]) out.push(`public/js/core.js:${n + 1}: names the game "${m[1]}"`); });
for (const m of gameSrc.matchAll(/[,{]\s*(dsc|wpts)\s*:/g)) out.push(`a game sets ${m[1]}: a win is worth one session point in every game`);
if (out.length) { console.log(`✗ games: ${out.length}`); for (const x of out) console.log('    ' + x); process.exit(1); }
console.log(`✓ games: ${ids.size} games checked, ${STOPPED.size} stopped games still have their code and log`);
