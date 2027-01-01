const { spawnSync } = require('child_process');
const fs = require('fs');
const FF = 'D:/doooo/2026-12-14-18-26-42/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe';
function pd(f) {
  const r = spawnSync(FF, ['-i', f], { encoding: 'utf8' });
  const m = (r.stderr || '').match(/Duration:\s*(\d+):(\d+):([\d.]+)/);
  return m ? (+m[1]) * 3600 + (+m[2]) * 60 + parseFloat(m[3]) : 0;
}
const src = fs.readFileSync('tools/make-voice-video.cjs', 'utf8');
const lines = [...src.matchAll(/t0:\s*([\d.]+),\s*t1:\s*([\d.]+),/g)].map(m => ({ t0: +m[1], t1: +m[2] }));
let sum = 0; const bad = [];
lines.forEach((l, i) => {
  const f = 'promo/voice-video/clips/c' + String(i).padStart(3, '0') + '.mp4';
  const d = pd(f); sum += d;
  const exp = l.t1 - l.t0;
  if (Math.abs(d - exp) > 0.12) bad.push(i + ' exp=' + exp.toFixed(2) + ' got=' + (d ? d.toFixed(2) : 'FAIL'));
});
console.log('clip 总时长', sum.toFixed(2), '期望', (lines[lines.length - 1].t1 - lines[0].t0).toFixed(2));
console.log('异常段:', bad.length ? bad.join(' | ') : '无');
