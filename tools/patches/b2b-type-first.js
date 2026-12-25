/* B2 视觉修正：大厅卡片去 emoji，改为「大字居中」的排版式视觉主体 */
const fs = require('fs');
const F = 'D:/doooo/uno-jade-club/index.html';
let s = fs.readFileSync(F, 'utf8');
let n = 0;
function rep(name, from, to) {
  if (s.includes('/*__B2T__' + name + '__END*/') || s.includes('<!--__B2T__' + name + '__END-->')) { console.log('SKIP ' + name); return; }
  if (!s.includes(from)) { console.error('!! MISS ' + name); process.exitCode = 1; return; }
  s = s.replace(from, to); n++; console.log('OK ' + name);
}
function reRep(name, re, to) {
  if (s.includes('<!--__B2T__' + name + '__END-->')) { console.log('SKIP ' + name); return; }
  if (!re.test(s)) { console.error('!! MISS ' + name); process.exitCode = 1; return; }
  s = s.replace(re, to); n++; console.log('OK ' + name);
}

/* ---------- 1. 大厅卡片：去 emoji，大字居中 ---------- */
const card = (cls, id, en, name, desc, tag) =>
`<button class="hall-card ${cls}" id="${id}">
          <span class="hc-en">${en}</span>
          <span class="hc-name">${name}</span>
          <span class="hc-line"></span>
          <span class="hc-desc">${desc}</span>${tag ? `\n          <span class="hc-tag">${tag}</span>` : ''}
        </button>`;

reRep('c-classic', /<button class="hall-card c-classic" id="menuStart">[\s\S]*?<\/button>/, card('c-classic', 'menuStart', 'CLASSIC', '经典游戏', '人机对战 · 原汁原味 UNO', '4 人桌 · 1v3 AI') + '\n        <!--__B2T__c-classic__END-->');
reRep('c-online', /<button class="hall-card c-online" id="menuNet">[\s\S]*?<\/button>/, card('c-online', 'menuNet', 'ONLINE', '联机对战', '创建房间 或 快速对决', '2~4 人 · AI 补齐') + '\n        <!--__B2T__c-online__END-->');
reRep('c-more', /<button class="hall-card c-more" id="menuMore">[\s\S]*?<\/button>/, card('c-more', 'menuMore', 'MORE', '更多玩法', '技能决斗 · 叠叠叠', '2 种') + '\n        <!--__B2T__c-more__END-->');
reRep('c-event', /<button class="hall-card c-event" id="menuEvent">[\s\S]*?<\/button>/, card('c-event', 'menuEvent', 'EVENTS', '活动展示', '限定盲盒 · 三连之友 · 新玩法预告', '进行中') + '\n        <!--__B2T__c-event__END-->');
reRep('c-gift', /<button class="hall-card c-gift" id="toyGiftBtn">[\s\S]*?<\/button>/, card('c-gift', 'toyGiftBtn', 'BENEFITS', '三连福利', '关注 / 三连领限定', '') + '\n        <!--__B2T__c-gift__END-->');
reRep('c-shop', /<button class="hall-card c-shop" id="menuShop">[\s\S]*?<\/button>/, card('c-shop', 'menuShop', 'SHOP', '商城', '典藏阁 · 盲盒', '') + '\n        <!--__B2T__c-shop__END-->');
reRep('c-log', /<button class="hall-card c-log" id="menuLog">[\s\S]*?<\/button>/, card('c-log', 'menuLog', 'CHANGELOG', '更新日志', 'v2026-12-26', '') + '\n        <!--__B2T__c-log__END-->');

/* ---------- 2. 统计胶囊 & 小按钮：去 emoji ---------- */
rep('stats',
`      <div class="hall-stats">
        <div class="stat-chip uo"><span class="sc-ico">🪙</span><div class="sc-txt"><small>UO 代币</small><b id="menuBeans">0 UO</b></div></div>
        <div class="stat-chip win"><span class="sc-ico">🏆</span><div class="sc-txt"><small>胜率</small><b id="hallWinRate">—</b></div></div>
      </div>`,
`      <div class="hall-stats">
        <div class="stat-chip uo"><small>UO 代币</small><b id="menuBeans">0 UO</b></div>
        <div class="stat-chip win"><small>胜率</small><b id="hallWinRate">—</b></div>
      </div>
      <!--__B2T__stats__END-->`);

rep('chips',
`          <button class="hall-chip" id="menuRules">📜 规则</button>
          <button class="hall-chip" id="menuSettings">⚙ 设置</button>`,
`          <button class="hall-chip" id="menuRules">规则</button>
          <button class="hall-chip" id="menuSettings">设置</button>
          <!--__B2T__chips__END-->`);

/* ---------- 3. 更多玩法卡片：去 emoji，改排版式 ---------- */
rep('mode-skill',
`      <div class="mode-card skill" id="modeSkill"><div class="mc-new">NEW</div><div class="mc-ico">🧪</div><div class="mc-name">整活场 · 技能决斗</div><div class="mc-desc">开局选角色，蓝条放专属技能；牌堆混入技能牌，偷技能牌、冰封、透视、护盾互相整活</div><div class="mc-chars"><span>🦹</span><span>❄️</span><span>🛡️</span><span>🔮</span></div><div class="mc-tag">4 角色 · 更乱更欢乐</div></div>`,
`      <div class="mode-card skill" id="modeSkill"><div class="mc-new">NEW</div><div class="mc-en">SKILL DUEL</div><div class="mc-name">技能决斗</div><div class="mc-desc">开局选角色，蓝条放专属技能；牌堆混入技能牌，偷技能牌、冰封、透视、护盾互相整活</div><div class="mc-tag">4 角色 · 更乱更欢乐</div></div>
      <!--__B2T__mode-skill__END-->`);

rep('mode-stack',
`      <div class="mode-card stack" id="modeStack"><div class="mc-new">NEW</div><div class="mc-ico">🃏</div><div class="mc-name">UNO 叠叠叠</div><div class="mc-desc">+6/+8/+12 万能叠加牌、每人 3 条命、手牌 28 张进炸弹状态、烫手山芋传炸弹，谁手里爆谁扣命</div><div class="mc-chars"><span>💣</span><span>🔥</span><span>🃏</span></div><div class="mc-tag">3 命混战 · 即将开放</div><div class="mc-soon">🚧 开发中 · B3 上线</div></div>`,
`      <div class="mode-card stack" id="modeStack"><div class="mc-new">NEW</div><div class="mc-en">STACK UP</div><div class="mc-name">UNO 叠叠叠</div><div class="mc-desc">+6/+8/+12 万能叠加牌、每人 3 条命、手牌 28 张进炸弹状态、烫手山芋传炸弹，谁手里爆谁扣命</div><div class="mc-tag">3 命混战 · 即将开放</div><div class="mc-soon">开发中 · B3 上线</div></div>
      <!--__B2T__mode-stack__END-->`);

/* ---------- 4. 活动 / 日志弹层标题去 emoji ---------- */
rep('events-title',
`    <h2>🎉 活动展示</h2>
    <div class="ev-list">
      <div class="ev-item"><div class="ev-ico">🎁</div>`,
`    <h2>活动展示</h2>
    <div class="ev-list">
      <div class="ev-item"><div class="ev-ico">01</div>`);
rep('events-ico2', `<div class="ev-item"><div class="ev-ico">🔮</div>`, `<div class="ev-item"><div class="ev-ico">02</div>`);
rep('events-ico3', `<div class="ev-item"><div class="ev-ico">🃏</div>`, `<div class="ev-item"><div class="ev-ico">03</div>`);
rep('log-title', `    <h2>📜 更新日志</h2>`, `    <h2>更新日志</h2>`);

/* ---------- 5. CSS 覆盖：排版式卡片 ---------- */
rep('css',
`#eventsOverlay,#logOverlay{z-index:118}`,
`#eventsOverlay,#logOverlay{z-index:118}
/* ===== B2 视觉修正：大字居中，去 emoji ===== */
.hall-card{justify-content:center;align-items:center;text-align:center;gap:5px;padding:12px 16px}
.hall-card .hc-en{font-size:9.5px;font-weight:800;letter-spacing:4px;color:rgba(246,217,138,.55);text-transform:uppercase;line-height:1;text-indent:4px}
.hall-card .hc-name{font-family:var(--font-dis);font-weight:900;font-size:24px;letter-spacing:5px;line-height:1.12;text-indent:5px;
  background:linear-gradient(180deg,#fff8e2 0%,#f6d98a 36%,#d8a94a 66%,#f3d27e 100%);
  -webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none;
  filter:drop-shadow(0 2px 0 rgba(0,0,0,.5))}
.hall-card .hc-line{width:36px;height:1.5px;background:linear-gradient(90deg,transparent,rgba(246,217,138,.75),transparent);display:block;flex:none}
.hall-card .hc-desc{font-size:11px;color:rgba(247,236,210,.62);line-height:1.45;letter-spacing:.5px}
.hall-card .hc-tag{position:absolute;right:10px;top:10px;font-size:9px;font-weight:800;letter-spacing:1px;padding:2px 8px;border-radius:10px;background:rgba(246,217,138,.12);border:1px solid rgba(246,217,138,.32);color:#ffe9a8}
.hall-card.c-classic .hc-name,.hall-card.c-online .hc-name{font-size:36px;letter-spacing:8px;text-indent:8px}
.hall-card.c-classic .hc-en,.hall-card.c-online .hc-en{font-size:10.5px;letter-spacing:5px;text-indent:5px}
.hall-card.c-classic .hc-desc,.hall-card.c-online .hc-desc{font-size:12.5px}
.hall-card.c-classic .hc-line,.hall-card.c-online .hc-line{width:52px}
.hall-card.c-more .hc-name,.hall-card.c-event .hc-name{font-size:25px;letter-spacing:5px}
.hall-card.c-gift .hc-name,.hall-card.c-shop .hc-name,.hall-card.c-log .hc-name{font-size:20px;letter-spacing:4px;text-indent:4px}
.hall-card.c-gift .hc-en,.hall-card.c-shop .hc-en,.hall-card.c-log .hc-en{font-size:8px;letter-spacing:3px;text-indent:3px}
.hall-card.c-gift .hc-desc,.hall-card.c-shop .hc-desc,.hall-card.c-log .hc-desc{font-size:10px}
.hall-card.c-gift .hc-line,.hall-card.c-shop .hc-line,.hall-card.c-log .hc-line{width:26px}
.hall-card.c-gift .hc-tag,.hall-card.c-shop .hc-tag,.hall-card.c-log .hc-tag{display:none}
.stat-chip{flex-direction:column;align-items:flex-start;gap:1px;padding:8px 16px;min-width:132px}
.stat-chip small{font-size:9.5px;letter-spacing:3px;color:rgba(246,217,138,.62)}
.stat-chip b{font-size:20px;letter-spacing:1px;line-height:1.15}
.mode-card .mc-en{font-size:9.5px;font-weight:800;letter-spacing:5px;color:rgba(246,217,138,.55);margin-bottom:4px}
.mode-card .mc-name{font-family:var(--font-dis);font-size:26px;letter-spacing:6px;margin-top:0;text-indent:6px}
.mode-card .mc-desc{min-height:0;margin:8px 0 10px}
.ev-ico{width:34px;height:34px;border-radius:50%;border:1px solid rgba(201,150,63,.5);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:900;color:#a87a2c;background:rgba(201,150,63,.1);letter-spacing:1px}
/*__B2T__css__END*/`);

s = s.replace(/window\.__BUILD__='[^']*'/, "window.__BUILD__='2026-12-26.2140'");
console.log('OK 版本号 -> 2026-12-26.2140');
fs.writeFileSync(F, s, 'utf8');
console.log('DONE', n);
