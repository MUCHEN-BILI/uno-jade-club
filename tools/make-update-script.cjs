#!/usr/bin/env node
/* 从用户手改的 update-video-dialogue.txt 直接生成配音配置，台词一字不改（只删末尾括号备注）。
   sub = 用户原文（含半角标点、零句号），voice = 同文 + TTS 断句标点（不进字幕）。 */
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'promo', 'update-video-dialogue.txt');
const DST = path.join(ROOT, 'tools', 'update-script.json');

const raw = fs.readFileSync(SRC, 'utf8').replace(/\r/g, '');
const scenes = [];
let cur = null;
const IDS = { '开场': 'open', '进门': 'hall', '牌桌与卡套': 'table',
  '动效与图标': 'motion', '顺手修的': 'fixes', '结尾': 'end' };

for (const line of raw.split('\n')) {
  const t = line.trim();
  if (!t) continue;
  const head = t.match(/^【(.+?)】$/);
  if (head) {
    cur = { id: IDS[head[1]] || head[1], name: head[1], lines: [] };
    scenes.push(cur);
    continue;
  }
  if (!cur) continue;
  const m = t.match(/^(男|女)\s*[:：]\s*(.+)$/);
  if (!m) continue;
  // 用户手写的制作备注（括号开头），不是台词，不进配音
  if (/^[（(]/.test(m[2])) continue;
  const sub = m[2].trim();
  // voice 只补断句标点，不改任何字词；末尾已有 ？！。… 的保持原样
  let voice = sub.replace(/!/g, '！').replace(/\?/g, '？').replace(/,/g, '，');
  if (!/[？！。…]$/.test(voice)) voice += '。';
  cur.lines.push({ v: m[1] === '男' ? 'male' : 'female', voice, sub, hl: [], style: 'normal' });
}

const cfg = {
  title: 'UNO 翡翠牌馆 · 美术重构更新实录（用户定稿台词）',
  fps: 60, width: 1920, height: 1080, xfade: 0,
  voices: {
    male: { id: 'zh-CN-YunxiNeural', rate: '+18%', pitch: '-2Hz' },
    female: { id: 'zh-CN-XiaoyiNeural', rate: '+20%', pitch: '+3Hz' }
  },
  gapLine: 0.04, gapScene: 0.12, scenes
};
fs.writeFileSync(DST, JSON.stringify(cfg, null, 2), 'utf8');
console.log('✓ 生成', DST, '| 幕:', scenes.length, '| 台词:', scenes.reduce((n, s) => n + s.lines.length, 0));
scenes.forEach(s => console.log(' ', s.id, s.lines.length, '句'));
