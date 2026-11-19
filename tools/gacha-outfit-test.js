// Gacha outfit (Seraph's Grace, FEMALE 12): not in the shop, locked preview + Done guard, owned equip + preset colours,
// bots never (tiles hidden, sanitized, random bots), sheet screenshot of the Customize preview
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 760 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await require('./withtw')(p);
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html') + '?desktop'); await p.waitForTimeout(700);
  await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  const out = await p.evaluate(() => {
    localStorage.clear(); shopOwned.clear();
    const o = {};
    o.inShop = shopCatalog().some(i => i.id.includes('FEMALE:12'));
    openForge(0, 'TITLE'); selectForgeSection('LOOK');
    updateFighterConfig('gender', 'FEMALE');
    const tile = [...document.querySelectorAll('#outfitButtonsContainer .fg-tile')].find(b => /Seraph/.test(b.textContent));
    o.youTile = tile ? tile.textContent.trim() : null;
    updateFighterConfig('outfitId', 12);
    o.preview = { cfgOutfit: fighterConfigs[0].outfitId, turntable: turntableDummy.config.outfitId, screen: uiScreen };
    return o;
  });
  await p.waitForTimeout(400);
  await p.screenshot({ path: 'tools/out/seraph-forge-preview.png' });
  Object.assign(out, await p.evaluate(() => {
    const o = {};
    forgeDone();
    o.doneGuard = { stayed: uiScreen === 'FORGE', toast: (document.getElementById('gachaToast') || {}).textContent, turntable: turntableDummy.config.outfitId };
    // own it -> equips with preset colours
    shopOwned.add('gacha:outfit:FEMALE:12');
    updateFighterConfig('outfitId', 12);
    o.owned = { outfit: fighterConfigs[0].outfitId, color: fighterConfigs[0].outfitColor, trim: fighterConfigs[0].trimColor };
    // bots: no tile, sanitized, random bots never roll it
    selectForgeTab(1); updateFighterConfig('gender', 'FEMALE');
    o.botTile = [...document.querySelectorAll('#outfitButtonsContainer .fg-tile')].some(b => /Seraph/.test(b.textContent));
    fighterConfigs[1].outfitId = 12; gachaSanitize(); o.botSanitized = fighterConfigs[1].outfitId;
    let rolled = 0; for (let i = 0; i < 400; i++) { const c = randomizeFighterConfig({ name: '' }); if (c.gender === 'FEMALE' && c.outfitId === 12) rolled++; }
    o.randomBotsRolled = rolled;
    // losing ownership (e.g. tampered save) drops it on your fighter
    shopOwned.clear(); gachaSanitize(); o.unownedDropped = fighterConfigs[0].outfitId;
    return o;
  }));
  console.log(JSON.stringify(out, null, 1));
  const ok = !out.inShop && /🎰/.test(out.youTile) && out.preview.cfgOutfit !== 12 && out.preview.turntable === 12 && out.doneGuard.stayed && /don't own Seraph/.test(out.doneGuard.toast)
    && out.doneGuard.turntable !== 12 && out.owned.outfit === 12 && out.owned.color === '#f8fafc' && !out.botTile && out.botSanitized === 0 && out.randomBotsRolled === 0 && out.unownedDropped === 0;
  console.log(ok ? 'PASS' : 'FAIL', 'errors', errs.slice(0, 4));
  await b.close();
})();
