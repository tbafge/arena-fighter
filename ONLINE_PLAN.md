# Online Multiplayer Plan — The Best Arena Fighter Game Ever

Use this as the brief when starting (or resuming) the online work. Read it together with the end of
PROJECT_NOTES.md (latest state + workflow).

## 1. Context
- Browser game (HTML/JS canvas). Source = index.html + css/style.css + js/*.js (classic scripts, loaded in order);
  `python3 build.py` inlines everything into ONE file: dist/artifact.html (+ dist/The_Best_Arena_Fighter_Game_Ever.html).
- Players: a small private group (~10 friends) in Argentina, Chile, Mexico, Colombia (sometimes Panama / Uruguay).
  Desktop only (phones / tablets get a "Desktop only" screen); Xbox / PlayStation browsers allowed for later.
- Goal: online 1v1 and 2v2 (up to 4 real players) that feel as seamless and fair as possible, with each friend's
  coins, purchases and fighters kept on a server. No real money anywhere.
- Today the game is hosted as a claude.ai artifact (live: https://claude.ai/artifact/8TXtUKioQAGxQ2YomHG5fY,
  preview: https://claude.ai/artifact/2A2nbTsBG6YyaejWJQAuNu; live = v81). Online play needs our own hosting (section 7).

## 2. What the game has now (all offline, client-side)
- Modes: Battle (AI) 1v1 / 2v2 vs bots (best of 3, 3 difficulties), Battle (Multiplayer) = PLACEHOLDER room
  screen (js/13k-online-setup.js: 5-char room code + Copy, "Join room" field that only shows "coming soon", seats
  wait for players; in 2v2 empty seats can take a random bot and then it plays locally), Training (+ Combo Trials), Shapes Land (solo PvE,
  5 stages x 3 waves: cubes / circles / big shapes), Customize, Shop, Gacha Wheel.
- 10 classes with Q skill + R ultimate, 6 arenas (Shrine, Forest, Beach, City, Wastelands — day/night — and Shapes Land, PvE
  only), 2.5D iso renderer, fixed 60 Hz simulation.
- Economy (all in the browser's localStorage today):
  - Coins `afge_coins`: Shapes Land payouts (per shape + stage bonus + first clear), Battle 30 win / 15 loss.
  - Shop `afge_owned`: outfits 150/300, hair 50/100, weapon styles 150 (46 items); colours free; starter kit free.
  - Gacha `afge_gacha` {pity,total}: 15 coins per draw (x10 = 150); 1% Storm Fist (male outfit), 1% Seraph's
    Grace (female outfit), 30% one of 6 effects/titles (2 dash trails, 2 hit-spark styles, 2 titles), 68% nothing;
    pity: the 60th draw without an outfit = outfit (unowned preferred); duplicates refund 5. Gacha items are for
    your fighter only, never bots. Owned gacha ids live in the same owned set ('gacha:...').
  - Fighters `afge_fighters` (you + 3 bot designs), Shapes Land progress `afge_pve`, trials `afge_trials`,
    language `afge_lang` (EN / ES rioplatense), graphics `afge_gfx`.
- Language: js/00-i18n.js translates at display time (DOM + canvas). Any new UI string (lobby, room codes,
  ping, errors...) needs an English -> Spanish pair there; tools/i18n-coverage.js must stay at 0 misses.

## 3. Netcode strategy: rollback (GGPO-style)
- Every client runs the full simulation locally. Only inputs are sent: a few bytes per player per frame, at the
  full 60 Hz (packets are tiny). The record is already built (js/07-input.js `simInputs[slot]`):
  move (4 WASD bits) + held (Q / LMB / RMB bits) + press (10 bits: 9 actions + direction-tap) + aim POINT ax, ay
  (integers, 2 x int16). Aim is a point, not an angle: Mage teleport / meteors and Cleric AoEs target the cursor spot.
  About 8 bytes per frame per player before compression.
- Local inputs apply immediately (plus a small input delay, below). Remote inputs are predicted (repeat last input);
  when the real input arrives and differs, roll back to that frame and re-simulate forward.
- Needs: save/restore of the full simulation state per frame (ring buffer of ~8–12 frames).
- NO interpolation of opponents (it shows the past and causes "I blocked that!" moments).
- Input delay: automatic from ping — ~1 frame for nearby players, 2–3 frames when a distant player is in the match.
  Optionally a setting.
- Hit-stop / global freezes (ult cut-ins, KO) are part of the simulation, so they roll back like everything else.

### Step 2 progress (parts 1-2 built, no server yet)
- Part 1 — snapshots: js/14y-sim-snapshot.js. simSave() / simLoad(snap): fighters (fields copied, identity kept),
  SIM_GLOBALS (round flow, stats, PvE, RNG, frame, fighters list...), SIM_ARRAYS restored in place (projectiles,
  ground AoEs, healing fields, ult waves, fan trails + the visual particles / shockwaves / callouts so effects don't
  double up). ~0.05-0.1 ms each. simInputHook (inputs come from netplay / a replay instead of the keyboard),
  simReplaying (sounds muted while re-simulating). simOnce(key, fn) = real-world side effects once per match
  (Battle coin payout, Shapes Land payout + save). Test: tools/rollback-test.js (random 1-8 frame rollbacks every
  ~3 frames over full matches must reproduce the straight run exactly; it catches a missing state field).
- Part 2 — rollback session: js/15-netplay.js. netStart({ localSlot, humans, delay, send, onDesync }) right after
  the match starts (frame 0, same JS task), netReceive(msg) for incoming messages, the main loop calls netTick()
  instead of updateGamePhysics(). Input packets carry every unacknowledged local frame (<= 24) => packet loss and
  reordering are harmless. Missing remote inputs are predicted (same move / aim / held, no presses); a different
  real input => load the snapshot before that frame and re-simulate. Max prediction 8 frames (then stall), GGPO-style
  time sync (the side that runs ahead gives up a few ticks), checksum of the confirmed state every 30 frames
  ('ck' messages) => onDesync. netAutoDelay(rtt): 1 frame nearby .. 4 for ~250 ms.
  Messages are JSON objects today ({t:'in', s, f0, in:[[move,ax,ay,held,press],...], ack, fr, adv, ts, echo} and
  {t:'ck', frame, sum}); binary packing can come with the server.
  Test: tools/netplay-test.js — two pages, real 60 Hz main loop, relay with latency / jitter / loss.
  Result (150 s runs, scripted players that change aim every frame = worst case for prediction): all 5 profiles
  (lan 5 ms, near 25 ms, mid 60 ms + 2% loss, far 95±30 ms + 5% loss, awful 140±60 ms + 12% loss) stayed in sync,
  0 desyncs, 60 frames/s, both sides ended with the same score; max correction 8 frames, stalls only on 'awful'.
- Remote humans: simHuman[slot] / isHuman(f) for every gameplay "is this the player?" check (bots only run AI on
  non-human slots); "only your callouts" use localSlot.
- Still to do for online 1v1 (parts 3-4): server (rooms + relay), lobby wiring of the Multiplayer screen (room
  codes, version check, ping + auto delay, both sides start the match with the same seed / configs / arena), and
  the "you = slot 0" display assumptions: left HUD name, victory text + coin payout (use localSlot's team),
  gachaSanitize strips gacha cosmetics from every slot but 0 (remote humans must keep theirs). Desyncs are only
  detected so far (resync by sending a snapshot could follow if they ever show up with real players).

### Step 2 parts 3-4: matchmaker + peer-to-peer (built, game v0.84) — PLAN CHANGE: no VPS
- No credit card => no free South-American VPS. Instead: players connect DIRECTLY (WebRTC, peer-to-peer) and a free
  Cloudflare Worker (no card) does matchmaking + serves the game. Direct is as fast or faster than any server in
  between; rollback has no host advantage. Accounts later = same Worker + D1 database (saves aren't latency-critical).
- server/worker.js + wrangler.jsonc (repo root): Worker "arena-fighter" serves dist/site (built by build.py) and
  /ws?room=CODE&create=0|1&v=VERSION&name=... -> Durable Object Room (SQLite-backed, hibernating WebSockets):
  create / join, refuses wrong version ('version'), unknown room ('no-room'), full (4), code taken, match running;
  host = first player (passes on when the host leaves); seats in join order (0 host, 1 rival, 2 ally, 3 rival 2);
  relays WebRTC signals, host settings ({is2v2, arena, time, arenaRandom, difficulty, bots}), 'start' (setup) and
  'ended'. /api/ice = Cloudflare STUN + TURN when a secret is set: METERED_ICE_URL (Metered Open Relay, free ~20 GB/month,
  no card — the chosen option; Cloudflare's TURN asks for a payment method) or TURN_KEY_ID / TURN_KEY_API_TOKEN (Cloudflare).
- js/16-online.js: Battle · Multiplayer creates a room on the server; Join connects to a friend's code. Every pair
  of players gets a WebRTC data channel (unordered, no retransmits); lower id makes the offer. Ping = median of 9
  data-channel round trips, shown on the seat cards; input delay = netAutoDelay(max ping). Host-only: mode, arena,
  difficulty, bots in empty 2v2 seats (guests get a toast). Start: host sends {seed, is2v2, arena, time, difficulty,
  humans, configs per seat (people's own fighters + cosmetics; random bots for bot seats), version}; every computer
  runs startMatch() + netStart() in the same task. Rematch = host starts again (new seed); Match Setup / Esc back
  to the room; a lost / silent player (5 s) ends the match for everyone with a toast. Online only works from the
  hosted site (not the claude.ai artifact or a local file: Join then says to use the game website).
- "You" is localSlot everywhere on screen: HUD left = your fighter (round pips from your team lead), ally / rival
  HUD, ring colours, target marker, aim reticle, ult cut-in side, victory text + coins (your team), gacha cosmetics
  for every human (visual gacha fields trailPts / trailTick / seraphTick / warTick are skipped by the checksum).
- Tests (need `npx wrangler dev --port 8787` after build.py): tools/online-e2e-test.js 1v1 | 2v2 | 2v2bots | flow —
  real rooms + WebRTC between pages: 1v1 and 2v2bots played to the end in sync with correct per-side payouts,
  4-player 2v2 2.5 min in sync, flow = guest can't start / rematch, rematch restarts all on a new seed, a disconnect
  sends the others back to the room.
- Deploy: Cloudflare dashboard > Workers & Pages > Create > Import a repository (tbafge/arena-fighter), build
  command `python3 build.py`, deploy command `npx wrangler deploy`. Every push to main redeploys.

### First real test (Argentina-Argentina) + tuning (game v0.85)
- Worked, but short freezes + lag. Main cause: the friend's PC ran at 15 FPS (drawing too slow), so its inputs came in
  clumps and it fell behind -> the other player's game waited.
- Fixes: main loop (14) online never throws time away (up to 1 s), up to 30 catch-up steps per frame, skips drawing
  while behind (at most 200 ms without a picture); hidden tab keeps the match running (worker timer, no drawing);
  prediction window 8 -> 12 frames (snapshots 24); time sync waits spread out (1 tick per 4, max 3 per check);
  netAutoDelay ~80% of one-way trip (30 ms -> 1, 60 -> 2, 100 -> 3, 150 -> 4, 200+ -> 5); F3 overlay shows ping,
  input delay, frames guessed ahead, freezes, sync waits, skipped draws, desyncs, corrections; HUD says "Online".
- Measured (tools/netplay-test.js SLOW=1 = one PC at ~15 FPS with 250 ms hiccups; HIDE=1 = alt-tab 4 s): freezes on
  the healthy PC 141 -> 40 (near) and 163 -> 58 (far) frames per 45 s, game speed 55 -> 58.5 fps; alt-tab 233 -> 0.
- Next real test: ask players to press F3 and screenshot the overlay; check chrome "graphics acceleration" on slow PCs.

### Real-world result (v0.89): 4-player 2v2 Argentina + Colombia + Mexico + USA
- Owner: "ran excellently, barely any lag", smooth and responsive; one or two isolated, non-disruptive oddities.
- Online steps 0-3 are DONE and validated with real players. Remaining: optional desync recovery / binary packets
  (only if problems show up), and step 4 (accounts) whenever the owner decides.

### v0.86: seats + frozen tabs
- Lobby: anyone can click "🪑 Sit here" on an empty / bot seat ('seat' message; server refuses taken seats and seat
  changes during a match). E.g. a friend joins (rival seat 1) and sits in the ally seat 2 -> 2 friends vs 2 bots.
  The host's bot flag is cleared for a seat a person sits in.
- Tab switching: Chrome can FREEZE a background tab (Energy Saver etc.: no JS at all, not even the worker ticker).
  That was ending matches (5 s "stopped responding"). Now a silent player pauses the match for everyone with
  "⏳ Waiting for NAME…" (banner after ~1/3 s of waiting), and the match only ends after 30 s of silence or a
  closed connection. When the tab comes back, the match continues in sync (tested by pausing a page's JS 12 s).
- Keys / mouse buttons are released on window blur or hidden tab (no fighter walking on by itself after alt-tab).
- v0.87: host-only "⇄ Swap" on every 2v2 seat card (own card too): pick one, then "⇄ Swap here" on another; the two
  seats trade places (people, bots, empty). Server 'swap' message (host only, lobby only). Works with a full room.
- v0.88 fix: a room with only you + bots froze at the start (_netSend with no peers looped forever). Now a match with
  one human runs as a plain local match (no netplay session; simHuman = your seat), and _netSend returns when there
  are no remotes. Test: tools/online-solo-test.js.
- v0.89: Ready check. Guests' big button = "✋ I'M READY" / "✅ READY TO FIGHT · WAITING FOR THE HOST" (toggle, server
  'ready' message, refused during a match); ✅ after ready players' names; the host's Begin unlocks only when every
  other player is ready ("⏳ WAITING FOR EVERYONE TO BE READY…"). Ready resets when a match starts (Rematch from the
  victory screen still starts straight away). online-e2e-test checks the host is blocked until guests are ready.

## 4. Determinism (prerequisite for rollback) — STEP 1: DONE (see "Step 1 result" below)
- Fixed timestep: done (SIM_STEP_MS = 1000/60 in js/14-main-loop.js; drawing is separate).
- Basic float math (+ − × ÷, sqrt) is IEEE-exact across browsers, so NO full fixed-point rewrite.
- Replace implementation-defined functions in the simulation with deterministic versions: Math.sin, Math.cos,
  Math.atan2, Math.hypot (current counts in sim files 04–11 + 13d: ~134 sin, ~120 cos, ~79 atan2, ~85 hypot —
  many are visual-only and can stay).
- Replace every GAMEPLAY Math.random() with a seeded PRNG (Mulberry32), seed shared at match start. Current
  Math.random() calls: 05-fighter 2, 05b-teams 2, 06-game-state-vfx 5, 08-combat-kit 1, 08b-gunner 7,
  08c-ultimates 19, 08e-reaper 11, 08f-fan 2, 08g-cleric-prayer 4, 10-ai-bot 19, 11-physics-loop 12,
  13d-shapes-land 10, 13i-gacha-items 19 (visual). Classify each: gameplay -> seeded PRNG; visual (sparks,
  particles, petals, gacha trails / sparks / feathers / embers) -> a separate, non-synced generator.
- Inputs: slot 0 reads `keys` / `mouse.world*` directly in ~27 places in the combat code (05–11). All fighters
  (local, remote, bot) must run on a per-frame input record; the keyboard/mouse only FILLS the local record.
  Bots stay deterministic if they use the seeded PRNG (needed for 2v2 with bots, or replays).
- Wall-clock time inside the sim (~4 performance.now / Date.now uses in 04–11, 13d) -> frame counter.
- Separate visual-only state from simulation state wherever they are mixed (particles, callouts, camera shake,
  afterimages, trail points are visual; fighters, projectiles, ground AoEs, healing fields, ult waves, hit-stop,
  timers, round state are simulation).
- Desync detection: every ~30–60 frames each client sends a checksum of the sim state; on mismatch, resync by
  sending the authoritative state snapshot instead of drifting.
- Test harness: two copies of the game side by side with the same inputs must have identical checksums every
  frame (including simulated lag / packet loss / rollbacks). Bonus: deterministic inputs = replays for free.

### Step 1 result (built, game v0.83)
- js/00m-det-math.js: fdlibm ports detSin / detCos / detAtan2 / detHypot (only + - * / sqrt => bit-exact on
  every browser); withDetMath() swaps them into Math only while the sim runs (js/14z-sim-wrap.js wraps
  updateGamePhysics, startMatch, resetRoundState, startPveStage). Drawing keeps native Math. Cost ~0.02 ms/step.
- js/00s-sim-core.js: simRand() (Mulberry32) for gameplay, fxRand() for visuals, seedMatch() at every match /
  Shapes Land start (`nextMatchSeed` = the room's seed online), simFrame counter, simChecksum() (FNV-1a over the
  exact float bits of SIM_STATE: flow globals, fighters, projectiles minus cosmetic tracers, ground AoEs, healing
  fields, ult waves, fan trails, PvE, stats). Visual/static fields skipped: config, classObj, perkObj, blinkTimer,
  muzzleOff (captured by the renderer), lastTracer, visIso.
- Random calls: 41 gameplay -> simRand (AI 10, Shapes Land AI/spawns, 2v2 targeting, bot choices in kits,
  Cleric prayer length, fighter animTime, gun tracer phase), 66 visual -> fxRand (particles, sparks, petals, blink).
- Inputs: js/07-input.js. Events only set bits; simGatherLocalInput() fills simInputs[localSlot] at the start of
  each step, simDispatchPresses() fires every human slot's presses in a fixed order. simHuman[slot] / isHuman(f)
  replaces "slot === 0" wherever the combat code read the keyboard / mouse (aim, Kensei / Mage / Whip / Gunner /
  Reaper / ult aim, throws, Cleric prayer hold, movement, cursor targeting in 2v2). Bots = !isHuman.
- Wall clock: the between-round pause was a 2.3 s setTimeout -> ROUND_OVER_FRAMES = 138 counted in the sim.
  Remaining Date.now / performance.now uses are draw-only (fan plume, prayer ring, ult cut-in banner).
- Test: tools/twin-sim-test.js — two pages, same seed + inputs (bots, a scripted human through the real input
  path, Shapes Land), page A draws at HIGH, page B never draws at LOW; checksums identical every frame.
  Full matches: RENDER_EVERY=6 node tools/twin-sim-test.js 21600 15.
- Still for step 2: save/restore of the sim state (rollback ring buffer) — the SIM_STATE roots are the list of what
  to snapshot; "slot 0 = you" is still assumed in HUD / callouts / camera (visual), which is fine for 1v1 if each
  client maps itself to its own slot or the HUD follows localSlot; Chromium-only so far (Firefox / Safari twin run
  would be a good extra check once the game is hosted).

## 5. Transport & topology
- 1v1: WebSockets through the small server first (simplest, passes any firewall). Peer-to-peer WebRTC later if useful.
- 2v2 (4 players): server relay — every client sends inputs to the server, which forwards them to the others.
  More robust than a 4-way peer mesh. Rollback still runs on each client.
- Start with WebSockets (TCP). If TCP head-of-line stutters show in testing, switch the transport to WebRTC
  DataChannels (ordered: false, maxRetransmits: 0), still relayed through the server (e.g. node-datachannel).
- Binary input packets (or very compact messages).
- Known limit: in 2v2 the slowest link sets the pace; a far player causes more small corrections for everyone.
- Room flow (the UI already exists as the Battle (Multiplayer) placeholder — wire it to the server instead of
  rebuilding it): create room -> share a short room code -> friends join -> pick 1v1 / 2v2, arena (+ day/night),
  teams; everyone's fighter design + equipped cosmetics are sent at match start (cosmetics are visual only).

## 6. Server (one small VPS, ~$5–6/month, e.g. Vultr)
- Location: Santiago if most players are in the Southern Cone; Miami if the group is about half north / half south.
  Have friends run a cloud ping test first.
- Runs: lobby + room codes, input relay, accounts, coins / shop / gacha, saved fighters.
- Stack: Node.js or Bun, plain WebSockets, SQLite on the same box (single file, no maintenance, easy backup).
  Supabase free tier is an alternative if built-in auth / table editor is wanted.

## 7. Hosting, updates & versions
- Put the project in a GitHub repo FIRST (it currently only lives in a cloud container). Then "pushing an update"
  = commit + push; a static host (GitHub Pages / Netlify / Cloudflare Pages) or the VPS serves dist/artifact.html.
  Server code changes need a quick restart (a few seconds).
- Version number: shown on the title screen and sent when joining a room; the lobby refuses matches between
  different versions ("reload to update") — rollback REQUIRES identical code on every client.
- localStorage is per web address: moving off the claude.ai link resets everyone's local coins / purchases /
  fighters. Do the move together with accounts (section 8) or offer a one-time import of the old local save.

## 8. Accounts & economy on the server (last phase)

### BUILT (game v0.90) — see PROJECT_NOTES.md "Accounts". Change vs the design below: storage is a SQLite Durable
### Object (server/accounts.js) instead of D1, so the owner had nothing to set up. Only ADMIN_TOKEN (secret) for PIN resets.
### DECIDED DESIGN (owner): account = NAME + PIN (no passwords, no email)
- One small screen on first launch: Name + PIN (4-6 digits) -> Create account / Log in. The browser then keeps a
  long-lived login token (no typing again on that PC). Same name + PIN on another PC brings everything back.
- Name: 3-16 chars, unique, case-insensitive; shown in rooms / lobbies (instead of the fighter name).
- Storage: Cloudflare D1 (free) bound to the same Worker (server/worker.js). PIN stored hashed (PBKDF2 via WebCrypto,
  per-account salt). Brute-force guard: 5 wrong PINs -> that name locked ~5 min (per name + per IP).
- Server owns: coins, owned items (shop + gacha), gacha pity/total, saved fighters, Shapes Land progress, trials.
  Server performs shop purchases (price check), gacha draws (same odds / pity / refunds, server RNG), Battle payouts
  (30 / 15) and Shapes Land payouts (sanity caps). Client only shows results.
- Forgotten PIN: owner-only admin reset (secret ADMIN_TOKEN on the Worker + a small /api/admin/reset-pin endpoint).
- CONFIRMED by owner: accounts REQUIRED; on account creation, import that browser's current local save ONCE;
  online rooms show the ACCOUNT name. Clearing browser storage = just log in again (progress is on the server).
- Build after the weekly usage reset, in a fresh session: "build accounts from ONLINE_PLAN step 4".
- Simple login (username + password, or a friend code).
- Clearing the browser / a new PC / another browser: with accounts nothing is lost. The browser only keeps a login
  token; clearing it just logs you out, and logging in again (username + password) brings everything back from the
  server. Whatever the login is, it must be RECOVERABLE without the browser (a password or a friend code the player
  can write down) — a browser-only token would be as fragile as today's local save.
- Until accounts exist, progress is local only: clearing site data / cookies for the game wipes coins, purchases,
  gacha and fighters. Stopgap: a "Backup / Restore save" option (export the save as a code or file, import it later).
- Server = source of truth for coins, owned items, gacha pity, saved fighters, Shapes Land progress.
- Server decides gacha draws (RNG on the server, same odds / pity / duplicate refund as now) and shop purchases
  (price checks). The client only shows results.
- Payouts validated by the server: online Battle results come from the match (both clients' checksummed result);
  Shapes Land is single-player, so for ~10 friends a light check is enough (e.g. sane time per stage, cap per day).
- Migration: on first login, import that browser's local save (coins, owned items, pity, fighters) once.
- Cosmetics only (outfits, hair, weapon styles, gacha effects / titles / outfits): no stats for coins, no real money.

## 9. Roadmap
0. DONE: GitHub repo (tbafge/arena-fighter) + version number on the title screen (v0.82).
1. DONE (v0.83): determinism (seeded PRNG, visual RNG split, deterministic trig, input records for every fighter,
   frame counter instead of wall clock, checksums, twin-sim test). Replays are now possible.
2. BUILT (v0.84): online 1v1 + 2v2 — rollback, rooms, auto input delay, ping display, version check (EN + ES), peer-to-peer.
3. BUILT with step 2 (4-player mesh, no relay). Left: real-world test with friends, Cloudflare TURN for players behind strict NATs.
4. BUILT (v0.90): accounts (name + PIN) + server economy (coins, shop, gacha, payouts, fighters, Shapes Land, trials). NO import needed: nobody played the
   claude.ai version, everyone starts fresh on the Cloudflare site (its local save is the only one that matters).
Test each step with real friends (including the farthest pair, e.g. Mexico–Argentina) before moving on.
