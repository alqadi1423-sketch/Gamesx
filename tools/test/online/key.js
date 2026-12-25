// Usage: node tools/test/online/key.js [port=18962]
//   The device's identity key (public/js/seal.js): kept in IndexedDB as a key that cannot be exported, never as text; a key an
//   older version saved as text is taken over once (same identity) and the text removed; where IndexedDB is blocked or does not
//   answer, the app still starts. Ends with KEY OK or KEY FAILURES n. Starts its own relay.mjs on <port>.
const L = require('./lib');
const port = +process.argv[2] || 18962;
const fails = []; const ok = (c, what, ...a) => { if (c) console.log('ok', what); else { fails.push(what); console.log('FAIL', what, ...a); } };
const state = p => p.evaluate(async () => { await SEAL.ready; let exp = 'refused'; try { await crypto.subtle.exportKey('jwk', SEAL._priv); exp = 'exported'; } catch (e) {}
  return { ok: SEAL.ok, k: SEAL.k, text: localStorage.getItem('alaabna.key'), extractable: SEAL._priv && SEAL._priv.extractable, exp }; });
// an old version's saved key: made in a page, as that version made it
const legacy = p => p.evaluate(async () => { const A = { name: 'ECDH', namedCurve: 'P-256' }, C = crypto.subtle, kp = await C.generateKey(A, true, ['deriveKey']);
  return { text: JSON.stringify({ pub: await C.exportKey('jwk', kp.publicKey), priv: await C.exportKey('jwk', kp.privateKey) }), k: SEAL.b64u(await C.exportKey('raw', kp.publicKey)) }; });
const SEED = t => `if(!localStorage.getItem('t.seeded')){localStorage.setItem('alaabna.key',${JSON.stringify(t)});localStorage.setItem('t.seeded','1');}`;
const NO_IDB = `Object.defineProperty(window,'indexedDB',{get(){throw new Error('blocked');}});`;
const DEAD_IDB = `Object.defineProperty(window,'indexedDB',{value:{open(){return {};}}});`;
(async () => {
  const srv = await L.startServer(port); const b = await L.newBrowser();
  const open = async (...init) => { const ctx = await b.newContext(); for (const s of init) await ctx.addInitScript(s); const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e.message || e)));
    await p.goto(`http://localhost:${port}/`); await p.waitForFunction(() => typeof SEAL === 'object' && typeof S === 'object'); return p; };
  try {
    // 1. a new device: a key that cannot be read out, nothing as text, the same key after a reload
    const A = await open(); const a1 = await state(A);
    ok(a1.ok && a1.text == null && a1.extractable === false && a1.exp === 'refused', 'new device: key cannot be exported and is not text', JSON.stringify({ ...a1, k: '' }));
    await A.reload(); await A.waitForFunction(() => typeof SEAL === 'object'); const a2 = await state(A);
    ok(a2.k === a1.k, 'new device: same identity after a reload');
    // 2. a device with a key saved as text by an older version: same identity, the text removed, and it stays after a reload
    const old = await legacy(A);
    const B = await open(SEED(old.text)); const b1 = await state(B);
    ok(b1.ok && b1.k === old.k, 'old text key: identity kept', b1.k === old.k);
    ok(b1.text == null && b1.exp === 'refused', 'old text key: text removed, key cannot be exported', JSON.stringify({ text: !!b1.text, exp: b1.exp }));
    await B.reload(); await B.waitForFunction(() => typeof SEAL === 'object'); const b2 = await state(B);
    ok(b2.k === old.k && b2.text == null, 'old text key: same identity after a reload');
    // 3. IndexedDB blocked: an old text key is still used and left in place; with none the app starts with a key for this page
    const C1 = await open(NO_IDB, SEED(old.text)); const c1 = await state(C1);
    ok(c1.ok && c1.k === old.k && c1.text != null, 'no IndexedDB: old text key still used and kept');
    const C2 = await open(NO_IDB); const c2 = await state(C2);
    ok(c2.ok && c2.text == null && c2.exp === 'refused', 'no IndexedDB, new device: starts, nothing written as text');
    // 4. IndexedDB that never answers: the app still starts
    const t0 = Date.now(); const D = await open(DEAD_IDB); const d1 = await state(D);
    ok(d1.ok && Date.now() - t0 < 8000, 'IndexedDB that never answers: starts anyway', Date.now() - t0);
    // 5. two devices still seal to each other, and a third cannot open it
    const E = await open(); const kA = (await state(A)).k, kE = (await state(E)).k;
    const msg = await A.evaluate(k => SEAL.seal(k, { x: 7 }, 'label'), kE);
    ok((await E.evaluate(([k, m]) => SEAL.open(k, m, 'label'), [kA, msg]) || {}).x === 7, 'two devices seal and open');
    ok(await B.evaluate(([k, m]) => SEAL.open(k, m, 'label'), [kA, msg]) === null, 'a third device cannot open it');
    for (const [n, p] of [['A', A], ['B', B], ['C1', C1], ['C2', C2], ['D', D], ['E', E]]) ok(!p.errs.length, 'no page errors ' + n, String(p.errs).slice(0, 300));
  } catch (e) { ok(false, 'ERR', String(e.stack || e).slice(0, 500)); } finally { await b.close(); srv.kill(); }
  console.log(fails.length ? 'KEY FAILURES ' + fails.length : 'KEY OK');
  process.exit(fails.length ? 1 : 0);
})();
