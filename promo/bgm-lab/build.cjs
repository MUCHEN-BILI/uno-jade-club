#!/usr/bin/env node
/* 把 engine.js 内联进 page.html → index.html（单文件，方便手机/预览直接打开）
   用法：node promo/bgm-lab/build.cjs */
const fs = require('fs');
const path = require('path');
const dir = __dirname;
const engine = fs.readFileSync(path.join(dir, 'engine.js'), 'utf8');
const page = fs.readFileSync(path.join(dir, 'page.html'), 'utf8');
if (!page.includes('/*__ENGINE__*/')) { console.error('page.html 缺少 /*__ENGINE__*/ 占位'); process.exit(1); }
const out = page.replace('/*__ENGINE__*/', () => engine);
fs.writeFileSync(path.join(dir, 'index.html'), out);
console.log('index.html 已生成:', (out.length / 1024).toFixed(1) + 'KB');
