// Cloudflare Worker: serves the site from ./public and relays each private room over WebSockets.
// Every room code gets its own Durable Object. The server keeps nothing about the game:
// players send their state, and the room passes it on to everyone else in the same room.

// the app names every room 'g-' + its 4-6 letter code; nothing else gets a room
const ROOM_PATH = /^\/ws\/(g-[a-z0-9]{4,6})$/;
// the biggest real message is a drawing game near its end (about 15 KB); nearby rooms stop at 32 KB too
const MAX_MSG = 32768;
// a phone sends about one message per move (fast test play peaks at 40 in 10 s); more than this is a script
const RATE_MAX = 120, RATE_MS = 10000;
// how long an empty room can still be joined (its players coming back after a break)
const ROOM_KEEP = 12 * 3600 * 1000;
// a phone that has sent nothing (no message, no ping) for SILENT is gone: its socket is closed and the others told it left.
// Without this a phone that lost its signal or changed networks stays in the room (a ghost) until Cloudflare's TCP gives up,
// and ghosts fill the room's 16 places. The app pings after 5 s of quiet (older ones every 20 s)
const SILENT = 45000, SWEEP = 20000;
// guessing room codes: a source (its address, or the /64 of an IPv6 one, see source()) may fail to join FAIL_MAX times
// and may open MAKE_MAX rooms in FAIL_WINDOW. Opening a room is a guess too: its answer tells whether a code is in use
// just as a join does. Past either limit nothing more is opened for it, and every ?c=1 is answered 'taken' whatever the
// code. Its joins are answered 'noroom' whatever the code once its failed joins alone reach FAIL_MAX: opening rooms is
// ordinary play, and it must not put the players of a shared address out of their rooms (an app that comes back to its
// room and is told 'noroom' leaves it). MAKE_MAX is three times FAIL_MAX because a whole home (one address, one /64) opens
// rooms from every phone in it, while a player who mistypes a code once or twice never comes near FAIL_MAX. The count
// lives in one shared object (GATE) for every code, in memory only for the window: the address is never stored or logged.
const FAIL_MAX = 20, MAKE_MAX = 60, FAIL_WINDOW = 10 * 60 * 1000, GATE = 'gate';
// joins a room lets in within JOIN_MS. One more is told 'full', as when the room has no place: an app that was in the
// room keeps trying by itself, a newcomer reads that the room is full. Every phone in a room answers each join with
// its presence (transport-ws.js), and a phone is cut above RATE_MAX messages in 10 s: it may already send 100 by its
// own limit (net.js RATE_N), so joins may add 20 at most. 16 is a full room coming back at once after a deploy; the
// 4 left over are for the away mark and for messages that arrive bunched
const JOIN_MAX = 16, JOIN_MS = 10000;

export class Room {
  constructor(ctx, env) {
    this.ctx = ctx; this.rate = new Map(); // peer -> {t0, n, cut}; only lives while the room is awake
    this.seen = new Map(); // peer -> the last time it sent a message (while awake; pings are answered without waking the room)
    try { ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"t":"ping"}', '{"t":"pong"}')); } catch {}
  }
  lastHeard(ws) {
    const a = ws.deserializeAttachment() || {}; let p = 0;
    try { const d = this.ctx.getWebSocketAutoResponseTimestamp(ws); if (d) p = d.getTime(); } catch {}
    return Math.max(a.at || 0, p, this.seen.get(a.peer) || 0);
  }
  async sweepSoon() { try { const al = await this.ctx.storage.getAlarm(); if (!al || al > Date.now() + SWEEP) await this.ctx.storage.setAlarm(Date.now() + SWEEP); } catch {} }

  // the sockets still in the room (one closed here for silence or flooding may linger until its phone answers the close)
  alive() { return this.ctx.getWebSockets().filter(ws => { try { const a = ws.deserializeAttachment(); return !a?.gone && !this.rate.get(a?.peer)?.cut; } catch { return false; } }); }
  peers() {
    return this.alive().map(ws => { try { return ws.deserializeAttachment()?.peer; } catch { return null; } }).filter(Boolean);
  }
  shut(ws, code, why) { const a = ws.deserializeAttachment() || {}; try { ws.serializeAttachment({ ...a, gone: true }); } catch {} try { ws.close(code, why); } catch {} }

  broadcast(obj, except) {
    const s = JSON.stringify(obj);
    for (const ws of this.alive()) if (ws !== except) { try { ws.send(s); } catch {} }
  }

  // a room exists once its owner opened it (?c=1). Joining a code nobody opened is refused before the player gets in,
  // so a typo or a random guess never makes a room. An empty room stays open for ROOM_KEEP so its players can come back.
  async isOpen() {
    const o = await this.ctx.storage.get('open');
    if (this.ctx.getWebSockets().length) { if (!o) await this.ctx.storage.put('open', { at: Date.now() }); return true; } // a room already live (opened before this rule)
    return !!o && Date.now() - o.at < ROOM_KEEP;
  }

  refuse(t, code) { return refuse(t, code); }

  // the shared counter of guesses (only the object named GATE gets these paths; rooms are reached by /ws/ only).
  // /gate/check is asked before a join and /gate/fail counts one that found no room (n); /gate/make is asked before a
  // room is opened and counts it (c), unless the source is already past its limit
  gate(u) {
    const now = Date.now(), ip = u.searchParams.get('ip') || ''; const f = this.fails || (this.fails = new Map());
    for (const [k, v] of f) if (now - v.t0 >= FAIL_WINDOW) f.delete(k);
    let e = f.get(ip); const make = u.pathname === '/gate/make', blocked = !!e && (e.n >= FAIL_MAX || make && e.c >= MAKE_MAX);
    if (ip && (u.pathname === '/gate/fail' || make && !blocked)) { if (!e) f.set(ip, e = { t0: now, n: 0, c: 0 }); make ? e.c++ : e.n++; }
    return new Response(JSON.stringify({ blocked }), { headers: { 'content-type': 'application/json' } });
  }

  // one more join within JOIN_MS? Only joins that get in count, and only while the room is awake
  letIn() {
    const now = Date.now(), j = this.joins = (this.joins || []).filter(t => now - t < JOIN_MS);
    if (j.length >= JOIN_MAX) return false;
    j.push(now); return true;
  }

  async fetch(req) {
    const u = new URL(typeof req === 'string' ? req : (req.url || 'http://x/'));
    if (u.pathname.startsWith('/gate/')) return this.gate(u);
    const q = u.searchParams;
    if (q.get('c') === '1') {
      // a new room's code is already in use: the app picks another code
      if (this.ctx.getWebSockets().length || await this.isOpen()) return this.refuse('taken', 4009);
      await this.ctx.storage.put('open', { at: Date.now() });
    } else if (q.get('j') === '1') { if (!await this.isOpen()) return this.refuse('noroom', 4004); }
    // every app says which it is (?c=1 to open, ?j=1 to join or come back); a request that says neither is refused
    else return this.refuse('noroom', 4004);
    if (this.alive().length >= 16) {
      // a browser can't read an HTTP error on a WebSocket upgrade, so accept it, say why, and close
      const [c, s] = Object.values(new WebSocketPair());
      s.accept(); s.send('{"t":"full"}'); s.close(4001, 'full');
      return new Response(null, { status: 101, webSocket: c });
    }
    // a storm of joins is told 'full' too: the phones already in the room must not answer themselves over RATE_MAX
    if (q.get('c') !== '1' && !this.letIn()) return this.refuse('full', 4001);
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const peer = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ peer, at: Date.now() });
    server.send(JSON.stringify({ t: 'hello', peer, peers: this.peers().filter(p => p !== peer) }));
    this.broadcast({ t: 'join', peer }, server);
    await this.sweepSoon();
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, msg) {
    const a = ws.deserializeAttachment() || {};
    // a socket this room has already shut (silent, or over the message limit) may stay open until its phone answers the
    // close: what it still sends goes to nobody
    if (a.gone) return;
    const now = Date.now(); this.seen.set(a.peer, now); let r = this.rate.get(a.peer);
    if (r?.cut) return;
    if (!r || now - r.t0 >= RATE_MS) this.rate.set(a.peer, r = { t0: now, n: 0 });
    if (++r.n > RATE_MAX) {
      r.cut = true;
      this.broadcast({ t: 'leave', peer: a.peer }, ws);
      this.shut(ws, 1008, 'too many messages');
      return;
    }
    if (typeof msg !== 'string' || msg.length > MAX_MSG) return;
    let m; try { m = JSON.parse(msg); } catch { return; }
    if (m.t === 'p') this.broadcast({ t: 'p', peer: a.peer, p: m.p ?? {} }, ws);
    else if (m.t === 'ping') { try { ws.send('{"t":"pong"}'); } catch {} }
  }

  async webSocketClose(ws) {
    const a = ws.deserializeAttachment() || {};
    // the last one out: the room stays open for ROOM_KEEP, then it is forgotten
    try { if (this.alive().filter(x => x !== ws).length === 0) { await this.ctx.storage.put('open', { at: Date.now() }); await this.ctx.storage.setAlarm(Date.now() + ROOM_KEEP + 60000); } } catch {}
    this.rate.delete(a.peer); this.seen.delete(a.peer);
    this.broadcast({ t: 'leave', peer: a.peer }, ws);
    try { ws.close(); } catch {}
  }

  async webSocketError(ws) { return this.webSocketClose(ws); }

  async alarm() {
    if (this.ctx.getWebSockets().length) {
      const now = Date.now();
      for (const ws of this.alive()) if (now - this.lastHeard(ws) > SILENT) {
        const a = ws.deserializeAttachment() || {};
        this.shut(ws, 4008, 'silent'); this.seen.delete(a.peer);
        this.broadcast({ t: 'leave', peer: a.peer }, ws);
      }
      // the last one out sets the long alarm (webSocketClose); until then the room is checked every SWEEP
      if (this.alive().length) await this.ctx.storage.setAlarm(Date.now() + SWEEP);
      else { await this.ctx.storage.put('open', { at: Date.now() }); await this.ctx.storage.setAlarm(Date.now() + ROOM_KEEP + 60000); }
      return;
    }
    const o = await this.ctx.storage.get('open');
    if (!o || Date.now() - o.at >= ROOM_KEEP) await this.ctx.storage.deleteAll();
  }
}

// a browser cannot read an HTTP error on a WebSocket upgrade: accept it, say why, and close
function refuse(t, code) {
  const [c, s] = Object.values(new WebSocketPair());
  s.accept(); s.send(JSON.stringify({ t })); s.close(code, t);
  return new Response(null, { status: 101, webSocket: c, headers: { 'x-room': t } });
}

// who is asking: an IPv4 address as it is, an IPv6 one by its first 64 bits. One phone or one home line holds a whole
// /64, and could otherwise guess from a new address every time
function source(ip) {
  if (!ip.includes(':') || ip.includes('.')) return ip;
  const [a, b] = ip.toLowerCase().split('::'), head = a ? a.split(':') : [], tail = b ? b.split(':') : [];
  const all = b === undefined ? head : [...head, ...Array(Math.max(0, 8 - head.length - tail.length)).fill('0'), ...tail];
  return all.slice(0, 4).map(x => x.replace(/^0+(?=.)/, '')).join(':') + '::/64';
}

// is this request from a web page of another site? Only that is refused: an Origin that is an http(s) address whose
// host name is neither this server's own nor the device itself (localhost or 127.0.0.1, where the Android app keeps
// its pages). Everything else passes, so the installed app is never cut off whatever its WebView sends: no Origin,
// 'null', capacitor://…, any other scheme. Left open on purpose: a page inside a sandboxed frame (or opened from a
// file) sends 'null' and passes, and a program that is not a browser sends what it likes. This only stops ordinary
// pages elsewhere from using their visitors' browsers and addresses against the rooms.
function foreign(origin, host) {
  let u; try { u = new URL(origin || ''); } catch { return false; }
  return (u.protocol === 'http:' || u.protocol === 'https:') && u.hostname !== host && u.hostname !== 'localhost' && u.hostname !== '127.0.0.1';
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/ws/')) {
      const m = url.pathname.match(ROOM_PATH);
      if (!m) return new Response('no such room', { status: 404 });
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('expected websocket', { status: 426 });
      if (foreign(req.headers.get('Origin'), url.hostname)) return new Response('not from this site', { status: 403 });
      const room = env.ROOMS.get(env.ROOMS.idFromName(m[1])), made = url.searchParams.get('c') === '1';
      // every room request asks the gate first, opening a room (?c=1) as much as joining one. A source past its limit
      // gets one answer whatever the code ('taken' when it opens, 'noroom' when it joins), and no room is asked.
      // A gate that cannot answer lets nobody through: the socket is closed with a word no app knows, and every app
      // takes that as a connection that failed (transport-ws.js retry). One that was in its room keeps trying by
      // itself, one that was coming in says it could not connect. Never 'noroom' or 'taken' here: an app that is told
      // either while coming back to its room leaves it
      const gate = env.ROOMS.get(env.ROOMS.idFromName(GATE)), q = encodeURIComponent(source(req.headers.get('CF-Connecting-IP') || ''));
      let g; try { g = await (await gate.fetch('https://gate/gate/' + (made ? 'make' : 'check') + '?ip=' + q)).json(); } catch { return refuse('busy', 4013); }
      if (g.blocked) return made ? refuse('taken', 4009) : refuse('noroom', 4004);
      const r = await room.fetch(req);
      // a join that found no room is a guess (when the gate cannot count it now, the answer is already given)
      if (!made && r.headers && r.headers.get && r.headers.get('x-room') === 'noroom') { try { await gate.fetch('https://gate/gate/fail?ip=' + q); } catch {} }
      return r;
    }
    if (url.pathname === '/version.json') {
      // the Android app asks this from its own pages, so it needs to be readable from any origin
      // (wrangler.jsonc runs the Worker first for this path, or the static file would skip these headers)
      const r = await env.ASSETS.fetch(req);
      const h = new Headers(r.headers);
      h.set('Access-Control-Allow-Origin', '*');
      h.set('Cache-Control', 'no-store');
      return new Response(r.body, { status: r.status, headers: h });
    }
    return env.ASSETS.fetch(req);
  }
};
