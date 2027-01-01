#!/usr/bin/env node
/* 按剪裁单切真人配音，并把句内结巴长停顿收紧到 0.35s（换气感保留）
   输出 promo/voice-video/voice.wav（48kHz 立体声）*/
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'promo', 'voice-video');
const SRC = 'D:/doooo/2027-01-01 11-13-06.mp3';
const FF = 'D:/doooo/2026-12-14-18-26-42/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe';
const CUT = JSON.parse(fs.readFileSync(path.join(DIR, 'cutlist.json'), 'utf8'));
const OUT = path.join(DIR, 'voice.wav');
const WORK = path.join(DIR, '.voice-parts');
fs.rmSync(WORK, { recursive: true, force: true });
fs.mkdirSync(WORK, { recursive: true });

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function silences(inSec, outSec) {
  const r = spawnSync(FF, ['-hide_banner', '-ss', String(inSec), '-t', String(outSec - inSec),
    '-i', SRC, '-af', 'silencedetect=noise=-38dB:d=0.40', '-f', 'null', '-'], { encoding: 'utf8' });
  const out = [];
  const re = /silence_(start|end):\s*(-?[0-9.]+)/g;
  let m, cur = null;
  while ((m = re.exec(r.stderr))) {
    const t = inSec + parseFloat(m[2]);
    if (m[1] === 'start') cur = t;
    else if (cur !== null) { out.push([cur, t]); cur = null; }
  }
  if (cur !== null) out.push([cur, outSec]);
  return out.map(([a, b]) => [clamp(a, inSec, outSec), clamp(b, inSec, outSec)]);
}

/* 段内切成 [语音片段 + 收紧后的停顿] */
function plan(seg) {
  const sil = silences(seg.in, seg.out);
  const pieces = [];
  let pos = seg.in;
  for (const [a, b] of sil) {
    if (a > pos) pieces.push({ type: 'speech', a: pos, b: a });
    const len = b - a;
    const keep = len <= 0.55 ? len : 0.35;   // 长停顿收紧，短换气保留
    pieces.push({ type: 'pause', a, b, keep, orig: len });
    pos = b;
  }
  if (pos < seg.out - 0.05) pieces.push({ type: 'speech', a: pos, b: seg.out });
  return pieces;
}

(async () => {
  const list = [];
  let idx = 0, totalSpeech = 0, totalPause = 0, trimmed = 0;
  for (const seg of CUT.keep) {
    const pieces = plan(seg);
    for (const p of pieces) {
      idx++;
      const f = path.join(WORK, `p${String(idx).padStart(4, '0')}.wav`);
      const dur = p.type === 'pause' ? p.keep : (p.b - p.a);
      const r = spawnSync(FF, ['-y', '-loglevel', 'error', '-ss', String(p.a),
        '-t', String(Math.max(0.05, p.b - p.a)), '-i', SRC,
        '-af', p.type === 'pause'
          ? `atrim=duration=${dur},afade=t=in:st=0:d=0.03,afade=t=out:st=${(dur - 0.03).toFixed(3)}:d=0.03`
          : 'atrim=duration=' + dur,
        '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', f], { encoding: 'utf8' });
      if (r.status !== 0) throw new Error('切片失败 ' + f + ' ' + (r.stderr || '').slice(-300));
      list.push(f);
      if (p.type === 'pause') { totalPause += p.keep; if (p.orig > 0.55) trimmed += p.orig - p.keep; }
      else totalSpeech += p.b - p.a;
    }
  }
  const lst = path.join(WORK, 'list.txt');
  fs.writeFileSync(lst, list.map(f => "file '" + f.replace(/\\/g, '/') + "'").join('\n'));
  const r = spawnSync(FF, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst,
    '-c:a', 'pcm_s16le', OUT], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('拼接失败 ' + (r.stderr || '').slice(-300));
  console.log(`语音片段 ${idx} 段 | 有效语音 ${totalSpeech.toFixed(1)}s | 停顿 ${totalPause.toFixed(1)}s | 收紧掉 ${trimmed.toFixed(1)}s`);
  console.log('输出', OUT);
  const d = spawnSync(FF, ['-i', OUT], { encoding: 'utf8' });
  console.log((d.stderr.match(/Duration:\s*([0-9:.]+)/) || ['', '?'])[1]);
})();
