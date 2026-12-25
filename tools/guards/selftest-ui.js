#!/usr/bin/env node
// Proves check-ui.js: each rule broken on purpose in a scratch clone must fail, and pass again after. A case may name the
// words the guard must answer with, so it fails for the rule it is there for and not for another one.
//   node tools/guards/selftest-ui.js [--repeat=N]
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..'), N = +((process.argv.find(a => a.startsWith('--repeat=')) || '=1').split('=')[1]);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'guards-ui-')); execFileSync('git', ['clone', '-q', '--shared', ROOT, tmp]);
// [exit code, what the guard printed]
const run = () => { try { execFileSync(process.execPath, ['tools/guards/check-ui.js'], { cwd: tmp, stdio: 'pipe' }); return [0, '']; } catch (e) { return [e.status || 1, String(e.stdout || '')]; } };
const add = (f, s) => fs.appendFileSync(path.join(tmp, f), s);
const reset = () => execFileSync('git', ['checkout', '-q', '--', '.'], { cwd: tmp });
// left/right in a stylesheet: the guard holds a count per file that may not grow, and a file that lost some since the baseline
// was written sits under its count. The case adds as many as it takes to pass the count (one, when the file is at it).
const DIR = /(?:^|[;{\s])(?:left|right)\s*:|(?:margin|padding|border)-(?:left|right)\b|text-align\s*:\s*(?:left|right)\b|float\s*:\s*(?:left|right)\b/g;
const grow = (f, rule) => { const base = JSON.parse(fs.readFileSync(path.join(tmp, 'tools/guards/baseline/ui-dirs.json'), 'utf8'))[f] || 0;
  const now = (fs.readFileSync(path.join(tmp, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').match(DIR) || []).length; add(f, '\n' + Array(Math.max(1, base - now + 1)).fill(rule).join('\n') + '\n'); };
const cases = [
  ['new innerHTML sink', () => add('public/js/core.js', '\nfunction zzGuard(el,x){el.innerHTML=x;}\n')],
  ['new insertAdjacentHTML', () => add('public/js/net.js', '\nfunction zzGuard2(el,x){el.insertAdjacentHTML("beforeend",x);}\n')],
  ['player name without escH', () => add('public/js/core.js', '\nconst zzGuard3=()=>`<b>${S.myName}</b>`;\n')],
  ['chat text without escH', () => add('public/js/core.js', '\nconst zzGuard4=m=>`<p>${m.x}</p>`;\n')],
  // markup: a value may stand only in text or inside a double-quoted attribute; an address and a style take no free value
  ['value in an unquoted attribute', () => add('public/js/core.js', '\nconst zzGuard5=x=>`<b data-i=${x}>y</b>`;\n'), 'not in double quotes'],
  ['value in a single-quoted attribute', () => add('public/js/games/quiz.js', "\nconst zzGuard6=x=>`<b title='${x}'>y</b>`;\n"), 'not in double quotes'],
  ['value in an attribute, by + (unquoted)', () => add('public/js/net.js', '\nconst zzGuard7=x=>"<b data-i="+x+">y</b>";\n'), 'not in double quotes'],
  ['non-constant href', () => add('public/js/core.js', '\nconst zzGuard8=x=>`<a href="${x}">y</a>`;\n'), 'does not start with a fixed piece of ours'],
  ['non-constant src, by +', () => add('public/js/games/party.js', "\nconst zzGuard9=x=>'<img src=\"'+x+'\">';\n"), 'does not start with a fixed piece of ours'],
  ['address with a fixed start but not ours', () => add('public/js/core.js', '\nconst zzGuard10=x=>`<a href="https://example.com/${x}">y</a>`;\n'), 'does not start with a fixed piece of ours'],
  ['state value in style without cssV', () => add('public/js/games/more.js', '\nconst zzGuard11=d=>`<i style="width:${d.w}%"></i>`;\n'), 'inside style='],
  ['a second copy of a reviewed style value', () => add('public/js/games/tele.js', '\nconst zzGuard12=(P,x)=>`<i style="--s:${P.speed}">${x}</i>`;\n'), 'inside style='],
  // state: what a peer sent or storage holds goes into the stores only through the cleaner
  ['peer state into S.st', () => add('public/js/net.js', '\nfunction zzGuard13(pr){S.st={...S.st,d:pr.d};}\n'), 'without the cleaner'],
  ['stored state into S.priv', () => add('public/js/core.js', '\nfunction zzGuard14(restore){S.priv=restore.priv;}\n'), 'without the cleaner'],
  ['stored text into S.st', () => add('public/js/core.js', "\nfunction zzGuard15(){S.st=JSON.parse(lsGet(LSK.room)).st;}\n"), 'without the cleaner'],
  ['a backup kept as it came', () => add('public/js/net.js', '\nfunction zzGuard16(o){S.bk=o;}\n'), 'takes only null or the cleaned copy'],
  ['a state checked, then used uncleaned', () => add('public/js/net.js', '\nfunction zzGuard19(x){try{cleanD(x);act(x);}catch(e){}}\n'), 'is called only as a check'],
  ['a new assignment to a state store', () => add('public/js/views.js', '\nfunction zzGuard17(x){S.priv[0]=x;}\n'), 'a new assignment to a state store'],
  ['a file the guard cannot follow', () => add('public/js/games/speed.js', '\nconst zzGuard18=x=>`<b>${x}</b>;\n'), 'cannot follow this file'],
  ['new margin-left', () => grow('public/css/style.css', '.zz-guard{margin-left:4px}'), 'left/right directions'],
  ['new right:', () => grow('public/css/n-hide.css', '.zz-guard{position:absolute;right:0}'), 'left/right directions'] ];
let fail = 0;
for (let r = 0; r < N; r++) for (const [name, brk, want] of cases) { reset(); const [a] = run(); brk(); const [b, said] = run(); reset(); const [c] = run();
  const ok = a === 0 && b !== 0 && c === 0 && (!want || said.includes(want)); if (!ok) fail++;
  if (r === 0 || !ok) console.log(`${ok ? '✓' : '✗'} ${name}: clean=${a} broken=${b} restored=${c}${want && b !== 0 && !said.includes(want) ? ' (failed, but not with «' + want + '»)' : ''}`); }
fs.rmSync(tmp, { recursive: true, force: true });
console.log(fail ? `${fail} case(s) failed` : `all ${cases.length} cases x ${N} passed`); process.exit(fail ? 1 : 0);
