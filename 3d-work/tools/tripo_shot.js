const { chromium } = require('playwright');
const [file,out,...looks]=process.argv.slice(2);
(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p=await b.newPage({viewport:{width:1300,height:800},deviceScaleFactor:+(process.env.DSF||3)});
  const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await p.addInitScript(`window.DAY=${process.env.DAY?1:0}`);await p.goto('file://'+file);
  await p.waitForTimeout(1500);
  await p.addStyleTag({content:'body > *:not(canvas){display:none!important} canvas{display:block!important}'});
  await p.evaluate(()=>{
    if(window.__day!==undefined||true){try{if(DAY)arenaTime.SHRINE='DAY'}catch(e){}}setGameMode('TRAINING');startMatch();
    Object.defineProperty(mouse,'worldX',{get:()=>window.__aimX??0,set(){}});
    Object.defineProperty(mouse,'worldY',{get:()=>window.__aimY??0,set(){}});
  });
  const clip=()=>p.evaluate(()=>{const f=fighters[0],c=Math.cos(Math.PI/6),ix=(f.x-f.y)*c,iy=(f.x+f.y)*.5-(f.z||0)*.85;
    const z=camera.zoom,cx=(ix-camera.x)*z+innerWidth/2,cy=(iy-camera.y)*z+innerHeight/2;return {x:cx-100*z,y:cy-210*z,width:200*z,height:240*z};});
  for(const look of looks){
    const [g,o]=look.split('/').map(Number);
    await p.evaluate(([g,o])=>{
      fighterConfigs[0].gender=g?'FEMALE':'MALE';fighterConfigs[0].outfitId=o;
      fighters[0].applyConfig(fighterConfigs[0]);fighters[0].resetForRound();
      Object.assign(fighters[0],{x:-40,y:0});Object.assign(fighters[1],{x:70,y:-150});
    },[g,o]);
    // Aim points around the fighter: toward camera, sideways, away.
    const aims=[[60,60],[90,-90],[-60,-60],[-90,90]];
    for(let i=0;i<aims.length;i++){
      await p.evaluate(([x,y])=>{window.__aimX=-40+x;window.__aimY=y;fighters[0].x=-40;fighters[0].y=0;},aims[i]);
      await p.waitForTimeout(900);
      await p.screenshot({path:`${out}-${g}-${o}-${i}.png`,clip:await clip()});
    }
    await p.evaluate(()=>{window.__aimX=20;window.__aimY=60;triggerPlayerAction(0,'ATTACK')});
    await p.waitForTimeout(230);
    await p.screenshot({path:`${out}-${g}-${o}-atk.png`,clip:await clip()});
    await p.waitForTimeout(900);
  }
  console.log('errors',errs.slice(0,8));
  await b.close();
})();
