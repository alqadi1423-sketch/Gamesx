// Server guards for docs/rules.md: runs the real worker/index.js against stand-ins for the Durable Object runtime,
// locally, with no deploy.   node tools/guards/test-worker.mjs
//   1. a message in one room never reaches another room
//   2. a message over the size limit is dropped, and a phone over the rate limit is cut off
//   3. joining a code nobody opened is refused, and malformed room paths are refused
//   4. nothing a player sends (chat included) is written to the logs
//   5. failed joins from one source are counted across every code (one shared counter), and past the limit that source is
//      refused; joining an open room is untouched; the source's address is never stored
//   6. a request that says neither ?c=1 nor ?j=1 is refused
//   7. opening rooms is guessing too: one source opens 20 at most, and past its limit ?c=1 answers the same for a code
//      in use and a free one, and opens nothing; ?c=1&j=1 does not dodge the count
//   8. rooms an address opened never put its players out: it still joins a room that is open
//   9. a gate that cannot answer lets nobody through, and its answer is not one that makes an app leave its room
//  10. an IPv6 source is its /64
//  11. a web page of another site is refused; the site, the app and whatever is not an http(s) page elsewhere get in
//  12. a storm of joins never gets the phones in the room cut off: a room lets in 16 joins in 10 s and tells the rest
//      it is full; a room holds 16; a full room that comes back at once stays inside every limit
//  13. a socket the room has shut says nothing more to the room
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// --- stand-ins for the Workers runtime (only what worker/index.js uses) ---
class FakeWS {
  constructor() { this.out = []; this.closed = null; this.att = null; this.peerSide = null; }
  accept() {} send(s) { this.out.push(s); } close(code, why) { this.closed = { code, why }; }
  serializeAttachment(a) { this.att = JSON.parse(JSON.stringify(a)); } deserializeAttachment() { return this.att; }
  msgs() { return this.out.map(s => { try { return JSON.parse(s); } catch { return s; } }); }
}
globalThis.WebSocketPair = function () { const a = new FakeWS(), b = new FakeWS(); a.peerSide = b; b.peerSide = a; return { 0: a, 1: b }; };
globalThis.WebSocketRequestResponsePair = function (q, r) { this.q = q; this.r = r; };
globalThis.Response = class { constructor(body, init = {}) { this.status = init.status || 200; this.webSocket = init.webSocket; this.body = body;
  const h = new Map(Object.entries(init.headers || {}).map(([k, v]) => [k.toLowerCase(), v])); this.headers = { get: k => h.get(String(k).toLowerCase()) ?? null }; }
  async json() { return JSON.parse(this.body); } };
function makeCtx(store = new Map()) {
  const socks = []; let alarm = null;
  return { socks, store, getWebSockets: () => socks.filter(w => !w.closed), acceptWebSocket: w => socks.push(w), setWebSocketAutoResponse() {}, getWebSocketAutoResponseTimestamp: () => null,
    storageDump: () => store.entries(),
    storage: { get: async k => store.get(k), put: async (k, v) => { store.set(k, v); }, deleteAll: async () => store.clear(), getAlarm: async () => alarm, setAlarm: async t => { alarm = t; } } };
}

// load a copy of the worker as an ES module
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wk-')), copy = path.join(tmp, 'worker.mjs');
fs.copyFileSync(path.join(ROOT, process.env.WORKER || 'worker/index.js'), copy);
const logged = []; for (const k of ['log', 'info', 'warn', 'error', 'debug']) { const o = console[k]; console[k] = (...a) => { logged.push(a.map(String).join(' ')); }; console['_' + k] = o; }
const { Room, default: worker } = await import(pathToFileURL(copy).href);
const say = (...a) => console._log(...a);

const rooms = new Map(); const env = { ROOMS: { idFromName: n => n, get: n => { if (!rooms.has(n)) rooms.set(n, new Room(makeCtx(), {})); return rooms.get(n); } } };
const req = (p, extra = {}) => ({ url: 'https://x' + p, headers: { get: h => (h === 'Upgrade' ? (extra.upgrade ?? 'websocket') : h === 'CF-Connecting-IP' ? (extra.ip ?? '198.51.100.1') : h === 'Origin' ? (extra.origin ?? null) : null) } });
async function join(code, q = '', ip, origin) { const r = await worker.fetch(req(`/ws/g-${code}${q}`, { ...(ip ? { ip } : {}), ...(origin ? { origin } : {}) }), env); const client = r.webSocket, server = client && client.peerSide; return { r, client, server, room: rooms.get('g-' + code) }; }

const fails = [];
const check = (name, ok, why) => { if (!ok) fails.push(`${name}: ${why}`); say(`${ok ? '✓' : '✗'} ${name}`); };

// 1. isolation
{ const a1 = await join('aaaa', '?c=1'), a2 = await join('aaaa', '?j=1'), b1 = await join('bbbb', '?c=1');
  await a1.room.webSocketMessage(a1.server, JSON.stringify({ t: 'p', p: { secret: 'ROOM-A-ONLY' } }));
  const leak = b1.server.out.some(s => s.includes('ROOM-A-ONLY')), got = a2.server.out.some(s => s.includes('ROOM-A-ONLY'));
  check('a room message stays in its room', got && !leak && a1.room !== b1.room, `other room got it: ${leak}, same room got it: ${got}`); }
// 2a. size limit
{ const r1 = await join('size1', '?c=1'), r2 = await join('size1', '?j=1'); const big = JSON.stringify({ t: 'p', p: { x: 'y'.repeat(40000) } });
  await r1.room.webSocketMessage(r1.server, big);
  check('a message over the size limit is dropped', !r2.server.out.some(s => s.length > 32768), 'the big message was passed on'); }
// 2b. rate limit
{ const r1 = await join('rate1', '?c=1'), r2 = await join('rate1', '?j=1');
  for (let i = 0; i < 130; i++) await r1.room.webSocketMessage(r1.server, JSON.stringify({ t: 'p', p: { i } }));
  const passed = r2.server.msgs().filter(m => m.t === 'p').length;
  check('a phone over the rate limit is cut off', r1.server.closed && r1.server.closed.code === 1008 && passed <= 120, `closed=${JSON.stringify(r1.server.closed)} passed=${passed}`); }
// 3. joining a code nobody opened, and malformed paths
{ const j = await join('none1', '?j=1'); const told = j.client && j.client.peerSide.out.concat(j.client.out).some(s => s.includes('noroom'));
  const closed = j.client && (j.client.closed || j.client.peerSide.closed);
  check('joining a code nobody opened is refused', told && closed && closed.code === 4004 && !(j.room.ctx.socks.length), `told=${told} closed=${JSON.stringify(closed)}`);
  const bad = await Promise.all(['/ws/g-ab', '/ws/g-abcdefg', '/ws/x-abcd', '/ws/g-AB$D'].map(p => worker.fetch(req(p), env)));
  check('malformed room paths are refused', bad.every(r => r.status === 404), bad.map(r => r.status).join(','));
  const nows = await worker.fetch(req('/ws/g-abcd', { upgrade: '' }), env); check('a room needs a WebSocket', nows.status === 426, String(nows.status)); }
// 4. nothing a player sends is logged
{ const r1 = await join('logs1', '?c=1'); await join('logs1', '?j=1'); const chat = 'CHAT-TEXT-' + Date.now();
  await r1.room.webSocketMessage(r1.server, JSON.stringify({ t: 'p', p: { ch: [{ x: chat }] } })); await r1.room.webSocketMessage(r1.server, 'not json ' + chat);
  await r1.room.webSocketClose(r1.server); await r1.room.alarm();
  const src = fs.readFileSync(copy, 'utf8').replace(/\/\/[^\n]*/g, '');
  check('nothing a player sends is written to the logs', !logged.some(l => l.includes(chat)) && !/\bconsole\.\w+\s*\(/.test(src), `logged=${logged.length} console in source=${/\bconsole\./.test(src)}`); }

// 5. guessing: failed joins from one source count across codes, past the limit the source is refused
{ const host = await join('real1', '?c=1', '203.0.113.9');
  const IP = '192.0.2.77'; const tell = j => (j.client ? j.client.peerSide.out.concat(j.client.out) : []).some(s => s.includes('noroom'));
  const before = await join('real1', '?j=1', IP); const okBefore = !tell(before) && before.server && !before.server.closed;
  let refusedUnknown = 0; for (let i = 0; i < 20; i++) if (tell(await join('zz' + String(i).padStart(3, '0'), '?j=1', IP))) refusedUnknown++;
  const after = await join('real1', '?j=1', IP); const blocked = tell(after);
  const other = await join('real1', '?j=1', '198.51.100.200'); const otherOk = !tell(other) && other.server && !other.server.closed;
  const stored = [...rooms.values()].some(r => [...(r.ctx.storageDump ? r.ctx.storageDump() : [])].some(v => JSON.stringify(v).includes(IP)));
  check('a source that failed 20 joins on different codes is refused', refusedUnknown === 20 && blocked, `unknown refused=${refusedUnknown} then real room refused=${blocked}`);
  check('joining an open room is untouched by the limit', okBefore && otherOk, `before=${okBefore} other source=${otherOk}`);
  check('the source address is never stored or logged', !stored && !logged.some(l => l.includes(IP)), `stored=${stored}`); }
// 6. a request that says neither ?c=1 nor ?j=1
{ const j = await join('noflag'); const told = j.client && j.client.peerSide.out.concat(j.client.out).some(s => s.includes('noroom'));
  check('a request with neither ?c=1 nor ?j=1 is refused', told && !(j.room.ctx.socks.length), `told=${told}`); }

// --- for the cases below: is this socket in the room, what was it told, is this code open, a presence, leaving ---
const inn = j => !!(j.server && !j.server.closed && j.server.out.some(s => s.includes('"hello"')));
const said = j => (j.client ? j.client.peerSide.out.join('') : ''), closeCode = j => (j.client && j.client.peerSide.closed ? j.client.peerSide.closed.code : null);
const answer = j => JSON.stringify(j.client ? [j.client.peerSide.out, j.client.peerSide.closed] : [j.r.status]);
const isOpen = code => !!rooms.get('g-' + code) && rooms.get('g-' + code).ctx.store.has('open');
const P = () => JSON.stringify({ t: 'p', p: { hb: 1 } });
const leave = j => j.room.webSocketClose(j.server);
const n3 = i => String(i).padStart(3, '0');

// 7. opening rooms is guessing too
{ await join('g7live', '?c=1', '203.0.113.70'); const IP = '192.0.2.70'; let made = 0;
  for (let i = 0; i < 80; i++) if (inn(await join('g7' + n3(i), '?c=1', IP))) made++;
  const onLive = await join('g7live', '?c=1', IP), onFree = await join('g7free', '?c=1', IP);
  check('one source opens 60 rooms at most', made === 60, `opened ${made} of 80`);
  check('past its limit ?c=1 answers the same for a code in use and a free one, and opens nothing', answer(onLive) === answer(onFree) && said(onFree).includes('taken') && !isOpen('g7free'), `${answer(onLive)} / ${answer(onFree)} opened=${isOpen('g7free')}`);
  // a source that used its guesses on joins gets nothing from ?c=1 either
  await join('g7liv2', '?c=1', '203.0.113.71'); const IP2 = '192.0.2.71'; for (let i = 0; i < 20; i++) await join('g7b' + n3(i), '?j=1', IP2);
  const cLive = await join('g7liv2', '?c=1', IP2), cFree = await join('g7fre2', '?c=1', IP2), jLive = await join('g7liv2', '?j=1', IP2), jFree = await join('g7non2', '?j=1', IP2);
  check('a source past its failed joins learns nothing from ?c=1 or from ?j=1', answer(cLive) === answer(cFree) && !isOpen('g7fre2') && answer(jLive) === answer(jFree) && !inn(jLive), `c: ${answer(cLive)} / ${answer(cFree)} j: ${answer(jLive)} / ${answer(jFree)}`);
  const IP3 = '192.0.2.72'; let both = 0; for (let i = 0; i < 80; i++) if (inn(await join('g7c' + n3(i), '?c=1&j=1', IP3))) both++;
  check('?c=1&j=1 is counted as opening a room', both === 60, `opened ${both} of 80`); }
// 8. rooms an address opened never put its players out; an ordinary evening is untouched
{ const IP = '192.0.2.80'; await join('g8mine', '?c=1', IP); for (let i = 0; i < 65; i++) await join('g8' + n3(i), '?c=1', IP);
  const back = await join('g8mine', '?j=1', IP);
  check('an address past its limit of opened rooms still joins a room that is open', inn(back), answer(back));
  const IP2 = '192.0.2.81'; let ok = true; for (let i = 0; i < 3; i++) { ok = ok && inn(await join('g8h' + i, '?c=1', IP2)); for (let k = 0; k < 3; k++) ok = ok && inn(await join('g8h' + i, '?j=1', IP2)); }
  check('opening 3 rooms and joining each 3 times from one address is untouched', ok, 'one of them was refused'); }
// 9. a gate that cannot answer
{ const live = await join('g9live', '?c=1', '203.0.113.90'); const gate = rooms.get('gate'); gate.fetch = async () => { throw new Error('overloaded'); };
  const j = await join('g9live', '?j=1', '192.0.2.90'), c = await join('g9free', '?c=1', '192.0.2.91'); delete gate.fetch;
  const inRoom = live.room.ctx.socks.length, after = await join('g9live', '?j=1', '192.0.2.90');
  check('when the gate cannot answer no request reaches a room', !inn(j) && !inn(c) && !isOpen('g9free') && inRoom === 1, `join in=${inn(j)} opened=${isOpen('g9free')} sockets in the room=${inRoom}`);
  check('and its answer is not one that makes an app leave its room', [j, c].every(x => closeCode(x) && ![4004, 4009].includes(closeCode(x)) && !/noroom|taken|hello/.test(said(x))), `${answer(j)} / ${answer(c)}`);
  check('when the gate answers again the same join gets in', inn(after), answer(after)); }
// 10. an IPv6 source is its /64
{ await join('g10liv', '?c=1', '203.0.113.100'); for (let i = 0; i < 20; i++) await join('g10' + n3(i), '?j=1', '2001:db8:1:2::' + (i + 1).toString(16));
  const same = await join('g10liv', '?j=1', '2001:0DB8:0001:0002:aaaa:bbbb:cccc:dddd'), next = await join('g10liv', '?j=1', '2001:db8:1:3::1');
  check('failed joins from the addresses of one IPv6 /64 are one source, and the next /64 is another', !inn(same) && said(same).includes('noroom') && inn(next), `same /64: ${answer(same)} next /64 in=${inn(next)}`); }
// 11. a web page of another site is refused before the gate or a room is asked
{ await join('o11aaa', '?c=1', '203.0.113.110', 'https://x'); const IP = '192.0.2.110';
  const ours = ['https://x', 'http://x', 'https://x:8443', 'https://localhost', 'http://localhost:8787', 'http://127.0.0.1:8787', 'capacitor://localhost', 'ionic://localhost', 'null', 'file://', 'chrome-extension://abcdef', 'not an address', undefined];
  const theirs = ['https://evil.example', 'http://evil.example:8080', 'https://x.evil.example', 'https://localhost.evil.example', 'https://127.0.0.1.evil.example', 'https://xx'];
  const gotIn = []; for (const o of ours) { const j = await join('o11aaa', '?j=1', IP, o); if (inn(j)) { gotIn.push(o); await leave(j); } }
  const refused = []; for (const o of theirs) { const r = await worker.fetch(req('/ws/g-o11zzz?j=1', { ip: IP, origin: o }), env); if (r.status === 403 && !r.webSocket) refused.push(o); }
  check('the site, the app and whatever is not an http(s) page elsewhere get in', gotIn.length === ours.length, `refused: ${ours.filter(o => !gotIn.includes(o)).join(', ')}`);
  check('a web page of another site is refused', refused.length === theirs.length, `let in: ${theirs.filter(o => !refused.includes(o)).join(', ')}`);
  for (let i = 0; i < 25; i++) await worker.fetch(req('/ws/g-o11zzz?j=1', { ip: IP, origin: 'https://evil.example' }), env);
  const mine = await join('o11aaa', '?j=1', IP, 'https://x');
  check('and what it tried is not counted against its visitor, nor asked of any room', !rooms.has('g-o11zzz') && inn(mine), `room asked=${rooms.has('g-o11zzz')} visitor in=${inn(mine)}`); }
// 12. a storm of joins: every phone in a room answers each join it hears with its presence (transport-ws.js)
{ const H = await join('f12aaa', '?c=1', '203.0.113.120'), B = await join('f12aaa', '?j=1', '203.0.113.121'); const honest = [H, B], seen = new Map(honest.map(h => [h, 0])); let got = 0, full = 0;
  const answerJoins = async () => { for (const h of honest) { const n = h.server.msgs().filter(m => m.t === 'join').length; for (let i = seen.get(h); i < n && !h.server.closed; i++) await h.room.webSocketMessage(h.server, P()); seen.set(h, n); } };
  await answerJoins();
  for (let k = 0; k < 150; k++) { const a = await join('f12aaa', '?j=1', '192.0.2.120'); if (inn(a)) { got++; await answerJoins(); await leave(a); } else if (said(a).includes('full') && closeCode(a) === 4001) full++; }
  check('a storm of joins does not get the phones in the room cut off', honest.every(h => !h.server.closed), honest.map(h => JSON.stringify(h.server.closed)).join(' '));
  check('a room lets in 16 joins in 10 s and tells the rest it is full', got === 15 && full === 135, `1 + ${got} got in, ${full} of 150 told full`);
  const now = Date.now; Date.now = () => now() + 10001; const later = await join('f12aaa', '?j=1', '192.0.2.120'); Date.now = now;
  check('ten seconds later the room lets people in again', inn(later), answer(later)); }
// a room has 16 places; and a full room that comes back at once after the server restarts (16 joins, each phone
// answering every join it hears, then sending as much as its own limit lets it: 100 in 10 s) stays inside every limit
{ const C = 'f12bbb', IP = '203.0.113.125'; const all = [await join(C, '?c=1', IP)]; for (let i = 1; i < 16; i++) all.push(await join(C, '?j=1', IP));
  const extra = await join(C, '?j=1', '203.0.113.126');
  check('a room holds 16 and tells the 17th it is full', all.every(inn) && !inn(extra) && said(extra).includes('full') && closeCode(extra) === 4001, `in=${all.filter(inn).length} 17th: ${answer(extra)}`);
  const store = rooms.get('g-' + C).ctx.store; for (const j of all) j.server.close(1012, 'restart'); rooms.set('g-' + C, new Room(makeCtx(store), {}));
  const back = [], seen = new Map();
  for (let i = 0; i < 16; i++) { const j = await join(C, '?j=1', IP); back.push(j); seen.set(j, 0); if (!inn(j)) continue; await j.room.webSocketMessage(j.server, P());
    for (const h of back) { if (h === j || !inn(h)) continue; const n = h.server.msgs().filter(m => m.t === 'join').length; for (let k = seen.get(h); k < n; k++) await h.room.webSocketMessage(h.server, P()); seen.set(h, n); } }
  for (const h of back) for (let k = 0; k < 100 && inn(h); k++) await h.room.webSocketMessage(h.server, P());
  check('a full room that comes back at once stays inside every limit', back.length === 16 && back.every(inn), `back in and not cut: ${back.filter(inn).length} of 16`); }
// 13. a socket the room has shut says nothing more: one shut for silence, and one cut for flooding even after the room
//     object was rebuilt (as when the room slept and its memory is gone)
{ const C = 's13aaa'; const H = await join(C, '?c=1', '203.0.113.130'), Q = await join(C, '?j=1', '203.0.113.131'), F = await join(C, '?j=1', '203.0.113.132');
  Q.server.att.at = Date.now() - 60000; await H.room.alarm(); const shutQ = !!Q.server.closed && Q.server.closed.code === 4008; const n0 = H.server.out.length;
  await Q.room.webSocketMessage(Q.server, JSON.stringify({ t: 'p', p: { x: 'FROM-THE-SILENT-ONE' } }));
  for (let i = 0; i < 125; i++) await F.room.webSocketMessage(F.server, P()); const cutF = !!F.server.closed && F.server.closed.code === 1008;
  await new Room(H.room.ctx, {}).webSocketMessage(F.server, JSON.stringify({ t: 'p', p: { x: 'FROM-THE-CUT-ONE' } }));
  const heard = H.server.out.slice(n0).join('');
  check('a socket the room has shut says nothing more to the room', shutQ && cutF && !heard.includes('FROM-THE-SILENT-ONE') && !heard.includes('FROM-THE-CUT-ONE'), `silent shut=${shutQ} flood cut=${cutF} heard the silent one=${heard.includes('FROM-THE-SILENT-ONE')} the cut one=${heard.includes('FROM-THE-CUT-ONE')}`); }

fs.rmSync(tmp, { recursive: true, force: true });
if (fails.length) { say(`${fails.length} failed`); for (const f of fails) say('  ' + f); process.exit(1); }
say('all worker guards passed');
