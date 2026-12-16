const { chromium } = require('playwright');
(async () => {
  const [file, out, only] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 860 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text().slice(0, 200)); });
  await p.goto('file://' + file); await p.waitForTimeout(3500);
  await p.click('text=Open Forge'); await p.waitForTimeout(2500);
  const shot = async (name, ms = 600) => { await p.waitForTimeout(ms); await p.screenshot({ path: `${out}/${name}.png`, timeout: 180000 }); };
  const thumbsDone = async (max = 90000) => { const t0 = Date.now(); while (Date.now() - t0 < max) { const n = await p.evaluate(() => document.querySelectorAll('#forgeOverlay .cz-thumb.wait').length + CZ.queue.length); if (!n) return; await p.waitForTimeout(500); } };
  const steps = only ? only.split(',') : ['fighter', 'outfit', 'hair', 'colors', 'zoom', 'posemenu', 'sit', 'sitrot', 'guide', 'keys', 'title', 'es'];
  for (const s of steps) { console.log('step', s, Date.now() % 100000);
    if (s === 'fighter') await shot('1-fighter', 1500);
    if (s === 'sitgal') {
      for (const [g, o, tag] of [['MALE', 3, 'hanfu'], ['MALE', 13, 'abyssal'], ['MALE', 5, 'haori'], ['FEMALE', 12, 'seraph'], ['FEMALE', 13, 'starfall'], ['FEMALE', 9, 'ruqun']]) {
        await p.evaluate(([g, o]) => { if (fighterConfigs[0].gender !== g) updateFighterConfig('gender', g); czStopTry && CZ.try && czStopTry(); updateFighterConfig('outfitId', o); czSetPose('SIT'); turntableAngle = Math.PI * 0.65 + 0.5; }, [g, o]);
        await shot('sit-' + tag, 2500);
      }
      await p.evaluate(() => { czSetPose('STAND'); updateFighterConfig('gender', 'MALE'); });
    }
    if (s === 'female') { await p.evaluate(() => { updateFighterConfig('gender', 'FEMALE'); czTab('OUTFIT'); }); await thumbsDone(); await shot('20-f-outfit', 800);
      await p.evaluate(() => czTab('HAIR')); await thumbsDone(); await shot('21-f-hair', 600);
      await p.evaluate(() => { czSetPose('SIT'); }); await shot('22-f-sit', 2200); await p.evaluate(() => { turntableAngle += 1.3; }); await shot('23-f-sit-rot', 1500);
      await p.evaluate(() => { czSetPose(4); turntableAngle -= 1.3; czTab('FX'); }); await shot('24-f-pose-fx', 2200);
      await p.evaluate(() => { czSetPose('STAND'); czTab('PRESETS'); }); await shot('25-presets', 1500); }
    if (s === 'outfit') { await p.evaluate(() => czTab('OUTFIT')); await thumbsDone(); await shot('2-outfit'); }
    if (s === 'hair') { await p.evaluate(() => czTab('HAIR')); await thumbsDone(); await shot('3-hair'); }
    if (s === 'colors') { await p.evaluate(() => czTab('COLORS')); await shot('4-colors'); }
    if (s === 'zoom') { await p.evaluate(() => { czTab('OUTFIT'); czZoom(1); czZoom(1); CZ.k = 0; CZ.fy = 0; }); await shot('5-zoom2', 2500); await p.evaluate(() => { czZoom(1); CZ.k = 0; CZ.fy = 0; }); await shot('5b-zoom3', 2500); await p.evaluate(() => { czZoom(-3); }); }
    if (s === 'posemenu') { await p.evaluate(() => czPoseMenu()); await shot('6-posemenu', 800); }
    if (s === 'sit') { await p.evaluate(() => czSetPose('SIT')); await shot('7-sit', 2000); }
    if (s === 'sitrot') { await p.evaluate(() => { turntableAngle += 1.4; }); await shot('8-sit-rot', 1200); await p.evaluate(() => { turntableAngle += 1.6; }); await shot('8b-sit-back', 1200); await p.evaluate(() => { turntableAngle -= 3.0; czSetPose('STAND'); }); }
    if (s === 'guide') { await p.evaluate(() => openGuide()); await p.waitForTimeout(800); await thumbsDone(30000); await shot('9-guide', 600); }
    if (s === 'keys') { await p.evaluate(() => guideTab('CONTROLS')); await shot('10-keys'); }
    if (s === 'title') { await p.evaluate(() => openTitle()); await shot('11-title', 1500); }
    if (s === 'es') {
      await p.evaluate(() => toggleGameLang()); await p.evaluate(() => openForge(0, 'TITLE')); await p.evaluate(() => czTab('OUTFIT')); await shot('12-es-forge', 2500);
      const miss = await p.evaluate(() => {
        const out = new Set();
        for (const root of [document.getElementById('forgeOverlay'), document.getElementById('guideScreen')]) {
          if (!root) continue;
          const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
          while (w.nextNode()) { const t = w.currentNode.data.trim(); if (/[A-Za-z]{3}/.test(t) && w.currentNode.__en !== undefined && w.currentNode.data === w.currentNode.__en && tr(t) === t) out.add(t); }
        }
        return [...out];
      });
      await p.evaluate(() => { openGuide(); guideTab('CONTROLS'); }); await shot('13-es-keys', 800);
      const miss2 = await p.evaluate(() => { const out = new Set(); const w = document.createTreeWalker(document.getElementById('guideScreen'), NodeFilter.SHOW_TEXT); while (w.nextNode()) { const t = w.currentNode.data.trim(); if (/[A-Za-z]{3}/.test(t) && w.currentNode.__en !== undefined && w.currentNode.data === w.currentNode.__en && tr(t) === t) out.add(t); } return [...out]; });
      await p.evaluate(() => guideTab('CLASSES')); await shot('14-es-classes', 800);
      const miss3 = await p.evaluate(() => { const out = new Set(); const w = document.createTreeWalker(document.getElementById('guideScreen'), NodeFilter.SHOW_TEXT); while (w.nextNode()) { const t = w.currentNode.data.trim(); if (/[A-Za-z]{3}/.test(t) && w.currentNode.__en !== undefined && w.currentNode.data === w.currentNode.__en && tr(t) === t) out.add(t); } return [...out]; });
      console.log('UNTRANSLATED', JSON.stringify([...new Set([...miss, ...miss2, ...miss3])]));
    }
  }
  console.log('errors', JSON.stringify(errs.slice(0, 12)));
  await b.close();
})();
