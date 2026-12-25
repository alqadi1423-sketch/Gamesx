// Usage: node tools/test/online/resume.js <port>
//   Coming back to a room: a reload returns the host and a guest to their room and game by itself, and from the home screen,
//   «أونلاين» then «ارجع لغرفتك» does the same. Ends with RESUME OK or RESUME FAILURES n. Starts its own relay.mjs on <port>.
const L = require('./lib'); const port = +process.argv[2] || 18963;
const fails = []; const ok = (c, what, ...a) => { if (c) console.log('ok', what); else { fails.push(what); console.log('FAIL', what, ...a); } };
const where = p => p.evaluate(() => ({ mode: S.mode, host: S.mode === 'online' && amHost(), g: S.st.g, code: S.code, me: S.me }));
(async () => { const srv = await L.startServer(port, {}); const b = await L.newBrowser();
  try { const h = await L.newPlayer(b, port, 'H'), g = await L.newPlayer(b, port, 'G');
    const code = await L.createRoom(h); await L.joinRoom(g, code); await L.sleep(1200); await L.pickGame(h, 'ttt'); await L.sleep(1500);
    const g0 = await where(g);
    // 1. a reload comes back by itself: the host still holds the room, the guest still has its seat
    await h.reload(); await h.waitForFunction(() => typeof S === 'object' && S.mode === 'online' && S.st.g === 'ttt' && amHost(), null, { timeout: 15000 }).catch(() => {});
    const h1 = await where(h); ok(h1.mode === 'online' && h1.host && h1.g === 'ttt' && h1.code === code, 'host after a reload: same room, still its owner', JSON.stringify(h1));
    await g.reload(); await g.waitForFunction(() => typeof S === 'object' && S.mode === 'online' && S.st.g === 'ttt' && S.me != null, null, { timeout: 15000 }).catch(() => {});
    const g1 = await where(g); ok(g1.mode === 'online' && !g1.host && g1.g === 'ttt' && g1.me === g0.me, 'guest after a reload: same room, same seat', JSON.stringify(g1));
    // 2. from the home screen: «أونلاين» shows the saved room, one tap goes back to it
    await g.evaluate(() => { S.modal = null; S.mode = null; render(); }); await L.sleep(300); await g.click('[data-a=lobby]'); await L.sleep(400);
    const btn = await g.$('[data-a=resume]'); ok(!!btn, 'the online screen shows «ارجع لغرفتك»');
    if (btn) { await btn.click(); await g.waitForFunction(() => S.mode === 'online' && S.st.g === 'ttt' && S.me != null, null, { timeout: 15000 }).catch(() => {});
      const g2 = await where(g); ok(g2.mode === 'online' && g2.g === 'ttt' && g2.me === g0.me, 'guest back through the button: same seat', JSON.stringify(g2)); }
    for (const p of [h, g]) ok(!p.pageErrors.length, 'no page errors ' + p.label, String(p.pageErrors).slice(0, 300));
  } catch (e) { ok(false, 'ERR', String(e.stack || e).slice(0, 500)); } finally { await b.close(); srv.kill(); }
  console.log(fails.length ? 'RESUME FAILURES ' + fails.length : 'RESUME OK'); process.exit(fails.length ? 1 : 0); })();
