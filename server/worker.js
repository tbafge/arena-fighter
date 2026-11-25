// The Best Arena Fighter Game Ever — online matchmaker (Cloudflare Worker + one Durable Object per room).
// The fights themselves do NOT go through here: players connect directly to each other (WebRTC, js/16-online.js)
// and exchange inputs peer-to-peer. This server only:
//   - keeps rooms by 5-character code (create / join, 4 player seats + spectators, same game version only)
//   - spectators (seat -1): players send their own FINAL inputs here ('feed'); the room relays them to the spectators
//     and keeps the match's input log so someone who starts watching mid-match can catch up
//   - tells everyone who is in the room (seats, names, host) and passes WebRTC "signals" between them
//   - relays the host's room settings and the "start" message (seed + setup) to everyone
//   - hands out ICE servers (Cloudflare STUN; TURN from Metered (METERED_ICE_URL secret) or Cloudflare
//     (TURN_KEY_ID / TURN_KEY_API_TOKEN secrets) when configured)
//   - routes /api/account|shop|gacha|pay|admin/* to the Accounts Durable Object (server/accounts.js)
// Static files (the game itself) are served from dist/site by the assets binding.

export { Accounts } from './accounts.js';

const ACCOUNT_ROUTES = /^\/api\/(account|shop|gacha|pay|admin)\//;
const accountsStub = env => env.ACCOUNTS.get(env.ACCOUNTS.idFromName('main'));

const CODE_RE = /^[A-HJ-NP-Z2-9]{5}$/;   // no 0 / O / 1 / I (same alphabet as the client)
const MAX_PLAYERS = 4;      // seats
const MAX_PEOPLE = 16;      // seats + spectators
const MAX_MSG = 64 * 1024;
const LOG_CHUNK = 3000;     // frames per slot per catch-up message (keeps each message well under 1 MB)

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/ws') {
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('expected websocket', { status: 426 });
      const code = (url.searchParams.get('room') || '').toUpperCase();
      if (!CODE_RE.test(code)) return new Response('bad room code', { status: 400 });
      // the name shown in the room is the ACCOUNT name, looked up from the login token (never taken from the URL)
      const fwd = new URL(request.url);
      fwd.searchParams.delete('aname');
      const token = fwd.searchParams.get('token') || '';
      fwd.searchParams.delete('token');
      if (token && env.ACCOUNTS) {
        try {
          const r = await accountsStub(env).fetch('https://accounts/api/internal/whoami', { headers: { Authorization: 'Bearer ' + token } });
          const who = await r.json();
          if (who && who.name) fwd.searchParams.set('aname', who.name);
        } catch (e) { /* no account name: falls back to the fighter name */ }
      }
      const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
      return stub.fetch(new Request(fwd, request));
    }
    if (url.pathname.startsWith('/api/internal/')) return new Response('not found', { status: 404 });
    if (ACCOUNT_ROUTES.test(url.pathname)) return accountsStub(env).fetch(request);
    if (url.pathname === '/api/ice') return json(await iceServers(env));
    if (url.pathname === '/api/health') return json({ ok: true });
    return env.ASSETS ? env.ASSETS.fetch(request) : new Response('not found', { status: 404 });
  }
};

function json(obj) {
  return new Response(JSON.stringify(obj), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}

async function iceServers(env) {
  const servers = [{ urls: 'stun:stun.cloudflare.com:3478' }];
  // Metered "Open Relay" TURN (free tier, no card): secret METERED_ICE_URL =
  //   https://<your-app>.metered.live/api/v1/turn/credentials?apiKey=<key>   (returns an array of ICE servers)
  if (env.METERED_ICE_URL) {
    try {
      const r = await fetch(env.METERED_ICE_URL);
      if (r.ok) {
        const data = await r.json();
        const list = Array.isArray(data) ? data : (data && data.iceServers) || [];
        if (list.length) return { iceServers: servers.concat(list), turn: true };
      }
    } catch (e) { /* fall through */ }
  }
  if (env.TURN_KEY_ID && env.TURN_KEY_API_TOKEN) {
    // current endpoint first, older one as a fallback (both return { iceServers })
    for (const path of ['generate-ice-servers', 'generate']) {
      try {
        const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/${path}`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${env.TURN_KEY_API_TOKEN}`, 'content-type': 'application/json' },
          body: JSON.stringify({ ttl: 6 * 3600 })
        });
        if (r.ok) {
          const data = await r.json();
          // keep Cloudflare STUN too, so direct connections are always tried first
          if (data && data.iceServers) return { iceServers: servers.concat(data.iceServers), turn: true };
        }
      } catch (e) { /* try the next one / fall back to STUN only */ }
    }
  }
  return { iceServers: servers, turn: false };
}

// ---------------------------------------------------------------------------------------------------------------
// Room: one per code. Uses the WebSocket Hibernation API (ctx.acceptWebSocket) so an idle room costs nothing.
// Per-socket data lives in the socket attachment; room data (version, host, next id, settings) in storage.
export class Room {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }

  sockets() { return this.ctx.getWebSockets().filter(ws => { const a = ws.deserializeAttachment(); return a && a.id; }); }
  info(ws) { return ws.deserializeAttachment() || {}; }

  async fetch(request) {
    const url = new URL(request.url);
    const create = url.searchParams.get('create') === '1';
    const version = (url.searchParams.get('v') || '').slice(0, 16);
    const aname = url.searchParams.get('aname'); // set by the Worker from the login token (account name)
    const name = (aname || url.searchParams.get('name') || 'PLAYER').slice(0, 24);
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);

    const others = this.sockets();
    const fail = (code, extra) => {
      server.send(JSON.stringify(Object.assign({ t: 'error', code }, extra || {})));
      server.close(4000, code);
      return new Response(null, { status: 101, webSocket: client });
    };
    let meta = (await this.ctx.storage.get('meta')) || null;
    if (!others.length) meta = null; // empty room = fresh room
    if (!meta) {
      if (!create) return fail('no-room');
      meta = { version, host: 0, nextId: 1, settings: null, started: false };
    } else {
      if (create) return fail('taken');
      if (meta.version !== version) return fail('version', { roomVersion: meta.version });
      if (others.length >= MAX_PEOPLE) return fail('full');
    }
    const id = meta.nextId++;
    if (!meta.host) meta.host = id;
    // seat: the first free one of the current mode (0 host, then 1 rival, 2 ally, 3 rival 2); the host can rearrange.
    // Mode full or a match running -> spectator (seat -1)
    const taken = new Set(others.map(ws => this.info(ws).seat));
    const seats = meta.settings && meta.settings.is2v2 ? MAX_PLAYERS : 2;
    let seat = 0; while (taken.has(seat)) seat++;
    if (seat >= seats || meta.started) seat = -1;
    server.serializeAttachment({ id, name, seat, cfg: null, ready: false, account: !!aname });
    await this.ctx.storage.put('meta', meta);
    server.send(JSON.stringify({ t: 'welcome', id, seat, host: meta.host, settings: meta.settings }));
    this.broadcastRoom(meta);
    if (meta.started && meta.setup) this.catchUp(server, meta.setup); // watching a match already in progress
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > MAX_MSG) return;
    let msg; try { msg = JSON.parse(raw); } catch (e) { return; }
    const me = this.info(ws);
    if (!me.id) return;
    const meta = (await this.ctx.storage.get('meta')) || {};
    const isHost = meta.host === me.id;
    switch (msg.t) {
      case 'ping': ws.send(JSON.stringify({ t: 'pong', ts: msg.ts })); break;
      case 'ready': // a player says they're ready (or not) — the host can only start when every other player is
        if (meta.started) return;
        me.ready = !!msg.on; ws.serializeAttachment(me);
        this.broadcastRoom(meta); break;
      case 'profile': // my fighter design (+ cosmetics) for the match
        me.cfg = msg.cfg || null; me.links = msg.links | 0; if (typeof msg.name === 'string' && !me.account) me.name = msg.name.slice(0, 24);
        ws.serializeAttachment(me); this.broadcastRoom(meta); break;
      case 'signal': { // WebRTC offer / answer / ICE candidate for one other player
        const to = this.sockets().find(s => this.info(s).id === msg.to);
        if (to) to.send(JSON.stringify({ t: 'signal', from: me.id, data: msg.data }));
        break;
      }
      case 'settings': // host: mode, arena, seats of bots, difficulty...
        if (!isHost) return;
        meta.settings = msg.settings || null;
        if (msg.seats) { // host moves people between seats: { id: seat }
          for (const s of this.sockets()) { const a = this.info(s); if (msg.seats[a.id] !== undefined) { a.seat = msg.seats[a.id] | 0; s.serializeAttachment(a); } }
        }
        await this.ctx.storage.put('meta', meta);
        this.broadcastRoom(meta); break;
      case 'seat': { // anyone: move to a free seat (lobby only) — e.g. a friend joins your team in 2v2
        const seat = msg.seat | 0;
        if (meta.started || seat < -1 || seat >= MAX_PLAYERS) return;
        if (seat >= 0 && this.sockets().some(s => s !== ws && this.info(s).seat === seat)) return; // taken
        me.seat = seat; ws.serializeAttachment(me);
        this.broadcastRoom(meta); break;
      }
      case 'swap': { // host: two seats trade places (players and/or empty / bot seats), lobby only
        const a = msg.a | 0, b = msg.b | 0;
        if (!isHost || meta.started || a === b || a < 0 || b < 0 || a >= MAX_PLAYERS || b >= MAX_PLAYERS) return;
        for (const s of this.sockets()) {
          const info = this.info(s);
          if (info.seat === a) { info.seat = b; s.serializeAttachment(info); }
          else if (info.seat === b) { info.seat = a; s.serializeAttachment(info); }
        }
        this.broadcastRoom(meta); break;
      }
      case 'start': // host: everybody starts the same match (seed, setup, configs per slot)
        if (!isHost) return;
        meta.started = true; meta.setup = msg.setup || null; await this.ctx.storage.put('meta', meta);
        this.log = null; // fresh input log for this match
        for (const s of this.sockets()) { const a = this.info(s); if (a.ready) { a.ready = false; s.serializeAttachment(a); } } // fresh "ready" next time
        this.broadcast({ t: 'start', setup: msg.setup });
        break;
      case 'ended': // host: match over, room open again (rematch / changes)
        if (!isHost) return;
        meta.started = false; meta.setup = null; await this.ctx.storage.put('meta', meta);
        this.log = null;
        this.broadcast({ t: 'ended' });
        this.broadcastRoom(meta); break;
      case 'feed': { // a player's own final inputs (frames f0..): kept for late spectators, relayed to spectators
        if (!meta.started || me.seat < 0 || !Array.isArray(msg.in) || !meta.setup || msg.m !== meta.setup.seed) return;
        const log = this.matchLog(meta.setup.seed), s = me.seat, arr = log[s] || (log[s] = []);
        const f0 = msg.f0 | 0;
        if (f0 !== arr.length + 1) { if (f0 > arr.length + 1) return; } // gaps never happen (TCP); repeats are trimmed
        const fresh = msg.in.slice(arr.length + 1 - f0);
        if (!fresh.length) return;
        for (const r of fresh) arr.push(r);
        const out = JSON.stringify({ t: 'feed', m: meta.setup.seed, s, f0: arr.length - fresh.length + 1, in: fresh });
        for (const ws2 of this.sockets()) if (this.info(ws2).seat < 0) { try { ws2.send(out); } catch (e) { /* closing */ } }
        break;
      }
      case 'move': { // host: person <id> to seat <seat> (-1 = spectators). A seat already taken swaps the two people.
        if (!isHost || meta.started) return;
        const seat = msg.seat | 0;
        if (seat < -1 || seat >= MAX_PLAYERS) return;
        const who = this.sockets().find(s => this.info(s).id === msg.id);
        if (!who) return;
        const a = this.info(who);
        if (seat >= 0) {
          const other = this.sockets().find(s => s !== who && this.info(s).seat === seat);
          if (other) { const b = this.info(other); b.seat = a.seat; b.ready = false; other.serializeAttachment(b); }
        }
        a.seat = seat; a.ready = false; who.serializeAttachment(a);
        this.broadcastRoom(meta); break;
      }
      case 'chat': this.broadcast({ t: 'chat', from: me.id, text: String(msg.text || '').slice(0, 200) }); break;
    }
  }

  async webSocketClose(ws) { await this.left(ws); }
  async webSocketError(ws) { await this.left(ws); }

  async left(ws) {
    const me = this.info(ws);
    ws.serializeAttachment({});
    try { ws.close(1000, 'bye'); } catch (e) { /* already closed */ }
    const meta = (await this.ctx.storage.get('meta')) || null;
    if (!meta) return;
    const rest = this.sockets();
    if (!rest.length) { await this.ctx.storage.delete('meta'); return; }
    if (meta.host === me.id) meta.host = rest.map(s => this.info(s).id).sort((a, b) => a - b)[0];
    await this.ctx.storage.put('meta', meta);
    this.broadcast({ t: 'left', id: me.id });
    this.broadcastRoom(meta);
  }

  // the current match's input log ({ slot: [input per frame from frame 1] }); in memory only — if the room is ever
  // evicted mid-match, late spectators simply wait for the next match
  matchLog(seed) {
    if (!this.log || this.log.seed !== seed) this.log = { seed, slots: {} };
    return this.log.slots;
  }
  catchUp(ws, setup) {
    ws.send(JSON.stringify({ t: 'start', setup, spectate: true }));
    const log = this.log && this.log.seed === setup.seed ? this.log.slots : {};
    for (const s of Object.keys(log)) {
      const arr = log[s];
      for (let i = 0; i < arr.length; i += LOG_CHUNK) ws.send(JSON.stringify({ t: 'feed', m: setup.seed, s: +s, f0: i + 1, in: arr.slice(i, i + LOG_CHUNK) }));
    }
  }

  broadcast(obj) {
    const s = JSON.stringify(obj);
    for (const ws of this.sockets()) { try { ws.send(s); } catch (e) { /* closing */ } }
  }
  broadcastRoom(meta) {
    const players = this.sockets().map(ws => { const a = this.info(ws); return { id: a.id, name: a.name, seat: a.seat, cfg: a.cfg, links: a.links || 0, ready: !!a.ready }; });
    this.broadcast({ t: 'room', host: meta.host, version: meta.version, settings: meta.settings, started: !!meta.started, players });
  }
}
