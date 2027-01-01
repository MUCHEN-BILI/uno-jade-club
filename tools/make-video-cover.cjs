#!/usr/bin/env node
/* B站更新视频封面：1920x1080 母版，核心信息全部压在中央 4:3 安全区内
   旧版大厅 vs 新版大厅左右对比，呼应视频开场的金色扫线视觉语言
   用法：NODE_PATH=D:/doooo/2026-12-14-18-26-42/node_modules node tools/make-video-cover.cjs */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'promo', '.cover');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

const OLD = 'file:///' + path.join(ROOT, 'promo/.update/shots/old-hall.png').replace(/\\/g, '/');
const NEW = 'file:///' + path.join(ROOT, 'promo/.update/shots/new-hall.png').replace(/\\/g, '/');
const FONT = 'file:///C:/Windows/Fonts/Noto Sans SC Bold (TrueType).otf';
const FONT_MED = 'file:///C:/Windows/Fonts/Noto Sans SC Medium (TrueType).otf';
const FONT_UNO = 'file:///' + path.join(ROOT, 'assets/fonts/cinzel-decorative-900.woff2').replace(/\\/g, '/');

// 放射金线 SVG
let rays = '';
for (let i = 0; i < 36; i++) {
  const a = i * 10;
  const op = i % 2 === 0 ? 0.11 : 0.045;
  rays += `<path d="M960 520 L${960 + Math.cos(a * Math.PI / 180) * 1500} ${520 + Math.sin(a * Math.PI / 180) * 1500} L${960 + Math.cos((a + 3.2) * Math.PI / 180) * 1500} ${520 + Math.sin((a + 3.2) * Math.PI / 180) * 1500} Z" fill="#f7d78a" opacity="${op}"/>`;
}

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:'CoverCN';src:url('${FONT}') format('opentype');font-weight:900}
@font-face{font-family:'CoverCN';src:url('${FONT_MED}') format('opentype');font-weight:500}
@font-face{font-family:'CoverUNO';src:url('${FONT_UNO}') format('woff2');font-weight:900}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1920px;height:1080px;overflow:hidden;background:#08221b}
.stage{position:relative;width:1920px;height:1080px;overflow:hidden;
  background:
    radial-gradient(ellipse 1000px 620px at 50% 42%, #1b6b52 0%, #104334 46%, #08241c 82%, #061812 100%);
  font-family:'CoverCN','Microsoft YaHei',sans-serif;color:#fff}
.rays{position:absolute;inset:0;width:1920px;height:1080px;opacity:.95}
.rings{position:absolute;left:960px;top:520px;transform:translate(-50%,-50%);width:1500px;height:1500px;border-radius:50%;
  border:1.5px solid rgba(240,201,116,.14);box-shadow:0 0 0 46px rgba(240,201,116,.03),0 0 0 140px rgba(240,201,116,.025),inset 0 0 0 90px rgba(240,201,116,.025)}
.vig{position:absolute;inset:0;background:radial-gradient(ellipse 1200px 720px at 50% 48%,transparent 42%,rgba(2,12,9,.72) 100%)}
/* 四角极简装饰（位于安全区外，被裁掉也无所谓） */
.corner{position:absolute;width:74px;height:74px;border-color:rgba(242,203,117,.55);border-style:solid}
.c1{left:26px;top:26px;border-width:3px 0 0 3px}
.c2{right:26px;top:26px;border-width:3px 3px 0 0}
.c3{left:26px;bottom:26px;border-width:0 0 3px 3px}
.c4{right:26px;bottom:26px;border-width:0 3px 3px 0}

/* 顶部小标：居中，避开右上 120px 角标区 */
.eyebrow{position:absolute;left:0;right:0;top:40px;display:flex;align-items:center;justify-content:center;gap:22px;
  font-size:28px;font-weight:500;letter-spacing:10px;color:#f4d898;text-shadow:0 2px 10px rgba(0,0,0,.7)}
.eyebrow .ln{width:150px;height:2px;background:linear-gradient(90deg,transparent,#d9ad59,transparent)}
.eyebrow .dia{width:11px;height:11px;background:#f3cd7d;transform:rotate(45deg);box-shadow:0 0 12px rgba(243,205,125,.8)}

/* 主标题：中央 4:3 安全区内，字号占高度约 17% */
.title{position:absolute;left:0;right:0;top:98px;text-align:center;
  font-size:166px;font-weight:900;line-height:1.16;letter-spacing:6px;
  background:linear-gradient(180deg,#fff8dc 0%,#f9d980 38%,#e2a94a 72%,#c8872e 100%);
  -webkit-background-clip:text;background-clip:text;color:transparent;
  -webkit-text-stroke:4px #3d2409;
  filter:drop-shadow(0 6px 0 #4a2a0b) drop-shadow(0 14px 22px rgba(0,0,0,.75)) drop-shadow(0 0 34px rgba(248,204,107,.28))}

/* 标题与对比区之间的金色细线 */
.divider{position:absolute;left:420px;right:420px;top:308px;height:2px;
  background:linear-gradient(90deg,transparent,rgba(242,203,117,.75) 22%,#f6d68b 50%,rgba(242,203,117,.75) 78%,transparent)}
.divider::after{content:'';position:absolute;left:50%;top:50%;width:14px;height:14px;background:#f6d68b;
  transform:translate(-50%,-50%) rotate(45deg);box-shadow:0 0 16px #f6d68b}

/* 对比区：中央 4:3 安全区 x=240..1680，两框 x=270..910 / 1010..1650 */
.frames{position:absolute;left:270px;top:346px;width:1380px;height:360px}
.frame{position:absolute;top:0;width:640px;height:360px;border-radius:14px;overflow:hidden;
  box-shadow:0 18px 44px rgba(0,0,0,.72);background:#061a14}
.frame img{width:100%;height:100%;object-fit:cover;display:block}
.frame.old{left:0;border:3px solid rgba(190,178,150,.62)}
.frame.old img{filter:saturate(.45) brightness(.82) contrast(.98)}
.frame.old::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(18,26,24,.12),rgba(10,18,16,.24))}
.frame.neu{right:0;border:3px solid #f3cb74;box-shadow:0 0 0 2px rgba(243,203,116,.22),0 0 42px rgba(243,203,116,.36),0 18px 44px rgba(0,0,0,.72)}
.frame.neu img{filter:saturate(1.07) brightness(1.06)}
.badge{position:absolute;left:16px;top:16px;z-index:3;padding:8px 20px;border-radius:8px;
  font-size:28px;font-weight:900;letter-spacing:4px}
.badge.old{background:rgba(36,42,40,.92);color:#d8d2c4;border:1.5px solid rgba(216,210,196,.45)}
.badge.neu{background:linear-gradient(180deg,#fce49d,#e6b253);color:#2b1a06;border:1.5px solid #fff0c0;
  box-shadow:0 4px 16px rgba(0,0,0,.5)}
.tag{position:absolute;right:14px;bottom:14px;z-index:3;padding:7px 15px;border-radius:8px;
  font-size:22px;font-weight:500;letter-spacing:2px;color:#f2e4c4;background:rgba(4,18,14,.78)}
/* 中间斜切金色扫线 + VS 徽章 */
.sweep{position:absolute;left:50%;top:-8px;width:26px;height:376px;transform:translateX(-50%) rotate(12deg);
  background:linear-gradient(180deg,transparent,#fbe5a3 12%,#f2c266 50%,#fbe5a3 88%,transparent);
  box-shadow:0 0 26px 8px rgba(246,199,102,.45),0 0 60px 18px rgba(246,199,102,.18);z-index:4}
.vs{position:absolute;left:50%;top:50%;z-index:5;width:116px;height:116px;transform:translate(-50%,-50%);
  border-radius:50%;background:radial-gradient(circle at 38% 30%,#2b7b5f,#0a2d22 72%);
  border:5px solid #f6d68b;box-shadow:0 0 0 6px rgba(6,26,20,.9),0 0 34px rgba(246,214,139,.65),0 8px 24px rgba(0,0,0,.7);
  display:flex;align-items:center;justify-content:center;font-size:52px;font-weight:900;letter-spacing:-1px;
  background-clip:padding-box;color:#fce5a6;text-shadow:0 2px 8px rgba(0,0,0,.8)}
/* 副信息行：y=718..754 */
.foot{position:absolute;left:0;right:0;top:718px;text-align:center;
  font-size:30px;font-weight:500;letter-spacing:7px;color:#e9d6a6;text-shadow:0 3px 12px rgba(0,0,0,.85)}
.foot em{font-style:normal;color:#f7d27a;margin:0 14px}
/* 底部居中的 UNO 翡翠牌馆品牌大标：避开左下播放量、右下时长及右上系统角标 */
.brand{position:absolute;left:0;right:0;top:774px;display:flex;align-items:center;justify-content:center;gap:26px}
.brand .ln{width:170px;height:2px;background:linear-gradient(90deg,transparent,rgba(243,203,116,.85),transparent)}
.brand .uno{font-family:'CoverUNO',Georgia,serif;font-size:96px;font-weight:900;line-height:1;letter-spacing:2px;
  background:linear-gradient(180deg,#fff9e2 0%,#f9d980 42%,#dfa64a 78%,#c58229 100%);
  -webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-stroke:3px #3d2409;
  filter:drop-shadow(0 4px 0 #4a2a0b) drop-shadow(0 10px 16px rgba(0,0,0,.7)) drop-shadow(0 0 24px rgba(248,204,107,.3))}
.brand .cn{font-size:78px;font-weight:900;line-height:1.15;letter-spacing:12px;color:#f7e5b8;
  -webkit-text-stroke:2px #3d2409;
  filter:drop-shadow(0 4px 0 #4a2a0b) drop-shadow(0 10px 16px rgba(0,0,0,.72))}
.brand .dia{width:12px;height:12px;background:#f6d68b;transform:rotate(45deg);box-shadow:0 0 14px rgba(246,214,139,.8)}
</style></head><body><div class="stage">
<svg class="rays" viewBox="0 0 1920 1080">${rays}</svg>
<div class="rings"></div>
<div class="vig"></div>
<div class="corner c1"></div><div class="corner c2"></div><div class="corner c3"></div><div class="corner c4"></div>
<div class="eyebrow"><span class="ln"></span>UNO 翡翠牌馆 · 更新实录<span class="ln"></span></div>
<div class="title">连骨头都换了</div>
<div class="divider"></div>
<div class="frames">
  <div class="frame old"><img src="${OLD}"><span class="badge old">旧版</span><span class="tag">一排便利贴</span></div>
  <div class="frame neu"><img src="${NEW}"><span class="badge neu">新版</span><span class="tag">插画展柜</span></div>
  <div class="sweep"></div>
  <div class="vs">VS</div>
</div>
<div class="foot">十五套卡面<em>◆</em>六格全重画<em>◆</em>顺手修了几笔旧账</div>
<div class="brand"><span class="ln"></span><span class="uno">UNO</span><span class="dia"></span><span class="cn">翡翠牌馆</span><span class="ln"></span></div>
</div></body></html>`;

const htmlPath = path.join(OUT, 'cover.html');
fs.writeFileSync(htmlPath, html, 'utf8');

(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    await page.goto('file:///' + htmlPath.replace(/\\/g, '/'), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth > 0));
    await page.waitForTimeout(200);
    const jpg = path.join(OUT, 'uno-jade-update-cover.jpg');
    const png = path.join(OUT, 'uno-jade-update-cover.png');
    await page.screenshot({ path: png, type: 'png' });
    await page.screenshot({ path: jpg, type: 'jpeg', quality: 92 });
    console.log('JPG', (fs.statSync(jpg).size / 1024).toFixed(0) + 'KB', jpg);
    console.log('PNG', (fs.statSync(png).size / 1024).toFixed(0) + 'KB', png);
  } finally {
    await b.close();
  }
})();
