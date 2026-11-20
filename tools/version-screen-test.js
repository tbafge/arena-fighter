// "New version available" screen: shown when /version.json differs from GAME_VERSION, never mid-match.
// Needs the local Worker (see online-e2e-test.js).  Usage: node tools/version-screen-test.js
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const BASE = process.env.ONLINE_URL || 'http://127.0.0.1:8787';
const VJ = path.join(__dirname, '../dist/site/version.json');
(async () => {
  const real = fs.readFileSync(VJ, 'utf8');
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await require('./withtw')(p);
  const out = {};
  try {
    await p.goto(BASE + '/?desktop'); await p.waitForTimeout(2500);
    out.sameVersion = await p.evaluate(() => !document.getElementById('versionScreen').classList.contains('on'));
    // a newer version gets deployed while you are in a fight
    fs.writeFileSync(VJ, '{"version": "9.99"}\n');
    await p.evaluate(() => { acctShow && acctShow('off'); startRandomMatch(); });
    await p.waitForTimeout(500);
    await p.evaluate(() => checkGameVersion()); await p.waitForTimeout(800);
    out.midMatchHidden = await p.evaluate(() => uiScreen === 'MATCH' && !document.getElementById('versionScreen').classList.contains('on') && versionCheck.latest === '9.99');
    await p.evaluate(() => quitMatch()); await p.waitForTimeout(2600);
    out.afterMatch = await p.evaluate(() => ({ on: document.getElementById('versionScreen').classList.contains('on'), text: document.getElementById('vsVers').textContent }));
    await p.screenshot({ path: 'tools/out/version-screen.png' });
  } finally { fs.writeFileSync(VJ, real); }
  console.log(JSON.stringify(out));
  const ok = out.sameVersion && out.midMatchHidden && out.afterMatch.on && /9\.99/.test(out.afterMatch.text) && !errs.length;
  console.log(ok ? 'PASS' : 'FAIL', errs.slice(0, 3));
  await b.close(); process.exit(ok ? 0 : 1);
})();
