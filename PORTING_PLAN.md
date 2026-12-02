# Roblox Porting Plan — The Best Arena Fighter Game Ever

> **Status (Nov 2026):** Week 0 done — Studio connector verified, Rojo 7.7.1 via Rokit synced into Studio
> (bootstrap prints OK), group **Arena Fighter Studio** with a "Tester" role (no testers yet), experience
> **Arena Clash** published under the group (private) with 4 places: Lobby (start), Match, Training, Shapes Land.
> Place IDs live only in `src/shared/PlaceIds.luau`.
> **Week 1 done** (Nov 2026): deterministic sim in Luau (`src/shared/Sim`: fdlibm maths + Mulberry32 RNG checked bit
> for bit against this repo's code, input records, snapshots + checksum) with the shared melee kit (LMB 1-4,
> Heavy Launch, guard / parry, Chase, air combo, Dunk, wall splat, throw, combo break, meter); twin-sim + rollback
> tests pass (61 tests, run in Studio through the MCP connector); playable Training place: Kensei vs the dummy
> with your R15 avatar posed by the sim, PC controls, iso camera, placeholder effects, combo trials 1-3 (4-6 locked
> until Q / Z / R in week 3). Note: current avatar rigs use AnimationConstraint joints (not Motor6D); poses go
> through `.Transform` on either.
> **Week 2 done** (Nov 2026): rollback netcode relayed through the server, as in §5. `src/shared/Net`: Rollback (port
> of js/15-netplay.js on the Luau sim), Referee (server sim that never predicts; a player missing 1 s after the
> others is decided for until they're back; checksum every 30 frames -> "fix" snapshot), Codec (8-byte-per-frame
> buffer packets for UnreliableRemoteEvent, validated server-side, seat stamped by the server). Online 1v1 in the
> Match place (Kensei mirror). Tests: two clients + referee on simulated networks (lan .. 500 ms / 12% loss,
> hitching PC, 3 s freeze) all in sync; real 2-player Studio test at 246 ms round trip: 0 desyncs, max rollback 12,
> "felt smooth" (owner). Studio's network simulator doesn't reach Clients-and-Servers windows: use the Studio-only
> lag switch `src/shared/Net/DebugLag.luau` (keep 0 in commits).
> **Week 3 done** (Nov 2026): the six classes' Q / Z / R (Kensei, Titan, Miko, Mage, Gunner, Fan), same numbers as
> this repo, in `src/shared/Skills/<Class>.luau`, routed by `src/shared/Sim/ClassKit.luau` (Q / Z / R, free
> recasts, ultimate meter + super flash, stagger armor). Also: sim projectiles in `state.projectiles` (hammer,
> ricochet, shells, Fan throw / trail / vortex / mirror), the ranged Chase holds + Dunks (Mage star-bind, Gunner
> gunfire, Fan whirlwind = orbLike, so Onmyo gets it too), sky Chase, combo trials 4-6 for the six classes (they
> unlock from what ClassKit has), class switching in Training (keys 1-6). Lock-on auto-aim (§6) is client-only:
> `src/client/Input/LockOn.luau` writes the target into the input record's aim point (Tab / pointing = switch target,
> hold Alt = manual aim, auto Mage Blink = escape), so the sim and netcode are unchanged. Gamepad
> (`Input/Gamepad.luau`) and touch (`Input/Touch.luau`: floating thumbstick, buttons around the right thumb, Q / Z /
> R fire on release and aim by dragging, tap an enemy to target) feed the same record. 115 tests pass.
> **Balance change (owner, Roblox only):** Mage ranges +40% — LMB / RMB meteors 280 -> 392 (Ascension 784), Launch
> beam 345 -> 483 (`Combat.MAGE_METEOR_RANGE` / `MAGE_BEAM_RANGE`). The web game keeps 280 / 345.
> Left for later: effects are still placeholder parts (real effects + per-class part-built weapons with the week 5
> polish); gamepad untested with a real controller; on phones Training has no class / trial switch buttons yet and
> prompts still name keys ("[SPACE]"); no cooldown rings on the touch buttons.
> **Week 4 code done** (Dec 2026; the live "done when" test still needs the published places, see below):
> rounds in the sim (`Sim/RoundFlow.luau`: 3-2-1, 99 s, first to 2, time-out = more damage dealt, 2v2 / FFA ends,
> stats lines), bots in the sim (`Sim/Bots.luau`: js/10 AI + per-class Q / Z / R + FFA target spreading; rollback-safe),
> the Match place for 1v1 / 2v2 / FFA (`server/Match/MatchServer`: seats from the lobby's teleport data, bots in empty
> seats, referee results, coins 30 / 15, back to the lobby; `client/MatchClient` + `UI/MatchHud`: panels per
> fighter, timer, round pips, banners, results screen), saved profiles (`server/Data`: session-locked ProfileStore,
> coins / class / trial clears / wins per mode, OrderedDataStore leaderboards; in-memory fallback with a warning when
> DataStores are off), the Lobby place (`server/Lobby`: queue pads + Matchmaker (fill with bots after 12 s; 2v2: the
> first two people team up), reserved-server teleports, Training portal, leaderboard board; `client/LobbyClient`:
> class picker), the Celestial Shrine arena with day / night (`server/Arena/ShrineBuilder`), Training on the Shrine
> with a LOBBY button. Tested: 150 unit tests (incl. netcode with 3-4 seats + bots, session locking, matchmaker);
> live in Studio: bot 1v1 / 2v2 / FFA, a 2-player 1v1 (0 desyncs), the lobby queue / picker / board. Studio can't
> teleport between places, so lobby -> match -> lobby needs the published game. Owner to do: enable Studio Access to
> API Services (DataStores), publish all three places from Studio (each needs the Rojo-synced scripts), then play
> lobby -> match -> lobby with friends. Next: Week 5 (polish and playtests).
> **Week 5 done except sounds' upload** (Dec 2026): part-built weapons for the six, real hit effects (particles),
> HUD polish + mobile layout (cooldown covers, device-aware prompts), Spanish for every on-screen text with EN / ES,
> personal intro + versus card, the web game's sounds rendered to WAV (`assets/sfx`; ids still 0 until uploaded).
> **Phase 1 (code part) done** (Dec 2026): a bot takes over a player who leaves mid-match (the referee hands the
> seat to a bot from its next frame and sends everyone the leaver's last inputs; netplay test with a 2v2 leaver,
> 0 desyncs); a settings panel (gear button in the Lobby bar, Training and matches: sound on / off, graphics
> AUTO / HIGH / LOW, language EN / ES; saved on the profile: `muted`, `graphics`); low-detail mode (no shadows,
> arena lights / ambient smoke off, ~1/3 of the particles, no streaks; AUTO = low on touch-only devices or when
> Roblox's graphics slider is low). Still needs the owner: publish + API access, live test with friends, sounds
> upload, a real-controller check.
> **Phase 3, classes done** (Dec 2026): Onmyo, Cleric, Whipper and Reaper ported (Q / Z / R, bots, three trials each,
> placeholder weapons + effects) -> **all 10 classes playable** (`src/shared/Playable.luau` is the one list: lobby
> picker, Training keys 1-9 and 0, profile check, bot picks). The Cleric's basics are now the web game's holy ground
> strikes (aim point, 2% self-heal). 185 tests pass.
> **Phase 3, Shapes Land done** (Dec 2026): the PvE mode in the sim (`Sim/Shapes.luau`: 5 stages x 3 waves of
> cubes / circles + big ones, Endless rounds with a pick of 3 boons or cash out, golden triangle; boons hook into
> stats / meter / cooldowns / damage) and its place (`client/ShapesClient` + `UI/ShapesHud` + `Rig/ShapeView`: stage
> picker, HUD, boon cards, results; `server/Shapes/ShapesServer` + `PveCheck`: run token per start, claims checked
> and capped before paying; profile `pveCleared` / `pveBestRound`); pink gate in the lobby. The arena is a square
> for now (the web one is 12-sided). 195 tests.
> **Phase 3 done** (Dec 2026): shop + Celestial Wheel (`shared/Catalog`, `server/Shop`; web economy; weapon styles
> per class as recolours for now, titles + hit-spark colours as wheel prizes; puppets carry them so everyone sees
> them), cross-server matchmaking (`Lobby/GlobalQueue` on MemoryStore: shared tickets, one leader per mode, local
> fallback without MemoryStore), spectating (`Net/Replay` + `client/Spectate`: the referee's decided frames replayed
> ~1 s behind live; lobby WATCH list; Studio switch `MatchSpectate`), ranked 1v1 (`shared/Ranked`: Elo, tiers,
> 60-day seasons, rating-gap pairing, no bots, leaving = loss). Owner changes (Roblox only): Shrine 30% bigger,
> walking 33% faster. 210 tests. Needs the published game to try for real: MemoryStore, teleports, DataStores.
> Next: phase 4 (visuals), starting with a trial of Roblox's AI generators.

Brief for building the Roblox version of the web game. Read it before starting any Roblox work, and keep it updated
as decisions change. The web game (this repo) stays the reference for rules and numbers.

---

## 0. TL;DR

- **It is a rebuild, not a port.** Roblox = Luau + a 3D engine + client–server networking. No code or art
  carries over directly. What carries over completely: the **design** (rules, combo system, frame timings, every
  class's stats and Q / Z / R, trials, boons, modes) and all the **numbers**.
- **Look:** 3D, using players' own **Roblox R15 avatars** as the fighters (no character art to rebuild).
- **Camera:** **isometric 3D**, like the web game, with a **personal intro cutscene** close-up at match start
  (only you see yours) that doubles as a **cosmetic line**.
- **Aim:** **auto-aim for everyone** through a **lock-on target** (the web game already has targets), with an
  optional hold-to-aim for placement skills.
- **Netcode:** **rollback, relayed through the Roblox server** — the same design as the web game (every client
  runs the deterministic combat sim, only inputs travel; your own actions are instant), with the server relaying
  inputs and running the sim too as the referee (§5). Keeps Argentina ↔ Mexico as smooth as today.
- **Structure:** a walk-around **lobby** (queue pads, shop, gacha shrine, leaderboards) that teleports players to
  **match servers**, a separate **Training** place (like the web game's Training mode) and later **Shapes Land**.
- **First ~5 weeks:** lobby + 1v1 / 2v2 / FFA (with bots) + Training on **one arena (Shrine)** with **6 classes**
  (Kensei, Titan, Mage, Gunner, Fan, Miko) and their full Q / Z / R.
- **How we work:** a new GitHub repo (`tbafge/arena-fighter-roblox`), code synced into Studio with **Rojo**, and
  Claude running **on your computer** (Claude desktop app, Code tab) connected to **Roblox Studio's built-in
  MCP server** (build, run, playtest, read errors). Screenshots (or computer use later) for visual checks.

---

## 1. Decisions made so far

| Topic | Decision |
|---|---|
| Visual style | 3D with Roblox avatars (no pre-rendered 2D sprites) |
| Camera | Isometric 3D, zoom-to-fit; personal intro close-up per player at match start |
| Aiming | Auto-aim for everyone via lock-on; optional manual hold-to-aim for placement skills |
| Platforms | PC, mobile, console (same rules for all) |
| Netcode | Rollback relayed through the Roblox server, server runs the sim as referee (§5) |
| Structure | Lobby place + Match / Training / Shapes Land places (teleports); experience **Arena Clash** |
| First classes | Kensei, Titan, Mage, Gunner, Fan, Miko |
| Owner | A Roblox **group** (decided) |
| Access | **Friends-only** (private, testers by invite / group role) until you decide it's ready to release |
| Mage Blink | **Stays map-wide** — Mage is meant to be powerful |
| Match intro | Personal intro close-up (only you) → **versus card** (everyone's avatar side by side) → 3-2-1; skipping is visual only, the fight starts at the same moment for everyone |
| Main game | **Roblox** long-term; the web game becomes the secondary / legacy version |
| Robux | **Yes, later:** direct sales **and** gacha (following Roblox's paid-random-item rules, §13) |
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
| Rollback netcode | **Ported**: same design, inputs relayed by the Roblox server instead of WebRTC (§5) |
| Deterministic sim (seeded RNG, deterministic maths, snapshots) | **Ported** (required for rollback, §4–§5) |
| Cloudflare rooms / matchmaker | **Replaced** by the lobby + Roblox match servers (§8) |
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
2. Claude running locally: the **Claude desktop app, Code tab**, on the project folder (owner's choice).
3. **Roblox Studio's built-in MCP server** (the old `Roblox/studio-rust-mcp-server` is discontinued): Studio →
   Assistant → ⋯ → Manage MCP Servers → "Enable Studio as MCP server". Connected through a project-level
   **`.mcp.json`** (Studio's "JSON Configuration": `cmd.exe /c "cd /d %LOCALAPPDATA%\Roblox && .\mcp.bat"`).
   It lets Claude run Luau in the open place, create / edit instances and scripts and read the Output.
4. **Rojo 7.7.1**, installed and pinned with **Rokit** (`rokit.toml`); Studio plugin via `rojo plugin install`;
   `rojo serve` on port 34872.
   **GitHub CLI** (`gh`, signed in as the owner) for cloning `arena-fighter` and pushing `arena-fighter-roblox`.
   With Rojo the source lives as files in the GitHub repo and live-syncs into Studio, so everything is versioned
   and nothing is lost if Studio crashes.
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
- **Determinism (required for rollback, §5):** the combat sim must give bit-identical results on every device
  (Windows, Mac, iOS, Android, consoles, and the server). Rules, as in the web game:
  - **seeded RNG** inside the sim (`simRand`), a separate RNG for visuals only (`fxRand`);
  - **deterministic maths**: no engine trig / sqrt in the sim where platforms may differ — use the web game's
    deterministic helpers (tables / polynomial approximations), quantise positions and angles each frame;
  - **no Roblox physics, raycasts, os.clock or `task.wait` timing inside the sim**; collisions with walls / cover
    are the sim's own maths (the web game already does this);
  - the sim state is plain tables, so it can be **snapshotted and restored** (rollback) and **checksummed**
    (desync detection);
  - fixed iteration order everywhere (arrays, never `pairs()` over dictionaries inside the sim).

---

## 5. Networking: rollback relayed through the server

**Why:** the web game feels smooth between Argentina, Mexico and the US because of **rollback** (your own inputs
apply instantly; the other players' inputs are predicted and corrected) and **direct connections**. A standard
Roblox setup (the server decides every hit) would add a full round trip to the server — 150–200 ms from Argentina
to a US server — to every action. So the Roblox version keeps rollback; the Roblox server takes the role of the
Cloudflare relay (Roblox has no direct client-to-client connections).

**How it works**
- **Every client runs the full combat simulation** (§4) at a fixed 60 Hz, exactly like the web game
  (`js/15-netplay.js` is the reference: input delay, prediction, snapshot / restore, re-simulate).
- **Only inputs travel**: each frame's input record (move bits, held / pressed actions, aim / target) — a few
  bytes — sent client → server (UnreliableRemoteEvent, batched with the last few frames for packet loss) →
  server forwards to the other clients.
- **Your own actions are instant** (local input applied on its frame + small input delay of 1–3 frames, tuned
  by ping, like the web game). Other players' inputs are **predicted** (repeat last input) and, when the real ones
  arrive late, the client **rolls back** to that frame and re-simulates — invisible in practice for small delays.
- **Effective delay vs today:** one extra hop (player → server → player) instead of the direct line. With a US
  server that is roughly +30–60 ms compared with today, and rollback hides most of it.
- **The server also runs the simulation** with everyone's inputs (it is just another "client" that never
  predicts — it waits for real inputs). It is the **referee**:
  - every client sends a **checksum** of its sim state every second; a client that disagrees with the server is
    corrected by a **state snapshot from the server** (desync recovery, and it stops modified clients);
  - match results, damage stats, coins and rewards come **only from the server's** simulation;
  - inputs are validated (rate, legal values) — a client cannot "teleport" or deal fake damage, because damage
    only exists inside the shared sim.
- **Slow devices / hidden window:** same protections as the web game (catch-up steps, stall window, the server
  waits a bounded time for a player before marking their inputs as "neutral").
- **Spectators** receive the input feed with a 1 s delay and run the sim locally (the web game's spectating, §8).
- **Avatars and effects follow the sim** (§9): the sim decides positions and states; the client renders them.
  Rendering is not part of the sim, so effects, particles and camera can use any Roblox features.
- **Bots** are part of the sim (deterministic AI using the sim RNG), so they work identically on every client.

**What this costs**
- About **one extra week** in the plan (determinism discipline from day one, rollback session, server referee).
- Everything in the sim must be written carefully (§4 rules). The web game's **twin-sim and rollback tests** are
  ported to keep it honest (§15).

**Server location:** Roblox places servers automatically; developers can't pick a region. With rollback, where the
server is matters much less, because the delay is hidden instead of felt.

---

## 6. Camera and controls

**Camera**
- **Isometric 3D:** high fixed diagonal angle like the web game, gentle follow, **zoom to fit** all living
  fighters (1v1 close, FFA wider). Props between camera and fighters fade out.
- **Personal intro (match start):** during the 3-2-1, your camera does a 2–3 s close-up of **your** avatar doing
  its intro, then swoops up to the isometric view. Only you see yours; nobody waits. Followed by a ~1.5 s
  **versus card** with everyone's avatar side by side (four-way in FFA).
- **No head start from skipping:** the intro and versus card are pure presentation on each client. The fight
  starts on a **fixed simulation frame** set by the server for everyone (the sim ignores all inputs before it).
  Skipping (allowed after 1 s) only cuts your camera to the arena early and shows the remaining countdown; you
  can't move, attack or charge anything until the shared "FIGHT!" frame.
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
- **Mage Blink stays map-wide** (decided: Mage is meant to be powerful). With auto-aim it defaults to an escape
  (away from the target); with manual aim it goes anywhere in the arena, like the web game.
- **Mirror Dance** "mirror image" = a translucent clone of your avatar (Roblox can clone the character model).
- **Hammer Toss** throws the actual held weapon model and hides it in hand until it returns.
- Remaining classes (Onmyo, Cleric, Whipper, Reaper) follow in month 2, one or two per week.
- **Mage ranges are +40% on Roblox** (owner's balance call, Nov 2026): meteors 392 (web 280), Launch beam 483
  (web 345). Other numbers match the web game.

---

## 8. Game structure

**Lobby place (hub)**
- Spawn plaza (shrine theme) where everyone walks around with their avatar.
- **Queue pads:** 1v1, 2v2, FFA (stand on a pad → joins the queue; party members queue together).
- **Training portal** → the Training place (below).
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

**Training place** (owner's decision: separate, like the web game's Training mode)
- Solo: you + the training dummy, always-full ult meter, the Combo Trials panel (trials 1–6 per class, same as
  the web game), switch class / arena without going back to the lobby. No coins.
- Same combat code as the Match place (shared modules), so trials test exactly what matches play.

**Shapes Land place** (month 2+): the PvE stages + Endless with boons.

**Place IDs:** one module, `src/shared/PlaceIds.luau` (universe + Lobby / Match / Training / Shapes Land); nothing
else hard-codes them. Each place gets its own Rojo project sharing `src/shared` (set up in week 4).

---

## 9. Avatars and animation

- **The sim drives the avatars:** avatars are anchored (no Roblox character physics in matches); every rendered
  frame the client places each avatar at the sim's position / height / facing (interpolated between sim frames)
  and poses it from the sim state.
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

- **During friends-only testing:** coins earned by playing (like now), no Robux.
- **Robux (decided: yes, both):**
  - **Direct sales**: intros, victory poses, weapon skins, effects, later outfits / accessories (developer
    products / passes).
  - **Gacha with Robux** (paid random items) must follow Roblox's rules:
    - show the **exact odds of every item before purchase** (the web game's wheel already lists odds);
    - check **`PolicyService:GetPolicyInfoForPlayerAsync`** and **hide / disable paid spins** for players in
      regions or age groups where paid random items are restricted (they can still spin with earned coins);
    - keep **pity** (guaranteed item after N spins) — players appreciate it and it is good practice;
    - keep an **earnable path** (coins from playing) for the same pool.
  - Re-check Roblox's current monetization and paid-random-item policies right before enabling Robux; they change.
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
- **Determinism tests** (ported from `tools/twin-sim-test.js` and `tools/rollback-test.js`): two sims fed the same
  inputs must match every frame; random rollbacks + re-simulation must reproduce the match exactly. Run on PC and
  on a phone (Studio's device emulator + a real device playtest) to catch platform maths differences.
- **Bot-vs-bot simulations** headless on the server (class balance sanity checks, like `tools/class-tournament.js`).
- **Multiplayer:** Studio's local server with 2–4 test clients; Studio's network simulation for added latency
  (incoming replication lag) to test rollback at 100–250 ms.
- **Real playtests** with the friend group every week (the only real test of feel).

---

## 16. Milestones

**Week 0 — setup (1–2 days)**
- Create the Roblox **group** (owner of the experience) with a "Tester" role for friends.
- New repo, Rojo project, Studio MCP connector working, a published empty experience (lobby place + match place).
- Done when: Claude can create a part in your Studio and read its Output.

**Week 1 — the combat core**
- Fixed 60 Hz combat loop, state machine, movement, dash (i-frames), guard + parry, 4-hit chain, launch, Chase,
  Dunk, air combo, throw, combo break, hitstun / launch / wall splat, ult meter, procedural poses.
- Built **deterministic from the start** (§4): sim RNG, deterministic maths, plain-table state, snapshot / restore,
  checksum; avatars driven by the sim.
- One class (Kensei) on a grey test arena, 1v1 vs a dummy (offline).
- Done when: the web game's combo trials 1–3 can be performed in Roblox, and the twin-sim test passes.

**Week 2 — rollback netcode**
- Input records, UnreliableRemoteEvent relay through the server, input delay, prediction, rollback +
  re-simulation, server-side referee sim, checksums + desync recovery, slow-client handling.
- Done when: two test clients at 150–250 ms simulated latency play a smooth 1v1 with 0 desyncs, and the
  rollback test passes.

**Week 3 — the six classes**
- Kensei, Titan, Miko, Mage, Gunner, Fan: stats, Q / Z / R with effects and part-built weapons.
- Isometric camera + lock-on + auto-aim + manual hold-aim; PC + gamepad + touch controls.
- Done when: every Q / Z / R works and matches the web numbers in tests.

**Week 4 — modes and structure**
- Lobby (spawn, queue pads, Training portal, class picker + class card, leaderboard), teleport to match servers
  and to the Training place.
- 1v1, 2v2, FFA with bots, round flow, time-out rule, results screen, coins, DataStore profiles.
- Celestial Shrine arena (part-built, day / night).
- Done when: four friends can queue from the lobby into a 2v2 / FFA and return.

**Week 5 — polish and playtests**
- HUD polish, mobile layout, personal intro cutscene + 2 starter intros, sounds, Spanish, combo trials 4–6 for
  the six classes, balance pass from playtests, performance pass on mobile.
- Done when: a public (or friends-only) release is playable end to end.

**After week 5: roadmap (owner's order, Dec 2026; replaces the old backlog list)**
Art: no artist; all art is generated with Roblox's own AI tools (meshes, textures, materials, avatars, animations,
scenes) plus part-built models and particles. Until phase 4, art stays placeholder.
1. **Finish functionality:** settings panel (mute, low detail, language), mobile performance pass + low-detail
   mode, a bot takes over a player who leaves mid-match; owner publishes Lobby / Match / Training and enables API
   access; live test with friends (lobby -> match -> lobby, saving, teleports) and fixes; sounds uploaded (the 11
   WAVs in assets/sfx, ids into SoundIds.luau); a real-controller check.
2. **Balance pass** from those playtests.
3. **Functional backlog, placeholder art:** ~~Onmyo, Cleric, Whipper, Reaper~~ (done) · ~~Shapes Land + Endless boons~~ (done) · ~~shop +
   gacha systems (coins get a use; placeholder items) · cross-server matchmaking (MemoryStore; needed for public) ·
   spectating · ranked / seasons~~ (all done, Dec 2026).
4. **Visuals for everything at once** (all 10 classes): first trial each Roblox generator; then skill effects,
   animation, bot avatars, weapon meshes, HUD art, lobby + arena dressing.
5. **Art content:** weapon skins, victory poses, more intros, gacha items, more arenas (Grove / Beach / City /
   Wastelands), built on phase 4's look and generator workflow.

---

## 17. Risks

| Risk | Mitigation |
|---|---|
| Combat feels laggy at 100+ ms | Rollback (own inputs instant, others predicted); tune input delay by ping; playtest in week 2 |
| Desyncs between devices (maths differs by platform) | Deterministic maths + quantisation (§4), checksums, server snapshot recovery, cross-device tests |
| Rollback re-simulation too heavy on phones | Keep the sim lean (no rendering in it), cap the rollback window (as on the web), profile on a phone early |
| Avatars of very different sizes | Fixed per-class hitboxes, standard match height |
| Procedural poses look stiff | Start from the web pose tables; replace key moves with authored animations later |
| Mobile performance | Low-detail effects setting (like the web Low graphics), part counts kept small |
| Auto-aim makes some skills too easy | Per-skill auto-aim ranges; balance pass in week 5 |
| Two games to maintain | Roblox is the main game; shared numbers generated by a tool (§19); web game gets updates when convenient |
| Exploiters (modified clients) | Server runs the sim as referee: results, damage and rewards only from the server; input validation; desync = server snapshot wins |
| Roblox policy (paid random items, text) | Coins-only gacha; Roblox text filtering |

---

## 18. Decisions log (former open questions)

1. **Owner:** a Roblox **group** (decided). The game, its assets and its income belong to the group; friends get
   access through a "Tester" role. The group is created in week 0, before the experience is published.
2. **Access:** **friends-only** until you decide it's good enough to release.
3. **Mage Blink:** **keep map-wide.**
4. **Versus card:** **yes** — after your personal intro, ~1.5 s screen with everyone's avatar side by side
   ("LONG CHEN vs BOSSU_99"; four-way in FFA). Skipping is **visual only**: the fight starts on the same
   server-set frame for everyone, so nobody gets a head start (§6).
5. **Main game:** **Roblox.** New classes and big features are designed for Roblox first; the web game gets
   balance updates when convenient (§19).
6. **Robux:** **yes, for direct sales and gacha**, after the friends-only phase, following §13.

---

## 19. Keeping both games in sync

- **Roblox is the main game** (§18). At the start, a small tool in this repo (like `tools/gen-catalog.js`)
  **generates `ClassData.luau` and `FrameData.luau`** from the web game's `CLASSES`, Z / ULT info and frame
  constants, so the port starts from exactly the current balance.
- After the port, the **Roblox repo becomes the source of truth**; the tool can be reversed (Luau data → web
  `CLASSES`) if you want the web game to keep receiving balance changes.
- Rule changes (combo system, time-out rule, modes) are noted in both repos' notes files.
