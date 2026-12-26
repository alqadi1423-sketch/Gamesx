#!/usr/bin/env node
// Proves every guard in check-repo.js by breaking the rule on purpose in a scratch clone: the guard must fail on the
// broken copy and pass again once the break is undone.   node tools/guards/selftest.js [--repeat=N]
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const N = +((process.argv.find(a => a.startsWith('--repeat=')) || '=1').split('=')[1]);
// the doc check opens the real page; the scratch clone has no node_modules, so it uses the browser tools installed here
process.env.NODE_PATH = [path.join(ROOT, 'tools', 'node_modules'), process.env.NODE_PATH].filter(Boolean).join(path.delimiter);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'guards-'));
const sh = (cmd, a, cwd = tmp) => execFileSync(cmd, a, { cwd, encoding: 'utf8', stdio: 'pipe' });
sh('git', ['clone', '-q', '--shared', ROOT, tmp], ROOT);
const START = sh('git', ['rev-parse', 'HEAD']).trim(); // the commit under test (origin/HEAD does not exist when ROOT is on a bare commit, as on a pull request's machine)
sh('git', ['config', 'user.email', 'guards@example.invalid']); sh('git', ['config', 'user.name', 'guards']);
const run = (only, base) => { try { sh(process.execPath, ['tools/guards/check-repo.js', `--only=${only}`, ...(base ? [`--base=${base}`] : [])]); return 0; } catch (e) { return e.status || 1; } };
const edit = (f, fn) => { const p = path.join(tmp, f), s = fs.readFileSync(p, 'utf8'); fs.writeFileSync(p, fn(s)); };
const reset = () => { sh('git', ['reset', '-q', '--hard', START]); sh('git', ['clean', '-qfd']); };
const commit = msg => { sh('git', ['add', '-A']); sh('git', ['commit', '-q', '-m', msg]); };
const K = 'gh' + 'p_' + 'x'.repeat(36); // built at run time so this file never holds a token-shaped string
// the same for the other secret shapes: each is put together here from harmless pieces
const X = 'x'.repeat(12), PW = ['PASS', 'WORD'].join(''), write = (f, s) => fs.writeFileSync(path.join(tmp, f), s);
const tracked = (f, s) => { write(f, s); sh('git', ['add', '-f', f]); }; // a file .gitignore hides reaches the guard only once someone forces it in
const WF = '.github/workflows/android.yml', swap = (s, a, b) => { if (!s.includes(a)) throw new Error('selftest: text to break not found: ' + a); return s.replace(a, b); };
const cases = [
  ['syntax', () => fs.writeFileSync(path.join(tmp, 'public/js/zz-broken.js'), 'let = ;')],
  ['docs', () => edit('docs/games.md', s => s + '\nhand edit\n')],
  ['css', () => fs.appendFileSync(path.join(tmp, 'public/css/n-hide.css'), '\n.card{width:100%}\n')],
  // a frame rule on a bare class that a game uses as a state of its own element (the minefield's flag mode)
  ['css', () => fs.appendFileSync(path.join(tmp, 'public/css/style.css'), '\n.flag{position:absolute;top:5px}\n')],
  ['perfLast', () => edit('public/index.html', s => s.replace(/(<link[^>]+perf\.css[^>]*>)/, '$1\n<link rel="stylesheet" href="css/zz.css">'))],
  ['inline', () => edit('public/js/core.js', s => s + '\neval("1");\n')],
  ['inline', () => edit('public/index.html', s => s.replace('</body>', '<script>alert(1)</script></body>'))],
  ['csp', () => edit('public/_headers', s => s.replace("script-src 'self'", "script-src 'self' https://cdn.example.com"))],
  ['csp', () => edit('public/_headers', s => s.replace("font-src 'self'", "font-src 'self' https://evil.example"))],
  ['version', () => { edit('public/css/perf.css', s => s + '\n'); commit('chore(test): touch public'); }, START],
  ['migrations', () => { edit('wrangler.jsonc', s => s.replace('"tag": "v1"', '"tag": "v1b"')); commit('chore(test): edit migration'); }, START],
  ['secrets', () => fs.writeFileSync(path.join(tmp, 'tools/leak.txt'), K)],
  ['secrets', () => fs.writeFileSync(path.join(tmp, 'app/release.p12'), 'x')],
  // the forms the first version of the guard let through
  ['secrets', () => write('app/android/zz.gradle', `signingConfigs { release { store${'Password'} '${X}' } }\n`)], // Groovy: no = sign
  ['secrets', () => write('tools/zz.txt', `ANDROID_KEYSTORE_${PW}=${X}\n`)],                                      // a name with a prefix
  ['secrets', () => write('tools/zz.yml', `env:\n  MY_API_${'TOKEN'}: ${X}\n`)],
  ['secrets', () => tracked('key.txt', 'x')],                                                                     // the key store as text (SETUP.md)
  ['secrets', () => write('tools/zz.txt', 'MII' + 'A'.repeat(1200) + '\n')],                                      // the same text under another name
  ['secrets', () => tracked('.dev.vars', 'x')],
  ['secrets', () => write('app/zz-release.jks.bak', 'x')],                                                        // a copy of a key file
  // added by one commit and taken out by the next: gone from the files, still in the history
  ['secrets', () => { write('tools/leak.txt', K); commit('chore(test): add a token'); fs.rmSync(path.join(tmp, 'tools/leak.txt')); commit('chore(test): take it out'); }, START],
  ['commits', () => { fs.writeFileSync(path.join(tmp, 'x.txt'), '1'); commit('Fixed stuff'); }, START],
  ['commits', () => { fs.writeFileSync(path.join(tmp, 'x.txt'), '2'); commit('fix(core): ' + 'a'.repeat(70)); }, START],
  ['links', () => { fs.symlinkSync(os.tmpdir(), path.join(tmp, 'zz-link')); sh('git', ['add', 'zz-link']); }],
  ['links', () => fs.symlinkSync(os.tmpdir(), path.join(tmp, 'zz-link'))],
  // the pull request build is handed a secret
  ['ci', () => edit(WF, s => swap(s, "    if: github.event_name == 'pull_request'\n    runs-on: ubuntu-latest\n", "    if: github.event_name == 'pull_request'\n    runs-on: ubuntu-latest\n    env:\n      ZZ: ${{ secrets.ZZ }}\n"))],
  // the job with the signing key may run on a pull request again
  ['ci', () => edit(WF, s => swap(s, "    if: github.event_name != 'pull_request' && github.ref == 'refs/heads/main'\n    environment: release\n", '    environment: release\n'))],
  // publishing is no longer limited to main (a run started by hand on any branch would publish it)
  ['ci', () => edit(WF, s => swap(s, "  publish:\n    needs: apk\n    if: github.event_name != 'pull_request' && github.ref == 'refs/heads/main'\n", "  publish:\n    needs: apk\n    if: github.event_name != 'pull_request'\n"))],
  // a newer run cancels a run on main that may be publishing
  ['ci', () => edit(WF, s => swap(s, "cancel-in-progress: ${{ github.event_name == 'pull_request' }}", 'cancel-in-progress: true'))],
  ['key', () => edit('public/js/seal.js', s => s + "\ncrypto.subtle.exportKey('jwk',SEAL._priv);\n")],
  ['key', () => edit('public/js/seal.js', s => swap(s, "generateKey(A,false,['deriveKey'])", "generateKey(A,true,['deriveKey'])"))],
  ['outside', () => edit('public/index.html', s => swap(s, '</head>', '<link rel="stylesheet" href="https://fonts.example.com/x.css"></head>'))],
  ['outside', () => edit('public/css/style.css', s => s + '\n@font-face{font-family:x;src:url(https://cdn.example.net/x.woff2)}\n')],
  ['drift', () => edit('README.md', s => s + '\nفيه 999 لعبة\n')],
  ['drift', () => edit('docs/architecture.md', s => swap(s, 'الحين **', 'الحين **9'))] ];
let fail = 0;
for (let r = 0; r < N; r++) for (const [only, brk, base] of cases) {
  reset(); const ok0 = run(only, base); brk(); const broken = run(only, base); reset(); const ok1 = run(only, base);
  const pass = ok0 === 0 && broken !== 0 && ok1 === 0; if (!pass) fail++;
  if (r === 0 || !pass) console.log(`${pass ? '✓' : '✗'} ${only}: clean=${ok0} broken=${broken} restored=${ok1}`); }
fs.rmSync(tmp, { recursive: true, force: true });
console.log(fail ? `${fail} case(s) failed` : `all ${cases.length} cases x ${N} passed`); process.exit(fail ? 1 : 0);
