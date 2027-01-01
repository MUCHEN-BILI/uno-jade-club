#!/usr/bin/env node
/* 美术重构更新视频 v4：真实实机录屏 + Canvas 动态镜头（Ken Burns / 金线扫线 / 小窗错峰）
   零黑帧、零裁切、零句号字幕、关键词改色、逐句独立素材
   用法：NODE_PATH=.../node_modules node tools/make-update-video.cjs */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { makeWipe } = require('./make-wipe.cjs');
const { createRenderer } = require('./render-motion.cjs');
const ROOT = path.resolve(__dirname, '..');
const PROMO = path.join(ROOT, 'promo');
const SHOTS = path.join(PROMO, '.update', 'shots');
const CLIPS = path.join(PROMO, '.update', 'clips');
const REEL = path.join(PROMO, '.update', 'clean');
const TL = JSON.parse(fs.readFileSync(path.join(PROMO, '.voice-update', 'timeline.json'), 'utf8'));
const FF = 'D:/doooo/2026-12-14-18-26-42/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe';
const FPS = 60, W = 1920, H = 1080;
if (!fs.existsSync(CLIPS)) fs.mkdirSync(CLIPS, { recursive: true });

const F = n => path.join(SHOTS, n + '.png');
const V = n => path.join(REEL, n + '.mp4');
const C = n => path.join(SHOTS, n + '.png');
const R = n => path.join(ROOT, 'release', n);
const COVER = path.join(ROOT, 'assets', 'cover.png');
const ICON_NEW = path.join(ROOT, 'assets', 'icon-512.png');
const ICON_OLD = 'D:/doooo/2026-11-23-22-09-07/dist/icon-512.png';
const OLD_COVER = R('brand-before-refresh/cover.png');
const MOTION = R('2744-motion.mp4');

/* 逐句分镜表：每句台词绑定已目视验收的干净素材，严禁排行榜穿帮、严禁跨句错配
   素材全部来自 promo/.update/clean/（本轮重录）与 promo/.update/shots/（已验收） */
const PLAN = [
  // 【开场 0–9】
  { scene:'open', from:0, to:0, mode:'wipe', a:F('old-hall'), b:F('new-hall'), tag:'整个重画了一遍', hold:0.9, sweep:1.9 },
  { scene:'open', from:1, to:1, mode:'video', a:V('c-hall-showcase'), fromSec:0.2, tag:'没看过上条也没事' },
  { scene:'open', from:2, to:2, mode:'video', a:V('c-hall-showcase'), fromSec:1.4, tag:'B 站点开即玩 · 翡翠牌馆' },
  { scene:'open', from:3, to:3, mode:'video', a:V('c-hall-modes'), fromSec:0.9, tag:'三种不同模式 · 免费畅玩' },
  { scene:'open', from:4, to:4, mode:'single', a:F('new-hall-clean'), tag:'不是加功能？' },
  { scene:'open', from:5, to:5, mode:'video', a:V('c-old-hall'), fromSec:0.2, tag:'不加了，纯换皮' },
  { scene:'open', from:6, to:6, mode:'wipe', a:F('old-table'), b:F('new-table'), tag:'连皮带骨头一起换', hold:0.6, sweep:1.5 },
  { scene:'open', from:7, to:7, mode:'video', a:V('c-hall-showcase'), fromSec:2.6, tag:'谢谢上期支持' },
  { scene:'open', from:8, to:8, mode:'single', a:COVER, tag:'游玩破 1000', dir:false },
  { scene:'open', from:9, to:9, mode:'single', a:F('new-hall-clean'), tag:'进入正题' },

  // 【进门 10–16】
  { scene:'hall', from:10, to:10, mode:'duo', a:F('old-hall'), b:F('new-hall'), tag:'先看进门那一下', labels:['旧版大厅','新版大厅'] },
  { scene:'hall', from:11, to:11, mode:'video', a:V('c-hall-showcase'), fromSec:0.6, tag:'这还是以前那个游戏吗' },
  { scene:'hall', from:12, to:12, mode:'video', a:V('c-old-hall'), fromSec:0.3, tag:'以前七个入口像便利贴' },
  { scene:'hall', from:13, to:13, mode:'wipe', a:F('old-hall'), b:F('new-hall-fit'), tag:'每格都配了插画', hold:0.5, sweep:1.5 },
  { scene:'hall', from:14, to:14, mode:'video', a:V('c-cabinet'), fromSec:0.2, tag:'典藏阁 · 十五套卡面' },
  { scene:'hall', from:15, to:15, mode:'single', a:C('clean-rank'), tag:'段位进度横过来排', dir:false },
  { scene:'hall', from:16, to:16, mode:'duo', a:F('new-end-win'), b:F('new-end-lose'), tag:'赢发金牌 / 输不灰', labels:['赢了','输了'] },

  // 【牌桌与卡套 17–28】
  { scene:'table', from:17, to:17, mode:'wipe', a:F('old-table'), b:F('new-table'), tag:'重头戏在牌桌上', hold:0.5, sweep:1.3 },
  { scene:'table', from:18, to:18, mode:'video', a:V('c-table-play'), fromSec:0.4, tag:'绒布 · 对手名牌横排' },
  { scene:'table', from:19, to:19, mode:'video', a:V('c-table-stack'), fromSec:0.3, tag:'牌数称号放大 · 山芋提醒' },
  { scene:'table', from:20, to:20, mode:'gallery3', a:F('new-table-paper'), b:F('new-table-ink'), c:F('new-table-frost'), tag:'象牙纸艺 / 墨线波普 / 霜银镜面', labels:['象牙纸艺','墨线波普','霜银镜面'] },
  { scene:'table', from:21, to:21, mode:'gallery3', a:F('new-table-sakura'), b:F('new-table-neon'), c:F('new-table-meteor'), tag:'樱瓣 / 霓虹 / 陨星 · 六格全重画', labels:['樱瓣和纸','霓虹脉冲','陨星熔核'] },
  { scene:'table', from:22, to:22, mode:'gallery3', a:F('new-table-wasteland'), b:F('new-table-arcade'), c:F('new-table-glacier'), tag:'锈蚀纪元 / 像素街机 / 冰川纪元', labels:['锈蚀纪元','像素街机','冰川纪元'] },
  { scene:'table', from:23, to:23, mode:'video', a:MOTION, fromSec:2.2, tag:'真换了一套骨头' },
  { scene:'table', from:24, to:24, mode:'duo', a:F('old-table'), b:F('new-table-classic'), tag:'同一个数字 7 · 以前是贴纸', labels:['旧版牌桌','新版经典'] },
  { scene:'table', from:25, to:25, mode:'video', a:MOTION, fromSec:4.4, tag:'齿轮 / 像素 / 冰雕' },
  { scene:'table', from:26, to:26, mode:'duoband', a:C('cmp-room'), tag:'好友房间 · 以前黑得跟没开灯似的', labels:['旧版好友房间','新版好友房间'] },
  { scene:'table', from:27, to:27, mode:'single', a:C('cmp-room-new'), tag:'四个席位横着摆开', dir:true },
  { scene:'table', from:28, to:28, mode:'duoband', a:C('cmp-loot'), tag:'开箱六张 · 一列排开', labels:['旧版开箱','新版开箱'] },

  // 【动效与图标 29–37】
  { scene:'motion', from:29, to:29, mode:'video', a:MOTION, fromSec:0, tag:'把动效挨个请了回来' },
  { scene:'motion', from:30, to:30, mode:'video', a:MOTION, fromSec:2.6, tag:'齿圈转 · 扫描线走 · 极光晃' },
  { scene:'motion', from:31, to:31, mode:'video', a:MOTION, fromSec:4.8, tag:'能量弧 · 电量条 · 冰面反光' },
  { scene:'motion', from:32, to:32, mode:'video', a:V('c-table-play'), fromSec:2.2, tag:'低配轻载也留着核心动效' },
  { scene:'motion', from:33, to:33, mode:'video', a:V('c-table-stack'), fromSec:2.4, tag:'不靠砍动画换帧数' },
  { scene:'motion', from:34, to:34, mode:'square', a:ICON_NEW, tag:'等等，这个图标……' },
  { scene:'motion', from:35, to:35, mode:'square', a:ICON_OLD, tag:'旧图标只有左上角四分之一', dir:false, fixBlack:true },
  { scene:'motion', from:36, to:36, mode:'duo', a:ICON_OLD, b:ICON_NEW, tag:'剩下全是空地 · 现在整张铺满', labels:['旧图标','新图标'] },
  { scene:'motion', from:37, to:37, mode:'duo', a:OLD_COVER, b:COVER, tag:'封面也换了新画的这张', labels:['旧封面','新封面'] },

  // 【顺手修的 38–46】赠品段：只砸花字，不铺规则讲解
  { scene:'fixes', from:38, to:38, mode:'single', a:F('new-log'), tag:'顺手清了几笔旧账' },
  { scene:'fixes', from:39, to:39, mode:'video', a:V('c-table-stack'), fromSec:0.2, tag:'蓝 5 打出黄 6 · 没了' },
  { scene:'fixes', from:40, to:40, mode:'video', a:V('c-table-stack'), fromSec:2.0, tag:'+4 被山芋抹掉 · 修了' },
  { scene:'fixes', from:41, to:41, mode:'video', a:V('c-table-play'), fromSec:1.0, tag:'叠 +2 跳过下家 · 也修了' },
  { scene:'fixes', from:42, to:42, mode:'video', a:V('c-table-play'), fromSec:3.2, tag:'拖锤子残影 · 办了' },
  { scene:'fixes', from:43, to:43, mode:'single', a:F('new-end-win'), tag:'最后 +4 下家不摸牌 · 也办了', dir:false },
  { scene:'fixes', from:44, to:44, mode:'single', a:F('new-hall-clean'), tag:'所以重点到底是啥？', dir:false },
  { scene:'fixes', from:45, to:45, mode:'single', a:COVER, tag:'重点是重画' },
  { scene:'fixes', from:46, to:46, mode:'video', a:V('c-cabinet'), fromSec:1.2, tag:'这几条算赠品' },

  // 【结尾 47–53】
  { scene:'end', from:47, to:47, mode:'video', a:V('c-old-hall'), fromSec:0.5, tag:'上条讲有什么' },
  { scene:'end', from:48, to:48, mode:'wipe', a:F('old-hall'), b:F('new-hall'), tag:'这条讲长成了什么样', hold:0.4, sweep:1.1 },
  { scene:'end', from:49, to:49, mode:'video', a:V('c-cabinet'), fromSec:0.4, tag:'翻十五套卡面' },
  { scene:'end', from:50, to:50, mode:'video', a:V('c-hall-showcase'), fromSec:3.2, tag:'视频下方 · 创意玩具卡片' },
  { scene:'end', from:51, to:51, mode:'single', a:F('new-log'), tag:'问题 / 建议 · 更新日志' },
  { scene:'end', from:52, to:52, mode:'single', a:COVER, tag:'评论区说一声', dir:false },
  { scene:'end', from:53, to:53, mode:'video', a:V('c-table-play'), fromSec:4.0, tag:'换你来，这把怎么出？' },
];

/* 字幕关键词改色（与旧宣传片同套语义色，ASS 为 BGR） */
const HL = { hook:'&H15CCFA&', punch:'&H5E3FF4&', girl:'&HC79EFF&', cta:'&H5EC522&', normal:'&H66D1FF&' };
const KEYWORDS = [
  ['整个重画了一遍','hook'],['没看过上条视频','normal'],['翡翠牌馆','hook'],['免费畅玩','cta'],
  ['不是加功能','girl'],['纯换皮','punch'],['连皮带骨头','hook'],['感谢一下','normal'],
  ['破1000次游玩','hook'],['进入今天的正题','normal'],['进门那一下','normal'],['这还是以前那个游戏吗','girl'],
  ['一排便利贴','punch'],['精美的插画','hook'],['十五套卡面','normal'],['横过来排','normal'],
  ['发金牌','hook'],['重头戏','hook'],['绒布','normal'],['山芋提醒','normal'],
  ['象牙纸艺','normal'],['全重画','hook'],['锈蚀纪元','normal'],['换了一套骨头','girl'],
  ['以前是贴纸','punch'],['齿轮、像素、冰雕','hook'],['没开灯','punch'],['横着摆开','normal'],
  ['一列排开','normal'],['动效','normal'],['齿圈转','hook'],['冰面反光','normal'],
  ['核心动效','normal'],['不靠砍动画','punch'],['这个图标','girl'],['四分之一','punch'],
  ['整张铺满','hook'],['新画的这张','normal'],['顺手','normal'],['蓝 5 打出黄 6','punch'],
  ['+4 被山芋抹掉','punch'],['跳过下家','punch'],['残影','punch'],['不摸牌','punch'],
  ['重点','girl'],['重画','hook'],['赠品','punch'],['有什么','normal'],
  ['长成了什么样','hook'],['十五套卡面','cta'],['点开就打','cta'],['建议','girl'],
  ['评论区','cta'],['换你来','girl']
];

const lines = TL.lines;
function segTime(item) {
  const start = lines[item.from].start;
  const next = PLAN[PLAN.indexOf(item) + 1];
  const end = next ? lines[next.from].start : TL.total;
  return { start, end, dur: Math.max(0.3, end - start) };
}
const FX1 = 48, FX2 = 1008, FY = 215, GW = 576, GH = 324, GX = [60, 672, 1284], GY = 275;
function run(args) {
  const r = spawnSync(FF, args, { encoding:'utf8' });
  if (r.status !== 0) throw new Error('ffmpeg 失败: ' + (r.stderr||'').slice(-700));
}
function probeDur(file) {
  const r = spawnSync(FF, ['-i',file], { encoding:'utf8' });
  const m = (r.stderr||'').match(/Duration: (\d+):(\d+):([\d.]+)/);
  return m ? (+m[1])*3600 + (+m[2])*60 + (+m[3]) : 6;
}

async function makeClip(item, idx, renderer) {
  const { dur } = segTime(item);
  const out = path.join(CLIPS, `c${String(idx).padStart(2,'0')}.mp4`);
  if (fs.existsSync(out) && fs.statSync(out).size > 20000 && process.env.REUSE_CLIPS === '1') return out;
  if (item.mode === 'wipe') {
    await makeWipe({ oldImg:item.a, newImg:item.b, hold:item.hold, sweep:item.sweep, dur, out, label:`w${idx}` });
    return out;
  }
  if (item.mode === 'video') {
    // 输入侧裁出可用片段，再循环铺满镜头时长；绝不用输出 -ss（老版 ffmpeg 会黑帧），无淡黑
    const src = path.join(CLIPS, `vsrc${String(idx).padStart(2,'0')}.mp4`);
    const start = Math.max(0, item.fromSec || 0);
    const span = Math.max(0.8, Math.min(6.4, probeDur(item.a) - start - 0.15));
    run(['-y','-loglevel','error','-ss',start.toFixed(2),'-i',item.a,'-t',span.toFixed(2),
      '-r',String(FPS),'-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p',
      '-vf',`scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H}`,src]);
    run(['-y','-loglevel','error','-stream_loop','-1','-i',src,'-t',dur.toFixed(3),
      '-r',String(FPS),'-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p',out]);
  } else {
    let imgs, mode = item.mode;
    if (mode === 'single' || mode === 'square') imgs = [item.a];
    else if (mode === 'duo' || mode === 'duoband') imgs = [item.a, item.b];
    else if (mode === 'gallery3') imgs = [item.a, item.b, item.c];
    if (mode === 'duoband') {
      // 已验收的 1920×500 对比带，拆左右两半各作完整小窗（底部测试字样已裁掉）
      const halfA = path.join(CLIPS, `bandA${idx}.png`), halfB = path.join(CLIPS, `bandB${idx}.png`);
      run(['-y','-loglevel','error','-i',item.a,'-vf','crop=960:500:0:0',halfA]);
      run(['-y','-loglevel','error','-i',item.a,'-vf','crop=960:500:960:0',halfB]);
      imgs = [halfA, halfB]; mode = 'duo';
    }
    await renderer.render({ mode, imgs, dur, dir:item.dir !== false, fixBlack:item.fixBlack, out, label:`m${idx}` });
  }
  const kind = item.mode === 'video' ? '实机视频' : (item.mode === 'wipe' ? '金线扫过' : '动态镜头');
  console.log(`  ✓ 镜头 ${String(idx).padStart(2,'0')} ${kind.padEnd(6)} ${dur.toFixed(2)}s  ${item.tag||''}`);
  return out;
}

function assTime(s) {
  const cs = Math.max(0, Math.round(s*100));
  const h = Math.floor(cs/360000), m = Math.floor(cs/6000)%60, sec = Math.floor(cs/100)%60, c = cs%100;
  return `${h}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}.${String(c).padStart(2,'0')}`;
}
function buildAss() {
  const head = `[Script Info]\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\nWrapStyle: 2\nScaledBorderAndShadow: yes\n\n` +
    `[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n` +
    `Style: Normal,Microsoft YaHei,46,&H00FFFFFF,&H00FFFFFF,&H00101010,&H80000000,1,0,0,0,100,100,0,0,1,3,1,2,90,90,30,1\n` +
    `Style: Girl,Microsoft YaHei,44,&H00FFF3E6,&H00FFF3E6,&H00101010,&H80000000,1,0,0,0,100,100,0,0,1,3,1,1,170,90,160,1\n` +
    `Style: Tag,Microsoft YaHei,28,&H0028D8F0,&H0028D8F0,&H00101010,&H90000000,1,0,0,0,100,100,0,0,1,2,1,7,58,0,0,1\n` +
    `Style: GoldTag,Microsoft YaHei,30,&H004EC8F2,&H004EC8F2,&H00101010,&H90000000,1,0,0,0,100,100,0,0,1,2,1,7,0,0,0,1\n` +
    `\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n`;
  const esc = s => s.replace(/[{}]/g, '');
  const evs = [];
  lines.forEach((l, i) => {
    if (!l.text) return;
    const st = l.voice === 'female' ? 'Girl' : 'Normal';
    let text = esc(l.text);
    const [kw, hlStyle] = KEYWORDS[i] || [];
    if (kw && HL[hlStyle] && text.includes(kw)) {
      const at = text.indexOf(kw);
      text = text.slice(0,at) + `{\\c${HL[hlStyle]}\\fscx120\\fscy120}` + kw + '{\\r}' + text.slice(at+kw.length);
    }
    evs.push(`Dialogue: 0,${assTime(l.start)},${assTime(Math.min(l.end+0.04, TL.total))},${st},,0,0,0,,{\\fad(60,40)}${text}`);
  });
  PLAN.forEach(item => {
    const { start, end } = segTime(item);
    const t0 = assTime(start+0.15), t1 = assTime(end-0.12);
    if (item.tag) {
      const tag = esc(item.tag);
      let w = 28;
      for (const ch of tag) w += /[\x00-\x7F]/.test(ch) ? 17 : 28;
      w = Math.ceil(w);
      evs.push(`Dialogue: 1,${t0},${t1},Tag,,0,0,0,,{\\fad(120,120)\\an7\\pos(36,16)\\p1\\c&H60000000&\\bord0\\shad0}m 0 0 l ${w} 0 l ${w} 46 l 0 46{\\p0}`);
      evs.push(`Dialogue: 2,${t0},${t1},Tag,,0,0,0,,{\\fad(120,120)\\an7\\pos(48,23)}${tag}`);
    }
    const labels = item.labels;
    if (labels && (item.mode === 'duo' || item.mode === 'duoband')) {
      evs.push(`Dialogue: 1,${t0},${t1},GoldTag,,0,0,0,,{\\fad(120,120)\\an7\\pos(${FX1+12},${FY-48})}${esc(labels[0]||'旧版')}`);
      evs.push(`Dialogue: 1,${t0},${t1},GoldTag,,0,0,0,,{\\fad(120,120)\\an7\\pos(${FX2+12},${FY-48})}${esc(labels[1]||'新版')}`);
    } else if (labels && item.mode === 'gallery3') {
      labels.forEach((s, j) => { if (s) evs.push(`Dialogue: 1,${t0},${t1},GoldTag,,0,0,0,,{\\fad(120,120)\\an7\\pos(${GX[j]+12},${GY-48})}${esc(s)}`); });
    }
  });
  return head + evs.join('\n') + '\n';
}

function makeBgm(out, seconds) {
  const sr = 22050, n = Math.floor(seconds*sr), buf = Buffer.alloc(n*4);
  const chords = [[261.63,329.63,392.00],[220.00,261.63,329.63],[174.61,220.00,261.63],[196.00,246.94,293.66]];
  const arp = [0,1,2,1,2,1,0,1];
  for (let i=0;i<n;i++) {
    const t=i/sr, ci=Math.floor(t/4)%4, ch=chords[ci], beat=(t%0.5)/0.5, ai=Math.floor(t/0.25)%arp.length, f=ch[arp[ai]]*2;
    const pad=ch.reduce((a,ff)=>a+Math.sin(2*Math.PI*ff*t)*0.05,0)*(0.7+0.3*Math.sin(2*Math.PI*0.25*t));
    const lead=Math.sin(2*Math.PI*f*t)*Math.exp(-beat*2.2)*0.08;
    const kick=Math.sin(2*Math.PI*(110-60*((t%0.5)/0.5))*t)*Math.exp(-((t%0.5)*26))*0.14;
    const s=Math.round(Math.max(-1,Math.min(1,pad+lead+kick))*26000);
    buf.writeInt16LE(s,i*4); buf.writeInt16LE(s,i*4+2);
  }
  const u32=v=>{const b=Buffer.alloc(4);b.writeUInt32LE(v);return b;}, u16=v=>{const b=Buffer.alloc(2);b.writeUInt16LE(v);return b;};
  fs.writeFileSync(out, Buffer.concat([Buffer.from('RIFF'),u32(36+buf.length),Buffer.from('WAVEfmt '),u32(16),u16(1),u16(2),u32(sr),u32(sr*4),u16(4),u16(16),Buffer.from('data'),u32(buf.length),buf]));
}

(async () => {
  console.log('配音总时长:', TL.total + 's | 镜头:', PLAN.length, '| 动态视频镜头:', PLAN.filter(x=>x.mode==='video').length);
  const renderer = await createRenderer();
  const clips = [];
  try {
    for (let i = 0; i < PLAN.length; i++) clips.push(await makeClip(PLAN[i], i, renderer));
  } finally { await renderer.close(); }
  const list = path.join(CLIPS, 'list.txt');
  fs.writeFileSync(list, clips.map(c => `file '${c.replace(/\\/g,'/')}'`).join('\n') + '\n');
  const silent = path.join(CLIPS, 'silent.mp4');
  run(['-y','-loglevel','error','-f','concat','-safe','0','-i',list,'-c','copy',silent]);

  const bgm = path.join(CLIPS, 'bgm.wav');
  makeBgm(bgm, TL.total + 2);
  const ass = path.join(CLIPS, 'subs.ass');
  fs.writeFileSync(ass, buildAss(), 'utf8');

  const final = path.join(PROMO, 'uno-jade-update.mp4');
  const fc = `[2:a]volume=0.18[bg];[1:a][bg]sidechaincompress=threshold=0.03:ratio=5:attack=15:release=260[ducked];` +
             `[1:a][ducked]amix=inputs=2:duration=first,volume=1.1,alimiter=limit=0.9[a]`;
  run(['-y','-loglevel','error','-i',silent,'-i',TL.voiceWav,'-i',bgm,
    '-filter_complex',fc,'-map','0:v','-map','[a]',
    '-vf','ass=promo/.update/clips/subs.ass',
    '-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p',
    '-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',final]);
  console.log('✓ 成片:', final, (fs.statSync(final).size/1024/1024).toFixed(2), 'MB');
})().catch(e => { console.error('✗', e.message); process.exit(1); });
