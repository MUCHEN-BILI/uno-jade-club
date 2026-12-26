#!/usr/bin/env node
/* 打包 Toy 上传包：只含 index.html + audio/，输出到 release/uno-toy.zip
   约束：入口 HTML 解压后 < 1MB，整包 < 50MB */
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'release');
const out = path.join(outDir, 'uno-toy.zip');

fs.mkdirSync(outDir, { recursive: true });
const htmlSize = fs.statSync(path.join(root, 'index.html')).size;
if (htmlSize > 1024 * 1024) {
  console.error(`✗ 入口 HTML 过大：${(htmlSize / 1024).toFixed(0)}KB > 1024KB`);
  process.exit(1);
}
if (fs.existsSync(out)) fs.rmSync(out);

const zips = [
  ['7z', ['a', '-tzip', '-mx=9', out, 'index.html', 'audio', 'assets', '-y']],
  ['C:/Program Files/7-Zip/7z.exe', ['a', '-tzip', '-mx=9', out, 'index.html', 'audio', 'assets', '-y']],
  ['zip', ['-9', '-r', '-q', out, 'index.html', 'audio', 'assets']],
];
let ok = false;
for (const [cmd, args] of zips) {
  const r = spawnSync(cmd, args, { cwd: root, stdio: 'ignore' });
  if (r.status === 0 && fs.existsSync(out)) { ok = true; break; }
}
if (!ok) { console.error('✗ 未找到 7z 或 zip，无法打包'); process.exit(1); }
const zipSize = fs.statSync(out).size;
console.log(`✓ release/uno-toy.zip  ${(zipSize / 1024).toFixed(0)}KB  (index.html ${(htmlSize / 1024).toFixed(0)}KB)`);
