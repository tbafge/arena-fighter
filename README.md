# The Best Arena Fighter Game Ever: source layout

**New session? Read `PROJECT_NOTES.md` (section "Current state") first. The Roblox version's plan is `PORTING_PLAN.md`.**

- `index.html`: page markup (forge UI, HUD, victory modal). Loads the CSS and JS below.
- `css/style.css`: custom styles. Tailwind still comes from cdn.tailwindcss.com.
- `js/NN-*.js`: the game script, one file per numbered section of the original. **Load order matters.** They share one global scope, so keep the order of the `<script>` tags in index.html.
- `build.py`: run `python3 build.py` to bundle everything into `dist/The_Best_Arena_Fighter_Game_Ever.html`, a single self-contained file for previewing and uploading.

You can also open `index.html` directly in a browser to play the split version.
