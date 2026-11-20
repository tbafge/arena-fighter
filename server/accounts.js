// Accounts: NAME + PIN, progress kept on the server (one Durable Object with its own SQLite database).
// Why a Durable Object and not D1: the Worker already uses SQLite-backed Durable Objects for rooms, so this needs no
// extra Cloudflare setup, and one object = every request runs one at a time (no double-spending races).
//
// The server owns: coins, owned items (shop + gacha), gacha pity/total, saved fighters, Shapes Land progress, trials.
// It performs shop purchases (prices from catalog.js, generated from the game data), gacha draws (server RNG, same
// odds / pity / duplicate refund as the game) and payouts (Battle 30 / 15, Shapes Land with per-stage caps).
// PINs are stored as PBKDF2-SHA256 hashes with a per-account salt. 5 wrong PINs lock that name for 5 minutes
// (20 per IP). Login tokens: random 256-bit, only their SHA-256 is stored.
//
// HTTP API (JSON, POST unless noted; "auth" = header  Authorization: Bearer <token>):
//   /api/account/create  {name, pin, import?}   -> {token, profile}     (import = that browser's local save, once)
//   /api/account/login   {name, pin}            -> {token, profile}
//   /api/account/me      GET, auth              -> {profile}
//   /api/account/logout  auth                   -> {ok}
//   /api/account/save    auth {fighters?, trials?} -> {ok}
//   /api/shop/buy        auth {id}              -> {profile}
//   /api/gacha/draw      auth {n: 1|10, wheel: 'outfit'|'weapon'} -> {results, profile}
//   /api/gacha/pick      auth {kind: 'outfit'|'weapon', id} -> {profile}   (use a pick won on that wheel)
//   /api/pay/battle      auth {win, key}        -> {coins: paid, profile}
//   /api/pay/pve         auth {stage, clear, coins} -> {result, profile}
//   /api/admin/reset-pin header Authorization: Bearer <ADMIN_TOKEN secret>  {name, pin} -> {ok}
// Errors: {error: code} with an HTTP status (codes listed in ERR below; the game translates them).

import { CATALOG } from './catalog.js';

const NAME_RE = /^[A-Za-z0-9 _.\-]{3,16}$/;
const PIN_RE = /^[0-9]{4,6}$/;
const PBKDF2_ITER = 100000;               // Workers' maximum
const LOCK_MS = 5 * 60 * 1000;
const NAME_TRIES = 5, IP_TRIES = 20;
const CREATES_PER_HOUR = 5;               // per IP
const MAX_BLOB = 32 * 1024;               // fighters / trials JSON
const IMPORT_MAX_COINS = 50000;
const DAILY_PAY_CAP = Infinity;           // no daily cap (owner's choice); pay_today is still tracked per UTC day
const BATTLE_GAP_MS = 12 * 1000;          // a Battle match can't end faster than this
const PVE_GAP_MS = 5 * 1000;

const ERR = {
  'bad-name': 400, 'bad-pin': 400, 'bad-request': 400, 'name-taken': 409, 'wrong-pin': 401, 'no-account': 401,
  'locked': 429, 'too-many': 429, 'auth': 401, 'unknown-item': 400, 'owned': 409, 'coins': 402,
  'too-fast': 429, 'no-pick': 409, 'daily-cap': 429, 'locked-stage': 400, 'admin': 403, 'not-found': 404
};
class ApiError extends Error { constructor(code, extra) { super(code); this.code = code; this.extra = extra; } }
const fail = (code, extra) => { throw new ApiError(code, extra); };

function json(obj, status) {
  return new Response(JSON.stringify(obj), { status: status || 200, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const randHex = n => hex(crypto.getRandomValues(new Uint8Array(n)));
async function sha256(s) { return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))); }
async function pinHash(pin, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: PBKDF2_ITER }, key, 256));
}
function sameString(a, b) { // constant-time compare
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
function rand01() { return crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296; }
const cleanName = n => String(n || '').trim().replace(/\s+/g, ' ');
const nameKey = n => cleanName(n).toLowerCase();

// every item id the game knows (shop + gacha) — anything else in an import is dropped
const GACHA_IDS = new Set([...CATALOG.gacha.outfits, ...CATALOG.gacha.weapons, ...CATALOG.gacha.fx.map(f => f.id)]);
const BIG = { outfit: { list: CATALOG.gacha.outfits, pity: 'pity', total: 'total', pick: 'pickO' }, weapon: { list: CATALOG.gacha.weapons, pity: 'wpity', total: 'wtotal', pick: 'pickW' } };
function cleanGacha(g) {
  const s = { pity: 0, total: 0, wpity: 0, wtotal: 0, pickO: 0, pickW: 0 };
  if (g && typeof g === 'object') for (const k in s) s[k] = Math.max(0, g[k] | 0);
  s.pity = Math.min(CATALOG.gacha.pity - 1, s.pity); s.wpity = Math.min(CATALOG.gacha.pity - 1, s.wpity);
  return s;
}
const knownItem = id => typeof id === 'string' && (id in CATALOG.shop || GACHA_IDS.has(id));

function blob(v, fallback) { // JSON-able value, size-limited
  if (v === undefined) return fallback;
  const s = JSON.stringify(v);
  if (s === undefined || s.length > MAX_BLOB) fail('bad-request');
  return s;
}
function cleanTrials(t) {
  const out = {};
  if (t && typeof t === 'object' && !Array.isArray(t)) for (const k of Object.keys(t).slice(0, 500)) if (/^[A-Z_]{2,16}:\d{1,2}$/.test(k) && t[k]) out[k] = true;
  return out;
}
function cleanCleared(c) {
  const out = {};
  if (c && typeof c === 'object') for (let i = 0; i < CATALOG.pve.length; i++) if (c[i]) out[i] = true;
  return out;
}

export class Accounts {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, name_key TEXT NOT NULL UNIQUE,
      salt TEXT NOT NULL, hash TEXT NOT NULL, created INTEGER NOT NULL,
      coins INTEGER NOT NULL DEFAULT 0, owned TEXT NOT NULL DEFAULT '[]', gacha TEXT NOT NULL DEFAULT '{"pity":0,"total":0}',
      fighters TEXT NOT NULL DEFAULT 'null', pve TEXT NOT NULL DEFAULT '{}', trials TEXT NOT NULL DEFAULT '{}',
      pay_day TEXT NOT NULL DEFAULT '', pay_today INTEGER NOT NULL DEFAULT 0,
      last_battle INTEGER NOT NULL DEFAULT 0, last_battle_key TEXT NOT NULL DEFAULT '', last_pve INTEGER NOT NULL DEFAULT 0)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, account_id INTEGER NOT NULL, created INTEGER NOT NULL, last_seen INTEGER NOT NULL)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, until INTEGER NOT NULL)`);
  }

  async fetch(request) {
    const url = new URL(request.url);
    const route = url.pathname.replace(/^\/api\//, '');
    let body = {};
    if (request.method === 'POST') {
      const text = await request.text();
      if (text.length > 4 * MAX_BLOB) return json({ error: 'bad-request' }, 400);
      try { body = text ? JSON.parse(text) : {}; } catch (e) { return json({ error: 'bad-request' }, 400); }
      if (!body || typeof body !== 'object') body = {};
    }
    const ip = request.headers.get('CF-Connecting-IP') || 'local';
    const auth = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    try {
      switch (route) {
        case 'account/create': return json(await this.create(body, ip));
        case 'account/login': return json(await this.login(body, ip));
        case 'account/me': return json({ profile: this.profile(await this.who(auth)) });
        case 'account/logout': this.sql.exec('DELETE FROM sessions WHERE token_hash = ?', await sha256(auth)); return json({ ok: true });
        case 'account/save': return json(this.save(await this.who(auth), body));
        case 'shop/buy': return json(this.buy(await this.who(auth), body));
        case 'gacha/draw': return json(this.draw(await this.who(auth), body));
        case 'gacha/pick': return json(this.pick(await this.who(auth), body));
        case 'pay/battle': return json(this.payBattle(await this.who(auth), body));
        case 'pay/pve': return json(this.payPve(await this.who(auth), body));
        case 'admin/reset-pin': return json(await this.adminReset(auth, body));
        case 'internal/whoami': { // the Worker asks this for room names; never fails loudly
          try { const a = await this.who(auth); return json({ name: a.name }); } catch (e) { return json({ name: null }); }
        }
      }
      return json({ error: 'not-found' }, 404);
    } catch (e) {
      if (e instanceof ApiError) return json(Object.assign({ error: e.code }, e.extra || {}), ERR[e.code] || 400);
      return json({ error: 'server' }, 500);
    }
  }

  // ---------- rows ----------
  row(id) { return this.sql.exec('SELECT * FROM accounts WHERE id = ?', id).toArray()[0]; }
  byName(name) { return this.sql.exec('SELECT * FROM accounts WHERE name_key = ?', nameKey(name)).toArray()[0]; }
  profile(a) {
    const pve = JSON.parse(a.pve || '{}');
    return { name: a.name, coins: a.coins, owned: JSON.parse(a.owned), gacha: cleanGacha(JSON.parse(a.gacha)), fighters: JSON.parse(a.fighters),
      pve: { cleared: pve.cleared || {} }, trials: JSON.parse(a.trials) };
  }
  async who(token) {
    if (!/^[0-9a-f]{64}$/.test(token)) fail('auth');
    const s = this.sql.exec('SELECT * FROM sessions WHERE token_hash = ?', await sha256(token)).toArray()[0];
    const a = s && this.row(s.account_id);
    if (!a) fail('auth');
    const now = Date.now();
    if (now - s.last_seen > 3600 * 1000) this.sql.exec('UPDATE sessions SET last_seen = ? WHERE token_hash = ?', now, s.token_hash);
    return a;
  }
  async newSession(a) {
    const token = randHex(32), now = Date.now();
    this.sql.exec('INSERT INTO sessions (token_hash, account_id, created, last_seen) VALUES (?, ?, ?, ?)', await sha256(token), a.id, now, now);
    // keep at most 10 logged-in browsers per account
    this.sql.exec(`DELETE FROM sessions WHERE account_id = ? AND token_hash NOT IN
      (SELECT token_hash FROM sessions WHERE account_id = ? ORDER BY last_seen DESC LIMIT 10)`, a.id, a.id);
    return token;
  }

  // ---------- guessing / spam limits ----------
  limit(key) { return this.sql.exec('SELECT * FROM limits WHERE key = ?', key).toArray()[0]; }
  checkLocked(key) {
    const l = this.limit(key), now = Date.now();
    if (l && l.until > now) fail('locked', { retryIn: Math.ceil((l.until - now) / 1000) });
  }
  strike(key, max) { // one wrong PIN; at `max` the key is locked for LOCK_MS
    const l = this.limit(key), now = Date.now();
    const count = (l && l.until <= now && l.count >= max ? 0 : (l ? l.count : 0)) + 1;
    const until = count >= max ? now + LOCK_MS : 0;
    this.sql.exec('INSERT OR REPLACE INTO limits (key, count, until) VALUES (?, ?, ?)', key, count >= max ? 0 : count, until);
  }

  // ---------- create / login ----------
  async create(body, ip) {
    const name = cleanName(body.name), pin = String(body.pin || '');
    if (!NAME_RE.test(name)) fail('bad-name');
    if (!PIN_RE.test(pin)) fail('bad-pin');
    if (this.byName(name)) fail('name-taken');
    const now = Date.now(), ck = 'create:' + ip, l = this.limit(ck);
    const fresh = !l || l.until <= now;
    if (!fresh && l.count >= CREATES_PER_HOUR) fail('too-many');
    this.sql.exec('INSERT OR REPLACE INTO limits (key, count, until) VALUES (?, ?, ?)', ck, fresh ? 1 : l.count + 1, fresh ? now + 3600 * 1000 : l.until);
    const salt = randHex(16), hash = await pinHash(pin, salt);
    if (this.byName(name)) fail('name-taken'); // someone took it while we were hashing
    // one-time import of that browser's local save
    const im = body.import && typeof body.import === 'object' ? body.import : {};
    const coins = Math.max(0, Math.min(IMPORT_MAX_COINS, Math.floor(Number(im.coins) || 0)));
    const owned = [...new Set(Array.isArray(im.owned) ? im.owned.filter(knownItem) : [])];
    const gacha = cleanGacha(im.gacha);
    for (const kind in BIG) { // imported picks can't exceed what is left to choose
      const left = BIG[kind].list.filter(id => !owned.includes(id)).length;
      gacha[BIG[kind].pick] = Math.min(gacha[BIG[kind].pick], left, 3);
    }
    const pve = { cleared: cleanCleared(im.pve && im.pve.cleared) };
    this.sql.exec(`INSERT INTO accounts (name, name_key, salt, hash, created, coins, owned, gacha, fighters, pve, trials)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, name, nameKey(name), salt, hash, now, coins, JSON.stringify(owned),
      JSON.stringify(gacha), blob(im.fighters === undefined ? null : im.fighters, 'null'), JSON.stringify(pve), JSON.stringify(cleanTrials(im.trials)));
    const a = this.byName(name);
    return { token: await this.newSession(a), profile: this.profile(a) };
  }

  async login(body, ip) {
    const name = cleanName(body.name), pin = String(body.pin || '');
    if (!NAME_RE.test(name)) fail('bad-name');
    if (!PIN_RE.test(pin)) fail('bad-pin');
    const nk = 'name:' + nameKey(name), ik = 'ip:' + ip;
    this.checkLocked(nk); this.checkLocked(ik);
    const a = this.byName(name);
    // hash even for unknown names, so the timing doesn't tell which names exist
    const hash = await pinHash(pin, a ? a.salt : 'no-such-account');
    if (!a || !sameString(hash, a.hash)) {
      this.strike(nk, NAME_TRIES); this.strike(ik, IP_TRIES);
      fail(a ? 'wrong-pin' : 'no-account');
    }
    this.sql.exec('DELETE FROM limits WHERE key = ?', nk);
    return { token: await this.newSession(a), profile: this.profile(a) };
  }

  async adminReset(auth, body) {
    if (!this.env.ADMIN_TOKEN || this.env.ADMIN_TOKEN.length < 16 || !sameString(auth, this.env.ADMIN_TOKEN)) fail('admin');
    const a = this.byName(body.name);
    if (!a) fail('not-found');
    const pin = String(body.pin || '');
    if (!PIN_RE.test(pin)) fail('bad-pin');
    const salt = randHex(16);
    this.sql.exec('UPDATE accounts SET salt = ?, hash = ? WHERE id = ?', salt, await pinHash(pin, salt), a.id);
    this.sql.exec('DELETE FROM sessions WHERE account_id = ?', a.id); // log out every browser
    this.sql.exec('DELETE FROM limits WHERE key = ?', 'name:' + a.name_key);
    return { ok: true, name: a.name };
  }

  // ---------- progress ----------
  save(a, body) {
    if (body.fighters !== undefined) this.sql.exec('UPDATE accounts SET fighters = ? WHERE id = ?', blob(body.fighters), a.id);
    if (body.trials !== undefined) {
      const t = Object.assign(JSON.parse(a.trials), cleanTrials(body.trials)); // trials are only ever added
      this.sql.exec('UPDATE accounts SET trials = ? WHERE id = ?', blob(t), a.id);
    }
    return { ok: true };
  }

  buy(a, body) {
    const id = body.id, price = CATALOG.shop[id];
    if (typeof id !== 'string' || !price) fail('unknown-item');
    const owned = JSON.parse(a.owned);
    if (owned.includes(id)) fail('owned');
    if (a.coins < price) fail('coins');
    owned.push(id);
    this.sql.exec('UPDATE accounts SET coins = coins - ?, owned = ? WHERE id = ?', price, JSON.stringify(owned), a.id);
    return { profile: this.profile(this.row(a.id)) };
  }

  // Same rules as the game's gacha wheels (js/13j): wheel 'outfit' or 'weapon'; odds in percent; the big prize
  // (1%, or the 60th draw without it) gives a PICK (choose which one with /api/gacha/pick) while any is left to
  // choose, else it refunds like a duplicate. Effects / titles: duplicates refund coins.
  draw(a, body) {
    const n = body.n === 10 ? 10 : body.n === 1 ? 1 : fail('bad-request');
    const B = BIG[body.wheel || 'outfit'] || fail('bad-request');
    const G = CATALOG.gacha, cost = G.cost * n;
    if (a.coins < cost) fail('coins');
    let coins = a.coins - cost;
    const owned = new Set(JSON.parse(a.owned)), st = cleanGacha(JSON.parse(a.gacha));
    const kind = body.wheel || 'outfit', results = [];
    for (let i = 0; i < n; i++) {
      let tier, pity = false;
      if (st[B.pity] >= G.pity - 1) { pity = true; tier = 'BIG'; }
      else { const r = rand01() * 100; tier = r < G.odds.BIG ? 'BIG' : r < G.odds.BIG + G.odds.FX ? 'FX' : 'NONE'; }
      st[B.total]++;
      if (tier === 'NONE') { st[B.pity]++; results.push({ tier }); continue; }
      if (tier === 'FX') {
        const id = G.fx[Math.floor(rand01() * G.fx.length)].id, dup = owned.has(id);
        st[B.pity]++;
        if (dup) coins += G.dupRefund; else owned.add(id);
        results.push({ tier, id, dup, pity }); continue;
      }
      st[B.pity] = 0;
      const left = B.list.filter(id => !owned.has(id)).length - st[B.pick];
      if (left > 0) { st[B.pick]++; results.push({ tier, kind, pick: true, pity }); }
      else { coins += G.dupRefund; results.push({ tier, kind, dup: true, pity }); }
    }
    this.sql.exec('UPDATE accounts SET coins = ?, owned = ?, gacha = ? WHERE id = ?', coins, JSON.stringify([...owned]), JSON.stringify(st), a.id);
    return { results, profile: this.profile(this.row(a.id)) };
  }
  pick(a, body) {
    const B = BIG[body.kind] || fail('bad-request');
    const owned = JSON.parse(a.owned), st = cleanGacha(JSON.parse(a.gacha));
    if (!B.list.includes(body.id)) fail('unknown-item');
    if (owned.includes(body.id)) fail('owned');
    if (!st[B.pick]) fail('no-pick');
    st[B.pick]--; owned.push(body.id);
    this.sql.exec('UPDATE accounts SET owned = ?, gacha = ? WHERE id = ?', JSON.stringify(owned), JSON.stringify(st), a.id);
    return { profile: this.profile(this.row(a.id)) };
  }

  // Payouts: the fights run in the players' browsers, so the server can only keep them sane:
  // fixed amounts, a minimum time between matches, per-run caps (no daily cap).
  payable(a, amount) {
    const day = new Date().toISOString().slice(0, 10);
    const today = a.pay_day === day ? a.pay_today : 0;
    const pay = Math.max(0, Math.min(amount, DAILY_PAY_CAP - today));
    return { day, today, pay };
  }
  payBattle(a, body) {
    const now = Date.now(), key = String(body.key || '').slice(0, 40);
    if (key && key === a.last_battle_key) return { coins: 0, dup: true, profile: this.profile(a) }; // same match twice
    if (now - a.last_battle < BATTLE_GAP_MS) fail('too-fast');
    const { day, today, pay } = this.payable(a, body.win ? CATALOG.battle.win : CATALOG.battle.lose);
    this.sql.exec('UPDATE accounts SET coins = coins + ?, pay_day = ?, pay_today = ?, last_battle = ?, last_battle_key = ? WHERE id = ?',
      pay, day, today + pay, now, key, a.id);
    return { coins: pay, capped: pay === 0, profile: this.profile(this.row(a.id)) };
  }
  // Endless (all stages cleared first): coins capped by the most the claimed rounds can pay (+100 per Golden
  // Triangle, at most 1 + 1 per 10 rounds), and the rounds must fit in the time since the last Shapes Land payout.
  payEndless(a, body) {
    const now = Date.now(), E = CATALOG.endless, pve = JSON.parse(a.pve || '{}'), cleared = pve.cleared || {};
    if (!CATALOG.pve.every((_, i) => cleared[i])) fail('locked-stage');
    const rounds = Math.max(0, Math.min(500, body.rounds | 0)), tri = Math.max(0, Math.min(1 + Math.floor(rounds / 10), body.triangles | 0));
    if (now - a.last_pve < PVE_GAP_MS || (a.last_pve && now - a.last_pve < rounds * 4000)) fail('too-fast');
    let max = tri * E.triangle;
    for (let r = 1; r <= rounds + 1; r++) { // + the round you died in
      const n = Math.min(E.maxN, E.base + Math.floor((r - 1) * E.step)), bigs = Math.min(E.maxBig, Math.floor(r / E.bigEvery));
      max += (n - bigs) * Math.max(E.cube, E.circle) + bigs * E.big;
    }
    const earned = Math.max(0, Math.min(max, Math.floor(Number(body.coins) || 0)));
    const { day, today, pay } = this.payable(a, earned);
    this.sql.exec('UPDATE accounts SET coins = coins + ?, pay_day = ?, pay_today = ?, last_pve = ? WHERE id = ?', pay, day, today + pay, now, a.id);
    return { result: { clear: !!body.clear, coins: earned, bonus: 0, first: 0, firstClear: false, total: pay, before: a.coins, after: a.coins + pay, capped: pay < earned },
      profile: this.profile(this.row(a.id)) };
  }
  payPve(a, body) {
    if (body.stage === 'endless') return this.payEndless(a, body);
    const now = Date.now(), stage = body.stage | 0, st = CATALOG.pve[stage];
    if (!st || stage !== body.stage) fail('bad-request');
    if (now - a.last_pve < PVE_GAP_MS) fail('too-fast');
    const pve = JSON.parse(a.pve || '{}'), cleared = pve.cleared || {};
    if (stage > 0 && !cleared[stage - 1]) fail('locked-stage');
    const clear = !!body.clear, firstClear = clear && !cleared[stage];
    const earned = Math.max(0, Math.min(st.maxCoins, Math.floor(Number(body.coins) || 0)));
    const bonus = clear ? st.bonus : 0, first = firstClear ? st.first : 0;
    const { day, today, pay } = this.payable(a, earned + bonus + first);
    if (clear) cleared[stage] = true;
    this.sql.exec('UPDATE accounts SET coins = coins + ?, pve = ?, pay_day = ?, pay_today = ?, last_pve = ? WHERE id = ?',
      pay, JSON.stringify({ cleared }), day, today + pay, now, a.id);
    return { result: { clear, coins: earned, bonus, first, firstClear, total: pay, before: a.coins, after: a.coins + pay, capped: pay < earned + bonus + first },
      profile: this.profile(this.row(a.id)) };
  }
}
