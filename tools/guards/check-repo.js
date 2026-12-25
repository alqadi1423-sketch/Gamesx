#!/usr/bin/env node
// Repository guards for docs/rules.md. Each check prints its name and either OK or the violations, and the
// process exits 1 when any check fails. No dependencies: plain Node and git.
//   node tools/guards/check-repo.js [--base=<git ref>] [--only=a,b] [--titles-file=<file>]
// --base is the commit to compare with (the PR base, or the commit before a push); checks that compare
// (version, migrations, commits) are skipped without it, and secrets then reads the files only, not what the commits added.
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const args = Object.fromEntries(process.argv.slice(2).map(a => { const m = /^--([^=]+)(?:=(.*))?$/.exec(a); return m ? [m[1], m[2] ?? '1'] : [a, '1']; }));
const BASE = args.base || '';
const ONLY = args.only ? new Set(args.only.split(',')) : null;
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 });
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const tracked = () => git('ls-files', '-z', '--cached', '--others', '--exclude-standard').split('\0').filter(Boolean);
const changed = () => BASE ? git('diff', '--name-only', BASE, 'HEAD').split('\n').filter(Boolean) : [];
const fileAt = (ref, f) => { try { return git('show', `${ref}:${f}`); } catch (e) { return null; } };
const node = (...a) => { try { execFileSync(process.execPath, a, { cwd: ROOT, stdio: 'pipe' }); return null; } catch (e) { return String(e.stdout || '') + String(e.stderr || ''); } };

// The sources the CSP may name: the site itself, and its own address once more for the rooms socket (older browsers do not
// count wss: under 'self'). No other site: the font is in public/fonts. Adding one needs a written reason and the owner's decision.
const CSP_ALLOWED = new Set(["'self'", "'none'", "'unsafe-inline'", 'data:', 'blob:', 'wss://gamesx.alaabna.workers.dev']);
// The addresses the app's own files may name: its server, the project's release page, the SVG and Capacitor namespaces, a test machine.
const OUTSIDE_OK = new Set(['gamesx.alaabna.workers.dev', 'github.com', 'www.w3.org', 'capacitorjs.com', 'localhost', '127.0.0.1']);
// The CSP directives and the exact sources each may carry today; a new source anywhere fails.
const CSP_EXPECTED = {
  'default-src': ["'self'"], 'script-src': ["'self'"], 'object-src': ["'none'"], 'base-uri': ["'none'"], 'form-action': ["'none'"],
  'frame-ancestors': ["'self'"], 'style-src': ["'self'", "'unsafe-inline'"],
  'font-src': ["'self'", 'data:'], 'img-src': ["'self'", 'data:', 'blob:'],
  'connect-src': ["'self'", 'wss://gamesx.alaabna.workers.dev'], 'media-src': ["'self'", 'data:', 'blob:'] };

// Secret patterns: key material and well-known token shapes. Files that may legitimately hold such words are not exempt;
// a test fixture must be built at run time instead.
const SECRET_RES = [
  [/-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED |PGP )?PRIVATE KEY(?: BLOCK)?-----/, 'private key'], [/\bPuTTY-User-Key-File-\d/, 'private key'],
  [/\bAKIA[0-9A-Z]{16}\b/, 'AWS access key'],
  [/\bgh[pousr]_[A-Za-z0-9]{36,}\b/, 'GitHub token'], [/\bgithub_pat_[A-Za-z0-9_]{60,}\b/, 'GitHub token'],
  [/\bxox[abposr]-[A-Za-z0-9-]{10,}/, 'Slack token'], [/\bsk-ant-[A-Za-z0-9_-]{20,}/, 'Anthropic key'],
  [/\bsk-[A-Za-z0-9]{40,}\b/, 'API key'], [/\bAIza[0-9A-Za-z_-]{35}\b/, 'Google API key'], [/\bnpm_[A-Za-z0-9]{36}\b/, 'npm token'],
  // a value written after a name that ends in a secret word, whatever stands before it (ANDROID_KEYSTORE_PASSWORD, CF_API_TOKEN …):
  // a list of whole names missed the ones this project uses. A value that opens with $ { < ` or | is a reference, not the value
  [/(?:^|[^A-Za-z0-9_])(?:[A-Za-z][A-Za-z0-9_]*)?(?:PASSWORD|PASSWD|API_TOKEN|API_KEY)\s*[=:]\s*["']?[^\s"'$<{`|][^\s"'`]{5,}/m, 'password or token value'],
  [/\b(?:storePassword|keyPassword)\s*[=:]\s*["']?[^\s"'$<{][^\s"']{5,}/, 'password or token value'],
  // Gradle's Groovy needs no = sign (the name, a space, the value in quotes): the way the first signing key's password was
  // written in the repo
  [/\b(?:storePassword|keyPassword)\s+["'][^"'$\s]{4,}["']/, 'password in a Gradle file'],
  // a key store turned into text on its way to the GitHub secret (SETUP.md): one long base64 line that opens like PKCS12 or JKS
  [/^[ \t]*(?:MII|\/u3\+7Q)[A-Za-z0-9+\/]{1000,}={0,2}[ \t\r]*$/m, 'key store as base64 text']];
// key files, their copies (release.jks.bak) and their text (key.txt, *.b64), and the files tools keep local secrets in
const SECRET_FILES = /\.(?:jks|keystore|p12|pfx|pem|key|der|bks|ppk|p8)(?:\.(?:bak|old|orig|txt|b64|base64|\d+))?$|\.b64$|(?:^|\/)key\.txt$|(?:^|\/)\.dev\.vars$|(?:^|\/)\.env(?:\..*)?$|(?:^|\/)(?:keystore|key|signing)\.properties$|(?:^|\/)id_(?:rsa|dsa|ecdsa|ed25519)$/i;

const checks = {
  // 1. every JS file parses
  syntax() { const out = []; for (const f of tracked()) if (/\.(?:m?js)$/.test(f) && !f.startsWith('app/android/')) { const e = node('--check', f); if (e) out.push(`${f}: ${e.split('\n').find(l => /Error/.test(l)) || 'syntax error'}`); } return out; },
  // 2. generated docs are current
  docs() { const out = []; for (const t of ['tools/gen-games-doc.js', 'tools/gen-game-logs.js']) { const e = node(t, '--check'); if (e) out.push(`${t} --check: ${e.trim().split('\n')[0]}`); } return out; },
  // 3. game stylesheets do not restyle other games
  css() { const e = node('tools/check-css-scope.js'); return e ? [e.trim().split('\n').slice(-3).join(' | ')] : []; },
  // 4. perf.css is the last stylesheet in index.html (including the lazy template)
  perfLast() { const h = read('public/index.html'), links = [...h.matchAll(/<link[^>]+rel=["']stylesheet["'][^>]*>/g)].map(m => m[0]);
    return links.length && /css\/perf\.css/.test(links[links.length - 1]) ? [] : ['the last stylesheet in public/index.html is not css/perf.css']; },
  // 5. no inline script in index.html, no eval / new Function / string timers in public/js
  inline() { const out = [], h = read('public/index.html');
    for (const m of h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) if (!/\bsrc=/.test(m[1]) || m[2].trim()) out.push('public/index.html: inline <script>');
    for (const m of h.matchAll(/<[^>]+\son[a-z]+\s*=/gi)) out.push(`public/index.html: inline handler ${m[0].slice(0, 60)}`);
    if (/javascript:/i.test(h)) out.push('public/index.html: javascript: URL');
    for (const f of tracked()) if (/^public\/js\/.*\.js$/.test(f)) { const s = read(f).replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '');
      if (/(^|[^\w.$])eval\s*\(/.test(s)) out.push(`${f}: eval(`); if (/\bnew\s+Function\s*\(/.test(s)) out.push(`${f}: new Function(`);
      if (/\bset(?:Timeout|Interval)\s*\(\s*['"`]/.test(s)) out.push(`${f}: string passed to a timer`); }
    return out; },
  // 6. the CSP names only the sources written here
  csp() { const s = read('public/_headers'), m = /Content-Security-Policy:\s*([^\n]+)/.exec(s); if (!m) return ['public/_headers: no Content-Security-Policy'];
    const out = [], seen = {};
    for (const part of m[1].split(';').map(x => x.trim()).filter(Boolean)) { const [d, ...src] = part.split(/\s+/); seen[d] = src;
      for (const x of src) if (!CSP_ALLOWED.has(x)) out.push(`CSP ${d}: source not on the allowed list: ${x}`);
      const exp = CSP_EXPECTED[d]; if (!exp) out.push(`CSP: new directive ${d}`); else for (const x of src) if (!exp.includes(x)) out.push(`CSP ${d}: new source ${x}`); }
    for (const d of Object.keys(CSP_EXPECTED)) if (!seen[d]) out.push(`CSP: directive removed: ${d}`);
    if ((seen['script-src'] || []).some(x => /unsafe|https?:|data:|\*/.test(x))) out.push('CSP script-src must stay self only');
    return out; },
  // 7. a change in public/ comes with a new public/version.json
  version() { if (!BASE) return null; const c = changed(); const pub = c.filter(f => f.startsWith('public/') && f !== 'public/version.json');
    return pub.length && !c.includes('public/version.json') ? [`public/ changed (${pub.length} files, e.g. ${pub[0]}) but public/version.json did not: run sh tools/bump.sh`] : []; },
  // 8. existing Durable Object migrations never change; a change is a new entry with a new tag
  migrations() { if (!BASE) return null; const parse = s => { try { return JSON.parse(String(s).replace(/^\s*\/\/.*$/gm, '')).migrations || []; } catch (e) { return null; } };
    const old = parse(fileAt(BASE, 'wrangler.jsonc')), now = parse(read('wrangler.jsonc')); if (!now) return ['wrangler.jsonc does not parse']; if (!old) return [];
    const out = []; old.forEach((m, i) => { if (JSON.stringify(m) !== JSON.stringify(now[i])) out.push(`wrangler.jsonc: migration ${m.tag} was changed or removed`); });
    const tags = now.map(m => m.tag); if (new Set(tags).size !== tags.length) out.push('wrangler.jsonc: duplicate migration tag'); return out; },
  // 9. no secrets or key files in the repository, nor in what the commits of this change added on the way: a key committed
  //    and taken out again stays in the history for good
  secrets() { const out = new Set(), add = (msg, where) => { if (!out.has(msg)) out.add(msg + where); };
    const scan = (f, s, where) => { for (const [re, what] of SECRET_RES) if (re.test(s)) add(`${f}: looks like a ${what}`, where); };
    for (const f of tracked()) { if (SECRET_FILES.test(f)) { add(`${f}: key or secret file`, ''); continue; }
      let b; try { b = fs.readFileSync(path.join(ROOT, f)); } catch (e) { continue; } if (b.length > 4e6 || b.includes(0)) continue; scan(f, b.toString('utf8'), ''); }
    if (BASE) { const range = `${BASE}..HEAD`, WAS = ' (added by a commit of this change, even if a later one took it out)';
      for (const f of git('log', '--no-merges', '--diff-filter=A', '--name-only', '--format=', range).split('\n').filter(Boolean)) if (SECRET_FILES.test(f)) add(`${f}: key or secret file`, WAS);
      let f = '', head = false;
      for (const l of git('log', '--no-merges', '-p', '--unified=0', '--no-color', '--no-ext-diff', '--no-textconv', '--format=', range).split('\n')) {
        if (l.startsWith('diff --git ')) head = true; else if (l.startsWith('@@')) head = false;
        else if (head) { if (l.startsWith('+++ ')) f = l.slice(4).replace(/^b\//, ''); } else if (l[0] === '+') scan(f, l.slice(1), WAS); } }
    return [...out]; },
  // 10. commit subjects (and the PR title) read type(scope): subject, at most 72 characters
  commits() { if (!BASE) return null; const out = [], re = /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([a-z0-9._/-]+\))?!?: \S.*$/;
    const subj = git('log', '--no-merges', '--format=%h %s', `${BASE}..HEAD`).split('\n').filter(Boolean);
    const titles = args['titles-file'] ? fs.readFileSync(args['titles-file'], 'utf8').split('\n').filter(Boolean).map(t => 'PR ' + t) : [];
    for (const l of [...subj, ...titles]) { const s = l.slice(l.indexOf(' ') + 1); if (!re.test(s)) out.push(`not type(scope): subject: ${l}`); else if ([...s].length > 72) out.push(`longer than 72: ${l}`); }
    return out; },
  // 11. nothing tracked is a link (it points into one machine and dangles on every other), and no node_modules is tracked
  links() { const out = [];
    for (const l of git('ls-files', '-s', '-z').split('\0').filter(Boolean)) { const m = /^(\d+) [0-9a-f]+ \d\t([\s\S]*)$/.exec(l); if (!m) continue;
      if (m[1] === '120000') out.push(`${m[2]}: a tracked link (git rm --cached it, and ignore it)`); else if (/(?:^|\/)node_modules(?:\/|$)/.test(m[2])) out.push(`${m[2]}: node_modules is tracked`); }
    for (const f of git('ls-files', '-z', '--others', '--exclude-standard').split('\0').filter(Boolean)) { let st = null; try { st = fs.lstatSync(path.join(ROOT, f)); } catch (e) {}
      if (st && st.isSymbolicLink()) out.push(`${f}: a link that is neither ignored nor removed`); }
    return out; },
  // 12. the workflows keep the signing key (and any other secret) out of a pull request's reach, let only main publish, and never
  //     cut a publish short. Read as text, no YAML library: jobs two spaces in and their keys four, as every workflow here is written
  ci() { const out = [], CUT = /cancel-in-progress:[ \t]*true\b/, SECRET = /\bsecrets\s*(?:\.\s*[A-Za-z_]|\[)|\bsecrets\s*:\s*inherit\b|\btoJSON\(\s*secrets\s*\)/;
    // the value of a key at one depth: the rest of its line and the deeper lines under it
    const block = (text, indent, key) => { const m = new RegExp(`^${indent}["']?${key}["']?:(.*(?:\\n(?:${indent}[ \\t]+.*|[ \\t]*))*)`, 'm').exec(text); return m ? m[1] : null; };
    for (const f of tracked().filter(f => /^\.github\/workflows\/[^/]+\.ya?ml$/.test(f))) {
      const s = read(f).replace(/^[ \t]*#.*$/gm, ''), j = s.search(/^jobs:[ \t]*$/m), top = s.slice(0, Math.max(j, 0));
      const jobs = j < 0 ? [] : s.slice(j).split(/\n(?=  [A-Za-z0-9_-]+:[ \t]*(?:#.*)?\n)/).slice(1);
      if (!jobs.length) { out.push(`${f}: no job the guard can read (jobs: at the start of a line, each job two spaces in)`); continue; }
      // the events that are a pull request (pull_request, pull_request_target …), as keys, a list or one word after on:
      const on = block(top, '', 'on') || '', evs = [...on.split('\n')[0].matchAll(/[a-z_]+/g), ...on.matchAll(/^  (?:- )?([a-z_]+)/gm)].map(m => m[1] || m[0]);
      const prs = [...new Set(evs.filter(e => e.startsWith('pull_request')))], topPerm = block(top, '', 'permissions');
      if (prs.length && SECRET.test(top)) out.push(`${f}: a secret named above the jobs reaches every job, also on ${prs.join(' or ')}`);
      let writes = false;
      for (const job of jobs) { const name = /^  ([A-Za-z0-9_-]+):/.exec(job)[1], cond = (block(job, '    ', 'if') || '').replace(/\s+/g, ' '), perm = block(job, '    ', 'permissions');
        // a condition counts only when nothing in it can switch a clause off: no "or", no negated group
        const strict = !!cond && !/\|\||!\s*\(/.test(cond), notPr = strict && prs.every(e => cond.includes(`github.event_name != '${e}'`));
        if (SECRET.test(job) && prs.length && !notPr) out.push(`${f}: job ${name} names a secret and can run on ${prs.join(' or ')} (build pull requests in a job with no secret; the run's own token is github.token)`);
        // can its token write? Its own permissions say, else the workflow's; with none written anywhere the default token may
        const how = perm != null ? /\bwrite\b/.test(perm) && 'its permissions say write' : topPerm == null ? 'no permissions are written, so the default token may write' : /\bwrite\b/.test(topPerm) && "the workflow's permissions say write";
        if (!how) continue;
        writes = true;
        const main = notPr && cond.includes("github.ref == 'refs/heads/main'");
        const ownPr = strict && cond.includes("github.event_name == 'pull_request'") && cond.includes('github.event.pull_request.head.repo.full_name == github.repository');
        if (!main && !ownPr) out.push(`${f}: job ${name} can write to the repository (${how}) but is not limited to main (if: … && github.ref == 'refs/heads/main'), nor to pull requests of this repository`);
        if (CUT.test(block(job, '    ', 'concurrency') || '')) out.push(`${f}: job ${name} can write to the repository and can be cancelled while it does (cancel-in-progress: true)`); }
      if (writes && CUT.test(block(top, '', 'concurrency') || '')) out.push(`${f}: a newer run cancels the whole run in progress, also while it publishes (cancel pull request runs only)`); }
    return out; },
  // 13. two numbers the docs repeat from the code, and that went stale before: how many games there are (a README may say it,
  //     the generated catalogue knows it) and the protocol version NETV
  drift() { const out = [], cat = /\|\s*كل الألعاب\s*\|\s*\*\*(\d+)\*\*\s*\|/.exec(read('docs/games.md')), code = /\bNETV\s*=\s*(\d+)/.exec(read('public/js/net.js'));
    if (!cat) out.push('docs/games.md: the catalogue no longer says how many games there are (the row «كل الألعاب»)');
    else for (const f of ['README.md', 'docs/README.md']) read(f).split('\n').forEach((l, i) => { for (const m of l.matchAll(/(أكثر من\s+)?(\d{3,})\s+لعبة/g)) { const n = +m[2], real = +cat[1];
      if (m[1] ? real <= n : n !== real) out.push(`${f}:${i + 1}: says ${m[1] ? 'more than ' : ''}${n} games, the catalogue (docs/games.md) has ${real}`); } });
    if (!code) out.push('public/js/net.js: NETV is no longer written as NETV=<number>');
    else for (const f of tracked().filter(f => /^(?:README\.md|SETUP\.md|docs\/[^/]+\.md)$/.test(f))) read(f).split('\n').forEach((l, i) => { if (!l.includes('NETV')) return;
      for (const m of l.matchAll(/الحين\s+\*{0,2}(\d+)|NETV\s*=\s*(\d+)/g)) if (+(m[1] || m[2]) !== +code[1]) out.push(`${f}:${i + 1}: says NETV is ${m[1] || m[2]}, public/js/net.js has ${code[1]}`); });
    return out; },

  // the device's identity key never becomes text: no private key is exported, and no key pair is made exportable (public/js/seal.js)
  key() { const out = [];
    for (const f of tracked()) if (/^public\/js\/.*\.js$/.test(f)) { const s = read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
      if (/exportKey\(\s*['"`](?:jwk|pkcs8)['"`]/.test(s)) out.push(`${f}: exports a key as jwk or pkcs8 (a private key must never become text)`);
      if (/generateKey\([^)]*,\s*true\s*,/.test(s)) out.push(`${f}: makes an exportable key pair (generateKey(..., true, ...))`); }
    return out; },

  // the app loads nothing from another site and names none: its font, scripts and styles are its own files, so no outside
  // server learns who opened it and it works with no internet. A new address needs a written reason and the owner's decision
  outside() { const out = [];
    for (const f of tracked()) if (/^public\/(?:.*\.(?:html|css|js|json|webmanifest)|_headers)$/.test(f)) read(f).split('\n').forEach((l, i) => {
      for (const m of l.matchAll(/\b(?:https?|wss?):\/\/([A-Za-z0-9.-]+)/g)) if (!OUTSIDE_OK.has(m[1].toLowerCase())) out.push(`${f}:${i + 1}: names another site (${m[1]})`); });
    return out; } };

let bad = 0;
for (const [name, fn] of Object.entries(checks)) { if (ONLY && !ONLY.has(name)) continue; const r = fn();
  if (r === null) { console.log(`- ${name}: skipped (no --base)`); continue; }
  if (r.length) { bad++; console.log(`✗ ${name}: ${r.length}`); for (const x of r.slice(0, 40)) console.log('    ' + x); } else console.log(`✓ ${name}`); }
process.exit(bad ? 1 : 0);
