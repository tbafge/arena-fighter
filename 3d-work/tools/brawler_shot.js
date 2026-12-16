const { chromium } = require('playwright');
const [file,out]=process.argv.slice(2);
(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p=await b.newPage({viewport:{width:1300,height:800},deviceScaleFactor:3});
  const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await p.goto('file://'+file);
  await p.waitForTimeout(1500);
  await p.addStyleTag({content:'body > *:not(canvas){display:none!important} canvas{display:block!important}'});
  const info=await p.evaluate(()=>{
    fighterConfigs[0].gender='MALE';fighterConfigs[0].outfitId=1;
    fighterConfigs[1].gender='MALE';fighterConfigs[1].outfitId=0;
    setGameMode('TRAINING');startMatch();
    fighters[0].applyConfig(fighterConfigs[0]);fighters[1].applyConfig(fighterConfigs[1]);
    fighters[0].resetForRound();fighters[1].resetForRound();
    Object.assign(fighters[0],{x:-60,y:0,facing:0});Object.assign(fighters[1],{x:60,y:0,facing:Math.PI});
    return {r:typeof arenaRenderer!=='undefined'&&arenaRenderer.mode?arenaRenderer.mode:'?',o:fighters[0].config.outfitId};
  });
  console.log(info);
  await p.waitForTimeout(2000);
  const clip=()=>p.evaluate(()=>{const f=fighters[0],c=Math.cos(Math.PI/6),ix=(f.x-f.y)*c,iy=(f.x+f.y)*.5-(f.z||0)*.85;
    const z=camera.zoom,cx=(ix-camera.x)*z+innerWidth/2,cy=(iy-camera.y)*z+innerHeight/2;return {x:cx-95*z,y:cy-205*z,width:190*z,height:235*z};});
  const faces=[0,Math.PI/2,Math.PI,-Math.PI/2,Math.PI/4,-3*Math.PI/4];
  for(let i=0;i<faces.length;i++){
    await p.evaluate(a=>{fighters[0].facing=a;fighters[0].x=-40;fighters[0].y=0;fighters[1].x=120;fighters[1].y=60;},faces[i]);
    await p.waitForTimeout(900);
    await p.screenshot({path:out+'-'+i+'.png',clip:await clip()});
  }
  for(const [k,act] of [['atk','ATTACK'],['heavy','HEAVY_LAUNCH']]){
    await p.evaluate(a=>{fighters[0].facing=0.5;triggerPlayerAction(0,a)},act);
    await p.waitForTimeout(220);
    await p.screenshot({path:out+'-'+k+'.png',clip:await clip()});
    await p.waitForTimeout(900);
  }
  console.log('errors',errs.slice(0,8));
  await b.close();
})();
