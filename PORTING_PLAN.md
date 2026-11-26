# Roblox Porting Plan — The Best Arena Fighter Game Ever

Brief for building the Roblox version of the web game. Read it before starting any Roblox work, and keep it updated
as decisions change. The web game (this repo) stays the reference for rules and numbers.

---

## 0. TL;DR

- **It is a rebuild, not a port.** Roblox = Luau + a 3D engine + server-authoritative networking. No code or art
  carries over directly. What carries over completely: the **design** (rules, combo system, frame timings, every
  class's stats and Q / Z / R, trials, boons, modes) and all the **numbers**.
- **Look:** 3D, using players' own **Roblox R15 avatars** as the fighters (no character art to rebuild).
- **Camera:** **isometric 3D**, like the web game, with a **personal intro cutscene** close-up at match start
  (only you see yours) that doubles as a **cosmetic line**.
- **Aim:** **auto-aim for everyone** through a **lock-on target** (the web game already has targets), with an
  optional hold-to-aim for placement skills.
- **Structure:** a walk-around **lobby** (queue pads, training dummies, shop, gacha shrine, leaderboards) that
  teleports players to **match servers**.
- **First month:** lobby + 1v1 / 2v2 / FFA (with bots) + Training on **one arena (Shrine)** with **6 classes**
  (Kensei, Titan, Mage, Gunner, Fan, Miko) and their full Q / Z / R.
- **How we work:** a new GitHub repo (`tbafge/arena-fighter-roblox`), code synced into Studio with **Rojo**, and
  Claude running **on your computer** connected to **Roblox Studio through Roblox's official Studio MCP
  connector** (build, run, playtest, read errors). Screenshots (or computer use later) for visual checks.

---

## 1. Decisions made so far

| Topic | Decision |
|---|---|
| Visual style | 3D with Roblox avatars (no pre-rendered 2D sprites) |
| Camera | Isometric 3D, zoom-to-fit; personal intro close-up per player at match start |
| Aiming | Auto-aim for everyone via lock-on; optional manual hold-to-aim for placement skills |
| Platforms | PC, mobile, console (same rules for all) |
| Structure | Lobby place + match servers (teleports) |
| First classes | Kensei, Titan, Mage, Gunner, Fan, Miko |
| Repo | New GitHub repo, separate from the web game |
| Workflow | Claude on your PC + Roblox Studio MCP connector; Rojo for files ↔ Studio |

---

## 2. What carries over and what is rebuilt

| Web game piece | Roblox version |
|---|---|
| Rules, combo system, frame data, damage numbers | **Ported 1:1** (same numbers, converted frames → seconds) |
| Class stats (HP, Power, Atk Spd, Speed, Reach, Ult charge) | **Ported 1:1** (generated from the web `CLASSES` table, §19) |
| Q / Z / R skills | **Ported** (same behaviour and numbers), re-made visually with 3D effects |
| 2D rig + outfit / hair art | **Replaced** by Roblox avatars + procedural poses (§9) |
| Weapons + weapon skins | **Rebuilt** as part-built 3D models (base weapons first, skins later) |
| Arenas | **Rebuilt** as part-built 3D maps (Shrine first) |
| Effects (slashes, trails, Gravity well, Smite pillar…) | **Rebuilt** with ParticleEmitters, Beams, Trails, Neon parts |
| Rollback netcode + Cloudflare rooms | **Replaced** by Roblox servers (§5, §8) |
| Accounts (name + PIN, D1 database) | **Replaced** by Roblox accounts + DataStores (§12) |
| Menus (title, setup, rooms) | **Replaced** by the lobby (§8) |
| Spanish translation | **Ported** into a Roblox LocalizationTable (§11) |
| Bots | **Ported** (same decision logic, §8) |
| Shapes Land / Endless + boons | **Later** (month 2+) |
| Shop, gacha, presets, idle poses, outfits | **Later**, as Roblox cosmetics (§14) |

---

## 3. Tooling and workflow

**On your computer (one-time setup, ~20 minutes, guided):**
1. Roblox Studio.
2. Claude running locally (Claude desktop app or Claude Code).
3. **Roblox's official Studio MCP connector** added to Claude. It lets Claude run Luau in your open place,
   create / edit instances and scripts, insert models, start / stop playtests (depending on version) and read
   the Output window.
4. **Rojo** (Studio plugin + command line). The source lives as files in the GitHub repo and live-syncs into
   Studio, so everything is versioned and nothing is lost if Studio crashes.
5. Optional later: **computer use** in the Claude desktop app, so Claude can look at the Studio viewport itself
   instead of you sending screenshots.

**Day to day:**
- Claude writes code in the repo → Rojo syncs it → Claude runs / playtests through the connector → reads errors →
  fixes. You check in, play builds, and send screenshots for visual feedback.
- Commits and pushes work the same way as now (you say "push").
- Publishing to Roblox: Studio "Publish to Roblox" (you, or Claude through the connector when supported).

**Repo layout (Rojo):**
```
arena-fighter-roblox/
  default.project.json        Rojo mapping
  src/
    shared/                   ReplicatedStorage: data + logic used by both sides
      ClassData.luau          generated from the web game's CLASSES (§19)
      FrameData.luau          attack windows, durations, chain gates, damage
      CombatRules.luau        pure functions: hit tests, damage, meter, time-out verdict
      Skills/                 one module per class (Q, Z, R)
    server/                   ServerScriptService
      Match/                  round flow, state machines, hit confirmation, bots
      Lobby/                  queues, teleports, leaderboards
      Data/                   player profiles (DataStores)
    client/                   StarterPlayerScripts
      Input/                  keyboard / touch / gamepad → actions, lock-on
      Camera/                 isometric cam, intro cutscene
      Rig/                    procedural poses on the avatar (§9)
      Fx/                     effects
      UI/                     HUD, class card, menus
  assets/                     builder scripts for arenas + weapons (part-built)
  tests/                      unit tests + bot-vs-bot simulations
```

---

## 4. Units and the "flat sim" approach

The web game's combat is a **2D floor (x, y) + height (z)** simulation. Roblox arenas are flat too, so the
combat logic keeps that shape: fighters are points on the floor plane with a height, and every hit test is the
same circle / arc / segment math as now. Roblox physics is **not** used for combat (only for decoration).

- **Scale:** web fighters are ~170 units tall; an R15 avatar is ~5.5 studs. → **1 stud ≈ 30 web units.**
  All distances (reach, AoE radii, ranges, speeds) are divided by 30. Example: Kensei reach 118 → 3.9 studs;
  Gunner reach 300 → 10 studs; Mage Blink (map-wide) clamps to the arena edge.
- **Time:** the web sim runs at 60 Hz in frames. Roblox `Heartbeat` is ~60 Hz; logic runs on a **fixed 60 Hz
  step** (accumulator) so frame data stays exact. Frames are kept in the code (readable, matches the web game).
- **Benefit:** the rules can be ported almost line by line and tested against the web game with the same inputs.

---

## 5. Networking and combat authority

Roblox is client–server: the **server is the referee**. The rollback netcode is not ported.

- **Movement:** each client moves its own fighter (instant feel); the server checks speed / teleport limits
  (anti-cheat) and replicates positions to others.
- **Actions:** the client sends **inputs** (pressed action + aim / target) to the server through a RemoteEvent.
  The client plays its own animation and swing **immediately** (prediction).
- **Hits:** decided **only on the server**, using the same frame windows as the web game. To be fair to players
  with ping, the server checks hits against where targets were when the attacker swung (**lag compensation**,
  rewinding positions by the attacker's ping, capped at ~150 ms).
- **Hit reactions** (hitstun, launch, Chase, Dunk, wall splat) are server-driven; clients smooth them visually.
- **Hit-stop and screen shake** are played locally on the clients involved (pure feel, never affects rules).
- **Region:** Roblox matches players to nearby servers automatically. For the friend group (Argentina, Chile,
  Mexico, Colombia…) expect ~60–150 ms; combos are designed with enough leniency (chain gates already 8–9 frames).
- **What will feel different from the web version:** slightly less snappy confirms on high ping, and very tight
  links (parry window 11 frames, Iaido timing) need a small server-side grace window.

---

## 6. Camera and controls

**Camera**
- **Isometric 3D:** high fixed diagonal angle like the web game, gentle follow, **zoom to fit** all living
  fighters (1v1 close, FFA wider). Props between camera and fighters fade out.
- **Personal intro (match start):** during the 3-2-1, your camera does a 2–3 s close-up of **your** avatar doing
  its intro, then swoops up to the isometric view. Only you see yours; nobody waits. Followed by a ~1.5 s versus
  card with everyone's avatar (optional, decide in playtests). Skippable after 1 s.
- **Later close-ups (cosmetic slots):** victory pose, ultimate cut-in, slow-motion kill-cam.

**Controls**

| Action | PC | Mobile | Console |
|---|---|---|---|
| Move | WASD | left thumbstick | left stick |
| Attack / Launch / Guard | LMB / RMB / RMB-hold | buttons | X / Y / LB |
| Q / Z / R | Q / Z / R | skill buttons | RB / RT / LT combos |
| Dash / Jump-Chase / Throw / Break | Shift / Space / C / X | buttons | B / A / … |
| Switch target | Tab or mouse-over | tap an enemy | right-stick flick |
| Manual aim (placement skills) | hold Alt + mouse | hold the skill button + drag | hold the skill + right stick |

**Auto-aim rules**
- Everything aims at your **current target** (lock-on). In 1v1 that is always the opponent.
- Placement skills default relative to the target: Gravity / Smite **on** them, Thorn Lash Swing **through**
  them, Titan charge / Hammer Toss **at** them, Mage Blink **away** from the target (escape) unless aimed manually.
- Manual aim is the same for everyone and gives extra precision (e.g. banking Ricochet off walls).
- Balance watch: Gunner range, Onmyo stun orb, Ricochet homing may need small nerfs with auto-aim.

---

## 7. Classes — first wave (6)

Stats come straight from the web game (HP before perks; % vs base):

| Class | HP | Power | Atk Spd | Speed | Reach (studs) | Ult charge |
|---|---|---|---|---|---|---|
| Kensei | 2000 | — | +16% | +6% | 3.9 | — |
| Titan | 2300 | +14% | −24% | −8% | 4.4 | −35% |
| Miko | 2200 | +10% | −16% | −4% | 4.3 | −5% |
| Mage | 1800 | +2% | +4% | — | 7.8 | — |
| Gunner | 1800 | −2% | +12% | — | 10.0 | +3% |
| Fan | 1840 | −3% | +20% | +4% | 5.0 | +5% |

Skills (same behaviour and numbers as the web game, see `js/08*.js`):

| Class | Q | Z | R |
|---|---|---|---|
| Kensei | Flash Step (5 s) | Iaido Stance (8 s) | Phantom Crossing |
| Titan | Iron Will 30% shield (16 s) | Earthbreaker Charge (9 s) | Titan's Rebirth |
| Miko | Lift Slam (10 s) | Hammer Toss — throws the real hammer (10 s) | Triple Quake |
| Mage | Blink (6 s) | Gravity + recast (16 s) | Astral Ascension |
| Gunner | Repulsor (3 s) | Ricochet Shot (8 s) | Cataclysm Round |
| Fan | Whirlwind (5 s) | Mirror Dance (11 s) | Gale Scar + Gale Vortex recast |

Roblox-specific notes:
- **Mage Blink** is map-wide in the web game. With auto-aim it defaults to an escape (away from target); decide
  whether to cap its range (~15 studs) during playtests (see the balance notes in the conversation).
- **Mirror Dance** "mirror image" = a translucent clone of your avatar (Roblox can clone the character model).
- **Hammer Toss** throws the actual held weapon model and hides it in hand until it returns.
- Remaining classes (Onmyo, Cleric, Whipper, Reaper) follow in month 2, one or two per week.

---

## 8. Game structure

**Lobby place (hub)**
- Spawn plaza (shrine theme) where everyone walks around with their avatar.
- **Queue pads:** 1v1, 2v2, FFA (stand on a pad → joins the queue; party members queue together).
- **Training area:** dummies + the Combo Trials panel (trials 1–6 per class, same as the web game).
- **Class selection + class card** (stats bars, Q / Z / R descriptions, ? help).
- **Leaderboards** (wins per mode; later Endless records).
- Later: **gacha shrine** (walk-up wheel, other players see your pulls), **shop NPC**, Shapes Land portal.
- **Private matches:** Roblox private servers / party invite replaces room codes.

**Match place**
- Reserved server created by the lobby via `TeleportService`; players arrive with their chosen class.
- Same round flow as the web game: 3-2-1 countdown, **99 s rounds, first to 2**, time-out = **more damage dealt
  wins, exact tie → higher % HP**; FFA = last one standing.
- **Bots** fill empty seats (1v1 vs bot, 2v2 with bot partners, FFA with bot rivals). Bot logic is ported from
  `js/10-ai-bot.js` + per-class AI (including Z usage and FFA target spreading).
- After the match: results screen (damage dealt / taken, best combo, ults) → coins → back to the lobby.

---

## 9. Avatars and animation

- Fighters are the players' **R15 avatars**. Avatar size varies a lot, so **hitboxes are fixed per class**
  (not per avatar), and avatars are **scaled to a standard height** in matches.
- **Animation without uploads:** instead of authoring Animation assets (which must be uploaded and owned by the
  game's creator), poses are driven **procedurally** by setting the R15 joints (`Motor6D.Transform`) every frame
  on the client — the same idea as the web game's rig (`js/12-rig-kinematics.js`: target joint angles per state,
  smoothed). The web game's pose tables (ATTACK1–4, HEAVY_LAUNCH, GUARD, DASH, HITSTUN, LAUNCHED…) are the
  starting point. Real authored animations can replace individual moves later.
- Weapons are welded to the right hand; idle-pose cosmetics become alternative pose tables.

---

## 10. Art and effects

- **Arenas:** built by **builder scripts** from parts (blocks, cylinders, wedges, Neon), like the camera mock-up
  (`docs/porting/cam-tilt.png` / `cam-iso.png`). Month 1: Celestial Shrine (day + night lighting). Then Grove, Beach,
  City (cover blocks line of sight, like the web game), Wastelands, Shapes Land.
- **Weapons:** part-built models per class (katana, zanbato, war hammer, staff, rune pistol, war fan, …).
  Weapon skins and gacha weapons later; only the most ornate ones are worth proper meshes (Blender / commission /
  Roblox's AI 3D generator for simple props).
- **Effects:** ParticleEmitters, Beams, Trails, Neon parts and lighting for slashes, sparks, auras, the Gravity
  well, Smite pillar, Ricochet bullet, fox familiar, mirror clone, ultimates.
- **Free Creator Store models** only after checking them (quality and hidden scripts).

---

## 11. UI

- HUD port (ScreenGui): HP bars with delayed-damage flash and shield overlay, round pips, timer, Q / Z / X / R
  chips, hit-chain counter; FFA four-panel HUD with seat colours; 2v2 team layout.
- Class card with the stat bars and the **?** help; combo trial panel; results screen.
- **Mobile layout:** big skill buttons around the right thumb, target-switch tap, cooldown rings.
- **Spanish:** all strings go into a Roblox **LocalizationTable** (EN + ES rioplatense, the current
  translations as the source). Roblox also auto-translates other languages.

---

## 12. Data and accounts

- **Roblox accounts** replace name + PIN.
- **DataStores** hold each player's profile: coins, owned items, gacha pity, trial clears, presets, settings —
  with session locking so two servers never overwrite each other (ProfileStore-style module).
- The web game's accounts are **not migrated** automatically (different platform). Optional later: a one-time
  code from the web game to grant matching cosmetics on Roblox.

---

## 13. Money and Roblox rules

- **Start free:** coins earned by playing (like now). No Robux in month 1.
- If Robux are added later:
  - **Direct sales** (outfits, intros, effects) are simplest.
  - **Paid random items (gacha with Robux)** must follow Roblox's policy: show odds clearly, and respect
    regional restrictions (`PolicyService`). Keeping gacha on earnable coins avoids most of this.
- Keep moderation-safe: player names / text only through Roblox's text filtering.

---

## 14. Cosmetics roadmap

1. **Intro cutscenes** (new): Petal Storm, Thunder Drop, Shadow Step, Dragon Coil, class-themed intros.
2. **Victory poses** + ultimate cut-ins + kill-cam style.
3. **Weapon skins** (from the web game's styles + gacha weapons).
4. **Effects / trails / hit sparks / titles** (from the web game's gacha effects).
5. **Outfits / hair** → Roblox accessories (layered clothing needs UGC creation and upload; later).
6. **Idle poses** → alternative pose tables.

---

## 15. Testing

- **Unit tests** for the pure rules (`CombatRules`, damage, meter, time-out verdict, frame windows) run in Studio
  through the MCP connector; the same cases as the web tools (`tools/ult-test.js`, `tools/z-skill-test.js`,
  `tools/z-trials-test.js`) become Luau tests.
- **Bot-vs-bot simulations** headless on the server (class balance sanity checks, like `tools/class-tournament.js`).
- **Multiplayer:** Studio's local server with 2–4 test clients; Studio's network simulation for added latency.
- **Real playtests** with the friend group every week (the only real test of feel).

---

## 16. Milestones

**Week 0 — setup (1–2 days)**
- New repo, Rojo project, Studio MCP connector working, a published empty experience (lobby place + match place).
- Done when: Claude can create a part in your Studio and read its Output.

**Week 1 — the combat core**
- Fixed 60 Hz combat loop, state machine, movement, dash (i-frames), guard + parry, 4-hit chain, launch, Chase,
  Dunk, air combo, throw, combo break, hitstun / launch / wall splat, ult meter, procedural poses.
- One class (Kensei) on a grey test arena, 1v1 vs a dummy and vs a second test client.
- Done when: the web game's combo trials 1–3 can be performed in Roblox.

**Week 2 — the six classes**
- Kensei, Titan, Miko, Mage, Gunner, Fan: stats, Q / Z / R with effects and part-built weapons.
- Isometric camera + lock-on + auto-aim + manual hold-aim; PC + gamepad + touch controls.
- Done when: every Q / Z / R works and matches the web numbers in tests.

**Week 3 — modes and structure**
- Lobby (spawn, queue pads, training dummies, class picker + class card, leaderboard), teleport to match servers.
- 1v1, 2v2, FFA with bots, round flow, time-out rule, results screen, coins, DataStore profiles.
- Celestial Shrine arena (part-built, day / night).
- Done when: four friends can queue from the lobby into a 2v2 / FFA and return.

**Week 4 — polish and playtests**
- HUD polish, mobile layout, personal intro cutscene + 2 starter intros, sounds, Spanish, combo trials 4–6 for
  the six classes, balance pass from playtests, performance pass on mobile.
- Done when: a public (or friends-only) release is playable end to end.

**Month 2+ (backlog, rough order)**
Onmyo, Cleric, Whipper, Reaper · Grove / Beach / City / Wastelands arenas · Shapes Land + Endless boons ·
gacha shrine + shop · weapon skins · victory poses + more intros · spectating · ranked / seasons.

---

## 17. Risks

| Risk | Mitigation |
|---|---|
| Combat feels laggy at 100+ ms | Client prediction, lag compensation, small grace windows; playtest early (week 1) |
| Avatars of very different sizes | Fixed per-class hitboxes, standard match height |
| Procedural poses look stiff | Start from the web pose tables; replace key moves with authored animations later |
| Mobile performance | Low-detail effects setting (like the web Low graphics), part counts kept small |
| Auto-aim makes some skills too easy | Per-skill auto-aim ranges; balance pass in week 4 |
| Two games to maintain | Generate shared numbers from the web game (§19); decide which is the main game |
| Exploiters (speed / teleport hacks) | Server authority on hits; server checks on movement |
| Roblox policy (paid random items, text) | Coins-only gacha; Roblox text filtering |

---

## 18. Open questions (to decide with you)

1. **Experience name and group:** publish under your account or a Roblox group (a group makes revenue and
   collaborator access easier)?
2. **Public or friends-only** at first?
3. **Mage Blink:** keep map-wide, or cap the range on Roblox?
4. **Versus card** after the personal intro: yes / no?
5. **Which game is the "main" one** long-term (affects where new classes are designed first)?
6. **Robux:** never, later for direct sales, or later including gacha?

---

## 19. Keeping both games in sync

- A small tool in this repo (like `tools/gen-catalog.js`) will **generate `ClassData.luau` and `FrameData.luau`**
  from the web game's `CLASSES`, Z / ULT info and frame constants, so balance changes are made once and copied
  over by running one command.
- Rule changes (combo system, time-out rule, modes) are noted in both repos' notes files.
