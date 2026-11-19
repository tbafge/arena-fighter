// Shop: locks for your fighter, buy (confirm), coins + owned saved, equip, Customize locks, bots unrestricted, screenshots
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 860 } }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await require('./withtw')(p);
  const url = 'file://' + require('path').resolve(__dirname, '..', 'index.html') + '?desktop';
  await p.goto(url); await p.waitForTimeout(400);
  await p.evaluate(() => { localStorage.clear(); });
  await p.reload(); await p.waitForTimeout(600);
  const out = {};
  out.start = await p.evaluate(() => { pveCoins = 1000; pveSave(); return { items: shopCatalog().length, cats: SHOP_CATS.map(c => shopCatalog().filter(i => i.cat === c.id).length) }; });
  // Customize: locked outfit click opens the shop instead of equipping
  out.lockedClick = await p.evaluate(() => { openForge(0, 'TITLE'); updateFighterConfig('outfitId', 7); return { screen: uiScreen, outfit: fighterConfigs[0].outfitId, sel: shopSel }; });
  await p.waitForTimeout(1200);
  await p.screenshot({ path: 'tools/out/shop-outfits.png' });
  // buy needs 2 clicks
  out.buy = await p.evaluate(() => {
    const id = shopSel; shopBuy(id); const afterOne = shopOwns(id);
    shopBuy(id);
    return { afterOne, owned: shopOwns(id), coins: pveCoins, equipped: fighterConfigs[0].outfitId, saved: localStorage.getItem('afge_owned'), savedCoins: localStorage.getItem('afge_coins') };
  });
  // can't buy what you can't afford
  out.poor = await p.evaluate(() => { pveCoins = 10; const id = 'outfit:MALE:9'; shopSelect(id); shopBuy(id); shopBuy(id); return { owned: shopOwns(id), coins: pveCoins }; });
  // weapons tab screenshot
  await p.evaluate(() => { pveCoins = 2000; shopSetCat('weapon'); });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: 'tools/out/shop-weapons.png' });
  // colors: locked swatch + picker
  out.colors = await p.evaluate(() => {
    closeShop(); openForge(0, 'TITLE');
    const before = fighterConfigs[0].hairColor;
    updateFighterConfig('hairColor', SWATCHES.hairColor[7]); const swatchFree = fighterConfigs[0].hairColor === SWATCHES.hairColor[7] && uiScreen !== 'SHOP';
    updateFighterConfig('hairColor', '#123456', true); const pickerFree = fighterConfigs[0].hairColor === '#123456';
    const pickerEnabled = !document.getElementById('picker-hairColor').disabled;
    const lockedSwatches = document.querySelectorAll('.fg-swatch.shop-locked').length;
    return { swatchFree, pickerFree, pickerEnabled, lockedSwatches, colorItems: shopCatalog().filter(i => i.cat === 'color').length };
  });
  // gender switch drops a locked-for-you outfit; bots are unrestricted
  out.bots = await p.evaluate(() => {
    selectForgeTab(1); updateFighterConfig('outfitId', 10); updateFighterConfig('weaponSkin', 2);
    const bot = { outfit: fighterConfigs[1].outfitId, ws: fighterConfigs[1].weaponSkin, lockedTiles: document.querySelectorAll('#outfitButtonsContainer .shop-locked').length };
    selectForgeTab(0);
    const youLocked = document.querySelectorAll('#outfitButtonsContainer .shop-locked').length;
    return { bot, youLocked };
  });
  await p.screenshot({ path: 'tools/out/shop-customize.png' });
  // reload: owned + equipped + coins persist, tampered equip is sanitized
  await p.evaluate(() => { saveProfile(true); shopSaveOwned(); });
  await p.reload(); await p.waitForTimeout(600);
  out.reload = await p.evaluate(() => ({ owned: [...shopOwned].sort(), outfit: fighterConfigs[0].outfitId, coins: pveCoins }));
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('afge_fighters')); s.fighters[0].hairId = 9; s.fighters[0].weaponSkin = 2; localStorage.setItem('afge_fighters', JSON.stringify(s)); });
  await p.reload(); await p.waitForTimeout(600);
  out.tamper = await p.evaluate(() => ({ hair: fighterConfigs[0].hairId, ws: fighterConfigs[0].weaponSkin }));
  console.log(JSON.stringify(out, null, 1));
  const ok = out.lockedClick.screen === 'SHOP' && out.lockedClick.outfit !== 7 && !out.buy.afterOne && out.buy.owned && out.buy.coins === 850 && out.buy.equipped === 7
    && !out.poor.owned && out.colors.swatchFree && out.colors.pickerFree && out.colors.pickerEnabled && out.colors.lockedSwatches === 0 && out.colors.colorItems === 0
    && out.bots.bot.outfit === 10 && out.bots.bot.ws === 2 && out.bots.bot.lockedTiles === 0 && out.bots.youLocked > 0
    && out.reload.outfit === 7 && out.tamper.hair === 0 && out.tamper.ws === 0;
  console.log(ok ? 'PASS' : 'FAIL', 'errors', errs.slice(0, 5));
  await b.close();
})();
