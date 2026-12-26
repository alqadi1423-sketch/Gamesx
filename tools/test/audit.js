'use strict';
/* Looks at every game the way a player's eye would, and writes down what breaks a rule of the house, so a fault is found
   as a class (every game that has it) and fixed at its source. One phone, a few moves into the game.
   node tools/test/audit.js [--root=<public>] [--games=a,b] [--part=i/n] [--dark] [--lite=0|1] [--fast] [--out=file.json] [--shots=dir]
   then: node tools/test/audit-sum.js file.json [more.json]   (groups what was found by rule and by where it comes from)
   A game that is not played on one phone is looked at as one player against bots.
   What it measures on the board of each game:
     over      the board scrolls or is wider than the screen (the screen is one, fixed)
     cut       a control that sticks out of the board's box
     tiny      text under 10.5 px on the screen (HTML and SVG, after every scale)
     tap       a control smaller than 32 px
     contrast  text whose colour is under 3:1 against the plain colour behind it
     emoji     a phone emoji left in the text (the house draws its own icons)
     font      text that is not in the house font
     gap       the largest empty band of the board, as a share of its height
     clip      a board or a table whose outline is cut by a box that clips it (which sides)
     loops     animations that never end while nothing happens, and main-thread work in a still second
     svg       drawn scenes: an <svg> with many shapes, and whether it comes from the scene kit */
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), P = require('path');
const A = Object.fromEntries(process.argv.slice(2).map(a => { const m = /^--([^=]+)(?:=(.*))?$/.exec(a); return [m[1], m[2] ?? '1']; }));
const ROOT = P.resolve(A.root || P.join(__dirname, '..', '..', 'public')), DARK = !!A.dark, OUT = A.out || P.join(__dirname, `audit${DARK ? '-dark' : ''}.json`);
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };
const measure = () => {
  const B = app.querySelector('.board'); if (!B) return { none: 1 };
  const R = B.getBoundingClientRect(), o = { over: [B.scrollHeight - B.clientHeight, B.scrollWidth - B.clientWidth] };
  const vis = el => { for (let p = el; p && p !== document.body; p = p.parentElement) { const c = getComputedStyle(p); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < .05) return false; } return true; };
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const rgb = s => { const m = /rgba?\(([^)]+)\)/.exec(s); if (!m) return null; const p = m[1].split(/[, /]+/).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
  // the plain colour behind an element: a solid background, or the mean of a gradient's stops; a see-through veil (a gradient
  // of rgba) is laid over the fill under it. A picture alone is unknown
  const bgOf = el => { for (let p = el; p; p = p.parentElement) { const c = getComputedStyle(p), b = rgb(c.backgroundColor);
      if (c.backgroundImage && c.backgroundImage !== 'none') { const img = c.backgroundImage, cols = t => [...t.matchAll(/rgba?\(([^)]+)\)/g)].map(m => m[1].split(/[, /]+/).map(Number)), all = cols(img), st = all.filter(x => x.length < 4 || x[3] > .85), veil = cols(img.replace(/radial-gradient\((?:[^()]|\([^()]*\))*\)/g, '')).filter(x => x.length > 3 && x[3] <= .85);   // (a radial layer is a shine dot or a pattern, not a veil)
        if (st.length) return [0, 1, 2].map(k => st.reduce((a, x) => a + x[k], 0) / st.length).concat(1);
        if (b && b[3] > .9) { if (!veil.length) return b; const al = veil.reduce((a, x) => a + x[3], 0) / veil.length, v = [0, 1, 2].map(k => veil.reduce((a, x) => a + x[k], 0) / veil.length); return [0, 1, 2].map(k => v[k] * al + b[k] * (1 - al)).concat(1); } return null; }
      if (b && b[3] > .9) return b; if (b && b[3] > .05) return null; } return null; };
  const sig = el => { let s = el.tagName.toLowerCase(); const c = (el.getAttribute('class') || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).join('.'); if (c) s += '.' + c; const pc = el.parentElement && (el.parentElement.getAttribute('class') || '').trim().split(/\s+/)[0]; return (pc ? pc + '>' : '') + s; };
  const EM = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{265F}\u{2668}-\u{26FF}\u{2700}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{1F1E6}-\u{1F1FF}]/u;
  const house = getComputedStyle(document.body).fontFamily.split(',')[0].replace(/["']/g, '').trim();
  const tiny = {}, low = {}, emo = {}, font = {}; let texts = 0;
  const tw = document.createTreeWalker(app, NodeFilter.SHOW_TEXT); let n;
  while ((n = tw.nextNode())) { const t = n.nodeValue.trim(); if (!t) continue; const el = n.parentElement; if (!el || !vis(el)) continue;
    const rg = document.createRange(); rg.selectNodeContents(n); const rr = rg.getBoundingClientRect(); if (!rr.width || !rr.height) continue; texts++;
    const cs = getComputedStyle(el); let fs = parseFloat(cs.fontSize) || 0;
    if (el instanceof SVGElement) { const m = el.getScreenCTM(); if (m) fs *= Math.hypot(m.a, m.b); } else if (el.offsetWidth) fs *= el.getBoundingClientRect().width / el.offsetWidth || 1;
    if (fs && fs < 10.5 && /[\u0600-\u06FFA-Za-z0-9]/.test(t)) { const k = sig(el); (tiny[k] = tiny[k] || [0, 99, t.slice(0, 16)])[0]++; tiny[k][1] = Math.min(tiny[k][1], +fs.toFixed(1)); }
    if (EM.test(t)) { const k = sig(el); (emo[k] = emo[k] || [0, t.slice(0, 18)])[0]++; }
    const ff = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(); if (ff !== house && /[\u0600-\u06FFA-Za-z]/.test(t)) { const k = sig(el) + ' «' + ff + '»'; font[k] = (font[k] || 0) + 1; }
    if (!(el instanceof SVGElement)) { const fg = rgb(cs.color), bg = bgOf(el); if (fg && bg && fg[3] > .9) { const a = lum(fg), b = lum(bg), cr = (Math.max(a, b) + .05) / (Math.min(a, b) + .05); const big = fs >= 18 || (fs >= 14 && +cs.fontWeight >= 700);
        if (cr < (big ? 3 : 4.5)) { const k = sig(el); (low[k] = low[k] || [0, 99, t.slice(0, 16)])[0]++; low[k][1] = Math.min(low[k][1], +cr.toFixed(2)); } } } }
  o.texts = texts; o.tiny = tiny; o.contrast = low; o.emoji = emo; o.font = font;
  const tap = {}, cut = {}; let ctl = 0;
  for (const el of B.querySelectorAll('[data-ga],[data-a],button,input,select')) { if (el.disabled || el.hasAttribute('disabled') || el.classList.contains('sc-go') || !vis(el)) continue; const r = el.getBoundingClientRect(); if (!r.width && !r.height) continue; ctl++;
    if (Math.min(r.width, r.height) < 32) { const k = sig(el); (tap[k] = tap[k] || [0, 99])[0]++; tap[k][1] = Math.min(tap[k][1], Math.round(Math.min(r.width, r.height))); }
    if (r.left < R.left - 3 || r.right > R.right + 3 || r.bottom > Math.max(R.bottom, innerHeight) + 3) { const k = sig(el); cut[k] = (cut[k] || 0) + 1; } }
  o.ctl = ctl; o.tap = tap; o.cut = cut;
  // a solid ring round something large (a board's outline is a shadow with no offset and no blur): is it whole?
  const clip = {}; for (const el of B.querySelectorAll('*')) { const sh = getComputedStyle(el).boxShadow; if (sh === 'none') continue; const r = el.getBoundingClientRect(); if (r.width < 120 || r.height < 60 || !vis(el)) continue; let sp = 0;
    for (const t of sh.split(/,(?![^(]*\))/)) { if (/inset/.test(t)) continue; const m = /(-?[\d.]+)px (-?[\d.]+)px ([\d.]+)px (-?[\d.]+)px/.exec(t); if (m && !+m[1] && !+m[2] && !+m[3] && +m[4] > 0) sp = Math.max(sp, +m[4]); } if (!sp) continue;
    for (let p = el.parentElement; p; p = p.parentElement) { const c = getComputedStyle(p); if (p !== document.documentElement && c.overflowX === 'visible' && c.overflowY === 'visible') continue; const q = p === document.documentElement ? { left: 0, top: 0, right: innerWidth, bottom: innerHeight } : p.getBoundingClientRect();
      const cutBy = [['left', q.left - (r.left - sp)], ['right', r.right + sp - q.right], ['top', q.top - (r.top - sp)], ['bottom', r.bottom + sp - q.bottom]].filter(x => x[1] > .9); if (cutBy.length) { clip[sig(el)] = cutBy.map(x => x[0] + ' ' + x[1].toFixed(0) + 'px').join(', '); break; } } }
  o.clip = clip;
  // the largest empty band: rows of the board no leaf element paints on
  const H = Math.round(R.height), row = new Uint8Array(Math.max(1, H));
  for (const el of B.querySelectorAll('*')) { if (el.children.length && !(el instanceof SVGSVGElement) && !/^(BUTTON|svg)$/i.test(el.tagName)) { const c = getComputedStyle(el); const bg = rgb(c.backgroundColor); if (!((bg && bg[3] > .05) || c.backgroundImage !== 'none' || c.boxShadow !== 'none')) continue; }
    if (el.closest('svg') && !(el instanceof SVGSVGElement)) continue; if (!vis(el)) continue; const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue; const a = Math.max(0, Math.round(r.top - R.top)), b = Math.min(H, Math.round(r.bottom - R.top)); for (let y = a; y < b; y++) row[y] = 1; }
  let best = 0, run = 0, at = 0; for (let y = 0; y < H; y++) { if (row[y]) run = 0; else { run++; if (run > best) { best = run; at = y - run + 1; } } }
  o.gap = [H ? +(best / H).toFixed(2) : 0, H ? +(at / H).toFixed(2) : 0, H];
  o.loops = document.getAnimations().filter(a => { try { return a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations === Infinity; } catch (e) { return false; } }).map(a => { const t = a.effect.target; return t ? sig(t) : '?'; }).slice(0, 6);
  o.svg = [...B.querySelectorAll('svg')].filter(s => !s.closest('svg svg') && vis(s)).map(s => { const r = s.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), s.querySelectorAll('*').length, (s.getAttribute('class') || '').split(/\s+/)[0], /(^|\s)sc-/.test(s.getAttribute('class') || '') ? 1 : 0]; }).filter(x => x[0] >= 150 && x[2] >= 12);
  o.nodes = B.querySelectorAll('*').length; return o; };
const srv = http.createServer((q, r) => { const f = P.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[P.extname(f)] || 'application/octet-stream' }); r.end(b || ''); }); }).listen(0, async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, colorScheme: DARK ? 'dark' : 'light' }), p = await ctx.newPage();
  if (A.lite != null) await p.addInitScript(v => { try { localStorage.setItem('alaabna.lite', v); } catch (e) { } }, String(A.lite));
  const errs = []; let cur = ''; p.on('pageerror', e => errs.push([cur, e.message.slice(0, 160)])); p.on('console', m => { if (m.type() === 'error') errs.push([cur, m.text().slice(0, 160)]); });
  await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort()); await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await p.waitForFunction(() => typeof GAMES === 'object' && Object.keys(GAMES).length > 100); await p.click('[data-a=local]');
  const cdp = await ctx.newCDPSession(p); await cdp.send('Performance.enable'); const task = async () => (await cdp.send('Performance.getMetrics')).metrics.find(m => m.name === 'TaskDuration').value;
  let games = await p.evaluate(() => Object.keys(GAMES).filter(k => !GAMES[k].off)); if (A.games) games = A.games.split(','); if (A.part) { const [i, n] = A.part.split('/').map(Number); games = games.filter((_, k) => k % n === i - 1); }
  // --fast: a short look (no still second), all games in about two minutes with three parts
  const W = A.fast ? 260 : 1300, res = {};
  for (const g of games) { cur = g; const row = { g };
    try { row.n = await p.evaluate(g => { const n = [3, 2, 4, 5, 6].find(n => typeof fitN !== 'function' || fitN(g, n)) || 3; S.localN = n; S.bots = {}; if (typeof NOLOCAL !== 'undefined' && NOLOCAL.has(g)) for (let k = 1; k < n; k++) S.bots[k] = 2; S.modal = null; S.browse = true; setGame(g); S.gw = false; S.modal = null; S.showResult = false; render(); return n; }, g);
      const step = k => p.evaluate(async k => { const G = GAMES[S.st.g]; for (let i = 0; i < k; i++) { const d = S.st.d; if (!d || d.win != null) break; try { if (isSimul(G, d)) { for (let q = 0; q < d.pl.length; q++) if (!hasPicked(S.st.d, q)) botClick(G, S.st.d, q, 2, true); } else { let nd = G.bot ? G.bot(d, d.turn, 1) : undefined; if (nd === undefined) nd = botClick(G, d, d.turn, 1, false); if (nd && nd !== d) act(nd); } } catch (e) { } await new Promise(r => setTimeout(r, 30)); } S.gw = false; S.modal = null; S.showResult = false; render(); await new Promise(r => setTimeout(r, 250)); const c = app.querySelector('.cover [data-a=reveal]'); if (c) { c.click(); await new Promise(r => setTimeout(r, 250)); } }, k);
      await step(0); await p.waitForTimeout(W); row.a = await p.evaluate(measure);
      if (!A.fast) { const t0 = await task(); await p.waitForTimeout(1000); row.idle = Math.round(1000 * (await task() - t0)); }
      if (A.shots) await p.screenshot({ path: P.join(A.shots, `${g}-a${DARK ? '-d' : ''}.png`) });
      await step(7); await p.waitForTimeout(W); row.b = await p.evaluate(measure);
      if (A.shots) await p.screenshot({ path: P.join(A.shots, `${g}-b${DARK ? '-d' : ''}.png`) });
    } catch (e) { row.fail = String(e.message || e).slice(0, 200); }
    res[g] = row; }
  fs.writeFileSync(OUT, JSON.stringify({ at: new Date().toISOString(), dark: DARK, lite: A.lite ?? null, res, errs })); console.log('games', Object.keys(res).length, 'errors', errs.length, '→', OUT); await b.close(); srv.close(); });
