// Account flow in real browser pages against the local Worker (see online-e2e-test.js for how to start it).
// Usage: node tools/accounts-ui-test.js      (env ONLINE_URL=http://127.0.0.1:8787, SHOTS=dir for screenshots)
const { chromium } = require('playwright');
const BASE = process.env.ONLINE_URL || 'http://127.0.0.1:8787';
const SHOTS = process.env.SHOTS;
let fails = 0;
const check = (ok, what, extra) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || extra === undefined ? '' : '  -> ' + JSON.stringify(extra))); if (!ok) fails++; };
(async () => {
  const b = await chromium.launch();
  const tag = Date.now().toString(36).slice(-5), NAME = 'Ana ' + tag, NAME2 = 'Bo ' + tag;
  const ctxA = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const A = await ctxA.newPage(); const errs = []; A.on('pageerror', e => errs.push(e.message));
  // a browser that already has local progress
  await A.goto(BASE + '/?desktop');
  await A.evaluate(() => { localStorage.setItem('afge_coins', '500'); localStorage.setItem('afge_owned', '["hair:MALE:4"]'); localStorage.setItem('afge_pve', '{"0":true}'); localStorage.setItem('afge_lang', 'en'); });
  await A.reload(); await A.waitForTimeout(800);
  check(await A.evaluate(() => acctOverlayOpen() && document.getElementById('acctForm').style.display !== 'none'), 'login screen shown on the hosted site');
  check(await A.evaluate(() => /progress comes with you/.test(document.getElementById('acctNote').textContent)), 'create note mentions the import');
  if (SHOTS) await A.screenshot({ path: SHOTS + '/login-en.png' });
  // keys don't reach the game: G (graphics hotkey) while typing
  const gfx0 = await A.evaluate(() => GFX.level);
  await A.click('#acctName'); await A.keyboard.type('G' + NAME.slice(1)); // types "Gna ..."? no: keep the real name below
  check(await A.evaluate(g => GFX.level === g, gfx0), 'typing does not trigger game hotkeys');
  await A.fill('#acctName', NAME); await A.fill('#acctPin', '12ab34');
  check(await A.inputValue('#acctPin') === '1234', 'PIN field keeps digits only');
  await A.fill('#acctPin', '1234'); await A.keyboard.press('Enter');
  await A.waitForFunction(() => acctActive(), null, { timeout: 8000 }).catch(() => {});
  const s1 = await A.evaluate(() => ({ active: acctActive(), open: acctOverlayOpen(), coins: pveCoins, owned: [...shopOwned], cleared: pveCleared, chip: (document.getElementById('acctChip') || {}).textContent, imported: localStorage.getItem('afge_imported') }));
  check(s1.active && !s1.open && s1.coins === 500 && s1.owned.includes('hair:MALE:4') && s1.cleared[0] && s1.imported === '1', 'account created with the local save imported', s1);
  check(s1.chip === '👤 ' + NAME, 'account chip on the title', s1.chip);
  // shop purchase (click twice = confirm) goes to the server; nothing written locally
  await A.evaluate(() => { shopBuy('outfit:MALE:3'); shopBuy('outfit:MALE:3'); });
  await A.waitForFunction(() => shopOwns('outfit:MALE:3'), null, { timeout: 5000 }).catch(() => {});
  const s2 = await A.evaluate(() => ({ coins: pveCoins, own: shopOwns('outfit:MALE:3'), local: localStorage.getItem('afge_coins'), localOwned: localStorage.getItem('afge_owned') }));
  check(s2.own && s2.coins === 350 && s2.local === '500' && !/MALE:3/.test(s2.localOwned), 'shop buy on the server (local save untouched)', s2);
  // gacha draw
  await A.evaluate(() => { openGacha && openGacha(); gachaDraw(10); });
  await A.waitForFunction(() => gachaWheel.spinning, null, { timeout: 5000 }).catch(() => {});
  const s3 = await A.evaluate(() => ({ spinning: gachaWheel.spinning, n: gachaWheel.pending && gachaWheel.pending.results.length, named: gachaWheel.pending && gachaWheel.pending.results.every(r => r.name), total: gachaState.total, coins: pveCoins }));
  check(s3.spinning && s3.n === 10 && s3.named && s3.total === 10 && s3.coins >= 200, 'gacha x10 drawn by the server', s3);
  await A.waitForTimeout(3600);
  // battle payout
  const c0 = await A.evaluate(() => pveCoins);
  await A.evaluate(() => acctPayBattle(true));
  const s4 = await A.evaluate(() => ({ coins: pveCoins, html: acct.battleHtml }));
  check(s4.coins === c0 + 30 && /\+30/.test(s4.html), 'battle win paid by the server', s4);
  // fighter design saved to the account
  await A.evaluate(() => { fighterConfigs[0].hairColor = '#123456'; saveProfile(true); });
  // the name is locked to the account name in Customize
  const nm = await A.evaluate(() => { openForge(0, 'TITLE'); const i = document.getElementById('fighterNameInput'); updateFighterConfig('name', 'HACKER'); return { ro: i.readOnly, val: i.value, cfg: fighterConfigs[0].name }; });
  check(nm.ro && nm.val === NAME.toUpperCase() && nm.cfg === NAME.toUpperCase(), 'fighter name locked to the account name', nm);
  await A.evaluate(() => openTitle());
  await A.waitForTimeout(600);
  // reload: logged in again with the token, same progress
  await A.reload(); await A.waitForFunction(() => acctActive(), null, { timeout: 8000 }).catch(() => {});
  const s5 = await A.evaluate(() => ({ active: acctActive(), open: acctOverlayOpen(), coins: pveCoins, fname: fighterConfigs[0].hairColor }));
  check(s5.active && !s5.open && s5.coins === s4.coins && s5.fname === '#123456', 'reload keeps you logged in', s5);
  // another PC: log in with name + PIN
  const ctxB = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const B = await ctxB.newPage(); B.on('pageerror', e => errs.push(e.message));
  await B.goto(BASE + '/?desktop'); await B.waitForTimeout(800);
  await B.evaluate(() => acctSetMode('login'));
  await B.fill('#acctName', NAME.toUpperCase()); await B.fill('#acctPin', '9999'); await B.click('#acctGo');
  await B.waitForFunction(() => document.getElementById('acctErr').textContent, null, { timeout: 8000 });
  check(await B.evaluate(() => document.getElementById('acctErr').textContent === 'Wrong PIN' && document.getElementById('acctPin').value === ''), 'wrong PIN message');
  await B.fill('#acctPin', '1234'); await B.click('#acctGo');
  await B.waitForFunction(() => acctActive(), null, { timeout: 8000 }).catch(() => {});
  const s6 = await B.evaluate(() => ({ coins: pveCoins, fname: fighterConfigs[0].hairColor, own: shopOwns('outfit:MALE:3') }));
  check(s6.coins === s4.coins && s6.fname === '#123456' && s6.own, 'other PC gets everything back', s6);
  // Shapes Land payout goes through the server (stage 1 already cleared by the import: no first-clear bonus)
  const c1 = await B.evaluate(() => pveCoins);
  await B.evaluate(() => startPveStage(0)); await B.waitForTimeout(1200);
  await B.evaluate(() => { pveRun.coins = 20; pveFinish(true); });
  await B.waitForTimeout(2600);
  const s8 = await B.evaluate(() => ({ coins: pveCoins, total: pveRun.result.total, table: document.getElementById('pveResultsTable').textContent, local: localStorage.getItem('afge_coins') }));
  check(s8.coins === c1 + 35 && s8.total === 35 && /\+35/.test(s8.table) && s8.local === null, 'Shapes Land payout by the server', s8);
  await B.evaluate(() => quitMatch && quitMatch()); await B.waitForTimeout(300);
  // Spanish login screen
  if (SHOTS) { const C = await b.newPage({ viewport: { width: 1280, height: 720 } }); await C.goto(BASE + '/?desktop'); await C.evaluate(() => localStorage.setItem('afge_lang', 'es')); await C.reload(); await C.waitForTimeout(900); await C.screenshot({ path: SHOTS + '/login-es.png' }); await C.close(); }
  // online room shows the ACCOUNT name: B creates a room, a second account joins
  await B.evaluate(() => openBattleOnline());
  await B.waitForFunction(() => online.id > 0, null, { timeout: 15000 });
  const code = await B.evaluate(() => onlineRoomCode);
  const ctxC = await b.newContext(); const C = await ctxC.newPage(); C.on('pageerror', e => errs.push(e.message));
  await C.goto(BASE + '/?desktop'); await C.waitForTimeout(800);
  check(await C.evaluate(() => !document.getElementById('acctNote').textContent.includes('progress comes')), 'fresh browser: no import note');
  await C.fill('#acctName', NAME2); await C.fill('#acctPin', '5555'); await C.click('#acctGo');
  await C.waitForFunction(() => acctActive(), null, { timeout: 8000 }).catch(() => {});
  check(await C.evaluate(() => pveCoins === 0), 'new account starts at 0 coins');
  await C.evaluate(c => { fighterConfigs[0].name = 'SOME FIGHTER'; openBattleOnline(); document.getElementById('onlineJoinInput').value = c; onlineJoinRoom(); }, code);
  await C.waitForFunction(() => online.players.length === 2, null, { timeout: 15000 }).catch(() => {});
  await C.waitForTimeout(800);
  const names = await B.evaluate(() => online.players.map(p => p.name).sort());
  check(JSON.stringify(names) === JSON.stringify([NAME, NAME2].sort()), 'room shows account names', names);
  // logout (chip twice) -> login screen; this browser's local save is not imported again
  await A.evaluate(() => { acctChipClick(); acctChipClick(); });
  await A.waitForTimeout(1500); await A.waitForFunction(() => typeof acctOverlayOpen === 'function' && acctOverlayOpen(), null, { timeout: 8000 }).catch(() => {});
  const s7 = await A.evaluate(() => ({ open: acctOverlayOpen(), token: localStorage.getItem('afge_token'), note: document.getElementById('acctNote').textContent }));
  check(s7.open && !s7.token && !/progress comes/.test(s7.note), 'logout -> login screen, no second import', s7);
  check(!errs.length, 'no page errors', errs.slice(0, 3));
  console.log(fails ? `FAIL (${fails})` : 'PASS');
  await b.close(); process.exit(fails ? 1 : 0);
})();
