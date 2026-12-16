# Handoff: The Best Arena Fighter Game Ever → 3D (Three.js)

**For:** Astra 6.3
**Goal:** move the game's visuals from the current 2D canvas renderer to **3D with Three.js**, **without changing how the
game plays**: same combat feel, same frame timings, same rollback multiplayer, same modes and content. Only the
visuals improve.
**State of the game at handoff:** v1.14, live. Everything described here exists and works today.

> **Update (branch `astra-3d-outfits-hair`):** 13 custom 3D outfits, sleeve fixes and a VRoid-style hair pilot
> were built on top of V25 while you were away. Start with **`3d-work/README.md`**: it has the latest test build,
> the data formats, the rebuild commands and what is still to do.

Read this whole document before touching code. Section 3 (the simulation contract) and section 4 (netcode) are the
parts that, if broken, break the game for everyone online.

---

## 0. The non-negotiables

1. **The simulation does not change.** Every rule, number and frame window stays bit-for-bit identical. The 3D work is
   a **new renderer** that *reads* the simulation; it never writes to it.
2. **Rollback multiplayer must keep working with the current protocol and tests.** Two players' games must stay in
   perfect sync (checksums) and `tools/twin-sim-test.js`, `tools/rollback-test.js` and `tools/online-e2e-test.js`
   must pass unchanged.
3. **The game loop stays a fixed 60 Hz simulation.** Rendering may run at any rate and may be skipped.
4. **Rendering must stay cheap and skippable.** Online, a slow computer skips drawing to keep the game on time; a
   heavy 3D renderer that can't be skipped would make everyone in the match stall.
5. **Nothing in the renderer may use `simRand()`, change any fighter / projectile / global sim field, or affect
   timing of the sim.** Visual randomness uses `fxRand()` (or `Math.random`).
6. **The owner approves visual changes.** Show before/after images; keep changes behind switches until approved
   (see §1, "Owner rules").

---

## 1. Project basics

### Repo, build, hosting
- Repo: `tbafge/arena-fighter` (private). Working branch **`body-v2`**; **`main` = live**.
- Source: `index.html` + `css/style.css` + `js/*.js` — **classic scripts sharing one global scope, loaded in the
  `<script>` order of `index.html`** (order matters; later files wrap earlier functions by reassigning them, e.g.
  `drawDonghuaFighter = function (...) { ... _orig.apply(...) }`).
- Build: `python3 build.py` → `dist/The_Best_Arena_Fighter_Game_Ever.html` (one self-contained file),
  `dist/artifact.html` (same, Tailwind pinned for the Claude Artifact), `dist/site/index.html` (hosted site),
  `dist/site/version.json`, `dist/site/_headers`.
- Hosting: a **Cloudflare Worker** (`wrangler.jsonc`, `server/worker.js`) serves `dist/site` and runs the online room
  server + accounts. **Cloudflare Workers Builds deploys `main` automatically** (build `python3 build.py`, deploy
  `npx wrangler deploy`). Non-main branch "preview" builds fail (Durable Objects) and can be ignored.
- A copy of the game is also published as a Claude Artifact: https://claude.ai/artifact/8TXtUKioQAGxQ2YomHG5fY
  (publish `dist/artifact.html` to that URL). **Note:** artifacts may only load scripts from cdnjs / jsdelivr / unpkg
  with exact pinned versions — pin Three.js (e.g. `three@0.16x.x`) or bundle it into the build.
- Tailwind currently comes from `cdn.tailwindcss.com` (pinned `3.4.17` in the artifact build).

### Release workflow (owner rules)
- **Push to `main` only when the owner says "push".** Steps:
  1. bump `GAME_VERSION` in `js/00v-version.js` (when game code changed)
  2. `python3 build.py`
  3. `CHECK=1 node tools/gen-catalog.js` (if gacha / shop items changed: `node tools/gen-catalog.js`, which rewrites
     `server/catalog.js`, the server's price / prize lists)
  4. commit on `body-v2` as `tbafge <tbafge@users.noreply.github.com>`, push `body-v2`
  5. `git checkout main && git pull --ff-only && git merge --ff-only body-v2 && git push origin main && git checkout body-v2`
  6. publish `dist/artifact.html` to the live Artifact URL
- The in-game **version check** (`js/16b-version-check.js`) polls `/version.json` and shows a "New version · Reload"
  screen between fights; online rooms refuse players on a different `GAME_VERSION` (rollback needs identical code).

### Owner rules / preferences
- The owner is Argentine; the UI is **English + Spanish (rioplatense, "vos")**. Every new on-screen string needs an
  entry in `js/00-i18n.js` (`ES` dictionary or `ES_PATTERNS`); `tools/i18n-coverage.js` checks coverage.
- Explain changes plainly; **show images for any visual change**; art changes are approved before going live.
- Keep changes reversible behind switches (the 2D art already uses `ART_UPGRADE` flags in `js/12n-art-upgrade.js`).
- Art direction already decided and loved by the owner (carry it into 3D):
  - anime / donghua look, ink outlines, glowing class colours;
  - **taller proportions ("BODY V2")**: men ~5 heads (legs ×1.32, torso ×1.12, head ×0.836), women ~4.75 heads
    (legs ×1.3, torso ×1.08, head ×0.779), slightly slimmer;
  - **no hair "shine band" / angel-ring highlight** on hair (explicitly removed on request);
  - outlined, seamless hair silhouettes; soft inner hair lines, strong outer outline;
  - Mage is the owner's favourite class and is meant to feel powerful (map-wide Blink stays).
- Desktop only for now (`js/13f-device-gate.js` blocks phones / tablets); Xbox / PlayStation browsers allowed.

---

## 2. Architecture map

The game is split into layers. **Only the RENDER layer is in scope for replacement.**

| Layer | Files | Role |
|---|---|---|
| Determinism core | `00m-det-math`, `00s-sim-core`, `14y-sim-snapshot`, `14z-sim-wrap` | bit-exact maths, seeded RNG, checksum, snapshots |
| Data | `03-forge-data`, `04-arena-data` | classes, outfits, hair, perks, swatches, arena obstacles / boundaries |
| Simulation | `05-fighter`, `05b-teams`, `07-input` (records), `08*` (combat kit, classes, ultimates, throws, Z skills), `09*` (hit detection, damage), `10-ai-bot`, `11-physics-loop` (`updateGamePhysics`), `13d-shapes-land` (PvE sim), `13m-endless-boons` | **the game itself** — DO NOT CHANGE BEHAVIOUR |
| Netcode | `15-netplay` (rollback), `16-online` (WebRTC mesh + rooms), `16c-spectate`, `server/worker.js` | input exchange, rollback, spectators |
| Render (2D today) | `02-iso-projection`, `06-game-state-vfx` (shared effect arrays + helpers), `12*` (all drawing), parts of `14-main-loop` (draw call, graphics levels, perf overlay), callouts drawn on canvas | **to be replaced by Three.js** |
| UI / menus (DOM) | `index.html`, `css/style.css`, `13-forge-ui-lifecycle` (HUD, class card, rounds), `13b-menus`, `13c-combo-trials`, `13e-title`, `13g-profile`, `13h-shop`, `13i-gacha-items`, `13j-gacha-wheel`, `13k-online-setup`, `13l-presets`, `13n-ffa-hud` | stays DOM; some screens embed canvas portraits / turntables |
| Services | `16b-version-check`, `17-account`, `server/accounts.js`, `server/catalog.js` | version check, accounts, economy |
| i18n | `00-i18n` | display-time EN→ES translation of DOM + canvas text |

### The main loop (`js/14-main-loop.js`)
- `SIM_STEP_MS = 1000/60`. `_simSteps(now)` accumulates real time and runs whole sim steps:
  - offline: `updateGamePhysics()`; online: `netTick()`; spectating: `specTick()`;
  - offline max 8 steps per frame (beyond that the game slows), online up to 30 steps and never drops time (≤ 1 s);
  - background tab offline: no fast-forward (dt > 250 ms → one step).
- `gameLoop(now)` draws **once per animation frame in which the game advanced** (menus draw every frame):
  `renderArenaAndScene(ctx, W, H)` → `drawMenuPreviews()` → `drawPerfMeter(ctx)`.
- **Online + behind** (`_netBehind()`): drawing is skipped (but at least one picture every 200 ms).
- **Hidden tab online**: a Worker timer keeps calling `_simSteps` with no drawing (`netBackgroundTicker`).
- Graphics levels `GFX_LEVELS` HIGH / MEDIUM / LOW (supersample, outline copies, `fineDetail`), AUTO drops quality
  when < 48 fps for 2 s in fights; `G` cycles, `F3` shows the perf overlay (FPS, sim steps/s, CPU ms, online stats).

**3D migration hook:** replace the body of the draw step (`renderArenaAndScene` + `drawMenuPreviews`) with a Three.js
renderer; keep `_simSteps`, skip-draw, background ticker and the perf meter logic. The renderer should be callable
with "draw the current state" and nothing else.

---

## 3. The simulation contract (read carefully)

### World and units
- The floor is a 2D plane **(x, y)** in "world units" with height **z** (up). Fighters are points with a height:
  `f.x, f.y, f.z, f.vx, f.vy, f.vz, f.facing` (radians, 0 = +x). Arena radius ~750 units; the Shrine and City are
  rectangles (`arenaRectHalf()`), others use `getArenaRadiusAtAngle(angle)` (lobed / dodecagon shapes).
- A fighter is drawn ~170 units tall at the current scale (`drawDonghuaFighter(..., 1.35)` on screen).
- Collisions (arena walls, pillars, City cover boxes, line of sight) are **the sim's own maths** in `04-arena-data` /
  `11-physics-loop` (`pointInObstacle`, `segmentHitsRect`, wall splat). **The 3D scene must place its geometry to
  match these colliders exactly** (same positions / radii / rectangles), never the other way around.

### Fixed step and frames
- Everything is counted in **frames at 60 Hz** (`stateTimer`, `stateDuration`, cooldowns, i-frames…). Attack speed
  scales a few states' clocks (§5). Never convert sim timings to seconds or to `requestAnimationFrame` time.

### Determinism rules (rollback depends on them)
- `simRand()` (Mulberry32, seeded per match by `seedMatch()`) for anything that changes what happens.
- `fxRand()` (= `Math.random`) for visuals only. **The renderer must only use `fxRand` / `Math.random`.**
- `withDetMath(fn)` (`00m`) swaps bit-exact `sin / cos / atan2 / hypot / …` into `Math` **only while the sim runs**
  (`14z` wraps `updateGamePhysics`, `startMatch`, `resetRoundState`, `startPveStage`). Rendering runs with native
  Math (faster). **Three.js runs outside the sim, so it is unaffected** — but never call sim functions from render.
- `simOnce(key, fn)`: real-world side effects (coin payouts, saves) happen once even if rollback re-simulates.
- `simReplaying` is `true` while rollback re-simulates past frames; **sounds are muted** then (`sfx.play` wrapper in
  `14y`). Any new visual "event" triggered from inside the sim must be safe to replay (see §4).
- **State registry:** `SIM_STATE` (`00s`) lists the roots hashed by `simChecksum()` (FNV-1a over exact float bits).
  `SIM_HASH_SKIP` excludes static / purely visual fighter fields (`config`, `classObj`, `perkObj`, `gender`, `name`,
  `blinkTimer`, `muzzleOff`, `lastTracer`, `visIso`, `trailPts`, `trailTick`, `seraphTick`, `warTick`).
- **Snapshots** (`14y`): `SIM_GLOBALS` (gameState, gameMode, currentArena, is2v2, isFFA, aiDifficulty, round
  number / timer, countdown, hitStopFrames, roundOverFrames, matchStats, roundStats, ultCutIn, pveStage / Wave / Run,
  fighters list, RNG, frame…) and `SIM_ARRAYS` restored in place: `projectiles`, `groundAoEs`, `healingFields`,
  `ultWaves`, `fanTrails`, **and also** `particles`, `shockwaves`, `callouts` (visual arrays are snapshotted so a
  rollback doesn't leave ghost effects, but they are **not** checksummed). Fighters are snapshotted field by field.

### What the renderer reads (the "render API" the 3D version must consume)
Per frame, read-only:
- `gameState` (`MENU`, `FORGE`, `COUNTDOWN`, `PLAYING`, `ROUND_OVER`, `MATCH_OVER`), `gameMode` (`AI`, `TRAINING`,
  `PVE`), `currentArena`, `arenaTime[arena]` (`DAY` / `NIGHT`), `is2v2`, `isFFA`, `localSlot`, `uiScreen`.
- `fighters[]` (2 in 1v1, 4 in 2v2 / FFA; PvE: you + "shape" enemies with `isShape`, `shapeKind`, `big`, `popT`,
  `dropDelay`) — for each: position, `facing`, `state`, `stateTimer`, `stateDuration`, `rig` (§6), `activeSlash`
  (arc, radius, dir, life, heavy, classId, step; visual swing data), `afterimages[]`, `hp / maxHp`, `shieldHp`,
  `spirit` (ult meter 0–100), `iframeTimer`, `hitStop`, `stunTimer`, team / target, `config` (look: outfit, hair,
  colours, weapon skin, gacha cosmetics), `classObj`, class-specific visual flags (e.g. `ultMageTimer`,
  `mageBlastFrame`, `heldByOrbChase`, `boundByMageSigil`, `heldByGunfire`, `reaperFloat`, `shieldTimer`, `zCarry`).
- Effect arrays: `projectiles` (kinds below), `particles`, `shockwaves`, `callouts`, `groundAoEs`, `healingFields`,
  `ultWaves`, `fanTrails`, `ultCutIn` (ultimate banner), `camera.shake`, `hitStopFrames`.
- HUD state is read by DOM code (`updateCombatHud`, `updateFfaHud`).

### Important quirk: the pose rig is updated inside the sim
- `f.rig` (20 joint values, §6) is smoothed **every sim step** by `updateSmoothRigKinematics(f, pose)` (via
  `ultRigUpdate` in `11-physics-loop`), so it is part of the snapshot and the checksum.
- **No gameplay code reads `f.rig`** (verified: only `12*` drawing and menu previews do).
- For 3D you may (a) keep it as is and drive the 3D skeleton from `f.rig` (simplest, guaranteed identical poses), or
  (b) move rig smoothing out of the sim into the renderer and add `rig` to `SIM_HASH_SKIP` / snapshots — lighter for
  rollback re-simulation, but **must be done in one release for every player** (changes the checksum) and needs the
  determinism + rollback tests green. Recommended: start with (a); consider (b) only for performance.
- Similarly the Gunner's `muzzleOff` is **captured by the renderer** and used for tracer *visuals* (skipped in the
  hash). In 3D, compute the muzzle position from the 3D weapon and write only that visual field.

---

## 4. Multiplayer (rollback) — what the renderer must respect

- **Model:** every computer runs the full match; only **input records** travel (GGPO-style rollback).
  `js/15-netplay.js`: `NET_MAX_PREDICTION = 12` frames, `NET_CHECK_EVERY = 30` (checksum exchange),
  `NET_SNAPSHOTS = 24`, `NET_MAX_RESEND = 24`, input delay from ping `netAutoDelay(rtt)` = 1–5 frames.
- **Input record** (`js/07-input.js`) per slot per frame: `move` (WASD bits), `ax, ay` (aim point on the floor, int),
  `held` (Q / LMB / RMB), `press` bits in this fixed order: `ATTACK, GUARD, SPECIAL, HEAVY_LAUNCH, COMBO_BREAK, THROW,
  ULTIMATE, DASH, JUMP, SKILL2` + a direction-tap bit. Wire format `[move, ax, ay, held, press]`.
- **Aim is a point on the floor** (Mage meteors / Blink, Cleric AoEs, Smite, Thorn Lash Swing target the cursor). The
  3D renderer must keep a correct **screen → floor (x, y) unprojection** (today `fromIsoFloor`), exactly matching what
  the player sees, or aiming breaks. With a perspective camera, raycast to the floor plane z = 0.
- **Transport:** WebRTC data channels in a full mesh (up to 4 players), signalling + rooms via the Worker's Durable
  Object (`server/worker.js`, 5-character room codes, host settings, seats + spectators). TURN via Cloudflare /
  Metered when configured. Spectators get a 1 s delayed input feed through the room server and run the sim locally
  (`js/16c-spectate.js`).
- **Rendering implications:**
  - A drawn frame may show predicted state that a rollback later corrects (positions can "snap"). Any smoothing /
    interpolation must be **visual only** (separate render-side position caches), never written back.
  - Effects spawned inside the sim during a re-simulation are restored by snapshots — do not create **one-shot 3D
    objects directly from sim code** (they would duplicate on replay). Instead, derive 3D effects from the sim's
    effect arrays each frame (create when an entry appears, update, dispose when it disappears) or check
    `simReplaying` like `sfx.play` does.
  - Keep draw cost low and skippable; the sim + rollback re-simulation is the priority on slow machines.
- Online tests: `npx wrangler dev --port 8787` (after `python3 build.py`), then `node tools/online-e2e-test.js
  1v1|2v2|2v2bots|ffa [seconds]`, `tools/online-solo-test.js`, `tools/online-spectate-test.js`,
  `tools/online-setup-test.js`. (The e2e test stubs `renderArenaAndScene` to nothing — the sim must not depend on it.)

---

## 5. Gameplay reference (unchanged by the 3D work, but the visuals must express it)

### Classes (stats: HP = 2000 × hpMult + perk; percentages vs base)
| Class | Weapon | HP | Power | Atk Spd | Speed | Reach | Ult charge | Q | Z | R (ultimate) |
|---|---|---|---|---|---|---|---|---|---|---|
| Kensei | katana | 2000 | — | +16% | +6% | 118 | — | Flash Step (dash slash → Chase) 5s | Iaido Stance (counter → launch) 8s | Phantom Crossing (immune dash, stun, back-dash, launch) |
| Onmyo | floating orb | 1900 | −4% | — | +2% | 150 | −5% | Stun Orb (homing, 1.25s stun) 12s | Shikigami Familiar (paper fox, echoes basics) 15s | Spirit Vortex (3s stun wave, recast) |
| Titan | zanbato | 2300 | +14% | −24% | −8% | 132 | −35% | Iron Will (30% HP shield 8s) 16s | Earthbreaker Charge (invulnerable carry → wall splat) 9s | Titan's Rebirth (heal 35% + regen, 60% shield) |
| Miko | war hammer | 2200 | +10% | −16% | −4% | 128 | −5% | Lift Slam (→ Chase) 10s | Hammer Toss (throws the real hammer, boomerang, shield = damage) 10s | Triple Quake (3 slams, unstaggerable) |
| Mage | staff | 1800 | +2% | +4% | — | 235 | — | Blink (map-wide teleport) 6s | Gravity (nearest to cursor: dmg + slow, recast) 16s | Astral Ascension (knockback + 8s buff, auto-aim) |
| Cleric | wand | 1900 | −2% | −4% | — | 220 | −35% | Prayer Circle (hold: heal ring) | Smite (light pillar, blind) 9s | Divine Judgment (wave + sanctuary heal + ally revive) |
| Whipper | thorn whip | 1900 | — | +8% | +4% | 150 | −10% | Serpent Pull 8s | Thorn Lash Swing (swing to a spot) 7s | Serpent's Embrace (homing pull + flurry) |
| Gunner | rune pistol | 1800 | −2% | +12% | — | 300 | +3% | Repulsor (push away) 3s | Ricochet Shot (bounces 6×, homing, ≤3 hits) 8s | Cataclysm Round (huge explosive shot) |
| Reaper | scythe | 2100 | +4% | −8% | — | 140 | −10% | Reaper's Step (teleport behind → Chase) 10s | Soul Siphon (2s drain tether) 12s | Harvest Moon (7s ranged scythe waves, floats) |
| Fan | war fan | 1840 | −3% | +20% | +4% | 150 | +5% | Whirlwind (knockback circle) 5s | Mirror Dance (mirror image, +33% on all damage 4s) 11s | Gale Scar (line throw + trail; recast = Gale Vortex pull) |

Source of truth: `CLASSES` (`03-forge-data`), `CLASS_Q` (`13-forge-ui-lifecycle`), `Z_INFO` (`08g-z-skills`),
`ULT_INFO` (`08c-ultimates`). Perks: Vanguard +200 HP, Asura Fury +15% damage, Gale Step +14% speed.

### Combat system (frames at 60 Hz)
- **4-hit LMB chain:** ATTACK1 (dur 20, hit 4–12, 38 dmg), ATTACK2 (21, 4–13, 46), ATTACK3 (23, 5–14, 58), ATTACK4
  (34, 5–16, 82, knocks away, ends combo). Next swing allowed at 8 / 8 / 9 frames; early clicks are buffered.
- **Attack speed:** ATTACK1–4 and HEAVY_LAUNCH run on a scaled clock (`ATK_CLOCK_STATES`, `f.atkAcc`): whole-frame
  steps of 0/1/2 per real frame → animations play faster / slower per class.
- **Launch:** LMB ×3 → RMB (or E) = HEAVY_LAUNCH (dur 30, Cleric 36; hit 6–18 / Cleric 15–25; 92 dmg) → enemy
  LAUNCHED, Chase window 58 frames.
- **Chase** (Space): CHASE_LEAP to the airborne enemy (ranged classes hold them remotely: orb hold, Mage sigil,
  gunfire hold). **Air combo:** RMB ×3 (AIR_ATTACK1–3: 34 / 42 / 52) → LMB AIR_FINISHER (96). **Dunk** (LMB during
  Chase): DUNK_SLAM 98, "Just Dunk" sweet spot 145, DUNK_DIVE / DUNK_LAND / victim DUNK_VICTIM_DIVE → DUNK_CRATER.
- **Guard** (RMB hold): chip 12; **parry** = first 11 frames of GUARD (hit-stop 18, PARRY_SUCCESS).
- **Dash** (Shift): 18 i-frames, 48-frame cooldown. **Throw** (C): startup 7, total 34, reach 95, 70 dmg.
- **Wall splat:** LAUNCHED into a wall faster than 9.5 → WALL_SPLAT (45 dmg, 38 frames, 16-frame counter window,
  Space = wall counter). GROUND_BOUNCE, HITSTUN, KO.
- **Combo Break** (X): 12 s cooldown, 40 i-frames. Wake-up i-frames 40.
- **Hit-stop:** per fighter (`f.hitStop`, `hitStopOn(frames, [a, b])`); only the two fighters in a hit freeze;
  `hitStopFrames` is the global freeze for the ultimate flash / KO. Projectiles / effects owned by a frozen fighter
  pause too. Screen shake = `camera.shake` (visual).
- **Ultimate meter** `spirit` 0–100: gains ×`ULT_GAIN_RATE` (≈0.283) × class `ultCharge`: +12 base per hit landed,
  +8 per hit taken, +28 per parry, +0.85 every 2 s passive. Ultimate banner = `ultCutIn`.
- **States** (drive animations): IDLE, MOVE, DASH, ATTACK1–4, HEAVY_LAUNCH, CHASE_LEAP, AIR_ATTACK1–3, AIR_FINISHER,
  DUNK_SLAM, DUNK_DIVE, DUNK_LAND, DUNK_VICTIM_DIVE, DUNK_CRATER, GUARD, PARRY_SUCCESS, HITSTUN, LAUNCHED, WALL_SPLAT,
  GROUND_BOUNCE, KO, THROW, SPECIAL_DASH, SPECIAL_ORB, SPECIAL_SLAM, SPECIAL_WHIP_PULL, SPECIAL_REPULSE,
  SPECIAL_REAP, SPECIAL_FANSPIN, ULT_* (KENSEI_DASH / TURN / BACK / FINISH, ONMYO, TITAN, MIKO, MAGE, GUNNER,
  WHIP_THROW / HOOK / FLURRY, CLERIC, REAPER, FAN), ZSK_* (IAIDO, IAIDO_CUT, CAST, CHARGE, THROW, SWING, SHOT, HOP),
  SHAPE_ATK (PvE enemies). Ultimate and Z states map onto base poses via `ultPoseInfo` / `zPoseInfo`.

### Projectile / effect kinds the 3D renderer must draw
- `projectiles[].kind`: default orb (Onmyo stun orb, homing), `tracer` (gunshots, visual), `repulse`, `pillar`
  (Gunner launch), `ultshell` (Cataclysm), `reaperBolt` (scythe waves), `fanUlt` (Gale Scar fan), `fanVortex`, and Z
  kinds `shiki` (paper fox), `mirror`, `hammer` (the real held hammer, spinning — hide it in the hand meanwhile),
  `smite` (warning ring → light pillar), `gravity` (crushing well + pressure rings + "CRUSHED"), `siphon` (tether),
  `ricochet` (big bouncing bullet with trail).
- `groundAoEs` (Mage meteors, Cleric holy AoEs: warning circle → impact), `healingFields` (Cleric), `ultWaves`
  (expanding waves), `fanTrails` (Gale Scar trail), `shockwaves`, `particles` (sparks, petals, motes, gacha spark
  styles via `p.kind`), `callouts` (floating combat text like "SKY LAUNCH!", only shown when about you —
  `calloutIsMine`), `afterimages` (dash ghosts; Mirror Dance's mirror image is drawn as a ghost of the owner).

### Modes and rules
- **Rounds:** 3-2-1 countdown, 99 s, first to 2 round wins. **Time-out:** most damage dealt this round wins (damage
  the other team took, shields included); exact tie → higher % HP. FFA: last one standing; time-out among fighters
  still standing.
- **Training** (dummy with infinite HP + **Combo Trials**, 6 per class: 1–3 common, 4 = Q, 5 = Z, 6 = R).
- **Battle vs bots:** 1v1 / 2v2 / **FFA** (4 fighters, each its own team: `isFFA`, team = slot; FFA HUD with four
  coloured panels, seat colours `#38bdf8 #fb7185 #a3e635 #fbbf24` also used for rings / name tags).
- **Battle Multiplayer:** online rooms 1v1 / 2v2 / FFA, empty seats can take bots, spectators, host moves people.
- **Shapes Land (PvE):** 5 stages × 3 waves of cubes / circles / big shapes + **Endless** (one wave per round, pick 1 of
  3 stacking **boons** after each round: Sharpened Edge, Vitality, Swift Feet, Quick Hands, Spirit Well, Focus, Iron
  Skin, Lifesteal, Second Wind; rare Golden Triangle).
- Coins: Shapes Land payouts, battles 30 win / 15 loss.

### Controls
WASD move · mouse aim (floor reticle) · LMB attack · RMB guard (hold) / launch after LMB ×3 · E launch · Space
jump / Chase · Shift dash · C throw · X combo break · Q / Z skills · R ultimate · G graphics · F3 perf · [ ] trials.

---

## 6. What the current 2D renderer draws (everything here needs a 3D equivalent)

### Camera
- Projection (`02-iso-projection.js`): `isoX = (x − y)·cos30°`, `isoY = (x + y)·sin30° − z·0.85` → an **isometric
  view** (camera azimuth 45°, elevation ≈ 35.26°) with **height compressed to 85%** of true isometric.
  To match it exactly in Three.js: an orthographic camera at azimuth 45°, elevation 35.264° (`atan(1/√2)`), world
  mapping `three.x = x, three.z = y, three.y = z × 0.85` (or scale the height in the camera matrix). The owner has
  seen and liked a 3D isometric mock-up; a slightly lower / perspective camera is possible if approved.
- Framing (`renderArenaAndScene`): follows the mid-point of all standing fighters, zoom `clamp(0.66, 1.18,
  680 / max(380, separation + 240))`, smoothed ×0.12 per frame; PvE follows you + shapes within 430; menus use a
  slow cinematic drift or `menuPreviewCamera`; `camera.shake` adds shake.
- Depth sorting by `x + y` (the 3D depth buffer replaces this).

### Fighters
- `drawDonghuaFighter(ctx, f, x, y, scale, isGhost)` → `drawDonghuaFighterRaw`: a **2D puppet** built from layered
  parts: legs (`12b`), coat tails (`12a`), torso + outfits (`12c`, `12o`, `12p`, `12zd`), arms + weapons (`12d`),
  head / face (`12e`, faces V2/V3 `12r`, `12zc`), hair (`12f`, hair V2 `12fb`), body V2 proportions (`12n`,
  `12zb`), drawn on a supersampled scratch canvas then outlined (ink outline copies).
- **Rig joints** (`f.rig`, radians unless noted): `bobY`, `hipSwayX`, `pelvisTilt`, `spineLean`, `chestTwist`,
  `chestBreath`, `headPitch`, `headTilt`, `legL_hip / knee / ankle`, `legR_hip / knee / ankle`,
  `armBack_shoulder / elbow`, `armFront_shoulder / elbow`, `wristAngle`, `coatFlare`. Target poses per state live in
  `js/12-rig-kinematics.js` (`updateSmoothRigKinematics`), smoothed toward targets each step. "Front" arm holds the
  weapon; `renderFlip` / `facing` choose the side. A 3D skeleton can map these joints 1:1.
- **Customisation (`fighterConfigs[i]`, saved per player):** `name, gender (MALE / FEMALE), classId, outfitId,
  weaponSkin, hairId, perkId, trailId, sparkId, titleId, poseId` + 10 colour slots `skinColor, eyeColor, hairColor,
  outfitColor, underShirtColor, secondaryColor, legwearColor, footwearColor, trimColor, glowColor` (palettes in
  `SWATCHES`). **Every outfit / hair / weapon must recolour from these slots.**
- **Outfits (14 per gender; 12–13 are gacha):**
  - Male: Urban Techwear, Shirtless Brawler, Academy Unbuttoned, Immortal Hanfu Robe, Shinobi Shozoku, Sovereign Silk
    Haori, Executive Tailored Suit, Asura Monk Garb, Lamellar War General, Jianghu Wanderer, Imperial Officer
    Greatcoat, Kung-Fu Tang Vest, *Storm Fist*, *Abyssal Dragon Sovereign* (bare arms with a dragon tattoo, violet
    line aura with sparkles, spectral dragon).
  - Female: Street Crop Jacket, Academy Uniform, Modern Club Qipao, Astral Valkyrie, Kunoichi Battle Suit, Shrine
    Maiden Haori, Classic Maid, Gothic Rose Corset, Phoenix Battle Armor, Celestial Ruqun, Officer Greatcoat, Kung-Fu
    Tang Top, *Seraph's Grace*, *Starfall Oracle* (moon + orbiting stars behind her).
- **Hairstyles (10 per gender):** Male: Shaggy Wolf-Cut, High Warrior Tail, Wuxia Half-Up Crown, Layered Curtain
  Fade, Long Sovereign Mane, Samurai Topknot Bun, Two-Block Undercut, Tousled Street Flow, Slicked Protagonist Flow
  (with spring-physics low ponytail), Modern Mullet Wolf-Fade. Female: Layered Hime Cut, High Ribbon Ponytail, Curled
  Drill Twin-Tails, Sleek Bob & Side-Clip, Empress Waist-Silk, Double Odango Buns, Braided Side-Tail, Windswept
  Goddess Curls, Celestial Fairy Loops, Asymmetric Cyber-Pixie. Hair sways (`hairSway`, spring physics).
- **Weapons (4 looks per class; the 4th is the gacha weapon):** Kensei: Spirit Steel, Crimson Lacquer, Jade
  Imperial, *Heavenfall Edge* · Titan: Rune Zanbato, Obsidian Cleaver, Runebone Greatsword, *Worldbreaker* · Onmyo:
  Spirit Orb, Lotus Orb, Caged Star, *Eclipse Sigil Orb* · Miko: Shrine Hammer, Bronze Lion, Crystal Shard, *Thunder
  God Mallet* · Mage: Astral Crescent, Dragon Pearl, Moon Chimes, *Stormrend Staff* · Cleric: Winged Halo, Sun Disc,
  Sakura Branch, *Seraph Sunwand* · Whipper: Thorn Whip, Coin Chain, Bone Spine, *Dragon Lash* (segmented whip that
  uncoils on attacks) · Gunner: Rune Pistol, Ornate Flintlock, White Tech, *Nova Revolver* · Reaper: Soul Scythe,
  Bone Reaper, Crescent Moon, *Abyss Harvester* · Fan: Sakura Tessen, Iron War Fan, Phoenix Plume, *Celestial Crane
  Fan* (fan opens / closes). Gacha weapons glow in `glowColor`.
- **Gacha cosmetic effects:** dash trails, hit-spark styles, titles (name plates), **idle poses** (male: Shoulder
  Rest, Easy Stance, At Ease; female: Heel Pop, Weapon Cradle, Toe Point — with per-weapon handling such as the fan
  closed, gun / whip hanging, orb floating on the palm).
- **Per-fighter overlays:** floor ring (team / seat colour), 2v2 / FFA name + HP bar above the head, target arrow,
  Chase-ready reticle on launched enemies, shields (Titan golden shield bubble), stun / hold effects, i-frame shimmer,
  KO fall.

### Arenas (day + night each; `arenaTime[arena]`)
- **Celestial Shrine** (`SHRINE`, rectangle 800 × 620 half-size): stone courtyard, moat with koi / lilies, torii
  pillars with blue lamps, stone lanterns (TORO), censer, sakura petals.
- **Spirit Grove** (`FOREST`, lobed circle): grass, river with banks / reeds, runestones, mushrooms, trees, roots.
- **Sunset Tide Cove** (`BEACH`, sandbar): palms, rowboat, tiki torches, sea.
- **Neon Crossing** (`CITY`, rectangle): street, crates and barriers as **cover that blocks line of sight and
  projectiles** (`projectileInCover`), cones, bollards, hydrants, lamps.
- **Wastelands** (`WASTELAND`, dust bowl): car wreck, oil drums, broken pillar, tire stack.
- **Shapes Land** (`SHAPES`, dodecagon, PvE only): pastel floor, pyramids / cylinders / cones, falling shapes.
- Obstacle data (`04-arena-data.js`): each `{x, y, radius | w, d, rect, kind}` — the 3D props must sit exactly on
  these colliders. Day / night lighting grades, night skies, vignette: `12k-day-night.js`.

### HUD and UI
- HUD is **DOM** (`index.html` `#combatHud`): HP bars (delayed-damage, shield), round pips, timer, scoreboard,
  Q / Z / X / R chips, hit-chain + damage counter, 2v2 mini bars, FFA four-panel HUD (`13n`), centre banners,
  victory modal with match stats. It can stay DOM over the 3D canvas.
- Canvas-drawn bits today that need a 3D / DOM home: callouts (floating text), ultimate cut-in banner, perf overlay,
  team markers.
- Menus that render fighters into canvases: Customize (360° turntable `turntableDummy`, class card), match setup
  portraits, preset portraits, shop thumbnails, gacha wheel preview, arena preview cards. In 3D these become
  render-to-texture views of the same character models.

### Performance history
- The 2D renderer is CPU-heavy (supersampling + outline copies + procedural drawing). Graphics levels exist because
  of an "8 fps on a laptop" report. LOW = no fine detail; per-fighter cost ~36 ms HIGH vs ~14 ms LOW in headless
  software tests. 3D should be **much** faster: instancing, baked outlines (inverted-hull or post-process), LOD,
  pooled effect objects, no per-frame allocation.

---

## 7. Recommended migration plan

**Phase 0: seam.** Introduce a renderer interface: `Renderer.drawFrame(stateView)` called where
`renderArenaAndScene` is called today; `stateView` reads the globals listed in §3 (no copies needed). Keep the 2D
renderer as a fallback behind a switch (e.g. `RENDER_3D` flag + `?r=2d` URL option) during the whole migration.

**Phase 1: camera + arena parity.** Three.js scene with the isometric camera matching §6 exactly, floor and
boundaries for all 6 arenas, obstacles placed on the colliders, day / night lighting. Validate: a mouse click
unprojects to the same floor point as the 2D version (aiming), and fighters (placeholders) stand where the 2D ones
stand. Acceptance: side-by-side screenshots line up.

**Phase 2: fighters.** A rigged anime character (male + female base meshes with BODY V2 proportions), skeleton
driven by `f.rig` (1:1 joint mapping) plus state-based secondary motion (hair / coat / ponytail physics, render-side
only). Ink outline + cel shading. Facing, afterimages, i-frame shimmer, hit-stop freeze (state is already frozen by
the sim), KO fall, shapes (PvE).

**Phase 3: weapons + combat VFX.** All 10 weapons (4 looks each, recolourable), weapon trails driven by
`activeSlash`, every projectile / AoE / wave / particle kind from §5, shockwaves, screen shake, hit sparks (incl.
gacha spark styles), callouts (DOM or sprites), ultimate cut-ins.

**Phase 4: customisation.** 14 outfits × 2 genders, 10 hairstyles × 2, faces, 10 colour slots, gacha outfits'
special effects (auras, dragon, moon / stars, wings…), titles, idle poses. Customize turntable + all portrait views
via render-to-texture.

**Phase 5: polish + performance.** Graphics levels mapped to 3D settings (shadows, post-processing, particle counts,
resolution scale), AUTO quality drop kept, 60 fps target on a mid laptop (the owner's: i5 13th gen + RTX 4050), the
F3 overlay extended with GPU / draw-call counts.

**At every phase:** `twin-sim-test`, `rollback-test`, `ult-test`, `z-skill-test`, `z-trials-test` pass; the online
e2e test passes; online play between two computers shows 0 desyncs; screenshots go to the owner for approval.

### Pitfalls to avoid
- Writing render-side values into fighters / projectiles / globals (breaks checksums) — keep a separate render-state
  map keyed by fighter slot / projectile identity.
- Creating Three.js objects from inside sim code (duplicates during rollback re-simulation).
- Using `simRand()` for visual variety (desyncs) — use `fxRand()`.
- Relying on `requestAnimationFrame` time for gameplay-visible timings — sim frames are the clock.
- Letting the 3D scene's colliders differ from `04-arena-data` (players would see walls where none are).
- Forgetting the aim unprojection (cursor → floor point) when the camera changes.
- Heavy shader compilation or texture uploads mid-match (warm everything up at match start; online, a long hitch
  stalls the other players).
- Allocations per frame (GC pauses cause rollback-visible stutters).

---

## 8. Data, accounts and economy (unchanged, for context)

- **Local storage keys:** `afge_fighters` (profile: your fighter + 3 bot designs + up to 8 presets), `afge_coins`,
  `afge_owned` (shop + gacha items), `afge_gacha` (pity / totals), `afge_pve` (stage clears), `afge_trials` +
  `afge_trials_v`, `afge_lang`, `afge_gfx`, `afge_token` (account login), `afge_imported`.
- **Accounts** (`server/accounts.js`, SQLite Durable Object): name + PIN login, progress on the server, admin PIN
  reset (`ADMIN_TOKEN` secret), economy endpoints `/api/account|shop|gacha|pay|admin/*`. Prices / prize pools are
  checked server-side from `server/catalog.js` (generated by `tools/gen-catalog.js`).
- **Shop:** 46 items (outfits 150 / 300, hair 50 / 100, weapon styles 150). **Gacha:** two wheels (OUTFIT and
  WEAPON), 15 coins a draw, pity 60, prizes: outfit / weapon of your choice, effects, titles, idle poses; duplicates
  refund. Gacha items are for your fighter only (never bots).

---

## 9. Tests and tools (`tools/`, Node + Playwright Chromium)

- Determinism / netcode: `twin-sim-test.js [frames] [scenarios]`, `rollback-test.js`, `netplay-test.js`,
  `online-e2e-test.js`, `online-solo-test.js`, `online-spectate-test.js`, `online-setup-test.js`.
- Gameplay: `ult-test.js [CLASS]`, `z-skill-test.js [CLASS]`, `z-trials-test.js`, `combo-trials-test.js`,
  `throw-test.js`, `ko-test.js`, `hitstop-2v2-test.js`, `shapes-endless-test.js`, `clock-test.js`, `ai-test.js`,
  `class-tournament.js` (bot round-robin; bots ≠ humans, use only as a sanity check).
- Visual / perf: `arena-shots.js`, `fighter-pixels.js`, `male-sheet.js` / `female-sheet.js`, `hair-sheet.js`,
  `outfit-v2-sheet.js`, `weapons-shot.js`, `gacha-weapons-sheet.js`, `pose-sheet.js`, `perf-profile.js`,
  `arena-perf.js`, `hud-shots.js`. Output in `tools/out/` (git-ignored).
- i18n: `i18n-coverage.js` (must report 0 misses), `i18n-toggle-test.js`.
- Screenshots of DOM screens need Tailwind available locally (the CDN may be blocked in test sandboxes; route
  `cdn.tailwindcss.com` to a local copy of `tailwindcss@3.4.17`'s browser build).
- WebGL in headless Chromium works with SwiftShader (`--use-gl=angle --use-angle=swiftshader`); expect it to be slow —
  compare ratios, not absolute times.

---

## 10. Where to look for more

- `PROJECT_NOTES.md` — the history of every feature (section "Current state" first), working agreements, code map.
- `ONLINE_PLAN.md` — netcode design, determinism work, tuning results, transport, accounts design.
- `js/` file headers — every file starts with a comment block describing its job.
