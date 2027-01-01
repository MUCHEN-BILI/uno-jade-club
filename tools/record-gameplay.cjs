#!/usr/bin/env node
/* 用 CDP 屏幕推送通道真实操作游戏并录屏（50fps+），产出自机实机动态素材
   输出：promo/.update/reel/<name>/f%05d.jpg + <name>.mp4（1920x1080 60fps 实速）
   用法：NODE_PATH=.../node_modules node tools/record-gameplay.cjs */
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const REEL = path.join(ROOT, 'promo', '.update', 'reel');
const FF = 'D:/doooo/2026-12-14-18-26-42/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe';
const OLD = 'file:///D:/doooo/2026-11-23-22-09-07/dist/index.html';
const NEW = 'file:///' + ROOT.replace(/\\/g, '/') + '/index.html';
if (!fs.existsSync(REEL)) fs.mkdirSync(REEL, { recursive: true });

let client, frames = [], recStart = 0;
async function startRec() {
  frames = [];
  recStart = Date.now();
  await client.send('Page.startScreencast', { format: 'jpeg', quality: 84, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
}
async function stopRec(name) {
  await client.send('Page.stopScreencast');
  const elapsed = (Date.now() - recStart) / 1000;
  const dir = path.join(REEL, name);
  fs.mkdirSync(dir, { recursive: true });
  for (let i = 0; i < frames.length; i++) fs.writeFileSync(path.join(dir, `f${String(i).padStart(5,'0')}.jpg`), frames[i]);
  const fps = Math.max(24, Math.min(90, frames.length / Math.max(0.1, elapsed)));
  const out = path.join(REEL, name + '.mp4');
  const r = spawnSync(FF, ['-y','-loglevel','error','-framerate',fps.toFixed(3),
    '-i',path.join(dir,'f%05d.jpg'),'-r','60','-c:v','libx264','-preset','veryfast','-crf','19',
    '-pix_fmt','yuv420p','-vf','scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080',out], { encoding:'utf8' });
  if (r.status !== 0) throw new Error('编码 ' + name + ' 失败: ' + (r.stderr||'').slice(-500));
  console.log(`  ✓ reel ${name}: ${frames.length} 帧 / ${elapsed.toFixed(2)}s / ${fps.toFixed(1)}fps → ${(fs.statSync(out).size/1048576).toFixed(2)}MB`);
  return out;
}
const pause = ms => new Promise(r => setTimeout(r, ms));
async function dismiss(p) {
  await p.evaluate(() => {
    document.querySelectorAll('.overlay, .shop-scene, .match-overlay').forEach(el => el.classList.remove('show'));
    ['menuOverlay'].forEach(id => { const e = document.getElementById(id); if (e) e.classList.add('show'); });
    const t = document.getElementById('toast'); if (t) { t.textContent = ''; t.classList.remove('show'); }
  });
}
async function click(p, sel, wait = 500) {
  const l = p.locator(sel).first();
  if (await l.count()) { await l.click({ force: true, timeout: 2500 }).catch(()=>{}); }
  await pause(wait);
}
async function boot(p, url) {
  await p.goto(url, { waitUntil: 'load' });
  await pause(320);
  await p.locator('#onboardOld').click({ force: true }).catch(()=>{});
  await pause(220);
  await p.locator('#qualityOverlay .q-card[data-q="2"]').click({ force: true }).catch(()=>{});
  await pause(260);
  await p.evaluate(() => { try { SAVE.beans = 99999; SAVE.toySynced = true; saveGame(); } catch(e){} });
  await dismiss(p);
  await pause(1500);
  await p.evaluate(() => { const t = document.getElementById('toast'); if (t) { t.textContent=''; t.classList.remove('show'); } });
}

(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true });
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('  PAGEERR', e.message));
  client = await ctx.newCDPSession(p);
  client.on('Page.screencastFrame', async ({ data, sessionId }) => {
    frames.push(Buffer.from(data, 'base64'));
    await client.send('Page.screencastFrameAck', { sessionId }).catch(()=>{});
  });

  // 1) 旧版大厅真实操作
  console.log('录旧版大厅…');
  await boot(p, OLD);
  await startRec();
  await click(p, '#menuShop', 900);
  await click(p, '#menuStart', 1400);
  await click(p, '#passBtn', 400);
  await stopRec('old-hall-action');

  // 2) 新版大厅：橱窗翻卡套 + 排行榜 + 活动 + 规则
  console.log('录新版大厅巡览…');
  await boot(p, NEW);
  await startRec();
  for (let i=0;i<4;i++) await click(p, '.show-turn.next', 420);
  await click(p, '#menuLeader', 1100);
  await click(p, '#leaderOverlay .close, #leaderOverlay .x, #leaderOverlay .modal-close', 500);
  await dismiss(p);
  await click(p, '#menuEvent', 1000);
  await dismiss(p);
  await click(p, '#menuRules', 900);
  await dismiss(p);
  await stopRec('new-hall-tour');

  // 3) 典藏阁真实翻卡套
  console.log('录典藏阁…');
  await dismiss(p);
  await startRec();
  await click(p, '#menuShop', 1200);
  await p.mouse.move(960, 700);
  for (let i=0;i<7;i++) { await p.mouse.wheel(0, 260); await pause(260); }
  await pause(700);
  await stopRec('cabinet-browse');

  // 4) 经典牌桌真实出牌
  console.log('录经典牌桌出牌…');
  await dismiss(p);
  await click(p, '#menuStart', 1800);
  await startRec();
  await p.evaluate(() => {
    // 确保手牌里有能跟桌面的牌，让真实点击出牌成功
    if (typeof players !== 'undefined' && players[0] && discard && discard.length) {
      const top = discard[discard.length-1];
      if (!players[0].hand.some(c => c.color === currentColor || c.value === top.value || c.type === 'wild' || c.type === 'wd4')) {
        players[0].hand.push({ id: 99001, type:'num', color: currentColor, value: 6 });
        render();
      }
    }
  });
  await pause(450);
  const playable = p.locator('#hand .card.playable, #hand .card:not(.disabled)').first();
  if (await playable.count()) await playable.click({ force: true, timeout: 2500 }).catch(()=>{});
  await pause(800);
  if (await p.locator('#colorOverlay.show').count()) await click(p, '#colorOverlay .c-btn, #colorOverlay .color-chip, #colorOverlay button', 500);
  await pause(2600); // AI 回合动画
  await stopRec('table-play');

  // 5) 叠叠叠山芋模式真实出牌
  console.log('录叠叠叠…');
  await dismiss(p);
  await click(p, '#menuMore', 600);
  const stackBtn = p.locator('button').filter({ hasText: '叠叠叠' }).first();
  if (await stackBtn.count()) await stackBtn.click({ force: true, timeout: 2500 }).catch(()=>{});
  await pause(1800);
  await startRec();
  const stackCard = p.locator('#hand .card.playable, #hand .card:not(.disabled)').first();
  if (await stackCard.count()) await stackCard.click({ force: true, timeout: 2500 }).catch(()=>{});
  await pause(900);
  if (await p.locator('#colorOverlay.show').count()) await click(p, '#colorOverlay button', 400);
  await pause(2400);
  await stopRec('table-stack');

  // 6) 真实胜利结算
  console.log('录胜利结算…');
  await dismiss(p);
  await click(p, '#menuStart', 1600);
  await p.evaluate(() => {
    if (typeof players !== 'undefined' && players[0] && discard && discard.length) {
      const top = discard[discard.length-1];
      players[0].hand = [{ id: 99002, type:'num', color: currentColor, value: 3 }];
      for (let i=1;i<4;i++) if (players[i]) players[i].hand = [{id:99010+i,type:'num',color:'red',value:1},{id:99020+i,type:'num',color:'blue',value:2}];
      discard = [{ id: 99003, type:'num', color: currentColor === 'red' ? 'blue' : 'red', value: 8 }];
      render();
    }
  });
  await pause(350);
  await startRec();
  const last = p.locator('#hand .card').first();
  if (await last.count()) await last.click({ force: true, timeout: 2500 }).catch(()=>{});
  await pause(2600);
  await stopRec('end-win');

  await b.close();
  console.log('全部实机录屏完成');
})().catch(e => { console.error('✗', e.message); process.exit(1); });
