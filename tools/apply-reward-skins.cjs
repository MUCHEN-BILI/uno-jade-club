#!/usr/bin/env node
/* 把子智能体 A/B 的二、三期限定外观方案落进 index.html（一次性落地脚本） */
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const H = path.join(ROOT, 'index.html');
let s = fs.readFileSync(H, 'utf8');
const readDoc = f => fs.readFileSync(path.join(ROOT, 'docs', f), 'utf8');
const blocks = doc => [...doc.matchAll(/```css\n([\s\S]*?)```/g)].map(m => m[1].trim());
const p2 = blocks(readDoc('reward-phase2-design.md'));
const p3 = blocks(readDoc('reward-phase3-design.md'));
console.log('CSS 块：二期', p2.length, '三期', p3.length);
if (p2.length < 6 || p3.length < 4) throw new Error('CSS 块提取不完整');
if (s.includes('skin-starry') || s.includes('skin-workshop')) throw new Error('已落地，勿重复运行');

const css = '\n/* ══ 三连福利二/三期限定外观（子智能体 A/B 方案落地）══ */\n'
  + p2.join('\n\n') + '\n\n' + p3.join('\n\n') + '\n';
s = s.replace('</style>', css + '</style>');

// 表项
s = s.replace("  sanlian:{name:'一键三连',rar:'legend',price:0,toy:1,desc:'三连应援 · 粉白屏幕卡套'},",
  "  sanlian:{name:'一键三连',rar:'legend',price:0,toy:1,desc:'三连应援 · 粉白屏幕卡套'},\n"
  + "  starry:{name:'星夜重画',rar:'legend',price:0,toy:1,desc:'星月夜重画 · 群青与铬黄笔触卡套'},\n"
  + "  workshop:{name:'自由拼装',rar:'legend',price:0,toy:1,desc:'创意工坊 · 紫金积木拼装卡套'},");
s = s.replace("  sanlian:{name:'三连应援',rar:'legend',price:0,color:'#fb7299',toy:1,desc:'一键三连 · 粉白应援框'},",
  "  sanlian:{name:'三连应援',rar:'legend',price:0,color:'#fb7299',toy:1,desc:'一键三连 · 粉白应援框'},\n"
  + "  starry:{name:'星夜画框',rar:'legend',price:0,color:'#f9c94a',toy:1,desc:'星月夜重画 · 钴蓝鎏金星环画框'},\n"
  + "  workshop:{name:'造物工坊',rar:'legend',price:0,color:'#b79cff',toy:1,desc:'创意工坊 · 八凸点紫金工坊框'},");
s = s.replace("  triple:{name:'三连之友',rar:'legend',price:0,text:'三连之友',color:'#ff7a9e',toy:1,desc:'给作者视频一键三连即可获得'}",
  "  triple:{name:'三连之友',rar:'legend',price:0,text:'三连之友',color:'#ff7a9e',toy:1,desc:'给作者视频一键三连即可获得'},\n"
  + "  starry:{name:'星夜画友',rar:'legend',price:0,text:'星夜画友',color:'#f9c94a',color2:'#1b3a7a',toy:1,desc:'美术重构 · 星月夜重画限定称号（三连福利第二期）'},\n"
  + "  workshop:{name:'工坊造物师',rar:'legend',price:0,text:'工坊造物师',color:'#ffe9a8',color2:'#5a43c4',toy:1,desc:'创意工坊 · 三连福利第三期应援限定称号'}");

// 舞台 class toggle
s = s.replace("$('stage').classList.toggle('fx-sanlian',skin==='sanlian');",
  "$('stage').classList.toggle('fx-sanlian',skin==='sanlian');$('stage').classList.toggle('fx-starry',skin==='starry');$('stage').classList.toggle('fx-workshop',skin==='workshop');");

// 粒子分支（插在 sanlian 分支之后、下一个分支之前）
const starryFx = `
  else if(skin==='starry'){                              // 铬黄星芒 + 钴蓝旋涡笔触上飘
    fx.classList.add('starry');
    const cols=['#F9C94A','#FCE89B','#5C86DC','#8FB6EE','#FFF6D8'];
    for(let i=0;i<18;i++){
      const e=document.createElement('i');
      e.textContent=i%3===0?'✦':(i%3===1?'≈':'·');
      e.style.left=Math.random()*100+'%';
      e.style.animationDuration=(5.5+Math.random()*5)+'s';
      e.style.animationDelay=(-Math.random()*10)+'s';
      e.style.fontSize=(i%3===0?9+Math.random()*7:4+Math.random()*5)+'px';
      e.style.color=cols[i%cols.length];
      fx.appendChild(e);
    }
  }
  else if(skin==='workshop'){                            // 紫金积木方块 + 凸点碎片上浮
    fx.classList.add('workshop');
    const cols=['#B79CFF','#FFE9A8','#7C5CE6','#E6DCFF','#7FD6A0'];
    for(let i=0;i<18;i++){
      const e=document.createElement('i');
      if(i%5===0)e.className='b';
      e.style.left=Math.random()*100+'%';
      e.style.animationDuration=(5.5+Math.random()*5)+'s';
      e.style.animationDelay=(-Math.random()*10)+'s';
      const sz=6+Math.random()*6;e.style.width=sz+'px';e.style.height=sz+'px';
      e.style.color=cols[i%cols.length];
      fx.appendChild(e);
    }
  }
`;
const anchor = "  else if(skin==='sanlian'){                              // 粉白爱心 / 星星上飘";
const idx = s.indexOf(anchor);
if (idx < 0) throw new Error('找不到 sanlian 粒子分支');
const close = s.indexOf('\n  }\n', idx);
if (close < 0) throw new Error('找不到 sanlian 粒子分支结束');
s = s.slice(0, close + 4) + starryFx + s.slice(close + 4);

// TOY_TRIPLE_PHASES 补齐外观与文案
s = s.replace("{id:2,bvid:'BV1th2wzXEgi',label:'美术重构',uo:2000,skin:'',frame:'',chip:'',\n   reward:'+2000 UO · 限定外观筹备中'},",
  "{id:2,bvid:'BV1th2wzXEgi',label:'美术重构',uo:2000,skin:'starry',frame:'starry',chip:'starry',\n   reward:'+2000 UO · 卡套「星夜重画」· 头像框「星夜画框」· 称号「星夜画友」'},");
s = s.replace("{id:3,bvid:'BV1Jc2azREA7',label:'创意工坊',uo:2000,skin:'',frame:'',chip:'',\n   reward:'+2000 UO · 限定外观筹备中'}",
  "{id:3,bvid:'BV1Jc2azREA7',label:'创意工坊',uo:2000,skin:'workshop',frame:'workshop',chip:'workshop',\n   reward:'+2000 UO · 卡套「自由拼装」· 头像框「造物工坊」· 称号「工坊造物师」'}");

// 版本号与更新日志
s = s.replace(/v2027-01-01\.2761<\/span>/, 'v2027-01-01.2762</span>')
     .replace(/window\.__BUILD__='2027-01-01\.2761';/, "window.__BUILD__='2027-01-01.2762';");
const logLine = '      <div class="log-item"><div class="log-ver">v2027-01-01.2762 · 二/三期限定外观</div><div class="log-txt">三连福利二期「星夜重画」星月夜笔触卡套、头像框、称号，三期「自由拼装」紫金积木卡套、头像框、称号，全部为三连非卖品</div></div>\n';
s = s.replace('      <div class="log-item"><div class="log-ver">v2027-01-01.2761 ·', logLine + '      <div class="log-item"><div class="log-ver">v2027-01-01.2761 ·');

fs.writeFileSync(H, s, 'utf8');
console.log('落地完成，index.html', (Buffer.byteLength(s) / 1024).toFixed(0) + 'KB');
