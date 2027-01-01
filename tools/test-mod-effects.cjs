#!/usr/bin/env node
/* 创意工坊 3.0 新效果实测：连击 / 喂牌 / 补给 / 全场补给 / 大劫掠 / 偷N张 / 大洗牌 / 时空回溯 + 卡种上限 16
   用法：NODE_PATH=D:/doooo/2026-12-14-18-26-42/node_modules node tools/test-mod-effects.cjs */
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'promo', '.mod-test');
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

    // —— 0. 常量/规范化：卡种上限 16、每种张数上限 6、模板 12 个
    const caps = await page.evaluate(() => {
      const cards = []; for (let i = 0; i < 20; i++) cards.push({ name: '卡' + (i + 1), icon: '✨', color: 'red', effect: 'draw', n: 1, count: 1 });
      const m = modNormMod({ name: '上限测试', cards }, true);
      const c6 = modNormCard({ name: '多张', count: 9 }, true);
      return { len: m.cards.length, count: c6.count, effCount: Object.keys(LM_EFFECTS).length, tpl: MOD_TEMPLATES.length };
    });
    console.log('上限检查', JSON.stringify(caps));
    if (caps.len !== 16) throw new Error('卡种上限应为 16，实际 ' + caps.len);
    if (caps.count !== 6) throw new Error('每种张数上限应为 6，实际 ' + caps.count);
    if (caps.effCount !== 14) throw new Error('效果种类应为 14（含自定义脚本），实际 ' + caps.effCount);
    if (caps.tpl !== 13) throw new Error('模板数应为 13，实际 ' + caps.tpl);

    // —— 1. 工坊模板库 → 用「时空乱流」开一局
    await page.click('#menuMore'); await page.waitForTimeout(300);
    await page.click('#modeMod'); await page.waitForTimeout(400);
    await page.click('.mod-tab[data-modtab="tpl"]'); await page.waitForTimeout(350);
    const tplCount = await page.locator('#modTplList .mod-item').count();
    if (tplCount !== 13) throw new Error('模板库列表应为 13 项，实际 ' + tplCount);
    await page.screenshot({ path: path.join(OUT, '30-templates-12.png') });
    await page.locator('#modTplList .mod-item').filter({ hasText: '时空乱流' }).locator('[data-tpl-use]').click();
    await page.waitForTimeout(400);
    await page.click('#mfSave'); await page.waitForTimeout(600);
    await page.click('.mod-tab[data-modtab="list"]'); await page.waitForTimeout(250);
    await page.locator('#modList .mod-item').filter({ hasText: '时空乱流' }).locator('[data-mod-go]').click();
    await page.waitForFunction(() => typeof phase !== 'undefined' && phase === 'human' && !busy, null, { timeout: 15000 });
    await page.waitForTimeout(250);

    await page.evaluate(() => {
      window.__reset = () => { try { stopTurnTimer(); } catch (e) {} gameOver = false; current = 0; phase = 'human'; busy = false; drawStack = 0; stackType = null; wd4Ctx = null; drewThisTurn = false; currentColor = 'red'; pendingWild = null; };
      window.__modCard = (eff, n, color) => ({ id: cardSeq++, color: color || currentColor, type: 'mod', value: 0, modName: '测' + eff, modIcon: '🧪', modEffect: eff, modN: n || 1 });
      window.__num = (color, val) => ({ id: cardSeq++, color: color || 'red', type: 'num', value: val || 2 });
      window.__playFirst = () => { onCardClick(0, document.querySelector('#hand .card')); };
    });

    // —— 2. extra 连击：出完仍轮到自己
    await page.evaluate(() => { window.__reset(); players[0].hand = [window.__modCard('extra'), window.__num('red', 2), window.__num('red', 3)]; render(); });
    await page.evaluate(() => window.__playFirst());
    await page.waitForFunction(() => players[0].hand.length === 2, null, { timeout: 3000 });
    await page.waitForFunction(() => phase === 'human' && current === 0 && !busy && !gameOver, null, { timeout: 3000 });
    const rExtra = await page.evaluate(() => ({ current, phase, busy }));
    console.log('extra 连击', JSON.stringify(rExtra));
    if (!(rExtra.current === 0 && rExtra.phase === 'human' && !rExtra.busy)) throw new Error('连击未保持自己回合');
    await page.evaluate(() => { gameOver = true; });
    await page.waitForTimeout(150);

    // —— 3. feed 喂牌：下家摸 2 张不跳过
    await page.evaluate(() => { window.__reset(); players[0].hand = [window.__modCard('feed', 2), window.__num('red', 2), window.__num('red', 3)]; players[1].hand = [window.__num('blue', 3)]; window.__f1 = players[1].hand.length; render(); });
    await page.evaluate(() => window.__playFirst());
    await page.waitForFunction(() => current === 1 && phase === 'ai' && players[1].hand.length === window.__f1 + 2, null, { timeout: 4000 });
    console.log('feed 喂牌 ok：下家 +2 且正常轮到下家');
    await page.evaluate(() => { gameOver = true; });
    await page.waitForTimeout(1800);   // 让排队的 aiTurn 在 gameOver=true 下自然返回，避免干扰下个用例

    // —— 4. selfDraw 补给：自己摸 2 张
    await page.evaluate(() => { window.__reset(); players[0].hand = [window.__modCard('selfDraw', 2), window.__num('red', 2), window.__num('red', 3)]; render(); });
    await page.evaluate(() => window.__playFirst());
    await page.waitForFunction(() => players[0].hand.length === 4, null, { timeout: 3000 });
    console.log('selfDraw 补给 ok：出 1 摸 2 → 4 张');
    await page.evaluate(() => { gameOver = true; });
    await page.waitForTimeout(150);

    // —— 5. allDraw 全场补给：全场各摸 2 张
    await page.evaluate(() => {
      window.__reset();
      players[0].hand = [window.__modCard('allDraw', 2), window.__num('red', 2), window.__num('red', 3)];
      players[1].hand = [window.__num('blue', 3)]; players[2].hand = [window.__num('green', 4)]; players[3].hand = [window.__num('yellow', 5)];
      window.__ad = players.map(p => p.hand.length); render();
    });
    await page.evaluate(() => window.__playFirst());
    await page.waitForFunction(() => players[0].hand.length === window.__ad[0] - 1 + 2 && players[1].hand.length === window.__ad[1] + 2 && players[2].hand.length === window.__ad[2] + 2 && players[3].hand.length === window.__ad[3] + 2, null, { timeout: 3000 });
    console.log('allDraw 全场补给 ok');
    await page.evaluate(() => { gameOver = true; });
    await page.waitForTimeout(150);

    // —— 6. steal N 张：从下家偷 2 张
    await page.evaluate(() => { window.__reset(); players[0].hand = [window.__modCard('steal', 2), window.__num('red', 2), window.__num('red', 3)]; players[1].hand = [window.__num('blue', 3), window.__num('blue', 4), window.__num('blue', 5)]; render(); });
    await page.evaluate(() => window.__playFirst());
    await page.waitForFunction(() => players[0].hand.length === 4 && players[1].hand.length === 1, null, { timeout: 3000 });
    console.log('steal N=2 ok：自己 2+2=4，下家 3-2=1');
    await page.evaluate(() => { gameOver = true; });
    await page.waitForTimeout(150);

    // —— 7. stealAll 大劫掠：每个对手各偷 1 张
    await page.evaluate(() => {
      window.__reset();
      players[0].hand = [window.__modCard('stealAll'), window.__num('red', 2), window.__num('red', 3)];
      players[1].hand = [window.__num('blue', 3)]; players[2].hand = [window.__num('green', 4)]; players[3].hand = [window.__num('yellow', 5)];
      render();
    });
    await page.evaluate(() => window.__playFirst());
    await page.waitForFunction(() => players[0].hand.length === 5 && players[1].hand.length === 0 && players[2].hand.length === 0 && players[3].hand.length === 0, null, { timeout: 3000 });
    console.log('stealAll 大劫掠 ok：自己 2+3=5，三家清空');
    await page.evaluate(() => { gameOver = true; });
    await page.waitForTimeout(150);

    // —— 8. shuffleHands 大洗牌：手牌重洗重分（数组换新 + 张数按原长度 + 总数守恒）
    await page.evaluate(() => {
      window.__reset();
      players[0].hand = [window.__modCard('shuffleHands'), Object.assign(window.__num('red', 2), { _tag: 'A0' }), Object.assign(window.__num('red', 3), { _tag: 'A1' })];
      players[1].hand = [Object.assign(window.__num('blue', 3), { _tag: 'B0' }), Object.assign(window.__num('blue', 4), { _tag: 'B1' })];
      players[2].hand = [Object.assign(window.__num('green', 4), { _tag: 'C0' }), Object.assign(window.__num('green', 5), { _tag: 'C1' })];
      players[3].hand = [Object.assign(window.__num('yellow', 5), { _tag: 'D0' }), Object.assign(window.__num('yellow', 6), { _tag: 'D1' })];
      window.__oldRefs = players.map(p => p.hand);
      window.__tagsBefore = players.reduce((n, p) => n + p.hand.filter(c => c._tag).length, 0);
      render();
    });
    await page.evaluate(() => window.__playFirst());
    await page.waitForFunction(() => players.every((p, i) => p.hand !== window.__oldRefs[i]) && players[0].hand.length === 2 && players[1].hand.length === 2 && players[2].hand.length === 2 && players[3].hand.length === 2, null, { timeout: 3000 });
    const shuf = await page.evaluate(() => ({
      tags: players.reduce((n, p) => n + p.hand.filter(c => c._tag).length, 0),
      before: window.__tagsBefore,
      lens: players.map(p => p.hand.length)
    }));
    console.log('shuffleHands 大洗牌', JSON.stringify(shuf));
    if (shuf.tags !== shuf.before) throw new Error('大洗牌后手牌总数不守恒');
    if (shuf.lens.join(',') !== '2,2,2,2') throw new Error('大洗牌后张数分布不对: ' + shuf.lens);
    await page.evaluate(() => { gameOver = true; });
    await page.waitForTimeout(150);

    // —— 9. recycle 时空回溯：弃牌堆洗回牌堆（顶牌保留）
    await page.evaluate(() => {
      window.__reset();
      discard.push({ id: cardSeq++, color: 'blue', type: 'num', value: 1 }, { id: cardSeq++, color: 'green', type: 'num', value: 2 }, { id: cardSeq++, color: 'yellow', type: 'num', value: 3 });
      window.__rb = { deck: deck.length, discard: discard.length };
      players[0].hand = [window.__modCard('recycle'), window.__num('red', 2), window.__num('red', 3)];
      render();
    });
    await page.evaluate(() => window.__playFirst());
    await page.waitForFunction(() => discard.length === 1 && deck.length === window.__rb.deck + window.__rb.discard, null, { timeout: 3000 });
    const rc = await page.evaluate(() => ({ deck: deck.length, discard: discard.length, before: window.__rb, topType: discard[0].type }));
    console.log('recycle 时空回溯', JSON.stringify(rc));
    if (rc.discard !== 1 || rc.topType !== 'mod') throw new Error('时空回溯后弃牌堆应只剩刚出的顶牌');
    await page.evaluate(() => { gameOver = true; });
    await page.waitForTimeout(150);

    if (pageErrors.length) throw new Error('页面报错: ' + pageErrors.join(' | '));
    console.log('MOD EFFECTS TEST OK | pageerrors:', pageErrors.length);
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e => { console.error('TEST FAILED:', e.message); process.exit(1); });
