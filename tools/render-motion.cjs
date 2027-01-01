#!/usr/bin/env node
/* 通用动态镜头渲染器：Canvas 逐帧 Ken Burns 推拉/平移 + 小窗错峰入场 + 翡翠底（零黑帧）
   复用单个浏览器实例，输出 jpg 帧序列再用 ffmpeg 编码为 60fps mp4 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { chromium } = require('playwright-core');
const W = 1920, H = 1080, FPS = 30;
const FF = 'D:/doooo/2026-12-14-18-26-42/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe';

const jpgUrl = f => 'data:image/jpeg;base64,' + fs.readFileSync(f).toString('base64');
function run(args) {
  const r = spawnSync(FF, args, { encoding:'utf8' });
  if (r.status !== 0) throw new Error('ffmpeg 失败: ' + (r.stderr||'').slice(-800));
}

async function createRenderer() {
  const b = await chromium.launch({ channel:'msedge', headless:true });
  const p = await b.newPage({ viewport:{width:W,height:H} });
  await p.goto('about:blank');
  await p.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 1920; c.height = 1080;
    window.__c = c; window.__ctx = c.getContext('2d');
    window.__load = srcs => Promise.all(srcs.map(src => new Promise((res, rej) => {
      const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src;
    }))).then(imgs => { window.__imgs = imgs; return imgs.length; });

    function cover(img, x, y, w, h, z, px, py) {
      const ir = img.width / img.height, br = w / h;
      let dw, dh;
      if (ir > br) { dh = h * z; dw = dh * ir; } else { dw = w * z; dh = dw / ir; }
      const dx = x + (w - dw)/2 + px * w, dy = y + (h - dh)/2 + py * h;
      window.__ctx.drawImage(img, dx, dy, dw, dh);
    }
    window.__draw = (cfg, t) => {
      const ctx = window.__ctx, imgs = window.__imgs, u = Math.min(1, Math.max(0, t / cfg.dur));
      // 翡翠渐变底，绝不用纯黑
      const g = ctx.createLinearGradient(0,0,1920,1080);
      g.addColorStop(0,'#0E3428'); g.addColorStop(0.5,'#0A241C'); g.addColorStop(1,'#0D2F24');
      ctx.fillStyle = g; ctx.fillRect(0,0,1920,1080);
      // 极淡的装饰光晕（缓慢移动）
      const gg = ctx.createRadialGradient(960 + Math.sin(u*3)*160, 540, 80, 960, 540, 900);
      gg.addColorStop(0,'rgba(212,175,55,0.08)'); gg.addColorStop(1,'rgba(212,175,55,0)');
      ctx.fillStyle = gg; ctx.fillRect(0,0,1920,1080);

      const ease = u*u*(3-2*u); // smoothstep
      const dir = cfg.dir ? 1 : -1;
      const z = cfg.dir ? 1 + 0.075*ease : 1.075 - 0.075*ease;
      const pan = (ease - 0.5) * 0.022 * dir;

      if (cfg.mode === 'single') {
        ctx.save(); ctx.beginPath(); ctx.rect(0,0,1920,1080); ctx.clip();
        cover(imgs[0], 0,0,1920,1080, z, pan, pan*0.35);
        ctx.restore();
      } else if (cfg.mode === 'square') {
        const s = 860, x0 = (1920-s)/2, y0 = (1080-s)/2;
        ctx.fillStyle = 'rgba(212,175,55,0.08)';
        ctx.fillRect(x0 - 20, y0 - 20, s + 40, s + 40);
        ctx.strokeStyle = 'rgba(212,175,55,0.65)'; ctx.lineWidth = 3;
        ctx.strokeRect(x0 - 20, y0 - 20, s + 40, s + 40);
        ctx.save(); ctx.beginPath(); ctx.rect(x0,y0,s,s); ctx.clip();
        if (cfg.fixBlack) { ctx.fillStyle = '#F2E8D0'; ctx.fillRect(x0,y0,s,s); }
        cover(imgs[0], x0,y0,s,s, z, pan, pan);
        ctx.restore();
        if (cfg.fixBlack) {
          const d = ctx.getImageData(x0,y0,s,s);
          for (let k=0;k<d.data.length;k+=4) {
            if (d.data[k]<14 && d.data[k+1]<14 && d.data[k+2]<14) {
              d.data[k]=14; d.data[k+1]=52; d.data[k+2]=40;
            }
          }
          ctx.putImageData(d, x0, y0);
        }
      } else if (cfg.mode === 'duo' || cfg.mode === 'duoband') {
        const FW=864, FH=486, boxes=[[48,215],[1008,215]];
        imgs.slice(0,2).forEach((im,j) => {
          const [x,y]=boxes[j];
          const stagger = Math.min(1, Math.max(0, (u - j*0.05) / 0.28));
          const ez = 0.7 + 0.3*(stagger*stagger*(3-2*stagger));
          ctx.save(); ctx.globalAlpha = ez;
          ctx.translate(x+FW/2, y+FH/2); ctx.scale(0.97+0.03*ez, 0.97+0.03*ez); ctx.translate(-(x+FW/2), -(y+FH/2));
          ctx.beginPath(); ctx.rect(x,y,FW,FH); ctx.clip();
          cover(im, x,y,FW,FH, z, pan*(j? -1:1), pan*0.25);
          ctx.restore();
          ctx.strokeStyle='rgba(212,175,55,0.85)'; ctx.lineWidth=2;
          ctx.strokeRect(x-2,y-2,FW+4,FH+4);
        });
      } else if (cfg.mode === 'gallery3') {
        const GW=576, GH=324, GX=[60,672,1284], GY=275;
        imgs.slice(0,3).forEach((im,j) => {
          const x=GX[j], y=GY;
          const stagger = Math.min(1, Math.max(0, (u - j*0.06) / 0.32));
          const ez = 0.7 + 0.3*(stagger*stagger*(3-2*stagger));
          ctx.save(); ctx.globalAlpha = ez;
          const dy = (1-ez)*18;
          ctx.beginPath(); ctx.rect(x,y+dy,GW,GH); ctx.clip();
          cover(im, x,y+dy,GW,GH, z, pan*(j%2? -1:1), pan*0.2);
          ctx.restore();
          ctx.strokeStyle='rgba(212,175,55,0.85)'; ctx.lineWidth=2;
          ctx.strokeRect(x-2,y-2,GW+4,GH+4);
        });
      }
      return c.toDataURL('image/jpeg', 0.93).split(',')[1];
    };
  });

  const dirName = path.join(__dirname, '..', 'promo', '.update', 'clips', 'frames-live');
  fs.mkdirSync(dirName, { recursive:true });
  async function render({ mode, imgs, dur, dir, fixBlack, out, label }) {
    await p.evaluate(srcs => window.__load(srcs), imgs.map(jpgUrl));
    const N = Math.max(6, Math.round(dur * FPS));
    for (let i = 0; i < N; i++) {
      const data = await p.evaluate(({cfg,t}) => window.__draw(cfg,t), { cfg:{ mode, dur, dir:dir!==false, fixBlack:!!fixBlack }, t:i/FPS });
      fs.writeFileSync(path.join(dirName, `f${String(i).padStart(5,'0')}.jpg`), Buffer.from(data,'base64'));
    }
    // 输入侧按 N/FPS 秒限帧，再倍帧到 60fps；不要用 -frames:v N（会按输出帧数截断成一半时长）
    run(['-y','-loglevel','error','-framerate',String(FPS),'-t',(N/FPS).toFixed(3),'-i',path.join(dirName,'f%05d.jpg'),
      '-r','60','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p',out]);
  }
  return { render, close: () => b.close() };
}
module.exports = { createRenderer };
