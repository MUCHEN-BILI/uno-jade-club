/* ============================================================
   BGM Lab · 纯 Web Audio 合成引擎（零音频文件）
   两版卡牌游戏 BGM：
     A《琥珀晚风》Amber Bossa —— 轻波萨诺瓦 / 沙龙酒馆
     B《茶楼听风》Tea House Breeze —— 东方五声 / 古筝 + 笛
   技术要点（查资料后定的做法）：
     · 尼龙吉他 / 古筝 / 拨弦贝斯：Karplus-Strong 物理建模（预先渲进 AudioBuffer 缓存，带小数延迟校音）
     · 电钢：2-op FM（调制指数包络模拟 Rhodes 音头）
     · 长笛 / 笛子：正弦+三角+泛音叠加，延迟进入的颤音 LFO + 起音滑音 + 带通噪声气声
     · 空间感：程序生成脉冲响应的 Convolver 混响（立体声去相关）
     · 总线：DynamicsCompressor 软压缩 + 高频搁架 + 28Hz 高通
     · 调度：lookahead 定时器（50ms 轮询 / 提前 0.35s 排程），绝对时间对齐 AudioContext 时钟
     · 离线导出：同一套 buildKit，用 OfflineAudioContext 逐小节绝对时间排程后渲染
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BGMLab = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';

/* ---------------- 基础 ---------------- */
const SEMI = { C:0,'C#':1,Db:1,D:2,'D#':3,Eb:3,E:4,F:5,'F#':6,Gb:6,G:7,'G#':8,Ab:8,A:9,'A#':10,Bb:10,B:11 };
function hz(name) {
  const m = /^([A-G][#b]?)(-?\d)$/.exec(name);
  if (!m) throw new Error('bad note: ' + name);
  return 440 * Math.pow(2, (12 * (parseInt(m[2], 10) + 1) + SEMI[m[1]] - 69) / 12);
}
function rnd(a, b) { return a + Math.random() * (b - a); }

function noiseBuffer(ctx, sec) {
  const n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
/* 混响脉冲响应：两声道各自独立噪声，指数衰减 + 一阶低通（不刺耳的开头） */
function impulseResponse(ctx, sec, decay) {
  const sr = ctx.sampleRate, len = Math.floor(sr * sec), b = ctx.createBuffer(2, len, sr);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c); let lp = 0;
    const pre = Math.floor(sr * 0.012);
    for (let i = 0; i < len; i++) {
      const t = i / len, w = Math.random() * 2 - 1;
      lp += 0.52 * (w - lp);
      const env = Math.pow(1 - t, decay);
      d[i] = (i < pre ? i / pre : 1) * env * lp;
    }
  }
  return b;
}

/* ---------------- Karplus-Strong 拨弦物理建模 ---------------- */
const KS_PRESETS = {
  nylon: { dur: 2.6, t60: 2.10, bright: 0.52, damp: 0.44, pick: 0.22 },  // 尼龙弦吉他
  gz:    { dur: 3.0, t60: 3.10, bright: 0.86, damp: 0.30, pick: 0.16 },  // 古筝/钢弦拨片
  bass:  { dur: 1.3, t60: 0.90, bright: 0.32, damp: 0.58, pick: 0.30 }   // 拨弦低音
};
/*
  环路：y[n] = decay * lowpass_s( interpolate(y[n-N-frac]) )
  总环路延迟 = N + frac + s = sr/freq → 音准误差 < 1 音分
  decay 按 T60 换算：每绕一圈衰减 10^(-3/(freq*T60))
*/
function ksBuffer(ctx, freq, p) {
  const sr = ctx.sampleRate, len = Math.max(256, Math.ceil(sr * p.dur));
  const buf = ctx.createBuffer(1, len, sr), out = buf.getChannelData(0);
  const s = p.damp;
  const D = Math.max(2, sr / freq - s);
  const N = Math.floor(D), frac = D - N, L = N + 2;
  const line = new Float32Array(L);
  // 激励：低通噪声（bright 越接近 1 越亮）
  let lp = 0;
  for (let i = 0; i < L; i++) { const w = Math.random() * 2 - 1; lp += p.bright * (w - lp); line[i] = lp; }
  // 拨弦位置梳状滤波（削掉部分谐波，音色更像真琴）
  const pk = Math.max(1, Math.round(L * p.pick * 0.5));
  const src = line.slice();
  for (let i = 0; i < L; i++) line[i] = src[i] - 0.72 * src[(i + pk) % L];
  // 归一化激励能量
  let e = 0; for (let i = 0; i < L; i++) e += line[i] * line[i];
  e = Math.sqrt(e / L) || 1;
  const g = 0.35 / e; for (let i = 0; i < L; i++) line[i] *= g;
  const decay = Math.pow(10, -3 / (freq * p.t60));
  let ptr = 0, prev = 0;
  for (let n = 0; n < len; n++) {
    const a0 = line[ptr], b0 = line[(ptr + 1) % L];
    const dly = a0 + (b0 - a0) * frac;
    const filt = (1 - s) * dly + s * prev; prev = dly;
    const y = decay * filt;
    line[ptr] = y;
    ptr++; if (ptr >= L) ptr = 0;
    out[n] = dly;
  }
  const fade = Math.min(len, Math.floor(sr * 0.03));
  for (let i = 0; i < fade; i++) out[len - 1 - i] *= i / fade;
  return buf;
}

/* ---------------- 音色工厂 ---------------- */
function buildKit(ctx, def, opts) {
  opts = opts || {};
  const pre = def.pre ?? 1;
  const noise = noiseBuffer(ctx, 1.2);
  const rev = def.rev || {};

  /* --- 总线 --- */
  const master = ctx.createGain(); master.gain.value = def.masterVol ?? 0.9;
  const shelf = ctx.createBiquadFilter(); shelf.type = 'highshelf'; shelf.frequency.value = 7000; shelf.gain.value = def.shelf ?? -1.2;
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 28; hp.Q.value = 0.6;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = def.comp?.threshold ?? -12; comp.knee.value = 18; comp.ratio.value = 2.0;
  comp.attack.value = 0.007; comp.release.value = 0.22;
  comp.connect(hp); hp.connect(shelf); shelf.connect(master); master.connect(ctx.destination);

  const bus = {};
  for (const k of ['drums', 'perc', 'bass', 'harm', 'lead']) {
    const g = ctx.createGain(); g.gain.value = (def.levels?.[k] ?? 1) * pre;
    if (opts.solo && opts.solo !== k) g.gain.value = 0;
    g.connect(comp); bus[k] = g;
  }
  const reverb = ctx.createConvolver();
  reverb.buffer = impulseResponse(ctx, rev.dur ?? 2.2, rev.decay ?? 2.6);
  const revOut = ctx.createGain(); revOut.gain.value = (rev.mix ?? 0.9) * pre * (opts.solo ? 0 : 1);
  reverb.connect(revOut); revOut.connect(comp);
  const send = (src, amt) => { if (!amt) return; const g = ctx.createGain(); g.gain.value = amt; src.connect(g); g.connect(reverb); };
  send(bus.lead, rev.lead ?? 0.35);
  send(bus.harm, rev.harm ?? 0.22);
  send(bus.perc, rev.perc ?? 0.2);
  send(bus.drums, rev.drums ?? 0.06);

  /* --- 拨弦（KS 缓存）--- */
  const ksCache = new Map();
  function pluck(style, freq, when, vol, dest, pan) {
    const p = KS_PRESETS[style];
    const key = style + '|' + freq.toFixed(2);
    let buf = ksCache.get(key);
    if (!buf) { buf = ksBuffer(ctx, freq, p); ksCache.set(key, buf); }
    const src = ctx.createBufferSource(); src.buffer = buf;
    src.playbackRate.value = 1 + rnd(-0.0018, 0.0018);
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(g);
    if (pan != null && ctx.createStereoPanner) {
      const pn = ctx.createStereoPanner(); pn.pan.value = pan; g.connect(pn); pn.connect(dest || bus.harm);
    } else g.connect(dest || bus.harm);
    src.start(Math.max(0, when));
    return src;
  }

  /* --- 噪声打击 --- */
  function nhit(dest, t, dur, vol, type, fc, q, att) {
    const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = fc; f.Q.value = q;
    const g = ctx.createGain(); att = att || 0.002;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, att + 0.01));
    src.connect(f); f.connect(g); g.connect(dest);
    src.start(t, Math.random() * 0.6); src.stop(t + dur + 0.05);
  }
  function ping(dest, t, f, dur, vol, type, to, slide) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (to && to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + (slide || 0.1));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.04);
  }

  /* --- 打击乐 --- */
  const kick = (t, vel = 1) => {
    ping(bus.drums, t, 118, 0.26, 0.42 * vel, 'sine', 44, 0.11);
    nhit(bus.drums, t, 0.014, 0.04 * vel, 'lowpass', 800, 0.7, 0.001);
  };
  const rim = (t, vel = 1) => {
    nhit(bus.drums, t, 0.05, 0.15 * vel, 'bandpass', 1750, 5.5, 0.001);
    ping(bus.drums, t, 760, 0.035, 0.055 * vel, 'triangle');
  };
  const shaker = (t, vel = 1) => nhit(bus.perc, t, 0.075, 0.085 * vel, 'highpass', 6600, 0.7, 0.012);
  const brush = (t, vel = 1) => nhit(bus.perc, t, 0.3, 0.1 * vel, 'bandpass', 2600, 0.7, 0.09);
  const woodblock = (t, vel = 1) => {
    ping(bus.perc, t, 1010, 0.045, 0.13 * vel, 'sine');
    ping(bus.perc, t, 1530, 0.028, 0.055 * vel, 'sine');
    nhit(bus.perc, t, 0.012, 0.05 * vel, 'bandpass', 2900, 2, 0.001);
  };
  const tom = (t, vel = 1) => {
    ping(bus.drums, t, 158, 0.24, 0.36 * vel, 'sine', 92, 0.12);
    nhit(bus.drums, t, 0.05, 0.1 * vel, 'lowpass', 320, 0.8, 0.002);
  };
  const bell = (t, f, vel = 1) => {
    ping(bus.perc, t, f, 1.15, 0.075 * vel, 'sine');
    ping(bus.perc, t, f * 2.71, 0.55, 0.028 * vel, 'sine');
    ping(bus.perc, t, f * 4.95, 0.25, 0.012 * vel, 'sine');
  };

  /* --- 圆润贝斯（A 版）--- */
  function bassRound(t, f, dur, vol) {
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), o3 = ctx.createOscillator();
    o1.type = 'sine'; o2.type = 'triangle'; o3.type = 'sine';
    o1.frequency.setValueAtTime(f * 1.025, t); o1.frequency.exponentialRampToValueAtTime(f, t + 0.04);
    o2.frequency.value = f; o3.frequency.value = f * 2;
    const g2 = ctx.createGain(); g2.gain.value = 0.34;
    const g3 = ctx.createGain(); g3.gain.value = 0.11;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = 0.5;
    const g = ctx.createGain();
    o1.connect(g); o2.connect(g2); g2.connect(g); o3.connect(g3); g3.connect(g);
    g.connect(lp); lp.connect(bus.bass);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(vol * 0.62, t + 0.16);
    const rel = Math.max(t + 0.18, t + dur);
    g.gain.setValueAtTime(vol * 0.6, rel);
    g.gain.exponentialRampToValueAtTime(0.0001, rel + 0.09);
    [o1, o2, o3].forEach(x => { x.start(t); x.stop(rel + 0.13); });
  }

  /* --- FM 电钢 --- */
  function ep(t, f, dur, vol) {
    const car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain();
    car.type = 'sine'; car.frequency.value = f; mod.type = 'sine'; mod.frequency.value = f;
    mg.gain.setValueAtTime(f * 2.1, t);
    mg.gain.exponentialRampToValueAtTime(f * 0.34, t + 0.22);
    mg.gain.exponentialRampToValueAtTime(f * 0.08, t + Math.max(0.5, dur));
    mod.connect(mg); mg.connect(car.frequency);
    const tine = ctx.createOscillator(), tg = ctx.createGain();
    tine.type = 'sine'; tine.frequency.value = f * 2;
    tg.gain.setValueAtTime(vol * 0.28, t); tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(vol * 0.42, t + 0.9);
    const rel = Math.max(t + 0.95, t + dur);
    g.gain.setValueAtTime(vol * 0.4, rel);
    g.gain.exponentialRampToValueAtTime(0.0001, rel + 0.2);
    car.connect(g); tine.connect(tg); tg.connect(g); g.connect(bus.harm);
    [car, mod, tine].forEach(x => { x.start(t); x.stop(rel + 0.26); });
  }

  /* --- 长笛 / 笛子 --- */
  function lead(t, f, dur, vol, o) {
    o = o || {};
    const st = o.style || 'flute';
    const dizi = st === 'dizi';
    const g = ctx.createGain();
    const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = dizi ? 5600 : 4000; flt.Q.value = 0.6;
    flt.connect(g); g.connect(bus.lead);
    const oscs = [];
    const osc = (type, mult, amp) => {
      const x = ctx.createOscillator(); x.type = type; x.frequency.setValueAtTime(f, t);
      const gg = ctx.createGain(); gg.gain.value = amp; x.connect(gg); gg.connect(flt);
      x.start(t); oscs.push(x); return x;
    };
    const a = osc('sine', 1, 1.0);
    const b = osc('triangle', 1, dizi ? 0.30 : 0.20);
    const c = osc('sine', 2, dizi ? 0.16 : 0.14);
    const d = osc('sine', 3, dizi ? 0.05 : 0.055);
    if (dizi) osc('sawtooth', 1, 0.07);
    // 起音滑音
    [a, b].forEach(x => {
      x.frequency.setValueAtTime(f * 0.975, t);
      x.frequency.exponentialRampToValueAtTime(f, t + (dizi ? 0.045 : 0.075));
    });
    // 颤音：延迟进入
    const lfo = ctx.createOscillator(); lfo.frequency.value = dizi ? 5.6 : 4.8;
    const lg = ctx.createGain();
    lg.gain.setValueAtTime(0, t);
    lg.gain.linearRampToValueAtTime(f * (dizi ? 0.011 : 0.0065), t + Math.min(Math.max(dur * 0.6, 0.12), 0.35));
    lfo.connect(lg); oscs.forEach(x => lg.connect(x.frequency));
    lfo.start(t);
    // 气声
    const br = ctx.createBufferSource(); br.buffer = noise; br.loop = true;
    const bf = ctx.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = Math.min(8200, f * 2.4); bf.Q.value = 1.2;
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.0001, t);
    bg.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * 0.14), t + 0.028);
    bg.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(Math.max(dur, 0.08), 0.4));
    br.connect(bf); bf.connect(bg); bg.connect(flt);
    br.start(t, Math.random() * 0.5); br.stop(t + 0.5);
    // 包络
    const att = dizi ? 0.032 : 0.052;
    dur = Math.max(dur, 0.06);
    const peakT = t + att;
    const decT = peakT + Math.min(0.24, Math.max(0.02, dur * 0.3));
    const rel = Math.max(decT + 0.02, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, peakT);
    g.gain.exponentialRampToValueAtTime(vol * 0.8, decT);
    g.gain.setValueAtTime(vol * 0.78, rel);
    g.gain.exponentialRampToValueAtTime(0.0001, rel + 0.16);
    oscs.forEach(x => x.stop(rel + 0.2)); lfo.stop(rel + 0.2);
  }

  return { ctx, master, bus, comp, revIn: reverb, pluck, lead, ep, bassRound, kick, rim, shaker, brush, woodblock, tom, bell, nhit, ping };
}

/* ============================================================
   曲目 A：《琥珀晚风》Amber Bossa —— 96 BPM，C 大调，16 小节 ≈ 40s
   | C6/9 | C6/9 | Am9 | Am9 | Dm9 | Dm9 | G13 | G13 |
   | Em7 | A7b9 | Dm9 | G13 | C6/9 | C7 | Fmaj7 | G13 |
   ============================================================ */
const A_CH = [
  { chord: ['E4','A4','D5'],             bass: [['C2',0,1.5],['G2',2,1.5]] },
  { chord: ['E4','A4','D5'],             bass: [['C2',0,1.2],['G2',2,1.1],['A2',3.5,0.45]] },
  { chord: ['C4','G4','B4','E5'],        bass: [['A2',0,1.5],['E2',2,1.5]] },
  { chord: ['C4','G4','B4','E5'],        bass: [['A2',0,1.2],['E2',2,1.1],['C3',3.5,0.45]] },
  { chord: ['F4','A4','C5','E5'],        bass: [['D2',0,1.5],['A2',2,1.5]] },
  { chord: ['F4','A4','C5','E5'],        bass: [['D2',0,1.2],['A2',2,1.1],['B2',3.5,0.45]] },
  { chord: ['F4','A4','B4','E5'],        bass: [['G2',0,1.5],['D2',2,1.5]] },
  { chord: ['F4','A4','B4','E5'],        bass: [['G2',0,1.2],['D2',2,1.1],['B2',3.5,0.45]] },
  { chord: ['E4','G4','B4','D5'],        bass: [['E2',0,1.5],['B2',2,1.5]] },
  { chord: ['G4','Bb4','C#5','E5'],      bass: [['A2',0,1.5],['E2',2,1.5]] },
  { chord: ['F4','A4','C5','E5'],        bass: [['D2',0,1.5],['A2',2,1.5]] },
  { chord: ['F4','A4','B4','E5'],        bass: [['G2',0,1.2],['D2',2,1.1],['B2',3.5,0.45]] },
  { chord: ['E4','A4','D5'],             bass: [['C2',0,1.5],['G2',2,1.5]] },
  { chord: ['G4','Bb4','C5','E5'],       bass: [['C2',0,1.2],['G2',2,1.1],['Bb2',3.5,0.45]] },
  { chord: ['F4','A4','C5','E5'],        bass: [['F2',0,1.5],['C3',2,1.5]] },
  { chord: ['F4','A4','B4','E5'],        bass: [['G2',0,1.2],['D2',2,1.1],['B2',3.5,0.45]] }
];
const A_MEL = [
  [[0,'E5',1],[1.5,'G5',.5],[2,'A5',1.4],[3.5,'G5',.5]],
  [[0,'E5',1],[1.5,'D5',.5],[2,'C5',1.8]],
  [[0,'C5',1],[1.5,'E5',.5],[2,'G5',.9],[3.5,'E5',.5]],
  [[0,'D5',1],[1.5,'C5',.5],[2,'A4',1.8]],
  [[0,'F5',1],[1.5,'A5',.5],[2,'G5',.9],[3.5,'F5',.5]],
  [[0,'E5',1],[1.5,'D5',.5],[2,'F5',1.8]],
  [[0,'D5',1],[1.5,'F5',.5],[2,'A5',.9],[3.5,'G5',.5]],
  [[0,'E5',1],[1.5,'D5',.5],[2,'B4',1.8]],
  [[0,'B4',1],[1.5,'D5',.5],[2,'E5',.9],[3,'G5',.5],[3.5,'E5',.5]],
  [[0,'E5',1],[1.5,'C#5',.5],[2,'A4',1.2],[3.5,'Bb4',.5]],
  [[0,'D5',1],[1.5,'F5',.5],[2,'E5',.9],[3.5,'D5',.5]],
  [[0,'D5',1],[1.5,'F5',.5],[2,'E5',1.6]],
  [[0,'E5',1],[1.5,'G5',.5],[2,'A5',1.2],[3.5,'G5',.5]],
  [[0,'E5',1],[1.5,'D5',.5],[2,'Bb4',1.4]],
  [[0,'A4',1],[1.5,'C5',.5],[2,'E5',1],[3.5,'F5',.5]],
  [[0,'G5',1],[1.5,'F5',.5],[2,'D5',1],[3.5,'B4',.5]]
];
const A_BELL = { 0: [[0.0,'C6',0.9]], 4: [[0.0,'A5',0.8]], 8: [[0.0,'B5',0.8]], 12: [[0.0,'D6',0.9]], 15: [[2.5,'D6',0.6]] };

/* ============================================================
   曲目 B：《茶楼听风》Tea House Breeze —— 104 BPM，D 宫五声（D E F# A B），16 小节 ≈ 36.9s
   | D | D | Bm | Bm | D | D | A | A | Bm | Bm | A | A | D | D | A | A |
   ============================================================ */
const B_CH = [
  { root: 'D2',  fifth: 'A2',   arp: ['D3','A3','D4','F#4','A4','F#4','D4','A3'],  arp2: ['A3','D4','F#4','A4','B4','A4','F#4','D4'] },
  { root: 'D2',  fifth: 'A2',   arp: ['D3','A3','D4','F#4','A4','F#4','D4','A3'],  arp2: ['A3','D4','F#4','A4','B4','A4','F#4','D4'] },
  { root: 'B2',  fifth: 'F#2',  arp: ['B2','F#3','B3','D4','F#4','D4','B3','F#3'], arp2: ['F#3','B3','D4','F#4','A4','F#4','D4','B3'] },
  { root: 'B2',  fifth: 'F#2',  arp: ['B2','F#3','B3','D4','F#4','D4','B3','F#3'], arp2: ['F#3','B3','D4','F#4','A4','F#4','D4','B3'] },
  { root: 'D2',  fifth: 'A2',   arp: ['D3','A3','D4','F#4','A4','F#4','D4','A3'],  arp2: ['A3','D4','F#4','A4','B4','A4','F#4','D4'] },
  { root: 'D2',  fifth: 'A2',   arp: ['D3','A3','D4','F#4','A4','F#4','D4','A3'],  arp2: ['A3','D4','F#4','A4','B4','A4','F#4','D4'] },
  { root: 'A2',  fifth: 'E2',   arp: ['A2','E3','A3','B3','E4','B3','A3','E3'],    arp2: ['E3','A3','B3','E4','F#4','E4','B3','A3'] },
  { root: 'A2',  fifth: 'E2',   arp: ['A2','E3','A3','B3','E4','B3','A3','E3'],    arp2: ['E3','A3','B3','E4','F#4','E4','B3','A3'] },
  { root: 'B2',  fifth: 'F#2',  arp: ['B2','F#3','B3','D4','F#4','D4','B3','F#3'], arp2: ['F#3','B3','D4','F#4','A4','F#4','D4','B3'] },
  { root: 'B2',  fifth: 'F#2',  arp: ['B2','F#3','B3','D4','F#4','D4','B3','F#3'], arp2: ['F#3','B3','D4','F#4','A4','F#4','D4','B3'] },
  { root: 'A2',  fifth: 'E2',   arp: ['A2','E3','A3','B3','E4','B3','A3','E3'],    arp2: ['E3','A3','B3','E4','F#4','E4','B3','A3'] },
  { root: 'A2',  fifth: 'E2',   arp: ['A2','E3','A3','B3','E4','B3','A3','E3'],    arp2: ['E3','A3','B3','E4','F#4','E4','B3','A3'] },
  { root: 'D2',  fifth: 'A2',   arp: ['D3','A3','D4','F#4','A4','F#4','D4','A3'],  arp2: ['A3','D4','F#4','A4','B4','A4','F#4','D4'] },
  { root: 'D2',  fifth: 'A2',   arp: ['D3','A3','D4','F#4','A4','F#4','D4','A3'],  arp2: ['A3','D4','F#4','A4','B4','A4','F#4','D4'] },
  { root: 'A2',  fifth: 'E2',   arp: ['A2','E3','A3','B3','E4','B3','A3','E3'],    arp2: ['E3','A3','B3','E4','F#4','E4','B3','A3'] },
  { root: 'A2',  fifth: 'E2',   arp: ['A2','E3','A3','B3','E4','B3','A3','E3'],    arp2: ['E3','A3','B3','E4','F#4','E4','B3','A3'] }
];
// [拍, 音名, 拍数, 倚音(可选)]
const B_MEL = [
  [[0,'A5',1.5,'B5'],[1.5,'B5',.5],[2,'A5',1],[3,'F#5',1]],
  [[0,'E5',.5],[0.5,'F#5',.5],[1,'A5',1.5],[2.5,'F#5',.5],[3,'E5',1]],
  [[0,'D5',1.5],[1.5,'E5',.5],[2,'F#5',1],[3,'E5',1]],
  [[0,'D5',1],[1,'B4',1],[2,'D5',1.6]],
  [[0,'A5',1.5,'B5'],[1.5,'B5',.5],[2,'D6',1.5],[3.5,'B5',.5]],
  [[0,'A5',1],[1,'F#5',.5],[1.5,'A5',.5],[2,'E5',1],[3,'F#5',1]],
  [[0,'E5',1.5,'F#5'],[1.5,'F#5',.5],[2,'A5',1],[3,'E5',1]],
  [[0,'E5',1],[1,'D5',1],[2,'E5',1.5]],
  [[0,'F#5',1.5,'A5'],[1.5,'A5',.5],[2,'B5',1],[3,'A5',1]],
  [[0,'F#5',1],[1,'E5',.5],[1.5,'D5',.5],[2,'E5',1],[3,'F#5',1]],
  [[0,'A5',1.5,'B5'],[1.5,'B5',.5],[2,'A5',1],[3,'F#5',1]],
  [[0,'E5',1],[1,'F#5',.5],[1.5,'E5',.5],[2,'D5',1.5]],
  [[0,'D5',1.5],[1.5,'E5',.5],[2,'F#5',1],[3,'A5',1]],
  [[0,'B5',1,'D6'],[1,'A5',1],[2,'F#5',1],[3,'E5',1]],
  [[0,'E5',1.5,'F#5'],[1.5,'F#5',.5],[2,'E5',1],[3,'D5',1]],
  [[0,'E5',1.5],[1.5,'D5',.5],[2,'E5',1],[3,'F#5',1]]
];
const B_P1 = { tom: [0, 1.75, 2.5], wood: [1, 1.5, 3, 3.5] };
const B_P2 = { tom: [0, 0.75, 2.5], wood: [0.5, 1.5, 1.75, 3.5] };

/* ============================================================
   曲目定义
   ============================================================ */
const TRACKS = {
  A: {
    id: 'A', name: '琥珀晚风', en: 'AMBER BOSSA', bpm: 96, key: 'C 大调', bars: 16,
    desc: '轻波萨诺瓦。尼龙吉他切分拨弦垫底，圆贝斯走根音-五度，长笛吹一条松松的主旋律，电钢和钟琴只点一点亮',
    inst: ['尼龙吉他', '长笛', 'FM 电钢', '圆贝斯', '刷镲 / 边击'],
    masterVol: 0.9,
    levels: { drums: 0.88, perc: 2.35, bass: 0.21, harm: 1.85, lead: 0.74 },
    rev: { dur: 2.2, decay: 2.6, mix: 0.9, lead: 0.42, harm: 0.2, perc: 0.25, drums: 0.07 },
    schedule(k, i, t, beat) {
      const at = b => t + b * beat;
      const ch = A_CH[i];
      /* 打击：16 分沙锤 + 轻底鼓 + 2/4 拍边击 + 段落刷镲 */
      for (let s = 0; s < 16; s++) k.shaker(at(s / 4), [0.95, 0.3, 0.66, 0.34][s % 4]);
      k.kick(at(0), 0.85); k.kick(at(2), 0.6);
      if (i % 2 === 1 || i >= 8) { k.rim(at(1), 0.8); k.rim(at(3), 0.7); }
      if (i % 4 === 0) k.brush(at(0), 0.6);
      /* 尼龙吉他 comping：1、2&、4&（每 4 小节最后一下加一个 3&） */
      const hits = (i % 4 === 3) ? [0, 1.5, 2.5, 3.5] : [0, 1.5, 3.5];
      const vels = [0.95, 0.62, 0.5, 0.42];
      hits.forEach((b, hi) => {
        ch.chord.forEach((n, ni) => k.pluck('nylon', hz(n), at(b) + ni * 0.013 + rnd(0, 0.006), 0.15 * vels[hi] * (1 - ni * 0.05), k.bus.harm, -0.22));
      });
      /* 贝斯：根音-五度 + 小节末经过音 */
      ch.bass.forEach(([n, b, d]) => k.bassRound(at(b), hz(n), d * beat, 0.36));
      /* 电钢轻垫（第 5 小节起进） */
      if (i >= 4) ch.chord.forEach((n, ni) => k.ep(at(0) + ni * 0.01, hz(n), 1.6 * beat, 0.05));
      /* 主旋律 */
      (A_MEL[i] || []).forEach(([b, n, d]) => k.lead(at(b), hz(n), d * beat, 0.125, { style: 'flute' }));
      /* 钟琴点缀 */
      (A_BELL[i] || []).forEach(([b, n, v]) => k.bell(at(b), hz(n), v));
    }
  },
  B: {
    id: 'B', name: '茶楼听风', en: 'TEA HOUSE BREEZE', bpm: 104, key: 'D 宫五声', bars: 16,
    desc: '东方五声小调子。古筝琶音打底加两句花指，笛子带倚音吹主旋律，木鱼、堂鼓、碰铃推着走，整体是茶楼里轻快不吵的那种味道',
    inst: ['古筝（KS 拨弦）', '笛子', '拨弦贝斯', '堂鼓', '木鱼 / 碰铃 / 沙锤'],
    masterVol: 0.9,
    levels: { drums: 0.82, perc: 1.88, bass: 1.42, harm: 7.5, lead: 0.75 },
    rev: { dur: 2.4, decay: 2.4, mix: 0.95, lead: 0.45, harm: 0.26, perc: 0.2, drums: 0.08 },
    schedule(k, i, t, beat) {
      const at = b => t + b * beat;
      const ch = B_CH[i];
      const even = i % 2 === 0;
      /* 沙锤 16 分（轻） */
      for (let s = 0; s < 16; s++) k.shaker(at(s / 4), [0.8, 0.24, 0.5, 0.26][s % 4]);
      /* 堂鼓 + 木鱼 */
      const pt = even ? B_P1 : B_P2;
      pt.tom.forEach((b, ix) => k.tom(at(b), ix === 0 ? 1.0 : 0.62));
      pt.wood.forEach((b, ix) => k.woodblock(at(b), ix === 0 ? 0.8 : 0.62));
      /* 碰铃：段落头 + 第 16 小节转回处 */
      if (i % 4 === 0) k.bell(at(0), hz('A5'), 0.8);
      if (i === 15) k.bell(at(2.5), hz('E6'), 0.55);
      /* 古筝琶音（8 个八分） */
      const arp = even ? ch.arp : ch.arp2;
      const av = [0.92, 0.55, 0.66, 0.52, 0.88, 0.52, 0.58, 0.46];
      arp.forEach((n, ix) => {
        if (!even && ix === 7) return;              // 偶数小节（arp2）收尾留白
        k.pluck('gz', hz(n), at(ix * 0.5) + rnd(0, 0.008), 0.115 * av[ix], k.bus.harm, ix % 2 ? 0.18 : -0.18);
      });
      /* 花指（刮奏）：第 8 小节 & 第 16 小节末 */
      if (i === 7) ['B3','D4','E4','F#4','A4','B4'].forEach((n, ix) => k.pluck('gz', hz(n), at(3.1 + ix * 0.1), 0.05 + ix * 0.006, k.bus.harm, 0.12));
      if (i === 15) ['D4','E4','F#4','A4','B4','D5','E5','F#5','A5'].forEach((n, ix) => k.pluck('gz', hz(n), at(3.0 + ix * 0.09), 0.05 + ix * 0.007, k.bus.harm, 0.12));
      /* 拨弦贝斯 */
      const bpat = [[0, 'root', 0.78, 0.95], [1.5, 'root', 0.3, 0.62], [2.5, 'fifth', 0.62, 0.85], [3.5, 'root', 0.34, 0.6]];
      bpat.forEach(([b, which, d, v]) => k.pluck('bass', hz(which === 'root' ? ch.root : ch.fifth), at(b), 0.42 * v, k.bus.bass, 0));
      /* 笛子主旋律 */
      (B_MEL[i] || []).forEach(([b, n, d, grace]) => {
        if (grace) k.lead(Math.max(0.001, at(b) - 0.085), hz(grace), 0.085, 0.07, { style: 'dizi' });
        k.lead(at(b), hz(n), d * beat, 0.12, { style: 'dizi' });
      });
    }
  }
};

/* ============================================================
   实时播放器
   ============================================================ */
const LOOKAHEAD = 0.35, TICK_MS = 50;

function playTrack(trackId, opts) {
  opts = opts || {};
  const def = TRACKS[trackId];
  if (!def) throw new Error('unknown track ' + trackId);
  const AC = (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext));
  const ctx = new AC();
  if (ctx.state === 'suspended') ctx.resume();
  const kit = buildKit(ctx, def);
  const beat = 60 / def.bpm, barLen = beat * 4, loopLen = barLen * def.bars;
  const gain = kit.master.gain;
  const volRatio = opts.volume ?? 1;
  const now = ctx.currentTime;
  gain.cancelScheduledValues(now);
  gain.setValueAtTime(0.0001, now);
  gain.linearRampToValueAtTime((def.masterVol ?? 0.9) * volRatio, now + 0.35);

  let bar = 0, nextT = now + 0.18, stopped = false;
  const firstT = nextT;
  const analyser = ctx.createAnalyser(); analyser.fftSize = 512; analyser.smoothingTimeConstant = 0.82;
  kit.master.connect(analyser);

  function tick() {
    if (stopped) return;
    const t = ctx.currentTime;
    if (nextT < t - 0.05) nextT = t + 0.05;          // 卡顿兜底，避免一次补一串
    while (nextT < t + LOOKAHEAD) {
      def.schedule(kit, bar, nextT, beat);
      bar = (bar + 1) % def.bars;
      nextT += barLen;
    }
  }
  tick();
  const timer = setInterval(tick, TICK_MS);

  return {
    trackId, ctx, analyser, def, beat, barLen, loopLen,
    startWall: (typeof performance !== 'undefined' ? performance.now() : Date.now()),
    duration: loopLen,
    pos() {
      const e = ctx.currentTime - firstT;
      const lp = ((e % loopLen) + loopLen) % loopLen;
      return { loopPos: lp, bar: Math.floor(lp / barLen), elapsed: e };
    },
    setVolume(v) {
      try {
        const t = ctx.currentTime, g = kit.master.gain;
        g.cancelScheduledValues(t);
        g.setTargetAtTime(Math.max(0.0001, (def.masterVol ?? 0.9) * v), t, 0.03);
      } catch (e) {}
    },
    stop(fade) {
      if (stopped) return;
      stopped = true; clearInterval(timer);
      const t = ctx.currentTime, f = fade ?? 0.28;
      try {
        gain.cancelScheduledValues(t);
        gain.setValueAtTime(Math.max(0.0001, gain.value), t);
        gain.linearRampToValueAtTime(0.0001, t + f);
      } catch (e) {}
      setTimeout(() => { try { ctx.close(); } catch (e) {} }, (f + 0.15) * 1000);
    }
  };
}

/* ============================================================
   离线渲染（试听页下载 WAV / 验证用）
   ============================================================ */
function toWav(buf, opts) {
  opts = opts || {};
  const chs = buf.numberOfChannels, len = buf.length, sr = buf.sampleRate;
  // 峰值归一化
  let peak = 0;
  for (let c = 0; c < chs; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) { const v = Math.abs(d[i]); if (v > peak) peak = v; } }
  const target = opts.peak ?? 0.89;
  const scale = peak > 0 ? target / peak : 1;
  const bytes = 44 + len * chs * 2;
  const ab = new ArrayBuffer(bytes), dv = new DataView(ab);
  const ws = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, 'RIFF'); dv.setUint32(4, bytes - 8, true); ws(8, 'WAVE'); ws(12, 'fmt ');
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, chs, true);
  dv.setUint32(24, sr, true); dv.setUint32(28, sr * chs * 2, true); dv.setUint16(32, chs * 2, true); dv.setUint16(34, 16, true);
  ws(36, 'data'); dv.setUint32(40, len * chs * 2, true);
  const data = []; for (let c = 0; c < chs; c++) data.push(buf.getChannelData(c));
  let o = 44;
  for (let i = 0; i < len; i++) for (let c = 0; c < chs; c++) {
    let v = Math.max(-1, Math.min(1, data[c][i] * scale));
    dv.setInt16(o, v < 0 ? v * 32768 : v * 32767, true); o += 2;
  }
  return ab;
}
async function renderOffline(trackId, opts) {
  opts = opts || {};
  const def = TRACKS[trackId];
  if (!def) throw new Error('unknown track ' + trackId);
  const beat = 60 / def.bpm, barLen = beat * 4, loopLen = barLen * def.bars;
  const loops = opts.loops || 1, sr = opts.sampleRate || 44100;
  const bars = opts.bars || def.bars, from = opts.from || 0;
  const segLen = barLen * bars;
  const lead = 0.08, tail = opts.tail ?? (bars < def.bars ? 0.6 : (loops === 1 ? 1.6 : 0.05));
  const total = lead + segLen * loops + tail;
  const OAC = (typeof window !== 'undefined' && (window.OfflineAudioContext || window.webkitOfflineAudioContext));
  const ctx = new OAC(2, Math.ceil(total * sr), sr);
  const kit = buildKit(ctx, def, { solo: opts.solo });
  for (let l = 0; l < loops; l++)
    for (let b = 0; b < bars; b++)
      def.schedule(kit, (from + b) % def.bars, lead + l * segLen + b * barLen, beat);
  const g = kit.master.gain;
  g.setValueAtTime(def.masterVol ?? 0.9, Math.max(0, total - 0.45));
  g.linearRampToValueAtTime(0.0001, total - 0.02);
  const buf = await ctx.startRendering();
  return buf;
}
/* 统计：峰值 / RMS / 分段 RMS（dBFS） */
function bufStats(buf) {
  const chs = buf.numberOfChannels, len = buf.length;
  const data = []; for (let c = 0; c < chs; c++) data.push(buf.getChannelData(c));
  let peak = 0, sum = 0, n = 0;
  for (let c = 0; c < chs; c++) { const d = data[c]; for (let i = 0; i < len; i++) { const v = d[i]; const a = Math.abs(v); if (a > peak) peak = a; sum += v * v; n++; } }
  const rms = Math.sqrt(sum / n);
  const db = x => 20 * Math.log10(Math.max(1e-9, x));
  // 每 2 秒窗口 RMS，看动态是否忽大忽小
  const segs = [], win = Math.floor(buf.sampleRate * 2);
  for (let s = 0; s + win <= len; s += win) {
    let ss = 0, nn = 0;
    for (let c = 0; c < chs; c++) { const d = data[c]; for (let i = s; i < s + win; i++) { ss += d[i] * d[i]; nn++; } }
    segs.push(+db(Math.sqrt(ss / nn)).toFixed(1));
  }
  return { peak: +peak.toFixed(4), peakDb: +db(peak).toFixed(2), rms: +rms.toFixed(4), rmsDb: +db(rms).toFixed(2), segs };
}

return { TRACKS, buildKit, playTrack, renderOffline, toWav, bufStats, hz };
});
