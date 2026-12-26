#!/usr/bin/env node
/* 宣传片整片流水线 v2：配音驱动剪辑 + 7 幕实机 + xfade 转场 + 语义花字 + BGM + 封面
   用法：NODE_PATH=D:/doooo/2026-12-14-18-26-42/node_modules node tools/make-promo.cjs */
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const PROMO = path.join(ROOT, 'promo');
const OUT = path.join(PROMO, '.video');
const FRAMES = path.join(PROMO, '.frames', 'v10');
const NEW_FF = 'D:/doooo/.ffmpeg-new/ffmpeg-9.1-essentials_build/bin/ffmpeg.exe';
const OLD_FF = 'D:/doooo/2026-12-14-18-26-42/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe';
const FFMPEG = fs.existsSync(NEW_FF) ? NEW_FF : OLD_FF;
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
const easeIn = u => u*u*u;

function camera(p, s, fx = W/2, fy = H/2, sel = '#wrap', shake = 0) {
  const tx = clamp(W/2 - fx*s, W*(1-s), 0) + shake;
  const ty = clamp(H/2 - fy*s, H*(1-s), 0) + shake * 0.5;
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

/* ── 幕 1：第 1 秒立主体（真实牌桌 · 发牌到手 · 出第一张） ── */
async function initIntro(p) {
  await setupBase(p);
  await p.evaluate(() => {
    SAVE.equipped.skin = 'rankapex';
    gameMode = 'classic'; startGame();
    players[0].hand = [
      {id:'i1',type:'num',color:'red',value:7},
      {id:'i2',type:'num',color:'blue',value:2},
      {id:'i3',type:'wd',color:'wild'},
      {id:'i4',type:'num',color:'yellow',value:5},
      {id:'i5',type:'draw2',color:'green'},
      {id:'i6',type:'num',color:'red',value:9},
      {id:'i7',type:'num',color:'green',value:1}
    ];
    players[0].hand.forEach(c => c._skin = 'rankapex');
    currentColor = 'red'; render();
    for (let i=0;i<20;i++) window.__clock.step(1000/60);
  });
  return { played: false };
}
async function sceneIntro(p, u, t, state) {
  await p.evaluate(() => window.__clock.step(1000/60));
  if (!state.played && u >= 0.52) {
    state.played = true;
    await p.evaluate(() => {
      const i = players[0].hand.findIndex(c => canPlay(c, players[0]));
      if (i >= 0) onCardClick(i);
    }).catch(()=>{});
  }
  let s = 1, fx = W/2, fy = H/2, shake = 0;
  if (u < 0.30) { const k = easeInOut(u/0.30); s = lerp(1,1.24,k); fx = lerp(W/2,W/2,k); fy = lerp(H/2,H/2+150,k); }
  else if (u < 0.52) { s = 1.24; fy = H/2 + 150; }
  else if (u < 0.60) { s = 1.10; fy = H/2 + 20; shake = Math.sin(u*600)*5; }
  else s = lerp(1.10,1.02,easeInOut(clamp((u-0.60)/0.40,0,1)));
  await camera(p, s, fx, fy, '#wrap', shake);
}

/* ── 幕 5：神话池十连（转折·撞见惊喜） ── */
async function scenePool(p, u, t, state) {
  let rate = 1;
  if (u > 0.58 && u < 0.86) rate = 0.28;
  await p.evaluate(([dt, r]) => { window.__clock.setRate(r); window.__clock.step(dt); }, [1000/FPS, rate]);
  if (!state.clicked && u >= 0.52) {
    state.clicked = true;
    await p.locator('#poolBtn10').click({ force: true }).catch(()=>{});
  }
  const btn = state.btn, bx = btn.x + btn.width/2, by = btn.y + btn.height/2;
  let s = 1, fx = W/2, fy = H/2, shake = 0;
  if (u < 0.34) s = 1;
  else if (u < 0.46) { const k = easeInOut(clamp((u-0.34)/0.12,0,1)); s = lerp(1,1.68,k); fx = lerp(W/2,bx,k); fy = lerp(H/2,by,k); }
  else if (u < 0.51) { s = 1.68; fx = bx; fy = by; }
  else if (u < 0.56) { const k = easeOut(clamp((u-0.51)/0.05,0,1)); s = lerp(1.68,1,k); fx = lerp(bx,W/2,k); fy = lerp(by,H/2,k); }
  else if (u < 0.86) s = lerp(1,1.14,easeInOut(clamp((u-0.56)/0.30,0,1)));
  else s = 1.14;
  if (u >= 0.52 && u < 0.55) shake = Math.sin(u*600)*7;
  await camera(p, s, fx, fy, '#wrap', shake);
}
async function initPool(p) {
  await setupBase(p);
  await p.evaluate(() => {
    ['modeOverlay','charOverlay','eventsOverlay','hallOfFameOverlay','rankOverlay','onlineOverlay','matchOverlay']
      .forEach(id=>{const el=document.getElementById(id);if(el)el.classList.remove('show');});
    openShop();
    $('shopOverlay').classList.add('show');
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

/* ── 幕 2：钟楼名册 ── */
async function initHall(p) {
  await setupBase(p);
  await p.evaluate(() => {
    const names=['沐晨','阿呆','铁蛋','小翠','牌佬','星尘','钟楼客','夜航'];
    const cells=[];
    for(let i=1;i<=200;i++){
      const o=i<=12?{n:i,name:names[(i-1)%names.length]}:null;
      if(o) cells.push('<div class="hof-card owned"><div class="hof-ribbon">No.'+poolPad3(i)+'</div>'+
        '<div class="hof-ava"><span class="hof-monogram">'+o.name.slice(0,1)+'</span></div>'+
        '<div class="hof-name">'+o.name+'</div><div class="hof-date">12/'+(26-(i%12))+'</div></div>');
      else cells.push('<div class="hof-card"><div class="hof-ribbon dim">No.'+poolPad3(i)+'</div><div class="hof-seal"></div><div class="hof-name dim">待揭晓</div></div>');
    }
    $('hofGrid').innerHTML=cells.join('');
    $('hofSub').textContent='第 1 期全服限量 200 份 · 已出 12 份 · 剩余 188 份';
    $('hofProgressFill').style.width='6%';
  });
  return { opened: false };
}
async function sceneHall(p, u, t, state) {
  await p.evaluate(() => window.__clock.step(1000/60));
  if (!state.opened && u >= 0.04) {
    state.opened = true;
    await p.evaluate(() => $('hallOfFameOverlay').classList.add('show'));
  }
  let s = 1, fx = W/2, fy = H/2;
  if (u < 0.04) s = 1;
  else if (u < 0.52) { const k = easeInOut(clamp((u-0.04)/0.48,0,1)); s = lerp(1.04,1.42,k); fx = lerp(W/2,420,k); fy = lerp(H/2,300,k); }
  else { const k = easeInOut(clamp((u-0.52)/0.48,0,1)); s = lerp(1.42,1.18,k); fx = lerp(420,1480,k); fy = lerp(300,620,k); }
  await camera(p, s, fx, fy);
}

/* ── 幕 3：牌桌 +2 / +4 / 万能牌 ── */
async function initTable(p) {
  await setupBase(p);
  await p.evaluate(() => {
    SAVE.equipped.skin = 'rankapex';
    gameMode = 'classic'; startGame();
    // 让发牌动画的排队回调全部失效，避免旧手牌节点事后塞回 #hand
    gen++;
    const fl = document.getElementById('flyLayer'); if (fl) fl.innerHTML = '';
    dealing = false; document.body.classList.remove('dealing');
    players[0].hand = [{id:9001,type:'num',color:'red',value:7,_skin:'rankapex'}];
    discard = [{id:9000,type:'num',color:'blue',value:4}];
    currentColor = 'blue'; render();
    for (let i=0;i<10;i++) window.__clock.step(1000/60);
  });
  return { step: 0 };
}
async function sceneTable(p, u, t, state) {
  await p.evaluate(() => window.__clock.step(1000/60));
  // 每句字幕对应一次真实状态变化，镜头跟随焦点，不再定住
  const actions = [
    [0.16, () => {   // 对面甩 +4，手牌一下变四张
      discard.push({id:9002,type:'wd4',color:'wild'});
      players[0].hand = [
        {id:9001,type:'num',color:'red',value:7,_skin:'rankapex'},
        {id:9003,type:'num',color:'blue',value:2,_skin:'rankapex'},
        {id:9004,type:'num',color:'yellow',value:5,_skin:'rankapex'},
        {id:9005,type:'draw2',color:'green',_skin:'rankapex'}
      ];
      currentColor = 'wild'; render();
    }],
    [0.45, () => { discard.push({id:9006,type:'draw2',color:'red'}); currentColor='red'; render(); }],
    [0.55, () => { discard.push({id:9007,type:'wd4',color:'wild'}); currentColor='wild'; render(); }],
    [0.66, () => { discard.push({id:9008,type:'wild',color:'wild'}); render(); }],
    [0.82, () => {
      players[0].hand.push({id:9009,type:'wild',color:'wild',_skin:'rankapex'});
      render();
      $('colorOverlay').classList.add('show');
    }]
  ];
  while (state.step < actions.length && u >= actions[state.step][0]) {
    await p.evaluate(actions[state.step][1]).catch(()=>{});
    state.step++;
  }
  let s = 1.15, fx = W/2, fy = H/2 + 170, shake = 0;
  if (u < 0.16) { s = lerp(1.05,1.32,easeInOut(u/0.16)); fy = H/2 + 170; }
  else if (u < 0.29) { s = 1.22; fy = lerp(H/2+170, H/2-140, easeInOut((u-0.16)/0.13)); }
  else if (u < 0.45) { s = 1.30; fy = lerp(H/2-140, H/2+170, easeInOut((u-0.29)/0.16)); shake = Math.sin(u*700)*6; }
  else if (u < 0.65) { s = 1.26; fy = H/2 - 140; }
  else if (u < 0.82) { s = 1.20; fy = H/2 - 120; }
  else { s = 1.12; fy = H/2; }
  await camera(p, s, fx, fy, '#wrap', shake);
}

/* ── 幕 4：喊 UNO 名场面 ── */
async function initUno(p) {
  await setupBase(p);
  await p.evaluate(() => {
    gameMode = 'classic'; startGame();
    SAVE.equipped.skin = 'rankapex';
    players[0].hand = [{id:'uno1',type:'num',color:'red',value:3,_skin:'rankapex'}];
    players[0].hand.forEach(c => c._skin = 'rankapex');
    resetUno();
    unoCall = {active:true, who:0, called:false, checked:false, deadline:Date.now()+UNO_CALL_WINDOW};
    showUnoCallBtn(true); startUnoCountdown();
    hint('⚠️ 你只剩1张！快点「喊 UNO!」，否则会被逮！', true);
    render();
    for (let i=0;i<10;i++) window.__clock.step(1000/60);
  });
  return { caught: false };
}
async function sceneUno(p, u, t, state) {
  await p.evaluate(() => window.__clock.step(1000/60));
  if (!state.caught && u >= 0.58) {
    state.caught = true;
    await p.evaluate(() => {
      try { resolveUnoCatch(1); } catch(e){}
      showUnoCallBtn(false); stopUnoCountdown();
      toast('🔨 被逮到了！没喊 UNO，罚抽 2 张', 3000);
    }).catch(()=>{});
  }
  let s = 1, fx = W/2, fy = H/2, shake = 0;
  if (u < 0.28) { const k = easeInOut(u/0.28); s = lerp(1,1.38,k); fx = lerp(W/2,1620,k); fy = lerp(H/2,860,k); }
  else if (u < 0.56) { s = 1.38; fx = 1620; fy = 860; }
  else if (u < 0.64) { s = 1.22; fx = 1200; fy = 600; shake = Math.sin(u*600)*10; }
  else { const k = easeInOut(clamp((u-0.64)/0.36,0,1)); s = lerp(1.22,1.02,k); fx = lerp(1200,W/2,k); fy = lerp(600,H/2,k); }
  await camera(p, s, fx, fy, '#wrap', shake);
}

/* ── 幕 5：三种玩法 → 叠叠叠 ── */
async function initModes(p) {
  await setupBase(p);
  await p.evaluate(() => {
    ['modeOverlay','charOverlay','eventsOverlay','hallOfFameOverlay','rankOverlay','onlineOverlay']
      .forEach(id=>{const el=document.getElementById(id);if(el)el.classList.remove('show');});
    openModeSelect();
    for (let i=0;i<10;i++) window.__clock.step(1000/60);
  });
  return { step: 0 };
}
async function sceneModes(p, u, t, state) {
  await p.evaluate(() => window.__clock.step(1000/60));
  if (state.step === 0 && u >= 0.42) {
    state.step = 1;
    await p.evaluate(() => {
      $('modeOverlay').classList.remove('show');
      gameMode = 'stack'; startGame();
      players[0].hand = Array.from({length:24},(_,k)=>({
        id:'st'+k,type:k%5===0?'wd4':(k%3===0?'draw2':'num'),
        color:['red','yellow','blue','green'][k%4],value:k%10,_skin:'rankapex'
      }));
      currentColor = 'red'; render();
    }).catch(()=>{});
  }
  if (state.step === 1 && u >= 0.66) {
    state.step = 2;
    await p.evaluate(() => {
      ['settingsOverlay','pwModal','shopOverlay','rulesOverlay','modeOverlay','charOverlay','endOverlay','confirmOverlay','toyGiftOverlay','eventsOverlay']
        .forEach(id=>{const el=document.getElementById(id);if(el)el.classList.remove('show');});
      SAVE.rank = {tier:6,sub:2,rp:50,placed:5,pw:12,streak:4,shield:1,seasonWins:42,seasonLosses:8};
      SAVE.rankClaimed = [0,1,2,3,4,5]; saveGame();
      try { clearTableStage(); } catch(e){}
      openOnlineLobby();
    }).catch(()=>{});
  }
  if (state.step === 2 && u >= 0.86) {
    state.step = 3;
    await p.evaluate(() => { const b=document.getElementById('rankOpenBtn'); if(b)b.click(); }).catch(()=>{});
  }
  let s = 1, fx = W/2, fy = H/2;
  if (u < 0.42) { const k = easeInOut(u/0.42); s = lerp(1,1.14,k); fy = lerp(H/2,H/2+20,k); }
  else if (u < 0.66) { const k = easeInOut(clamp((u-0.42)/0.24,0,1)); s = lerp(1.06,1.18,k); fy = lerp(H/2,H/2+90,k); }
  else if (u < 0.86) { const k = easeInOut(clamp((u-0.66)/0.20,0,1)); s = lerp(1.04,1.12,k); fy = lerp(H/2,H/2+40,k); }
  else s = lerp(1.12,1.04,easeInOut(clamp((u-0.86)/0.14,0,1)));
  await camera(p, s, fx, fy);
}

/* ── 幕 6：十五套卡面 ── */
async function initShowcase(p) {
  await p.goto(SHOWCASE, { waitUntil: 'load' });
  await p.evaluate(() => { for (let i=0;i<10;i++) window.__clock.step(1000/60); });
  return { revealed: false };
}
async function sceneShowcase(p, u, t, state) {
  if (!state.revealed) { state.revealed = true; await p.evaluate(() => playReveal()); }
  await p.evaluate(() => window.__clock.step(1000/60));
  let s = 1, fx = W/2, fy = H/2;
  if (u < 0.55) { const k = easeInOut(u/0.55); s = lerp(1,1.10,k); fx = lerp(W/2,1100,k); }
  else if (u < 0.80) { const k = easeInOut(clamp((u-0.55)/0.25,0,1)); s = lerp(1.10,1.30,k); fx = lerp(1100,320,k); fy = lerp(H/2,220,k); }
  else { const k = easeInOut(clamp((u-0.80)/0.20,0,1)); s = lerp(1.30,1.05,k); fx = lerp(320,W/2,k); fy = lerp(220,H/2,k); }
  await camera(p, s, fx, fy, '.shell');
}

async function injectTitle(p, text, sub) {
  await p.evaluate(([text, sub]) => {
    let t = document.getElementById('promoTitle');
    if (!t) { t = document.createElement('div'); t.id = 'promoTitle'; document.body.appendChild(t); }
    t.style.cssText = 'position:fixed;inset:0;z-index:999;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 45%,rgba(10,8,18,.52),rgba(6,6,10,.76))';
    t.innerHTML = `<div style="font-family:Microsoft YaHei,sans-serif;font-weight:900;font-size:132px;line-height:1.05;letter-spacing:8px;text-align:center;color:#fff6dc;-webkit-text-stroke:5px #5a2408;text-shadow:0 8px 0 #421806,0 0 60px rgba(255,196,80,.85)">${text}</div>` +
      `<div style="margin-top:26px;font:700 32px Microsoft YaHei;letter-spacing:8px;color:#ffd166;text-shadow:0 3px 0 #4a1c06">${sub}</div>`;
  }, [text, sub]);
}
const titleOpacity = (p, v) => p.evaluate(v => {
  const t = document.getElementById('promoTitle'); if (t) t.style.opacity = String(v);
}, clamp(v, 0, 1));

/* ── 幕 1：开场大字 + 大厅 ── */
async function initOpen(p) {
  await setupBase(p);
  await p.evaluate(() => {
    ['onlineOverlay','rankOverlay','modeOverlay','shopOverlay','eventsOverlay','hallOfFameOverlay','toyGiftOverlay']
      .forEach(id=>{const el=document.getElementById(id);if(el)el.classList.remove('show');});
    fitMenu();
  });
  await injectTitle(p, '在 B 站 打 UNO', 'UNO 翡翠牌馆 · 全服两百个编号');
  return {};
}
async function sceneOpen(p, u, t, state) {
  await p.evaluate(() => window.__clock.step(1000/60));
  await titleOpacity(p, u < 0.24 ? 1 - u/0.24 : 0);
  const s = lerp(1, 1.07, easeInOut(clamp(u/0.9,0,1)));
  await camera(p, s, W/2, H/2 + 20);
}

/* ── 幕 5：随机匹配界面（不录创建房间内部） ── */
async function initMatch(p) {
  await setupBase(p);
  await p.evaluate(() => {
    SAVE.rank = {tier:6,sub:2,rp:50,placed:5,pw:12,streak:4,shield:1,seasonWins:42,seasonLosses:8};
    SAVE.rankClaimed=[0,1,2,3,4,5]; saveGame();
    openOnlineLobby();
    for (let i=0;i<10;i++) window.__clock.step(1000/60);
  });
  return { step: 0 };
}
async function sceneMatch(p, u, t, state) {
  await p.evaluate(() => window.__clock.step(1000/60));
  if (state.step === 0 && u >= 0.18) {
    state.step = 1;
    await p.evaluate(() => { const b=document.getElementById('onlineQuick'); if (b) b.click(); }).catch(()=>{});
  }
  if (state.step === 1 && u >= 0.82) {
    state.step = 2;
    await p.evaluate(() => { try { onlineCancelMatch(); } catch(e){} }).catch(()=>{});
  }
  const k = easeInOut(clamp(u/0.6,0,1));
  await camera(p, lerp(1, 1.16, k), W/2, lerp(H/2, H/2+30, k));
}

/* ── 幕 6：三连福利 ── */
async function initGift(p) {
  await setupBase(p);
  await p.evaluate(() => {
    // openToyGifts() 在非 Toy 环境会直接 return，采集时直接展开弹窗
    const ov = document.getElementById('toyGiftOverlay');
    if (ov) ov.classList.add('show');
    try { renderToyGifts(); } catch(e){}
    for (let i=0;i<10;i++) window.__clock.step(1000/60);
  });
  return {};
}
async function sceneGift(p, u, t, state) {
  await p.evaluate(() => window.__clock.step(1000/60));
  const k = easeInOut(clamp(u/0.85,0,1));
  await camera(p, lerp(1, 1.14, k), lerp(W/2, 1320, k), lerp(H/2, H/2+20, k));
}

/* ── 幕 10：结尾大字回扣 ── */
async function initEnd(p) {
  await setupBase(p);
  await p.evaluate(() => {
    ['onlineOverlay','rankOverlay','modeOverlay','shopOverlay','eventsOverlay','hallOfFameOverlay','toyGiftOverlay']
      .forEach(id=>{const el=document.getElementById(id);if(el)el.classList.remove('show');});
    fitMenu();
  });
  await injectTitle(p, '在 B 站 打 UNO', '置顶评论 · 点开直接玩');
  return {};
}
async function sceneEnd(p, u, t, state) {
  await p.evaluate(() => window.__clock.step(1000/60));
  await titleOpacity(p, u > 0.60 ? clamp((u - 0.60)/0.14, 0, 1) : 0);
  const s = lerp(1, 1.08, easeInOut(clamp(u/0.85,0,1)));
  await camera(p, s, W/2, H/2 + 20);
}

const SCENES = { open:[initOpen,sceneOpen], table:[initTable,sceneTable], uno:[initUno,sceneUno],
  modes:[initModes,sceneModes], match:[initMatch,sceneMatch], gift:[initGift,sceneGift],
  pool:[initPool,scenePool], hall:[initHall,sceneHall], showcase:[initShowcase,sceneShowcase],
  end:[initEnd,sceneEnd] };
const TRANSITIONS = ['fadewhite','slideleft','fadeblack','wipeup','circlecrop','dissolve'];

function buildAss(lines) {
  const assTime = s => {
    const cs = Math.max(0, Math.round(s * 100));
    const h = Math.floor(cs / 360000), m = Math.floor(cs / 6000) % 60, sec = Math.floor(cs / 100) % 60, c = cs % 100;
    return `${h}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}.${String(c).padStart(2,'0')}`;
  };
  // 语义三色：钩子明黄 / 收益金 / 警告玫红 / 吐槽粉 / CTA 荧光绿（ASS 为 BGR）
  const HL = { hook:'&H15CCFA&', punch:'&H5E3FF4&', girl:'&HC79EFF&', cta:'&H5EC522&', normal:'&H66D1FF&', disclaimer:'' };
  const STYLES = {
    Normal:     { fs:44, c:'&H00FFFFFF', o:3, align:2, ml:90,  mr:90,  mv:24,  b:1 },
    Girl:       { fs:43, c:'&H00FFF3E6', o:3, align:1, ml:170, mr:90,  mv:150, b:1 }, // 左偏上，对谈错位
    Hook:       { fs:52, c:'&H00FFF6DC', o:4, align:2, ml:80,  mr:80,  mv:36,  b:1 },
    Punch:      { fs:50, c:'&H00FFFFFF', o:4, align:2, ml:80,  mr:80,  mv:40,  b:1 },
    Cta:        { fs:52, c:'&H00FFFFFF', o:4, align:2, ml:80,  mr:80,  mv:28,  b:1 },
    Disclaimer: { fs:22, c:'&H00C8C8C8', o:2, align:9, ml:90,  mr:40,  mv:26,  b:0 },
  };
  const map = { normal:'Normal', girl:'Girl', hook:'Hook', punch:'Punch', cta:'Cta', disclaimer:'Disclaimer' };
  const head = `[Script Info]\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\nWrapStyle: 2\nScaledBorderAndShadow: yes\n\n` +
    `[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n` +
    Object.entries(STYLES).map(([nm, x]) =>
      `Style: ${nm},Microsoft YaHei,${x.fs},${x.c},${x.c},&H00101010,&H80000000,${x.b},0,0,0,100,100,0,0,1,${x.o},1,${x.align},${x.ml},${x.mr},${x.mv},1`).join('\n') +
    `\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n`;

  const esc = s => s.replace(/[{}]/g, '');
  const body = lines.map(l => {
    const sn = map[l.style] || 'Normal';
    let text = esc(l.text || '');
    const kw = (l.hl || [])[0];
    if (kw && HL[l.style] && text.includes(kw)) {
      const idx = text.indexOf(kw);
      const pop = (l.style === 'hook' || l.style === 'punch' || l.style === 'cta') ? 128 : 116;
      text = text.slice(0, idx) + `{\\c${HL[l.style]}\\fscx${pop}\\fscy${pop}}` + kw + '{\\r}' + text.slice(idx + kw.length);
    }
    let pre = '{\\fad(60,40)}';
    if (l.style === 'hook' || l.style === 'punch' || l.style === 'cta')
      pre = '{\\fscx114\\fscy114\\t(0,170,\\fscx100\\fscy100)\\fad(50,40)}';
    else if (l.style === 'girl')
      pre = '{\\fscx106\\fscy106\\t(0,150,\\fscx100\\fscy100)\\fad(70,40)}';
    return `Dialogue: 0,${assTime(l.start)},${assTime(l.end)},${sn},,0,0,0,,${pre}${text}`;
  });
  return head + body.join('\n') + '\n';
}

function makeBgm(path, seconds) {
  const sr = 22050, n = Math.floor(seconds * sr);
  const buf = Buffer.alloc(n * 4);
  const chords = [[261.63,329.63,392.00],[220.00,261.63,329.63],[174.61,220.00,261.63],[196.00,246.94,293.66]];
  const arp = [0,1,2,1,2,1,0,1];
  for (let i=0;i<n;i++) {
    const t = i/sr, ci = Math.floor(t/4) % 4, ch = chords[ci];
    const beat = (t % 0.5)/0.5, ai = Math.floor(t/0.25) % arp.length, f = ch[arp[ai]] * 2;
    const pad = ch.reduce((a,ff)=>a+Math.sin(2*Math.PI*ff*t)*0.055,0) * (0.7+0.3*Math.sin(2*Math.PI*0.25*t));
    const lead = Math.sin(2*Math.PI*f*t) * Math.exp(-beat*2.2) * 0.09;
    const kick = Math.sin(2*Math.PI*(110-60*((t%0.5)/0.5))*t) * Math.exp(-((t%0.5)*26)) * 0.16;
    const hat = ((Math.sin(t*17345)*43758.5)%1) * Math.exp(-((t%0.25)*60)) * 0.025;
    const s = Math.round(Math.max(-1, Math.min(1, pad + lead + kick + hat)) * 26000);
    buf.writeInt16LE(s, i*4); buf.writeInt16LE(s, i*4+2);
  }
  const u32 = v => { const b=Buffer.alloc(4); b.writeUInt32LE(v); return b; };
  const u16 = v => { const b=Buffer.alloc(2); b.writeUInt16LE(v); return b; };
  fs.writeFileSync(path, Buffer.concat([Buffer.from('RIFF'), u32(36+buf.length), Buffer.from('WAVEfmt '),
    u32(16), u16(1), u16(2), u32(sr), u32(sr*4), u16(4), u16(16), Buffer.from('data'), u32(buf.length), buf]));
}

(async () => {
  const tlPath = path.join(PROMO, '.voice', 'timeline.json');
  if (!fs.existsSync(tlPath)) throw new Error('请先运行 python tools/promo-voice.py');
  const tl = JSON.parse(fs.readFileSync(tlPath, 'utf8'));
  const XF = Number(tl.config.xfade || 0);
  const HAS_XFADE = FFMPEG === NEW_FF && XF > 0;
  if (!fs.existsSync(FRAMES)) fs.mkdirSync(FRAMES, { recursive: true });
  if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });
  console.log('ffmpeg:', FFMPEG, '| xfade:', HAS_XFADE);

  const b = await chromium.launch({ channel: 'msedge', headless: true });
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await ctx.addInitScript(CLOCK_INIT);
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));

  const SKIP = new Set((process.env.SKIP_SCENES || '').split(',').filter(Boolean));
  const clips = [];
  const clipDur = f => {
    const r = spawnSync(FFMPEG, ['-i', f], { encoding: 'utf8' });
    const m = (r.stderr || '').match(/Duration:\s*(\d+):(\d+):(\d+\.\d+)/);
    return m ? Number(m[1])*3600 + Number(m[2])*60 + Number(m[3]) : 0;
  };
  for (const sc of tl.config.scenes) {
    const mp4 = path.join(OUT, `${sc.id}.mp4`);
    const want = sc.audioDur + tl.config.gapScene;
    const ok = SKIP.has(sc.id) && fs.existsSync(mp4) && Math.abs(clipDur(mp4) - want) < 0.12;
    if (ok) { clips.push(mp4); console.log(`↷ 幕 ${sc.id}: 复用已有素材`); continue; }
    const [init, frame] = SCENES[sc.id];
    const sd = path.join(FRAMES, sc.id);
    if (!fs.existsSync(sd)) fs.mkdirSync(sd, { recursive: true });
    const state = await init(p);
    const dur = want;
    const N = Math.round(dur * FPS);
    const idx = tl.config.scenes.indexOf(sc);
    const last = idx === tl.config.scenes.length - 1;
    const tcol = idx % 2 === 0 ? 'white' : 'black';   // 白闪 / 黑场交替卡点转场
    const vfs = [];
    if (idx > 0) vfs.push(`fade=t=in:st=0:d=0.18:color=${tcol}`);
    if (!last) vfs.push(`fade=t=out:st=${(N/FPS - 0.22).toFixed(3)}:d=0.22:color=${tcol}`);
    else vfs.push(`fade=t=out:st=${(N/FPS - 0.6).toFixed(3)}:d=0.6:color=black`);
    const t0 = Date.now();
    for (let i = 0; i < N; i++) {
      await frame(p, i/N, i/FPS, state);
      await p.screenshot({ path: path.join(sd, `f${String(i).padStart(5,'0')}.jpg`), type: 'jpeg', quality: 92 });
    }
    const ff = spawnSync(FFMPEG, ['-y','-loglevel','error','-framerate',String(FPS),
      '-i', path.join(sd,'f%05d.jpg'), '-vf', vfs.join(','),
      '-c:v','libx264','-preset','fast','-crf','16',
      '-pix_fmt','yuv420p','-r',String(FPS), mp4], { stdio: 'inherit' });
    if (ff.status !== 0) throw new Error('编码失败 ' + sc.id);
    clips.push(mp4);
    console.log(`✓ 幕 ${sc.id}: ${N} 帧 / ${dur.toFixed(2)}s，耗时 ${((Date.now()-t0)/1000).toFixed(1)}s`);
  }
  await b.close();

  const silent = path.join(OUT, 'silent.mp4');
  if (HAS_XFADE) {
    const args = [];
    clips.forEach(c => args.push('-i', c));
    let cur = '[0:v]', off = 0;
    const fx = [];
    for (let i = 1; i < clips.length; i++) {
      // 从各段实际帧数算精确时长，避免音频时长与视频帧数差
      const d0 = Number(tl.config.scenes[i-1].audioDur) + tl.config.gapScene;
      off = off + d0 - XF;
      const tr = TRANSITIONS[(i - 1) % TRANSITIONS.length];
      fx.push(`${cur}[${i}:v]xfade=transition=${tr}:duration=${XF}:offset=${off.toFixed(3)}[v${i}]`);
      cur = `[v${i}]`;
    }
    const ff = spawnSync(FFMPEG, ['-y','-loglevel','error', ...args, '-filter_complex', fx.join(';'),
      '-map', cur, '-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-r',String(FPS), silent], { stdio: 'inherit' });
    if (ff.status !== 0) throw new Error('xfade 转场失败');
    console.log('✓ xfade 转场完成：', TRANSITIONS.slice(0, clips.length-1).join(' → '));
  } else {
    const list = path.join(OUT, 'list.txt');
    fs.writeFileSync(list, clips.map(c => `file '${c.replace(/\\/g,'/')}'`).join('\n') + '\n');
    spawnSync(FFMPEG, ['-y','-loglevel','error','-f','concat','-safe','0','-i',list,'-c','copy',silent], { stdio: 'inherit' });
  }

  const bgm = path.join(OUT, 'bgm.wav');
  makeBgm(bgm, tl.total + 2);
  const ass = path.join(OUT, 'subs.ass');
  fs.writeFileSync(ass, buildAss(tl.lines), 'utf8');

  const final = path.join(PROMO, 'uno-jade-promo.mp4');
  const fc = `[2:a]volume=0.20[bg];[1:a][bg]sidechaincompress=threshold=0.03:ratio=5:attack=15:release=260[ducked];` +
             `[1:a][ducked]amix=inputs=2:duration=first,volume=1.1,alimiter=limit=0.9[a]`;
  const f2 = spawnSync(FFMPEG, ['-y','-loglevel','error','-i',silent,'-i',tl.voiceWav,'-i',bgm,
    '-filter_complex',fc,'-map','0:v','-map','[a]',
    '-vf','ass=promo/.video/subs.ass',
    '-c:v','libx264','-preset','fast','-crf','17','-pix_fmt','yuv420p',
    '-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest', final], { stdio: 'inherit' });
  if (f2.status !== 0) throw new Error('最终合成失败');
  console.log('✓ 成片:', final, (fs.statSync(final).size/1024/1024).toFixed(2), 'MB');

  const cover = path.join(PROMO, 'uno-jade-cover.png');
  spawnSync(FFMPEG, ['-y','-loglevel','error','-ss','6.2','-i',path.join(OUT,'pool.mp4'),'-frames:v','1',cover], { stdio: 'inherit' });
  console.log('✓ 封面:', cover);
})().catch(e => { console.error('✗', e); process.exit(1); });
