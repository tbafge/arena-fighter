// The Best Arena Fighter Game Ever — online matchmaker (Cloudflare Worker + one Durable Object per room).
// The fights themselves do NOT go through here: players connect directly to each other (WebRTC, js/16-online.js)
// and exchange inputs peer-to-peer. This server only:
//   - keeps rooms by 5-character code (create / join, max 4 people, same game version only)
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
const MAX_PLAYERS = 4;
const MAX_MSG = 64 * 1024;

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
      if (others.length >= MAX_PLAYERS) return fail('full');
      if (meta.started) return fail('started');
    }
    const id = meta.nextId++;
    if (!meta.host) meta.host = id;
    // seat: the first free one in join order (0 host, then 1 rival, 2 ally, 3 rival 2); the host can rearrange
    const taken = new Set(others.map(ws => this.info(ws).seat));
    let seat = 0; while (taken.has(seat)) seat++;
    server.serializeAttachment({ id, name, seat, cfg: null, ready: false, account: !!aname });
    await this.ctx.storage.put('meta', meta);
    server.send(JSON.stringify({ t: 'welcome', id, seat, host: meta.host, settings: meta.settings }));
    this.broadcastRoom(meta);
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
        if (meta.started || seat < 0 || seat >= MAX_PLAYERS) return;
        if (this.sockets().some(s => s !== ws && this.info(s).seat === seat)) return; // taken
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
        meta.started = true; await this.ctx.storage.put('meta', meta);
        for (const s of this.sockets()) { const a = this.info(s); if (a.ready) { a.ready = false; s.serializeAttachment(a); } } // fresh "ready" next time
        this.broadcast({ t: 'start', setup: msg.setup });
        break;
      case 'ended': // host: match over, room open again (rematch / changes)
        if (!isHost) return;
        meta.started = false; await this.ctx.storage.put('meta', meta);
        this.broadcastRoom(meta); break;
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

  broadcast(obj) {
    const s = JSON.stringify(obj);
    for (const ws of this.sockets()) { try { ws.send(s); } catch (e) { /* closing */ } }
  }
  broadcastRoom(meta) {
    const players = this.sockets().map(ws => { const a = this.info(ws); return { id: a.id, name: a.name, seat: a.seat, cfg: a.cfg, links: a.links || 0, ready: !!a.ready }; });
    this.broadcast({ t: 'room', host: meta.host, version: meta.version, settings: meta.settings, started: !!meta.started, players });
  }
}
