#!/usr/bin/env node
/* 把 ImageGen 生成的两张灰度材质纹理（笔触 / 积木凸点）转成网页用 webp：
   - starry-tex.png  → assets/skins/starry-tex.webp   （梵高厚涂笔触，灰度，供 CSS 叠色）
   - brick-tex.png   → assets/skins/workshop-tex.webp （积木凸点底板，灰度，供 CSS 叠色）
   只做像素操作（缩放 + webp 编码），不再调用生图。 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright-core');

const ROOT = path.resolve(__dirname, '..');
const RAW = 'D:/doooo/2026-12-26-11-18-04/gen-art/skins2';
const DEST = path.join(ROOT, 'assets', 'skins');
const OUT_W = 360, OUT_H = 540;

const ITEMS = [
  { src: 'starry-tex.png', out: 'starry-tex.webp' },
  { src: 'brick-tex.png', out: 'workshop-tex.webp' },
];

function serve(dir) {
  return new Promise(res => {
    const s = http.createServer((req, rsp) => {
      const u = decodeURIComponent(req.url.split('?')[0]);
      const f = path.join(dir, u);
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { rsp.writeHead(200, { 'Content-Type': 'text/html' }); return rsp.end('<!doctype html><html><body><canvas id="c"></canvas></body></html>'); }
      rsp.writeHead(200, { 'Content-Type': 'image/png' });
      fs.createReadStream(f).pipe(rsp);
    });
    s.listen(0, '127.0.0.1', () => res(s));
  });
}

(async () => {
  const srv = await serve(RAW);
  const base = 'http://127.0.0.1:' + srv.address().port;
  const b = await chromium.launch({ channel: 'msedge', headless: true });
  const p = await b.newPage({ viewport: { width: 10, height: 10 }, deviceScaleFactor: 1 });
  await p.goto(base + '/x');
  await p.waitForSelector('#c');
  for (const it of ITEMS) {
    const dataUrl = await p.evaluate(async ({ url, outW, outH }) => {
      const img = new Image(); img.src = url; await img.decode();
      const c = document.createElement('canvas'); c.width = outW; c.height = outH;
      const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight, 0, 0, outW, outH);
      return c.toDataURL('image/webp', 0.88);
    }, { url: base + '/' + it.src, outW: OUT_W, outH: OUT_H });
    const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
    fs.writeFileSync(path.join(DEST, it.out), buf);
    console.log(it.out.padEnd(20), (buf.length / 1024).toFixed(0) + 'KB');
  }
  await b.close(); srv.close();
})();
