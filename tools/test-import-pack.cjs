#!/usr/bin/env node
/* 花活试验场模组包全流程实测：粘贴导入 → 开局（起手6/20秒）→ 脚本卡执行
   用法：NODE_PATH=D:/doooo/2026-12-14-18-26-42/node_modules node tools/test-import-pack.cjs */
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'promo', '.mod-test');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });
const PACK = fs.readFileSync(path.join(ROOT, 'release', 'mod-pack-huahuo.json'), 'utf8');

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
    await page.fill('#modPaste', PACK);
    await page.click('#modPasteBtn'); await page.waitForTimeout(600);
    const names = await page.locator('#modList .mod-item .mi-name').allTextContents();
    console.log('导入后列表', names);
    if (!names.includes('花活试验场')) throw new Error('粘贴导入失败');
    const desc = await page.locator('#modList .mod-item').filter({ hasText: '花活试验场' }).locator('.mi-desc').textContent();
    console.log('列表摘要', desc);
    if (!/起手 6 张/.test(desc) || !/20 秒\/回合/.test(desc)) throw new Error('规则未随包导入: ' + desc);
    await page.screenshot({ path: path.join(OUT, '50-huahuo-list.png') });

    // 开局
    await page.click('.mod-tab[data-modtab="list"]'); await page.waitForTimeout(250);
    await page.locator('#modList .mod-item').filter({ hasText: '花活试验场' }).locator('[data-mod-go]').click();
    await page.waitForFunction(() => typeof phase !== 'undefined' && phase === 'human' && !busy, null, { timeout: 15000 });
    await page.waitForTimeout(250);
    const gm = await page.evaluate(() => ({
      hand: players[0].hand.length, turn: MOD_GAME.rules.turnTime, cards: MOD_GAME.cards.length,
      modCardsInPool: deck.filter(c => c.type === 'mod' && c.modEffect === 'script').length
        + players.reduce((n, p) => n + p.hand.filter(c => c.type === 'mod' && c.modEffect === 'script').length, 0)
    }));
    console.log('开局状态', JSON.stringify(gm));
    if (gm.hand !== 6 || gm.turn !== 20 || gm.cards !== 5 || gm.modCardsInPool !== 10) throw new Error('导入的模组开局参数不对: ' + JSON.stringify(gm));
    await page.screenshot({ path: path.join(OUT, '51-huahuo-table.png') });

    // —— 出「精准打击」：手牌最多的对手摸 3 张
    await page.evaluate(() => {
      try { stopTurnTimer(); } catch (e) {}
      gameOver = false; current = 0; phase = 'human'; busy = false; drawStack = 0; stackType = null; wd4Ctx = null; drewThisTurn = false; currentColor = 'red'; pendingWild = null; dir = 1;
      players[0].hand = [{ id: cardSeq++, color: 'red', type: 'mod', value: 0, modName: '精准打击', modIcon: '🎯', modEffect: 'script', modN: 1, modCode: MOD_GAME.cards[0].code },
        { id: cardSeq++, color: 'red', type: 'num', value: 2 }, { id: cardSeq++, color: 'red', type: 'num', value: 3 }];
      players[1].hand = players[1].hand.slice(0, 3); players[2].hand = players[2].hand.slice(0, 9); players[3].hand = players[3].hand.slice(0, 1);
      window.__t2 = players[2].hand.length; // 手牌最多的是座位 2
      render();
    });
    await page.evaluate(() => { onCardClick(0, document.querySelector('#hand .card')); });
    await page.waitForFunction(() => players[2].hand.length === window.__t2 + 3, null, { timeout: 4000 });
    console.log('精准打击 ok：手牌最多者（座位2）+3');
    await page.evaluate(() => { gameOver = true; });
    await page.waitForTimeout(1900);

    // —— 出「命运骰子」：wild 脚本卡，弹选色 → 选红 → 随机分支
    await page.evaluate(() => {
      try { stopTurnTimer(); } catch (e) {}
      gameOver = false; current = 0; phase = 'human'; busy = false; drawStack = 0; stackType = null; wd4Ctx = null; drewThisTurn = false; currentColor = 'red'; pendingWild = null; dir = 1;
      players[0].hand = [{ id: cardSeq++, color: 'wild', type: 'mod', value: 0, modName: '命运骰子', modIcon: '🎲', modEffect: 'script', modN: 1, modCode: MOD_GAME.cards[3].code },
        { id: cardSeq++, color: 'red', type: 'num', value: 2 }, { id: cardSeq++, color: 'red', type: 'num', value: 3 }];
      window.__diceP1 = players[1].hand.length;
      window.__diceMe = 2;
      render();
    });
    await page.evaluate(() => { onCardClick(0, document.querySelector('#hand .card')); });
    await page.waitForFunction(() => document.getElementById('colorOverlay').classList.contains('show'), null, { timeout: 3000 });
    await page.click('.color-btn[data-c="blue"]');
    const diceP1 = await page.evaluate(() => window.__diceP1);
    await page.waitForFunction(() => (current === 0 && phase === 'human' && !busy) || (current !== 0 && phase === 'ai' && !busy), null, { timeout: 5000 });
    const dice = await page.evaluate(() => ({ branch: current === 0 ? 'extraTurn' : 'steal', over: gameOver, busy, phase, p1: players[1].hand.length }));
    console.log('命运骰子', JSON.stringify(dice));
    if (dice.over) throw new Error('命运骰子执行异常');
    if (dice.branch === 'steal' && dice.p1 !== diceP1 - 2) throw new Error('骰子抢牌分支不对: ' + dice.p1 + ' vs ' + diceP1);
    if (dice.branch === 'extraTurn' && dice.p1 !== diceP1) throw new Error('骰子连击分支不该动下家手牌');
    await page.screenshot({ path: path.join(OUT, '52-huahuo-script.png') });
    await page.evaluate(() => { gameOver = true; });

    if (pageErrors.length) throw new Error('页面报错: ' + pageErrors.join(' | '));
    console.log('IMPORT PACK TEST OK | pageerrors:', pageErrors.length);
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e => { console.error('TEST FAILED:', e.message); process.exit(1); });
