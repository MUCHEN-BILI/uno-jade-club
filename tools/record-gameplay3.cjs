#!/usr/bin/env node
/* 补录叠叠叠实战与真实胜利结算（直接触发真实对局启动，再真实点击出牌，录真实动画） */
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
async function startRec() { frames=[]; recStart=Date.now(); await client.send('Page.startScreencast',{format:'jpeg',quality:84,maxWidth:1920,maxHeight:1080,everyNthFrame:1}); }
async function stopRec(name) {
  await client.send('Page.stopScreencast');
  const elapsed=(Date.now()-recStart)/1000, dir=path.join(REEL,name);
  fs.mkdirSync(dir,{recursive:true});
  for(let i=0;i<frames.length;i++) fs.writeFileSync(path.join(dir,`f${String(i).padStart(5,'0')}.jpg`),frames[i]);
  const fps=Math.max(24,Math.min(90,frames.length/Math.max(0.1,elapsed)));
  const out=path.join(REEL,name+'.mp4');
  const r=spawnSync(FF,['-y','-loglevel','error','-framerate',fps.toFixed(3),'-i',path.join(dir,'f%05d.jpg'),
    '-r','60','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p',
    '-vf','scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080',out],{encoding:'utf8'});
  if(r.status!==0) throw new Error('编码失败: '+(r.stderr||'').slice(-500));
  console.log(`  ✓ reel ${name}: ${frames.length} 帧 / ${elapsed.toFixed(2)}s → ${(fs.statSync(out).size/1048576).toFixed(2)}MB`);
}
async function clearAll(p) {
  await p.evaluate(() => {
    document.querySelectorAll('.overlay, .shop-scene, .match-overlay').forEach(el => el.classList.remove('show'));
    const t = document.getElementById('toast'); if (t) { t.textContent=''; t.classList.remove('show'); }
  });
}
(async () => {
  const b = await chromium.launch({ channel:'msedge', headless:true });
  const ctx = await b.newContext({ viewport:{width:1920,height:1080}, deviceScaleFactor:1 });
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('  PAGEERR', e.message));
  client = await ctx.newCDPSession(p);
  client.on('Page.screencastFrame', async ({data,sessionId}) => {
    frames.push(Buffer.from(data,'base64'));
    await client.send('Page.screencastFrameAck',{sessionId}).catch(()=>{});
  });
  await p.goto(NEW,{waitUntil:'load'});
  await pause(320);
  await p.locator('#onboardOld').click({force:true}).catch(()=>{});
  await pause(220);
  await p.locator('#qualityOverlay .q-card[data-q="2"]').click({force:true}).catch(()=>{});
  await pause(260);
  await clearAll(p);
  await pause(1200);

  // 1) 叠叠叠：真实启动对局 → 出牌 → AI 回合
  console.log('录叠叠叠真实对局…');
  await p.evaluate(() => {
    gameMode='stack'; startGame(); gen++; dealing=false;
    document.body.classList.remove('dealing');
    document.getElementById('flyLayer').innerHTML='';
    const top = discard[discard.length-1] || {type:'num',color:'blue',value:4};
    discard=[{id:99001,type:'num',color:top.color||'blue',value:4}];
    currentColor=top.color||'blue';
    const cs=['red','blue','yellow','green'];
    players[0].hand=[
      {id:99010,type:'num',color:currentColor,value:7},
      {id:99011,type:'num',color:cs[0],value:2},{id:99012,type:'num',color:cs[1],value:5},
      {id:99013,type:'draw2',color:cs[2]},{id:99014,type:'num',color:cs[3],value:9},
      {id:99015,type:'num',color:cs[0],value:1},{id:99016,type:'wild',color:'wild'}
    ];
    render();
  });
  await pause(600);
  await clearAll(p);
  await startRec();
  const c1 = p.locator('#hand .card').first();
  if (await c1.count()) await c1.click({force:true,timeout:2500}).catch(()=>{});
  await pause(700);
  if (await p.locator('#colorOverlay.show').count()) await p.locator('#colorOverlay button').first().click({force:true}).catch(()=>{});
  await pause(2600);
  await stopRec('table-stack-v2');

  // 2) 真实胜利结算
  console.log('录真实胜利结算…');
  await p.evaluate(() => {
    gameMode='classic'; startGame(); gen++; dealing=false;
    document.body.classList.remove('dealing');
    document.getElementById('flyLayer').innerHTML='';
    const c = currentColor || 'blue';
    discard=[{id:99101,type:'num',color:c==='red'?'blue':'red',value:8}];
    currentColor=c;
    players[0].hand=[{id:99102,type:'num',color:c,value:7}];
    for(let i=1;i<4;i++) if(players[i]) players[i].hand=[{id:99110+i,type:'num',color:'red',value:1},{id:99120+i,type:'num',color:'blue',value:2}];
    render();
  });
  await pause(600);
  await clearAll(p);
  await startRec();
  const c2 = p.locator('#hand .card').first();
  if (await c2.count()) await c2.click({force:true,timeout:2500}).catch(()=>{});
  await pause(2800);
  await stopRec('end-win-v2');

  await b.close();
  console.log('补录完成');
})().catch(e => { console.error('✗', e.message); process.exit(1); });
