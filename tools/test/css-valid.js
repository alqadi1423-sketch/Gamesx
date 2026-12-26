'use strict';
// Every declaration of the stylesheets, asked of the browser: «do you take this?». A declaration the browser does not take is
// dropped without a word (a colour as a middle layer of a background, a misspelt value), and the thing it painted is simply
// gone. A var(--x) is replaced by the token's value from :root first, since a var() hides such a mistake until it is used.
// node tools/test/css-valid.js [--root=<public>]      exits 1 when a declaration is refused
const { chromium } = require('playwright'); const fs = require('fs'), P = require('path');
const A = Object.fromEntries(process.argv.slice(2).map(a => { const m = /^--([^=]+)(?:=(.*))?$/.exec(a); return [m[1], m[2] ?? '1']; }));
const ROOT = P.resolve(A.root || P.join(__dirname, '..', '..', 'public')), DIR = P.join(ROOT, 'css');
const strip = t => t.replace(/\/\*[\s\S]*?\*\//g, '');
// the declarations of a body, split at the semicolons outside brackets and quotes
function decls(body) { const out = []; let d = 0, q = '', cur = ''; for (const ch of body) { if (q) { if (ch === q) q = ''; cur += ch; continue; } if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; } if (ch === '(') d++; else if (ch === ')') d--; if (ch === ';' && d === 0) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur);
  return out.map(x => { const i = x.indexOf(':'); return i < 0 ? null : [x.slice(0, i).trim(), x.slice(i + 1).trim()]; }).filter(x => x && x[0] && x[1]); }
const files = fs.readdirSync(DIR).filter(f => f.endsWith('.css')).sort(); const tokens = {}, list = [], local = new Set();
// a token an element sets for itself (in a rule, or in a style the games write) means what that element gives it: not judged
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(P.join(d, e.name)) : e.name.endsWith('.js') ? [P.join(d, e.name)] : []);
for (const f of walk(P.join(ROOT, 'js'))) for (const m of fs.readFileSync(f, 'utf8').matchAll(/(--[\w-]+)\s*:/g)) local.add(m[1]);
for (const f of files) { const t = strip(fs.readFileSync(P.join(DIR, f), 'utf8'));
  for (const m of t.matchAll(/([^{}]+)\{([^{}]*)\}/g)) { const sel = m[1].trim(); if (/^(from|to|[\d.]+%)(\s*,\s*(from|to|[\d.]+%))*$/.test(sel) || /@(font-face|page|property|counter-style)\b[^{}]*$/.test(sel)) continue;   // keyframe steps and descriptors are not properties
    // (only the tokens of :root are known here: one set on an element, like a player's colour --c, means what its game gives it)
    const root = /(^|[\s}{,]):root\s*$/.test(sel);
    for (const [p, v] of decls(m[2])) { if (p.startsWith('--')) { if (root) { if (!(p in tokens)) tokens[p] = v; } else local.add(p); continue; } list.push([f, sel.slice(-60), p, v]); } } }
for (const k of local) delete tokens[k];
// var(--x, fallback) → the token's value (or its fallback); a token set only inside a game stays unknown and is skipped
function resolve(v, depth = 0) { if (depth > 6) return null; let out = '', i = 0;
  while (i < v.length) { const k = v.indexOf('var(', i); if (k < 0) { out += v.slice(i); break; } out += v.slice(i, k); let d = 1, j = k + 4; while (j < v.length && d) { if (v[j] === '(') d++; else if (v[j] === ')') d--; j++; }
    const inner = v.slice(k + 4, j - 1), c = inner.indexOf(','), name = (c < 0 ? inner : inner.slice(0, c)).trim(), fb = c < 0 ? null : inner.slice(c + 1).trim();
    const val = name in tokens ? tokens[name] : fb; if (val == null) return null; const r = resolve(val, depth + 1); if (r == null) return null; out += r; i = j; }
  return out; }
(async () => { const b = await chromium.launch(), p = await b.newPage(); await p.setContent('<!doctype html><title>x</title>');
  const todo = list.map(([f, sel, prop, v]) => [f, sel, prop, v.replace(/\s*!important\s*$/, ''), resolve(v.replace(/\s*!important\s*$/, ''))]);
  // a value with a var() is judged with the tokens put in (the browser takes any var() until it is used); a property another
  // browser's prefix names is not ours to judge, a name this browser does not know at all is a misspelling
  const real = await p.evaluate(L => L.filter(([, , prop, v, r]) => { if (prop.startsWith('-')) return false; if (r == null) return false; try { return !CSS.supports(prop, r); } catch (e) { return false; } }).map(x => x.slice(0, 4)), todo); await b.close();
  for (const [f, sel, prop, v] of real) console.log(`  ${f}  ${sel}  { ${prop}: ${v.slice(0, 110)} }`);
  console.log(`${real.length ? '✗' : '✓'} css: ${list.length} declarations in ${files.length} stylesheets, ${real.length} refused by the browser`); process.exit(real.length ? 1 : 0); })();
