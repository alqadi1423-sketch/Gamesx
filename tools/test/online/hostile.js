// Usage: node tools/test/online/hostile.js <port>   (about a minute; one line per case, ends with HOSTILE OK or HOSTILE FAILURES n)
// A hostile peer may put any text anywhere: nothing it sends, and nothing a phone saved, may become an element on a phone.
// The marker is harmless markup (elements carrying data-pwn: no script, nothing to load). A phone whose page ends up with
// such an element, or with an uncaught error, has failed; a case also fails when the hostile text never got through at all
// (then it would prove nothing).
//  1) a hostile HOST: the marker in every string of the state, of the private parts and of the copy it leaves for whoever
//     takes over; then it goes away and a guest takes the room over from that copy (a game with secrets, and a public game
//     whose copy carries a state it should not)
//  2) a hostile GUEST: its name, a chat line, a move in a public game, a typed answer, a private part, a pick
//  3) what a phone saved: a game on one phone and a hosted room, read back from storage with the marker in them
//  4) a hostile version.json for the app's update notice
const L = require('./lib'); const port = +process.argv[2];
const M = '<b data-pwn=1>x</b><img data-pwn=1>"><i data-pwn=1>', M14 = '<b data-pwn=1>', M19 = '<b data-pwn=1>x</b>';
const fails = []; const line = (ok, name, info) => { console.log((ok ? 'ok   ' : 'FAIL ') + name + (info ? '  ' + info : '')); if (!ok) fails.push(name); };
const open = async (b, name) => { const p = await L.newPlayer(b, port, name); p.hard = []; p.on('pageerror', e => p.hard.push(String(e.message || e).slice(0, 160))); return p; };
// what a phone shows: an element made from the marker (the failure), the marker held as text in its state, uncaught errors
const look = p => p.evaluate(() => { const e = document.querySelector('[data-pwn]'); let held = false; try { held = JSON.stringify([S.st.d, S.priv, S.names, Object.values(S.chat || {})]).includes('data-pwn'); } catch (x) { }
  return { pwn: e ? e.outerHTML.slice(0, 100) : null, held, shown: document.body.innerText.includes('data-pwn'), s: S.st.s, g: S.st.g, host: amHost() }; });
// the case passes when no phone made an element or threw, and at least one of them holds the hostile text (it got through)
async function verdict(name, pages, opts = {}) {
  await Promise.all(pages.map(p => p.evaluate(() => { try { render(); } catch (e) { } }))); await L.sleep(150);
  const r = await Promise.all(pages.map(look)); const bad = [];
  r.forEach((x, i) => { if (x.pwn) bad.push(pages[i].label + ' made ' + x.pwn); if (pages[i].hard.length) bad.push(pages[i].label + ' threw ' + pages[i].hard[0]); });
  const got = r.some(x => x.held || x.shown); if (!got && !opts.mayDrop) bad.push('the hostile text never arrived');
  line(!bad.length, name, bad.length ? bad.join(' | ') : (got ? 'shown as text' : 'turned down') + (opts.note ? ', ' + opts.note : ''));
  for (const p of pages) p.hard.length = 0;
}
const until = async (fn, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await L.sleep(200); } return false; };
// in the page: the marker added to the strings of v. 'text': the strings that read as words (so the game still plays);
// 'all': every string. gid, out and win keep their form (a state without it is turned down whole and shows nothing)
const POISON = `window.__poison=(v,mode,M)=>{const text=s=>/[\\s<\\u0600-\\u06FF]/.test(s);
  const w=(x,top)=>typeof x==='string'?(mode==='all'||text(x)?x+M:x):Array.isArray(x)?x.map(y=>w(y)):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,y])=>[k,top&&['gid','out','win'].includes(k)?y:w(y)])):x;
  return w(v,true);};`;

/* ---------- 1) a hostile host ---------- */
async function hostCase(b, game, inject) {
  const tag = 'host/' + game;
  const h = await open(b, 'H'), a = await open(b, 'A'), c = await open(b, 'B'); const guests = [a, c];
  const code = await L.createRoom(h); await L.joinRoom(a, code); await L.joinRoom(c, code); await L.sleep(1000);
  await L.pickGame(h, game); await until(async () => (await Promise.all(guests.map(p => p.evaluate(g => S.st.g === g && !!S.st.d, game)))).every(Boolean));
  await h.evaluate(POISON);
  // the copy for whoever takes over always carries the hostile state, also in a public game (where an honest host sends none)
  if (inject) await h.evaluate(M => { const seal = SEAL.seal.bind(SEAL); SEAL.seal = (pk, o, aad) => seal(pk, aad === 'b' + S.code && S.st.d ? { ...o, d: S.st.d } : o, aad); }, M);
  // the hostile state: the honest one with the marker in its strings, and a private part of marker text for every seat
  const put = mode => h.evaluate(([mode, M]) => { const d0 = window.__d0 || (window.__d0 = S.st.d); const d = window.__poison({ ...d0, last: (d0.last || '') + ' ' }, mode, M);
    S.st = { ...S.st, s: S.st.s + 1, d }; S.priv = S.priv.map((p, r) => d.pl.includes(r) ? window.__poison({ ...(p || { gid: d.gid }), note: 'x ', deep: { a: ['y '] } }, mode, M) : p); publish(); return S.st.s; }, [mode, M]);
  for (const mode of ['all', 'text']) { const s = await put(mode); await until(async () => (await Promise.all(guests.map(p => p.evaluate(s => S.st.s >= s, s)))).every(Boolean), 5000); await L.sleep(400);
    await verdict(`${tag}: the marker in ${mode === 'all' ? 'every string' : 'every text'} of the state and the private parts`, guests); }
  // the guests hold the copy; the host goes away; one of them takes the room over from it
  const hasBk = await until(async () => (await Promise.all(guests.map(p => p.evaluate(() => !!S.bk)))).some(Boolean), 5000);
  await h.ctx.close();
  const took = await until(async () => (await Promise.all(guests.map(p => p.evaluate(() => amHost())))).some(Boolean), 25000); await L.sleep(1200);
  const how = took ? (await Promise.all(guests.map(p => p.evaluate(() => amHost() ? (NLOG.filter(e => e[1] === 'take').pop() || [])[2] : null)))).find(Boolean) : null;
  if (!hasBk || !took || how !== 'bk') line(false, `${tag}: takeover from the hostile copy`, `the path was not taken (copy held: ${hasBk}, took over: ${took}, how: ${how})`);
  else await verdict(`${tag}: takeover from the hostile copy`, guests, { note: 'taken over from the copy' });
  await a.ctx.close(); await c.ctx.close();
}

/* ---------- 2) a hostile guest ---------- */
async function guestCase(b) {
  const x = await open(b, 'X'), y = await open(b, 'Y'), z = await open(b, 'Z'); const all = [x, y, z];
  const code = await L.createRoom(x); await L.joinRoom(y, code); await L.joinRoom(z, code); await L.sleep(1000);
  const others = bad => all.filter(p => p !== bad);
  const start = async g => { await L.pickGame(x, g); await until(async () => (await Promise.all(all.map(p => p.evaluate(g => S.st.g === g && !!S.st.d && S.st.d.win == null, g)))).every(Boolean)); await L.sleep(300); };
  // its name (14 letters at most) and a chat line
  await z.evaluate(n => { S.myName = n; publish(); }, M14);
  await until(async () => (await Promise.all(others(z).map(p => p.evaluate(() => Object.values(S.names).some(n => String(n).includes('data-pwn')))))).every(Boolean));
  await verdict('guest: its name', others(z));
  await z.evaluate(M => { S.myChat = [...S.myChat, { i: 'h' + Date.now().toString(36), t: Date.now(), x: M }]; publish(); }, M);
  await until(async () => (await Promise.all(others(z).map(p => p.evaluate(() => Object.values(S.chat).some(m => String(m.x || '').includes('data-pwn')))))).every(Boolean));
  await Promise.all(others(z).map(p => p.evaluate(() => { S.modal = 'chat'; render(); }))); await verdict('guest: a chat line', others(z));
  await Promise.all(all.map(p => p.evaluate(() => { S.modal = null; render(); })));
  // a move in a public game: the guest whose turn it is hands the host a state with the marker in it
  await start('nim');
  let bad = null; for (let k = 0; k < 4 && !bad; k++) { for (const p of [y, z]) if (await L.canMove(p) === true) { bad = p; break; } if (!bad) { await L.botMove(x); await L.sleep(700); } }
  if (!bad) line(false, 'guest: a move in a public game', 'no guest got the turn');
  else { await bad.evaluate(M => { const d = S.st.d; act({ ...d, last: (d.last || '') + M, zz: [M, { q: M }] }); }, M);
    await until(() => x.evaluate(() => JSON.stringify(S.st.d).includes('data-pwn')), 5000); await L.sleep(500); await verdict('guest: a move in a public game', others(bad)); }
  // a typed answer: a guess in draw and guess, which the host puts on everyone's screen
  await start('tele');
  const dr = await x.evaluate(() => S.st.d.pl[(S.st.d.st + S.st.d.q) % S.st.d.pl.length]);
  const drawer = (await Promise.all(all.map(p => p.evaluate(() => S.me)))).map((r, i) => r === dr ? all[i] : null).find(Boolean);
  await drawer.evaluate(() => { const e = app.querySelector('[data-ga="pw"]'); if (e) e.click(); });
  await until(() => x.evaluate(() => S.st.d && S.st.d.ph === 'draw'), 6000);
  bad = [z, y].find(p => p !== drawer); await L.sleep(400);
  await bad.evaluate(t => { S.draft.pg = t; render(); const e = app.querySelector('[data-ga="send"]'); if (e) e.click(); }, M19);
  await until(() => x.evaluate(() => JSON.stringify(S.st.d.feed || []).includes('data-pwn')), 6000); await L.sleep(500);
  await verdict('guest: a typed answer', others(bad));
  // a private part made of marker text, then a pick with free text in it (two truths and a lie), shown when all have picked
  await start('p_2t1l'); bad = z;
  await bad.evaluate(M => { const d = S.st.d; queueIntent({ t: 'pv', p: { gid: d.gid, rd: d.rd, note: M, deep: { a: [M, { b: M }] } } }); }, M); await L.sleep(900);
  await verdict('guest: a private part', others(bad), { mayDrop: true });
  await bad.evaluate(t => { const d = S.st.d; simulPick(d, d.pl.indexOf(S.me), { a: [t, t + ' 2', t + ' 3'], l: 0 }); }, M19);
  for (const p of others(bad)) await p.evaluate(() => { const d = S.st.d; simulPick(d, d.pl.indexOf(S.me), { a: ['زرت أبها', 'أحب القهوة', 'عندي جمل'], l: 2 }); });
  await until(() => x.evaluate(() => JSON.stringify(S.st.d).includes('data-pwn')), 6000); await L.sleep(600);
  await verdict('guest: a pick', others(bad));
  for (const p of all) await p.ctx.close();
}

/* ---------- 3) what a phone saved ---------- */
async function storageCase(b) {
  // a game on one phone: saved, the marker put into the saved text, then «كمّل اللعبة» after a reload
  const p = await open(b, 'P'); await p.evaluate(POISON);
  await p.evaluate(M => { S.mode = 'local'; S.me = null; S.localN = 2; S.bots = {}; S.st = { g: null, s: 0, d: null, sc: Array(MAXP).fill(0), cfg: { ...CFG0 } }; S.priv = Array(MAXP).fill(null); setGame('nim'); save();
    const l = JSON.parse(localStorage.getItem('alaabna.lgame')); l.st.d = window.__poison({ ...l.st.d, last: 'x ' }, 'all', M); l.priv = [{ gid: l.st.d.gid, note: M }, null, null, null, null, null, null, null];
    // (the page saves its game again when it is left: it is taken out of the game first, so the hostile copy is what stays)
    window.addEventListener('pagehide', e => e.stopImmediatePropagation(), true); S.mode = null; localStorage.setItem('alaabna.lgame', JSON.stringify(l)); sessionStorage.clear(); }, M);
  await p.reload(); await p.waitForFunction(() => typeof S === 'object' && typeof GREADY !== 'undefined' && GREADY); await L.sleep(300);
  const btn = await p.$('[data-a="lresume"]'); if (btn) await btn.click(); await L.sleep(500);
  if (!btn || !(await p.evaluate(() => S.mode === 'local' && S.st.g === 'nim'))) line(false, 'storage: a saved game on one phone', 'the saved game was not offered');
  else { const c = await p.$('.cover [data-a="reveal"]'); if (c) await c.click(); await verdict('storage: a saved game on one phone', [p]); }
  // a hosted room: its saved state replaced by a hostile one, then «ارجع لغرفتك» after a reload (the host takes its room back)
  await p.evaluate(() => { S.mode = null; S.st = { g: null, s: 0, d: null, sc: Array(MAXP).fill(0), cfg: { ...CFG0 } }; render(); });
  await L.createRoom(p); await p.evaluate(POISON);
  await p.evaluate(M => { const d = window.__poison({ ...newD('nim', 0, [0, 1]), last: 'x ' }, 'all', M); const v = JSON.parse(localStorage.getItem('alaabna.v4'));
    v.host = true; v.st = { ...v.st, g: 'nim', s: 7, d }; v.priv = [{ gid: d.gid, note: M }, { gid: d.gid, note: M }, null, null, null, null, null, null];
    window.addEventListener('pagehide', e => e.stopImmediatePropagation(), true); S.mode = 'lobby'; localStorage.setItem('alaabna.v4', JSON.stringify(v)); sessionStorage.clear(); }, M);
  await p.reload(); await p.waitForFunction(() => typeof S === 'object' && typeof GREADY !== 'undefined' && GREADY); await p.click('[data-a="lobby"]'); await L.sleep(300);
  const rb = await p.$('[data-a="resume"]'); if (rb) await rb.click();
  const back = rb && await until(() => p.evaluate(() => S.mode === 'online' && amHost() && S.st.g === 'nim'), 9000); await L.sleep(300);
  if (!back) line(false, 'storage: a saved room taken back by its host', 'the room did not come back with its game');
  else { await p.evaluate(() => { S.browse = false; S.modal = null; render(); }); await verdict('storage: a saved room taken back by its host', [p]); }
  await p.ctx.close();
}

/* ---------- 4) a hostile version.json ---------- */
async function versionCase(b) {
  const p = await open(b, 'V'); const OKURL = 'https://github.com/alqadi1423-sketch/gamesx/releases/tag/app-latest';
  let body = ''; await p.route('**/version.json', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body }));
  const ask = async j => { body = JSON.stringify(j); return p.evaluate(async () => { S.update = null; S.mode = null; render(); if (typeof checkUpdate !== 'function') return { no: 1 }; await checkUpdate(); render();
    const a = document.querySelector('a.upd'); return { upd: !!S.update, href: a ? a.getAttribute('href') : null }; }); };
  const good = await ask({ v: 9999999999, apk: OKURL });
  if (good.no || !good.upd || good.href !== OKURL) { line(false, 'version.json: an honest answer shows the notice', JSON.stringify(good)); await p.ctx.close(); return; }
  line(true, 'version.json: an honest answer shows the notice');
  const tries = [OKURL + M, OKURL + '" data-pwn="1', OKURL + ' ' + M, [OKURL + M], 'javascript:void(0)//' + OKURL, OKURL.replace('/gamesx/', '/gamesx/' + M + '/')];
  const bad = []; for (const u of tries) { const r = await ask({ v: 9999999999, apk: u }); const el = await p.evaluate(() => !!document.querySelector('[data-pwn]')); if (r.upd || r.href || el) bad.push(JSON.stringify(u).slice(0, 60)); }
  line(!bad.length && !p.hard.length, 'version.json: a link that is not exactly our release page is not shown', bad.length ? 'shown: ' + bad.join(' ; ') : p.hard[0] || `${tries.length} hostile links, none shown`);
  await p.ctx.close();
}

(async () => { const srv = await L.startServer(port, {}); const b = await L.newBrowser(); const t0 = Date.now();
  const run = (name, f) => f().catch(e => line(false, name, 'the test itself failed: ' + String(e && e.message).split('\n')[0].slice(0, 200)));
  try { await Promise.all([run('host/uno', () => hostCase(b, 'uno', false)), run('host/nim', () => hostCase(b, 'nim', true)), run('guest', () => guestCase(b)), run('storage', () => storageCase(b)), run('version.json', () => versionCase(b))]); }
  finally { await b.close(); srv.kill(); }
  console.log(`(${((Date.now() - t0) / 1000).toFixed(0)} s)`); console.log(fails.length ? 'HOSTILE FAILURES ' + fails.length : 'HOSTILE OK'); process.exit(fails.length ? 1 : 0); })();
