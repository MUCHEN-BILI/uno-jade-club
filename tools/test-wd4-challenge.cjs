#!/usr/bin/env node
/* +4 质疑机制实测：按钮显隐 / 质疑成功 / 质疑失败 / AI 质疑玩家 / 叠加无质疑 / 端到端出 +4
   用法：NODE_PATH=D:/doooo/2026-12-14-18-26-42/node_modules node tools/test-wd4-challenge.cjs */
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'promo', '.wd4-test');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

const MIME = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };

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
  const pageErrors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    await page.route('https://s1.hdslb.com/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
    await page.route('**/*', route => {
      const u = route.request().url();
      if (u.startsWith(base) || u.startsWith('data:') || u.startsWith('blob:')) return route.continue();
      return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    });
    page.on('pageerror', e => pageErrors.push('PAGEERROR: ' + e.message));
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.evaluate(() => {
      localStorage.setItem('uno_save_v1', JSON.stringify({
        beans: 500, wins: 3, losses: 2, name: '测试牌友', tutorial: 'old', tutGameDone: true,
        owned: { skins: ['classic'], frames: [], titles: [] },
        equipped: { skin: 'classic', frame: '', title: '' }
      }));
    });
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(600);
    await page.click('#menuStart');
    await page.waitForFunction(() => typeof phase !== 'undefined' && phase === 'human' && !busy, null, { timeout: 15000 });
    await page.waitForTimeout(300);
    console.log('经典局已开');

    // —— 场景 A：上家打出 +4，玩家质疑成功 ————————————————————————
    await page.evaluate(() => {
      try{stopTurnTimer();}catch(e){}
      players[1].hand.push({ id: cardSeq++, color: 'red', type: 'num', value: 5 });
      window.__n0 = players[1].hand.length;
      drawStack = 4; stackType = 'wd4'; wd4Ctx = { by: 1, prevColor: 'red' };
      current = 0; phase = 'human'; busy = false; gameOver = false; drewThisTurn = false;
      render();
    });
    await page.waitForTimeout(300);
    const btnA = await page.evaluate(() => document.getElementById('challengeBtn').classList.contains('show'));
    console.log('被 +4 质疑按钮显示', btnA, '| 文案', await page.locator('#challengeBtn').textContent());
    if (!btnA) throw new Error('被 +4 时未显示质疑按钮');
    await page.screenshot({ path: path.join(OUT, '01-challenge-btn.png') });
    await page.click('#challengeBtn', { force: true });
    await page.waitForTimeout(400);
    const resA = await page.evaluate(() => ({
      p1: players[1].hand.length, n0: window.__n0, drawStack, stackType,
      phase, current, busy, show: document.getElementById('challengeBtn').classList.contains('show')
    }));
    console.log('质疑成功结果', JSON.stringify(resA));
    if (resA.p1 !== resA.n0 + 4) throw new Error('质疑成功：上家应摸 4 张');
    if (resA.drawStack !== 0 || resA.phase !== 'human' || resA.current !== 0 || resA.busy) throw new Error('质疑成功后状态不对');
    if (resA.show) throw new Error('质疑成功后按钮应隐藏');
    await page.screenshot({ path: path.join(OUT, '02-success.png') });

    // —— 场景 B：玩家质疑失败，罚摸 6 张并跳过回合 ————————————————
    await page.evaluate(() => {
      try{stopTurnTimer();}catch(e){}
      players[1].hand = players[1].hand.filter(c => c && c.color !== 'red');
      window.__p0 = players[0].hand.length;
      drawStack = 4; stackType = 'wd4'; wd4Ctx = { by: 1, prevColor: 'red' };
      current = 0; phase = 'human'; busy = false; gameOver = false; drewThisTurn = false;
      render();
    });
    await page.waitForTimeout(250);
    if (!await page.evaluate(() => document.getElementById('challengeBtn').classList.contains('show'))) throw new Error('失败场景按钮未显示');
    await page.click('#challengeBtn', { force: true });
    await page.waitForTimeout(350);
    const resB1 = await page.evaluate(() => ({ p0: players[0].hand.length, n0: window.__p0, drawStack, busy }));
    console.log('质疑失败（立即）', JSON.stringify(resB1));
    if (resB1.p0 !== resB1.n0 + 6) throw new Error('质疑失败：应摸 6 张');
    if (resB1.drawStack !== 0) throw new Error('质疑失败：drawStack 未清');
    await page.waitForFunction(() => typeof current !== 'undefined' && current === 1 && phase === 'ai', null, { timeout: 4000 });
    console.log('质疑失败后已跳过回合轮到下家 AI');
    await page.evaluate(() => { gameOver = true; });
    await page.waitForTimeout(200);

    // —— 场景 C1：AI 质疑玩家的 +4 成功（玩家手里有旧色牌）————————————
    await page.evaluate(() => {
      gameOver = false;
      players[0].hand.push({ id: cardSeq++, color: 'red', type: 'num', value: 7 });
      window.__c0 = players[0].hand.length;
      current = 1; phase = 'ai'; drawStack = 4; stackType = 'wd4'; wd4Ctx = { by: 0, prevColor: 'red' };
      const _mr = Math.random; Math.random = () => 0.01; aiTurn(gen); Math.random = _mr;
    });
    await page.waitForTimeout(300);
    const resC = await page.evaluate(() => ({ p0: players[0].hand.length, n0: window.__c0, drawStack }));
    console.log('AI 质疑成功', JSON.stringify(resC));
    if (resC.p0 !== resC.n0 + 4) throw new Error('AI 质疑成功：玩家应被罚摸 4 张');
    if (resC.drawStack !== 0) throw new Error('AI 质疑成功后 drawStack 未清');
    await page.evaluate(() => { gameOver = true; });
    await page.waitForTimeout(1900);

    // —— 场景 C2：AI 质疑玩家的 +4 失败（玩家确实没有旧色牌）———————————
    await page.evaluate(() => {
      players[0].hand = players[0].hand.filter(c => c && c.color !== 'red');
      window.__c1 = players[1].hand.length;
      gameOver = false; current = 1; phase = 'ai'; drawStack = 4; stackType = 'wd4'; wd4Ctx = { by: 0, prevColor: 'red' };
      const _mr = Math.random; Math.random = () => 0.01; aiTurn(gen); Math.random = _mr;
    });
    await page.waitForTimeout(300);
    const resC2 = await page.evaluate(() => ({ p1: players[1].hand.length, n1: window.__c1, drawStack }));
    console.log('AI 质疑失败', JSON.stringify(resC2));
    if (resC2.p1 !== resC2.n1 + 6) throw new Error('AI 质疑失败：AI 应被罚摸 6 张');
    if (resC2.drawStack !== 0) throw new Error('AI 质疑失败后 drawStack 未清');
    await page.waitForFunction(() => typeof current !== 'undefined' && current === 2, null, { timeout: 4000 });
    console.log('AI 质疑失败后已跳过该 AI 回合');
    await page.evaluate(() => { gameOver = true; });
    await page.waitForTimeout(1900);   // 等这轮 AI 的延时调用在 gameOver=true 下自然结束，避免干扰后续场景

    // —— 场景 D：已叠加（drawStack>4）时绝不显示质疑按钮 ——————————————
    await page.waitForTimeout(200);
    const showD = await page.evaluate(() => {
      gameOver = false; current = 0; phase = 'human'; busy = false;
      drawStack = 8; stackType = 'wd4'; wd4Ctx = { by: 1, prevColor: 'red' }; render();
      return document.getElementById('challengeBtn').classList.contains('show');
    });
    console.log('叠加 2 张 +4 时质疑按钮显示', showD);
    if (showD) throw new Error('叠加 +4 时不应显示质疑按钮');

    // —— 场景 E：端到端，玩家真实打出 +4 → wd4Ctx 记录「出牌前颜色」———————————
    await page.evaluate(() => {
      gameOver = false; busy = false; phase = 'human'; current = 0; drawStack = 0; stackType = null; wd4Ctx = null; drewThisTurn = false;
      currentColor = 'red';
      players[0].hand.unshift({ id: cardSeq++, color: 'wild', type: 'wd4', value: 0 });
      window.__prevColor = currentColor;
      render();
    });
    await page.waitForTimeout(250);
    // 点第一张牌（刚塞进去的 +4），弹选色
    console.log('E 前状态', JSON.stringify(await page.evaluate(() => ({phase,busy,gameOver,current,drewThisTurn,hand0:players[0].hand[0]&&players[0].hand[0].type,can:canPlay(players[0].hand[0]),IS_TOUCH,timer:!!turnTimer}))));
    await page.evaluate(() => { onCardClick(0, document.querySelector('#hand .card')); });
    await page.waitForTimeout(350);
    const colorOpen = await page.evaluate(() => document.getElementById('colorOverlay').classList.contains('show'));
    if (!colorOpen) throw new Error('点 +4 未弹选色层');
    await page.click('.color-btn[data-c="blue"]');
    // 出牌动画落桌后会设 wd4Ctx，随后 beginTurn 轮到下家 AI（可能很快来质疑）
    await page.waitForFunction(() => typeof wd4Ctx !== 'undefined' && wd4Ctx && wd4Ctx.by === 0, null, { timeout: 4000 }).catch(() => null);
    const e2e = await page.evaluate(() => ({ ctx: wd4Ctx, prev: window.__prevColor, drawStack, stackType }));
    console.log('端到端出 +4 后的质疑上下文', JSON.stringify(e2e));
    if (!e2e.ctx || e2e.ctx.by !== 0 || e2e.ctx.prevColor !== e2e.prev || e2e.drawStack !== 4) throw new Error('出 +4 后未正确记录质疑上下文');
    await page.evaluate(() => { gameOver = true; });

    if (pageErrors.length) throw new Error('页面报错: ' + pageErrors.join(' | '));
    console.log('WD4 CHALLENGE TEST OK | pageerrors:', pageErrors.length);
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e => { console.error('TEST FAILED:', e.message); process.exit(1); });
