#!/usr/bin/env node
/* 渲染二/三期限定外观预览图（直接用 index.html 的真实 CSS，不另写样式） */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'promo', '.vote-test');
const htmlSrc = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const style = htmlSrc.match(/<style>([\s\S]*?)<\/style>/)[1];

const card = (color, skin, v) => `<div class="card ${color} skin-${skin}"><div class="face"><span class="corner tl">${v}</span><div class="oval"><span>${v}</span></div><span class="corner br">${v}</span></div></div>`;
const wild = skin => `<div class="card wild skin-${skin}"><div class="face"><span class="corner tl">✦</span><div class="oval"><span>✦</span></div><span class="corner br">✦</span></div></div>`;
const back = skin => `<div class="card back skin-${skin}"><div class="face"></div></div>`;
const avatar = (skin, fc) => `<div class="avatar-wrap"><div class="avatar">🃏</div><div class="frame-ring has fr-${skin}" style="--fc:${fc}"></div></div>`;
const chip = (name, tc, tc2) => `<div class="title-chip tt-legend tt-ach" style="--tc:${tc};--tc2:${tc2}">${name}</div>`;

const col = (title, sub, skin, fc, tc, tc2) => `
<div class="col">
  <div class="ct"><b>${title}</b><span>${sub}</span></div>
  <div class="row">${card('red', skin, '7')}${card('yellow', skin, '3')}${card('blue', skin, '5')}${card('green', skin, '9')}${wild(skin)}${back(skin)}</div>
  <div class="meta"><div class="av">${avatar(skin, fc)}<div class="lb">${skin === 'sanlian' ? '头像框「三连应援」' : skin === 'starry' ? '头像框「星夜画框」' : '头像框「造物工坊」'}</div></div>
  <div class="tt">${chip(title, tc, tc2)}<div class="lb">称号</div></div></div>
</div>`;

const page = `<!doctype html><html><head><meta charset="utf-8"><style>${style}
body{margin:0;width:1600px;height:1080px;overflow:hidden;background:radial-gradient(ellipse 1000px 620px at 50% 40%,#144c3b,#08241c 70%,#061812);font-family:'CoverCN','Microsoft YaHei',sans-serif;color:#f6e7c0}
.wrap{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:30px 60px;gap:26px}
.hd{text-align:center;font-size:30px;letter-spacing:8px;color:#f6d98a;text-shadow:0 3px 10px #000}
.cols{display:flex;flex-direction:column;gap:26px}
.col{padding:20px 26px;border-radius:16px;background:rgba(4,20,15,.55);border:1px solid rgba(230,192,106,.32)}
.ct{display:flex;align-items:baseline;gap:18px;margin-bottom:14px}
.ct b{font-size:22px;letter-spacing:4px;color:#ffe9a8}.ct span{font-size:13px;color:#a8c4b4}
.row{display:flex;gap:16px;align-items:center;transform:scale(1.08);transform-origin:left center;margin-bottom:18px}
.meta{display:flex;gap:60px;align-items:center}
.av,.tt{display:flex;align-items:center;gap:16px}.lb{font-size:13px;color:#d9c9a6}
.avatar-wrap{width:66px;height:66px;position:relative}
</style><link rel="stylesheet" href="../../assets/skins/edition.css"><link rel="stylesheet" href="../../assets/skins/rewards.css"></head><body><div class="wrap">
<div class="hd">三连福利 · 三期限定外观实机预览</div>
<div class="cols">
${col('一键三连 / 三连之友', '一期 · 首发宣传 · 粉白应援', 'sanlian', '#fb7299', '#ff7a9e', '#1a2a44')}
${col('星夜重画 / 星夜画友', '二期 · 美术重构 · 梵高星月夜', 'starry', '#f9c94a', '#f9c94a', '#1b3a7a')}
${col('自由拼装 / 工坊造物师', '三期 · 创意工坊 · 紫金积木', 'workshop', '#b79cff', '#ffe9a8', '#5a43c4')}
</div></div></body></html>`;
const f = path.join(OUT, 'reward-preview.html');
fs.mkdirSync(OUT,{recursive:true});
fs.writeFileSync(f, page);
(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true });
  const p = await b.newPage({ viewport: { width: 1600, height: 1080 }, deviceScaleFactor: 1 });
  await p.goto('file:///' + f.replace(/\\/g, '/'));
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(OUT, '80-rewards-preview.png') });
  console.log('预览图已生成');
  await b.close();
})();
