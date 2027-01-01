/* 与 check-render.cjs 使用同一套 Edge / playwright-core 环境。 */
const {chromium} = require('playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));

async function check(browser, width, height, touch) {
  const page = await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.context().setOffline(true);
  await page.goto(pathToFileURL(path.join(root, 'index.html')).href);
  const skins = await page.evaluate(() => {
    const ids = Object.keys(SKINS).filter(id => ['epic','legend','mythic'].includes(SKINS[id].rar));
    document.querySelectorAll('.overlay.show').forEach(e => e.classList.remove('show'));
    BGM.start = dealOpening = () => {};
    Object.assign(SAVE, {tutGameDone:true,aiRandomSkin:false});
    gameMode = 'classic';
    startGame(); current = 1; phase = 'ai'; busy = dealing = false;
    const sample = (id,_skin) => ({id,_skin,type:'num',color:'red',value:7});
    discard = [sample(501,'arcade'), sample(502,'wasteland'),
      {id:503,_skin:'glacier',type:'wd4',color:'wild',chosenColor:'blue'}];
    drawStack = 4;
    render();
    window.checkFaces = async (selector, expected, single) => {
      const cards = [...document.querySelectorAll(selector)];
      if(cards.length !== expected) throw Error(selector+' count '+cards.length);
      // 等合成器提交首帧后再比较位置，避免把首屏资源加载算成动画停顿。
      const animations = cards.flatMap(c => c.getAnimations({subtree:true}));
      await Promise.all(animations.filter(a=>a.animationName && a.playState==='running').map(a=>a.ready));
      const motion = cards.map(c => {
        const layer = c.classList.contains('skin-meteor') ? c.querySelector('.oval') : c;
        const read = () => getComputedStyle(layer,'::after');
        const s = read();
        if(s.animationName==='none'||s.animationPlayState!=='running'||s.display==='none'||s.pointerEvents!=='none') throw Error(c.className+' '+s.animationName+' '+s.animationPlayState+' '+s.pointerEvents);
        if(single && c.getAnimations({subtree:true}).filter(a=>a.animationName && a.playState==='running').length!==1) throw Error('轻载动画数 '+c.className);
        const pos = s.transform+' '+s.opacity;
        return () => {const next=read(); if(pos===next.transform+' '+next.opacity)throw Error('静止 '+c.className)};
      });
      await new Promise(r=>setTimeout(r,430));
      motion.forEach(fn=>fn());
    };
    return ids;
  });
  assert.equal(skins.length,12);
  assert(skins.includes('newyear'));
  assert(skins.includes('starry') && skins.includes('workshop'));
  for(const [quality,forceHQ] of [[0,false],[1,false],[2,false],[2,true],[0,true],[0,false]]) {
    await page.evaluate(async ({quality,forceHQ,skins}) => {
      Object.assign(SAVE,{quality,forceHQ}); applyPerf();
      const rows = document.createElement('div');
      rows.innerHTML = skins.map(s => cardHTML({type:'num',value:7,color:'red'},true,s) + cardHTML({type:'wd4',color:'wild'},true,s)).join('');
      rows.id='motionSamples';
      rows.style.cssText='display:grid;grid-template-columns:repeat(12,106px);position:fixed;inset:0 auto auto 0;transform:scale(.75);transform-origin:0 0;z-index:9999';
      document.body.append(rows);
      await checkFaces('#motionSamples .card',skins.length*2,SAVE.perfMode);
      rows.remove();
      const pile = [...document.querySelectorAll('#discardSlot .card')];
      if(pile.length!==3 || !document.querySelector('#discardSlot .stack-badge'))throw Error('叠牌测试未启动');
      for(const card of pile.slice(0,2)) if(card.getAnimations({subtree:true}).some(a=>a.animationName && a.playState==='running')) throw Error('底牌仍在动');
      if(getComputedStyle(pile[2],'::after').animationPlayState!=='running')throw Error('顶牌暂停');
      if(forceHQ && !document.body.classList.contains('full-fx')) throw Error('强制原画未生效');
      const extra = getComputedStyle(pile[2].querySelector('.face'),'::after');
      if(!SAVE.perfMode && (extra.display==='none'||extra.animationPlayState!=='running'))throw Error('缺少冰面反光');
    },{quality,forceHQ,skins});
  }
  await page.evaluate(async () => {
    players[0].skin=SAVE.equipped.skin='wasteland'; render();
    await checkFaces('#hand .card.skin-wasteland',7,true);
    openShop();
  });
  await page.waitForTimeout(400);
  await page.evaluate(async()=>{
    for(const id of ['wasteland','arcade','glacier']) await checkFaces('#shopOverlay .skin-card .card.skin-'+id,2,true);
    Object.assign(SAVE,{quality:2,forceHQ:true});applyPerf();
    for(const [id,expected] of Object.entries({wasteland:'brassRotor',arcade:'pixelMeter',glacier:'iceSheen'})){
      for(const face of document.querySelectorAll('#shopOverlay .skin-card .card.skin-'+id+' .face')){
        const accent=getComputedStyle(face,'::after');
        if(accent.animationName!==expected||accent.animationPlayState!=='running'||accent.display==='none') throw Error('原画预览静止 '+id);
      }
    }
    closeShop();
  });
  assert.deepEqual(errors,[]);
  console.log('PASS',width,skins.length,'款 × 数字与万能 × 6 次画质切换、叠牌顶牌、手牌、典藏阁');
  await page.close();
}
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{await check(browser,915,412,true);await check(browser,1280,720,false)}finally{await browser.close()}
})();