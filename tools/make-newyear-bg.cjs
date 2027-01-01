#!/usr/bin/env node
/* 把 AI 生成的元旦背景压成 960x540 webp，供活动弹窗使用（同源 http 避免 canvas taint） */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const SRC = process.argv[2] || 'D:/doooo/2026-12-26-11-18-04/gen-art/newyear2027bg.png';
const OUT = path.join(ROOT, 'assets/events/newyear-2027-bg.webp');
(async () => {
  const png = fs.readFileSync(SRC);
  const server = http.createServer((req, res) => {
    if (req.url === '/src.png') { res.writeHead(200, { 'content-type': 'image/png' }); res.end(png); return; }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><canvas id="c" width="960" height="540"></canvas>');
  });
  await new Promise(z => server.listen(0, '127.0.0.1', z));
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const p = await browser.newPage();
    await p.goto('http://127.0.0.1:' + server.address().port + '/x');
    const data = await p.evaluate(async () => {
      const img = new Image();
      img.src = '/src.png';
      await img.decode();
      const c = document.getElementById('c'), g = c.getContext('2d');
      g.drawImage(img, 0, 0, 960, 540);
      return c.toDataURL('image/webp', 0.86).split(',')[1];
    });
    fs.writeFileSync(OUT, Buffer.from(data, 'base64'));
    console.log('OK', OUT, fs.statSync(OUT).size, 'bytes');
  } finally { await browser.close(); server.close(); }
})();
