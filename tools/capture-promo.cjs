#!/usr/bin/env node
/* 后台无头采集：神话池十连必出神话（1080p / 60fps / 可控虚拟时钟 / 简易运镜 + 慢放）
   用法：NODE_PATH=D:/doooo/2026-12-14-18-26-42/node_modules node tools/capture-promo.cjs */
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'promo');
const FRAMES = path.join(OUT, '.frames');
const MP4 = path.join(OUT, 'myth-ten-pull.mp4');
const FFMPEG = 'D:/doooo/2026-12-14-18-26-42/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe';
const URL = 'http://127.0.0.1:8765/index.html';
const W = 1920, H = 1080, FPS = 60, DUR = 9.6, N = Math.round(FPS * DUR);

const CLOCK_INIT = `(() => {
  let vt = 0, rate = 1, tid = 1, rid = 1, rafQ = [], timers = [];
  const animBase = new WeakMap();
  const BASE = 1766000000000;
  window.__clock = {
    now: () => vt,
    get rate(){ return rate; },
    setRate(r){ rate = r; },
    step(dt){
      vt += dt * rate;
      const due = timers.filter(t => t.at <= vt).sort((a,b)=>a.at-b.at || a.id-b.id);
      timers = timers.filter(t => t.at > vt);
      for (const t of due) { try { t.cb.apply(null, t.args); } catch(e){} }
      const q = rafQ; rafQ = [];
      for (const cb of q) { try { cb(vt); } catch(e){} }
      try {
        for (const a of document.getAnimations()) {
          if (!animBase.has(a)) animBase.set(a, vt);
          a.pause();
          a.currentTime = Math.max(0, vt - animBase.get(a));
        }
      } catch(e){}
    }
  };
  window.requestAnimationFrame = cb => { rafQ.push(cb); return rid++; };
  window.cancelAnimationFrame = () => {};
  window.setTimeout = (cb, ms, ...args) => { const id = tid++; timers.push({id, at: vt + (Number(ms)||0), cb, args}); return id; };
  window.clearTimeout = id => { timers = timers.filter(t => t.id !== id); };
  window.setInterval = (cb, ms, ...args) => {
    const id = tid++;
    const tick = () => { try { cb.apply(null, args); } catch(e){} timers.push({id, at: vt + (Number(ms)||0), cb: tick, args: []}); };
    timers.push({id, at: vt + (Number(ms)||0), cb: tick, args: []});
    return id;
  };
  window.clearInterval = window.clearTimeout;
  performance.now = () => vt;
  Date.now = () => BASE + vt;
})();`;

const easeInOut = u => u < .5 ? 4*u*u*u : 1 - Math.pow(-2*u+2, 3)/2;
const easeOut = u => 1 - Math.pow(1-u, 3);
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
const lerp = (a,b,u) => a + (b-a)*u;

function cameraAt(t, btn) {
  const cx = W/2, cy = H/2;
  const bx = btn.x + btn.width/2, by = btn.y + btn.height/2;
  let s = 1, fx = cx, fy = cy;
  if (t < 0.6) { s = 1; }
  else if (t < 1.8) {
    const u = easeInOut(clamp((t-0.6)/1.2, 0, 1));
    s = lerp(1, 1.6, u); fx = lerp(cx, bx, u); fy = lerp(cy, by, u);
  } else if (t < 2.6) { s = 1.6; fx = bx; fy = by; }
  else if (t < 3.4) {
    const u = easeOut(clamp((t-2.6)/0.8, 0, 1));
    s = lerp(1.6, 1, u); fx = lerp(bx, cx, u); fy = lerp(by, cy, u);
  } else if (t < 3.6) { s = 1; }
  else if (t < 6.0) { s = lerp(1, 1.12, easeInOut(clamp((t-3.6)/2.4, 0, 1))); }
  else if (t < 7.2) { s = 1.12; }
  else { s = lerp(1.12, 1, easeInOut(clamp((t-7.2)/1.8, 0, 1))); }
  const tx = clamp(cx - fx*s, W*(1-s), 0);
  const ty = clamp(cy - fy*s, H*(1-s), 0);
  return { s, tx, ty };
}

(async () => {
  fs.rmSync(FRAMES, { recursive: true, force: true });
  fs.mkdirSync(FRAMES, { recursive: true });
  const b = await chromium.launch({ channel: 'msedge', headless: true });
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await ctx.addInitScript(CLOCK_INIT);
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto(URL, { waitUntil: 'load' });
  await p.evaluate(() => {
    for (let i=0;i<20;i++) window.__clock.step(1000/60);
  });
  await p.getByRole('button', { name: /老牌友/ }).click().catch(()=>{});
  await p.evaluate(() => {
    for (let i=0;i<20;i++) window.__clock.step(1000/60);
  });
  await p.locator('#qualityOverlay .q-card[data-q="2"]').click({ force: true }).catch(()=>{});
  await p.evaluate(() => {
    for (let i=0;i<20;i++) window.__clock.step(1000/60);
    openShop();
    document.querySelector('#shopCats .shop-nav[data-cat="pool"]').click();
    for (let i=0;i<20;i++) window.__clock.step(1000/60);
    SAVE.beans = 99999;
    SAVE.pool = { pulls:0, legendPity:0, frag:0, myth:null };
    SAVE.toySynced = true; SAVE.toyOpenId = 'promo-local-capture'; SAVE.mythEpoch = 45;
    poolAssignSerial = async function(){ const st = poolState(); if (st.myth) st.myth.serial = 45; saveGame(); return true; };
    let rolled = 0;
    poolRollOne = function(st){
      rolled++;
      if (rolled === 1) { st.legendPity = 0; return {kind:'mythic', skin:'clock', name:'黄铜大本钟', rar:'mythic', isNew:true}; }
      return {kind:'frag', add: 6 + (rolled % 5), name:'神话碎片', rar:'rare'};
    };
    renderPoolPage();
    const wrap = document.getElementById('wrap');
    wrap.style.transformOrigin = '0 0';
    document.body.style.background = 'radial-gradient(ellipse at 50% 112%,rgba(120,70,20,.34),transparent 56%),linear-gradient(160deg,#14150f 0%,#0b100c 45%,#070908 100%)';
  });
  for (let i=0;i<12;i++) await p.evaluate(() => window.__clock.step(1000/60));
  const btn = await p.locator('#poolBtn10').boundingBox();
  if (!btn) throw new Error('未找到 #poolBtn10');
  console.log('十连按钮位置:', JSON.stringify(btn));

  let clicked = false;
  const t0 = Date.now();
  for (let i = 0; i < N; i++) {
    const t = i / FPS;
    const rate = (t >= 3.6 && t < 6.0) ? 0.3 : 1;
    await p.evaluate(([dt, r]) => { window.__clock.setRate(r); window.__clock.step(dt); }, [1000/FPS, rate]);
    if (!clicked && t >= 2.6) {
      clicked = true;
      await p.locator('#poolBtn10').click({ force: true }).catch(e => console.log('click err', e.message));
    }
    const c = cameraAt(t, btn);
    await p.evaluate(([s, tx, ty]) => {
      const w = document.getElementById('wrap');
      if (w) w.style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${s.toFixed(4)})`;
    }, [c.s, c.tx, c.ty]);
    await p.screenshot({ path: path.join(FRAMES, `f${String(i).padStart(5,'0')}.jpg`), type: 'jpeg', quality: 94 });
    if (i % 60 === 0) console.log(`frame ${i}/${N} t=${t.toFixed(1)}s rate=${rate}`);
  }
  await b.close();
  console.log('采集耗时:', ((Date.now()-t0)/1000).toFixed(1), 's');

  const ff = spawnSync(FFMPEG, ['-y','-loglevel','error','-framerate',String(FPS),
    '-i', path.join(FRAMES, 'f%05d.jpg'),
    '-vf','fade=t=in:st=0:d=0.45,fade=t=out:st=9.15:d=0.45',
    '-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-r',String(FPS),
    '-movflags','+faststart', MP4], { stdio: 'inherit' });
  if (ff.status !== 0) throw new Error('ffmpeg 编码失败');
  fs.rmSync(FRAMES, { recursive: true, force: true });
  console.log('✓', MP4, (fs.statSync(MP4).size/1024/1024).toFixed(2), 'MB');
})().catch(e => { console.error('✗', e); process.exit(1); });
