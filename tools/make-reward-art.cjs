#!/usr/bin/env node
/* 把 ImageGen 生成的三连福利二/三期限定外观原图，裁切 → 360x540 webp → assets/skins/
   同时检测中央象牙圆盘的位置与半径，供 CSS 精确对齐数字（.oval） */
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright-core');

const ROOT = path.resolve(__dirname, '..');
const RAW = 'D:/doooo/2026-12-26-11-18-04/gen-art/skins2';
const TEMP = path.join(ROOT, 'promo', '.skins2');
const DEST = path.join(ROOT, 'assets', 'skins');
const OUT_W = 360, OUT_H = 540;

/* 源文件 → 目标名。crop 为归一化 [l,t,r,b]，null 表示自动/整图 */
const ITEMS = [
  { src: 'star-2-red.png',    out: 'starry-card-red.webp',    crop: null },
  { src: 'star-2-yellow.png', out: 'starry-card-yellow.webp', crop: null },
  { src: 'star-2-blue.png',   out: 'starry-card-blue.webp',   crop: 'auto-white' },
  { src: 'star-2-green.png',  out: 'starry-card-green.webp',  crop: null },
  { src: 'star-2-wild.png',   out: 'starry-card-wild.webp',   crop: null },
  { src: 'star-2-back.png',   out: 'starry-back.webp',        crop: null },
  { src: 'work-2-red.png',    out: 'workshop-card-red.webp',    crop: 'auto-obj' },
  { src: 'work-2-yellow.png', out: 'workshop-card-yellow.webp', crop: 'auto-obj' },
  { src: 'work-2-blue.png',   out: 'workshop-card-blue.webp',   crop: 'auto-obj' },
  { src: 'work-2-green.png',  out: 'workshop-card-green.webp',  crop: 'auto-obj' },
  { src: 'work-2-wild.png',   out: 'workshop-card-wild.webp',   crop: 'auto-obj' },
  { src: 'work-2-back.png',   out: 'workshop-back.webp',        crop: 'auto-obj' },
];

function serve(dir) {
  const out = path.join(TEMP, 'out');
  return new Promise(res => {
    const s = http.createServer((req, rsp) => {
      const u = decodeURIComponent(req.url.split('?')[0]);
      let f = path.join(dir, u);
      if (u.startsWith('/out/')) f = path.join(out, u.slice(5));
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { rsp.writeHead(200, { 'Content-Type': 'text/html' }); return rsp.end('<html><body></body></html>'); }
      rsp.writeHead(200, { 'Content-Type': f.endsWith('.png') ? 'image/png' : (f.endsWith('.webp') ? 'image/webp' : 'text/html') });
      fs.createReadStream(f).pipe(rsp);
    });
    s.listen(0, '127.0.0.1', () => res(s));
  });
}

(async () => {
  fs.mkdirSync(TEMP, { recursive: true });
  fs.mkdirSync(path.join(TEMP, 'out'), { recursive: true });
  const srv = await serve(RAW);
  const base = 'http://127.0.0.1:' + srv.address().port;
  const b = await chromium.launch({ channel: 'msedge', headless: true });
  const p = await b.newPage();
  await p.goto(base + '/');

  const result = {};
  for (const it of ITEMS) {
    const r = await p.evaluate(async ({ url, crop, outW, outH }) => {
      const img = new Image();
      img.src = url;
      await img.decode();
      const W = 480, H = Math.round(W * img.naturalHeight / img.naturalWidth);
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0, W, H);
      const d = x.getImageData(0, 0, W, H).data;
      const px = (i, j) => { const k = (j * W + i) * 4; return [d[k], d[k + 1], d[k + 2]]; };
      const lum = ([r, g, bl]) => 0.299 * r + 0.587 * g + 0.114 * bl;
      let box = { l: 0, t: 0, r: 1, b: 1 };

      if (crop === 'auto-white') {
        // 找非近白区域（生成图带白边）
        let x0 = W, y0 = H, x1 = 0, y1 = 0;
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
          const [r, g, bl] = px(i, j);
          if (r < 236 || g < 236 || bl < 230) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
        }
        box = { l: x0 / W, t: y0 / H, r: (x1 + 1) / W, b: (y1 + 1) / H };
      } else if (crop === 'auto-obj') {
        // 以四条边带的平均色当背景色，找明显偏离背景的前景包围盒
        const edge = [];
        for (let i = 0; i < W; i += 2) { edge.push(px(i, 1)); edge.push(px(i, H - 2)); }
        for (let j = 0; j < H; j += 2) { edge.push(px(1, j)); edge.push(px(W - 2, j)); }
        const med = k => { const a = edge.map(c => c[k]).sort((m, n) => m - n); return a[Math.floor(a.length / 2)]; };
        const bg = [med(0), med(1), med(2)];
        const dist = i => { const c = px(i[0], i[1]); return Math.hypot(c[0] - bg[0], c[1] - bg[1], c[2] - bg[2]); };
        // 每行/每列统计偏离背景的像素比例，取超过 55% 的连续区间
        const rowHit = [], colHit = [];
        for (let j = 0; j < H; j++) { let n = 0; for (let i = 0; i < W; i++) if (dist([i, j]) > 46) n++; rowHit.push(n / W); }
        for (let i = 0; i < W; i++) { let n = 0; for (let j = 0; j < H; j++) if (dist([i, j]) > 46) n++; colHit.push(n / H); }
        const span = (arr, thr) => {
          let a = 0, z = arr.length - 1;
          while (a < arr.length && arr[a] < thr) a++;
          while (z > 0 && arr[z] < thr) z--;
          return [a, z];
        };
        const [ty, by] = span(rowHit, 0.5), [lx, rx] = span(colHit, 0.5);
        box = { l: lx / W, t: ty / H, r: (rx + 1) / W, b: (by + 1) / H };
      }
      return { box, bg: null, nat: [img.naturalWidth, img.naturalHeight] };
    }, { url: base + '/' + it.src, crop: it.crop, outW: OUT_W, outH: OUT_H });

    it._box = r.box;
    console.log(it.src.padEnd(20), 'nat', r.nat.join('x'), 'box', Object.values(r.box).map(v => v.toFixed(3)).join(' '));
  }

  // 第二轮：真正裁剪输出（这里 crop 先按 auto 结果，允许 ITEMS 里手工覆盖）
  const cropsFile = path.join(TEMP, 'crops.json');
  const overrides = fs.existsSync(cropsFile) ? JSON.parse(fs.readFileSync(cropsFile, 'utf8')) : {};
  for (const it of ITEMS) {
    const box = overrides[it.src] || it._box;
    const dataUrl = await p.evaluate(async ({ url, box, outW, outH }) => {
      const img = new Image(); img.src = url; await img.decode();
      const W = img.naturalWidth, H = img.naturalHeight;
      const sx = box.l * W, sy = box.t * H, sw = (box.r - box.l) * W, sh = (box.b - box.t) * H;
      const c = document.createElement('canvas'); c.width = outW; c.height = outH;
      const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
      return c.toDataURL('image/webp', 0.9);
    }, { url: base + '/' + it.src, box, outW: OUT_W, outH: OUT_H });
    fs.writeFileSync(path.join(DEST, it.out), Buffer.from(dataUrl.split(',')[1], 'base64'));
    fs.writeFileSync(path.join(TEMP, 'out', it.out), Buffer.from(dataUrl.split(',')[1], 'base64'));
    it._boxFinal = box;
  }

  // 第三轮：在最终 360x540 里找象牙圆盘
  for (const it of ITEMS) {
    if (it.out.includes('back')) continue;
    const m = await p.evaluate(async ({ url }) => {
      const img = new Image(); img.src = url; await img.decode();
      const W = img.naturalWidth, H = img.naturalHeight;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, W, H).data;
      const isIvory = (i, j) => {
        const k = (j * W + i) * 4, r = d[k], g = d[k + 1], b = d[k + 2];
        const lu = 0.299 * r + 0.587 * g + 0.114 * b;
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        return lu > 160 && mx - mn < 62 && r >= b - 4 && r - b < 96 && r - g < 46 && Math.abs(g - b) < 56;
      };
      // 从中心向外找连续象牙区（避免把星星算进去）：取中心附近 60% 范围里的象牙掩码做连通域
      let sx = 0, sy = 0, n = 0, minx = W, maxx = 0, miny = H, maxy = 0;
      let cx0 = Math.round(W * 0.5), cy0 = Math.round(H * 0.5);
      // 找离中心最近的象牙像素作为种子
      let seed = null, best = 1e9;
      for (let j = Math.round(H * 0.25); j < H * 0.7; j++) for (let i = Math.round(W * 0.25); i < W * 0.75; i++) {
        if (isIvory(i, j)) { const dd = (i - cx0) ** 2 + (j - cy0) ** 2; if (dd < best) { best = dd; seed = [i, j]; } }
      }
      if (!seed) return null;
      const seen = new Uint8Array(W * H); const st = [seed[0], seed[1]]; seen[seed[1] * W + seed[0]] = 1;
      while (st.length) {
        const j = st.pop(), i = st.pop();
        sx += i; sy += j; n++;
        if (i < minx) minx = i; if (i > maxx) maxx = i; if (j < miny) miny = j; if (j > maxy) maxy = j;
        for (const [a, b2] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) {
          const ni = i + a, nj = j + b2;
          if (ni < 0 || nj < 0 || ni >= W || nj >= H) continue;
          const idx = nj * W + ni; if (seen[idx]) continue;
          if (!isIvory(ni, nj)) continue;
          seen[idx] = 1; st.push(ni, nj);
        }
      }
      return { cx: +(sx / n / W * 100).toFixed(2), cy: +(sy / n / H * 100).toFixed(2), rad: +(Math.sqrt(n / Math.PI) / W * 100).toFixed(2),
        bboxPct: { l: +(minx / W * 100).toFixed(1), t: +(miny / H * 100).toFixed(1), r: +((maxx + 1) / W * 100).toFixed(1), b: +((maxy + 1) / H * 100).toFixed(1) }, n };
    }, { url: base + '/out/' + it.out });
    result[it.out] = m;
    console.log(it.out.padEnd(28), m ? `中心(${m.cx}%,${m.cy}%) 半径${m.rad}% 框${JSON.stringify(m.bboxPct)} 面积${m.n}` : '未检出');
  }
  fs.writeFileSync(path.join(TEMP, 'reward-art.json'), JSON.stringify({ crops: Object.fromEntries(ITEMS.map(i => [i.src, i._boxFinal])), medallions: result }, null, 2));
  fs.writeFileSync(path.join(TEMP, 'auto-boxes.json'), JSON.stringify(Object.fromEntries(ITEMS.map(i => [i.src, i._box])), null, 2));
  // 联络表：裁切结果一眼过
  const sheet = await b.newPage({ viewport: { width: 1560, height: 1240 } });
  const cells = ITEMS.map(it => `<div class="c"><img src="${base}/out/${it.out}"><span>${it.out}</span></div>`).join('');
  await sheet.setContent(`<style>body{margin:0;background:#111;font:11px monospace;color:#9f9}
    .g{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;padding:10px}
    .c{display:flex;flex-direction:column;gap:3px}.c img{width:100%;display:block;border:1px solid #333}</style><div class="g">${cells}</div>`);
  await sheet.waitForTimeout(500);
  await sheet.screenshot({ path: path.join(TEMP, 'sheet.png'), fullPage: true });
  // 圆盘检测可视化：红圈标出检测到的中心与半径
  const dbg = await b.newPage({ viewport: { width: 1560, height: 700 } });
  const cells2 = ITEMS.filter(it => result[it.out]).map(it => {
    const m = result[it.out];
    return `<div class="c"><div class="w"><img src="${base}/out/${it.out}"><i style="left:${m.cx}%;top:${m.cy}%;width:${m.rad * 2}%;aspect-ratio:1;transform:translate(-50%,-50%)"></i></div><span>${it.out} r=${m.rad}%</span></div>`;
  }).join('');
  await dbg.setContent(`<style>body{margin:0;background:#111;font:10px monospace;color:#9f9}
    .g{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;padding:10px}
    .c{display:flex;flex-direction:column;gap:3px}.c .w{position:relative}.c img{width:100%;display:block}
    .c i{position:absolute;border:2px solid #f33;border-radius:50%;box-sizing:border-box}</style><div class="g">${cells2}</div>`);
  await dbg.waitForTimeout(300);
  await dbg.screenshot({ path: path.join(TEMP, 'sheet-debug.png'), fullPage: true });
  await b.close(); srv.close();
  console.log('done. 输出到', DEST);
})();
