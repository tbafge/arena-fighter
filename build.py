#!/usr/bin/env python3
"""Bundle index.html + css/ + js/ into one self-contained HTML file in dist/.

Usage:  python3 build.py
Output: dist/The_Best_Arena_Fighter_Game_Ever.html
"""
import re, pathlib

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT / "dist" / "The_Best_Arena_Fighter_Game_Ever.html"

html = (ROOT / "index.html").read_text(encoding="utf-8")

# <link rel="stylesheet" href="css/x.css"> -> inline <style>
def inline_css(m):
    css = (ROOT / m.group(1)).read_text(encoding="utf-8")
    return "<style>\n" + css + "</style>"
html = re.sub(r'<link rel="stylesheet" href="(css/[^"]+)">', inline_css, html)

# consecutive <script src="js/..."></script> lines -> one inline <script>
block = re.compile(r'(?:[ \t]*<script src="js/[^"]+"></script>\n)+')
def inline_js(m):
    srcs = re.findall(r'src="(js/[^"]+)"', m.group(0))
    body = "".join((ROOT / s).read_text(encoding="utf-8") for s in srcs)
    return "  <script>\n" + body + "  </script>\n"
html = block.sub(inline_js, html)

OUT.parent.mkdir(exist_ok=True)
OUT.write_text(html, encoding="utf-8")
print(f"Built {OUT.relative_to(ROOT)} ({len(html.splitlines())} lines)")

# Claude Artifact variant: Artifacts require CDN scripts pinned to an exact version.
art = html.replace('src="https://cdn.tailwindcss.com"', 'src="https://cdn.tailwindcss.com/3.4.17"', 1)
art = re.sub(r"<title>.*?</title>", "<title>The Best Arena Fighter Game Ever</title>", art, count=1)
ART = ROOT / "dist" / "artifact.html"
ART.write_text(art, encoding="utf-8")
print(f"Built {ART.relative_to(ROOT)} (for Claude Artifact preview)")

# Hosted site (Cloudflare Worker static assets, see wrangler.jsonc): same page as the artifact build
SITE = ROOT / "dist" / "site" / "index.html"
SITE.parent.mkdir(parents=True, exist_ok=True)
SITE.write_text(art, encoding="utf-8")
print(f"Built {SITE.relative_to(ROOT)} (hosted site)")

# version.json: the running game compares its GAME_VERSION with this to show "New version, reload" (js/16b)
ver = re.search(r"GAME_VERSION = '([^']+)'", (ROOT / "js" / "00v-version.js").read_text(encoding="utf-8")).group(1)
(SITE.parent / "version.json").write_text('{"version": "%s"}\n' % ver, encoding="utf-8")
print(f"Built dist/site/version.json (v{ver})")

# _headers (Cloudflare static assets): browsers must re-check the page on every load (it's one file that changes on
# every release), so an update is picked up by a normal reload; the version file is never cached at all.
(SITE.parent / "_headers").write_text("""/
  Cache-Control: no-cache
/index.html
  Cache-Control: no-cache
/version.json
  Cache-Control: no-store
""", encoding="utf-8")
print("Built dist/site/_headers (no-cache for the page)")
