#!/usr/bin/env node
/* 活动展示宣传图：AI 生成底图 + 后期排中文标题（不让模型写字）
   用法：NODE_PATH=D:/doooo/2026-12-14-18-26-42/node_modules node tools/make-vote-banner.cjs */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const EV = path.join(ROOT, 'assets', 'events');
const BG = 'file:///' + path.join(EV, 'mode-vote.webp').replace(/\\/g, '/');
const FONT = 'file:///C:/Windows/Fonts/Noto Sans SC Bold (TrueType).otf';
const FONT_MED = 'file:///C:/Windows/Fonts/Noto Sans SC Medium (TrueType).otf';

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:'EVC';src:url('${FONT}') format('opentype');font-weight:900}
@font-face{font-family:'EVC';src:url('${FONT_MED}') format('opentype');font-weight:500}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1200px;height:675px;overflow:hidden;background:#08231b}
.stage{position:relative;width:1200px;height:675px;font-family:'EVC','Microsoft YaHei',sans-serif}
.bg{position:absolute;inset:0;width:1200px;height:675px;object-fit:cover}
.txt{position:absolute;left:74px;top:132px;width:450px;text-shadow:0 3px 10px rgba(2,16,12,.85)}
.eyebrow{font-size:19px;font-weight:500;letter-spacing:5px;color:#f0d494;margin-bottom:22px}
.eyebrow i{display:inline-block;width:7px;height:7px;background:#f5cf78;transform:rotate(45deg);margin:0 9px 3px}
.h1{font-size:62px;font-weight:900;line-height:1.16;letter-spacing:4px;
  background:linear-gradient(180deg,#fffdf0,#ffe9ad 55%,#f3bd5e);
  -webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 2px 0 rgba(43,26,7,.5)) drop-shadow(0 6px 12px rgba(0,0,0,.35))}
.h1.two{font-size:74px;margin-top:2px}
.ln{width:260px;height:2px;margin:26px 0 18px;background:linear-gradient(90deg,#f2c970,rgba(242,201,112,.08))}
.sub{font-size:19px;font-weight:500;line-height:1.75;letter-spacing:1px;color:#e8d7ac;text-shadow:0 2px 8px rgba(0,0,0,.9)}
.sub b{color:#ffdf8e;font-weight:900}
</style></head><body><div class="stage">
<img class="bg" src="${BG}" alt="">
<div class="txt">
  <div class="eyebrow">UNO 翡翠牌馆<i></i>限时活动</div>
  <div class="h1">下个模式</div>
  <div class="h1 two">你说了算</div>
  <div class="ln"></div>
  <div class="sub">5 天公投 · 每人 1 票<br>做 4 个小任务再领 <b>4 票</b> · 也能自己提模式</div>
</div>
</div></body></html>`;

const htmlPath = path.join(EV, '.vote-banner.html');
fs.writeFileSync(htmlPath, html, 'utf8');

(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await b.newPage({ viewport: { width: 1200, height: 675 }, deviceScaleFactor: 1 });
    await page.goto('file:///' + htmlPath.replace(/\\/g, '/'), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth > 0));
    await page.waitForTimeout(150);
    const png = path.join(EV, '.vote-banner.png');
    await page.screenshot({ path: png, type: 'png' });
    console.log('PNG', png);
  } finally { await b.close(); }
})();
