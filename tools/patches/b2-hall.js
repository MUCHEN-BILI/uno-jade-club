/* B2：Bento 大厅（按参考线稿布局）+ 更多玩法（技能决斗 / 叠叠叠）+ 活动展示 / 更新日志 / 联机快速对决入口 */
const fs = require('fs');
const F = 'D:/doooo/uno-jade-club/index.html';
let s = fs.readFileSync(F, 'utf8');
let n = 0;
function rep(name, from, to) {
  if (s.includes('/*__B2__' + name + '__END*/') || s.includes('<!--__B2__' + name + '__END-->')) { console.log('SKIP ' + name); return; }
  if (!s.includes(from)) { console.error('!! MISS ' + name); process.exitCode = 1; return; }
  s = s.replace(from, to); n++; console.log('OK ' + name);
}

/* ===================== 1. CSS ===================== */
rep('css',
`</style>`,
`/* ===== B2：Bento 大厅 ===== */
.hall{position:absolute;inset:0;display:grid;padding:22px 38px 18px;z-index:2;
  grid-template-columns:minmax(320px,1fr) minmax(520px,1.3fr);
  grid-template-rows:auto minmax(0,1fr) auto;
  grid-template-areas:"title stats" "show grid" "profile grid";
  gap:6px 32px}
.hall-title{grid-area:title;align-self:start}
.hall-crest{font-size:13px;letter-spacing:12px;color:rgba(246,217,138,.78);margin-bottom:2px}
.hall-logo{font-family:var(--font-dis);font-size:116px;font-weight:900;font-style:italic;letter-spacing:-6px;line-height:.9;
  background:linear-gradient(180deg,#fff6d8 0%,#f6d98a 28%,#c9963f 58%,#8a5a1c 80%,#f3d27e 100%);
  -webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 3px 0 #4a2a0c) drop-shadow(0 6px 0 #2c1806) drop-shadow(0 16px 26px rgba(0,0,0,.66));
  animation:logoFloat 4s ease-in-out infinite alternate}
.hall-sub{display:flex;align-items:center;gap:10px;font-size:13px;color:#f3d27e;letter-spacing:6px;margin-top:6px;font-weight:700}
.hall-sub span{font-size:9px;letter-spacing:3px;color:rgba(243,210,126,.55);font-weight:600}
.hall-stats{grid-area:stats;align-self:start;justify-self:end;display:flex;gap:12px}
.stat-chip{display:flex;align-items:center;gap:9px;padding:9px 16px 9px 12px;border-radius:14px;min-width:148px;
  background:linear-gradient(180deg,rgba(16,58,44,.92),rgba(7,26,20,.94));border:1.5px solid rgba(246,217,138,.5);
  box-shadow:0 6px 18px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.12)}
.stat-chip .sc-ico{font-size:24px;line-height:1}
.stat-chip .sc-txt{display:flex;flex-direction:column;text-align:left;line-height:1.15}
.stat-chip small{font-size:9.5px;color:rgba(246,217,138,.7);letter-spacing:2px}
.stat-chip b{font-size:17px;color:#ffe9a8;font-weight:900;font-variant-numeric:tabular-nums}
.stat-chip.win b{color:#8ff0c0}
.hall-showcase{grid-area:show;align-self:center;justify-self:center;display:flex;flex-direction:column;align-items:center;gap:6px}
.show-stage{position:relative;width:320px;height:290px;transition:opacity .2s,transform .2s}
.show-stage::before{content:"";position:absolute;left:50%;top:50%;width:300px;height:300px;transform:translate(-50%,-50%);border-radius:50%;
  background:radial-gradient(ellipse at center,rgba(246,217,138,.18),rgba(40,160,110,.12) 45%,transparent 70%);pointer-events:none}
.show-card{position:absolute;left:50%;top:50%;width:106px;height:156px;margin:-78px 0 0 -53px;transition:transform .35s var(--ease)}
.show-card .card{position:absolute;inset:0;width:100%;height:100%;animation:none!important}
.show-card.a{transform:translate(-44px,10px) rotate(-14deg) scale(1.42);z-index:1}
.show-card.b{transform:translate(40px,-8px) rotate(10deg) scale(1.42);z-index:2}
.hall-showcase.swap .show-stage{opacity:0;transform:scale(.92)}
.show-meta{display:flex;align-items:center;gap:8px}
.show-name{font-size:15px;font-weight:900;color:#ffe9a8;letter-spacing:2px;text-shadow:0 2px 4px rgba(0,0,0,.6)}
.show-rar{font-size:9.5px;font-weight:900;color:#fff;padding:2px 8px;border-radius:9px;background:#9ca3af}
.show-dots{display:flex;gap:5px;height:8px}
.show-dots i{width:6px;height:6px;border-radius:50%;background:rgba(246,217,138,.25);display:block;transition:.2s}
.show-dots i.on{background:#f6d98a;box-shadow:0 0 8px rgba(246,217,138,.8);transform:scale(1.2)}
.hall-profile{grid-area:profile;align-self:end;display:flex;align-items:center;gap:12px;padding:10px 14px;border-radius:16px;
  background:linear-gradient(180deg,rgba(16,58,44,.86),rgba(7,26,20,.9));border:1.5px solid rgba(246,217,138,.32);
  box-shadow:0 8px 20px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.08)}
.hall-avatar{width:64px;height:64px}
.hall-id{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}
.id-top{display:flex;align-items:center;gap:6px}
.id-label{font-size:9.5px;letter-spacing:2px;color:rgba(246,217,138,.65);font-weight:700}
.id-title{font-size:10px;font-weight:800;color:#ffe9a8;background:rgba(246,217,138,.14);border:1px solid rgba(246,217,138,.35);padding:1px 7px;border-radius:8px;display:none}
.id-title.show{display:inline-block}
.hall-id input{background:transparent;border:0;border-bottom:1.5px solid rgba(246,217,138,.3);color:#fff3cf;font-size:17px;font-weight:800;padding:3px 2px;width:100%;outline:none;font-family:inherit;transition:.2s;-webkit-user-select:text;user-select:text}
.hall-id input:focus{border-bottom-color:#f6d98a}
.hall-id input::placeholder{color:rgba(246,217,138,.35);font-weight:600}
.hall-mini{display:flex;flex-direction:column;gap:6px}
.hall-chip{padding:7px 12px;border-radius:10px;border:1px solid rgba(246,217,138,.4);background:rgba(246,217,138,.08);color:#ffe9a8;font-size:12px;font-weight:800;cursor:pointer;font-family:inherit;white-space:nowrap;transition:.18s}
.hall-chip:hover{background:rgba(246,217,138,.2);border-color:#f6d98a;transform:translateY(-1px)}
.hall-grid{grid-area:grid;display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:1.22fr .84fr .68fr;gap:12px;min-height:0}
.hall-card{position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-start;gap:2px;
  padding:14px 16px;border-radius:18px;cursor:pointer;font-family:inherit;text-align:left;color:#f7ecd2;
  background:linear-gradient(165deg,#164f3b 0%,#0c3226 55%,#061a13 100%);border:1.5px solid rgba(246,217,138,.42);
  box-shadow:0 8px 22px rgba(0,0,0,.42),inset 0 1px 0 rgba(255,255,255,.1);
  transition:transform .2s var(--ease),box-shadow .2s,border-color .2s}
.hall-card:hover{transform:translateY(-3px);border-color:#f6d98a;box-shadow:0 14px 30px rgba(0,0,0,.5),0 0 24px rgba(246,217,138,.28)}
.hall-card:active{transform:translateY(0) scale(.99)}
.hall-card::after{content:"";position:absolute;left:-45%;top:-60%;width:70px;height:220%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.13),transparent);transform:rotate(20deg);transition:left .6s ease;pointer-events:none}
.hall-card:hover::after{left:135%}
.hall-card .hc-ico{position:absolute;left:14px;top:12px;font-size:30px;line-height:1;filter:drop-shadow(0 4px 8px rgba(0,0,0,.5))}
.hall-card .hc-name{font-size:20px;font-weight:900;color:#fff3cf;letter-spacing:1.5px;text-shadow:0 2px 0 rgba(0,0,0,.45)}
.hall-card .hc-desc{font-size:11px;color:rgba(247,236,210,.72);line-height:1.4}
.hall-card .hc-tag{position:absolute;right:12px;top:12px;font-size:9.5px;font-weight:900;padding:2px 8px;border-radius:10px;background:rgba(246,217,138,.16);border:1px solid rgba(246,217,138,.4);color:#ffe9a8}
.hall-card.c-classic{grid-column:span 3;background:radial-gradient(ellipse at 50% 0%,rgba(64,180,130,.42),transparent 62%),linear-gradient(165deg,#1a5e46 0%,#0d3a2b 55%,#061a13 100%)}
.hall-card.c-classic .hc-ico{font-size:40px}
.hall-card.c-classic .hc-name{font-size:26px}
.hall-card.c-classic .hc-desc{font-size:12.5px}
.hall-card.c-online{grid-column:span 3;background:radial-gradient(ellipse at 50% 0%,rgba(50,150,220,.4),transparent 62%),linear-gradient(165deg,#14496b 0%,#0b2a44 55%,#05141f 100%);border-color:rgba(120,200,255,.45)}
.hall-card.c-online .hc-ico{font-size:40px}
.hall-card.c-online .hc-name{font-size:26px}
.hall-card.c-online .hc-desc{font-size:12.5px}
.hall-card.c-more{grid-column:span 2;background:radial-gradient(ellipse at 50% 0%,rgba(150,120,255,.4),transparent 62%),linear-gradient(165deg,#3a2a80 0%,#1f1452 55%,#0d0828 100%);border-color:rgba(180,150,255,.55)}
.hall-card.c-event{grid-column:span 4;background:radial-gradient(ellipse at 20% 0%,rgba(246,217,138,.28),transparent 60%),linear-gradient(165deg,#4a3212 0%,#2a1c0a 55%,#140d05 100%);border-color:rgba(246,217,138,.55)}
.hall-card.c-gift,.hall-card.c-shop,.hall-card.c-log{grid-column:span 2}
.hall-card.c-gift{background:radial-gradient(ellipse at 50% 0%,rgba(255,120,150,.3),transparent 62%),linear-gradient(165deg,#4a1a2c 0%,#2a0e18 55%,#14060b 100%);border-color:rgba(255,150,180,.45)}
.hall-card.c-shop{background:radial-gradient(ellipse at 50% 0%,rgba(246,217,138,.3),transparent 62%),linear-gradient(165deg,#3e2c10 0%,#241809 55%,#120b04 100%)}
.hall-card.c-log{background:linear-gradient(165deg,#14483a 0%,#0a2a20 55%,#05140e 100%)}
.hall-card.c-gift .hc-ico,.hall-card.c-shop .hc-ico,.hall-card.c-log .hc-ico{font-size:24px;top:10px;left:12px}
.hall-card.c-gift .hc-name,.hall-card.c-shop .hc-name,.hall-card.c-log .hc-name{font-size:16px}
.hall-card.c-gift .hc-desc,.hall-card.c-shop .hc-desc,.hall-card.c-log .hc-desc{font-size:10px}
.mode-cards.two{justify-content:center}
.mode-card.stack{background:radial-gradient(ellipse at 50% 0%,rgba(255,150,80,.42),transparent 62%),linear-gradient(170deg,#7a3a14 0%,#3e1c08 55%,#1c0c04 100%);border-color:rgba(255,180,120,.7);box-shadow:0 10px 26px rgba(0,0,0,.5),inset 0 0 0 1px rgba(255,255,255,.1)}
.mode-card.stack:hover{border-color:#ffd0a0;box-shadow:0 16px 36px rgba(0,0,0,.55),0 0 34px rgba(255,150,80,.55);transform:translateY(-4px)}
.mode-card.stack .mc-name{color:#fff3cf}
.mode-card.stack .mc-desc{color:rgba(255,236,214,.86)}
.mode-card.stack .mc-tag{background:rgba(255,160,90,.2);color:#ffe0c4;border:1px solid rgba(255,180,120,.5)}
.mode-card .mc-soon{position:absolute;left:0;right:0;bottom:0;padding:4px 0;font-size:10px;font-weight:900;letter-spacing:2px;background:rgba(0,0,0,.45);color:#ffd27a;border-top:1px solid rgba(246,217,138,.3)}
.online-quick{display:flex;align-items:center;gap:12px;margin-bottom:12px}
.online-quick .btn{flex:none}
.online-quick-tip{font-size:11px;color:#8a6a3a;text-align:left;line-height:1.45}
.ev-list,.log-list{display:flex;flex-direction:column;gap:10px;margin:4px 0 12px}
.ev-item,.log-item{display:flex;align-items:center;gap:12px;padding:11px 14px;border-radius:13px;background:rgba(122,77,20,.07);border:1px dashed rgba(122,77,20,.32);text-align:left}
.ev-ico{font-size:26px;flex:none}
.ev-info{flex:1;min-width:0}
.ev-title{font-size:14px;font-weight:900;color:#2a1c0e}
.ev-desc{font-size:11px;color:#7a5f3a;line-height:1.5;margin-top:2px}
.ev-state{font-size:10.5px;font-weight:900;padding:3px 9px;border-radius:12px;white-space:nowrap;flex:none;background:rgba(201,150,63,.22);color:#8a5a1c}
.ev-state.live{background:linear-gradient(180deg,#2fae7a,#177a52);color:#fff}
.ev-state.soon{background:rgba(122,92,255,.16);color:#5b3fc4}
.log-item{flex-direction:column;align-items:flex-start;gap:3px}
.log-ver{font-size:12px;font-weight:900;color:#a3202f;letter-spacing:1px}
.log-txt{font-size:11.5px;color:#5c4a2c;line-height:1.55}
/*__B2__css__END*/
</style>`);

/* ===================== 2. 主菜单 HTML ===================== */
const hallHTML = `  <!-- 主菜单：Bento 大厅 -->
  <div class="overlay show" id="menuOverlay">
    <div class="hall" id="hall">
      <div class="hall-title">
        <div class="hall-crest">♠ ♥ ♣ ♦</div>
        <div class="hall-logo">UNO</div>
        <div class="hall-sub">鎏金 · 牌馆 <span>GILDED SALON</span></div>
      </div>

      <div class="hall-stats">
        <div class="stat-chip uo"><span class="sc-ico">🪙</span><div class="sc-txt"><small>UO 代币</small><b id="menuBeans">0 UO</b></div></div>
        <div class="stat-chip win"><span class="sc-ico">🏆</span><div class="sc-txt"><small>胜率</small><b id="hallWinRate">—</b></div></div>
      </div>

      <div class="hall-showcase" id="hallShowcase">
        <div class="show-stage">
          <div class="show-card a" id="showCardA"></div>
          <div class="show-card b" id="showCardB"></div>
        </div>
        <div class="show-meta"><span class="show-name" id="showcaseName">经典原版</span><span class="show-rar" id="showcaseRar"></span></div>
        <div class="show-dots" id="showcaseDots"></div>
      </div>

      <div class="hall-profile" id="hallProfile">
        <div class="avatar-pick hall-avatar" id="avatarPick" title="点击换头像"></div>
        <div class="hall-id">
          <div class="id-top"><span class="id-label">牌友名片</span><span class="id-title" id="hallTitleChip"></span></div>
          <input id="nameInput" maxlength="12" placeholder="起个名字吧…" autocomplete="off">
        </div>
        <div class="hall-mini">
          <button class="hall-chip" id="menuRules">📜 规则</button>
          <button class="hall-chip" id="menuSettings">⚙ 设置</button>
        </div>
      </div>

      <div class="hall-grid" id="hallGrid">
        <button class="hall-card c-classic" id="menuStart">
          <div class="hc-ico">🎴</div>
          <div class="hc-name">经典游戏</div>
          <div class="hc-desc">人机对战 · 原汁原味 UNO</div>
          <div class="hc-tag">4 人桌 · 1v3 AI</div>
        </button>
        <button class="hall-card c-online" id="menuNet">
          <div class="hc-ico">🌐</div>
          <div class="hc-name">联机对战</div>
          <div class="hc-desc">创建房间 或 快速对决</div>
          <div class="hc-tag">2~4 人 · AI 补齐</div>
        </button>
        <button class="hall-card c-more" id="menuMore">
          <div class="hc-ico">🧪</div>
          <div class="hc-name">更多玩法</div>
          <div class="hc-desc">技能决斗 · 叠叠叠</div>
          <div class="hc-tag">2 种</div>
        </button>
        <button class="hall-card c-event" id="menuEvent">
          <div class="hc-ico">🎉</div>
          <div class="hc-name">活动展示</div>
          <div class="hc-desc">限定盲盒 · 三连之友 · 新玩法预告</div>
          <div class="hc-tag">进行中</div>
        </button>
        <button class="hall-card c-gift" id="toyGiftBtn">
          <div class="hc-ico">🎁</div>
          <div class="hc-name">三连福利</div>
          <div class="hc-desc">关注 / 三连领限定</div>
        </button>
        <button class="hall-card c-shop" id="menuShop">
          <div class="hc-ico">🛒</div>
          <div class="hc-name">商城</div>
          <div class="hc-desc">典藏阁 · 盲盒</div>
        </button>
        <button class="hall-card c-log" id="menuLog">
          <div class="hc-ico">📜</div>
          <div class="hc-name">更新日志</div>
          <div class="hc-desc">v2026-12-26</div>
        </button>
      </div>
    </div>
  </div>
  <!--__B2__hall__END-->

`;
{
  const re = /<div class="overlay show" id="menuOverlay">[\s\S]*?(?=  <!-- 联机大厅 -->)/;
  if (!s.includes('<!--__B2__hall__END-->')) {
    if (!re.test(s)) { console.error('!! MISS hall'); process.exitCode = 1; }
    else { s = s.replace(re, hallHTML); n++; console.log('OK hall'); }
  } else console.log('SKIP hall');
}

/* ===================== 3. 更多玩法（modeOverlay） ===================== */
const moreHTML = `  <div class="overlay" id="modeOverlay"><div class="modal mode-modal">
    <h2>更多玩法</h2>
    <div class="mode-sub">技能决斗 · UNO 叠叠叠，共享 UO / 收藏 / 成就</div>
    <div class="mode-cards two">
      <div class="mode-card skill" id="modeSkill"><div class="mc-new">NEW</div><div class="mc-ico">🧪</div><div class="mc-name">整活场 · 技能决斗</div><div class="mc-desc">开局选角色，蓝条放专属技能；牌堆混入技能牌，偷技能牌、冰封、透视、护盾互相整活</div><div class="mc-chars"><span>🦹</span><span>❄️</span><span>🛡️</span><span>🔮</span></div><div class="mc-tag">4 角色 · 更乱更欢乐</div></div>
      <div class="mode-card stack" id="modeStack"><div class="mc-new">NEW</div><div class="mc-ico">🃏</div><div class="mc-name">UNO 叠叠叠</div><div class="mc-desc">+6/+8/+12 万能叠加牌、每人 3 条命、手牌 28 张进炸弹状态、烫手山芋传炸弹，谁手里爆谁扣命</div><div class="mc-chars"><span>💣</span><span>🔥</span><span>🃏</span></div><div class="mc-tag">3 命混战 · 即将开放</div><div class="mc-soon">🚧 开发中 · B3 上线</div></div>
    </div>
    <div class="gift-actions"><button class="btn" id="modeBack">返回大厅</button></div>
  </div></div>
  <!--__B2__more__END-->

`;
{
  const re = /<div class="overlay" id="modeOverlay">[\s\S]*?(?=  <!-- 角色选择 -->)/;
  if (!s.includes('<!--__B2__more__END-->')) {
    if (!re.test(s)) { console.error('!! MISS more'); process.exitCode = 1; }
    else { s = s.replace(re, moreHTML); n++; console.log('OK more'); }
  } else console.log('SKIP more');
}

/* ===================== 4. 联机大厅：快速对决 + 联机测试入口 ===================== */
rep('online-quick',
`    <div id="onlineEntry">
      <div class="online-entry">
        <button class="btn primary" id="onlineCreate">➕ 创建房间</button>`,
`    <div id="onlineEntry">
      <div class="online-quick"><button class="btn primary" id="onlineQuick">⚡ 快速对决</button><span class="online-quick-tip">自动匹配段位相近的牌友，人不够 AI 补齐（联机 2.0 上线，先用房间码约朋友）</span></div>
      <div class="online-entry">
        <button class="btn" id="onlineCreate">➕ 创建房间（娱乐）</button>`);

rep('online-nettest',
`    <div class="gift-actions"><button class="btn" id="onlineBack">返回</button></div>
  </div></div>

  <!-- 联机测试面板 -->`,
`    <div class="gift-actions"><button class="btn ghost" id="onlineNetTest">🔧 联机测试</button><button class="btn" id="onlineBack">返回</button></div>
  </div></div>

  <!-- 联机测试面板 -->`);

/* ===================== 5. 活动展示 / 更新日志 弹层 ===================== */
rep('modals',
`  <!-- 联机大厅 -->`,
`  <!-- 活动展示 -->
  <div class="overlay" id="eventsOverlay"><div class="modal" style="width:600px;max-width:92%">
    <h2>🎉 活动展示</h2>
    <div class="ev-list">
      <div class="ev-item"><div class="ev-ico">🎁</div><div class="ev-info"><div class="ev-title">三连之友 · 进行中</div><div class="ev-desc">B 站关注 / 一键三连作者，领 1500 UO + 限定卡套「一键三连」+ 头像框 + 称号</div></div><span class="ev-state live">进行中</span></div>
      <div class="ev-item"><div class="ev-ico">🔮</div><div class="ev-info"><div class="ev-title">限定盲盒 · 神话降临</div><div class="ev-desc">神话卡套「黄铜大本钟」+ 传说陪跑「流沙时计 / 星轨怀表」，350 UO/抽，120 抽保底传说</div></div><span class="ev-state soon">筹备中</span></div>
      <div class="ev-item"><div class="ev-ico">🃏</div><div class="ev-info"><div class="ev-title">UNO 叠叠叠</div><div class="ev-desc">+6/+8/+12 叠加、3 条命、烫手山芋传炸弹，全新 4 人混战玩法</div></div><span class="ev-state soon">开发中</span></div>
    </div>
    <div class="gift-actions"><button class="btn primary" id="eventsGiftBtn">去领三连福利</button><button class="btn" id="eventsLogBtn">看更新日志</button><button class="btn" id="eventsClose">关闭</button></div>
  </div></div>

  <!-- 更新日志 -->
  <div class="overlay" id="logOverlay"><div class="modal" style="width:620px;max-width:92%">
    <h2>📜 更新日志</h2>
    <div class="log-list">
      <div class="log-item"><div class="log-ver">v2026-12-26.2100 · B2 大厅改版</div><div class="log-txt">全新 Bento 大厅：左侧皮肤橱窗轮播、名片、UO 与胜率；右侧经典游戏 / 联机对战 / 更多玩法（技能决斗 + 叠叠叠）/ 活动展示 / 三连福利 / 商城 / 更新日志。</div></div>
      <div class="log-item"><div class="log-ver">v2026-12-26.2030 · B1 经济与规则</div><div class="log-txt">盲盒满 50 碎片踢出池（不再返 UO）、全皮肤集齐禁开盒、80 抽传说硬保底；每回合 25 秒倒计时、超时自动摸牌、连续 2 次超时 AI 托管；手牌超过 16 张自动两行排布；设置页新增诊断信息一键复制。</div></div>
      <div class="log-item"><div class="log-ver">v2026-12-26.1915</div><div class="log-txt">锤子按钮放大并上移，手机端更醒目更好拖。</div></div>
      <div class="log-item"><div class="log-ver">v2026-12-19.0620</div><div class="log-txt">主菜单宽屏构图修复；舞台按屏幕比例铺满，左右不再留填充带。</div></div>
      <div class="log-item"><div class="log-ver">v2026-12-19.0535</div><div class="log-txt">性能优化：隐藏弹层与动画休眠，手机帧时间大幅下降。</div></div>
      <div class="log-item"><div class="log-ver">v2026-12-19.0455</div><div class="log-txt">出牌 / 摸牌 / 发牌改为单节点 FLIP 动画，同一张牌用到底。</div></div>
      <div class="log-item"><div class="log-ver">v2026-12-19.0358</div><div class="log-txt">接入真实卡牌音效（Kenney Casino Audio, CC0），出牌 / 摸牌 / 发牌声音更真实。</div></div>
    </div>
    <div class="gift-actions"><button class="btn primary" id="logClose">知道了</button></div>
  </div></div>

  <!--__B2__modals__END-->
  <!-- 联机大厅 -->`);

/* ===================== 6. JS：事件绑定改写 ===================== */
rep('js-menunet',
`$('menuNet').onclick = openNetPanel;`,
`$('menuNet').onclick = ()=>{openOnlineLobby('');};`);

rep('js-menustart',
`$('menuStart').onclick=openModeSelect;`,
`$('menuStart').onclick=()=>{if(phase==='menu')startMatch('classic');};`);

rep('js-modecards',
`$('modeClassic').onclick=()=>{$('modeOverlay').classList.remove('show');startMatch('classic');};
$('modeSkill').onclick=()=>{$('modeOverlay').classList.remove('show');renderCharSelect();$('charOverlay').classList.add('show');};
$('modeOnline').onclick=()=>{$('modeOverlay').classList.remove('show');openOnlineLobby('');};`,
`$('modeSkill').onclick=()=>{$('modeOverlay').classList.remove('show');renderCharSelect();$('charOverlay').classList.add('show');};
$('menuMore').onclick=()=>{if(phase==='menu')openModeSelect();};
$('menuEvent').onclick=openEvents;
$('menuLog').onclick=openChangelog;
if($('modeStack'))$('modeStack').onclick=()=>{toast('🃏 UNO 叠叠叠 正在开发中（B3 上线），敬请期待');};
if($('onlineQuick'))$('onlineQuick').onclick=()=>{toast('⚡ 快速对决即将上线（联机 2.0）· 先用创建房间 / 房间码约朋友');};
if($('onlineNetTest'))$('onlineNetTest').onclick=openNetPanel;
if($('eventsGiftBtn'))$('eventsGiftBtn').onclick=()=>{closeEvents();if(TOY.on)openToyGifts();else toast('🎁 三连福利在 B 站 Toy 环境可参与');};
if($('eventsLogBtn'))$('eventsLogBtn').onclick=()=>{closeEvents();openChangelog();};
if($('eventsClose'))$('eventsClose').onclick=closeEvents;
if($('logClose'))$('logClose').onclick=closeChangelog;`);

rep('js-toygift',
`$('toyGiftBtn').onclick=openToyGifts;`,
`$('toyGiftBtn').onclick=()=>{if(TOY.on)openToyGifts();else toast('🎁 三连福利在 B 站 Toy 环境打开可参与');};`);

rep('js-stats1',
`  $('nameInput').value='';
  $('menuBeans').textContent=SAVE.beans+' UO';
  if(TOY.on){try{setupToyUI();}catch(e){}}`,
`  $('nameInput').value='';
  updateHallStats();
  if(TOY.on){try{setupToyUI();}catch(e){}}`);

rep('js-stats2',
`  $('beanCount').textContent=SAVE.beans;
  $('menuBeans').textContent=SAVE.beans+' UO';
  const cat=shopCat;`,
`  $('beanCount').textContent=SAVE.beans;
  updateHallStats();
  const cat=shopCat;`);

rep('js-stats3',
`    $('menuBeans').textContent=SAVE.beans+' UO';`,
`    updateHallStats();`);

/* ===================== 7. JS：大厅逻辑（橱窗轮播 / 统计 / 活动 / 日志） ===================== */
rep('js-hall',
`function refreshAvatarPick(){setAvatarEl($('avatarPick'),myAvatar);}
refreshAvatarPick();`,
`function refreshAvatarPick(){setAvatarEl($('avatarPick'),myAvatar);}
refreshAvatarPick();
/* ============ B2：Bento 大厅（橱窗轮播 / 数据 / 活动 / 日志） ============ */
let hallShowIdx=0,hallShowTimer=null;
function updateHallStats(){
  try{
    const b=$('menuBeans');if(b)b.textContent=SAVE.beans+' UO';
    const w=$('hallWinRate');if(w){const tot=(SAVE.wins||0)+(SAVE.losses||0);w.textContent=tot?Math.round((SAVE.wins||0)/tot*100)+'%':'—';}
    const tc=$('hallTitleChip');
    if(tc){const t=TITLES[SAVE.equipped.title];if(t){tc.textContent=t.text;tc.style.color=t.color||'';tc.classList.add('show');}else{tc.textContent='';tc.classList.remove('show');}}
  }catch(e){}
}
function hallShowList(){
  const eq=SAVE.equipped.skin||'classic';const list=[eq];
  const add=k=>{if(SKINS[k]&&!list.includes(k))list.push(k);};
  Object.keys(SKINS).filter(k=>SKINS[k].rar==='legend'&&!SKINS[k].toy).forEach(add);
  Object.keys(SKINS).filter(k=>SKINS[k].toy).forEach(add);
  Object.keys(SKINS).filter(k=>k!=='classic').forEach(add);
  return list;
}
function updateHallShowcase(step){
  const list=hallShowList();if(!list.length)return;
  hallShowIdx=((hallShowIdx+(step||0))%list.length+list.length)%list.length;
  const id=list[hallShowIdx],d=SKINS[id]||{};
  const sk=(id&&id!=='classic')?' skin-'+id:'';
  const red7='<div class="card red'+sk+'"><div class="face"><span class="corner tl">7</span><div class="oval"><span>7</span></div><span class="corner br">7</span></div></div>';
  const wild4='<div class="card wild'+sk+'"><div class="face"><span class="corner tl">+4</span><div class="oval"><span>+4</span></div><span class="corner br">+4</span></div></div>';
  const a=$('showCardA'),b=$('showCardB');if(a)a.innerHTML=red7;if(b)b.innerHTML=wild4;
  const nm=$('showcaseName');if(nm)nm.textContent=d.name||'经典原版';
  const rr=$('showcaseRar');if(rr){rr.textContent=RARITY[d.rar]||'';rr.style.background=RARITY_COLOR[d.rar]||'#9ca3af';}
  const dots=$('showcaseDots');if(dots){let h='';for(let i=0;i<list.length;i++)h+='<i'+(i===hallShowIdx?' class="on"':'')+'></i>';dots.innerHTML=h;}
}
function startHallShowcase(){
  updateHallStats();updateHallShowcase(0);
  if(hallShowTimer)clearInterval(hallShowTimer);
  hallShowTimer=setInterval(()=>{
    const ov=$('menuOverlay');if(!ov||!ov.classList.contains('show'))return;
    updateHallStats();
    const sc=$('hallShowcase');if(!sc)return;
    sc.classList.add('swap');
    setTimeout(()=>{updateHallShowcase(1);sc.classList.remove('swap');},200);
  },5500);
}
function openEvents(){const o=$('eventsOverlay');if(o)o.classList.add('show');}
function closeEvents(){const o=$('eventsOverlay');if(o)o.classList.remove('show');}
function openChangelog(){const o=$('logOverlay');if(o)o.classList.add('show');}
function closeChangelog(){const o=$('logOverlay');if(o)o.classList.remove('show');}
startHallShowcase();
/*__B2__js-hall__END*/`);

/* ===================== 8. 教程步骤更新 ===================== */
rep('js-tour',
`const TOUR_STEPS=[
  {sel:'.menu-setup',title:'你的牌桌名片',text:'这里是头像、昵称和称号。打牌、赢对局会攒 UO（牌馆代币），商城里的头像框、称号都会穿在这里。'},
  {sel:'#menuStart',title:'开始匹配',text:'点这里选模式：🎴 经典场是标准 UNO 规则；🧪 整活场 · 技能乱斗有 4 个角色、蓝条技能和技能牌，专门互相整活。'},
  {sel:'#menuShop',title:'牌友商城',text:'卡牌皮肤、头像框、称号都能用 UO 买；盲盒是撕卡包翻牌攒皮肤碎片，50 个碎片换一款皮肤；还有活动限定和碎片兑换页。'},
  {sel:'#toyGiftBtn',title:'牌友礼遇',text:'在 B 站关注 / 三连作者，可以领限定卡套「一键三连」、限定头像框「三连应援」和称号。',optional:true},
  {sel:'#menuSettings',title:'设置',text:'音乐、音效、画质、对手难度、清除游戏数据都在这儿；对局中也能从顶栏进入设置。'},
  {sel:'.menu-btns',title:'规则 & 开一局',text:'忘了规则随时点「玩法规则」看。准备好了就开一局经典场，我带你打第一局（对局里也有提示，随时能跳过）。',final:true}
];`,
`const TOUR_STEPS=[
  {sel:'#hallProfile',title:'你的牌桌名片',text:'这里是头像、昵称和称号。打牌、赢对局会攒 UO（牌馆代币），商城里的头像框、称号都会穿在这里。'},
  {sel:'#menuStart',title:'经典游戏',text:'点这里直接开一局人机经典场（标准 UNO 规则，1v3 AI）。'},
  {sel:'#menuMore',title:'更多玩法',text:'点开有技能决斗（4 角色蓝条技能）和 UNO 叠叠叠（3 命传炸弹混战）。'},
  {sel:'#menuNet',title:'联机对战',text:'创建娱乐房间邀朋友，或等快速对决上线后一键匹配真人。'},
  {sel:'#menuShop',title:'商城',text:'卡牌皮肤、头像框、称号都能用 UO 买；盲盒是撕卡包翻牌攒皮肤碎片，50 个碎片换一款皮肤。'},
  {sel:'#toyGiftBtn',title:'三连福利',text:'在 B 站关注 / 三连作者，可以领限定卡套「一键三连」、限定头像框「三连应援」和称号。',optional:true},
  {sel:'#hallGrid',title:'开一局吧',text:'准备好了就点「经典游戏」，我带你打第一局（对局里也有提示，随时能跳过）。',final:true}
];`);

s = s.replace(/window\.__BUILD__='[^']*'/, "window.__BUILD__='2026-12-26.2100'");
console.log('OK 版本号 -> 2026-12-26.2100');
fs.writeFileSync(F, s, 'utf8');
console.log('DONE', n);
