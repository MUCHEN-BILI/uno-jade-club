#!/usr/bin/env node
/* 真人配音更新视频合成：逐句分镜（词级时间轴）+ 金线扫线转场 + ASS 关键词语义色（零句号）
   输入：promo/.voice2/clean/*.mp4 + promo/voice-video/voice.wav
   输出：promo/voice-video/uno-jade-voice-update.mp4
   用法：NODE_PATH=... node tools/make-voice-video.cjs [--fast] */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { makeWipe } = require('./make-wipe.cjs');
const ROOT = path.resolve(__dirname, '..');
const REEL = path.join(ROOT, 'promo', '.voice2', 'clean');
const DIR = path.join(ROOT, 'promo', 'voice-video');
const CLIPS = path.join(DIR, 'clips');
const VOICE = path.join(DIR, 'voice.wav');
const FF = 'D:/doooo/2026-12-14-18-26-42/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe';
const FAST = process.argv.includes('--fast');
const fps = 60, crf = FAST ? 24 : 19, preset = FAST ? 'veryfast' : 'medium';
fs.rmSync(CLIPS, { recursive: true, force: true });
fs.mkdirSync(CLIPS, { recursive: true });

function probeDur(f) {
  const r = spawnSync(FF, ['-i', f], { encoding: 'utf8' });
  const m = (r.stderr || '').match(/Duration:\s*(\d+):(\d+):([\d.]+)/);
  if (!m) return 0;
  return (+m[1]) * 3600 + (+m[2]) * 60 + parseFloat(m[3]);
}
function run(args, cwd) {
  const r = spawnSync(FF, args, { encoding: 'utf8', cwd });
  if (r.status !== 0) throw new Error('ffmpeg 失败: ' + (r.stderr || '').slice(-800));
}
function frameGrab(reel, at, out) {
  run(['-y', '-loglevel', 'error', '-ss', String(at), '-i', reel, '-frames:v', '1', out]);
}

/* —— 逐句分镜表：t0/t1 为配音时间轴（秒）；src=reel 名或 WIPE_N；inSec=素材入点 —— */
const LINES = [
  { t0: 0.02, t1: 2.21, text: '前几天评论区有很多人问我', src: 'v-hall', in: 0.5 },
  { t0: 2.21, t1: 6.29, text: '这游戏还有没有别的模式啊，觉得经典模式玩腻了', src: 'v-hall', in: 2.8 },
  { t0: 6.29, t1: 8.30, text: '想玩一玩别的模式', src: 'v-hall', in: 7.0 },
  { t0: 8.30, t1: 13.63, text: '于是我真去翻了一圈那些 UNO 曾经出过的稀奇古怪的玩法', src: 'v-vote-list', in: 0.8 },
  { t0: 13.63, t1: 16.81, text: '但是看着看着我就在想了', src: 'v-vote-detail', in: 0.4 },
  { t0: 16.97, t1: 19.42, text: '我一个人的精力始终是有限的', src: 'v-vote-detail', in: 3.7 },
  { t0: 19.55, t1: 22.21, text: '而且我也不能保证全部都能做完', src: 'v-vote-detail', in: 6.2 },
  { t0: 22.55, t1: 24.65, text: '所以我做了一个大胆的决定', src: 'v-vote-custom', in: 0.6 },
  { t0: 24.65, t1: 27.73, text: '那就是下个模式，你们说了算', src: 'v-vote-list', in: 6.5 },
  { t0: 28.13, t1: 30.61, text: '好了，让我们进入正题', src: 'WIPE1' },
  { t0: 30.65, t1: 35.03, text: '首先在这里祝贺一下我的游戏突破了 2000次游玩了', src: 'v-stat', in: 0.6 },
  { t0: 35.03, t1: 38.05, text: '日活最高那天足足有 240人', src: 'v-stat', in: 5.2 },
  { t0: 38.27, t1: 40.57, text: '说实话我是真的没想到', src: 'v-table-play', in: 25.5 },
  { t0: 41.03, t1: 41.90, text: '感谢', src: 'v-table-play', in: 28.0 },
  { t0: 41.90, t1: 46.20, text: '先给那些不知道的观众们讲一下这是什么', src: 'v-table-play', in: 2.5 },
  { t0: 46.20, t1: 48.91, text: '这是一个能在 B站点开就能玩的 UNO', src: 'v-table-play', in: 7.0 },
  { t0: 49.07, t1: 50.55, text: '随时随地都能玩', src: 'v-table-play', in: 10.0 },
  { t0: 50.55, t1: 51.71, text: '回到更新', src: 'WIPE2' },
  { t0: 51.83, t1: 55.43, text: '我这次的更新也是带着满满的诚意来的', src: 'v-hall', in: 9.2 },
  { t0: 55.43, t1: 59.18, text: '我一下子往里塞了三样东西，每一样都挺实用的', src: 'v-more', in: 0.4 },
  { t0: 59.84, t1: 63.01, text: '首先给各位带来的是一个全新的活动', src: 'v-events', in: 0.4 },
  { t0: 63.11, t1: 65.41, text: '下一个模式，你说了算', src: 'v-vote-tasks', in: 0.3 },
  { t0: 65.75, t1: 68.77, text: '这是一个全服务器公投的活动', src: 'v-vote-tasks', in: 3.0 },
  { t0: 69.05, t1: 71.71, text: '可以在里面投票，你想要的模式', src: 'v-vote-list', in: 10.0 },
  { t0: 72.11, t1: 75.43, text: '我在里面预先挑了 16个模式或村规', src: 'v-vote-list', in: 12.8 },
  { t0: 76.07, t1: 78.83, text: '如果你觉得没有你想要投票的', src: 'v-vote-custom', in: 4.0 },
  { t0: 78.83, t1: 80.89, text: '你也可以自定义一个模式', src: 'v-vote-custom', in: 7.0 },
  { t0: 80.99, t1: 85.21, text: '可以给大家介绍这出自哪或者这模式玩什么', src: 'v-vote-custom', in: 9.4 },
  { t0: 85.43, t1: 87.49, text: '每个人最多有 5张票', src: 'v-vote-tasks', in: 6.5 },
  { t0: 87.71, t1: 89.30, text: '初始有一张票', src: 'v-vote-tasks', in: 8.8 },
  { t0: 89.30, t1: 94.00, text: '完成四个小任务后能有 5张票', src: 'v-vote-tasks', in: 10.6 },
  { t0: 94.00, t1: 95.60, text: '活动一共持续 5天', src: 'v-vote-list', in: 16.4 },
  { t0: 95.60, t1: 97.87, text: '5天后我就会公布结果', src: 'v-vote-list', in: 18.2 },
  { t0: 97.91, t1: 100.01, text: '到时候可以期待一下，嘿嘿！', src: 'v-vote-list', in: 20.7 },
  { t0: 100.01, t1: 102.17, text: '另外就是本次最大的一个内容', src: 'WIPE3' },
  { t0: 102.17, t1: 104.29, text: '我为其添加了创意工坊', src: 'v-shop-open', in: 0.5 },
  { t0: 104.69, t1: 108.91, text: '你可以在里面使用预设模板进行简易的拼装', src: 'v-shop-edit', in: 0.6 },
  { t0: 108.95, t1: 111.20, text: '造出属于你的模组', src: 'v-shop-edit', in: 5.0 },
  { t0: 111.20, t1: 114.19, text: '而且我们还准备了很多官方的模板库', src: 'v-shop-tpl', in: 0.4 },
  { t0: 114.23, t1: 116.30, text: '可以直接用这个模板', src: 'v-shop-tpl', in: 3.6 },
  { t0: 116.30, t1: 119.12, text: '重头戏就在导入和导出里面', src: 'v-shop-io', in: 0.4 },
  { t0: 119.76, t1: 123.53, text: '你可以自己去生成一个专属模组包', src: 'v-shop-io', in: 3.5 },
  { t0: 123.69, t1: 126.45, text: '可以完全自定义规则或者是内容', src: 'v-shop-io', in: 7.6 },
  { t0: 126.45, t1: 128.20, text: '这听起来很酷对吧？', src: 'v-shop-open', in: 2.9 },
  { t0: 128.20, t1: 129.53, text: '我也是这么觉得的', src: 'v-shop-open', in: 4.8 },
  { t0: 129.63, t1: 132.27, text: '那万一你不会写代码又该怎么办呢？', src: 'v-shop-script', in: 0.5 },
  { t0: 132.27, t1: 138.35, text: '没有关系，导入和导出的界面里有一个能一键复制的 AI提示词', src: 'v-shop-io', in: 10.6 },
  { t0: 138.75, t1: 142.31, text: '把它抛给一个任意你常用的 AI', src: 'v-shop-io', in: 17.3 },
  { t0: 142.59, t1: 144.75, text: '在后面补一句你想要的玩法', src: 'v-shop-io', in: 21.0 },
  { t0: 144.75, t1: 147.60, text: 'AI立马就能输出 JS', src: 'v-mod-table', in: 3.0 },
  { t0: 147.60, t1: 151.19, text: '为普通玩家也留出了创造模组的可能性', src: 'v-mod-table', in: 6.0 },
  { t0: 151.23, t1: 155.01, text: '另外补一嘴，模组的场次是完全在本地运行的', src: 'v-mod-end', in: 0.3 },
  { t0: 155.01, t1: 157.91, text: '不会上传或者提交任何服务器', src: 'v-mod-end', in: 4.4 },
  { t0: 158.25, t1: 162.47, text: '也不会有任何的奖励，所以说大胆的放开手脚去做吧', src: 'v-mod-table', in: 10.0 },
  { t0: 163.23, t1: 165.29, text: '我们还完善了一个小机制', src: 'v-wd4', in: 0.5 },
  { t0: 165.57, t1: 167.95, text: '现在在经典场里你可以质疑上家出的加四了', src: 'v-wd4', in: 2.8 },
  { t0: 167.95, t1: 171.81, text: 'Toy放在简介和评论区置顶里了', src: 'v-hall', in: 13.0 },
  { t0: 171.81, t1: 173.87, text: '想玩的点开链接就能玩', src: 'v-table-play', in: 11.8 },
  { t0: 174.03, t1: 178.50, text: '十分感谢你们，看到这里我是沐晨', src: 'v-table-play', in: 14.2 },
  { t0: 178.50, t1: 180.62, text: '没有你们就没有我更新的动力', src: 'v-table-play', in: 19.0 },
  { t0: 180.84, t1: 184.74, text: '期待再次与你在下个版本的更新速递视频里相遇', src: 'v-table-play', in: 21.5 },
];

/* —— 字幕关键词语义色（ASS 为 BGR） —— */
const HL = { hook: '&H15CCFA&', punch: '&H5E3FF4&', girl: '&HC79EFF&', cta: '&H5EC522&', normal: '&H66D1FF&' };
const KEYWORDS = [
  ['评论区', 'normal'], ['别的模式', 'hook'], ['经典模式玩腻了', 'punch'], ['稀奇古怪的玩法', 'hook'],
  ['精力始终是有限的', 'punch'], ['不能保证全部都能做完', 'punch'], ['大胆的决定', 'hook'], ['你们说了算', 'hook'],
  ['进入正题', 'normal'], ['2000次游玩', 'hook'], ['240人', 'hook'], ['真的没想到', 'punch'], ['感谢', 'cta'],
  ['B站点开就能玩', 'hook'], ['随时随地都能玩', 'normal'], ['带着满满的诚意', 'normal'], ['三样东西', 'hook'],
  ['全新的活动', 'normal'], ['你说了算', 'hook'], ['全服务器公投', 'hook'], ['投票', 'cta'],
  ['16个模式或村规', 'normal'], ['自定义一个模式', 'hook'], ['这出自哪', 'normal'], ['这模式玩什么', 'normal'],
  ['5张票', 'hook'], ['一张票', 'normal'], ['四个小任务', 'hook'], ['持续 5天', 'hook'], ['公布结果', 'hook'],
  ['期待一下', 'cta'], ['最大的一个内容', 'hook'], ['创意工坊', 'hook'], ['预设模板', 'normal'], ['简易的拼装', 'normal'],
  ['属于你的模组', 'hook'], ['官方的模板库', 'normal'], ['专属模组包', 'hook'], ['完全自定义规则', 'hook'],
  ['听起来很酷', 'girl'], ['不会写代码', 'punch'], ['一键复制的 AI提示词', 'hook'], ['任意你常用的 AI', 'normal'],
  ['补一句你想要的玩法', 'normal'], ['输出 JS', 'hook'], ['创造模组的可能性', 'hook'], ['完全在本地运行', 'hook'],
  ['不上传或者提交任何服务器', 'punch'], ['没有任何的奖励', 'punch'], ['放开手脚去做', 'cta'], ['小机制', 'normal'],
  ['质疑上家出的加四', 'hook'], ['简介和评论区置顶', 'cta'], ['点开链接就能玩', 'cta'], ['沐晨', 'normal'],
  ['更新的动力', 'girl'], ['更新速递视频里相遇', 'normal'], ['UNO', 'normal'], ['Toy', 'normal'], ['AI', 'normal'], ['JS', 'hook'],
];

function colorize(text) {
  let out = text, used = [];
  // 长关键词优先，避免被子串抢先
  const ks = KEYWORDS.slice().sort((a, b) => b[0].length - a[0].length);
  for (const [kw, tone] of ks) {
    const idx = out.indexOf(kw);
    if (idx < 0) continue;
    if (used.some(([s, e]) => idx < e && idx + kw.length > s)) continue;
    used.push([idx, idx + kw.length]);
  }
  used.sort((a, b) => a[0] - b[0]);
  let res = '', pos = 0;
  for (const [s, e] of used) {
    // 找对应色调
    let tone = 'normal';
    for (const [kw, t] of ks) { if (kw === text.slice(s, e) || text.slice(s, e).includes(kw)) { tone = t; break; } }
    res += out.slice(pos, s) + '{\\c' + HL[tone] + '}' + out.slice(s, e) + '{\\c}';
    pos = e;
  }
  res += out.slice(pos);
  return res;
}
function wrapText(t) {
  if (t.length <= 17) return t;
  const mid = Math.ceil(t.length / 2);
  for (let off = 0; off < 8; off++) {
    for (const i of [mid + off, mid - off]) {
      if (i > 2 && i < t.length - 2 && /[，、, ]/.test(t[i])) return t.slice(0, i).replace(/[，、,]$/, '') + '\\N' + t.slice(i + 1);
    }
  }
  return t.slice(0, mid) + '\\N' + t.slice(mid);
}
function assTime(s) {
  s = Math.max(0, s);
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
  return `${h}:${String(m).padStart(2, '0')}:${sec.toFixed(2).padStart(5, '0')}`;
}
function buildAss() {
  const head = `[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
ScaledBorderAndShadow: yes
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Def,Noto Sans SC,68,&H00FFFFFF,&H00FFFFFF,&H001C1006,&H96000000,-1,0,0,0,100,100,1,0,1,4,2,2,80,80,58,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
  let ev = '';
  for (const l of LINES) {
    const clean = l.text.replace(/[。．]+$/, '').replace(/，$/, '');
    ev += `Dialogue: 0,${assTime(l.t0)},${assTime(l.t1 + 0.12)},Def,,0,0,0,,${colorize(wrapText(clean))}\n`;
  }
  return head + ev;
}

(async () => {
  const TOTAL = LINES[LINES.length - 1].t1;
  const parts = [];
  for (let i = 0; i < LINES.length; i++) {
    const l = LINES[i];
    // 每段画面一直铺到下一句开口（台词间的停顿留在画面里），保证全程声画对齐
    const dur = (i < LINES.length - 1 ? LINES[i + 1].t0 : l.t1) - l.t0;
    const clip = path.join(CLIPS, `c${String(i).padStart(3, '0')}.mp4`);
    if (l.src.startsWith('WIPE')) {
      const prev = LINES[i - 1], next = LINES[i + 1];
      const oldF = path.join(CLIPS, `w${i}-old.png`), newF = path.join(CLIPS, `w${i}-new.png`);
      frameGrab(path.join(REEL, prev.src + '.mp4'), Math.min(prev.in + (prev.t1 - prev.t0) - 0.15, probeDur(path.join(REEL, prev.src + '.mp4')) - 0.1), oldF);
      frameGrab(path.join(REEL, next.src + '.mp4'), Math.min(next.in + 0.3, probeDur(path.join(REEL, next.src + '.mp4')) - 0.1), newF);
      await makeWipe({ oldImg: oldF, newImg: newF, hold: Math.min(0.5, dur * 0.3), sweep: 1.1, dur, out: clip, label: 'w' + i });
      parts.push(clip);
      console.log(`  ✓ WIPE ${i} (${dur.toFixed(2)}s)`);
      continue;
    }
    const reel = path.join(REEL, l.src + '.mp4');
    const rd = probeDur(reel);
    if (!rd) throw new Error('素材缺失 ' + l.src);
    let inSec = l.in, d = dur;
    if (inSec + d > rd - 0.05) { inSec = Math.max(0, rd - d - 0.05); }
    d = Math.min(d, rd - inSec - 0.02);
    run(['-y', '-loglevel', 'error', '-ss', inSec.toFixed(3), '-t', d.toFixed(3), '-i', reel,
      '-vf', 'scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,format=yuv420p',
      '-r', String(fps), '-frames:v', String(Math.max(1, Math.round(d * fps))),
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-an', clip]);
    parts.push(clip);
    console.log(`  ✓ ${i} ${l.src}@${inSec.toFixed(1)} (${d.toFixed(2)}s)`);
  }
  const lst = path.join(CLIPS, 'list.txt');
  fs.writeFileSync(lst, parts.map(f => "file '" + f.replace(/\\/g, '/') + "'").join('\n'));
  const ns = path.join(DIR, 'video-ns.mp4');
  run(['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst,
    '-vf', 'scale=1920:1080,format=yuv420p', '-r', String(fps),
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-an', ns]);
  console.log('拼接完成', probeDur(ns).toFixed(2) + 's');

  fs.writeFileSync(path.join(DIR, 'subs.ass'), buildAss());
  const out = path.join(DIR, 'uno-jade-voice-update.mp4');
  run(['-y', '-loglevel', 'error', '-i', ns, '-i', VOICE,
    '-filter_complex', `[0:v]subtitles=subs.ass:fontsdir='C\\:/Windows/Fonts',tpad=stop_mode=clone:stop_duration=1.6[v]`,
    '-map', '[v]', '-map', '1:a', '-af', 'apad', '-t', (TOTAL + 1.6).toFixed(2),
    '-c:v', 'libx264', '-preset', preset, '-crf', String(crf), '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out], DIR);
  console.log('成片', out, probeDur(out).toFixed(2) + 's');
})();
