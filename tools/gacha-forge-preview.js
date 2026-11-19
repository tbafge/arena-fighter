// Customize turntable previews gacha items (locked ones too): trail orbit, spark bursts with a slash, title
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 760 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await require('./withtw')(p);
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html') + '?desktop'); await p.waitForTimeout(800);
  await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  const out = {};
  for (const [kind, id, wait] of [['trail', 1, 400], ['trail', 2, 400], ['spark', 1, 300], ['spark', 2, 300], ['title', 2, 200]]) {
    await p.evaluate(([kind, id]) => { if (uiScreen !== 'FORGE') { openForge(0, 'TITLE'); selectForgeSection('FX'); } gachaPick(kind, id); }, [kind, id]);
    await p.waitForTimeout(wait);
    out[kind + id] = await p.evaluate(([kind]) => ({ equipped: fighterConfigs[0][GACHA_FX_KEYS[kind]], preview: forgeGachaPreview, previewTile: !!document.querySelector('.gacha-previewing') }), [kind]);
    await p.screenshot({ path: `tools/out/gacha-forge-${kind}${id}.png` });
  }
  out.leave = await p.evaluate(() => { forgeBack(); openForge(0, 'TITLE'); return forgeGachaPreview; });
  console.log(JSON.stringify(out));
  const ok = out.trail1.preview && out.trail1.equipped === 0 && out.trail1.previewTile && out.title2.preview.id === 2 && out.leave === null;
  console.log(ok ? 'PASS' : 'FAIL', 'errors', errs.slice(0, 3));
  await b.close();
})();
