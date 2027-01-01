#!/usr/bin/env node
/* 抓取大量新旧版实机截图（1920×1080），真实浏览器渲染，按台词逐句配不同画面 */
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'promo', '.update', 'shots');
const OLD = 'file:///D:/doooo/2026-11-23-22-09-07/dist/index.html';
const NEW = 'file:///' + ROOT.replace(/\\/g, '/') + '/index.html';
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

async function boot(p, url) {
  await p.goto(url, { waitUntil: 'load' });
  await p.waitForTimeout(350);
  await p.locator('#onboardOld').click({ force: true }).catch(()=>{});
  await p.waitForTimeout(250);
  await p.locator('#qualityOverlay .q-card[data-q="2"]').click({ force: true }).catch(()=>{});
  await p.waitForTimeout(300);
  await p.evaluate(() => {
    try { SAVE.beans = 99999; SAVE.toySynced = true; saveGame(); } catch(e){}
    ['onboardOverlay','qualityOverlay','eventsOverlay','toyGiftOverlay','updateOverlay','loginOverlay','colorOverlay','shopOverlay']
      .forEach(id => { const e = document.getElementById(id); if (e) e.classList.remove('show'); });
  });
  await p.waitForTimeout(2600); // 等欢迎 toast 自然消失
  await p.evaluate(h => { window.__HAND = h; }, HAND);
  await p.evaluate(src => { window.startTable = eval('(' + src + ')'); }, startTable.toString());
}

const CLEAR = () => document.querySelectorAll('.overlay, .shop-scene, .match-overlay')
  .forEach(el => el.classList.remove('show'));

async function shot(p, name, keepOverlay) {
  if (!keepOverlay) {
    await p.evaluate(CLEAR);
  }
  await p.evaluate(() => {
    const t = document.getElementById('toast');
    if (t) { t.textContent = ''; t.classList.remove('show'); }
  });
  await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(OUT, name + '.png') });
  console.log('  ✓', name, '|', (await p.evaluate(() => [...document.querySelectorAll('.overlay.show')].map(x=>x.id))).join(','));
}

async function overlay(p, name, id, fn) {
  await p.evaluate(({id, fn}) => {
    document.querySelectorAll('.overlay, .shop-scene, .match-overlay').forEach(el => el.classList.remove('show'));
    const e = document.getElementById(id); if (e) e.classList.add('show');
    try { if (fn && window[fn]) window[fn](); } catch(err) { console.log('fn err', fn, err.message); }
  }, {id, fn});
  await shot(p, name, true);
}

const HAND = [
  {id:1,type:'num',color:'red',value:7},{id:2,type:'num',color:'blue',value:2},
  {id:3,type:'wild',color:'wild'},{id:4,type:'num',color:'yellow',value:5},
  {id:5,type:'draw2',color:'green'},{id:6,type:'num',color:'red',value:9}
];

function startTable(h) {
  gameMode = 'classic'; startGame(); gen++; dealing = false;
  document.body.classList.remove('dealing');
  document.getElementById('flyLayer').innerHTML = '';
  players[0].hand = window.__HAND.map(c => ({...c}));
  discard = [{id:99,type:'num',color:'blue',value:4}]; currentColor = 'blue';
  render();
}

(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true });
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('  PAGEERR', e.message));

  console.log('旧版', OLD);
  await boot(p, OLD);
  await shot(p, 'old-hall', true);
  await overlay(p, 'old-shop', 'shopOverlay', 'renderShop');
  await p.evaluate(startTable);
  await shot(p, 'old-table');

  console.log('新版', NEW);
  await boot(p, NEW);
  await shot(p, 'new-hall', true);
  await p.evaluate(() => { try { fitMenu(); } catch(e){} });
  await shot(p, 'new-hall-fit', true);

  // 大厅各弹窗实机画面
  await overlay(p, 'new-shop', 'shopOverlay', 'renderShop');
  await overlay(p, 'new-leader', 'leaderOverlay', 'renderLeaderboard');
  await overlay(p, 'new-halloffame', 'hallOfFameOverlay', 'renderHallOfFame');
  await overlay(p, 'new-events', 'eventsOverlay', 'renderEvents');
  await overlay(p, 'new-log', 'logOverlay', null);
  await overlay(p, 'new-rules', 'rulesOverlay', null);
  await overlay(p, 'new-settings', 'settingsOverlay', 'renderSettings');
  await p.evaluate(CLEAR);
  await shot(p, 'new-hall-clean', true);

  // 牌桌基础与状态
  await p.evaluate(startTable);
  await shot(p, 'new-table');

  await p.evaluate(() => {
    gameMode = 'stack'; startGame(); gen++; dealing = false;
    document.body.classList.remove('dealing');
    document.getElementById('flyLayer').innerHTML = '';
    players[0].hand = window.__HAND.map(c => ({...c, _skin:'classic'}));
    players[0].lives = 3;
    discard = [{id:99,type:'num',color:'blue',value:5,_skin:'classic'}]; currentColor = 'blue';
    potato = { holder:0, task:{kind:'color',color:'blue',text:'打出一张蓝色手牌'}, passes:1, deadline:Date.now()+9000 };
    render();
  });
  await shot(p, 'new-table-stack');

  await p.evaluate(() => {
    gameMode = 'skill'; startGame(); gen++; dealing = false;
    document.body.classList.remove('dealing');
    document.getElementById('flyLayer').innerHTML = '';
    players[0].hand = window.__HAND.map(c => ({...c, _skin:'classic'}));
    players[0].mana = 5; players[0].shield = 1;
    discard = [{id:99,type:'num',color:'blue',value:4,_skin:'classic'}]; currentColor = 'blue';
    render();
  });
  await shot(p, 'new-table-skill');

  await p.evaluate(() => {
    startTable();
    players[0].hand = [{id:1,type:'num',color:'red',value:7}];
    unoCall = {who:0,active:true,t:Date.now()};
    render();
  });
  await shot(p, 'new-table-uno');

  // 结算胜 / 负
  await p.evaluate(() => {
    startTable();
    document.getElementById('winnerText').textContent = '你赢了！';
    document.getElementById('scoreText').textContent = '本局 +120 分 · 段位积分 +18 · 累计胜场 42';
    document.getElementById('endOverlay').classList.add('show');
  });
  await shot(p, 'new-end-win', true);
  await p.evaluate(() => {
    document.getElementById('winnerText').textContent = '这局输了';
    document.getElementById('scoreText').textContent = '对手 小积酱 出完了手牌 · 再来一局扳回来';
  });
  await shot(p, 'new-end-lose', true);

  // 联机大厅与段位殿堂
  await p.evaluate(() => {
    document.querySelectorAll('.overlay, .shop-scene, .match-overlay').forEach(el => el.classList.remove('show'));
    try { openOnlineLobby(); } catch(e){}
  });
  await shot(p, 'new-room', true);
  await overlay(p, 'new-rank', 'rankOverlay', 'renderRank');

  // 全部 14 套卡套实机牌桌
  const SKIN_LIST = ['classic','paper','ink','frost','sakura','neon','wasteland','arcade','glacier','meteor','sanlian','hourglass','clock','rankapex'];
  await p.evaluate(CLEAR);
  for (const sk of SKIN_LIST) {
    await p.evaluate(([sk,h]) => {
      gameMode = 'classic'; startGame(); gen++; dealing = false;
      document.body.classList.remove('dealing');
      document.getElementById('flyLayer').innerHTML = '';
      SAVE.equipped.skin = sk; saveGame();
      players[0].hand = h.map(c => ({...c, _skin: sk}));
      discard = [{id:99,type:'num',color:'blue',value:4,_skin:sk}]; currentColor = 'blue';
      render();
    }, [sk, HAND]);
    await shot(p, 'new-table-' + sk);
  }
  await p.evaluate(() => { try { SAVE.equipped.skin='classic'; saveGame(); } catch(e){} });

  await b.close();
  console.log('✓ 截图完成:', OUT);
})().catch(e => { console.error('✗', e); process.exit(1); });
