#!/usr/bin/env node
/* 补录牌桌实战 / 叠叠叠 / 真实结算 / 弹窗切换（不强行显示菜单，保证录到真实对局） */
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const REEL = path.join(ROOT, 'promo', '.update', 'reel');
const FF = 'D:/doooo/2026-12-14-18-26-42/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe';
const NEW = 'file:///' + ROOT.replace(/\\/g, '/') + '/index.html';
if (!fs.existsSync(REEL)) fs.mkdirSync(REEL, { recursive: true });
let client, frames = [], recStart = 0;
const pause = ms => new Promise(r => setTimeout(r, ms));

async function startRec() {
  frames = []; recStart = Date.now();
  await client.send('Page.startScreencast', { format:'jpeg', quality:84, maxWidth:1920, maxHeight:1080, everyNthFrame:1 });
}
async function stopRec(name) {
  await client.send('Page.stopScreencast');
  const elapsed = (Date.now() - recStart) / 1000;
  const dir = path.join(REEL, name);
  fs.mkdirSync(dir, { recursive:true });
  for (let i=0;i<frames.length;i++) fs.writeFileSync(path.join(dir, `f${String(i).padStart(5,'0')}.jpg`), frames[i]);
  const fps = Math.max(24, Math.min(90, frames.length / Math.max(0.1, elapsed)));
  const out = path.join(REEL, name + '.mp4');
  const r = spawnSync(FF, ['-y','-loglevel','error','-framerate',fps.toFixed(3),'-i',path.join(dir,'f%05d.jpg'),
    '-r','60','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p',
    '-vf','scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080',out], { encoding:'utf8' });
  if (r.status !== 0) throw new Error('编码 ' + name + ' 失败: ' + (r.stderr||'').slice(-500));
  console.log(`  ✓ reel ${name}: ${frames.length} 帧 / ${elapsed.toFixed(2)}s / ${fps.toFixed(1)}fps → ${(fs.statSync(out).size/1048576).toFixed(2)}MB`);
}
async function clearAll(p) {
  await p.evaluate(() => {
    document.querySelectorAll('.overlay, .shop-scene, .match-overlay').forEach(el => el.classList.remove('show'));
    const t = document.getElementById('toast'); if (t) { t.textContent=''; t.classList.remove('show'); }
  });
}
async function showMenu(p) { await clearAll(p); await p.evaluate(() => document.getElementById('menuOverlay').classList.add('show')); }
async function click(p, sel, wait=500) {
  const l = p.locator(sel).first();
  if (await l.count()) await l.click({ force:true, timeout:2500 }).catch(()=>{});
  await pause(wait);
}
async function boot(p) {
  await p.goto(NEW, { waitUntil:'load' });
  await pause(320);
  await p.locator('#onboardOld').click({ force:true }).catch(()=>{});
  await pause(220);
  await p.locator('#qualityOverlay .q-card[data-q="2"]').click({ force:true }).catch(()=>{});
  await pause(260);
  await p.evaluate(() => { try { SAVE.beans=99999; SAVE.toySynced=true; saveGame(); } catch(e){} });
  await clearAll(p);
  await pause(1200);
  await p.evaluate(() => { const t=document.getElementById('toast'); if(t){t.textContent='';t.classList.remove('show');} });
}
async function setPlayable(p, n=7) {
  await p.evaluate(k => {
    if (typeof players === 'undefined' || !players[0] || !discard || !discard.length) return;
    const top = discard[discard.length-1];
    const colors = ['red','blue','yellow','green'];
    players[0].hand = [];
    for (let i=0;i<k;i++) players[0].hand.push({ id: 91000+i, type:'num', color: i===0 ? currentColor : colors[i%4], value: (i+1)%10 });
    currentColor = currentColor || 'blue';
    render();
  }, n);
}

(async () => {
  const b = await chromium.launch({ channel:'msedge', headless:true });
  const ctx = await b.newContext({ viewport:{width:1920,height:1080}, deviceScaleFactor:1 });
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('  PAGEERR', e.message));
  client = await ctx.newCDPSession(p);
  client.on('Page.screencastFrame', async ({data, sessionId}) => {
    frames.push(Buffer.from(data,'base64'));
    await client.send('Page.screencastFrameAck', { sessionId }).catch(()=>{});
  });
  await boot(p);

  // 1) 经典牌桌：翻卡套进牌桌 → 连续出两张牌 + AI 动画
  console.log('录经典牌桌实战…');
  await showMenu(p);
  await startRec();
  await click(p, '#menuStart', 1900);
  await setPlayable(p, 7);
  await pause(300);
  await click(p, '#hand .card', 700);
  if (await p.locator('#colorOverlay.show').count()) await click(p, '#colorOverlay button', 400);
  await pause(2100);
  await click(p, '#hand .card', 600);
  if (await p.locator('#colorOverlay.show').count()) await click(p, '#colorOverlay button', 400);
  await pause(1800);
  await stopRec('table-play-more');

  // 2) 叠叠叠：更多玩法 → 叠叠叠 → 选角色 → 发牌 → 出牌
  console.log('录叠叠叠实战…');
  await clearAll(p);
  await click(p, '#btnExit, #exitBtn', 300).catch(()=>{});
  await showMenu(p);
  await click(p, '#menuMore', 500);
  await click(p, '#modeStack', 500);
  const charPick = p.locator('#charOverlay .char-card, #charOverlay .c-card, #charOverlay [data-char]').first();
  if (await charPick.count()) await charPick.click({ force:true, timeout:2500 }).catch(()=>{});
  await pause(1900);
  await startRec();
  const sc = p.locator('#hand .card.playable, #hand .card:not(.disabled)').first();
  if (await sc.count()) await sc.click({ force:true, timeout:2500 }).catch(()=>{});
  await pause(900);
  if (await p.locator('#colorOverlay.show').count()) await click(p, '#colorOverlay button', 400);
  await pause(2200);
  await stopRec('table-stack-real');

  // 3) 真实胜利结算
  console.log('录胜利结算…');
  await clearAll(p);
  await showMenu(p);
  await click(p, '#menuStart', 1900);
  await p.evaluate(() => {
    if (typeof players === 'undefined' || !players[0]) return;
    const c = currentColor || 'blue';
    players[0].hand = [{ id: 98001, type:'num', color:c, value:7 }];
    for (let i=1;i<4;i++) if (players[i]) players[i].hand = [{id:98010+i,type:'num',color:'red',value:1},{id:98020+i,type:'num',color:'blue',value:2}];
    discard = [{ id: 98003, type:'num', color: c==='red' ? 'blue' : 'red', value: 8 }];
    currentColor = c; render();
  });
  await pause(350);
  await startRec();
  await click(p, '#hand .card', 700);
  await pause(2600);
  await stopRec('end-win-real');

  // 4) 排行榜 / 活动 / 规则弹窗真实切换
  console.log('录外围系统切换…');
  await clearAll(p);
  await showMenu(p);
  await startRec();
  await click(p, '#menuLeader', 1000);
  await click(p, '#menuEvent', 1000);
  await click(p, '#menuRules', 1000);
  await click(p, '#menuSettings', 900);
  await stopRec('systems-tour');

  await b.close();
  console.log('补录完成');
})().catch(e => { console.error('✗', e.message); process.exit(1); });
