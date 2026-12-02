# The Best Arena Fighter Game Ever: project notes

Handoff notes so any new session (or person) can pick up the work. Read this first.

> **START HERE.** The section "Current state (v1.14)" below is up to date (Nov 2026). Everything after it is the
> history of how the game got here; where an older section disagrees, the current-state section wins.

## Current state (v1.14) — read this first

### Two projects
1. **Web game (this repo, `tbafge/arena-fighter`)** — the browser game, live. Built and maintained from cloud
   Claude Code sessions.
2. **Roblox version (`tbafge/arena-fighter-roblox`, private)** — the long-term MAIN game (owner's decision). Plan:
   **PORTING_PLAN.md** (all decisions, architecture, week-by-week milestones). Worked on from the owner's Windows PC:
   Claude desktop app (Code tab) + Roblox Studio's built-in MCP server (`.mcp.json` in that repo) + Rojo 7.7.1 via
   Rokit. Status: Week 0 done (connector verified, Rojo synced, group **Arena Fighter Studio** + "Tester" role,
   experience **Arena Clash** published private with Lobby / Match / Training / Shapes Land places, IDs in
   `src/shared/PlaceIds.luau`). Training is its own place (owner's decision). Week 1 done (deterministic sim +
   shared melee kit + tests, playable Training: Kensei vs dummy, trials 1-3; see PORTING_PLAN.md status). Week 2 done
   (rollback netcode relayed + refereed by the server, online 1v1 in the Match place, 0 desyncs at 246 ms). Week 3
   done (the six classes' Q / Z / R + trials 4-6, lock-on auto-aim, gamepad + touch controls, 115 tests; Mage ranges
   +40% on Roblox only, owner's call). Week 4 code done (rounds, bots, 1v1 / 2v2 / FFA match place, saved profiles,
   lobby with queue pads + class picker + leaderboard, Celestial Shrine day / night; 150 tests); its live test
   (friends queue lobby -> match -> lobby) needs the published places. Week 5 done (sounds not uploaded yet).
   Phase 1 code done (leaver -> bot, settings panel, low-detail mode); phase 3: all 10 classes playable (185
   tests). Waiting on the owner: publish + API access, live test, sounds upload, controller check. Roadmap and
   details: PORTING_PLAN.md status + "After week 5: roadmap".
   - Shared numbers: `node tools/gen-roblox-data.js [outDir]` (after `python3 build.py`) writes `ClassData.luau` +
     `FrameData.luau` from this game's data into `roblox/generated/` (or the Roblox repo's `src/shared`).
     `CHECK=1` = verify only. A few frame numbers are copied by hand inside the tool (see its comments).

### Release / push workflow (owner rules)
- Work on branch **`body-v2`**; `main` = live (Cloudflare Workers Builds deploys `main` automatically).
- **Push to main only when the owner says "push".** Steps:
  1. bump `GAME_VERSION` in `js/00v-version.js` (only when game code changed)
  2. `python3 build.py`
  3. `CHECK=1 node tools/gen-catalog.js` (if gacha/shop items changed: `node tools/gen-catalog.js`)
  4. commit on `body-v2` as `tbafge <tbafge@users.noreply.github.com>`, push `body-v2`
  5. `git checkout main && git pull --ff-only && git merge --ff-only body-v2 && git push origin main && git checkout body-v2`
  6. publish `dist/artifact.html` to the live Artifact (URL below) with the Artifact tool (pass its `url`)
- Cloudflare also builds non-main branches as *previews* (`wrangler preview`); those fail because of the Durable
  Objects and can be ignored (owner may switch off non-production branch builds in the Cloudflare dashboard).
- The in-game version check (`js/16b-version-check.js`) shows "New version" and reloads to the newest page.
- Owner speaks Spanish (Argentina); the UI has EN/ES. Every new UI string needs an ES entry in `js/00-i18n.js`
  (rioplatense "vos"). Explain changes plainly; show images for visual work.

### Game overview (v1.14)
- **10 classes**, each with **Q** (signature skill), **Z** (second skill, v1.13) and **R** (ultimate):
  | Class | HP | Power | Atk Spd | Speed | Reach | Ult charge | Q | Z | R |
  |---|---|---|---|---|---|---|---|---|---|
  | Kensei | 2000 | — | +16% | +6% | 118 | — | Flash Step 5s | Iaido Stance 8s | Phantom Crossing |
  | Onmyo | 1900 | −4% | — | +2% | 150 | −5% | Stun Orb 12s | Shikigami Familiar 15s | Spirit Vortex |
  | Titan | 2300 | +14% | −24% | −8% | 132 | −35% | Iron Will 16s | Earthbreaker Charge 9s | Titan's Rebirth |
  | Miko | 2200 | +10% | −16% | −4% | 128 | −5% | Lift Slam 10s | Hammer Toss 10s | Triple Quake |
  | Mage | 1800 | +2% | +4% | — | 235 | — | Blink (map-wide) 6s | Gravity + recast 16s | Astral Ascension |
  | Cleric | 1900 | −2% | −4% | — | 220 | −35% | Prayer Circle | Smite 9s | Divine Judgment |
  | Whipper | 1900 | — | +8% | +4% | 150 | −10% | Serpent Pull 8s | Thorn Lash Swing 7s | Serpent's Embrace |
  | Gunner | 1800 | −2% | +12% | — | 300 | +3% | Repulsor 3s | Ricochet Shot 8s | Cataclysm Round |
  | Reaper | 2100 | +4% | −8% | — | 140 | −10% | Reaper's Step 10s | Soul Siphon 12s | Harvest Moon |
  | Fan | 1840 | −3% | +20% | +4% | 150 | +5% | Whirlwind 5s | Mirror Dance 11s | Gale Scar (+ Gale Vortex recast) |
  Source of truth: `CLASSES` in `js/03-forge-data.js` (hpMult, speedMult, dmgMult, atkSpeed, ultCharge, range),
  `CLASS_Q` (js/13), `Z_INFO` (js/08g-z-skills.js), `ULT_INFO` (js/08c). Class card in Customize shows all stats with
  a "?" help button. Perks: Vanguard +200 HP, Asura Fury +15% dmg, Gale Step +14% speed.
- **Attack speed** (v1.11): basic swings run on a scaled clock (`ATK_CLOCK_STATES`, `f.atkAcc` in js/11); early
  LMB presses are buffered and fire at `ATK_CHAIN_AT` (8/8/9 frames).
- **Ult charge** per class: `ultChargeOf(f)` multiplies all meter gain.
- **Modes:** Training (dummy + Combo Trials, 6 per class: 1-3 common, 4 = Q, 5 = Z, 6 = R; saved clears migrated
  v2), Battle vs bots (1v1 / 2v2 / **FFA**), Battle Multiplayer (online rooms 1v1 / 2v2 / FFA with bots,
  spectators with 1 s delay, host moves people between seats and spectators), Shapes Land PvE (5 stages +
  **Endless** with **boons**: pick 1 of 3 stacking boons after every round, js/13m), Customize, Shop, Gacha wheels.
- **Rounds:** 99 s, first to 2. **Time-out = most damage dealt this round wins** (damage the other team took,
  shields included); exact tie → higher % HP left. FFA: last one standing; time-out among fighters still standing.
- **FFA** (v1.12): `isFFA` (is2v2 stays true for the 4-seat plumbing), team = slot (`applyTeams`, `myTeam()`,
  `teamMode()`); FFA bots spread targets; four-panel HUD with per-seat colours (js/13n).
- **Art:** taller "BODY V2" proportions are BUILT and live (js/12n `BODY_V2`, 12zb, hair V2 js/12fb, outfit detail
  js/12zd, faces V2/V3), idle-pose gacha effects (js/12ze), Mage ult visuals (12zf). The old "Art direction decided
  (not built yet)" section at the end is history.
- **Presets** (v1.05): up to 8 saved character presets (js/13l), synced with accounts.
- **Online:** rollback netcode (js/15), WebRTC mesh + Cloudflare Worker rooms / matchmaker (server/worker.js),
  accounts (server/accounts.js, D1), spectating (js/16c). Deterministic sim (js/00m det-math, 00s sim core, 14y
  snapshots); tests must keep passing (below).

### Versions since the older sections (v0.98 → v1.14)
- v0.98–1.05: hair V2 (male + female), outfit V2 detail pass, idle-pose gacha category (male + female poses),
  female BODY V2, head size tuning, Mage gacha weapon "Stormrend Staff", Low graphics `fineDetail:false`, spectator
  mode + host seat moves, Abyssal Dragon Sovereign rework (no pauldrons, violet aura), Mage ult visuals, presets.
- v1.06 Spanish for presets / spectating. v1.07 Abyssal Dragon Sovereign tattoo + 5% thicker arms + line aura with
  sparkles; body-V2 elbow outline. v1.08 version-check fixes. v1.09 Fan ult recast = Gale Vortex.
- v1.10 per-class stats (HP, attack speed, ult charge) + "?" stats help. v1.11 attack-speed rework.
- v1.12 Endless boons, damage-dealt time-out, Free-for-all (bots + online) + FFA HUD.
- v1.13 Z skills for all 10 classes (key Z, `SKILL2` press bit) + Z training trials.
- v1.14 Z buffs (Ricochet bigger/homing/6 bounces/3 hits max, Mirror Dance +33% on all damage, Gravity ×2 dmg,
  Hammer Toss throws the real hammer ×2 dmg) + bigger Gravity effect.

### New code map entries (files added since the table below)
| File | What it is |
|---|---|
| 00m-det-math / 00s-sim-core / 00v-version | deterministic maths for the sim, sim state registry + checksum, `GAME_VERSION` |
| 08f-fan | Tessen Dancer kit (Q Whirlwind, R Gale Scar + Gale Vortex) |
| 08g-cleric-prayer | Cleric Q Prayer Circle |
| 08g-z-skills / 09b-z-hooks / 12zg-z-skill-draw | Z skills: logic + visuals (`Z_INFO`, `startZSkill`, `updateZSkill`, Z projectiles); hooks that need applyDamage (Mirror Dance) or the drawing code (Hammer Toss hides the held hammer) |
| 12fb / 12zb / 12zc / 12zd / 12ze / 12zf | hair V2, body V2 detail, face V3, outfits V2 detail, idle poses, Mage ult FX |
| 12q / 12qb, 12x / 12xb | weapon skins / gacha weapons, gacha outfits (wave 1 / 2) |
| 12t / 12u / 12v / 12w / 12y | City arena, Shrine landmarks, prop volumes, Shapes Land art, Wastelands |
| 13c / 13d / 13e / 13f | Combo Trials, Shapes Land + Endless, title screen, desktop-only gate |
| 13g / 13h / 13i / 13j / 13k / 13l / 13m / 13n | profile save, shop, gacha items, gacha wheel, online room setup, presets, Endless boons, FFA HUD |
| 14y / 14z / 15 / 16 / 16b / 16c / 17 | snapshots, sim wrapper, rollback netplay, online rooms, version check, spectating, accounts |

### Tests to run before pushing gameplay changes
`node tools/twin-sim-test.js 1800 12` (determinism, includes FFA scen 5), `node tools/rollback-test.js 1800 6`,
`node tools/ult-test.js`, `node tools/z-skill-test.js`, `node tools/z-trials-test.js`; online changes: start
`npx wrangler dev --port 8787` then `node tools/online-e2e-test.js 1v1|2v2|2v2bots|ffa`, `online-solo-test.js`,
`online-spectate-test.js`. Balance sanity (bots only, not authoritative): `node tools/class-tournament.js [n] [ARENA]`.


## Where things live

- **Live game page (private Artifact):** https://claude.ai/artifact/8TXtUKioQAGxQ2YomHG5fY
  Publish updates to this same page by passing its URL when publishing `dist/artifact.html`.
- **Art preview page (for changes awaiting approval):** https://claude.ai/artifact/2A2nbTsBG6YyaejWJQAuNu
- **Hosted site + online matchmaker (Cloudflare Worker, auto-deployed from GitHub main):** see ONLINE_PLAN.md "Step 2 parts 3-4". Online play only works there.
- **Source:** this folder. `index.html` + `css/style.css` + `js/*.js` (load order = the `<script>` order in index.html).
- **Build:** `python3 build.py` creates
  - `dist/The_Best_Arena_Fighter_Game_Ever.html`: single self-contained file to upload/share
  - `dist/artifact.html`: same, with Tailwind pinned to `cdn.tailwindcss.com/3.4.17` (Artifacts require pinned versions)

## Working agreements (from the owner)

- Hit-stop: only the fighters in a hit freeze (`fighter.hitStop`, `hitStopOn(frames, [a, b], keepLonger)`); `hitStopFrames` is the GLOBAL freeze, used only for the Ultimate flash and KO. When all fighters are frozen (always in 1v1) the frame behaves exactly like the old global freeze. Projectiles / floor circles / waves / healing fields pause while their owner is frozen.
- 2v2 rules: no friendly fire; Cleric LMB 1-2, Q field/burst and Ultimate wave also heal allies; you can be interrupted mid-combo (peeling). Random 2v2 = everyone random; Your Teams = customize everyone.

- **Faces:** the original faces stay until the new-proportions art project (see "Art direction decided" at the end): the owner allowed redesigning faces for that style. (Earlier, a masculine male-face redesign was rejected and reverted.)
- **No hair "shine band" / angel ring.** It was removed on request; hair shading is tips/back shadow/rim only.
- **Art changes go to the preview page first**, with before/after images; the live page is updated only after approval.
- Outfits 8..11 and the upgrade layers for 0..7 are APPROVED and live.
- Keep changes reversible: art upgrades sit behind switches in `ART_UPGRADE` (js/12n-art-upgrade.js).
- No local 2-player mode (never intended). Slot 1 is always the AI bot or the training dummy.
- Explain changes in plain terms; show before/after images for visual work.

## Code map (js/)

| File | What it is |
|---|---|
| 01-audio | Procedural Web Audio SFX (`sfx.play(type)`), incl. `gunshot`, `gunHeavy` |
| 03-forge-data | CLASSES (10, with per-class stats), OUTFITS, HAIRSTYLES, PERKS, SWATCHES, default fighterConfigs |
| 04-arena-data | Obstacles per arena (`SHRINE_PILLARS` incl. TORO lanterns + CENSER, `FOREST_OBSTACLES`, `BEACH_OBSTACLES`), `getArenaRadiusAtAngle` |
| 05-fighter | Fighter class & per-fighter state flags |
| 05b-teams | 1v1/2v2 teams & targets: `fighters[i].slot===i`, team = slot%2 (0 you, 1 rival, 2 ally, 3 rival 2). `oppOf(f)` = current target (never 'the other fighter'), `enemiesOf/alliesOf`, `hitOrder`, `holderOf`, `updateTargets` (you: enemy nearest cursor; bots: nearest or peel for ally), `teamEliminated`, 2v2 overhead HP bars + target arrow |
| 06-game-state-vfx | Globals (gameState: MENU/FORGE/PLAYING/ROUND_OVER/MATCH_OVER), particles, projectiles, camera |
| 07-input | Mouse + keyboard (single player) |
| 08-combat-kit | Actions, specials, attack swings, chase, air combo, dunk |
| 08c-ultimates | Ultimates [R] for all 8 classes: meter (`spirit`, 100 = ready; gain speed = `ULT_GAIN_RATE`, currently 1/3), ULT_* states, key R (Guard is RMB only), always-full meter in Training, waves, Cataclysm shell, Miko stagger-armor (`ultEnforceArmor`), pose mapping (`ultPoseInfo`/`ultRigUpdate`), AI (`aiUltimate`), cut-in banner |
| 08b-gunner | Spirit Gunslinger: shots/tracers, gunfire air-hold, explosive dunk, Repulsor Q (3s, defensive), launch charge + pillar |
| 09-hit-detection | All hit resolution (gun shots use travel-synced corridor checks) |
| 10-ai-bot | AI (Novice/Adept/Master) |
| 11-physics-loop | Main update; MENU state returns early |
| 12-rig-kinematics | Poses + `drawDonghuaFighter` (supersampled render); Gunner aim pose |
| 12a-12f | Body parts: coat, legs, torso/outfits, arms+weapons, head/face, hair |
| 12g | Renderer: scene, depth sorting, projectiles, Shrine courtyard, pillars |
| 12h / 12i | Spirit Grove floor / original obstacles |
| 12j | Sunset Tide Cove (beach) arena |
| 12k | Day/Night: per-arena `arenaTime`, floor lighting grades, night skies, vignette |
| 12l | Shrine detail pass (flagstones, moat koi/lilies, stone lanterns, censer, pillar detail) |
| 12m | Grove detail pass (grass, flowers, river banks/reeds, rim fringe, edge props, redrawn landmarks; night-graded props with cache) |
| 12n | Character art upgrade + switches: hair shading, body creases/rim, redrawn weapons (Katana, Zanbato, Orb, Hammer, Staff, Wand, Whip, Pistol polish) |
| 12o | Extra outfits 8..11 (male & female): full drawings via `extraOutfit(cfg,isFemale)` registry (torso / arm / legs / hooks) |
| 12p | Upgrade layers for original outfits 0..7 (`OUTFIT_V2`, switch `ART_UPGRADE.outfitsV2`): torsoAfter + per-outfit sleeves/cuffs/footwear; female entries also remove the old shared shoulder pad |
| 13 | Forge UI, match lifecycle, random fighter generator |
| 13b | Menus (incl. 2v2: `startRandom2v2()` straight in with random ally/rivals/arena/time; '2v2 Your Teams' = setup with 4 editable cards, configs in fighterConfigs[0..3]): Title (Random Bot / Your Bot / Training / Customize), Match Setup (arena cards w/ snapshots + day/night, difficulty, fighter cards), screen flow. Rules: Customize = your fighter only; the bot is edited only via its card's Edit (Your Bot / Training); Random Bot = `startRandomMatch()` (random bot+arena+time, no setup, uses last difficulty) |
| 14 | Main loop: FIXED 60 steps/s game clock (independent of screen Hz), draws once per advanced frame; graphics quality HIGH/MEDIUM/LOW (`GFX`, auto-drops below ~48 fps in fights; G key cycles, remembered); F3 = FPS/perf overlay |

## Testing tools (tools/)

Run from the project root with Node + Playwright (Chromium). Outputs go to `tools/out/`.
- `node tools/ai-test.js`: AI Gunner matches (errors check)
- `node tools/dn-test.js`: day/night toggle + a match in all 6 arena variants + render timing
- `node tools/gunner-test.js`, `tools/repulse-test.js`: Gunner kit / Repulsor behaviour (frame-stepped)
- `node tools/ult-test.js [CLASS...]`: every Ultimate frame-stepped + screenshots (`tools/out/ult-*.png`)
- `node tools/orb-stun-dunk-test.js`: stun (Orb Q / ultimate) → launch → chase → Dunk must end in a crater
- `node tools/twovtwo-sim.js [n]`: n full 2v2 Random matches (AI plays you too): finish, no friendly hits, ally heals, render time
- `node tools/clock-test.js`: game runs 60 steps/s on 60/144/165 Hz and slow frames
- `node tools/ko-test.js`: defeated 2v2 fighter falls, stays down, unaffected by every class kit; KO animation frames
- `node tools/fighter-pixels.js out.png`: fixed fighter lineup render for before/after pixel comparisons
- `node tools/perf-profile.js`: frame cost breakdown (software rendering: compare ratios)
- `node tools/hitstop-2v2-test.js`: only hit pairs freeze in 2v2, others keep playing, third party can hit a frozen fighter, 1v1 freezes both
- `node tools/new-outfits-sheet.js <prefix>`: sheets of outfits 8..11
- `BRIGHT=1 node tools/outfit-before-after.js MALE|FEMALE 0,1,2 out.png`: before/after of the outfit upgrade layer
- `node tools/menu2-flow.js`: clicks through all title options (needs compiled Tailwind, see below)
- `node tools/arena-shots.js <prefix> <SHRINE|FOREST|BEACH> [DAY|NIGHT]`: arena screenshots
- `node tools/male-sheet.js <prefix>` / `female-sheet.js`: outfit/hair sheets (`ORIG=1` = upgrades off, for "before")
- `node tools/weapons-shot.js out.png` (`ORIG=1` for before), `tools/class-sheet.js out.png`: weapons

Tailwind for test screenshots (the sandbox can't reach the CDN):
`cd tools/tailwind && npm i tailwindcss@3.4.17 && npx tailwindcss -i in.css -o tw.css --content "../../index.html,../../js/*.js"`

## Ideas not yet done

Pause menu (Esc), How to Play, Settings (volume, graphics quality), end-of-match stats screen,
saved fighter presets, offline Tailwind (bundle compiled CSS), touch controls, background music (owner will do this themselves).

## Weapon styles (PREVIEW, awaiting approval)
- js/12q-weapon-skins.js: WEAPON_SKINS[classId] = [style1, style2] draw fns (same signature as the V2 weapon fns),
  drawWhipSkin (uses the game's whip curve), drawPistolSkin (muzzle kept at 23,-6.8), WEAPON_SKIN_NAMES.
- cfg.weaponSkin 0/1/2 (0 = default). _arm sets global _weaponSkin around drawClassWeapon; 12d hooks: early return for
  6 classes, whip handle/cord branch, pistol body branch (charge/flash overlays unchanged). Cosmetic only.
- Forge: "Weapon Style" row (weaponSkinButtonsContainer); randomizeFighterConfig picks a random style.
- Default style verified pixel-identical (tools/fighter-pixels.js <out> [html]). Sheet: tools/weapon-skins-sheet.js.
- Weapon styles: APPROVED and live.

## Pre-round 3-2-1 countdown
- gameState 'COUNTDOWN' (COUNTDOWN_SECONDS = 3, countdownFrames) set by resetRoundState for every round except Training.
- updateCountdown() runs from updateGamePhysics; triggerPlayerAction is blocked, input/AI already require 'PLAYING',
  round timer paused. Banner shows 3 / 2 / 1 (ui tick) then "ROUND n — FIGHT!" (gong). Test: tools/countdown-test.js.
  Set COUNTDOWN_SECONDS = 0 to disable.

## Gunner low-ready hold + title buttons
- 12-rig-kinematics: Gunner outside the aim states (and not KO) sets wristAngle so the barrel points forward-down
  (LOW_READY 0.55 rad) whatever the arm does; previously the pistol pointed straight up like a sword. tools/gunner-hold.js.
- Title: two paired rows "1v1 Random / 1v1 Custom" and "2v2 Random / 2v2 Custom" (.menu-pair, same shape), menu max-w-lg.
  Setup label texts renamed to match.

## Gunner shots start at the pistol muzzle
- Renderer records the drawn muzzle (pistol-local 23,-6.8) per Gunner: _gunMuzzleCapture in 12d/12-rig -> f.muzzleOff
  (offset from the fighter anchor per unit of draw scale). gunMuzzleWorld(f, ang) turns it into a world point at the
  fighter's depth that projects onto the muzzle (fallback: old point 30 ahead, z+50).
- Basic/launch tracers are cosmetic, so they now start at the muzzle and fly to the old end point; air shots start
  there too. Repulse wave + Ultimate shell keep their gameplay path but are drawn shifted from the muzzle for their
  first 6 frames (setMuzzleVisual / muzzleVisualShift). Flashes, charge-up particles and the ult charge orb use the muzzle.
  Test: tools/gun-muzzle-test.js.

## Combo Trials (Training) + combo damage
- js/13c-combo-trials.js: COMBO_TRIALS[class] = 5 trials (Basic Chain, Launch & Dunk, Air Combo, class signature,
  Ultimate). Steps: h (hit in state; DUNK/ULT wildcards; n = count), e (enter state), q (special used), u (ult used).
  updateComboTrials() runs from updateGamePhysics; reads fighters[0] state/comboCounter/specialCooldown deltas.
  Combo drop or 5s idle resets ("loose" trials: idle only). Clears saved in localStorage 'afge_trials'.
  Panel #trialPanel (styles .trial-*), [ / ] or arrows switch trials. Test: tools/combo-trials-test.js (all 40 clear).
- Combo damage: applyDamage credits comboAttackerOf(victim).comboDamage (incl. shield-absorbed) while the dealer's combo
  is live; reset with the combo counter. Shown next to HIT CHAIN (hudP1ComboDmg / hudP2ComboDmg).
- Trials revised (user): non-combo abilities get their own trials. Titan 4 "Iron Body" (Q, shield up), Titan 5 "Second
  Wind" (start 50% HP, R, healed to full, shield up). Cleric 4 "Sanctuary" (Q, stay inside the field until it fades;
  leaving fails), Cleric 5 "Divine Repel" (start 50% HP, R shockwave hits, healed to full). Gunner 4 "Push Back"
  (Q Repulsor hits). New step kinds full / shield / stay; trial option startHp (applied on start/reset/switch).

## Chase = Space only
- 08-combat-kit: Chase (and buffered sky-chase) only on JUMP (Space); LMB / Shift / moving toward the launched enemy no
  longer start it (Wall Counter keeps Toward/Jump/Dash/LMB). Ultimates let only JUMP through to Chase. AI unchanged.
- Text updated: help panel (Pursuit Chase Leap = Space, Heavy Launch note), controls line, bottom prompt bar, launch
  callouts "[SPACE: CHASE]", trial steps/tips. Tests updated to Chase with JUMP; tools/chase-input-test.js.
- Wall Counter = Space only too (JUMP during wallTechWindow); LMB / Shift / moving toward no longer counter.
  checkDirectionalChaseOrWallTech is now a no-op. Text: help panel "Space | RMB" + "Press Space right as you hit a
  wall", splat callout "[SPACE = COUNTER]". Test: tools/wall-counter-input-test.js.

## Universal Throw [C] + longer i-frames
- js/08d-throws.js: startThrow / updateThrow / landThrow. C -> 'THROW' (from IDLE/MOVE/DASH; 7f startup, 34f total,
  100 reach, front cone). Connects ONLY on a target in GUARD (incl. parry window) or PARRY_SUCCESS: 70 dmg, LAUNCHED,
  thrower gets chaseWindowTimer (Space = Chase). Otherwise whiff ("NO GUARD TO BREAK" / "WHIFF"), no effect on target.
  Pose via ultPoseInfo (DASH -> HEAVY_LAUNCH). Forward dash during startup (THROW_DASH_SPEED 10.8, ~76 units, stops 58 from
  an enemy in front) + 95 grab reach = ~170 total (user asked for the dash 80% longer than the first ~42). AI step 3b throws guarding targets (4% / 14% / 32% per frame-chance).
  LMB x4 finisher text renamed "knockback" to avoid confusion. Help panel entry, controls, prompt bar updated.
- WAKEUP_IFRAMES = 40 when getting up from DUNK_CRATER or an Air Finisher (wakeUpIframes flag); COMBO_BREAK_IFRAMES = 40
  on the breaker (previously: ~4 frames after a dunk, 0 after an Air Finisher / Combo Break). Test: tools/throw-test.js.
- Bot throws have a human reaction delay: only once the target's guard has been up >= 22 / 16 / 12 frames
  (Novice / Adept / Master). Parry window (frames 0-11) can never be thrown on reaction. tools/throw-react-test.js.

## Combat text: only yours
- spawnCallout drops callouts that aren't about you (calloutIsMine in 06): shown if over your head, or caused by you
  (_actingFighter === you), or (no actor, e.g. projectiles) over your current target. 1v1: everything shows.
  AI updates now set _actingFighter. Test: tools/callout-owner-test.js.

## Face V2 — male (APPROVED, live)
- js/12r-face-v2.js drawMaleFaceV2 (toggle ART_UPGRADE.faceV2Male; early return in drawMatureHeadAndFace). Reference:
  young but masculine (not "Chad"): V jaw with angle + pointed chin, cheekbone/under-jaw shading, no blush, narrow
  upturned almond eyes (lid covers top of iris, thin lash + short flick), straight low tapered brows, thin nose with
  side plane, smirk. Shout/blink/ninja-mask variants; hurt = small squeezed >< eyes, pained brows, clenched
  down-turned grimace (not the shout mouth). Sheet: tools/face-ab.js <prefix> MALE.
  Approved together with the female face and the hair reworks.
- Face V2 female (APPROVED, live): drawFemaleFaceV2 in 12r (ART_UPGRADE.faceV2Female): soft V jaw + delicate chin, large
  almond eyes (toned down: ry 2.0/1.8, lid rests on a bigger iris, larger pupil — no "traumatized" stare) w/ layered outer lashes, double-lid crease, ringed gradient iris + 2 catchlights, thin arched brows,
  tiny nose (tip shadow), tinted lips + highlight, blush ovals with hatch strokes. Blink (lashes down), hurt (><,
  pained brows, slightly open mouth), shout. Male hurt: >< enlarged, mouth slightly open (teeth + dark gap).
- Alternative male face (Claude's own take, not chosen yet): js/12s-face-alt.js drawMaleFaceAlt, used only when
  ART_UPGRADE.maleFaceStyle === 'alt' (default 'v2'). "Heroic protagonist": open squared eyes, thick angled brows,
  firm jaw, set mouth. Comparison sheet: tools/face-three.js out.png (LIVE / REFERENCE V2 / ALT).
- Male V2 chosen (user): eyes less angled (outer corner -0.2, inner +0.2), heavier lids (ry 1.75/1.55, iris sits low),
  far brow raised 0.6 (teasing asymmetry), smirk with a modest lifted corner (lowered on request). Target feel: cool, arrogant, teasing.
- Female Hime Cut (hair 0) fringe raised (bottom y -1.1 -> -4.7) so the brows peek out. Female V2 eyes made more
  prominent for zoomed-out play: thicker lash line, bolder iris ring (0.7), bigger key catchlight, solid lower line.

## Female front hair rework (APPROVED, live)
- 12f: new drawSoftFringe(x0, x1, tips, sweep, top, col) = one connected fringe mass with rounded clump tips, inked
  bottom edge only, strand lines inside. Replaced the spiky separate-lock bangs on female #1 (side-swept), #2 (full
  princess), #3 (deep side-swept), #5 (curtain), #6 (wispy under braid), #7 (windswept, uses breeze), #8 (curtain
  center part; forehead pearl drop removed on request), #9 (steep diagonal). #0 (Hime, raised fringe) and #4 (Empress center part) unchanged.
  Sheet: tools/fhair-sheet.js out.png [MALE]. No toggle (hair code), goes live with the faces on approval.
- Male front hair rework (APPROVED, live): drawSoftFringe(..., pointed=true) = male clumps: wide bodies tapering to points
  that hook in the sweep direction, rounded U gaps (no zig-zag), deeper splits. Applied to male #0 (messy wolf, one
  lock between the eyes), #2 (sleek center part), #3 (60/40 curtain), #4 (wild mane, long lock between eyes), #6
  (comma bangs hooking inward), #7/#8 (the loose strands under the quiff as a small pointed fringe drawn first).
  #1, #5, #9 unchanged.
- Female brows upgraded (lashes reverted to the previous version): full shaped brows, rounded head, arch peak at 2/3, fine tail, hair color -48% + fine hair strokes + thin edge; hurt brows thicker too.
- Female brows relaxed (lower by 0.3, low soft arch, gentle tail). Celestial (#8) bangs ~1.2 longer.

## Soul Reaper (Scythe class) — js/08e-reaper.js
- CLASSES: REAPER 'Soul Reaper' / 'Soul Scythe', range 140, speed 1.0, dmg 1.04. Basics, LMB x3 -> RMB, E = default melee.
- Q Reaper's Step (SPECIAL_REAP): teleport behind (opposite the enemy's facing) the enemy nearest your aim (bots: target)
  within 650; 12f (0.2s) later strike 78 dmg -> launch + Chase (empowered: float). 10s CD. Pose via ultPoseInfo.
- R Harvest Moon (ULT_REAPER, 26f): reaperEmpowered = 420f. LMB 1-4 + the RMB after LMB 3 become ranged: homing
  'reaperBolt' projectiles fired at the swing's release frame (melee hitbox skipped via reaperSwingIsRanged, no lunge).
  Launches (ranged RMB, Q, E) call reaperFloat: victim floats at z 95 for 150f (gravity skipped), light bolts keep them
  up, LMB4 bolt cuts them down; max 3 floats (reaperFloatCount), then they fall; count resets on landing. Combo Break
  and ultimate knockbacks clear the float.
- Weapon: drawScythe (12q) default + skins 'Bone Reaper', 'Crescent Moon'. AI: aiReaper (Q, empowered ranged chain),
  aiUltimate dist < 480. Trials: Reaper's Step (Q -> Chase -> Dunk), Harvest Moon (R, float x3; step kind fl).
  Tests: tools/reaper-test.js (PASS), combo-trials (45/45).

## Tessen Dancer (Fan class) — js/08f-fan.js
- CLASSES: FAN 'Tessen Dancer' / 'War Fan', range 150, speed 1.04, dmg 0.97. Shares the Onmyo mid-range kit through
  orbLike(id) (05b): basics reach/cone, launcher -> RANGED Chase (air hold), remote dunk, AI ranged follow-up.
  Basics/launcher drawn as boomerang fan throws (drawFanThrowSmear in the 12g smear); held fan hides while it flies.
- Q Whirlwind (SPECIAL_FANSPIN, 26f): spin + fan orbits you, 42 dmg + knockback within 170; 5s CD.
- R Gale Scar (ULT_FAN): 8f wind-up (aim adjustable) then 'fanUlt' projectile, 560 range, 62 half-width corridor,
  120 dmg + knockback; leaves fanTrails for 60f (10 dmg chip + sideways shove every 20f). Recast within 120f
  (fanRecastTimer, no meter cost) = 25% damage echo. Trails cleared each round.
- Skins: Sakura Tessen (default), Iron War Fan, Phoenix Plume. AI: aiFan (Whirlwind when pressured, recast).
  Trials: Whirlwind, Gale Scar (hit + echo hit). Tests: tools/fan-test.js PASS; trials 50/50.
- All numbers are first-pass: user wants to tune Reaper and Fan later.
- Fan fixes: Q throws like the Gunner Repulsor (HITSTUN + thrownByAttack4, 44 speed: ~367 units). Gale Scar recast uses
  the shared ultRecastTimer (HUD "RECAST [R]"). Fan-themed ranged Chase/Dunk: defender.fanSlammed flag; drawFanHoldFx
  (wind ribbon, vortex + orbiting fans while held; giant fan swatting down + streaks on the slam), callouts WHIRLWIND
  HOLD / TEMPEST DOWNDRAFT / GALE CRATER, petal-burst crater. Basics trail follows the U-shaped boomerang loop.
- Fan air hold: no ribbon; a spinning fan floats under the victim at half their height (updraft streaks, gold ring in the Just window). Whirlwind circle (and its reach) 150 -> 225.
- Fan Q: drawn circle FAN_Q_RADIUS 225; hit reach FAN_Q_REACH 225 (was 245, -8%). Reaper: empowered LMB waves deal 60% of melee
  (-40%); the 3rd empowered chain's launcher = HARVEST FINISHER (reaperFinisher: 110 dmg, giant crescent fx, slams
  down -> DUNK_CRATER + wake-up i-frames) instead of a 3rd float; floats shown as n/2.
- Reaper empowered sequence (user spec): chain 1 LMBx3->RMB = float 1/2, chain 2 = float 2/2, chain 3 = LMB x3 only:
  each wave is a crashing-crescent finisher (reaperFinisherStrike: 40/40/70 dmg; 1-2 keep them up, 3rd = big knockback).
  A launch after 2 floats just drops them. Old slam-crater finisher code (reaperFinisherImpact) is unused but kept.
  Empowered bolt range -5% (life 42 -> 40).
- Reaper empowered wave range halved (life 40 -> 20 frames at speed 21 = ~420 reach); bot uses the ranged chain under 380.
- Reaper float safety: reaperFloatOwner/Age/Total. reaperFloatValid drops the float (reaperDropFloat: instant fall,
  vz <= -12) if the owner is gone/KO/not empowered, the victim isn't LAUNCHED/HITSTUN or is held by another effect,
  one float exceeds REAPER_FLOAT_FRAMES+30 or the whole juggle exceeds 7s, or the round isn't running. Light hits and
  finishers can only refill up to one full float. Harvest Moon ending drops every enemy that Reaper floated at once.
  Round reset clears all float fields. Test: tools/reaper-float-safety-test.js.
- Reaper's Step timing: 30f windup in place (REAPER_Q_WINDUP, target re-picked at teleport; 'TARGET LOST' if none), teleport, strike 45f later (REAPER_Q_DELAY). 12f i-frames on arrival. Poses: ULTIMATE -> GUARD -> HEAVY_LAUNCH.
- Reaper's Step retimed: windup 18f (0.3s), strike 30f (0.5s) after the teleport.
- Reaper's Step retimed again: windup 12f (0.2s), strike 24f (0.4s) after the teleport.
- Gale Scar line doubled: FAN_ULT_WIDTH 62 -> 124 (trail chips within 80% of it); drawn beam/trail widths doubled.
- Screen shake halved globally: SHAKE_SCALE = 0.5 (06) applied where the shake offset is computed (12g).

## Performance fix (user: 8 fps on i5-13th + RTX 4050 with CPU work 8.4 ms)
- Diagnosis: JS time tiny, frames slow -> time lost in the browser/GPU. Prime suspect: ink outline = 9 shadowed
  (shadowBlur) full-sprite drawImage per fighter (36/frame in 2v2) = a GPU blur pass each.
- Fix: silhouette outline (12-rig): tint the fighter buffer once (copy + source-in fill) into buf.sil, stamp at the 8
  offsets, no shadows. Visually ~identical (0.08% px notably different). Old path kept: GFX.shadowOutline = true.
- Auto quality now runs on every screen except the Forge, drops after 1s when < 30 fps (2s when < 48).
  MAX_STEPS_PER_FRAME 4 -> 8 (game speed correct down to ~8 fps). F3 overlay shows frame ms and browser/GPU ms.
- Base HP doubled: BASE_HP = 2000 (05-fighter; Vanguard still +200). Passive ultimate gain: +1% every 120 frames while PLAYING (not KO / not mid-ultimate), ULT_PASSIVE_FRAMES in 08c.
- Perf round 2 (user readings: LOW 22 fps, CPU 7 ms, browser/GPU 35-64 ms). Root cause: GPU rasterization of the
  fighters' hundreds of small AA paths + clip masks (Chrome does these in the GPU process = "browser/GPU" time).
  js/00-render-mode.js (loads first): RENDER_CPU (default, localStorage afge_render) patches getContext('2d') to add
  willReadFrequently -> CPU-rasterized canvases, one upload per frame. [H] toggles CPU/GPU + reloads; F3 shows it.
  Emulated GPU (swiftshader): 2v2 HIGH 725 -> 122 ms; plain software 2v2 56 -> 37 ms.
- Hair shading no longer uses a scratch canvas (_drawHairLayerDirect re-fills each hair shape with the shading
  gradients in the head frame; identical look). Old path: GFX.hairScratch = true.
- User found the real cause: browsers were running on the integrated GPU / CPU instead of the dedicated RTX. CPU render
  mode + [H] removed at the user's request (js/00-render-mode.js deleted): canvases use the browser's normal GPU path.
  Kept: silhouette outline, direct hair shading, auto quality fixes, MAX_STEPS_PER_FRAME 8.

## Menu rework: Training / Battle / Customize
- Title has 3 buttons. Battle = openBattle(): opponentSource 'MIXED', botRandom {1,2,3} all true, arenaRandom true,
  1v1 by default (1v1/2v2 toggle #battleMode-*). Each bot card: "? ? ?" (Customize opens the Forge for that bot and
  turns it custom) or custom (Edit / Make random). A "Random" arena card (default) or pick a stage + time.
  BEGIN = startBattle(): rollBattleBots() (fresh unique random bots for "?" slots) + random arena if chosen.
  'RANDOM'/'CUSTOM' opponentSource still mean all-random / all-custom (startRandomMatch/2v2 helpers, tests).
  Victory button: "New Random Match" only when every bot + arena is random; Quit always returns to the Battle screen.
  Training unchanged (no mode toggle / random arena / random bots). Test: tools/battle-flow-test.js (replaces menu2-flow).
- Cleric ultimate reworked: release (frame 20) = knockback REPEL wave (enemies only, no instant heal) + an 8s ult
  healing field (healingFields entry with ult/tickEvery 60/tickPct 0.125, radius 300, gold tint) healing the Cleric +
  allies inside 12.5%/s; KO'd allies within 300 at release are revived (clericRevive: IDLE, 10% HP, 1s i-frames).
  AI also casts it to revive. Test: tools/cleric-ult-test.js. Help text + Divine Repel trial tip updated.
- Cleric ult sanctuary follows its caster (hf.follow: position synced to the owner each frame; ends if the caster is KO'd).
- Titan's Rebirth: heal 33% at once + titanRegen 720f (+2.75% max HP each second, 12 ticks = 33%; stops on KO, cleared each round); shield 100% max HP for 240f (4s). Second Wind trial: start 60%, steps R -> shield -> full. Test: tools/titan-ult-test.js.

## Battle HUD rework
- Top: scoreboard (`.hud-score`): round pips + side name, arena name + ☀️/🌙 time of day, ROUND n + timer, mode line (1v1/2v2 · difficulty · First to 2, or Training). Quit button top-right. Filled by `updateHudScoreboard()` from `resetRoundState`.
- Bottom: fighter panels (`.hud-panel`): name/class/perk, HP bar (damage/shield layers), ult meter, Q/X/R chips (`.hud-chip` + sky/teal/gold/fuchsia/amber/emerald/off). 2v2 ally/rival mini bar sits on top of each panel.
- Combo counters float above each panel. The bottom combo help bar was removed. All old element ids kept.
- Screenshot script: tools/hud-shots.js.
- Revised per feedback: back to the previous top layout (names + HP bars + mate bars + combo counter at the top corners), with the new scoreboard in the center (plus Quit Match below it). The bottom bar now holds only perk + ult meter + Q/X/R chips per side (`.hud-cd`, chips 12.5px). The combo help text stays removed.

## Ultimate gain −15%
- ULT_GAIN_RATE = (1/3)*0.85 for all hit/parry/skill gains; passive tick ULT_PASSIVE_AMOUNT = 0.85% every 2s.

## Screen shake
- SHAKE_SCALE 0.5 -> 0.3.

## City arena: NEON CROSSING (id 'CITY')
- Rectangular (CITY_HALF_W 840 × CITY_HALF_H 600), rect perimeter like the Shrine. `arenaRectHalf()` / `isOutOfArena()` replace the old `currentArena === 'SHRINE'` checks.
- Cover = rect obstacles in CITY_OBSTACLES (04): 2 crate stacks (ht 118), 4 jersey-barrier lines of 2 segments (ht 62), 2 dumpsters, 2 single crates. Helpers: obstaclePush, pointInObstacle, segmentHitsRect, coverBetween, projectileInCover, coverDetour.
- Cover rules: blocks movement (fighters slide along faces); launched fighters hitting cover get a full Wall Splat ("COVER SPLAT", Wall Counter window, `coverWallSplat` in 11); ground-level line of sight blocks hits in checkHitDetection (air combos, dunks, Miko slam, Cleric/Mage sky AoEs go over); projectiles below cover height are absorbed (ult shells / Gale Scar pass). Ultimates otherwise ignore cover.
- AI: if cover blocks the line to its target, the bot walks to the best padded corner (prefers corners with a clear view of the target).
- Art in js/12t-city-arena.js: skyline backdrop (day sun/clouds, night lit windows + neon glow), raised street slab with hazard edge, sidewalks, intersection with 4 zebra crossings + painted ring, manholes, cracks; night puddles with neon reflections; shop facades with neon signs along the two back edges; crates / barriers (red-white reflectors, blinking light) / dumpsters; lamps, bollards, cones, hydrant on the front edges; drizzle at night, dust / paper by day.
- Tests: tools/city-test.js, tools/city-shots.js.
- Corner fix: no sliver buildings at the end of a facade row (last building absorbs the remainder), sign text shrinks to fit its building, corner post removed. tools/city-corner.js renders the corner close-up.

## Shrine landmarks redraw (js/12u-shrine-landmarks.js)
- Rear torii (Myōjin style) rebuilt in 3D: shaded round pillars on stone footings with black kamaki, extruded nuki / shimaki / black kasagi with upswept ends + gold caps, gakuzuka + 武神 plaque, shimenawa rope with shide, 4 chochin lanterns (glow at night).
- Sakura trees: bark-shaded branching trunk + root flare, layered blossom canopy (outline, shade, mid, light, scalloped highlights, individual blossoms, twigs), petal carpet + soft shadow, night glow; slight sway.
- Drawn after the graded floor pass (own day/night colours); old flat versions removed from drawOctagonalCourtyard. Screenshot: tools/shrine-landmarks.js.
- Second sakura moved from behind the gate (-120) to (500, -H+40), right of the gate; gate is drawn before the trees.

## Scythe empowered LMB waves slower
- REAPER_LMB_BOLT_SPEED 21 -> 14 (RMB launch wave stays 21); bolt life = 420 / speed so the reach is unchanged. 14 is the slowest speed where the full LMB×3 RMB / LMB×3 RMB / LMB×3 sequence still lands every hit at 150-300 range and any input pace (tools/reaper-seq-test.js); at 12 the last chain's finishers start missing.

## Weapon looks: Scythe + Fan redesign, Bronze Lion fix
- Scythe (12q drawScythe -> _scytheSoul / _scytheBone / _scytheMoon): Soul Scythe = hooked steel blade with notched spine, rune fuller, spirit wisps, gem socket, butt spike; Bone Reaper = vertebra haft, skull head with glowing eyes, jawbone blade with teeth, bead string; Crescent Moon = silver haft with moon-phase discs, true crescent blade (_crescentPath, sampled), floating star, moon charm.
- Fan (08f drawFanShape, used for held / thrown / giant hold fan): Sakura Tessen = folded crimson pleats + painted sakura branch + lacquered guard sticks; Iron War Fan = separate steel plates with honed tips and rivets; Phoenix Plume = fire feathers with eye-spots and ember tips.
- Bronze Lion hammer: its glint was not clipped to the head and painted a grey slab beside it; now clipped.
- tools/weapon-skins-sheet.js takes a class list: node tools/weapon-skins-sheet.js <prefix> MIKO,REAPER,FAN
- Scythe blade flipped to the other side of the haft (drawScythe scale(1,-1)); the Bone Reaper skull + beads and the Crescent Moon charm flip back so they stay upright.

## Customize (Forge) screen redesign
- Header: Back · FIGHTER FORGE + who-you-are-editing pill · SFX.
- Left panel with three tabs (selectForgeSection): Build (name, body, class tiles with icons, weapon style, soul perk), Style (outfit tiles + selected outfit description, hairstyle tiles), Colors (10 part tiles showing their current colour; selectColorChannel shows that part's swatches + custom picker).
- Right: class card (renderForgeClassCard): icon, name, role + weapon style, Reach/Speed/Power bars (perk-adjusted), Q skill (CLASS_Q) + R ultimate (ULT_INFO), perk line, collapsible Controls keycaps. The old mechanics text wall is gone. Card hides under 1080px.
- Center: zoom pill, pose segmented bar, Randomize + DONE. Phone: stage above the panel, turntable drawn higher and smaller (renderArenaAndScene FORGE narrow branch).
- All element ids used by code are kept. Screenshots: tools/forge-shot.js.
- Custom colour pickers and the name field call updateFighterConfig(key, value, true): no click sound on continuous input (swatch clicks still click once).
- Fix: that change had written escaped quotes (\\') into the oninput handlers, breaking custom colours + name typing; fixed and covered by a check (picker sets colour, no sound).

## Cleric ult revive rules
- Revived allies come back with 0 Ultimate meter.
- Each ally can be revived once per round (fighter.clericRevived, reset in resetForRound); a later Cleric ult that round does not revive them again.

## Fan / Orb air-combo throws fly to the target (cosmetic)
- startAirComboSwing tags orbLike slashes with airTarget = oppOf(f); the character-space smear skips them and drawAirThrowFx (08f) draws the throw in world space from the hand to the target's chest and back (sideways U), with trail + impact ring; fan uses the chosen fan style, orb a glowing orb with a spinning ring. Shots: tools/air-throw-shot.js.
- Also: Fan / Orb ranged Dunk throw (startDunkAttack tags airTarget) and the Mage Air Combo finisher beam (12g 4A: beam end = target chest, extends a little past it) now reach the target.

## Ultimate nerfs: Cleric + Titan
- Cleric Divine Judgment: sanctuary 12.5%/s -> 7.5%/s (8s); repel wave damage 60 -> 20 (x dmgScale).
- Titan Rebirth: 35% instantly, then 25% over 10s (2.5%/s, TITAN_REGEN_FRAMES 600); shield unchanged (100% HP, 4s).
- Tests updated (titan-ult-test, cleric-ult-test checks repel damage 20; combo-trials-test waits 470 frames for the Divine Repel heal-to-full step).
- Cleric trial "Divine Repel" now starts at 70% HP (was 50%): at 7.5%/s a heal from 50% took ~7s, longer than the 5s trial idle limit, so it could not be cleared.

## Arena render cost (tools/arena-perf.js, headless software renderer, 1600x900)
- Forest Night ~95ms, Shrine Day ~75, Beach Night ~61; the rest ~23-25 (City Day/Night, Shrine Night, Forest Day, Beach Day).
- Cause: the time-of-day floor grade (drawArenaFloorLit) only exists for SHRINE_DAY / FOREST_NIGHT / BEACH_NIGHT: floor redrawn into 2 full-screen offscreen canvases + 3 full-screen blend fills (saturation is non-separable) + mask + composite, every frame. Forest Night also re-grades each edge prop / landmark through drawGradedProp (cache 160ms). Fighters ~20ms constant.
- FIXED: relighting is now per colour (12k withFloorGrade / _gradeFnFor): fillStyle / strokeStyle / shadowColor setters and gradient stops are passed through the same blend maths (screen, multiply, overlay, soft-light, saturation; out = (1-a)C + a B(C,S)) while the floor pass and the grove props draw. No offscreen canvases, no full-screen blends. Visual diff vs the old relight (tools/grade-ref.js): mean 0.6-1.9/255. After: every arena/time ~25ms (floor 0.7-2.8ms).

## Volumetric props (js/12v-prop-volumes.js, overrides older flat versions)
- Helpers: _vBox (iso box, lit +y face / dark +x face / light top), _vCyl (vertical cylinder w/ round shading, optional taper), _vShadow.
- Shrine: torii pillars = 2-tier stone plinth + black lacquer foot + tapered vermilion cylinder, gold collar cylinders, rope wrapped round the front half with shide, bracket + cap boxes, corner lanterns, spirit flame. Stone lanterns = stacked boxes/cylinders, firebox with glowing windows on both faces, 4-face hipped roof with curled corners, shaded finial. Corner braziers = box pedestal + flared cylinder bowl with coals + flame.
- Grove: _gvLeafBall rewritten (lumpy multi-puff clusters, outline + 3 tones + leaf highlights; affects tree canopy + bushes). Runestone = 5-sided prism with crown facets, per-face lighting, rune mapped onto the lit face. Hollow tree trunk round-shaded, layered canopy. Mushrooms = domed caps with gills + shaded stalks, log with ringed cut end. Boulders = radial-lit masses with rim highlight + moss.
- Cost: Shrine / Forest ~+3-4ms per frame in the software benchmark.
- Fixes: Shrine back-wall braziers (x=-W y<=0, y=-H) are drawn in the landmark pass before the gate + trees (were in front of the sakura tree). Sakura trunk = one filled tapered shape with merged root flare, lit from screen-left, sparse bark. Forest rear world-tree redrawn (12v drawElderWorldTree): grounded crag rocks with moss, ribbon waterfalls with streaks/foam/mist, round-shaded trunk arching into the glowing hollow with light shafts + faceted crystal, layered leaf-cluster crown, cocoons.
- Sakura trunk + limbs drawn as one shape (all outlines first, then trunk fill + limbs stroked with the same gradient): no seam at the fork. Forest world-tree: the two side waterfalls replaced by one wide curtain spilling off the crag behind the trunk.
- World-tree waterfall: opaque curtain under a rounded mossy stone ledge (the water spills from its lip), so no rock or moss peeks out behind the top of the falls; rock-top moss inside the curtain span removed.
- World-tree: stone shoulders slope continuously from the waterfall ledge down to the outer boulders on both sides; the side moss moved onto those slopes just outside the top of the falls (tilted, with hanging strands).
- World-tree crag is now ONE continuous stone mass (single outline, soft facets/strata, no separate boulders, ledge and shoulders removed); the waterfall pours from a recessed cleft in it; moss moved to the ground at the foot of the crag on both sides.
- World-tree: trunk extends up into the crown (no gap under the leaves); waterfall curtain now starts at the top edge of the crag (follows its silhouette, tops hidden behind the crown).

## Titan Q 16s + match stats
- Titan Iron Will cooldown 10s -> 16s (specialCooldown 960; Customize card updated).
- Match stats (06: matchStats / roundStats, statsDamage / statsHeal / statsTick / statsEndRound): per round per fighter: damage dealt (to enemies), damage taken (shield hits included), healing done (HP actually restored, credited to the healer: Cleric AoE / Q burst / fields, Titan rebirth + regen), best combo, ultimates used. Not recorded in Training.
- Victory screen shows them (renderMatchStats): Total / Round N tabs (with round winner + length), one column per fighter (2v2: you, ally, rival 1, rival 2), best value highlighted. 2v2 title now "YOUR TEAM WINS!". Test: tools/match-stats-test.js (team dealt == other team taken).

## Cleric Q rework: Prayer Circle (js/08g-cleric-prayer.js)
- Hold Q to channel (flag clericChannelOn, Cleric stays in IDLE/MOVE, slowed to 55%): a fast spinning ring (radius 120 = 40% of the ult) heals the Cleric + allies inside 1.5% Max HP every 0.5s (first tick immediately). Ends on Q release, any other action, getting hit, round end, or the 10s cap. Cooldown by hold time: <3s -> 4s, 3-7s -> 8s, 7s+ -> 12s.
- Bots: start it when hurt / an ally nearby is hurt and nobody is in their face, hold 1.5-7s (by difficulty), break off if attacked up close.
- HUD Q chip shows "PRAYING [Q]: x.xs"; Customize card updated; Cleric trial 4 is now "Prayer Circle" (hold 3s, release). Tests: tools/cleric-prayer-test.js.
- Prayer Circle: half movement speed while praying; each 0.5s tick is a normal healFighter call (shows "+N HP (PRAYER)" per healed fighter, 1.5% Max HP); the "%HP/s" callout is gone.

## PvE coin-farming mode — "Shapes Land" (spec; BUILT, see below)
- Format: short stages (a few waves each, clear end), solo only (no ally).
- Enemies: literal cubes and circles with eyes (memey, very low stakes). Cubes jump, circles roll; both just hit you with a basic attack. Simple AI, low HP/damage.
- Arena: one new dedicated map "Shapes Land", sunset only (no night), simple, made of geometric figures. PvE uses only this map.
- Coins: tallied at the end of a stage (results screen), saved (localStorage) and shown in the menu. Shop comes later; for now coins are just stored + displayed.
- Workflow reminder: build with python3 build.py -> dist/artifact.html, cp to dist/preview-outfits.html; art goes to preview first, gameplay to live; live = https://claude.ai/artifact/8TXtUKioQAGxQ2YomHG5fY, preview = https://claude.ai/artifact/2A2nbTsBG6YyaejWJQAuNu. Tests: Playwright (tools/*.js, rAF disabled, step updateGamePhysics()).

## Shapes Land PvE (built; live v75, preview v86)
- Files: js/13d-shapes-land.js (stages, waves, shape AI, coins, menus, results), js/12w-shapes-land-art.js (map + shape drawing). Title button "Shapes Land", coin badge top-left (.coin-count), #pveScreen (stage list), #pveResults (tally).
- gameMode 'PVE'. Enemies are ShapeEnemy (extends Fighter): isShape, team 1, slots 1..n, bodyScale (big = 1.7). Every player attack / launch / Chase / Dunk / ult works on them unchanged. Drawn by wrapping drawDonghuaFighter (12w). fighters = [you, ...current wave]; KO'd shapes stay in the list (popT -> pveGone, skipped by the renderer) until the next wave replaces the list, so there is always an enemy for oppOf.
- AI (updateShapeAi, called instead of updateAiBot): cubes hop toward you (MOVE + vz), squash wind-up then belly-flop leap; circles roll (rollA) then back up + rolling charge. Attack = shapeBonk: i-frames dodge, perfect parry (stuns the shape), guard blocks; otherwise damage, and a knock back only when you are IDLE/MOVE (attacks keep going). Max 2 shapes winding up at once (3 from stage 3).
- 5 stages x 3 waves (Square One, Going in Circles, Cube Root, Full Circle, The Shape of Things); stage n unlocks after n-1. Big shapes (KING CUBE / QUEEN CIRCLE, crown) from stage 2. Base cube 220 HP / 22 dmg, circle 170 / 16; stage hpMul 1-1.75, dmgMul 1-1.3. Wave clear heals you 20%.
- Coins: cube 3, circle 2, big 12, stage clear bonus 15/30/45/60/80, first clear 25/50/75/100/150. Defeat keeps the shape coins (no bonus). Saved in localStorage afge_coins / afge_pve (cleared stages).
- Engine hooks: Fighter spawn guard for slot>3; stats off in PVE; applyDamage KO -> pveOnShapeKO (counted once); handleRoundEnd -> pveFinish(false) when you are KO'd; no round timer (clock shows coins); body separation scaled by bodyScale; camera follows you + shapes within 430; HUD right bar = whole wave HP (pveHudProxy); #combatHud.pve hides the rival chips/pips.
- Map SHAPES (sunset only): 12-sided floating platform (SHAPES_RADIUS 700, getArenaRadiusAtAngle dodecagon), pinwheel tiles, rim tiles, centre emblem, cover figures PYRAMID (sleepy face) / CUBE_STACK / ORB / CYLINDER, giant shapes behind, retro striped sun, confetti motes. Leaving PvE restores the previous Battle arena.
- Tests: tools/shapes-land-test.js (bot clears stage 1, exact kills/coins/save/unlock, results shown, defeat keeps coins), tools/shapes-land-classes.js (all 10 classes clear stage 1), tools/shapes-land-shots.js. Render cost ~12ms with 10 shapes (cheapest map).

## New title screen (preview v88, not on live yet)
- Markup in index.html #titleScreen; styles "Title screen" blocks in css/style.css; logic js/13e-title.js.
- No fighter art (fighter designs are not saved across reloads) and no arena behind it: renderArenaAndScene is wrapped so the title draws drawTitleBackdrop (dusk gradient, swaying light shafts, pulsing crimson/gold glow, turning rune circle + hexagram, drifting ink mist, falling petals, rising embers, a gold slash streak every 5-8s, vignette). Arena snapshots for the setup cards still render arenas (menuPreviewCamera).
- Logo: "THE BEST" kicker, shimmering gold "ARENA FIGHTER", "GAME 武 EVER" with a red seal, crimson ink-brush stroke (SVG) that wipes in; staggered rise-in reveal (.t-rv). Tagline pill, row of the 10 class emblems.
- "Press any key" splash on page load (#titleScreen.splash hides menu / emblems / top bar): any key, click or tap opens the menu (+ a slash), the dismissing click is swallowed so it cannot press a button underneath. Once per page load.
- Menu: Battle big, then Shapes Land / Training / Customize in a row (stacked on phones). Top bar: coins, graphics chip (titleCycleGfx = G cycle), SFX.
- Fix: the Combo Trials panel stayed on screen after leaving Training (it only updates during matches); hideAllScreens now hides #trialPanel.
- Shots + checks: tools/title-shot.js.

## Desktop only (preview v89)
- Phones / tablets get a "Desktop only" screen (#unsupportedScreen) and the game never starts: js/13f-device-gate.js (loaded after 14, replaces window.onload). Detection: mobile/tablet user agents, iPadOS (Mac UA + touch points), or touch-only pointer (coarse, no fine). Xbox / PlayStation user agents are let through. ?desktop in the URL bypasses it. Test: tools/device-gate-test.js.
- Phone layout removed: all max-width <= 760px media queries (HUD, trial panel, forge, match stats, Shapes Land, title) and the Forge "narrow" turntable branch. Kept: the small-desktop-window rules (1000-1350px wide, short windows).
- Gate v2 (preview v90): also a "Window too small" screen whenever the window is under 800x480 or portrait (h > 1.05 w), re-checked on every resize / orientation / pointer change (catches DevTools device emulation, which may not change the user agent inside the artifact frame). A page that loaded too small starts the game once the window is big enough. Phones / tablets by user agent still never start. Title backdrop brightened a little.
- Title tagline (Donghua line) removed.
- Splash -> menu is smooth: menu/emblems/top bar keep their layout place while hidden (logo never moves); the prompt fades out with a widening letter-spacing while they rise in staggered.
- Splash prompt reads 'Click to start' while the page has no keyboard focus (artifact frame before a click), 'Press any key' once it does; window.focus() attempted on load.
- LIVE v76 = preview v93 (Shapes Land, new title + splash, trial panel fix, desktop-only / window-size gate).
- Shapes Land pyramid: sleepy face + 'z' removed (live v77).
- Pyramid is a sleeping lady again (_slPyramidLady): face mapped onto the lit face plane (closed lashed eyes, blush, small smile, bow), breathing, z's rising from the tip (preview v95; NOT on live yet, live is v77).
- Pyramid lashes: both eyes fan outward the same way, all 6 shorter (preview v96).
- Fix: fighters could stay up at 0 HP (2v2): a hit reaction after the killing blow put them back in HITSTUN etc. KO logic is now koIfDown(f) (09), called by applyDamage and every frame for every fighter; < 1 HP counts as down. Test: tools/zero-hp-test.js (24 random 2v2 matches; 9040 bad frames without the fix, 0 with). Preview v97.

## Shop, part 1: saved fighters (preview v98)
- js/13g-profile.js: fighterConfigs (you + 3 bot slots) saved to localStorage 'afge_fighters' ({v:1, fighters}) 300ms after any Customize change (wraps renderForgeUI) and on pagehide; loaded at startup into fighterConfigs + fighterPool. Every field validated (type, class/perk ids, #rrggbb colours, name 1-24 chars, outfit/hair/weapon-style range for that gender/class); invalid fields keep defaults. Test: tools/profile-test.js (reload, hostile save, broken JSON).
- Live is v78 (0-HP fix + pyramid lady). Shop part 2 (screen + items) waiting on: what gets locked, effect items, who can wear purchases.

## Shop, part 2: Celestial Bazaar (preview v99, not on live)
- js/13h-shop.js + #shopScreen (index.html) + "Shop" CSS block; title menu row now has 4 buttons (Shapes Land, Shop, Training, Customize).
- Free starter set: outfits 0-2 and hairstyles 0-2 per gender, weapon style 0 for every class, all skin tones, first 4 swatches of every other colour. Catalog (54 items): 18 outfits (ids 3-7: 300, 8-11: 450), 14 hairstyles (3-6: 150, 7-9: 220), 20 weapon styles (300), Full Palette (300), Custom Color Picker (500). Item ids: outfit:G:id, hair:G:id, weapon:CLASS:i, color:palette, color:picker. Owned set in localStorage 'afge_owned'; coins = pveCoins/pveSave.
- Your fighter (slot 0) only wears free + owned: updateFighterConfig wrapped (locked choice opens the Shop on that item instead), randomize re-rolls among usable, shopSanitizeYou() after every change and at load (a tampered save falls back to free items). Customize shows 🔒 + price on locked tiles, locked swatches, disabled custom pickers (click -> shop). Bots (slots 1-3) are unrestricted (shop items; gacha items later must be excluded: plan item.src === 'gacha').
- Shop screen: gameState FORGE turntable drawn at forgeStageX 0.3 with the selected item on your fighter (weapons in ATTACK pose); right panel: tabs with owned counts, gender / class filter chips, card grid with cached thumbnails (2 per frame), detail box: Buy (2 clicks: Buy -> Confirm), "Need N more", Equip / Equipped / why not (other gender / class). Buying auto-equips when it fits. Esc / Back returns to the title or Customize.
- Phase 2 (agreed, not built): gacha wheel with dash trails, hit spark colors, name titles, gacha-exclusive outfits, or nothing.
- Test: tools/shop-test.js.
- Shop prices -100 (outfits 200/350, hair 50/120, weapon styles 200; total about 9,600 for 52 items). Colours entirely free: Colors tab, Full Palette and Custom Color Picker removed; no swatch / picker locks (preview v100).
- Shop prices now: outfits 150 / 300 (ids 8-11), hair 50 / 100 (ids 7-9), weapon styles 150 (preview v101).
- Also free (SHOP_FREE_EXTRA): Phoenix Battle Armor, Shrine Maiden Haori (F outfits 8, 5), Shinobi Shozoku, Kung-Fu Tang Vest (M outfits 4, 11), Sleek Bob & Side-Clip (F hair 3), Layered Curtain Fade (M hair 3). Shop: 46 items (preview v102).
- Customize tile order: starter kit first, then (your fighter) owned, then locked; tiles carry their id in onclick, decoration maps by id. Randomize verified: you only roll free + owned (0 locked in 400 rolls), bots + random battle bots roll everything (preview v103).
- LIVE v79 = preview v103: shop + saved fighters + free colours + starter-first order.

## Gacha items, phase 2a: effects (preview v104, not on live)
- js/13i-gacha-items.js. Config fields trailId / sparkId / titleId (added to all 4 default configs in 03; 0 = none). Owned ids 'gacha:trail|spark|title:N' in the shop owned set. Only your fighter: gachaSanitize() forces bots to 0 and drops unowned equips. ?gacha in the URL unlocks all gacha items for that visit (testing, not saved).
- Dash trails (DASH / SPECIAL_DASH / CHASE_LEAP, 16-frame point history, drawn before your fighter): 1 Sakura Drift (pink silk ribbon + petal particles), 2 Thunder Streak (jagged cyan lightning re-rolled each frame + spark particles).
- Hit sparks (spawnHitSparks wrapped: sparks spawned while YOUR fighter is acting take your style; projectile hits outside your update keep the default): 1 Starburst Gold (gold/white 4-point stars), 2 Void Bloom (violet crystal shards + dark ring, max 1 ring / 6 frames). Particles carry `kind` (star / shard / petal / bolt) drawn by drawFxParticle.
- Titles: 1 Cube Slayer (gold on rust), 2 Heavenly Prodigy (shimmering pink-gold gradient). HUD chip #hudP1Title next to your class + « title » over your head in 2v2 (drawTeamMarker).
- Customize > Style: "Gacha Effects" block (your fighter only): None/Default + 2 per kind; locked tiles show 🎰 and "Win it on the Gacha Wheel (coming soon)".
- Still to do: 1 male + 1 female gacha outfit (user will direct), then the wheel itself (prizes: these, the outfits, or nothing).
- Test: tools/gacha-fx-shots.js.
- Gacha preview unlock: ?gacha doesn't reach the artifact frame, so typing "lucky" outside a match toggles it (toast; turning it off drops unowned equips). Not 'gacha': G is the graphics hotkey (preview v105).
- Customize gacha preview: own '✨ Effects' tab (fg-sec FX). Clicking any gacha tile previews it on the turntable (locked too: dashed tile, 'Preview · win it on the Gacha Wheel'); owned ones also equip. Turntable: trail orbits the fighter (back half behind, front half in front, petals / sparks shed), sparks burst every 1.4s with a slash, title over the head. forgeGachaPreview resets on tab switch / reopening the Forge. Test: tools/gacha-forge-preview.js (preview v106).
- Dash trails moved to the feet (match: z+6, particles low; turntable: ring at the feet, slimmer) (preview v107).
- Gacha cheat codes removed ("lucky" and ?gacha): gacha items only through ownership. Customize Done while previewing an unowned gacha item: refused once with a toast "You don't own X: it was only a preview", preview cleared, stays in the Forge (Done again leaves). Tests grant shopOwned directly.
- Battle (gameMode AI, 1v1 + 2v2) pays coins at match end: 30 win / 15 loss, shown on the victory screen (#victoryCoins) with the wallet. Training / quitting pay nothing. Test: tools/coins-done-test.js (preview v108).

## Gacha outfit 1: Seraph's Grace (FEMALE outfit 12) (preview v109, not on live)
- js/12x-gacha-outfits.js: OUTFITS.FEMALE id 12 {gacha:true}; EXTRA_OUTFITS.F12; GACHA_OUTFIT_PRESETS.F12 (white / pearl / gold, applied when equipped).
- Look (new, not a reskin): floating gold halo (back half before the head, front half after the hair, soft additive glow), two layered feathered wings (primaries with thin gold tips, secondaries, coverts, gold-rimmed leading edge; idle breathing, flapping in the air), high-neck halter bodice with gold filigree + heart gem + gold collar, gold corset waist with lacing + sash tail, split skirt with feather-scallop hem over a pearly sheer layer, bare arms with gold armlets (tiny wing) + sheer cuffs with feather trim, stockings with gold garters + bows, white laced boots with ankle wings.
- New rig hooks (12-rig-kinematics): XO.back (spine frame, before back hair), XO.headBack / XO.headFront (head frame around face + front hair), XO.headGlow. drawDonghuaFighter renders back + headGlow into a separate canvas drawn BEHIND the body, outside the rim-light tint and ink-silhouette outline (otherwise white feathers turn beige and soft glows show the dark silhouette).
- Rules: never in the shop; shopOutfitOk checks 'gacha:outfit:FEMALE:12'; Customize tile 🎰 (hidden on bot tabs); clicking it locked = turntable preview + toast, Done refuses with "You don't own Seraph's Grace"; bots / random bots / bot Randomize never get it (gachaSanitize, randomizeFighterConfig wrapper). Tests: tools/gacha-outfit-test.js, sheet: tools/seraph-sheet.js [name] [scale] [zoom].
- Seraph's Grace ambient fx (your fighter in matches + Customize turntable): a white feather drifts off the wings every ~1.2s (floaty particle: p.floatVz in the particle loop), a gold mote rises every ~0.4s and twinkles, golden footstep rings bloom while moving (speed > 1.5), halo glow breathes. Test: tools/seraph-fx-shots.js (preview v110).
- Perf (tools/gacha-perf.js, headless software renderer, ~30-40x slower than a real GPU browser): Seraph's Grace adds ~2.5ms per wearer to fighter drawing (~13% of a fighter; mostly the extra back-layer canvas, not the feather gradients), particles/sim negligible (<0.5ms). 1v1 +1 wearer: within noise of the frame total; worst case 2v2 with 4 wearers: fighters 35 -> 45ms here (~+10ms software, well under 1ms on a real GPU).

## Gacha outfit 2: Storm Warlord (MALE outfit 12) (preview v111, not on live)
- js/12x-gacha-outfits.js: OUTFITS.MALE id 12 {gacha:true}, EXTRA_OUTFITS.M12, GACHA_OUTFIT_PRESETS.M12 (black vest, crimson cape/flap, gold, cyan glow).
- Look (new): heavy crimson war cape with dark lining, folds, gold lightning hem (back layer; flares with speed / coatFlare), sleeveless black war vest with flared high collar, deep V over a heavier bare chest (_swChest, torso scaled 1.06 wide), gold storm-zigzag trim, gold chain across the V, fur trim at the shoulders, champion belt with hexagonal thunder-dragon buckle, crimson war flap with gold lightning, studded leather tassets; bare arms with arm.bulk 1.38 (new 12d option: upper arm width x1.38, bulge x1.9, forearm/elbow x1.19), deltoid/biceps lines, pulsing cyan lightning-rune tattoo, spiked gold war-band; gold-cuffed gauntlets with a lightning emblem and occasional crackling arcs; baggy war pants (W 7.8/6.6/5.2/3.7) with a crimson strap + gold buckle, greave boots with a gold knee plate and lightning shin.
- Ambient (your fighter, matches + turntable): static cyan sparks off the body every ~0.6s, faint cyan ring on heavy steps. Same gacha rules as Seraph's Grace (generic code). Perf: tools/gacha-perf-male.js (fighters +1.4ms per wearer in the software renderer, cheaper than the wings).
- REMADE from the user's sketch as STORM FIST (MALE 12, preview v112): bare heavy chest (_swChest, torso x1.06), thick off-white bandage wrap (5 overlapping bands, creases, tucked tail) from under the pecs to the hips, charcoal pant waist with a dark-red drawstring; bare arms with arm.bulk 1.5 + deltoid/biceps lines + pulsing cyan rune tattoo; bandage wraps from the wrist up the forearm + fingerless black gloves (XO.hand); very wide trousers (legs W 8.2/7.6/7.2/6.8, calf hook flares to the ankle over the slipper, hanging folds). Cape / vest / chain / belt / flap / greaves removed. Kept: tattoo pulse, fist arcs, static sparks + electric footsteps (updateWarlordFx / drawForgeWarlordFx). Preset: bandage #efe7d6 (underShirtColor), pants #1f1d24 (legwearColor), accent #7f1d1d.
- Storm Fist arms: bulk 1.15 (15% thicker than the default / Shirtless Brawler arms), bulk now scales upper arm, bulge, forearm and elbow linearly; slightly enlarged trapezius slopes neck -> shoulders (preview v113).
- Storm Fist waist 33% narrower (bottom of the torso +-6 instead of +-9; bandage bands follow the V-taper); pants rise from the narrow drawstring band into a pleated yoke that widens over the hips into the wide legs (preview v114).
- Storm Fist v3 (preview v115): biceps rune tattoo replaced by 3 bandage wraps; long crimson scarf: neck wrap + knot in the torso, two wide tails (60/70 long) in the back layer (behind body AND back hair), wave + frayed ends, stream out more with speed / in the air.
- Hair fix (ALL fighters, 12-rig-kinematics): the FRONT hair layer is split at the shoulder line (HAIR_SHOULDER_Y = 13 head-local): the part below is drawn right after the back hair (behind the far arm, legs, torso and near arm); the part above stays with the face. Long locks no longer sit between the near arm and the torso. Sheets: tools/hair-layer-sheet.js FEMALE|MALE.
- Storm Fist v4 (preview v116): biceps bandages removed -> tribal storm tattoo (two wrapping bands + jagged lightning ribbon + arrow tips, pulsing thin cyan line), only between shoulder and elbow and clipped to the upper-arm silhouette so it never crosses a joint; forearm wraps (sketch) kept. arm.smoothElbow (12d): no crease tick, soft radial skin blend over the upper/forearm seam. Scarf: neck wrap taller, tails 6.0 / 7.2 wide.
- Storm Fist elbow v2 (preview v117): forearm contour fades in over its first 6 units (_limbFadeTop, only with arm.smoothElbow) so a bent elbow shows no ink line across the upper arm; bigger soft skin blend; tattoo moved up (y 2.4-8.0) so a bent forearm never covers it.

## Gacha Wheel (preview v118, not on live)
- js/13j-gacha-wheel.js + #gachaScreen; title menu row = 5 compact buttons (Shapes Land, Training, Shop, Gacha, Customize). Backdrop = title backdrop.
- 15 coins per draw, x10 = 150. Odds: 1% Storm Fist ('gacha:outfit:MALE:12'), 1% Seraph's Grace ('gacha:outfit:FEMALE:12'), 30% one of the 6 effects/titles (uniform), 68% nothing. Pity: the 60th draw without an outfit is a guaranteed outfit (unowned one preferred); resets on any outfit. Duplicates refund 5. State localStorage 'afge_gacha' {pity, total}; owned items in the shop owned set.
- Wheel canvas: 10 visual slices (not to scale; outfits visible), spin 3.2s ease-out landing on the best tier of the batch, lit rim studs, win flash; results list (NEW! / Owned +5), "Equip in Customize" button. Test: tools/gacha-wheel-test.js (200k-draw odds 0.99/0.97/30.03/68.01, pity, refund, cost, saved state).
- Gacha odds removed from the panel; shown only in a tooltip on a small '?' (.gacha-info, bottom-left, hover/focus) (preview v119).
- Storm Fist effects -> ki / inner fire (preview v120): fist arcs and cyan sparks / electric rings removed; breathing warm ki glow at both fists, ember-orange tattoo pulse line, faint breathing ki aura behind the body (back layer, stronger in the air), rising embers, embers shed from the scarf tips, footsteps = dust puff + warm ring; preset glowColor #fb923c. Turntable: rising embers. Customize: leaving the Effects tab clears the effect preview; leaving Style clears a locked outfit preview.

## Language toggle EN / ES (preview v121, not on live)
- js/00-i18n.js (loaded first). Spanish = rioplatense (voseo), EVERYTHING translated incl. class / outfit / hair / weapon / item / arena names and combat terms (Clavada, Persecución, Desvío, Rompecombos, Definitiva...); Asian words kept with Spanish word order (Ronin Kensei, Místico Onmyo, Miko Celestial, Haori de Seda Soberano).
- Display-time translation, no game logic touched: MutationObserver translates every DOM text node + title / placeholder / aria-label (English kept on the node in __en, so EN restores exactly); CanvasRenderingContext2D fillText / strokeText / measureText run text through tr(). tr(): numbers -> {}, exact, case-insensitive (ALL CAPS in -> caps out), name patterns (X WINS!, X TAKES THE ROUND!, Previewing X...), emoji/punctuation affix strip (adds ¡ / ¿), "Name (detail)", " · " / " — " / " • " / ": " splits. Cache per string.
- Toggle: '🌐 EN / ES' chip in the title top bar (toggleGameLang), localStorage 'afge_lang'; html[lang] set (CSS tweak for the 5 mode buttons).
- Logo ES: "EL MEJOR JUEGO DE / PELEA EN ARENA / DE LA 武 HISTORIA".
- Adding new text: add the English -> Spanish pair to ES in 00-i18n.js; tools/i18n-coverage.js visits every screen in ES and lists anything still English (currently 0). tools/i18n-toggle-test.js (EN restore + persistence), tools/i18n-shots.js (es-*.png).
- LIVE v80 = preview v121 (everything: Battle coins, gacha effects + outfits + Effects tab, Gacha Wheel, hair layering fix, Storm Fist ki fx, EN/ES toggle).

## Online work (DONE; see ONLINE_PLAN.md and Current state)
- Step 1 = determinism audit (seeded PRNG for gameplay randomness, visual RNG separate, deterministic trig, per-frame input records instead of direct keys/mouse reads in slot-0 combat code, state checksums, twin-sim test). No server needed.
- Also recommended before going online: put the project in a GitHub repo (it currently only lives in this cloud container), add a version number shown on the title + lobby version check.
- Workflow reminders: tests in tools/*.js (Playwright, rAF disabled, step updateGamePhysics); build: python3 build.py -> dist/artifact.html, cp to dist/preview-outfits.html; art -> preview first, gameplay -> live; every new UI string needs its Spanish pair in js/00-i18n.js (tools/i18n-coverage.js must stay at 0 misses).

## Battle split: AI + Multiplayer (placeholder) (live since v81)
- Title: two Battle buttons side by side — "Battle · vs AI" (unchanged flow, openBattle) and "Battle · Multiplayer" (openBattleOnline).
- js/13k-online-setup.js: Multiplayer reuses the Battle setup screen (flag battleOnline) + a room panel (#onlineRoomPanel): 5-char room code (no 0/O/1/I) with Copy, "Friend's code" + Join (toast: online play coming soon). Seats: onlineSlots {1,2,3} 'WAIT' | 'BOT'; default 2v2; in 2v2 any empty seat can "Add random bot" / "Remove bot"; 1v1 always waits for a real opponent. Start disabled ("WAITING FOR PLAYERS…") until no seat waits; with all bots it plays locally as random bots. Back from Customize / after a match returns to the same room; Battle (AI) / Training / title end it.
- Hook for the online work: replace onlineJoinRoom / seat states with real lobby data (ONLINE_PLAN.md section 5 room flow). Test: tools/online-setup-test.js; Spanish strings added (coverage includes the room screen).

## Wastelands arena (live since v81)
- New arena id WASTELAND (day = Scorched, night = Ashen). Art in js/12y-wasteland-arena.js: drawWastelandBackdrop
  (dusty sky + pale sun / teal smog + moon + horizon fires, ruined skyline, smoke columns, dust bands),
  drawWastelandArena (cracked earth bowl with cliff edge, broken highway with faded lane lines, sand drifts, oil
  stains, rubble, rim slabs + rebar), drawWasteObstacle (WRECK car, DRUMS — one burns at night, PILLAR with rebar,
  TIRES), drawWasteMote (dust / ash + embers).
- Gameplay: round bowl (radius ~735 with wobble), 4 round cover obstacles in WASTE_OBSTACLES (js/04).
- Wiring: 12g renderer branches, 12k titles/time, 13b SETUP_ARENAS, index.html card, ES strings.
- Test: tools/wasteland-test.js (bounds, push-out, bot matches). Shots: tools/wasteland-shots.js.
- tools/i18n-coverage.js now ignores the random room code.
- Pushed to LIVE as v81 (Wastelands + Battle AI/Multiplayer split). Preview v123 = same build.

## Online step 0: GitHub repo + version number
- Git repo initialised (branch main). .gitignore excludes tools/out/, node_modules/, dist/ (rebuild with build.py), .env / keys.
- Remote: GitHub https://github.com/tbafge/arena-fighter (private), branch main, pushed. GitHub account + Claude
  GitHub App are connected. New cloud session: attach the repo (add_repo tbafge/arena-fighter) and clone it.
- Workflow addition: after each finished change, commit + push to GitHub (the container is temporary; GitHub is
  the real copy of the source).
- js/00v-version.js: GAME_VERSION = '0.82' (loaded first). Shown bottom-right of the title screen (#gameVersion,
  .title-version, also on the splash). BUMP IT ON EVERY LIVE PUSH; the lobby will refuse different versions.
  "v0.82" has no 2-letter word, so i18n leaves it alone (coverage still 0 misses).

## Online step 1: determinism (game v0.83) — details in ONLINE_PLAN.md section 4 "Step 1 result"
- New files: js/00m-det-math.js (bit-exact sin/cos/atan2/hypot, swapped in only during sim steps), js/00s-sim-core.js
  (simRand / fxRand / seedMatch / simFrame / simChecksum + SIM_STATE roots), js/14z-sim-wrap.js (loaded LAST:
  wraps updateGamePhysics, startMatch, resetRoundState, startPveStage with withDetMath).
- RULES FOR NEW CODE (keep the game deterministic):
  - gameplay randomness -> simRand(); visual randomness (particles, sparks, ambience) -> fxRand(). Never Math.random()
    in sim files (04-11, 13d). Render files (12*) may keep Math.random.
  - the sim never reads keys / mouse: use simInputs[f.slot] (move / held / press / ax, ay) and isHuman(f).
    New key = new bit in IN_PRESS_ACTIONS or IN_HELD_* (js/07-input.js).
  - no setTimeout / Date.now / performance.now for anything that changes the match: count frames.
  - render code must not write sim state (fighters / projectiles...). Render-captured data (like muzzleOff) is
    visual only and goes in SIM_HASH_SKIP.
  - new sim state (a new global array of hazards, etc.) -> add it to SIM_STATE in js/00s-sim-core.js.
- Between-round pause = ROUND_OVER_FRAMES (138) counted in updateGamePhysics (was a 2.3 s setTimeout); tests no
  longer wait for it, they just keep stepping.
- Test: `node tools/twin-sim-test.js [frames] [scenarios]` (quick: 1500 9; full matches:
  `RENDER_EVERY=6 node tools/twin-sim-test.js 21600 15`). Must print PASS. Debug a divergence with
  `SCEN=k DUMP_AT=frame DUMP_PART=projectiles node tools/twin-sim-test.js ...` (prints both pages' state).

## Online step 2, parts 1-2: snapshots + rollback netcode (no server yet) — details in ONLINE_PLAN.md "Step 2 progress"
- js/14y-sim-snapshot.js (simSave / simLoad / simInputHook / simReplaying), js/15-netplay.js (netStart / netReceive /
  netTick / netStop / netAutoDelay). Main loop: `if (netSession) netTick(); else updateGamePhysics();` — Battle vs AI,
  Shapes Land, Training and bot-filled rooms never start a session, so they run locally with no delay or rollback.
- RULE: new sim state must be in SIM_GLOBALS / SIM_ARRAYS (14y) or on a Fighter, AND in SIM_STATE (00s) for the checksum;
  real-world side effects (coins, saves) inside the sim go through simOnce(key, fn).
- Tests: node tools/rollback-test.js [frames] [scenarios] (must PASS), node tools/netplay-test.js [secs] [lan,near,mid,far,awful].

## Online multiplayer (game v0.84) — details in ONLINE_PLAN.md "Step 2 parts 3-4"
- Peer-to-peer (WebRTC) + Cloudflare Worker matchmaker (server/worker.js, wrangler.jsonc), client js/16-online.js.
- Local test server: `python3 build.py && npx wrangler dev --port 8787` (wrangler 4), then
  `node tools/online-e2e-test.js 1v1|2v2|2v2bots|flow`.
- Workflow: every push to GitHub main redeploys the hosted site + matchmaker (once connected in Cloudflare). Bump GAME_VERSION
  when pushing: rooms refuse players on a different version.
- Display code must use localSlot for "you" (never fighters[0] / slot 0) and localSlot % 2 for "your team".

## Accounts (game v0.90) — name + PIN, progress on the server
- Server: server/accounts.js = `Accounts` Durable Object (SQLite; binding ACCOUNTS in wrangler.jsonc, migration v2).
  NOT D1 (no Cloudflare setup needed). API list at the top of that file. Worker routes /api/account|shop|gacha|pay|admin/*.
- Prices / gacha pool / Shapes Land caps: server/catalog.js is GENERATED from the game data by `node tools/gen-catalog.js`
  (after python3 build.py). RE-RUN IT whenever shop items, prices, gacha items or Shapes Land stages change
  (`CHECK=1 node tools/gen-catalog.js` tells if it is out of date).
- Client: js/17-account.js. Hosted site only (onlineAvailable()); the claude.ai preview / file:// keep the old local save.
  Login screen covers the title until logged in; token in localStorage 'afge_token'. While logged in, pveSave /
  shopSaveOwned / gachaSaveState / saveProfile / trialsSaveDone go to the server (never localStorage); shopBuy, gachaDraw,
  Battle payout (simOnce 'matchPay' -> acctPayBattle) and Shapes Land payout (pveFinish -> acctPayPve) are server calls.
  Creating an account imports the local save once ('afge_imported'). Rooms show the account name (token -> Worker -> aname).
- Limits: 5 wrong PINs = name locked 5 min (20 per IP); 5 new accounts / hour / IP; payouts: 12 s min between Battle
  matches, 5 s between Shapes Land runs, NO daily cap (removed by owner; pay_today still tracked); import capped at 50,000 coins.
- Admin PIN reset (owner): secret ADMIN_TOKEN on the Worker (Cloudflare: Settings > Variables and Secrets), then
  curl -X POST https://<site>/api/admin/reset-pin -H "Authorization: Bearer <ADMIN_TOKEN>" -d '{"name":"Ana","pin":"1234"}'
- Tests (local Worker running, .dev.vars with ADMIN_TOKEN=test-admin-token-1234567890): node tools/accounts-api-test.js,
  node tools/accounts-ui-test.js.

- LIVE claude.ai page = game v0.97 (no accounts / online there: local save). Older note: LIVE v83 = game v0.84 (determinism, rollback/netplay code, online lobby code (online only works on the Cloudflare site),
  Controls list open by default in Customize). Preview v126 = same build.

- The Cloudflare site is THE game now (owner: nobody played the claude.ai link; everyone starts fresh there, no save
  import / export needed). Next: real-world test with friends (1v1 near + farthest pair, 2v2 with bots); accounts later.

## Bottom HUD: only yours (game v0.97)
- The bottom cooldown / ult bar shows only YOUR fighter (.hud-cd.left = localSlot), centred; the opponent's
  (.hud-cd.right) is hidden by CSS in every mode.

## Name locked to the account (game v0.96)
- While logged in, fighterConfigs[0].name = account name (upper case); the Customize name field is read-only for your
  fighter (17-account.js acctLockName + renderForgeUI / updateFighterConfig wrappers). Bots' names stay editable.

## New version screen (game v0.95)
- build.py writes dist/site/version.json; js/16b-version-check.js fetches it (load, every 60 s, tab focus) and shows
  #versionScreen ("New version available · Reload") when it differs from GAME_VERSION. Never mid-match (waits).
  Test: node tools/version-screen-test.js (local Worker).
- build.py also writes dist/site/_headers: Cache-Control no-cache for the page, no-store for version.json, so a
  normal reload always picks up a new release (before this, browsers could keep showing an old cached page).

## Combat tweaks (game v0.93)
- Kensei ult (R) dashes at nearestEnemy(f) (05b) when within dash reach, else mouse / bot aim; Onmyo Stun Orb (Q) locks f.orbTarget = nearest enemy at cast.
- No healing while shielded: canBeHealed(f) (shieldHp > 0 blocks healFighter + Cleric fields; Titan's own Rebirth regen is the one exception).
- Abyssal Dragon Sovereign: horned crown removed.
- v0.94: Titan shields: Q 30% HP (8s), Rebirth ult 60% HP (4s); the gold dome check is maxShieldHp > 50% maxHp.

## Shapes Land Endless (game v0.92)
- Unlocks after all 5 stages. One wave per round (pveEndlessWave(r)), prompt after each round: next round / cash out.
  pveStage = PVE_ENDLESS_INDEX (5) while playing; pveStageDef() gives the current stage or the Endless round.
  2% Golden Triangle per round (+100). Server: pay/pve {stage:'endless', rounds, coins, triangles}, capped by rounds.
  Params PVE_ENDLESS copied to server/catalog.js by tools/gen-catalog.js. Test: node tools/shapes-endless-test.js.

## Gacha wave 2 (game v0.91)
- Two wheels on the gacha screen (tabs): OUTFIT and WEAPON. Both: 0.8% "outfit / weapon OF YOUR CHOICE", 30% effect or
  title, 69.2% nothing; separate 60-draw pity each. The big prize gives a pick (gachaState.pickO / pickW), used in the
  picker (live preview) any time; if everything is owned it refunds 5. Server: /api/gacha/draw {n, wheel}, /api/gacha/pick.
- New outfits (js/12xb): MALE 13 Abyssal Dragon Sovereign, FEMALE 13 Starfall Oracle.
- Gacha weapons (js/12qb): weapon style 3 for every class, item 'gacha:weapon:<CLASS>:3', own designs + glow.
  Whip / pistol go through wrapped drawWhipSkin / drawPistolSkin. Never sold, bots never use them.
- After changing any gacha / shop item: python3 build.py && node tools/gen-catalog.js (server prices + prize lists).

## Art direction decided: taller anime proportions (HISTORY — built and live since, see Current state)
- Owner picked from mock-ups (existing art re-proportioned at runtime in a throwaway page, no code changed):
  MEN ~5 heads tall ("option A": legs ~1.32x, torso ~1.12x, head ~0.8x, a bit slimmer),
  WOMEN ~4.75 heads (legs ~1.25x, torso ~1.1x, head ~0.82x) — very slightly shorter than men.
  Rejected: ~7 heads ("too stretched"), ~6 heads.
- Faces MAY now be redesigned for the new style (the old "never change faces" rule is lifted for this project).
- Hitboxes, reach, movement and all gameplay stay exactly the same (world units, independent of drawing); arenas fit.
- Plan when started: pilot (1 male + 1 female properly redrawn body/limbs + new face + 1 outfit + 1 hair, idle/run/
  attack) on the PREVIEW behind a switch, then convert outfits / hair in reviewed batches.
- Mock script for reference: renders via runtime wrappers around drawArticulatedLegs / drawCoatTails /
  drawSculptedTorso / drawNeckSegment / arm drawers / drawMatureHeadAndFace / drawHairLayer (feet at y +9.5).
