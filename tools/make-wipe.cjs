#!/usr/bin/env node
/* 金色扫线过渡：Canvas 逐帧硬切绘制（扫过处=new，未扫处=old，零混色残影）
   三段拼接：旧版静止 hold 秒 → 扫线 sweep 秒 → 新版静止 tail 秒 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { chromium } = require('playwright-core');
const W = 1920, H = 1080, FPS = 60;
const FF = 'D:/doooo/2026-12-14-18-26-42/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe';
const ROOT = path.resolve(__dirname, '..');
const TMP = path.join(ROOT, 'promo', '.update', 'wipeframes');

const dataUrl = f => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
function run(args) {
  const r = spawnSync(FF, args, { encoding:'utf8' });
  if (r.status !== 0) throw new Error('ffmpeg 失败: ' + (r.stderr||'').slice(-800));
}

async function makeWipe({ oldImg, newImg, hold, sweep, dur, out, label }) {
  hold = Math.max(0.25, hold || 0.8);
  sweep = Math.max(0.5, sweep || 1.6);
  const tail = Math.max(0.2, dur - hold - sweep);
  const realSweep = Math.min(sweep, Math.max(0.5, dur - hold - 0.2));
  const frameDir = path.join(TMP, label);
  fs.mkdirSync(frameDir, { recursive:true });

  const b = await chromium.launch({ channel:'msedge', headless:true });
  const p = await b.newPage({ viewport:{width:W,height:H} });
  await p.goto('about:blank');
  await p.evaluate(async ([a, b2]) => {
    const load = src => new Promise((res, rej) => {
      const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src;
    });
    const [oldI, newI] = await Promise.all([load(a), load(b2)]);
    const c = document.createElement('canvas'); c.width = 1920; c.height = 1080;
    const ctx = c.getContext('2d');
    window.__drawFrame = x => {
      ctx.clearRect(0,0,1920,1080);
      ctx.drawImage(oldI,0,0,1920,1080);
      if (x > 0) {
        ctx.save(); ctx.beginPath(); ctx.rect(0,0,x,1080); ctx.clip();
        ctx.drawImage(newI,0,0,1920,1080); ctx.restore();
      }
      if (x > 0 && x < 1920) {
        const g = ctx.createLinearGradient(x-32,0,x+6,0);
        g.addColorStop(0,'rgba(212,175,55,0)');
        g.addColorStop(0.72,'rgba(212,175,55,0.55)');
        g.addColorStop(1,'rgba(255,240,184,1)');
        ctx.fillStyle = g; ctx.fillRect(x-32,0,38,1080);
        ctx.fillStyle = '#FFF0B8'; ctx.fillRect(x-3,0,4,1080);
      }
      return c.toDataURL('image/png').split(',')[1];
    };
  }, [dataUrl(oldImg), dataUrl(newImg)]);

  const N = Math.max(1, Math.round(realSweep * FPS));
  for (let i = 0; i < N; i++) {
    const x = Math.round(W * (i + 1) / N);
    const data = await p.evaluate(xx => window.__drawFrame(xx), x);
    fs.writeFileSync(path.join(frameDir, `f${String(i).padStart(5,'0')}.png`), Buffer.from(data,'base64'));
  }
  await b.close();

  const segA = path.join(frameDir, 'segA.mp4');
  const segB = path.join(frameDir, 'segB.mp4');
  const segC = path.join(frameDir, 'segC.mp4');
  const enc = ['-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-r',String(FPS)];
  run(['-y','-loglevel','error','-loop','1','-t',hold.toFixed(3),'-i',oldImg,...enc,segA]);
  run(['-y','-loglevel','error','-framerate',String(FPS),'-i',path.join(frameDir,'f%05d.png'),
    '-frames:v',String(N),...enc,segB]);
  run(['-y','-loglevel','error','-loop','1','-t',tail.toFixed(3),'-i',newImg,...enc,segC]);
  const list = path.join(frameDir, 'list.txt');
  fs.writeFileSync(list, [segA,segB,segC].map(f => `file '${f.replace(/\\/g,'/')}'`).join('\n') + '\n');
  run(['-y','-loglevel','error','-f','concat','-safe','0','-i',list,'-c','copy',out]);
  console.log(`  ✓ wipe ${label}: hold ${hold.toFixed(2)}s + sweep ${realSweep.toFixed(2)}s + tail ${tail.toFixed(2)}s`);
}

if (require.main === module) {
  (async () => {
    const out = path.join(ROOT, 'promo', '.update', 'clips', 'wipe-demo.mp4');
    await makeWipe({
      oldImg: path.join(ROOT,'promo','.update','shots','old-hall.png'),
      newImg: path.join(ROOT,'promo','.update','shots','new-hall.png'),
      hold: 1.0, sweep: 2.0, dur: 7.24, out, label: 'demo'
    });
  })().catch(e => { console.error('✗', e.message); process.exit(1); });
}
module.exports = { makeWipe };
