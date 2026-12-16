// Close-up scan of fighter 0 in the 3D layer. usage: node closeup.js file outprefix g/o ...
const { chromium } = require('playwright');
const [file,out,...looks]=process.argv.slice(2);
(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p=await b.newPage({viewport:{width:900,height:900},deviceScaleFactor:+(process.env.DSF||1.5)});
  const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await p.addInitScript(`window.DAY=${process.env.NIGHT?0:1};window.__ZOOM=${+(process.env.ZOOM||0)};window.__CY=${+(process.env.CY||0)};window.__COLORS=${process.env.COLORS||'null'};window.__PAL=${process.env.PAL?1:0}`);
  await p.goto('file://'+file);
  await p.waitForTimeout(1500);
  await p.addStyleTag({content:'body > *:not(canvas){display:none!important} canvas{display:block!important}'});
  await p.evaluate(()=>{
    if(window.DAY)arenaTime.SHRINE='DAY';
    setGameMode('TRAINING');startMatch();
    Object.defineProperty(mouse,'worldX',{get:()=>window.__aimX??0,set(){}});
    Object.defineProperty(mouse,'worldY',{get:()=>window.__aimY??0,set(){}});
    const iso=f=>[(f.x-f.y)*Math.cos(Math.PI/6),(f.x+f.y)*.5-(f.z||0)*.85];
    Object.defineProperty(camera,'zoom',{get:()=>window.__ZOOM||3.4,set(){}});
    Object.defineProperty(camera,'x',{get:()=>iso(fighters[0])[0],set(){}});
    Object.defineProperty(camera,'y',{get:()=>iso(fighters[0])[1]-(window.__CY||62),set(){}});
    Object.defineProperty(camera,'shake',{get:()=>0,set(){}});
  });
  for(const look of looks){
    const [g,o,hh]=look.split('/').map(Number);
    await p.evaluate(([g,o,hh])=>{
      fighterConfigs[0].gender=g?'FEMALE':'MALE';fighterConfigs[0].outfitId=o;if(hh!==undefined&&!isNaN(hh))fighterConfigs[0].hairId=hh;if(window.__COLORS)Object.assign(fighterConfigs[0],window.__COLORS);if(window.__PAL&&typeof CUSTOM_OUTFIT_PALETTES!=='undefined'){const p=CUSTOM_OUTFIT_PALETTES[(g?'FEMALE':'MALE')+'/'+o];if(p)Object.assign(fighterConfigs[0],p);}
      fighters[0].applyConfig(fighterConfigs[0]);fighters[0].resetForRound();
      Object.assign(fighters[0],{x:0,y:0});Object.assign(fighters[1],{x:400,y:-400});
    },[g,o,hh]);
    const all=[['front',60,60],['q34',100,0],['side',60,-60],['back',-60,-60],['q34b',-100,0],['sideL',-60,60]];
    const want=(process.env.SHOTS||'').split(',').filter(Boolean);
    const aims=want.length?all.filter(a=>want.includes(a[0])):all;
    for(const [n,x,y] of aims){
      await p.evaluate(([x,y])=>{window.__aimX=x;window.__aimY=y;fighters[0].x=0;fighters[0].y=0;},[x,y]);
      await p.waitForTimeout(800);
      await p.screenshot({path:`${out}-${g}-${o}${hh!==undefined&&!isNaN(hh)?'-h'+hh:''}-${n}.png`});
    }
    if(process.env.NOACT)continue;
    await p.evaluate(()=>{window.__aimX=100;window.__aimY=100;});
    await p.keyboard.down('KeyD');await p.waitForTimeout(450);
    await p.screenshot({path:`${out}-${g}-${o}-walk.png`});
    await p.keyboard.up('KeyD');
    await p.evaluate(()=>{fighters[0].x=0;fighters[0].y=0;window.__aimX=60;window.__aimY=60;triggerPlayerAction(0,'ATTACK')});
    await p.waitForTimeout(230);
    await p.screenshot({path:`${out}-${g}-${o}-atk.png`});
    await p.waitForTimeout(800);
  }
  console.log('errors',JSON.stringify(errs.slice(0,8)));
  await b.close();
})();
