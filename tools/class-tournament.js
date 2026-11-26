// Round-robin bot tournament: every class vs every class (Master bots, same perk), N matches per pair with sides swapped.
// Usage: node tools/class-tournament.js [matchesPerPair=6] [arena=SHRINE]
const { chromium } = require('playwright');
const N = Number(process.argv[2]) || 6, ARENA = process.argv[3] || 'SHRINE';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').join(__dirname, '../index.html'));
  const res = await p.evaluate(([N, ARENA]) => {
    window.requestAnimationFrame = () => 0;
    renderArenaAndScene = () => {};
    const ids = CLASSES.map(c => c.id);
    const stat = {}; ids.forEach(i => stat[i] = { w: 0, l: 0, rw: 0, rl: 0, dmg: 0, taken: 0, vs: {} });
    let seed = 1;
    const play = (A, B) => {
      gameMode = 'AI'; is2v2 = false; isFFA = false; aiDifficulty = 'MASTER'; opponentSource = 'CUSTOM';
      botRandom[1] = false;
      fighterConfigs[0] = Object.assign({}, fighterConfigs[0], { classId: A, perkId: 'VANGUARD', name: 'A' });
      fighterConfigs[1] = Object.assign({}, fighterConfigs[1], { classId: B, perkId: 'VANGUARD', name: 'B' });
      arenaTime[ARENA] = 'DAY'; setArena(ARENA);
      nextMatchSeed = seed++;
      COUNTDOWN_SECONDS = 1;
      startMatch();
      simHuman[0] = false; // both are bots
      let frames = 0;
      while (gameState !== 'MATCH_OVER' && frames < 60 * 400) { updateGamePhysics(); frames++; }
      const [fa, fb] = fighters;
      const rounds = matchStats.rounds;
      const d = s => rounds.reduce((a, r) => a + r.lines[s].dealt, 0);
      return { aw: fa.roundsWon, bw: fb.roundsWon, ad: d(0), bd: d(1), frames };
    };
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const A = ids[i], B = ids[j];
      for (let k = 0; k < N; k++) {
        const swap = k % 2 === 1;
        const r = swap ? play(B, A) : play(A, B);
        const [x, y] = swap ? [B, A] : [A, B];         // x = slot 0 class
        const xw = r.aw > r.bw;
        stat[x].rw += r.aw; stat[x].rl += r.bw; stat[y].rw += r.bw; stat[y].rl += r.aw;
        stat[x].dmg += r.ad; stat[x].taken += r.bd; stat[y].dmg += r.bd; stat[y].taken += r.ad;
        if (xw) { stat[x].w++; stat[y].l++; } else { stat[y].w++; stat[x].l++; }
        stat[x].vs[y] = (stat[x].vs[y] || 0) + (xw ? 1 : 0); stat[y].vs[x] = (stat[y].vs[x] || 0) + (xw ? 0 : 1);
      }
    }
    return stat;
  }, [N, ARENA]);
  const rows = Object.entries(res).map(([id, s]) => ({ id, win: s.w / (s.w + s.l), rounds: s.rw / (s.rw + s.rl), dmgRatio: s.dmg / Math.max(1, s.taken), ...s }));
  rows.sort((a, b) => b.win - a.win || b.rounds - a.rounds);
  for (const r of rows) console.log(`${r.id.padEnd(8)} match ${(r.win * 100).toFixed(0).padStart(3)}%  rounds ${(r.rounds * 100).toFixed(0).padStart(3)}%  dmg dealt/taken ${r.dmgRatio.toFixed(2)}  | vs ${Object.entries(r.vs).map(([k, v]) => k.slice(0, 3) + ':' + v).join(' ')}`);
  console.log('errors', errs.slice(0, 3));
  await b.close();
})();
