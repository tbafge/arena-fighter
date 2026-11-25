// Character presets: save / load / rename / delete / persist across reload / ownership fallback. Usage: node tools/presets-test.js
const { chromium } = require('playwright');
const TW = process.env.TW;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 860 } });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  if (TW) await p.route(/cdn\.tailwindcss\.com/, r => r.fulfill({ path: TW, contentType: 'text/javascript' }));
  await p.goto('file://' + require('path').join(__dirname, '../dist/site/index.html') + '?desktop'); await p.waitForTimeout(800);
  const out = {};
  out.a = await p.evaluate(() => {
    const o = document.getElementById('acctOverlay'); if (o) o.remove();
    openForge(0, 'TITLE'); selectForgeSection('PRESETS');
    const cfg = fighterConfigs[0];
    updateFighterConfig('gender', 'MALE'); updateFighterConfig('classId', 'MAGE'); updateFighterConfig('hairId', 2); updateFighterConfig('hairColor', '#aa2233');
    presetSave(0);
    updateFighterConfig('gender', 'FEMALE'); updateFighterConfig('classId', 'FAN'); updateFighterConfig('hairId', 3);
    presetSave(1);
    presetRenameDone(1, 'Fan Girl');
    const name0 = cfg.name;
    presetLoad(0);
    return { n: fighterPresets.length, names: fighterPresets.map(x => x.name), loaded: [cfg.gender, cfg.classId, cfg.hairId, cfg.hairColor], nameKept: cfg.name === name0,
      cards: document.querySelectorAll('.preset-card').length };
  });
  await p.screenshot({ path: 'tools/out/presets.png' });
  await p.reload(); await p.waitForTimeout(800);
  out.b = await p.evaluate(() => {
    const o = document.getElementById('acctOverlay'); if (o) o.remove();
    const r = { n: fighterPresets.length, names: fighterPresets.map(x => x.name) };
    // a preset with a locked gacha outfit: loading falls back to the default outfit
    fighterPresets.push({ name: 'Locked', cfg: Object.assign(presetCleanCfg(fighterConfigs[0], 0), { gender: 'MALE', outfitId: 13 }) });
    openForge(0, 'TITLE'); selectForgeSection('PRESETS');
    presetLoad(2);
    r.lockedFallback = fighterConfigs[0].outfitId !== 13;
    r.toast = (document.getElementById('gachaToast') || {}).textContent;
    presetDelete(2); presetDelete(0);
    r.after = fighterPresets.map(x => x.name);
    return r;
  });
  console.log(JSON.stringify(out, null, 1), errs);
  const ok = out.a.n === 2 && out.a.names[1] === 'Fan Girl' && out.a.loaded.join() === 'MALE,MAGE,2,#aa2233' && out.a.nameKept && out.a.cards === 2 &&
    out.b.n === 2 && out.b.lockedFallback && /don/.test(out.b.toast || '') && out.b.after.join() === 'Fan Girl' && !errs.length;
  console.log(ok ? 'PASS' : 'FAIL'); await b.close(); process.exit(ok ? 0 : 1);
})();
