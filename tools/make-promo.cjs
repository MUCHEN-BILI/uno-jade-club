#!/usr/bin/env node
/* 宣传片整片流水线：配音驱动剪辑（1080p60 实机画面 + AI 男女双声 + 逐句字幕 + BGM + 封面）
   用法：NODE_PATH=D:/doooo/2026-12-14-18-26-42/node_modules node tools/make-promo.cjs */
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const PROMO = path.join(ROOT, 'promo');
const OUT = path.join(PROMO, '.video');
const FRAMES = path.join(PROMO, '.frames');
const FFMPEG = 'D:/doooo/2026-12-14-18-26-42/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe';
const GAME = 'file:///' + ROOT.replace(/\\/g, '/') + '/index.html';
const SHOWCASE = 'file:///' + ROOT.replace(/\\/g, '/') + '/promo/skin-showcase.html';
const W = 1920, H = 1080, FPS = 60;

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

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
const easeInOut = u => u < .5 ? 4*u*u*u : 1 - Math.pow(-2*u+2, 3)/2;
const easeOut = u => 1 - Math.pow(1-u, 3);

function camera(p, s, fx = W/2, fy = H/2, sel = '#wrap') {
  const tx = clamp(W/2 - fx*s, W*(1-s), 0);
  const ty = clamp(H/2 - fy*s, H*(1-s), 0);
  return p.evaluate(([sel, s, tx, ty]) => {
    const el = document.querySelector(sel);
    if (el) { el.style.transformOrigin = '0 0'; el.style.transform = `translate(${tx.toFixed(2)}px,${ty.toFixed(2)}px) scale(${s.toFixed(4)})`; }
  }, [sel, s, tx, ty]);
}

async function setupBase(p) {
  await p.goto(GAME, { waitUntil: 'load' });
  await p.evaluate(() => { for (let i=0;i<20;i++) window.__clock.step(1000/60); });
  await p.getByRole('button', { name: /老牌友/ }).click().catch(()=>{});
  await p.locator('#qualityOverlay .q-card[data-q="2"]').click({ force: true }).catch(()=>{});
  await p.evaluate(() => {
    for (let i=0;i<20;i++) window.__clock.step(1000/60);
    SAVE.beans = 99999; SAVE.toySynced = true; SAVE.toyOpenId = 'promo-local-capture';
    try { localStorage.setItem('uno_online_rule_seen', '1'); } catch(e){}
    const ev = document.getElementById('eventsOverlay'); if (ev) ev.classList.remove('show');
    saveGame();
  });
}

/* ── 幕 1：神话池十连出货 ── */
async function scenePool(p, u, t, state) {
  let rate = 1;
  if (u > 0.38 && u < 0.72) rate = 0.3;
  await p.evaluate(([dt, r]) => { window.__clock.setRate(r); window.__clock.step(dt); }, [1000/FPS, rate]);
  if (!state.clicked && u >= 0.33) {
    state.clicked = true;
    await p.locator('#poolBtn10').click({ force: true }).catch(()=>{});
  }
  const btn = state.btn;
  const bx = btn.x + btn.width/2, by = btn.y + btn.height/2;
  let s = 1, fx = W/2, fy = H/2;
  if (u < 0.10) { s = 1; }
  else if (u < 0.22) { const k = easeInOut(clamp((u-0.10)/0.12,0,1)); s = lerp(1,1.6,k); fx = lerp(W/2,bx,k); fy = lerp(H/2,by,k); }
  else if (u < 0.31) { s = 1.6; fx = bx; fy = by; }
  else if (u < 0.38) { const k = easeOut(clamp((u-0.31)/0.07,0,1)); s = lerp(1.6,1,k); fx = lerp(bx,W/2,k); fy = lerp(by,H/2,k); }
  else if (u < 0.72) { s = lerp(1,1.12,easeInOut(clamp((u-0.38)/0.34,0,1))); }
  else if (u < 0.88) { s = 1.12; }
  else { s = lerp(1.12,1,easeInOut(clamp((u-0.88)/0.12,0,1))); }
  await camera(p, s, fx, fy);
}
async function initPool(p) {
  await setupBase(p);
  await p.evaluate(() => {
    openShop();
    document.querySelector('#shopCats .shop-nav[data-cat="pool"]').click();
    for (let i=0;i<20;i++) window.__clock.step(1000/60);
    SAVE.pool = { pulls:0, legendPity:0, frag:0, myth:null };
    SAVE.mythEpoch = 45;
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
    for (let i=0;i<12;i++) window.__clock.step(1000/60);
  });
  return { btn: await p.locator('#poolBtn10').boundingBox(), clicked: false };
}

/* ── 幕 2：大厅 → 钟楼名册 ── */
async function initHall(p) {
  await setupBase(p);
  await p.evaluate(() => {
    const names=['沐晨','阿呆','铁蛋','小翠','牌佬','星尘','钟楼客','夜航'];
    const cells=[];
    for(let i=1;i<=200;i++){
      const o=i<=12?{n:i,name:names[(i-1)%names.length],ts:1766000000000-(i*86400000)}:null;
      if(o){
        cells.push('<div class="hof-card owned"><div class="hof-ribbon">No.'+poolPad3(i)+'</div>'+
          '<div class="hof-ava"><span class="hof-monogram">'+o.name.slice(0,1)+'</span></div>'+
          '<div class="hof-name">'+o.name+'</div><div class="hof-date">12/'+(26-(i%12))+'</div></div>');
      }else{
        cells.push('<div class="hof-card"><div class="hof-ribbon dim">No.'+poolPad3(i)+'</div><div class="hof-seal"></div><div class="hof-name dim">待揭晓</div></div>');
      }
    }
    $('hofGrid').innerHTML=cells.join('');
    $('hofSub').textContent='第 1 期全服限量 200 份 · 已出 12 份 · 剩余 188 份';
    $('hofProgressFill').style.width='6%';
  });
  return { opened: false };
}
async function sceneHall(p, u, t, state) {
  await p.evaluate(() => window.__clock.step(1000/60));
  if (!state.opened && u >= 0.28) {
    state.opened = true;
    await p.evaluate(() => $('hallOfFameOverlay').classList.add('show'));
  }
  let s = 1.0;
  if (u < 0.28) s = lerp(1, 1.06, easeInOut(u/0.28));
  else s = lerp(1.06, 1.16, easeInOut(clamp((u-0.28)/0.5,0,1)));
  await camera(p, s, W/2, H/2 - (u > 0.28 ? 40 : 0));
}

/* ── 幕 3：真实牌桌对局 ── */
async function initTable(p) {
  await setupBase(p);
  await p.evaluate(() => {
    SAVE.equipped.skin = 'rankapex';
    gameMode = 'classic';
    startGame();
    // 注入一套好看的手牌用于展示
    const ids = [];
    players[0].hand = [
      {id:'p1',type:'num',color:'red',value:7},
      {id:'p2',type:'draw2',color:'blue'},
      {id:'p3',type:'wd4',color:'wild'},
      {id:'p4',type:'num',color:'yellow',value:3},
      {id:'p5',type:'wd',color:'wild'},
      {id:'p6',type:'num',color:'green',value:9},
      {id:'p7',type:'draw2',color:'yellow'},
      {id:'p8',type:'num',color:'blue',value:2}
    ];
    players[0].hand.forEach(c => c._skin = 'rankapex');
    currentColor = 'red';
    render();
    for (let i=0;i<20;i++) window.__clock.step(1000/60);
  });
  return { played: 0, wild: false };
}
async function sceneTable(p, u, t, state) {
  await p.evaluate(() => window.__clock.step(1000/60));
  if (state.played === 0 && u >= 0.34) {
    state.played = 1;
    await p.evaluate(() => {
      const idx = players[0].hand.findIndex(c => canPlay(c, players[0]));
      if (idx >= 0) onCardClick(idx);
    }).catch(()=>{});
  }
  if (!state.wild && u >= 0.72) {
    state.wild = true;
    await p.evaluate(() => {
      // 展示万能牌四色选择盘的视觉高亮
      const w = document.querySelector('#hand .card.wild');
      if (w) w.classList.add('picked');
    }).catch(()=>{});
  }
  let s = 1, fx = W/2, fy = H/2;
  if (u < 0.25) s = lerp(1, 1.10, easeInOut(u/0.25));
  else if (u < 0.65) { s = 1.10; fx = W/2; fy = H/2 + 30; }
  else s = lerp(1.10, 1.02, easeInOut(clamp((u-0.65)/0.35,0,1)));
  await camera(p, s, fx, fy);
}

/* ── 幕 4：卡套图鉴 15 款依次弹出 ── */
async function initShowcase(p) {
  await p.goto(SHOWCASE, { waitUntil: 'load' });
  await p.evaluate(() => { for (let i=0;i<10;i++) window.__clock.step(1000/60); });
  return { revealed: false };
}
async function sceneShowcase(p, u, t, state) {
  if (!state.revealed) { state.revealed = true; await p.evaluate(() => playReveal()); }
  await p.evaluate(() => window.__clock.step(1000/60));
  const s = lerp(1, 1.07, easeInOut(clamp(u/0.8,0,1)));
  await camera(p, s, W/2, H/2, '.shell');
}

/* ── 幕 5：联机独立界面 + 段位殿堂 → 回大厅 ── */
async function initOnline(p) {
  await setupBase(p);
  await p.evaluate(() => {
    SAVE.rank = {tier:6,sub:2,rp:50,placed:5,pw:12,streak:4,shield:1,seasonWins:42,seasonLosses:8};
    SAVE.rankClaimed = [0,1,2,3,4,5]; saveGame();
    openOnlineLobby();
    for (let i=0;i<10;i++) window.__clock.step(1000/60);
  });
  return { rankOpen: false, closed: false };
}
async function sceneOnline(p, u, t, state) {
  await p.evaluate(() => window.__clock.step(1000/60));
  if (!state.rankOpen && u >= 0.42) {
    state.rankOpen = true;
    await p.locator('#rankOpenBtn').click({ force: true }).catch(()=>{});
  }
  if (!state.closed && u >= 0.86) {
    state.closed = true;
    await p.evaluate(() => {
      $('rankOverlay').classList.remove('show');
      $('onlineOverlay').classList.remove('show');
      fitMenu();
    });
  }
  let s = 1;
  if (u < 0.42) s = lerp(1, 1.06, easeInOut(u/0.42));
  else if (u < 0.86) s = lerp(1.06, 1.02, easeInOut(clamp((u-0.42)/0.44,0,1)));
  else s = lerp(1.02, 1, easeInOut(clamp((u-0.86)/0.14,0,1)));
  await camera(p, s, W/2, H/2);
}

const SCENES = { pool: [initPool, scenePool], hall: [initHall, sceneHall],
  table: [initTable, sceneTable], showcase: [initShowcase, sceneShowcase], online: [initOnline, sceneOnline] };

function makeBgm(path, seconds) {
  // 轻快电子 BGM：C大调琶音 + 和弦垫 + 轻鼓，44.1kHz 16bit 立体声
  const sr = 22050, n = Math.floor(seconds * sr);
  const buf = Buffer.alloc(n * 4);
  const chords = [[261.63,329.63,392.00],[220.00,261.63,329.63],[174.61,220.00,261.63],[196.00,246.94,293.66]];
  const arp = [0,1,2,1,2,1,0,1];
  for (let i=0;i<n;i++) {
    const t = i/sr;
    const ci = Math.floor(t/4) % 4;
    const ch = chords[ci];
    const beat = (t % 0.5)/0.5;
    const ai = Math.floor(t/0.25) % arp.length;
    const f = ch[arp[ai]] * 2;
    const pad = ch.reduce((a,ff)=>a+Math.sin(2*Math.PI*ff*t)*0.055,0) * (0.7+0.3*Math.sin(2*Math.PI*0.25*t));
    const lead = Math.sin(2*Math.PI*f*t) * Math.exp(-beat*2.2) * 0.09;
    const kick = Math.sin(2*Math.PI*(110-60*((t%0.5)/0.5))*t) * Math.exp(-((t%0.5)*26)) * 0.16;
    const hat = ((Math.sin(t*17345)*43758.5)%1) * Math.exp(-((t%0.25)*60)) * 0.025;
    let v = Math.max(-1, Math.min(1, pad + lead + kick + hat));
    const s = Math.round(v * 26000);
    buf.writeInt16LE(s, i*4); buf.writeInt16LE(s, i*4+2);
  }
  fs.writeFileSync(path, Buffer.concat([Buffer.from('RIFF'), (()=>{const b=Buffer.alloc(4);b.writeUInt32LE(36+buf.length);return b;})(),
    Buffer.from('WAVEfmt '), (()=>{const b=Buffer.alloc(4);b.writeUInt32LE(16);return b;})(),
    (()=>{const b=Buffer.alloc(2);b.writeUInt16LE(1);return b;})(),
    (()=>{const b=Buffer.alloc(2);b.writeUInt16LE(2);return b;})(),
    (()=>{const b=Buffer.alloc(4);b.writeUInt32LE(sr);return b;})(),
    (()=>{const b=Buffer.alloc(4);b.writeUInt32LE(sr*4);return b;})(),
    (()=>{const b=Buffer.alloc(2);b.writeUInt16LE(4);return b;})(),
    (()=>{const b=Buffer.alloc(2);b.writeUInt16LE(16);return b;})(),
    Buffer.from('data'), (()=>{const b=Buffer.alloc(4);b.writeUInt32LE(buf.length);return b;})(), buf]));
}

(async () => {
  const tlPath = path.join(PROMO, '.voice', 'timeline.json');
  if (!fs.existsSync(tlPath)) throw new Error('请先运行 python tools/promo-voice.py');
  const tl = JSON.parse(fs.readFileSync(tlPath, 'utf8'));
  if (!fs.existsSync(FRAMES)) fs.mkdirSync(FRAMES, { recursive: true });
  if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

  const b = await chromium.launch({ channel: 'msedge', headless: true });
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await ctx.addInitScript(CLOCK_INIT);
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));

  const SKIP = new Set((process.env.SKIP_SCENES || '').split(',').filter(Boolean));
  const concat = [];
  for (const sc of tl.config.scenes) {
    const mp4 = path.join(OUT, `${sc.id}.mp4`);
    if (SKIP.has(sc.id) && fs.existsSync(mp4)) {
      concat.push(`file '${mp4.replace(/\\/g,'/')}'`);
      console.log(`↷ 幕 ${sc.id}: 复用已有素材`);
      continue;
    }
    const [init, frame] = SCENES[sc.id];
    const sd = path.join(FRAMES, sc.id);
    fs.mkdirSync(sd, { recursive: true });
    const state = await init(p);
    const dur = sc.audioDur + tl.config.gapScene;
    const N = Math.round(dur * FPS);
    const t0 = Date.now();
    for (let i = 0; i < N; i++) {
      const t = i / FPS, u = i / N;
      await frame(p, u, t, state);
      await p.screenshot({ path: path.join(sd, `f${String(i).padStart(5,'0')}.jpg`), type: 'jpeg', quality: 92 });
    }
    const ff = spawnSync(FFMPEG, ['-y','-loglevel','error','-framerate',String(FPS),
      '-i', path.join(sd,'f%05d.jpg'), '-c:v','libx264','-preset','fast','-crf','16',
      '-pix_fmt','yuv420p','-r',String(FPS), mp4], { stdio: 'inherit' });
    if (ff.status !== 0) throw new Error('编码失败 ' + sc.id);
    concat.push(`file '${mp4.replace(/\\/g,'/')}'`);
    console.log(`✓ 幕 ${sc.id}: ${N} 帧 / ${dur.toFixed(2)}s，耗时 ${((Date.now()-t0)/1000).toFixed(1)}s`);
  }
  await b.close();

  const list = path.join(OUT, 'list.txt');
  fs.writeFileSync(list, concat.join('\n') + '\n');
  const silent = path.join(OUT, 'silent.mp4');
  spawnSync(FFMPEG, ['-y','-loglevel','error','-f','concat','-safe','0','-i',list,'-c','copy',silent], { stdio: 'inherit' });

  const bgm = path.join(OUT, 'bgm.wav');
  makeBgm(bgm, tl.total + 2);

  // 生成 1920×1080 坐标系的 ASS 字幕（避免 libass 默认 PlayRes 缩放导致字号放大）
  const assTime = s => {
    const cs = Math.round(s * 100);
    const h = Math.floor(cs / 360000), m = Math.floor(cs / 6000) % 60, sec = Math.floor(cs / 100) % 60, c = cs % 100;
    return `${h}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}.${String(c).padStart(2,'0')}`;
  };
  const ass = path.join(OUT, 'subs.ass');
  const head = `[Script Info]\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\nWrapStyle: 2\nScaledBorderAndShadow: yes\n\n` +
    `[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n` +
    `Style: Default,Microsoft YaHei,44,&H00FFFFFF,&H00FFFFFF,&H00101410,&H80000000,-1,0,0,0,100,100,0,0,1,3,1,2,90,90,22,1\n\n` +
    `[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n`;
  fs.writeFileSync(ass, head + tl.lines.map(l =>
    `Dialogue: 0,${assTime(l.start)},${assTime(l.end)},Default,,0,0,0,,${l.text}`).join('\n') + '\n', 'utf8');

  const final = path.join(PROMO, 'uno-jade-promo.mp4');
  const fc = `[2:a]volume=0.22[bg];[1:a][bg]sidechaincompress=threshold=0.03:ratio=5:attack=15:release=260[ducked];` +
             `[1:a][ducked]amix=inputs=2:duration=first,volume=1.1,alimiter=limit=0.9[a]`;
  const f2 = spawnSync(FFMPEG, ['-y','-loglevel','error','-i',silent,'-i',tl.voiceWav,'-i',bgm,
    '-filter_complex',fc,'-map','0:v','-map','[a]',
    '-vf','ass=promo/.video/subs.ass',
    '-c:v','libx264','-preset','fast','-crf','17','-pix_fmt','yuv420p',
    '-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest', final], { stdio: 'inherit' });
  if (f2.status !== 0) throw new Error('最终合成失败');
  console.log('✓ 成片:', final, (fs.statSync(final).size/1024/1024).toFixed(2), 'MB');

  // 封面：抽神话卡特写帧并压标题
  const cover = path.join(PROMO, 'uno-jade-cover.png');
  const poolMp4 = path.join(OUT, 'pool.mp4');
  spawnSync(FFMPEG, ['-y','-loglevel','error','-ss','6.2','-i',poolMp4,'-frames:v','1',cover], { stdio: 'inherit' });
  console.log('✓ 封面:', cover);
})().catch(e => { console.error('✗', e); process.exit(1); });
