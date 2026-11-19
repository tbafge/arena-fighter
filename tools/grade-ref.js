// Capture (or compare against) reference frames of the relit maps with a frozen clock + camera.
// usage: node tools/grade-ref.js save | compare
const { chromium } = require('playwright');
const fs = require('fs');
const mode = process.argv[2] || 'compare';
const CASES = [['SHRINE', 'DAY'], ['FOREST', 'NIGHT'], ['BEACH', 'NIGHT']];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(500);
  for (const [arena, tod] of CASES) {
    for (const [cx, cy, z, tag] of [[0, -30, 0.8, 'wide'], [-250, -120, 1.15, 'close']]) {
      const url = await p.evaluate(([arena, tod, cx, cy, z]) => {
        window.requestAnimationFrame = () => 0; Date.now = () => 1700000000000; Math.random = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
        arenaTime[arena] = tod; setArena(arena); gameState = 'MENU';
        menuPreviewCamera = { x: cx, y: cy, zoom: z };
        renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height);
        return canvas.toDataURL('image/png');
      }, [arena, tod, cx, cy, z]);
      const file = `tools/out/grade-${arena}-${tod}-${tag}`;
      if (mode === 'save') { fs.writeFileSync(file + '-ref.png', Buffer.from(url.split(',')[1], 'base64')); continue; }
      fs.writeFileSync(file + '-new.png', Buffer.from(url.split(',')[1], 'base64'));
      const ref = 'data:image/png;base64,' + fs.readFileSync(file + '-ref.png').toString('base64');
      const d = await p.evaluate(async ([a, b]) => {
        const load = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = src; });
        const [ia, ib] = await Promise.all([load(a), load(b)]);
        const c = document.createElement('canvas'); c.width = ia.width; c.height = ia.height; const x = c.getContext('2d');
        x.drawImage(ia, 0, 0); const A = x.getImageData(0, 0, c.width, c.height).data;
        x.clearRect(0, 0, c.width, c.height); x.drawImage(ib, 0, 0); const B = x.getImageData(0, 0, c.width, c.height).data;
        let sum = 0, big = 0, n = 0;
        for (let i = 0; i < A.length; i += 4) { const e = (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2])) / 3; sum += e; if (e > 24) big++; n++; }
        return { meanDiff: +(sum / n).toFixed(2), pctPixelsOff: +(big / n * 100).toFixed(2) };
      }, [ref, url]);
      console.log(arena, tod, tag, JSON.stringify(d));
    }
  }
  console.log('errors', errs); await b.close();
})();
