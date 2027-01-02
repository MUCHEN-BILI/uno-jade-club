#!/usr/bin/env node
/* BGM 试听室验证：实时播放（A→B 切换）、频谱有数据、离线渲染统计、下载 WAV
   用法：NODE_PATH=D:/doooo/2026-12-14-18-26-42/node_modules node tools/verify-bgm-lab.cjs */
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const LAB = path.join(ROOT, 'promo', 'bgm-lab', 'index.html');
const OUT = path.join(ROOT, 'promo', '.bgm-test');
const NEW_FF = 'D:/doooo/.ffmpeg-new/ffmpeg-9.1-essentials_build/bin/ffmpeg.exe';
const OLD_FF = 'D:/doooo/2026-12-14-18-26-42/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe';
const FFMPEG = fs.existsSync(NEW_FF) ? NEW_FF : OLD_FF;
const URL = 'file:///' + LAB.replace(/\\/g, '/');

const sleep = ms => new Promise(r => setTimeout(r, ms));

/* 简易频段能量分析（8820 点加窗 FFT，dB 相对总能量） */
function analyzeWav(file) {
  const b = fs.readFileSync(file);
  const sr = b.readUInt32LE(24), ch = b.readUInt16LE(22);
  const frames = (b.length - 44) / (2 * ch);
  const x = new Float32Array(frames);
  for (let i = 0; i < frames; i++) { let s = 0; for (let c = 0; c < ch; c++) s += b.readInt16LE(44 + (i * ch + c) * 2); x[i] = s / (32768 * ch); }
  const N = 8192, half = N / 2, bits = Math.round(Math.log2(N));
  const re = new Float64Array(N), im = new Float64Array(N);
  const rev = new Uint16Array(N);
  for (let i = 0; i < N; i++) { let r = 0; for (let k = 0; k < bits; k++) r = (r << 1) | ((i >> k) & 1); rev[i] = r; }
  const cosT = new Float64Array(half), sinT = new Float64Array(half);
  for (let i = 0; i < half; i++) { cosT[i] = Math.cos(-2 * Math.PI * i / N); sinT[i] = Math.sin(-2 * Math.PI * i / N); }
  const bands = [[20, 80], [80, 200], [200, 500], [500, 1200], [1200, 3000], [3000, 7000], [7000, 16000]];
  const e = new Array(bands.length).fill(0);
  let framesN = 0, cw = 0, csum = 0;
  for (let s = 0; s + N <= frames; s += N) {
    for (let i = 0; i < N; i++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)); re[i] = x[s + i] * w; im[i] = 0; }
    for (let i = 0; i < N; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let len = 2; len <= N; len <<= 1) {
      const step = N / len, h = len / 2;
      for (let i = 0; i < N; i += len) {
        for (let k = 0; k < h; k++) {
          const c = cosT[k * step], sn = sinT[k * step];
          const vr = re[i + k + h] * c - im[i + k + h] * sn;
          const vi = re[i + k + h] * sn + im[i + k + h] * c;
          const ur = re[i + k], ui = im[i + k];
          re[i + k] = ur + vr; im[i + k] = ui + vi;
          re[i + k + h] = ur - vr; im[i + k + h] = ui - vi;
        }
      }
    }
    for (let k = 1; k < half; k++) {
      const f = k * sr / N, p = re[k] * re[k] + im[k] * im[k];
      cw += f * p; csum += p;
      for (let bi = 0; bi < bands.length; bi++) if (f >= bands[bi][0] && f < bands[bi][1]) { e[bi] += p; break; }
    }
    framesN++;
  }
  const tot = e.reduce((a, b2) => a + b2, 0) || 1;
  const out = {};
  bands.forEach((bb, i) => { out[bb[0] + '-' + bb[1]] = +(10 * Math.log10(e[i] / tot + 1e-12)).toFixed(1); });
  return { bands: out, centroidHz: Math.round(cw / (csum || 1)), frames: framesN };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: 'msedge', args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 1240, height: 980 }, deviceScaleFactor: 1.4, acceptDownloads: true });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await page.goto(URL);
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, 'page-idle.png') });

  const report = { live: {}, offline: {}, files: {}, errs };

  /* ---------- 实时播放 A ---------- */
  await page.click('.track[data-id="A"] .play');
  await sleep(3200);
  report.live.A = await page.evaluate(() => {
    const a = window.__BGM_LAB.active;
    const an = a.analyser, buf = new Uint8Array(an.frequencyBinCount);
    an.getByteFrequencyData(buf);
    let sum = 0, mx = 0; for (const v of buf) { sum += v; if (v > mx) mx = v; }
    return { id: a.trackId, state: a.ctx.state, sr: a.ctx.sampleRate, pos: a.pos(), fftAvg: +(sum / buf.length).toFixed(1), fftMax: mx,
      uiBar: document.querySelector('.track[data-id="A"] .bar').textContent,
      playingClass: document.querySelector('.track[data-id="A"]').classList.contains('playing') };
  });
  await page.screenshot({ path: path.join(OUT, 'page-playing-A.png') });

  /* ---------- 切到 B ---------- */
  await page.click('.track[data-id="B"] .play');
  await sleep(3200);
  report.live.B = await page.evaluate(() => {
    const a = window.__BGM_LAB.active;
    const an = a.analyser, buf = new Uint8Array(an.frequencyBinCount);
    an.getByteFrequencyData(buf);
    let sum = 0, mx = 0; for (const v of buf) { sum += v; if (v > mx) mx = v; }
    return { id: a.trackId, state: a.ctx.state, sr: a.ctx.sampleRate, pos: a.pos(), fftAvg: +(sum / buf.length).toFixed(1), fftMax: mx,
      aPlaying: document.querySelector('.track[data-id="A"]').classList.contains('playing'),
      bPlaying: document.querySelector('.track[data-id="B"]').classList.contains('playing'),
      uiBar: document.querySelector('.track[data-id="B"] .bar').textContent };
  });
  await page.screenshot({ path: path.join(OUT, 'page-playing-B.png') });

  /* ---------- 停止 ---------- */
  await page.click('#stopAll');
  await sleep(500);
  report.live.stopped = await page.evaluate(() => ({
    active: !!window.__BGM_LAB.active,
    aPlaying: document.querySelector('.track[data-id="A"]').classList.contains('playing'),
    bPlaying: document.querySelector('.track[data-id="B"]').classList.contains('playing'),
    now: document.getElementById('now').textContent
  }));

  /* ---------- 离线统计（原始混音，未归一化） ---------- */
  for (const id of ['A', 'B']) {
    report.offline[id] = await page.evaluate(async (id) => {
      const t0 = performance.now();
      const buf = await BGMLab.renderOffline(id, { loops: 1 });
      const ms = Math.round(performance.now() - t0);
      const st = BGMLab.bufStats(buf);
      return { sec: +(buf.duration).toFixed(2), ms, ...st };
    }, id);
  }

  /* ---------- 分轨电平（各总线的干声 RMS，用来调平衡） ---------- */
  report.stems = await page.evaluate(async () => {
    const out = {};
    for (const id of ['A', 'B']) {
      out[id] = {};
      for (const solo of ['lead', 'harm', 'bass', 'drums', 'perc']) {
        const buf = await BGMLab.renderOffline(id, { loops: 1, bars: 8, solo, tail: 0.4 });
        const st = BGMLab.bufStats(buf);
        out[id][solo] = { rmsDb: st.rmsDb, peakDb: st.peakDb };
      }
    }
    return out;
  });

  /* ---------- 下载 WAV（走页面真实按钮） ---------- */
  for (const id of ['A', 'B']) {
    try {
      const [dl] = await Promise.all([
        page.waitForEvent('download', { timeout: 180000 }),
        page.click(`.track[data-id="${id}"] .dl`)
      ]);
      const file = path.join(OUT, `UNO-BGM-${id}-demo.wav`);
      await dl.saveAs(file);
      report.files[id] = { file, size: fs.statSync(file).size };
    } catch (e) { errs.push('download ' + id + ': ' + e.message); }
  }

  /* ---------- ffmpeg 响度（LUFS） + 转 mp3 + 频段能量 ---------- */
  report.loudness = {};
  report.bands = {};
  for (const id of ['A', 'B']) {
    const f = report.files[id] && report.files[id].file;
    if (!f) continue;
    report.bands[id] = analyzeWav(f);
    if (fs.existsSync(FFMPEG)) {
      const r = spawnSync(FFMPEG, ['-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' });
      const m = /Integrated loudness:\s*\n\s*I:\s*([-\d.]+)\s*LUFS/.exec(r.stderr || '');
      const lra = /Loudness range:\s*\n\s*LRA:\s*([-\d.]+)/.exec(r.stderr || '');
      const tp = /True peak:\s*\n\s*Peak:\s*([-\d.]+)/.exec(r.stderr || '');
      report.loudness[id] = { I: m ? +m[1] : null, LRA: lra ? +lra[1] : null, TP: tp ? +tp[1] : null };
      const mp3 = path.join(OUT, `UNO-BGM-${id}-demo.mp3`);
      spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', f, '-codec:a', 'libmp3lame', '-b:a', '160k', mp3]);
      if (fs.existsSync(mp3)) report.files[id].mp3 = { file: mp3, size: fs.statSync(mp3).size };
    }
  }

  await browser.close();
  console.log(JSON.stringify(report, null, 2));
  if (errs.length) process.exitCode = 2;
})().catch(e => { console.error(e); process.exit(1); });
