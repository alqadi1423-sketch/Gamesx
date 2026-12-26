#!/usr/bin/env node
// Interface guards for docs/rules.md.
//  1. HTML sinks: every place that writes HTML straight into the page (innerHTML / outerHTML / insertAdjacentHTML /
//     document.write) is listed in tools/guards/baseline/ui-sinks.json; a new one fails until it is reviewed and added.
//     And a player's own text (names, chat, answers) is never put into HTML without escH().
//  2. Markup written in JS (a tokenizer follows every template literal and every 'text'+value+'text' chain, so each ${…} is
//     seen with the place it stands in):
//       a. no value inside an attribute that is not in double quotes (unquoted, or in single quotes): the cleaner of what
//          other devices send (core.js cleanStr) only makes double-quoted attributes safe;
//       b. no value in href / src and the like, unless the address starts with a fixed piece of ours (#…, img/…, an inline
//          picture) or is one of the reviewed ones in baseline/ui-urls.json;
//       c. inside style="…" a value goes through core.js cssV(), or can only be a number or one of our own colours
//          (arithmetic, col(), a constant table…); the others are the reviewed ones in baseline/ui-style.json.
//  3. State from outside: what a peer sent or what storage holds reaches S.st / S.priv only through the cleaner (core.js
//     inSt / inPriv / inBk / inSaved, cleanSt / cleanD / cleanVal). An assignment that reads peer or storage data without it
//     fails; every assignment to S.st / S.hst / S.priv / S.bk / S.restore in the engine files is listed in
//     baseline/ui-state.json, so a new or changed one fails until it is reviewed; and the cleaner is never called only as a
//     check (its answer is the cleaned copy: the object it was given stays as it was).
//  4. Physical directions in CSS (left/right) where inline-start/inline-end works: the count per file may not grow
//     (tools/guards/baseline/ui-dirs.json holds today's counts, the debt).
//   node tools/guards/check-ui.js [--update]   (--update rewrites the baselines; only after a review)
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), B = path.join(__dirname, 'baseline');
const UPDATE = process.argv.includes('--update');
const walk = (d, ext) => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name), ext) : e.name.endsWith(ext) ? [path.join(d, e.name)] : []);
const out = [];
const one = s => s.replace(/\s+/g, ' ').trim();

// 1. sinks: a fingerprint is the file plus the trimmed source line, so moving code around does not trip it
const SINK = /\.(?:innerHTML|outerHTML)\s*=(?!=)|\.insertAdjacentHTML\s*\(|document\.write(?:ln)?\s*\(/;
// fields that hold a player's own text; inside a ${…} in markup they must pass through escH (nm/pname/chatName escape already)
const RAW = /\$\{[^}]*(?:S\.myName|localNames\[[^\]]*\]|\.names\[[^\]]*\]|\bm\.x\b|\bm\.n\b|\.draft\.[a-z]+)[^}]*\}/g;
const sinks = [];
const JS = walk('public/js', '.js').map(f => f.replace(/\\/g, '/'));
for (const f of JS) { const lines = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n');
  lines.forEach((l, i) => { if (SINK.test(l) && !/^\s*\/\//.test(l)) sinks.push(`${f} :: ${l.trim().slice(0, 160)}`);
    for (const m of l.matchAll(RAW)) if (!/escH\(/.test(m[0])) out.push(`${f}:${i + 1}: player text put into HTML without escH: ${m[0].slice(0, 80)}`); }); }

/* 2 and 3. A small tokenizer (no parser is a dependency of tools/). It walks the code of a file; inside every template literal,
   and along every 'text'+value+'text' chain, it follows the HTML being written (text, a tag, an attribute's name, its value
   and how the value is quoted), so each value is seen with the place it stands in. A template inside a ${…} starts in the
   place that ${…} stands in. It also reports the assignments to the state stores. The walk must end a file in plain code
   with every bracket closed: a file it cannot follow fails the guard, it is never passed over. */
const fresh = () => ({ m: 'text', tag: '', attr: '', val: '' });
function feed(st, c) {
  switch (st.m) {
    case 'text': if (c === '<') st.m = 'lt'; break;
    case 'lt': if (/[A-Za-z]/.test(c)) { st.m = 'tagname'; st.tag = c; } else if (c === '/') st.m = 'endtag'; else if (c === '!') st.m = 'decl'; else if (c !== '<') st.m = 'text'; break;
    case 'decl': case 'endtag': if (c === '>') st.m = 'text'; break;
    case 'tagname': if (/[\s/]/.test(c)) st.m = 'tag'; else if (c === '>') st.m = 'text'; else st.tag += c; break;
    case 'tag': if (c === '>') st.m = 'text'; else if (!/[\s/]/.test(c)) { st.m = 'attrname'; st.attr = c; } break;
    case 'attrname': if (c === '=') { st.m = 'aftereq'; st.val = ''; } else if (c === '>') st.m = 'text'; else if (/\s/.test(c)) st.m = 'afterattr'; else if (c === '/') st.m = 'tag'; else st.attr += c; break;
    case 'afterattr': if (c === '=') { st.m = 'aftereq'; st.val = ''; } else if (c === '>') st.m = 'text'; else if (c === '/') st.m = 'tag'; else if (!/\s/.test(c)) { st.m = 'attrname'; st.attr = c; } break;
    case 'aftereq': if (c === '"') st.m = 'dq'; else if (c === "'") st.m = 'sq'; else if (c === '>') st.m = 'text'; else if (!/\s/.test(c)) { st.m = 'unq'; st.val = c; } break;
    case 'dq': if (c === '"') st.m = 'tag'; else st.val += c; break;
    case 'sq': if (c === "'") st.m = 'tag'; else st.val += c; break;
    case 'unq': if (/\s/.test(c)) st.m = 'tag'; else if (c === '>') st.m = 'text'; else st.val += c; break;
  }
}
// after a value: an attribute value that began with it is an unquoted one; \u0001 stands for the value in what was written so far
function after(st) { if (st.m === 'aftereq') { st.m = 'unq'; st.val = '\u0001'; } else if (st.m === 'dq' || st.m === 'sq' || st.m === 'unq') st.val += '\u0001'; else if (st.m === 'lt') { st.m = 'tagname'; st.tag = '\u0001'; } }
const INVAL = new Set(['dq', 'sq', 'unq', 'aftereq']);
// words after which a / starts a regular expression, not a division
const KW = new Set(['return', 'typeof', 'case', 'in', 'of', 'delete', 'void', 'throw', 'new', 'else', 'do', 'instanceof', 'yield', 'await']);
const unesc = c => c === 'n' ? '\n' : c === 't' ? '\t' : c === 'r' ? '\r' : c === undefined ? '' : c;
const STORE = /^S\s*\.\s*(st|hst|bk|restore|priv)\b/;
const CLEANERS = new Set(['inSt', 'inPriv', 'inBk', 'inSaved', 'cleanSt', 'cleanD', 'cleanVal']);
function tokenize(src, file, onValue, onAssign, onDrop) {
  const n = src.length; let lost = null;
  const sp = i => { for (;;) { while (i < n && /\s/.test(src[i])) i++; if (src[i] === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; } if (src[i] === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; continue; } return i; } };
  // a plain string: [index after it, its text]
  function str(i) { const q = src[i]; let j = i + 1, t = ''; while (j < n && src[j] !== q) { if (src[j] === '\\') { t += unesc(src[j + 1]); j += 2; continue; } if (src[j] === '\n') { lost = lost || `a string does not end on its line (${lineOf(i)})`; break; } t += src[j++]; } return [j + 1, t]; }
  function regex(i) { let j = i + 1, cls = false; while (j < n) { const c = src[j]; if (c === '\\') { j += 2; continue; } if (c === '\n') return -1; if (cls) { if (c === ']') cls = false; } else if (c === '[') cls = true; else if (c === '/') break; j++; } if (j >= n) return -1; j++; while (j < n && /[a-z]/i.test(src[j])) j++; return j; }
  const starts = [0]; for (let i = 0; i < n; i++) if (src.charCodeAt(i) === 10) starts.push(i + 1);
  const lineOf = p => { let a = 0, b = starts.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (starts[m] <= p) a = m; else b = m - 1; } return a + 1; };
  // the body of a template from i (after its backtick), written at the place st: the index after its closing backtick
  function tpl(i, st) { while (i < n) { const c = src[i];
      if (c === '`') return i + 1;
      if (c === '\\') { feed(st, unesc(src[i + 1])); i += 2; continue; }
      if (c === '$' && src[i + 1] === '{') { const e = code(i + 2, '}', st, n); onValue({ line: lineOf(i), st: { ...st }, expr: src.slice(i + 2, e - 1) }); after(st); i = e; continue; }
      feed(st, c); i++; }
    lost = lost || 'a template literal does not end'; return i; }
  // a literal at i written at the place `outer`, and the values joined to it with + while the markup is inside an attribute value
  function chain(i, outer, stop) { const st = { ...outer }; let j;
    const lit = k => { if (src[k] === '`') return tpl(k + 1, st); const [e, t] = str(k); for (const c of t) feed(st, c); return e; };
    j = lit(i);
    for (;;) { const k = sp(j); if (k >= stop || src[k] !== '+' || src[k + 1] === '+' || src[k + 1] === '=' || !INVAL.has(st.m)) break;
      const a = sp(k + 1); let e = a, end = false;
      // the value runs to the next + that a literal follows, or to the end of the expression
      while (e < stop) { const c = src[e]; if (c === '+' && src[e + 1] !== '+' && src[e + 1] !== '=') { const z = sp(e + 1); if (src[z] === '"' || src[z] === "'" || src[z] === '`') break; e++; continue; }
        if (',;)]}?:'.includes(c)) { end = true; break; }
        if (c === '"' || c === "'") { e = str(e)[0]; continue; } if (c === '`') { e = tpl(e + 1, { ...st }); continue; }
        if (c === '(') { e = code(e + 1, ')', st, stop); continue; } if (c === '[') { e = code(e + 1, ']', st, stop); continue; } if (c === '{') { e = code(e + 1, '}', st, stop); continue; }
        e++; }
      if (e > a) { onValue({ line: lineOf(a), st: { ...st }, expr: src.slice(a, e) }); after(st); }
      if (end || e >= stop) { j = e; break; }
      j = lit(sp(e + 1)); }
    return j; }
  // the end of the statement that starts at i: its ; or , at this level, or the bracket that closes the block around it
  // (a look ahead: what it passes over is reported when the walk itself gets there, not twice)
  function stmtEnd(i) { return quiet(() => { while (i < n) { const c = src[i]; if (c === ';' || c === ',' || c === ')' || c === ']' || c === '}') return i;
      if (c === '"' || c === "'") { i = str(i)[0]; continue; } if (c === '`') { i = tpl(i + 1, fresh()); continue; }
      if (c === '(') { i = code(i + 1, ')', fresh(), n); continue; } if (c === '[') { i = code(i + 1, ']', fresh(), n); continue; } if (c === '{') { i = code(i + 1, '}', fresh(), n); continue; }
      if (c === '/' && (src[i + 1] === '/' || src[i + 1] === '*')) { i = sp(i); continue; }
      i++; } return i; }); }
  function quiet(f) { const v = onValue, a = onAssign, d = onDrop; onValue = onAssign = onDrop = () => {}; try { return f(); } finally { onValue = v; onAssign = a; onDrop = d; } }
  const skipGroup = (i, end) => quiet(() => code(i, end, fresh(), n));
  // code from i to the bracket `end` that closes this level (null: to the end of the file): the index after it
  function code(i, end, st, stop) { let prev = 'o';
    while (i < stop) { const c = src[i];
      if (c === end) return i + 1;
      if (/\s/.test(c)) { i++; continue; }
      if (c === '/' && (src[i + 1] === '/' || src[i + 1] === '*')) { i = sp(i); continue; }
      if (c === '"' || c === "'" || c === '`') { i = chain(i, st, stop); prev = 'v'; continue; }
      if (c === '/') { if (prev === 'o' || prev === 'k') { const j = regex(i); if (j > 0) { i = j; prev = 'v'; continue; } } i++; prev = 'o'; continue; }
      if (c === '(') { i = code(i + 1, ')', st, stop); prev = 'v'; continue; }
      if (c === '[') { i = code(i + 1, ']', st, stop); prev = 'v'; continue; }
      if (c === '{') { i = code(i + 1, '}', st, stop); prev = 'o'; continue; }
      if (c === ')' || c === ']' || c === '}') { lost = lost || `a ${c} closes nothing (line ${lineOf(i)})`; return i + 1; }
      if (/[\w$]/.test(c) || c > '\x7f') { let j = i; while (j < n && (/[\w$]/.test(src[j]) || src[j] > '\x7f')) j++; const w = src.slice(i, j);
        // an assignment to one of the state stores: S.st = …, S.priv[r] = … (not a comparison, not a property of something else)
        if (w === 'S' && src[i - 1] !== '.') { const m = STORE.exec(src.slice(i, i + 40)); if (m) { let k = sp(i + m[0].length), sub = '';
            if (m[1] === 'priv' && src[k] === '[') { const z = skipGroup(k + 1, ']'); sub = '[]'; k = sp(z); }
            else if ((m[1] === 'st' || m[1] === 'hst') && /^\.\s*d\b/.test(src.slice(k, k + 6))) { sub = '.d'; k = sp(k + /^\.\s*d/.exec(src.slice(k, k + 6))[0].length); }
            if (src[k] === '=' && src[k + 1] !== '=' && src[k + 1] !== '>') { const e = stmtEnd(k + 1); onAssign({ line: lineOf(i), pos: i, target: 'S.' + m[1] + sub, rhs: src.slice(k + 1, e) }); } } }
        // the cleaner called as a statement of its own (after ; { } or a condition) and nothing done with its answer
        if (CLEANERS.has(w) && src[sp(j)] === '(') { let b = i - 1; while (b >= 0 && /\s/.test(src[b])) b--;
          if (b < 0 || ';{})'.includes(src[b])) { const z = sp(skipGroup(sp(j) + 1, ')')); if (z >= n || ';}'.includes(src[z])) onDrop({ line: lineOf(i), name: w }); } }
        prev = KW.has(w) ? 'k' : 'v'; i = j; continue; }
      prev = 'o'; i++; }
    if (end) lost = lost || `a ${end} is missing`; return i; }
  code(0, null, fresh(), n);
  return lost;
}

/* is the code of a value provably harmless inside style="…"? (it can only give a number, one of our own colours, or text
   written in the code itself). A splitter at the top level of the expression, not a parser: anything it cannot prove is
   "unproven", and those are the reviewed ones in baseline/ui-style.json */
function skip(s, i) { const c = s[i];
  if (c === '"' || c === "'") { let j = i + 1; while (j < s.length && s[j] !== c) { if (s[j] === '\\') j++; j++; } return j + 1; }
  if (c === '`') { let j = i + 1; while (j < s.length && s[j] !== '`') { if (s[j] === '\\') { j += 2; continue; } if (s[j] === '$' && s[j + 1] === '{') { j = skipTo(s, j + 2, '}') + 1; continue; } j++; } return j + 1; }
  if (c === '(') return skipTo(s, i + 1, ')') + 1; if (c === '[') return skipTo(s, i + 1, ']') + 1; if (c === '{') return skipTo(s, i + 1, '}') + 1;
  return i + 1; }
function skipTo(s, i, end) { while (i < s.length && s[i] !== end) i = skip(s, i); return i; }
// the parts between the top-level operators of `ops` (longest first), and the operators found
function split(s, ops) { const parts = [], found = []; let st = 0, i = 0;
  while (i < s.length) { const c = s[i]; if ('"\'`([{'.includes(c)) { i = skip(s, i); continue; }
    const hit = ops.find(op => s.startsWith(op, i));
    if (hit) { const before = s.slice(st, i).trim(), prev = s.slice(0, i).trimEnd().slice(-1);
      // a sign in front of a value is not an operator between two values; => is an arrow, not a comparison
      const unary = (hit === '-' || hit === '+') && (before === '' || /[-+*/%(,?:|&=<>!~^]/.test(prev));
      if (!unary && !(hit === '>' && s[i - 1] === '=')) { parts.push(s.slice(st, i)); found.push(hit); st = i + hit.length; }
      i += hit.length; continue; }
    i++; }
  parts.push(s.slice(st)); return [parts, found]; }
// [condition, then, else] of a conditional at the top level, or null
function ternary(e) { const q = k => e[k] === '?' && e[k + 1] !== '?' && !(e[k + 1] === '.' && !/\d/.test(e[k + 2] || '')) && e[k - 1] !== '?';
  let i = 0, at = -1; while (i < e.length) { if ('"\'`([{'.includes(e[i])) { i = skip(e, i); continue; } if (q(i)) { at = i; break; } i++; }
  if (at < 0) return null; let depth = 0; i = at + 1;
  while (i < e.length) { if ('"\'`([{'.includes(e[i])) { i = skip(e, i); continue; } if (q(i)) depth++; else if (e[i] === ':') { if (!depth) return [e.slice(0, at), e.slice(at + 1, i), e.slice(i + 1)]; depth--; } i++; }
  return null; }
const strip = e => { e = e.trim(); while (e[0] === '(' && skipTo(e, 1, ')') === e.length - 1) e = e.slice(1, -1).trim(); return e; };
const SAFECALL = /^(?:cssV|col|tcol|tcolR|lit|Math\s*\.\s*[a-z0-9]+|Number|parseInt|parseFloat)\s*\(/;
function styleSafe(e) { e = strip(e); if (!e) return false;
  if (/=>/.test(e) && split(e, ['=>'])[1].length) return false;                      // a function is not a value
  const t = ternary(e); if (t) return styleSafe(t[1]) && styleSafe(t[2]);             // either branch may be the value
  { const [p, f] = split(e, ['||', '&&', '??']); if (f.length) return p.every(styleSafe); }
  { const [p, f] = split(e, ['===', '!==', '==', '!=', '<=', '>=', '<', '>']); if (f.length && p.every(x => x.trim())) return true; }   // true / false
  { const [p, f] = split(e, ['+', '-']); if (f.length) return f.includes('+') ? p.every(styleSafe) : true; }                           // a + may join text
  { const [, f] = split(e, ['**', '*', '/', '%', '>>>', '>>', '<<', '|', '&', '^']); if (f.length) return true; }                       // a number
  if (/^[-+~!]/.test(e)) return true;                                                  // a sign makes a number
  if (/^(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(e)) return true;
  if (/^(['"])(?:(?!\1)[^\\\n])*\1$/.test(e)) return true;                             // text written in the code
  if (e[0] === '`' && skip(e, 0) === e.length) return true;                            // a template: its own ${…} are checked where they stand
  if (SAFECALL.test(e) && skipTo(e, e.indexOf('(') + 1, ')') === e.length - 1) return true;
  { const k = e.lastIndexOf('.toFixed'); if (k > 0 && /^\.toFixed\s*\(/.test(e.slice(k)) && skipTo(e, e.indexOf('(', k) + 1, ')') === e.length - 1) return true; }
  // a constant table of the code, NAME[…]… (two capitals or more: one capital is a local name): what it holds was written by us
  if (/^[A-Z][A-Z0-9_]+\s*\[/.test(e)) { let i = e.indexOf('['); while (e[i] === '[') i = skip(e, i); const tail = e.slice(i); if (tail === '' || /^\.[a-z]\w*$/.test(tail)) return true; }
  return false; }

// addresses: attributes that load or open what their value names
const URLATTR = new Set(['href', 'src', 'xlink:href', 'action', 'formaction', 'poster', 'srcset', 'srcdoc', 'data', 'ping', 'background', 'manifest']);
// a fixed piece of ours in front of the value: a place in this page, a file of the app, or an inline picture made by the code
const urlFixed = (val, expr) => /^#/.test(val) || /^(?:img|icons|audio|data|css|js)\//.test(val) || (/^data:image\/svg\+xml,$/.test(val) && /^\s*(?:encodeURIComponent|uri)\s*\(/.test(expr));
// what a peer sent or storage holds, by the names the engine reads it under; and the cleaner's ways in
const OUTSIDE = /\bpr\s*[.[]|\.\s*pr\s*[.[]|\bview\s*[.[]|\brestore\b|\bJSON\s*\.\s*parse\s*\(|\blsGet\s*\(|\b(?:local|session)Storage\b|\bSEAL\s*\.\s*open\s*\(|\bloadSaved\s*\(|\bm\s*\.\s*(?:p|dp|ui)\b/;
const CLEANER = /\b(?:inSt|inPriv|inBk|inSaved|cleanSt|cleanD|cleanVal)\s*\(/;
const ENTRY = /\b(?:inBk|inSaved)\s*\(/;
const urls = [], style = {}, state = [];
for (const f of JS) { if (/\/capacitor\.js$/.test(f)) continue;           // the Capacitor runtime is not our code
  const src = fs.readFileSync(path.join(ROOT, f), 'utf8'), engine = !/\/games\//.test(f);
  const lost = tokenize(src, f, v => { const { m, attr, val } = v.st, a = attr.toLowerCase(), e = one(v.expr), at = `${f}:${v.line}`;
    if (m === 'unq' || m === 'aftereq' || m === 'sq') out.push(`${at}: a value inside an attribute that is not in double quotes (${a}=${m === 'sq' ? "'…'" : '…'}): \${${e.slice(0, 60)}}`);
    else if (m === 'dq' && URLATTR.has(a)) { if (!urlFixed(val, e)) urls.push(`${f} :: ${a}="${val.replace(/\u0001/g, '${…}')}\${${e.slice(0, 120)}}"`); }
    else if (m === 'dq' && a === 'style') { if (!styleSafe(e)) { const k = `${f} :: ${e.slice(0, 120)}`; style[k] = (style[k] || 0) + 1; } }
  }, s => { const rhs = one(s.rhs), at = `${f}:${s.line}`;
    if (OUTSIDE.test(rhs) && !CLEANER.test(rhs)) out.push(`${at}: peer or storage data put into ${s.target} without the cleaner (core.js inSt / inPriv / inBk / inSaved): ${rhs.slice(0, 80)}`);
    else if (s.target === 'S.bk' || s.target === 'S.restore') {
      // the two stores of outside copies take null, the cleaner's own answer, or a name set from it just before
      const named = /^[A-Za-z_$][\w$]*$/.test(rhs) && (() => { const ds = [...src.slice(0, s.pos).matchAll(new RegExp('\\b(?:const|let|var)\\s+' + rhs.replace(/\$/g, '\\$') + '\\s*=([^;]*);', 'g'))]; return ds.length > 0 && ENTRY.test(ds[ds.length - 1][1]); })();
      if (rhs !== 'null' && !ENTRY.test(rhs) && !named) out.push(`${at}: ${s.target} takes only null or the cleaned copy (core.js inBk / inSaved): ${rhs.slice(0, 80)}`); }
    if (engine) state.push(`${f} :: ${s.target}=${rhs.slice(0, 160)}`);
  }, x => out.push(`${f}:${x.line}: ${x.name}() is called only as a check: its answer is the cleaned copy, the object it was given stays as it was`));
  if (lost) out.push(`${f}: the guard cannot follow this file (${lost}); it reads every file or fails`); }

// 4. physical directions
const DIR = /(?:^|[;{\s])(?:left|right)\s*:|(?:margin|padding|border)-(?:left|right)\b|text-align\s*:\s*(?:left|right)\b|float\s*:\s*(?:left|right)\b/g;
const dirs = {};
for (const f of walk('public/css', '.css')) { const s = fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''); const n = (s.match(DIR) || []).length; if (n) dirs[f.replace(/\\/g, '/')] = n; }

const sum = o => Object.values(o).reduce((a, b) => a + b, 0), sortObj = o => Object.fromEntries(Object.keys(o).sort().map(k => [k, o[k]]));
const put = (name, v) => fs.writeFileSync(path.join(B, name), JSON.stringify(v, null, 1) + '\n'), get = name => JSON.parse(fs.readFileSync(path.join(B, name), 'utf8'));
if (UPDATE) { fs.mkdirSync(B, { recursive: true });
  if (out.length) { console.log(`✗ ui: ${out.length} that no baseline can hold; fix them first`); for (const x of out) console.log('    ' + x); process.exit(1); }
  put('ui-sinks.json', sinks.sort()); put('ui-dirs.json', dirs); put('ui-urls.json', [...new Set(urls)].sort()); put('ui-style.json', sortObj(style)); put('ui-state.json', [...new Set(state)].sort());
  console.log(`baselines written: ${sinks.length} sinks, ${urls.length} addresses, ${sum(style)} style values, ${state.length} state assignments, ${sum(dirs)} directions`); process.exit(0); }
const known = new Set(get('ui-sinks.json'));
for (const s of sinks) if (!known.has(s)) out.push(`new HTML sink (review it, then run --update): ${s}`);
const kUrl = new Set(get('ui-urls.json'));
for (const u of urls) if (!kUrl.has(u)) out.push(`a value in an address that does not start with a fixed piece of ours (review it, then run --update): ${u}`);
const kSty = get('ui-style.json');
for (const [k, n] of Object.entries(style)) if (n > (kSty[k] || 0)) out.push(`a value inside style="…" that is not through cssV() and not provably a number or one of our colours (${n}, was ${kSty[k] || 0}): ${k}`);
const kSt = new Set(get('ui-state.json'));
for (const s of state) if (!kSt.has(s)) out.push(`a new assignment to a state store (only cleaned copies of outside data may go in: review it, then run --update): ${s}`);
const bd = get('ui-dirs.json');
for (const [f, n] of Object.entries(dirs)) if (n > (bd[f] || 0)) out.push(`${f}: ${n} left/right directions, was ${bd[f] || 0}: use inline-start / inline-end (inset-inline-*, margin-inline-*, text-align: start/end)`);
if (out.length) { console.log(`✗ ui: ${out.length}`); for (const x of out) console.log('    ' + x); process.exit(1); }
console.log(`✓ ui: ${sinks.length} known HTML sinks, ${urls.length} reviewed addresses, ${sum(style)} reviewed style values, ${state.length} reviewed state assignments, ${sum(dirs)} known left/right (debt), nothing new`);
