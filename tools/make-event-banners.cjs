#!/usr/bin/env node
/* 重做首页活动展示横幅：从右侧插画左缘取色，左侧做横向渐变衔接 + 插画左缘羽化
   消除原来「纯色块 + 硬切线」的拼接感，跟大本钟那张的观感统一
   用法：NODE_PATH=D:/doooo/2026-12-14-18-26-42/node_modules node tools/make-event-banners.cjs */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'promo', '.cover2');
const SALON = path.join(ROOT, 'assets', 'salon');
const FF = 'D:/doooo/2026-12-14-18-26-42/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe';
fs.mkdirSync(OUT, { recursive: true });

const dataUrlOf = f => 'data:image/webp;base64,' + fs.readFileSync(f).toString('base64');

const SPECS = [
  {
    name: 'event-sanlian',
    src: path.join(ROOT, 'assets/events/sanlian.webp'),
    crop: [400, 120, 600, 400],   // 源图右侧插画区域
    dest: [623, 0, 297, 198],
    left: [124, 46, 82],          // 深玫红（文字区底色）
    mid: [225, 126, 168],
    feather: 44
  },
  {
    name: 'event-vote',
    src: path.join(ROOT, 'assets/events/mode-vote.webp'),
    crop: [600, 100, 560, 560],
    dest: [460, -131, 460, 460],
    left: [6, 37, 28],            // 深翡翠绿
    mid: [11, 59, 43],
    feather: 72
  }
];

(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 920, height: 198 } });
    await p.goto('about:blank');
    for (const s of SPECS) {
      const png = path.join(OUT, s.name + '.png');
      const webp = path.join(SALON, s.name + '.webp');
      const dataUrl = await p.evaluate(async cfg => {
        const W = 920, H = 198;
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        const ctx = c.getContext('2d');
        const img = new Image();
        img.src = cfg.src;
        await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
        const [sx, sy, sw, sh] = cfg.crop, [dx, dy, dw, dh] = cfg.dest;
        // 先把插画画到临时画布以便采样左缘颜色
        const t = document.createElement('canvas'); t.width = W; t.height = H;
        const tc = t.getContext('2d');
        tc.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
        const edgeX = Math.max(0, Math.min(W - 1, Math.round(dx + 6)));
        const d = tc.getImageData(edgeX, 40, 1, H - 80).data;
        let r = 0, g = 0, bl = 0, n = 0;
        for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; bl += d[i + 2]; n++; }
        const right = [Math.round(r / n), Math.round(g / n), Math.round(bl / n)];
        const rgb = a => `rgb(${a[0]},${a[1]},${a[2]})`;
        // 横向渐变：深底 → 中色 → 插画左缘取色 → 插画左缘取色
        const grad = ctx.createLinearGradient(0, 0, W, 0);
        grad.addColorStop(0, rgb(cfg.left));
        grad.addColorStop(Math.min(0.55, cfg.dest[0] / W * 0.8), rgb(cfg.mid));
        grad.addColorStop(Math.min(0.92, (cfg.dest[0] + cfg.feather) / W), rgb(right));
        grad.addColorStop(1, rgb(right));
        ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
        // 插画左缘羽化：用离屏画布给插画加横向 alpha 渐变
        const f = document.createElement('canvas'); f.width = W; f.height = H;
        const fc = f.getContext('2d');
        fc.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
        fc.globalCompositeOperation = 'destination-in';
        const mask = fc.createLinearGradient(dx, 0, dx + cfg.feather, 0);
        mask.addColorStop(0, 'rgba(0,0,0,0)');
        mask.addColorStop(1, 'rgba(0,0,0,1)');
        fc.fillStyle = mask; fc.fillRect(dx, 0, W - dx, H);
        ctx.drawImage(f, 0, 0);
        return c.toDataURL('image/png');
      }, { src: dataUrlOf(s.src), crop: s.crop, dest: s.dest, left: s.left, mid: s.mid, feather: s.feather });
      fs.writeFileSync(png, Buffer.from(dataUrl.split(',')[1], 'base64'));
      const r = spawnSync(FF, ['-y', '-loglevel', 'error', '-i', png, '-q:v', '86', webp], { encoding: 'utf8' });
      if (r.status !== 0) throw new Error('转 webp 失败 ' + webp + ' ' + (r.stderr || '').slice(-300));
      console.log('✓', webp);
    }
  } finally { await b.close(); }
})();
