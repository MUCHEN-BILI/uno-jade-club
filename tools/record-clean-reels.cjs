#!/usr/bin/env node
/* 按「一句台词一个明确画面」重新录制干净实机素材
   严禁点击 #menuLeader / 排行榜，严禁本地提示穿帮；每段录完输出联络表供目视验收
   用法：NODE_PATH=.../node_modules node tools/record-clean-reels.cjs */
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'promo', '.update', 'clean');
const FF = 'D:/doooo/2026-12-14-18-26-42/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe';
const OLD = 'file:///D:/doooo/2026-11-23-22-09-07/dist/index.html';
const NEW = 'file:///' + ROOT.replace(/\\/g, '/') + '/index.html';
fs.mkdirSync(OUT, { recursive: true });

let client, frames = [], recStart = 0;
async function startRec() {
  frames = []; recStart = Date.now();
  await client.send('Page.startScreencast', { format:'jpeg', quality:88, maxWidth:1920, maxHeight:1080, everyNthFrame:1 });
}
async function stopRec(name) {
  await client.send('Page.stopScreencast');
  const elapsed = (Date.now() - recStart) / 1000;
  const dir = path.join(OUT, name);
  fs.mkdirSync(dir, { recursive:true });
  for (let i=0;i<frames.length;i++) fs.writeFileSync(path.join(dir, `f${String(i).padStart(5,'0')}.jpg`), frames[i]);
  const fps = Math.max(24, Math.min(90, frames.length / Math.max(0.1, elapsed)));
  const mp4 = path.join(OUT, name + '.mp4');
  const r = spawnSync(FF, ['-y','-loglevel','error','-framerate',fps.toFixed(3),
    '-i',path.join(dir,'f%05d.jpg'),'-r','60','-c:v','libx264','-preset','veryfast','-crf','19',
    '-pix_fmt','yuv420p','-vf','scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080',mp4], { encoding:'utf8' });
  if (r.status !== 0) throw new Error('编码失败 ' + name + ': ' + (r.stderr||'').slice(-500));
  // 生成六帧联络表
  const sheet = path.join(OUT, name + '-sheet.jpg');
  spawnSync(FF, ['-y','-loglevel','error','-i',mp4,
    '-vf','fps=1/0.6,scale=480:270,tile=3x2:padding=4:margin=4:color=0x102018','-frames:v','1',sheet]);
  console.log(`  ✓ ${name}: ${frames.length} 帧 / ${elapsed.toFixed(2)}s / ${fps.toFixed(1)}fps → ${sheet}`);
  return mp4;
}
const pause = ms => new Promise(r => setTimeout(r, ms));
async function clearToast(p) {
  await p.evaluate(() => {
    const t = document.getElementById('toast'); if (t) { t.textContent=''; t.classList.remove('show'); }
    document.querySelectorAll('.toast, .tip-pop').forEach(e => e.remove());
  });
}
async function dismiss(p) {
  await p.evaluate(() => {
    document.querySelectorAll('.overlay, .shop-scene, .match-overlay').forEach(el => el.classList.remove('show'));
    ['menuOverlay'].forEach(id => { const e = document.getElementById(id); if (e) e.classList.add('show'); });
  });
  await clearToast(p);
}
async function click(p, sel, wait = 500) {
  const l = p.locator(sel).first();
  if (await l.count()) await l.click({ force:true, timeout:2500 }).catch(()=>{});
  await pause(wait);
  await clearToast(p);
}
async function boot(p, url) {
  await p.goto(url, { waitUntil:'load' });
  await pause(320);
  await p.locator('#onboardOld').click({ force:true }).catch(()=>{});
  await pause(220);
  await p.locator('#qualityOverlay .q-card[data-q="2"]').click({ force:true }).catch(()=>{});
  await pause(260);
  await p.evaluate(() => { try { SAVE.beans = 99999; SAVE.toySynced = true; saveGame(); } catch(e){} });
  await dismiss(p);
  await pause(1400);
  await clearToast(p);
}
/* 让牌桌进入稳定可出牌状态，不走发牌等待动画 */
async function setupTable(p, mode) {
  await p.evaluate(m => {
    try {
      document.querySelectorAll('.overlay, .shop-scene, .match-overlay').forEach(el => el.classList.remove('show'));
      gameMode = m || 'classic';
      if (typeof startGame === 'function') startGame();
      gen++; dealing = false; document.body.classList.remove('dealing');
      const fl = document.getElementById('flyLayer'); if (fl) fl.innerHTML = '';
      if (typeof players !== 'undefined' && players[0]) {
        players[0].hand = [
          {id:101,type:'num',color:'red',value:7},{id:102,type:'num',color:'blue',value:2},
          {id:103,type:'num',color:'yellow',value:5},{id:104,type:'num',color:'green',value:9},
          {id:105,type:'draw2',color:'red'},{id:106,type:'num',color:'blue',value:1},
          {id:107,type:'num',color:'yellow',value:3}
        ];
        players[0].name = '你';
        players[1].name = '翡翠小徒弟'; players[2].name = '银铃庄家'; players[3].name = '铜币老牌友';
        players.forEach((pl,i)=>{ if(pl) pl.handCount = 7 - (i===0?0:1); });
      }
      discard = [{id:99,type:'num',color:'blue',value:4}]; currentColor = 'blue';
      if (typeof render === 'function') render();
    } catch(e) { console.log('SETUP ERR', e.message); }
  }, mode);
  await pause(300);
  await clearToast(p);
}

(async () => {
  const b = await chromium.launch({ channel:'msedge', headless:true });
  const ctx = await b.newContext({ viewport:{width:1920,height:1080}, deviceScaleFactor:1 });
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('  PAGEERR', e.message));
  client = await ctx.newCDPSession(p);
  client.on('Page.screencastFrame', async ({data,sessionId}) => {
    frames.push(Buffer.from(data,'base64'));
    await client.send('Page.screencastFrameAck', {sessionId}).catch(()=>{});
  });

  // 1) 旧版大厅：只展示 7 个入口，绝不点排行榜
  console.log('录 c-old-hall（旧版七入口）…');
  await boot(p, OLD);
  await startRec();
  await pause(1800);
  await click(p, '.show-turn.next', 700);
  await click(p, '.show-turn.next', 700);
  await pause(600);
  await stopRec('c-old-hall');

  // 2) 新版大厅：橱窗翻卡套，全程无弹窗无排行榜
  console.log('录 c-hall-showcase（新版大厅 + 橱窗翻卡）…');
  await boot(p, NEW);
  await startRec();
  await pause(900);
  for (let i=0;i<5;i++) await click(p, '.show-turn.next', 620);
  await pause(700);
  await stopRec('c-hall-showcase');

  // 3) 新版大厅：点「更多玩法」展示三模式后关闭
  console.log('录 c-hall-modes（三种模式）…');
  await boot(p, NEW);
  await startRec();
  await pause(500);
  await click(p, '#menuMore', 1400);
  await pause(1200);
  await p.evaluate(() => document.querySelectorAll('.overlay, .shop-scene').forEach(el => el.classList.remove('show')));
  await pause(500);
  await click(p, '#menuEvent', 1100);
  await p.evaluate(() => document.querySelectorAll('.overlay, .shop-scene').forEach(el => el.classList.remove('show')));
  await pause(400);
  await stopRec('c-hall-modes');

  // 4) 典藏阁滚动：干净卡面图鉴
  console.log('录 c-cabinet（典藏阁滚动）…');
  await boot(p, NEW);
  await p.evaluate(() => {
    const ov = document.getElementById('shopOverlay'); if (ov) ov.classList.add('show');
    try { renderShop && renderShop(); } catch(e){}
  });
  await pause(400);
  await startRec();
  await p.evaluate(() => { const s = document.querySelector('.shop-scene'); if (s) s.scrollTop = 0; });
  await pause(500);
  for (let i=0;i<6;i++) {
    await p.evaluate(() => { const s = document.querySelector('.shop-scene'); if (s) s.scrollTop += 230; });
    await pause(480);
  }
  await stopRec('c-cabinet');

  // 5) 经典牌桌：真实连续出牌
  console.log('录 c-table-play（经典牌桌连续出牌）…');
  await boot(p, NEW);
  await setupTable(p, 'classic');
  await startRec();
  await pause(700);
  for (let i=0;i<5;i++) {
    await p.evaluate(() => {
      const c = document.querySelector('#hand .card');
      if (c) c.click();
    });
    await pause(780);
    await clearToast(p);
  }
  await pause(900);
  await stopRec('c-table-play');

  // 6) 叠叠叠山芋牌桌：真实山芋任务出牌
  console.log('录 c-table-stack（叠叠叠山芋任务）…');
  await boot(p, NEW);
  await p.evaluate(() => {
    gameMode = 'stack';
    if (typeof startGame === 'function') startGame();
    gen++; dealing = false; document.body.classList.remove('dealing');
    const fl = document.getElementById('flyLayer'); if (fl) fl.innerHTML = '';
    players[0].hand = [
      {id:201,type:'num',color:'blue',value:4},{id:202,type:'num',color:'red',value:7},
      {id:203,type:'num',color:'blue',value:9},{id:204,type:'num',color:'yellow',value:2},
      {id:205,type:'draw2',color:'blue'},{id:206,type:'num',color:'green',value:6}
    ];
    discard = [{id:199,type:'num',color:'blue',value:4}]; currentColor = 'blue';
    potato = { holder:0, task:{kind:'color',color:'blue',text:'打出一张蓝色手牌'}, passes:0, deadline: Date.now()+90000 };
    if (typeof render === 'function') render();
  });
  await pause(400);
  await clearToast(p);
  await startRec();
  await pause(700);
  for (let i=0;i<4;i++) {
    await p.evaluate(() => {
      const c = document.querySelector('#hand .card');
      if (c) c.click();
    });
    await pause(820);
    await clearToast(p);
  }
  await pause(900);
  await stopRec('c-table-stack');

  // 7) 外围弹窗切换（活动 / 更新日志 / 规则），绝不点排行榜
  console.log('录 c-panels（活动 / 日志 / 规则）…');
  await boot(p, NEW);
  await startRec();
  await pause(400);
  await click(p, '#menuEvent', 1000);
  await p.evaluate(() => document.querySelectorAll('.overlay, .shop-scene').forEach(el => el.classList.remove('show')));
  await pause(350);
  await p.evaluate(() => { const ov = document.getElementById('logOverlay'); if (ov) ov.classList.add('show'); });
  await pause(950);
  await p.evaluate(() => document.querySelectorAll('.overlay, .shop-scene').forEach(el => el.classList.remove('show')));
  await pause(350);
  await click(p, '#menuRules', 950);
  await p.evaluate(() => document.querySelectorAll('.overlay, .shop-scene').forEach(el => el.classList.remove('show')));
  await pause(500);
  await stopRec('c-panels');

  await b.close();
  console.log('全部干净素材录制完毕 →', OUT);
})().catch(e => { console.error(e); process.exit(1); });
