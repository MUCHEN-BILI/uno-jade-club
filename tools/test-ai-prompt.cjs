#!/usr/bin/env node
/* AI 提示词与容错导入实测：复制按钮内容完整性 / AI 风格输出（markdown 围栏+闲话+越界值）导入钳制
   用法：NODE_PATH=D:/doooo/2026-12-14-18-26-42/node_modules node tools/test-ai-prompt.cjs */
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'promo', '.mod-test');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

const MIME = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };

// 模拟 AI 输出：markdown 围栏 + 前后闲话 + 越界值（hand 99、turnTime 33、count 99、n 9）+ 未知字段
const AI_REPLY = [
  '好的！这是为你设计的模组：',
  '```json',
  JSON.stringify({
    unoLocalMods: 1,
    note: '这是给玩家的说明（多余字段应被忽略）',
    mods: [{
      name: 'AI 火球术',
      hand: 99,
      deck: 'classic',
      rules: { stack: 'none', challenge: true, uno: false, zeroPass: false, sevenSwap: true, turnTime: 33 },
      cards: [
        { icon: '🔥', name: '火球', color: 'red', effect: 'draw', n: 9, count: 99, code: '', hello: 'world' },
        { icon: '🎲', name: '赌一手', color: 'wild', effect: 'script', n: 1, count: 2, code: "if (api.rand() < 0.5) { api.draw(api.next, 1); } else { api.reverse(); }" }
      ]
    }]
  }),
  '```',
  '祝你玩得开心！'
].join('\n');

(async () => {
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    let p = path.join(ROOT, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) {
      res.writeHead(200, { 'content-type': 'application/json' }); res.end('{}'); return;
    }
    res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const pageErrors = [];
  try {
    const page = await ctx.newPage();
    await page.route('https://s1.hdslb.com/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
    await page.route('**/*', route => {
      const u = route.request().url();
      if (u.startsWith(base) || u.startsWith('data:') || u.startsWith('blob:')) return route.continue();
      return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    });
    await page.addInitScript(() => {
      window.toy = { isSupport: async () => true, checkInputSafety: async () => ({ passed: true, status: 'ok' }), getCloudStorage: async () => ({}), setCloudStorage: async () => ({}) };
    });
    page.on('pageerror', e => pageErrors.push('PAGEERROR: ' + e.message));
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.evaluate(() => {
      localStorage.setItem('uno_save_v1', JSON.stringify({
        beans: 500, wins: 3, losses: 2, name: '测试牌友', tutorial: 'old', tutGameDone: true,
        owned: { skins: ['classic'], frames: [], titles: [] },
        equipped: { skin: 'classic', frame: '', title: '' }
      }));
      localStorage.removeItem('uno_local_mods_v1');
    });
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(700);

    await page.click('#menuMore'); await page.waitForTimeout(300);
    await page.click('#modeMod'); await page.waitForTimeout(400);
    await page.click('.mod-tab[data-modtab="io"]'); await page.waitForTimeout(300);

    // —— 1. 复制提示词：剪贴板内容完整性
    await page.click('#modAiPromptBtn');
    await page.waitForTimeout(500);
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    const must = ['unoLocalMods', '"mods"', 'api.draw(座位,张数)', 'api.extraTurn', 'api.handOf', 'script', 'turnTime', 'shuffleHands', 'stealAll', 'discardCard', 'setDir', 'shuffleDeck', '只写同步代码', '禁止死循环'];
    const missing = must.filter(k => clip.indexOf(k) < 0);
    console.log('提示词长度', clip.length, '| 缺失关键词', missing.length ? missing : '无');
    if (missing.length) throw new Error('提示词缺少关键内容: ' + missing.join(','));
    if (clip.indexOf('（把你想做的模组写在下面）') < 0) throw new Error('提示词缺少需求占位说明');
    if (!await page.locator('#modAiPromptBtn').isVisible()) throw new Error('按钮不可见');
    await page.screenshot({ path: path.join(OUT, '60-ai-prompt-io.png') });

    // —— 2. AI 风格输出容错导入
    await page.fill('#modPaste', AI_REPLY);
    await page.click('#modPasteBtn'); await page.waitForTimeout(600);
    const mod0 = await page.evaluate(() => (LOCAL_MODS.mods[0] || {}));
    console.log('导入结果', JSON.stringify({
      name: mod0.name, hand: mod0.hand, stack: mod0.rules && mod0.rules.stack,
      uno: mod0.rules && mod0.rules.uno, seven: mod0.rules && mod0.rules.sevenSwap, turn: mod0.rules && mod0.rules.turnTime,
      c0: mod0.cards && [mod0.cards[0].n, mod0.cards[0].count, mod0.cards[0].code],
      c1code: mod0.cards && mod0.cards[1] && mod0.cards[1].code.slice(0, 20)
    }));
    if (mod0.name !== 'AI 火球术') throw new Error('AI 模组未导入');
    if (mod0.hand !== 10) throw new Error('hand 99 应钳制到 10，实际 ' + mod0.hand);
    if (!mod0.rules || mod0.rules.stack !== 'none' || mod0.rules.uno !== false || mod0.rules.sevenSwap !== true) throw new Error('规则布尔解析不对');
    if (mod0.rules.turnTime !== 25) throw new Error('turnTime 33 应回落到 25，实际 ' + mod0.rules.turnTime);
    if (!mod0.cards || mod0.cards[0].n !== 4 || mod0.cards[0].count !== 6) throw new Error('n/count 越界未钳制: ' + JSON.stringify(mod0.cards && mod0.cards[0]));
    if (!mod0.cards || !mod0.cards[0] || typeof mod0.cards[0].code !== 'string') throw new Error('code 字段缺失');
    if (!mod0.cards || !mod0.cards[1] || mod0.cards[1].effect !== 'script' || mod0.cards[1].code.indexOf('api.rand') < 0) throw new Error('脚本卡 code 未保留');
    await page.screenshot({ path: path.join(OUT, '61-ai-import.png') });

    if (pageErrors.length) throw new Error('页面报错: ' + pageErrors.join(' | '));
    console.log('AI PROMPT TEST OK | pageerrors:', pageErrors.length);
  } finally {
    await ctx.close();
    await browser.close();
    server.close();
  }
})().catch(e => { console.error('TEST FAILED:', e.message); process.exit(1); });
