# Patch a V25-based build with the new Customize screen + Guide (customize/customize.css + customize.js).
# usage: python3 -I tools/customize_patch.py IN.html OUT.html [customize-dir]
import sys, os
src, out = sys.argv[1], sys.argv[2]
d = sys.argv[3] if len(sys.argv) > 3 else os.path.join(os.path.dirname(__file__), '..', 'customize')
s = open(src, encoding='utf-8').read()


def rep(a, b):
    global s
    assert s.count(a) == 1, (a[:70], s.count(a))
    s = s.replace(a, b)


# 1. the Forge turntable stops spinning while the new Customize is open (drag to rotate instead)
rep("        turntableAngle += 0.008;", "        turntableAngle += (typeof czSpinStep === 'function' ? czSpinStep() : 0.008);")
# 2. the new round stage draws the Forge scene
rep("""      // Mode 1: Pre-Game "Fighter Forge" Live 360° Turntable
      if (gameState === 'FORGE') {""", """      // Mode 1: Pre-Game "Fighter Forge" Live 360° Turntable
      if (gameState === 'FORGE' && typeof czDrawStage === 'function' && czDrawStage(ctx, W, H)) return;
      if (gameState === 'FORGE') {""")
# 3. 3D layer: scene hook (the bench under a sitting fighter)
rep("    effects.finish(view.preview);", "    if(typeof czSceneHook==='function')czSceneHook(T,scene,slots,view);\n    effects.finish(view.preview);")
# 4. Forge preview: sitting hides the weapon and asks for the bench
rep("const model={...f,state:forge?forgePose:f.state,hideItem,preview:true",
    "const model={...f,state:forge?forgePose:f.state,hideItem:hideItem||(forge&&typeof czSitting==='function'&&czSitting()),preview:true")
rep("layer.draw(g,gpu,lens,{fighters:[model],preview:true,time:'DAY',trails:false});",
    "layer.draw(g,gpu,lens,{fighters:[model],preview:true,time:'DAY',trails:false,bench:forge&&typeof czSitting==='function'&&czSitting()});")
# 6. never render the preview tile below the canvas (big zooms made a tile taller than the screen every frame)
rep("const height=top+Math.ceil(12*k);", "const height=Math.max(8,Math.min(top+Math.ceil(12*k),Math.ceil(ctx.canvas.height-(y-top))));")
# 5. styles + script, after everything else
css = open(os.path.join(d, 'customize.css'), encoding='utf-8').read()
js = open(os.path.join(d, 'customize.js'), encoding='utf-8').read()
i = s.rindex('</body>')
s = s[:i] + '<style id="customize-v2">\n' + css + '\n</style>\n<script>\n' + js + '\n</script>\n' + s[i:]
open(out, 'w', encoding='utf-8').write(s)
print('ok', len(s))
