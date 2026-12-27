'use strict';
// The moves a finger makes inside a scene (a pull, a push, hold-and-release, a tap on the scene), made with real pointer events
// on one phone: each must end in a move of the game. smoke.js presses the scene's hidden button, so it stays green when the
// finger's own way is broken (the dartboard once ignored every press because it carried the shell's data-a). A tap ON the
// piece that moves is tried too.   node tools/test/gestures.js [--root=<public>] [--games=a,b] [--dark]      exits 1 on a miss
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), P = require('path');
const A = Object.fromEntries(process.argv.slice(2).map(a => { const m = /^--([^=]+)(?:=(.*))?$/.exec(a); return [m[1], m[2] ?? '1']; }));
const ROOT = P.resolve(A.root || P.join(__dirname, '..', '..', 'public'));
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };
const sleep = (p, ms) => p.waitForTimeout(ms);
// the moves: each gets the page and the helpers, and makes one move of the game with the finger
const MOVES = {
  r_golf: async (p, h) => h.drag('.gl-svg', [[50, 70], [50, 80], [50, 92], [50, 102]]),
  r_pool: async (p, h) => h.drag('.pl-svg', [[100, 50], [88, 51], [74, 52], [60, 52]]),
  tanks: async (p, h) => h.drag('#tkf', [[60, 20], [54, 25], [48, 30], [44, 34]]),
  r_bowl: async (p, h) => { await h.drag('.bw-svg', [[50, 130], [60, 129], [56, 129]], 30); await h.drag('.bw-svg', [[56, 128], [56, 118], [56, 106], [56, 94], [56, 84]], 16); },
  r_arch: async (p, h) => h.hold('.ar-svg', [0, 100], [-10, 20], 420, 520),
  r_darts: async (p, h) => h.hold('.dt-svg', [0, 60], [20, -40], 420, 520),
  r_jump: async (p, h) => h.tap('.sj-svg', 75, 60),
  // the same move with the finger on the horse itself: it waits until the horse is well inside the scene
  'r_jump:on-the-horse': async (p, h) => { await p.waitForFunction(() => { const r = document.querySelector('.sj-run'), s = document.querySelector('.sj-svg'); if (!r || !s) return false; const a = r.getBoundingClientRect(), b = s.getBoundingClientRect(); return a.left > b.left + 20 && a.right < b.right - 20; }, null, { timeout: 9000, polling: 'raf' });
    const c = await p.evaluate(() => { const a = document.querySelector('.sj-run').getBoundingClientRect(); return [a.left + a.width / 2, a.top + a.height / 2]; }); await p.mouse.click(c[0], c[1]); },
  r_hoops: async (p, h) => { await p.click('.hp-sp[data-i="1"]'); await sleep(p, 250); await h.tap('.hp-svg', 40, 150); },
  r_hop: async (p, h) => h.tap('.hs-svg', 30, 285),
  r_falcon: async (p, h) => { await (await p.$('.fc-q:not([disabled])')).click(); await sleep(p, 250); await h.tap('.fc-svg', 150, 40); },
  r_dhow: async (p, h) => { const pt = await p.$('.dh-pt[data-i="1"]'), b = await pt.boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await sleep(p, 250); await h.tap('.dh-svg', 80, 60); },
  // the finger draws a whole track, a cell at a time; the button that hands it in opens only when the track is whole
  rail: async (p, h) => { await p.waitForFunction(() => RLWU.look && RLWU.can, null, { timeout: 20000 }); const own = await p.evaluate(() => RLWU.mine);
    for (const t of own) { const pts = await p.evaluate(t => { const U = RLWU, r = U.box.getBoundingClientRect(); return rlwPlan(U.F, t, 1.2).map(c => { const q = rlwTurn(c), x = U.look.project(q[0], q[1]); return [r.left + x[0], r.top + x[1]]; }); }, t); await p.mouse.move(...pts[0]); await p.mouse.down(); for (const q of pts.slice(1)) await p.mouse.move(q[0], q[1], { steps: 2 }); await p.mouse.up(); await sleep(p, 80); }
    await p.click('[data-ga=go]:not([disabled])'); },
  // a fish bites by luck: the line is cast until one does (the cast is a button; the pull is the tap that is tried)
  r_fish: async (p, h) => { for (let k = 0; k < 9 && !(await p.$('.fs-run')); k++) { await h.cover(); const sp = await p.$(`.fs-spot[data-i="${k % 3}"]`); if (sp) { const b = await sp.boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height * .7); await sleep(p, 150); } const c = await p.$('[data-ga="cast"]:not([disabled])'); if (c) await c.click(); await sleep(p, 420); }
    if (!(await p.$('.fs-run'))) return 'skip'; await h.mark(); await h.tap('.fs-svg', 250, 130); },
};
const srv = http.createServer((q, r) => { const f = P.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[P.extname(f)] || 'application/octet-stream' }); r.end(b || ''); }); }).listen(0, async () => {
  const b = await chromium.launch(); let names = Object.keys(MOVES); if (A.games) names = names.filter(n => A.games.split(',').includes(n.split(':')[0])); const out = [];
  const one = async name => { const g = name.split(':')[0], ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, colorScheme: A.dark ? 'dark' : 'light' }), p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message.slice(0, 140))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 140)); });
    try { await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort()); await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await p.waitForFunction(() => typeof GAMES === 'object' && Object.keys(GAMES).length > 100); await p.click('[data-a=local]');
      await p.evaluate(g => { S.localN = 2; S.bots = {}; S.modal = null; S.browse = true; setGame(g); S.gw = false; S.modal = null; S.showResult = false; render(); }, g); await sleep(p, 450);
      // what counts as a move: the game's state changed, or (where all choose at once) this phone's own choice went in
      const key = () => p.evaluate(() => JSON.stringify([S.st.d, S.priv || null]).length + ':' + JSON.stringify(S.st.d).split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7));
      let k0 = await key();
      const h = { cover: async () => { const c = await p.$('.cover [data-a=reveal]'); if (c) { await c.click(); await sleep(p, 300); } }, mark: async () => { k0 = await key(); },
        at: (sel, x, y) => p.evaluate(([sel, x, y]) => { const el = document.querySelector(sel), gg = el.querySelector('g.std') || el, m = gg.getScreenCTM(), q = el.createSVGPoint(); q.x = x; q.y = y; const r = q.matrixTransform(m); return [r.x, r.y]; }, [sel, x, y]),
        drag: async (sel, pts, ms = 22) => { const a = await h.at(sel, ...pts[0]); await p.mouse.move(a[0], a[1]); await p.mouse.down(); for (const q of pts.slice(1)) { const c = await h.at(sel, ...q); await p.mouse.move(c[0], c[1]); await sleep(p, ms); } await p.mouse.up(); },
        hold: async (sel, from, to, ms1, ms2) => { const a = await h.at(sel, ...from); await p.mouse.move(a[0], a[1]); await p.mouse.down(); await sleep(p, ms1); const c = await h.at(sel, ...to); await p.mouse.move(c[0], c[1]); await sleep(p, ms2); await p.mouse.up(); },
        tap: async (sel, x, y) => { const c = await h.at(sel, x, y); await p.mouse.click(c[0], c[1]); } };
      await h.cover(); await h.mark(); const r = await MOVES[name](p, h);
      if (r === 'skip') out.push([name, 'skip', 'the luck of this run gave nothing to pull']);
      else { let moved = false; for (let i = 0; i < 16 && !moved; i++) { await sleep(p, 150); moved = (await key()) !== k0; } out.push([name, moved && !errs.length ? 'ok' : 'FAIL', moved ? errs.join(' | ') : 'the finger made no move of the game' + (errs.length ? ' | ' + errs.join(' | ') : '')]); }
    } catch (e) { out.push([name, 'FAIL', String(e.message || e).split('\n')[0].slice(0, 160)]); }
    await ctx.close(); };
  // four phones side by side
  const q = names.slice(); await Promise.all([0, 1, 2, 3].map(async () => { while (q.length) await one(q.shift()); }));
  out.sort((a, b) => names.indexOf(a[0]) - names.indexOf(b[0])); for (const [n, s, why] of out) console.log(`  ${s.padEnd(4)} ${n}${why ? '  ' + why : ''}`);
  const bad = out.filter(x => x[1] === 'FAIL').length; console.log(`${bad ? '✗' : '✓'} gestures: ${out.length} moves made with the finger, ${bad} missed, ${out.filter(x => x[1] === 'skip').length} skipped`);
  await b.close(); srv.close(); process.exit(bad ? 1 : 0); });
