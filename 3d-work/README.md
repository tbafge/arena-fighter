# 3D work: custom outfits, sleeve fixes, hair pilot (for Astra)

## Read this first: note for Astra (GPT 6.3)

**The owner's decision.** The owner compared your Classic Maid with the outfits Claude built
(`previews/maid_vs_claude_outfits.jpg`) and prefers your rendering. So:

- **Use your own workflow**, the one you used for the Classic Maid (`tools/couture/maid.py`), for every outfit you build or rebuild.
- **The quality bar is the Maid.** Every outfit should look as clean and finished in game as the Maid does.
- **Use the Claude-made outfits only where they are useful or save you work, and never in a way that lowers that quality.** If reusing something would cost quality, ignore it and build that part your way.
- Nothing in this folder is final art. Treat it as reference material, not as a base you have to keep.

### What was done here

1. **25 custom outfit records** in the test build (§3):
   - 5 Tripo conversions, fitted to the bodies;
   - 16 regular outfits built in Blender;
   - 4 gacha outfits built in Blender (§4c).
2. **Sleeve fix:** the Tripo sleeves were re-centred on the arm and given proper arm weights (§4).
3. **Perfection scan:** 21 outfits rendered from six angles plus walk and attack, and every defect found was fixed (§4b).
4. **Hair:** one pilot style (M9) is kept. A second round was rejected and scrapped, and hair is on hold (§5).
5. **Tools** for building, encoding, patching the V25 HTML and testing in game (§6).
6. **Comparison with your Maid** (below). After it, Claude made a pilot rebuilding Seraph's Grace "the Maid way" (flat colours, fuller shapes, gold from your embroidery sheet). The owner scrapped it, because they want you to do this in your own workflow. It is not in this folder.

### How the Claude outfits compare with the Maid

These come from in-game renders with the same camera and angles. The gap comes from how the outfits are built, not from mesh size: the Maid is 21.7k vertices, and the Claude outfits range from 4.2k to 28.5k.

| | Classic Maid (Astra) | Claude outfits |
|---|---|---|
| Colour | flat colour codes 19–23 under the toon light, so it reads crisp and anime | painted textures with baked shading, through a custom dye path (codes 24–29), which turn muddy and blotchy at game distance |
| Shape | designed, exaggerated volumes: puffed sleeves, bell skirt over a petticoat, big back bow | mostly shells offset from the body, so garments hug it |
| Edges | every edge finished: ruffles, double gold hem lines, a hand-drawn lace illustration on the apron | thin gold tubes that can read as wire |
| Details | few, big and high-contrast | many small ones that blur at game distance |
| Surfaces | clean parametric grids | some pieces (trousers, boots, feet; in 15 of the 20 Blender outfits) are voxel-remeshed and lumpy |
| Skirt motion | `pleat` bones | `skirt2`, `robe` or `leg` bones |

### What might save you work (only if it doesn't cost quality)

- **Fit reference.** Each Claude outfit is already shaped to the male body (the sculpted one in `morph/buff.npz`) or the female body, with layers pushed apart so nothing pokes through, and was checked in idle, walk and attack. You can import a mesh as blocking or fit reference: decode a record with `tools/outfit_decode.py`, or regenerate it from `tools/<name>_blender.py`.
- **2D-to-3D breakdown.** Each script's header lists how its 2D design was split into 3D pieces, with their positions and proportions.
- **Rigging.** The bone region of every piece and the skin hide masks are in each record (format in §3).
- **In-game testing.** `tools/closeup.js` and `tools/scanrun.sh` render any outfit, yours included, from six angles plus walk and attack (§6).
- **Engine facts found along the way** (§4c):
  - `wardrobeFx()` already draws the gacha backdrops in 3D (the M13 dragon and aura, the F13 moon and constellation, the M12 lightning bolts), so don't model them.
  - An outfit with a custom record skips `dressModel()`, so a halo or wings have to be in the mesh.
  - Under the high in-match camera, surfaces facing forward fall into the shadow ramp.
  - The toon `paint()` leaves only codes 15 and 6 unshaded.

**Probably not worth reusing:**
- the baked textures and the custom dye path;
- the remeshed pieces;
- the 5 Tripo conversions (Shirtless Brawler, Shinobi, Kunoichi, Celestial Ruqun, male Military Officer). They are AI-generated meshes with messy surfaces and clustered textures, so they're quicker to make from scratch.

**Rough triage, if you do reuse:**

| Effort | Outfits | Why |
|---|---|---|
| Light | Executive Suit, Academy, Tang Vest, Tang Top, Club Qipao, Officer Greatcoat (F), Street Crop, Jianghu Wanderer, Sovereign Haori, Lamellar, Storm Fist, Abyssal | Fitted or tailored shapes that already read well. Mostly colours, gold and edges change |
| Heavy | Seraph, Starfall, Gothic Rose, Astral Valkyrie, Shrine Maiden, Hanfu, Phoenix, Asura Monk | The main garment's volume is the problem. Fit, rigging and accessories carry over; skirts and robes get rebuilt |
| From scratch | the 5 Tripo conversions | see above |

### About the patched build

- `tools/tripo_patch2.py` adds the Claude records to `tripoOutfits`, plus a custom dye shader path that runs only for records with the dye flag (record field 6).
- Your Maid and couture paths are unchanged. The Maid's code-27 lace still takes your original branch, and it renders correctly in test 11.
- To put one of your outfits in place of a Claude one, remove that key from the outfit list in `tripo_patch2.py` (and its palette), or skip these patches altogether.

---

## This branch (`astra-customize`): new Customize screen and Guide (test 12)

**Open first:** `builds/Shrine-Combat-V25-test12.html`. Click **Open Forge** in the V25 launcher, or use the title menu (**Customize**, **Guide**).
It's test 11 (the Claude outfit models, so the screen can be judged with the new models) plus the patch below.
The patch itself doesn't depend on those models: it also applies to the untouched V25.

### What the owner asked for

1. **Customize, remade from the owner's sketch:**
   - left side: a big **CUSTOMIZE** title, icon tabs, a divider and a grid of cards;
   - right side: the fighter **bigger, not spinning but rotatable**, with **zoom + / −** and a **pose button** (standing / sitting / special poses).
2. **The class description and the controls leave Customize.** They go into a new menu button, "maybe more detailed": the **Guide**.
3. **Try-on.** Shop items you don't own can be previewed in Customize like the gacha ones.
   - While something unowned is on, **DONE becomes BUY** (shop) **or PULL** (gacha) and takes you to where you get it.
   - The item is never usable until you own it.

### Files

| Path | Contents |
|---|---|
| `customize/customize.js` | the screen, stage, poses and bench, try-on, Guide, Spanish strings |
| `customize/customize.css` | Customize + Guide styles (scoped to `#forgeOverlay.cz` / `#guideScreen`) |
| `tools/customize_patch.py` | `IN.html OUT.html [customize-dir]`: injects the two files and adds the hooks below |

The patch adds six small hooks to V25. Nothing touches the simulation.

| Hook | What it does |
|---|---|
| `turntableAngle += 0.008` | becomes `czSpinStep()`: no spin while the new Customize is open; drag plus inertia instead (the Shop turntable still spins) |
| `renderArenaAndScene` | the Forge branch first calls `czDrawStage(ctx, W, H)` |
| 3D layer `draw()` | calls `czSceneHook(T, scene, slots, view)` before `effects.finish`: adds the bench mesh, sharing the fighter's transform |
| `drawCharacterPreview` model | `hideItem` while sitting |
| `drawCharacterPreview` draw | `layer.draw(...)` gets `bench` |
| preview tile height | clamped to the canvas (big zooms used to render a tile taller than the screen every frame) |

Everything else wraps the game's own functions: `updateFighterConfig`, `renderForgeUI`, `_applyForgeSection`, `openForge`, `forgeDone`, `forgeBack`, `selectForgeTab`, `randomizeCurrentFighter`, `gachaPick`, `closeGacha`, `hideAllScreens`, `idlePoseFor`.
So shop locks, presets, gacha effects, account name lock and translations keep working.

### How it works

- **Cards.** Outfits and hairstyles show 3D thumbnails rendered with `drawCharacterPreview`:
  - outfits full body, hairstyles head and shoulders, both in your current colours;
  - cached by look and rendered one per frame.
  - Class cards show their role.
- **Stage and zoom.**
  - Four zoom levels: full body, three-quarter, upper body, face.
  - Framing uses the *visible* model height: the 3D scene squashes height by `Z_SCALE` 0.85, so men are about 146 units tall and women about 138, not 169.
  - The mouse wheel zooms over the stage; over the panel it still scrolls the list.
- **Poses.**
  - **Standing** is the equipped idle.
  - **Sitting** is a rig sample that the 3D leg IK solves into thighs level and shins upright (`bobY` 61.5 → drop 32; hips −1.57, knees 1.07), hands on the thighs, weapon hidden. It sits on a small wooden trestle bench (vertex colours, in body space, seat at y −93.5).
  - **Special poses** are the gender's idle poses (🎰 if not owned; preview only).
  - **Action poses** are the old test poses: stride, attack, parry, hurt, ultimate.
  - Sitting is 3D only.
- **Try-on.**
  - Clicking an unowned outfit, hairstyle, weapon style, gacha outfit, gacha weapon or gacha effect previews it on the stage. The config is never changed, and other changes (colours...) keep the preview on.
  - The card gets a 👁 badge, a bar shows "Preview · name", and ✕ stops it.
  - DONE becomes 🛒 **BUY · price** (`openShop(item, 'FORGE')`) or 🎰 **PULL** (`openGacha('FORGE')` on the outfit or weapon wheel). `closeGacha` now returns to Customize when it came from there.
  - Back in Customize: equipped if you got it (the Shop already equips on purchase), otherwise the preview is back.
  - Back, switching fighter or Randomize drop the preview. Bots don't use it: they can already wear shop items, and gacha items are player-only.
- **Guide** (title menu → 📖 Guide).
  - **Classes:** all 10, each with:
    - stat bars with what each stat means;
    - basic attacks, Q / Z / R with cooldowns;
    - weapon styles;
    - a 3D portrait;
    - "Use this class" (opens Customize with it);
    - all soul perks.
  - **Controls:** grouped, with the real numbers from the code:
    - guard ~0.5s, and a hit in its first 0.2s is parried;
    - dash invincible 0.3s, 0.8s cooldown;
    - combo break only while being comboed, 12s cooldown;
    - throw only grabs a guarding or parrying enemy;
    - Launch → Chase → Dunk / Air Finisher;
    - system keys.
- **Spanish.** Every new string has a rioplatense entry. They're added to `_esExact` / `_esLower` at load, because those maps are built once from `ES`. The idle-pose names, untranslated in the base game, were added too.
### Tests

The tests drive the V25 launcher ("Open Forge"), use software WebGL and save screenshots.

```bash
node tools/customize_shots.js /abs/build.html OUTDIR [fighter,outfit,hair,colors,zoom,posemenu,sit,sitrot,sitgal,female,guide,keys,title,es]
node tools/customize_tryon_test.js /abs/build.html OUTDIR
```

- `es` also lists any text left untranslated. What's left is the same in both languages: names, keys, "Presets".
- The try-on test prints each step's state: config vs stage, DONE label, preview bar. It walks preview → BUY → Shop → bought → back equipped, PULL → wheel → back with the preview, gacha weapon, ✕, a locked effect, a locked hairstyle, then Back.

**Known limits:**
- 2D mode (V key) wasn't tested with the new screen.
- The Tripo Celestial Ruqun drapes messily when sitting.

**Previews:** `previews/customize_before_after.jpg`, `previews/customize_features.jpg`, `previews/guide_screens.jpg`, `previews/tryon_flow.jpg`.

---

**What this is:** work done in Claude Code sessions on top of the V25 3D build (`Shrine-Combat-V25`), while
Astra was unavailable. Everything here patches the single-file V25 HTML. None of it is merged into the game's
`js/` code or into `main`.

**Open first:** `builds/Shrine-Combat-V25-test12.html` on this branch (test 11 + the new Customize and Guide). It's self-contained, so open it in a browser and pick the outfits below in the Forge.

**Owner status:**
- 25 custom outfits are in the test build. The first 13 are approved as test builds.
- The 8 newer Blender outfits (table in §3) were requested by the owner in batches.
  - Executive, Gothic, Hanfu and Street Crop: the owner reviewed Hanfu ("too wide", "stuff peeking through"); both points are fixed (`previews/hanfu_fix_slimmer_no_pokethrough.jpg`).
  - The "regular 4" (Academy, Asura Monk, Astral Valkyrie, Shrine Maiden) were just delivered and are waiting for the owner's review (`previews/regular4_before_after.jpg`).
- The 4 gacha outfits (female 12 Seraph's Grace, female 13 Starfall Oracle, male 12 Storm Fist, male 13 Abyssal Dragon Sovereign) are now built in Blender (test 11). The owner asked for them to "feel premium". They were just delivered and are waiting for the owner's review (`previews/gacha_before_after.jpg`). See §4c.
- Hair: the M9 pilot is kept, with the owner's two fixes (fringe less open in the middle, sides covered). A second round of seven leaf-built styles was rejected and scrapped ("the hairs weren't turning out good"); the owner moved the work to outfits. See §5.
- The owner asked for the Officer's arm to be fixed and for all other outfits to be checked for the same problem. Done (see "Sleeve fix").
- The owner asked for a "perfection scan" of all outfits from multiple angles, with everything off fixed. Done in test 10 (see "Perfection scan").
- The owner then compared Astra's Classic Maid with the Claude outfits and prefers Astra's rendering. Astra should use her own workflow, at the Maid's quality (see the note at the top).
- The owner sketched a new Customize screen, asked for a Guide and a try-on with BUY / PULL. That's this branch (test 12, see the section at the top); waiting for the owner's review.

---

## 1. Rebuild the test page

Run from `3d-work/`. The first three steps give test 11; the fourth adds the new Customize and Guide. Together they reproduce `builds/Shrine-Combat-V25-test12.html` byte for byte.

```bash
python3 -I tools/tripo_patch2.py brawler glb2 out_j.html
python3 -I tools/weights_patch.py out_j.html glb2/garment_weights.json out_k.html
python3 -I tools/hair_patch.py out_k.html leafout out_l.html
python3 -I tools/customize_patch.py out_l.html builds/new.html
```

What each step does:
- `tripo_patch2.py` takes `brawler/V25.html` (the untouched V25 upload) and adds the 25 outfits, dye maps, sculpted body, default palettes and shader/bind changes.
- `weights_patch.py` adds per-vertex garment bone weights.
- `hair_patch.py` adds hair styles from `leafout/` (only the M9 pilot for now).

The records in `glb2/` already include the post-fixes from `tools/scanfix.py` (§4b). `glb2/scanfix_applied.json` logs which steps were applied, so running it again changes nothing.

If you regenerate one of those records (from its Blender script or the Tripo converter):
1. Remove its tags from the log.
2. Re-run `python3 tools/scanfix.py glb2 dye`.

## 2. Folder map

| Path | Contents |
|---|---|
| `brawler/V25.html` | the V25 build as uploaded (base for every patch) |
| `brawler/base0.npz`, `base1.npz` | VRoid section of the male / female body: `p` positions, `n` normals, `m` material, `reg` region, `faces` |
| `glb/` | outfits as first converted: `*.json` records, Tripo source `*.glb`, `buffMorph.b64` |
| `glb2/` | same outfits after the sleeve fix (used by the builds) + `garment_weights.json` |
| `dye/` | dye maps (`*_dye.png`) and original palettes (`*_dye.json`) for the Tripo outfits |
| `morph/buff.npz` | sculpted male body (Brawler / bare-arm outfits) |
| `leafout/` | hair styles in game format (pilot `M9_Mullet_Wolf_Fade.json`) |
| `tools/` | all scripts (see §6); `tools/scrapped_hair_v1/` = first hair attempt, rejected by the owner |
| `previews/` | before/after sheets and scans referenced below |

## 3. The outfits

Each outfit's key is gender/outfitId.

**Tripo conversions:**

| Key | Outfit | Verts |
|---|---|---|
| 0/1 | Shirtless Brawler | 4.2k |
| 0/4 | Shinobi | 11.9k |
| 1/4 | Kunoichi Battle Suit | 9.4k |
| 1/9 | Celestial Ruqun | 7.9k |
| 0/10 | Military Officer (male) | 7.5k |

**Built in Blender:**

| Key | Outfit | Verts |
|---|---|---|
| 0/11 | Tang Vest | 13.3k |
| 0/5 | Sovereign Haori | 11.2k |
| 0/8 | Lamellar General | 13.6k |
| 0/9 | Jianghu Wanderer | 9.8k |
| 1/2 | Club Qipao | 13.2k |
| 1/8 | Phoenix Armor | 12.8k |
| 1/11 | Tang Top | 7.9k |
| 1/10 | Officer Greatcoat (female) | 13.1k |
| 0/6 | Executive Tailored Suit | 8.0k |
| 1/7 | Gothic Rose Corset | 18.0k |
| 0/3 | Immortal Hanfu Robe | 10.0k |
| 1/0 | Street Crop Jacket | 9.7k |
| 0/2 | Academy Unbuttoned | 12.4k |
| 0/7 | Asura Monk Garb | 20.9k |
| 1/3 | Astral Valkyrie | 18.9k |
| 1/5 | Shrine Maiden Haori | 10.4k |

**Gacha outfits, built in Blender (§4c):**

| Key | Outfit | Verts |
|---|---|---|
| 1/12 | Seraph's Grace | 28.5k |
| 1/13 | Starfall Oracle | 21.2k |
| 0/12 | Storm Fist | 21.2k |
| 0/13 | Abyssal Dragon Sovereign | 22.5k |

Each new outfit follows its 2D design in `js/12c-torso-outfits.js`, `12d-arms-weapons.js`, `12b-legs.js`, `12p-outfit-upgrades.js` and `12zd-outfits-v2.js`. Their scripts are `tools/{executive,gothic,hanfu,streetcrop,academy,monk,valk,miko}_{blender,paint}.py`.

All 25 can be recoloured, and each starts from its original palette (`CUSTOM_OUTFIT_PALETTES`). Trim is never
part of a default palette, because it is shared with the weapon.

### Outfit record (`tripoOutfits[key]`)

The record is `[panels, end, b64, jpg, mask, morph, dye, dyeMapPng]`:

- **`panels`:** `[[region, count, embroidered?], ...]`.
- **`b64`:** 14-byte vertices, followed by Uint16 indices from byte `end`. Each vertex is:
  - position int16×3 (/160);
  - normal int8×3 (/126);
  - surface code uint8;
  - UV uint16×2 (/65535).
- **`mask`:** one bit per VRoid vertex (little-endian bit order); 1 hides that skin under the garment. It is applied only to `m===7` body vertices.
- **`morph`:** 1 = use the sculpted male body (`buffMorph`, int16 position + int8 normal per VRoid vertex).
- **`dye`:** 1 = the texture is a dye map, used with surface codes 24–29.

### Surface codes added

| Code | Meaning |
|---|---|
| 24 | outfit colour (custom dye path; the baked texture acts as relief) |
| 25 | accent colour |
| 26 | pants colour |
| 27 | shoes colour |
| 29 | lining colour |
| 28 | raw Tripo texture, optionally with a dye map |

- **Custom dye path (24–27, 29):** gold in the texture becomes trim colour, and value > 0.82 stays raw.
- **Tripo dye map (code 28):** R = channel × 40 (0 raw, 1 outfit, 2 accent, 3 pants, 4 shoes, 5 trim, 6 lining); G = that channel's mean luminance. The map uses nearest filtering.

### Bind regions added (`bindPose`)

- **`robe`:** long hems lag behind the leading/trailing thigh.
- **`skirt2`:** tight skirts average both thighs.
- **`hairback`:** see §5.

### Coordinates and bones

- Coordinates: x right, y up (neck base 0, soles −132), z forward. h = −y.
- Bones:
  - pelvis 0, spine 1, chest 2 (h24), head 3;
  - each arm starts at bone 12 (x > 0) or 4: shoulder, then +1 elbow, then +2 wrist; S = 14.8 male / 12 female;
  - each leg starts at the same base: +5 thigh, +6 knee, +7 ankle;
  - 20 coat, 21/26 front/back pleat, 22/23 skirt sides.

## 4. Sleeve fix

The owner reported this from a screenshot: the Military Officer's free arm jutted out at the elbow and the gloved hand bent outward.

**Cause:** the Tripo sleeves sat inward of the body's arm along the forearm (Officer 2–5 units, Shinobi and Kunoichi 1–2.5), so the hand came out beside the cuff. A few coat panels were also labelled `arm` and swung with it.

**Fix:**
- `tools/sleeve_fix.py glb glb2` re-centres the Officer, Shinobi and Kunoichi sleeves on the body arm, keeping them 0.35 outside the skin.
- Their original hide masks are kept: these sleeves always cover the upper arm, and a hand is hidden only under the outfit's own glove.
- `tools/weight_transfer.py glb2` writes `glb2/garment_weights.json`. For the five Tripo outfits, every arm vertex copies the blended two-bone weights of the body vertices under it, and coat panels lying on the torso go back to torso weights.
- In the game (`weights_patch.py`), `tripoWeights[key]` holds uint8 triples (boneA, boneB, w × 255), with 255 meaning "keep the default". These override the `joints` attribute right after `bindPose`.

**Left alone on purpose:**
- **Brawler:** its wraps were already refit to the sculpted forearms (`brawler_mask.py`), and re-centring made them bulky.
- **Blender-built outfits:** all within about 1 unit of the arm.

**Checked:** all 13 outfits of that time at game distance in idle front, three-quarter, walk and attack (see `previews/scan_*.jpg` and `previews/sleeve_fix_before_after.jpg`).

**Notes:** the Ruqun's wide sleeves belling out is by design, and the lilac patches on the Kunoichi's upper arms are her texture (that skin is hidden).

## 4b. Perfection scan (test 10)

I scanned all 21 custom outfits in game. Each got six angles (`front,q34,side,sideL,q34b,back`) plus walk and attack, using `tools/scanrun.sh BUILD OUTDIR keys...`.

**Fixes:**

| Outfit | Defect | Fix |
|---|---|---|
| Lamellar General | Shoulder lames were projected onto the nearest body point, so their front and back edges landed on the chest and folded out as dark slabs. Leather straps sank under the scales (broken dashes). | Lames projected onto the arm only, lower lift, narrower. Straps lifted 0.9. |
| Tang Vest | Trouser waistband poked through the lower back above the sash when the spine bends. | `scanfix.push_inside` (trousers 0.6 under the vest). |
| Tang Top | Trousers poked through the tunic around the sash. | Same as Tang Vest. |
| Celestial Ruqun | k-means split one pale-teal fabric's painted shading into outfit, lining, accent and raw dye channels, giving hard-edged blotches. Noisy Tripo normals fragmented the toon shadow. | `scanfix.merge_dye` (only the two darkest teal clusters stay accent) plus `smooth_normals` ×4. |
| Kunoichi | Nape skin poked over the back of the high collar. | `scanfix.hide_poking` (mask bits for 5 vertices). |
| Academy Unbuttoned | Puffy upper sleeves. | Sleeve margin 0.45, flare 0.2. |
| Astral Valkyrie | Skirt ballooned front-to-back. | rz margin ×0.6, smaller flare, narrower tassets. |
| Shrine Maiden Haori | Wide sleeve balled up when the arm rose. | Less drop and flare. |

Before and after: `previews/scan_fixes_before_after.jpg`.

**Checked and left as designed:**
- The Ruqun's floating shawl loop in front of the hips is part of the source model.
- The Kunoichi's bare left arm and the Phoenix's bare shoulders under the feather guards are both 2D designs.
- The lavender tint in white shirts' shadows is the arena light.
- The specks on the female Greatcoat's back belt are painted stitching.

## 4c. Gacha outfits (test 11)

The owner's brief was "Do the gacha outfit. Know that these must feel premium." Each one follows its 2D design
(`js/12x-gacha-outfits.js`, `js/12xb-gacha-outfits-2.js`) and starts from its gacha preset palette. Before and
after: `previews/gacha_before_after.jpg`.

| Outfit | What's in the mesh |
|---|---|
| Seraph's Grace (1/12) | Halter bodice with gold piping, filigree and a heart gem; gold corset; ribbon bow with tails; long skirt under a short one with two rows of gold-tipped feathers; wings (glowing flight feathers, gold tips); halo; armlets with small wings; feathered cuffs; garter stockings; laced boots with ankle wings |
| Starfall Oracle (1/13) | Crop halter with silver piping, star gems and a glowing crescent clasp; navel chain; mini skirt with stars; long sheer split overskirt; sash with crescent; armlets; flared detached sleeves; over-knee boots; star tiara above the hair |
| Storm Fist (0/12) | Ridged bandage wrap on the bare chest; red scarf knotted at the back with two gold-edged swallowtail tails streaming behind (glowing lightning sigils, `coat` sway); glowing lightning-rune bands on the upper arms; forearm bandages; fingerless gloves with glowing knuckle studs; trousers bloused and gathered into bandaged ankles, gold lightning down each outer seam, gold cuff lines; glowing ankle rings; white-soled kung-fu shoes |
| Abyssal Dragon Sovereign (0/13) | Open sleeveless dragon-scale coat with violet lapels, glowing runes, armhole piping and a flared standing collar; violet shirt; split coat tails with lining; sash with a gold dragon-head buckle; three gold-rimmed pauldron lames on the left shoulder with a gold dragon head; rune bracers; scale greaves and boots |

**Engine facts that shaped them:**
- When an outfit has a custom record, `dressModel()` is skipped, so the old procedural 3D extras (halo, wings) are gone. Everything has to be in the mesh.
- `wardrobeFx()` still draws the 2D gacha backdrops in 3D mode: the M13 spectral dragon and aura rings, the F13 moon and constellation, and the M12 lightning bolts. Don't model those again (an early Starfall had a 3D moon that duplicated the backdrop).
- Code 15 is `glowColor + 0.25`, unshaded. On a warm glow colour it turns pale gold and vanishes on skin, so Storm Fist uses code 11 (plain glow colour, shaded) for the arm and ankle runes and keeps 15 for the sigils on the red scarf.
- Codes 14/5 (cel metal) read brown on vertical flat surfaces under the high camera. Large gold areas (Seraph's corset, Abyssal's buckle plate) are painted gold on a dye code instead.
- With the view-space key light and the high camera, surfaces facing forward fall in the lavender shadow ramp. The Seraph wings use luminous flight feathers and up-facing coverts for that reason.
- `tang_encode2.py` now accepts the `coat` region (sway from the coat bone), used for ribbon, scarf and coat tails.

**Scripts:** `tools/{seraph,starfall,stormfist,abyssal}_{blender,paint}.py`, sharing `tools/premium_kit.py` (ray-cast `Surface` projection, `push_out_of`, `solid`, strip/grid faces, filigree scrolls, heart/star outlines, cabochon `gem`, single-sided `feather`, arm cross-sections, `shin_f`/`shin_m`). Build with `obuild.sh` like the other Blender outfits; each script's `PARTS` lists its codes.

## 5. Hair

### The pilot

**M9 Modern Mullet Wolf-Fade** (male, hair slot 9 → style id 107; ~21.9k verts; VRoid styles are 9.6k–24k).

Method (from taking the VRoid meshes apart; see `previews/vroid_hair_construction.jpg`):
- Every lock is a long, thin, slightly curved sheet: narrow at the crown, widest about halfway down, ending in a long point that flicks away from the head.
- All locks fan out from one crown whorl, heavily overlapped, standing about 3–4 units off the scalp.
- There are three layers plus a centre-fringe group, a side layer down to the jaw, sideburns, and a dark scalp layer underneath.
- Blender bakes ambient occlusion into the per-vertex tones, so locks lying under other locks shade darker.

Build it:

```bash
mkdir -p leaf
python3 tools/leaf_m9.py leaf/m9.npz brawler/base0.npz
bvenv/bin/python tools/leaf_bake.py leaf/m9.npz brawler/base0.npz leaf/m9_ao.npy
python3 tools/leaf_export.py leaf/m9.npz leaf/m9_ao.npy leafout/M9_Mullet_Wolf_Fade.json
```

The middle command runs in Blender's Python (see §7). `tools/hair_view.py` renders any hair npz in Blender with each lock in its own colour, next to the body, from five angles; it's the quickest way to compare with VRoid.

### Format extension (`hair_patch.py`)

- A style is `[split, b64(10-byte records + Uint16 indices), b64(int8 tones), b64(uint8 material per vertex)?, [[region, count], ...]?]`.
- Each 10-byte record is position int16×3 (/160), normal int8×3 (/126) and flow uint8 (/127 = sway amount).
- The last two fields are optional; old VRoid styles still decode unchanged.
- Materials let accessories use 5 (gold → trim colour), 11 (glow colour), 12 (pearl) or 15 (crystal).
- The new bind region `hairback` blends head → chest → spine → hips by height, for long hair.
- New styles are added with `Object.assign(couture[1][g], {...})` and mapped from hair slots in `cuts`.

### Status

- The owner rejected the second round (leaf styles for M1, M7, M8, F1, …) and they are not in the repo. Hair is on hold; do not resume it without the owner asking.
- The owner's original picks, for when hair resumes:
  - male slots 1 (High Warrior Tail), 2 (Wuxia Half-Up Crown), 7 (Tousled Street Flow), 8 (Slicked Protagonist Flow);
  - female slots 1 (High Ribbon Ponytail), 4 (Empress Waist-Silk), 5 (Double Odango Buns), 8 (Celestial Fairy Loops), 9 (Asymmetric Cyber-Pixie).
- The design notes for each are in the 2D hair code. Build them the leaf way. Do not reuse `tools/scrapped_hair_v1/`: narrow ridged tubes placed by hand read as a helmet.
- **Physics:** hair only has the existing sway. `hairSway` is one damped spring per fighter, driven by speed; the vertex shader moves `flow`-weighted vertices backward and adds a slow wave. A direction-aware spring was proposed (trail opposite to movement, swing on turns, bounce on landings and hits). It's visual only, so it's netcode-safe. Not built; the owner hasn't decided.

## 6. Tools

### Tripo pipeline

- `tripo_convert2.py GLBDIR name.glb m|f out.json`
  - fits the mesh to the body: MLS from UV-matched references, proportion and depth centring, geodesic segmentation, arm alignment, collision push, GWN coverage.
- `tripo_dyemap.py`: k-means clusters assigned to colour channels.
- `brawler_mask.py`: Brawler wraps and pants refit plus mask.
- `body_morph.py`: the sculpted male body.

### Blender-built outfits

- Shared kits:
  - `garment_kit.py`: shells, fitted sleeves, lofts, UV, bake;
  - `paint_kit.py`: paints the baked atlas;
  - `premium_kit.py`: extras for the gacha outfits (§4c).
- Per outfit: `<name>_blender.py` (model + bake), then `<name>_paint.py` (atlas). Each script's usage line is in its header.
- One-shot build: `tools/obuild.sh NAME BASE MORPH CODES PAL` runs the blender script, the paint and a 4-view beauty sheet (`NAME/sheet.png`).
  - Male: `brawler/base0.npz morph/buff.npz`.
  - Female: pass `brawler/base1.npz` twice; the female scripts take `BASE OUTDIR`.
  - `CODES` maps part → surface code and `PAL` maps code → hex, both JSON, as in each script's `PARTS`.
- Close-ups: `tools/ozoom.sh NAME BASE MORPH CODES PAL ZOOM CY` writes `NAME/zoomsheet.png`; `garment_preview.py` also reads `ZOOM` and `CY` from the environment.
- Lessons from the newer outfits:
  - Push an outer layer out of an inner one (`push_out_of`) only where the inner layer exists underneath. Restrict it by region and by distance: a front-only vest once threw a blazer's back sideways.
  - For bands along an edge (lapels, collars, trims), project a clean outline onto the garment with BVH ray casts. Don't offset along a jagged boundary loop.
  - Measure arms with cross-sections perpendicular to the arm axis (SVD of the arm vertices), not horizontal slices; slices make A-pose sleeves puffy.
  - Wide or draped sleeves balloon when the arm rises. Keep the drop and the flare moderate.
  - Skirts and culottes:
    - use `skirt2` below the hips (the encoder doesn't accept plain `skirt`);
    - or use split per-leg lofts bound to `leg`, which follow each thigh.
  - Code 28 on Blender outfits is the raw texture, because they carry no dye map. Use it for straw, wood and paper. Gold-looking raw colours under codes 24–29 would otherwise be read as trim.
- Encoders: `tang_encode2.py` (garment + atlas → record; set `d[5] = 0` for female outfits); `outfit_decode.py` decodes a record back.

### Fixes

`sleeve_fix.py`, `sleeve_check.py`, `weight_transfer.py`, `weights_patch.py`.

`scanfix.py glb2 dye` holds the record-level post-fixes from the scan; its steps are `push_inside`, `merge_dye`, `smooth_normals` and `hide_poking`.

`rebuild_one.sh NAME RECORD m|f` runs a Blender outfit's script, then its paint, then encodes into `glb2/` and `glb/` (for female outfits it clears the morph flag).

### Hair

`hair_kit.py` (head shell, cap grid, primitives), `leafhair.py`, `leaf_m9.py`, `hairbuild.sh`, `leaf_bake.py`, `leaf_export.py`, `hair_view.py`, `hair_extract.py` (dumps the VRoid styles), `hair_patch.py`.

### Testing

`node tools/closeup.js /abs/path/build.html outprefix g/o[/hairId] ...`
- Environment variables: `ZOOM` (12 for heads, 7 for full body), `CY`, `SHOTS=front,q34,side,back,q34b,sideL`, `NOACT=1` (skip walk/attack), `DSF`, `COLORS='{"hairColor":"#..."}'`, `PAL=1`, `NIGHT=1`.
- `scanrun.sh BUILD OUTDIR keys...` renders six angles plus walk and attack per outfit into a 4×2 sheet.
  - Run it one build at a time. Software WebGL times out when renders run in parallel.
- Close-ups: `ZOOM=12–24` with `CY≈100–116` frames the torso.
- To tell which layer pokes through, recolour with `COLORS` (e.g. `legwearColor` set to blue).
- Sheets: `grid.py`, `rawtile.py`, `sheet5.py`.

## 7. Environment notes

- **Blender:** `pip install bpy==5.0.1` into a Python 3.11 venv (the scripts call it `bvenv/bin/python`), plus numpy, scipy and pillow. Rendering and baking use Cycles on CPU; Workbench needs a GPU/EGL.
- **Tests:** the closeup renders use the in-match camera, which looks down from above. Eye-level views (like the Forge) were checked for hair in Blender only.
- **Repo:** owner rules from `HANDOFF_3D.md` still apply. Push to `main` only on the owner's "push", and show before/after.
