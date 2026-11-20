// Account server API test (no browser). Needs the Worker running locally (see online-e2e-test.js) with a
// .dev.vars file containing  ADMIN_TOKEN=test-admin-token-1234567890
// Usage: node tools/accounts-api-test.js        (env ONLINE_URL=http://127.0.0.1:8787)
const BASE = process.env.ONLINE_URL || 'http://127.0.0.1:8787';
const ADMIN = process.env.ADMIN_TOKEN || 'test-admin-token-1234567890';
let fails = 0;
const check = (ok, what, extra) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || extra === undefined ? '' : '  -> ' + JSON.stringify(extra))); if (!ok) fails++; };
async function api(path, body, token, ip) {
  const headers = { 'content-type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  if (ip) headers['CF-Connecting-IP'] = ip;
  const r = await fetch(BASE + path, { method: body === undefined ? 'GET' : 'POST', headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  j._status = r.status; return j;
}
(async () => {
  const tag = Date.now().toString(36).slice(-5);
  const name = 'Tester ' + tag, ip = '10.0.' + (Date.now() % 250) + '.1';
  // create with an import (junk items must be dropped, coins capped)
  const imp = { coins: 1000, owned: ['outfit:MALE:8', 'hair:MALE:9', 'not-an-item', 'gacha:outfit:MALE:12'], gacha: { pity: 77, total: 12 },
    pve: { cleared: { 0: true, 1: true, 9: true } }, trials: { 'KENSEI:0': true, 'bad key': true }, fighters: { v: 1, fighters: [{ name: 'X' }] } };
  let r = await api('/api/account/create', { name, pin: '1234', import: imp }, null, ip);
  check(r.token && r.profile && r.profile.coins === 1000, 'create + import', r);
  const tok = r.token, p = r.profile || {};
  check(JSON.stringify(p.owned) === JSON.stringify(['outfit:MALE:8', 'hair:MALE:9', 'gacha:outfit:MALE:12']), 'import keeps only real items', p.owned);
  check(p.gacha && p.gacha.pity === 59 && p.gacha.total === 12, 'import clamps pity', p.gacha);
  check(p.pve && JSON.stringify(p.pve.cleared) === '{"0":true,"1":true}', 'import keeps real stages', p.pve);
  check(p.trials && p.trials['KENSEI:0'] && !p.trials['bad key'], 'import cleans trials', p.trials);
  check(p.fighters && p.fighters.fighters[0].name === 'X', 'import keeps fighters');
  r = await api('/api/account/create', { name: name.toUpperCase(), pin: '9999' }, null, ip);
  check(r.error === 'name-taken', 'name unique (case-insensitive)', r);
  check((await api('/api/account/create', { name: 'ab', pin: '1234' }, null, ip)).error === 'bad-name', 'short name refused');
  check((await api('/api/account/create', { name: 'Okay Name', pin: '12a4' }, null, ip)).error === 'bad-pin', 'bad pin refused');
  // me / auth
  r = await api('/api/account/me', undefined, tok);
  check(r.profile && r.profile.name === name, 'me with token', r);
  check((await api('/api/account/me', undefined, 'f'.repeat(64))).error === 'auth', 'bad token refused');
  // shop
  r = await api('/api/shop/buy', { id: 'outfit:MALE:3' }, tok);
  check(r.profile && r.profile.coins === 850 && r.profile.owned.includes('outfit:MALE:3'), 'buy 150', r);
  check((await api('/api/shop/buy', { id: 'outfit:MALE:3' }, tok)).error === 'owned', 'no double buy');
  check((await api('/api/shop/buy', { id: 'outfit:MALE:0' }, tok)).error === 'unknown-item', 'free / unknown item not sold');
  check((await api('/api/shop/buy', { id: 'gacha:outfit:MALE:12' }, tok)).error === 'unknown-item', 'gacha item not sold');
  // gacha: pity is at 59, so the next draw is a guaranteed outfit (the unowned female one)
  r = await api('/api/gacha/draw', { n: 1 }, tok);
  check(r.results && r.results[0].pity && r.results[0].pick && r.profile.coins === 835 && r.profile.gacha.pity === 0 && r.profile.gacha.pickO === 1, 'pity draw = an outfit pick', r);
  check((await api('/api/gacha/pick', { kind: 'outfit', id: 'gacha:outfit:MALE:12' }, tok)).error === 'owned', 'cannot pick an owned outfit');
  check((await api('/api/gacha/pick', { kind: 'weapon', id: 'gacha:weapon:KENSEI:3' }, tok)).error === 'no-pick', 'no weapon pick without winning one');
  r = await api('/api/gacha/pick', { kind: 'outfit', id: 'gacha:outfit:FEMALE:13' }, tok);
  check(r.profile && r.profile.owned.includes('gacha:outfit:FEMALE:13') && r.profile.gacha.pickO === 0, 'pick the outfit you choose', r);
  check((await api('/api/gacha/pick', { kind: 'outfit', id: 'gacha:outfit:MALE:13' }, tok)).error === 'no-pick', 'a pick is used once');
  r = await api('/api/gacha/draw', { n: 10 }, tok);
  const refunds = r.results ? r.results.filter(x => x.dup).length * 5 : 0;
  check(r.results && r.results.length === 10 && r.profile.coins === 835 - 150 + refunds && r.profile.gacha.total === 23, 'x10 draw + refunds', r);
  const picksWon = r.results ? r.results.filter(x => x.pick).length : 0;
  check((await api('/api/gacha/draw', { n: 3 }, tok)).error === 'bad-request', 'only 1 or 10 draws');
  r = await api('/api/gacha/draw', { n: 1, wheel: 'weapon' }, tok);
  check(r.results && r.profile.gacha.wtotal === 1 && r.profile.gacha.total === 23, 'weapon wheel has its own counters', r.profile && r.profile.gacha);
  let coins = r.profile.coins;
  r = await api('/api/account/me', undefined, tok); coins = r.profile.coins;
  // payouts
  r = await api('/api/pay/battle', { win: true, key: 'm1' }, tok);
  check(r.coins === 30 && r.profile.coins === coins + 30, 'battle win pays 30', r);
  r = await api('/api/pay/battle', { win: true, key: 'm1' }, tok);
  check(r.dup && r.coins === 0, 'same match not paid twice', r);
  check((await api('/api/pay/battle', { win: false, key: 'm2' }, tok)).error === 'too-fast', 'battles too fast refused');
  r = await api('/api/pay/pve', { stage: 4, clear: true, coins: 50 }, tok);
  check(r.error === 'locked-stage', 'locked stage refused', r);
  r = await api('/api/pay/pve', { stage: 2, clear: true, coins: 9999 }, tok);
  check(r.result && r.result.coins === 55 && r.result.first === 75 && r.result.bonus === 45 && r.result.total === 175 && r.profile.pve.cleared[2], 'pve capped + first clear', r);
  // Endless: locked until every stage is cleared; coins capped by the rounds claimed (+100 per Golden Triangle)
  check((await api('/api/pay/pve', { stage: 'endless', rounds: 3, coins: 50, triangles: 0 }, tok)).error === 'locked-stage', 'endless locked until all stages cleared');
  const e = await api('/api/account/create', { name: 'Endless ' + tag, pin: '2468', import: { pve: { cleared: { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1 } } } }, null, '10.9.' + (Date.now() % 250) + '.2');
  r = await api('/api/pay/pve', { stage: 'endless', clear: true, rounds: 3, coins: 9999, triangles: 5 }, e.token);
  check(r.result && r.result.total === 51 + 100 && r.profile.coins === 151 && !r.profile.pve.cleared[5], 'endless payout capped (3 rounds + 1 triangle max)', r);
  check((await api('/api/pay/pve', { stage: 'endless', clear: true, rounds: 20, coins: 500, triangles: 0 }, e.token)).error === 'too-fast', 'endless rounds must fit the time');
  // save
  r = await api('/api/account/save', { fighters: { v: 1, fighters: [{ name: 'Y' }] }, trials: { 'GUNNER:1': true } }, tok);
  r = await api('/api/account/me', undefined, tok);
  check(r.profile.fighters.fighters[0].name === 'Y' && r.profile.trials['KENSEI:0'] && r.profile.trials['GUNNER:1'], 'save fighters + trials merge', r.profile);
  check((await api('/api/account/save', { fighters: 'x'.repeat(40000) }, tok)).error === 'bad-request', 'oversized save refused');
  // login + lockout
  r = await api('/api/account/login', { name: name.toLowerCase(), pin: '1234' }, null, ip);
  check(r.token && r.token !== tok && r.profile.name === name, 'login (any case) gives a new token', r);
  check((await api('/api/account/me', undefined, tok)).profile, 'old token still works');
  for (let i = 0; i < 4; i++) await api('/api/account/login', { name, pin: '0000' }, null, ip);
  r = await api('/api/account/login', { name, pin: '0000' }, null, ip);
  check(r.error === 'wrong-pin', '5th wrong pin', r);
  r = await api('/api/account/login', { name, pin: '1234' }, null, ip);
  check(r.error === 'locked' && r.retryIn > 200, 'locked after 5 wrong PINs (even with the right one)', r);
  check((await api('/api/account/login', { name: 'Nobody ' + tag, pin: '1234' }, null, ip)).error === 'no-account', 'unknown name');
  // admin reset
  check((await api('/api/admin/reset-pin', { name, pin: '4321' }, 'wrong-admin-token-xxxxx')).error === 'admin', 'admin needs the secret');
  r = await api('/api/admin/reset-pin', { name, pin: '4321' }, ADMIN);
  check(r.ok, 'admin reset', r);
  check((await api('/api/account/me', undefined, tok)).error === 'auth', 'reset logs out old browsers');
  r = await api('/api/account/login', { name, pin: '4321' }, null, ip);
  check(r.token && r.profile.coins > 0, 'login with new PIN (lock cleared)', r);
  r = await api('/api/account/logout', {}, r.token);
  check(r.ok, 'logout');
  // internal route is not reachable from outside
  check((await fetch(BASE + '/api/internal/whoami')).status === 404, 'internal route hidden');
  console.log(fails ? `FAIL (${fails})` : 'PASS'); process.exit(fails ? 1 : 0);
})();
