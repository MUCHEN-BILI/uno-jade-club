#!/usr/bin/env node
/* 创意工坊 2.0 规则模板实测：模板库填充 / 官方原版(禁叠) / 全万能牌堆 / 0 传牌 / 7 换手 / UNO 关闭 / 回合时长
   用法：NODE_PATH=D:/doooo/2026-12-14-18-26-42/node_modules node tools/test-mod-rules.cjs */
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

    const openWorkshop = async () => {
      await page.click('#menuMore'); await page.waitForTimeout(300);
      await page.click('#modeMod'); await page.waitForTimeout(400);
    };
    const useTemplate = async (name) => {
      await page.click('.mod-tab[data-modtab="tpl"]'); await page.waitForTimeout(300);
      await page.locator('#modTplList .mod-item').filter({ hasText: name }).locator('[data-tpl-use]').click();
      await page.waitForTimeout(400);
      await page.click('#mfSave'); await page.waitForTimeout(600);
    };
    const startMod = async (name) => {
      await page.click('.mod-tab[data-modtab="list"]'); await page.waitForTimeout(250);
      await page.locator('#modList .mod-item').filter({ hasText: name }).locator('[data-mod-go]').click();
      await page.waitForFunction(() => typeof phase !== 'undefined' && phase === 'human' && !busy, null, { timeout: 15000 });
      await page.waitForTimeout(250);
    };
    const backToHall = async () => {
      await page.evaluate(() => { try { endRound(0); } catch (e) {} });
      await page.waitForTimeout(1000);
      await page.click('#backMenuBtn'); await page.waitForTimeout(600);
    };

    // —— 1. 模板库
    await openWorkshop();
    await page.click('.mod-tab[data-modtab="tpl"]');
    await page.waitForTimeout(350);
    const tplCount = await page.locator('#modTplList .mod-item').count();
    console.log('模板库模板数', tplCount);
    if (tplCount !== 13) throw new Error('模板库应有 13 个模板，实际 ' + tplCount);
    await page.screenshot({ path: path.join(OUT, '20-templates.png') });

    // 编辑页「规则模板」下拉：只套规则，不动名字/卡牌
    await page.click('.mod-tab[data-modtab="edit"]'); await page.waitForTimeout(300);
    await page.selectOption('#mfTpl', 'allwild'); await page.waitForTimeout(350);
    const drop = await page.evaluate(() => ({
      deck: document.getElementById('mfDeck').value, turn: document.getElementById('mfTurn').value,
      name: document.getElementById('mfName').value, cards: document.querySelectorAll('#mfCards .mf-card').length,
      tplVal: document.getElementById('mfTpl').value
    }));
    console.log('编辑页下拉套规则', JSON.stringify(drop));
    if (drop.deck !== 'allwild' || drop.turn !== '20' || drop.name !== '' || drop.cards !== 1) throw new Error('规则模板下拉误改了名字/卡牌或没套上规则');
    await page.click('.mod-tab[data-modtab="tpl"]'); await page.waitForTimeout(300);

    // 用「官方原版规则」模板 → 检查表单填充
    await page.locator('#modTplList .mod-item').filter({ hasText: '官方原版规则' }).locator('[data-tpl-use]').click();
    await page.waitForTimeout(400);
    const formA = await page.evaluate(() => ({
      name: document.getElementById('mfName').value,
      hand: document.getElementById('mfHand').value,
      deck: document.getElementById('mfDeck').value,
      stack: document.getElementById('mfStack').value,
      challenge: document.getElementById('mfChallenge').checked,
      uno: document.getElementById('mfUno').checked,
      zero: document.getElementById('mfZero').checked,
      seven: document.getElementById('mfSeven').checked,
      turn: document.getElementById('mfTurn').value,
      cardRows: document.querySelectorAll('#mfCards .mf-card').length
    }));
    console.log('官方原版模板填充', JSON.stringify(formA));
    if (formA.name !== '官方原版规则' || formA.stack !== 'none' || !formA.challenge || !formA.uno || formA.zero || formA.seven || formA.cardRows !== 0) throw new Error('模板填充不对');
    await page.screenshot({ path: path.join(OUT, '21-editor-rules.png') });
    await page.click('#mfSave'); await page.waitForTimeout(600);
    const savedNames = await page.locator('#modList .mod-item .mi-name').allTextContents();
    if (!savedNames.includes('官方原版规则')) throw new Error('官方原版模板未保存成功: ' + savedNames);
    // 规则摘要应含 禁止叠加
    const descA = await page.locator('#modList .mod-item').filter({ hasText: '官方原版规则' }).locator('.mi-desc').textContent();
    console.log('官方原版列表摘要', descA);
    if (!/禁止叠加/.test(descA)) throw new Error('列表规则摘要未显示禁止叠加');

    // —— 2. 官方原版开局：禁叠
    await startMod('官方原版规则');
    const gm1 = await page.evaluate(() => ({
      name: MOD_GAME && MOD_GAME.name, stack: MOD_GAME && MOD_GAME.rules && MOD_GAME.rules.stack,
      cards: MOD_GAME && MOD_GAME.cards && MOD_GAME.cards.length,
      total: deck.length + discard.length + players.reduce((n, p) => n + p.hand.length, 0),
      stackTest: (() => {
        const c1 = { id: cardSeq++, color: currentColor, type: 'draw2' };
        const c2 = { id: cardSeq++, color: 'wild', type: 'wd4' };
        drawStack = 2; stackType = 'draw2';
        const inMod = { c1: canPlay(c1), c2: canPlay(c2) };
        const gm = gameMode; gameMode = 'classic';
        const inClassic = { c1: canPlay(c1), c2: canPlay(c2) };
        gameMode = gm; drawStack = 0; stackType = null;
        return { inMod, inClassic };
      })()
    }));
    console.log('官方原版局', JSON.stringify(gm1));
    if (gm1.stack !== 'none' || gm1.cards !== 0) throw new Error('官方原版规则未生效');
    if (gm1.total !== 108) throw new Error('官方原版应为标准 108 张，实际 ' + gm1.total);
    if (gm1.stackTest.inMod.c1 || gm1.stackTest.inMod.c2) throw new Error('禁止叠加未生效');
    if (!gm1.stackTest.inClassic.c1 || !gm1.stackTest.inClassic.c2) throw new Error('经典模式叠加被误伤');
    await backToHall();

    // —— 3. 全万能派对
    await openWorkshop();
    await useTemplate('全万能派对');
    await startMod('全万能派对');
    const gm2 = await page.evaluate(() => ({
      deck: MOD_GAME && MOD_GAME.deck,
      turn: MOD_GAME && MOD_GAME.rules && MOD_GAME.rules.turnTime,
      hand: players[0].hand.length,
      handAllWildMod: players[0].hand.every(c => c.type === 'mod' && c.color === 'wild'),
      handAllPlayable: players[0].hand.every(c => canPlay(c)),
      deckNonMod: deck.filter(c => c.type !== 'mod').length,
      total: deck.length + discard.length + players.reduce((n, p) => n + p.hand.length, 0),
      remainMs: turnDeadline - Date.now(),
      topType: discard[discard.length - 1].type
    }));
    console.log('全万能派对局', JSON.stringify(gm2));
    if (gm2.deck !== 'allwild' || gm2.turn !== 20) throw new Error('全万能模板规则未生效');
    if (gm2.hand !== 7 || !gm2.handAllWildMod || !gm2.handAllPlayable) throw new Error('全万能牌堆手牌不对');
    if (gm2.deckNonMod !== 0) throw new Error('全万能牌堆里混入了标准牌: ' + gm2.deckNonMod);
    if (gm2.total !== 89) throw new Error('全万能牌堆总数应为 84+4 张 + 1 张兜底数字顶牌=89，实际 ' + gm2.total);
    if (!(gm2.remainMs > 15000)) throw new Error('20 秒回合时长未生效: ' + gm2.remainMs);
    await page.screenshot({ path: path.join(OUT, '22-allwild-table.png') });
    await backToHall();

    // —— 4. 0-7 大乱斗：0 传牌 / 7 换手
    await openWorkshop();
    await useTemplate('0-7 大乱斗');
    await startMod('0-7 大乱斗');
    const rules0 = await page.evaluate(() => ({ zp: MOD_GAME.rules.zeroPass, sw: MOD_GAME.rules.sevenSwap }));
    if (!rules0.zp || !rules0.sw) throw new Error('0-7 模板规则未生效');

    // 4a. 0 传牌
    await page.evaluate(() => {
      try { stopTurnTimer(); } catch (e) {}
      gameOver = false; current = 0; phase = 'human'; busy = false; drawStack = 0; stackType = null; wd4Ctx = null; drewThisTurn = false;
      currentColor = 'red';
      players[0].hand = [{ id: cardSeq++, color: 'red', type: 'num', value: 0, _tag: 'P0' }, { id: cardSeq++, color: 'red', type: 'num', value: 2, _tag: 'P0b' }];
      players[1].hand = [{ id: cardSeq++, color: 'blue', type: 'num', value: 1, _tag: 'P1' }];
      players[2].hand = [{ id: cardSeq++, color: 'green', type: 'num', value: 2, _tag: 'P2' }];
      players[3].hand = [{ id: cardSeq++, color: 'yellow', type: 'num', value: 3, _tag: 'P3' }];
      render();
    });
    await page.evaluate(() => { onCardClick(0, document.querySelector('#hand .card')); });
    await page.waitForFunction(() => players[0].hand.some(c => c._tag === 'P3'), null, { timeout: 4000 });
    const z = await page.evaluate(() => ({
      p0: players[0].hand.map(c => c._tag).join(','), p1: players[1].hand.map(c => c._tag).join(','),
      p2: players[2].hand.map(c => c._tag).join(','), p3: players[3].hand.map(c => c._tag).join(','), over: gameOver
    }));
    console.log('0 传牌后', JSON.stringify(z));
    if (z.p1 !== 'P0b' || z.p2 !== 'P1' || z.p3 !== 'P2' || z.p0 !== 'P3') throw new Error('0 传牌轮转方向不对');
    if (z.over) throw new Error('0 传牌不应结束对局');
    await page.evaluate(() => { gameOver = true; });
    await page.waitForTimeout(200);

    // 4b. 7 换手（与下家）
    await page.evaluate(() => {
      try { stopTurnTimer(); } catch (e) {}
      gameOver = false; current = 0; phase = 'human'; busy = false; drawStack = 0; stackType = null; wd4Ctx = null; drewThisTurn = false;
      currentColor = 'red';
      players[0].hand = [{ id: cardSeq++, color: 'red', type: 'num', value: 7, _tag: 'Q0' }, { id: cardSeq++, color: 'red', type: 'num', value: 2, _tag: 'Q0b' }];
      players[1].hand = [{ id: cardSeq++, color: 'blue', type: 'num', value: 3, _tag: 'Q1a' }, { id: cardSeq++, color: 'blue', type: 'num', value: 4, _tag: 'Q1b' }];
      render();
    });
    await page.evaluate(() => { onCardClick(0, document.querySelector('#hand .card')); });
    await page.waitForFunction(() => players[0].hand.some(c => c._tag === 'Q1a'), null, { timeout: 4000 });
    const sw = await page.evaluate(() => ({
      p0: players[0].hand.map(c => c._tag).join(','), p1: players[1].hand.map(c => c._tag).join(','), over: gameOver
    }));
    console.log('7 换手后', JSON.stringify(sw));
    if (sw.p0 !== 'Q1a,Q1b' || sw.p1 !== 'Q0b') throw new Error('7 换手结果不对');
    await page.evaluate(() => { gameOver = true; });
    await page.waitForTimeout(200);
    await backToHall();

    // —— 5. 无压力休闲：无质疑 / 免喊 UNO / 45 秒
    await openWorkshop();
    await useTemplate('无压力休闲');
    await startMod('无压力休闲');
    const gm4 = await page.evaluate(() => ({
      rules: MOD_GAME.rules, allowChallenge: wd4ChallengeAllowed(),
      remainMs: turnDeadline - Date.now()
    }));
    console.log('无压力休闲局', JSON.stringify(gm4));
    if (gm4.rules.challenge !== false || gm4.rules.uno !== false || gm4.rules.turnTime !== 45) throw new Error('无压力休闲规则未生效');
    if (gm4.allowChallenge) throw new Error('关闭质疑后 wd4ChallengeAllowed 应为 false');
    if (!(gm4.remainMs > 35000)) throw new Error('45 秒回合时长未生效: ' + gm4.remainMs);
    // 质疑按钮不出现
    const showBtn = await page.evaluate(() => {
      drawStack = 4; stackType = 'wd4'; wd4Ctx = { by: 1, prevColor: 'red' }; current = 0; phase = 'human'; busy = false; render();
      const s = document.getElementById('challengeBtn').classList.contains('show');
      drawStack = 0; stackType = null; wd4Ctx = null; render();
      return s;
    });
    if (showBtn) throw new Error('关闭质疑后仍显示质疑按钮');
    // 免喊 UNO：出掉一张剩 1 张不触发 UNO
    await page.evaluate(() => {
      try { stopTurnTimer(); } catch (e) {}
      gameOver = false; current = 0; phase = 'human'; busy = false; drawStack = 0; stackType = null; wd4Ctx = null; drewThisTurn = false;
      currentColor = 'red';
      players[0].hand = [{ id: cardSeq++, color: 'red', type: 'num', value: 5 }, { id: cardSeq++, color: 'red', type: 'num', value: 6 }];
      render();
    });
    await page.evaluate(() => { onCardClick(0, document.querySelector('#hand .card')); });
    await page.waitForFunction(() => players[0].hand.length === 1, null, { timeout: 4000 });
    await page.waitForTimeout(250);
    const unoOff = await page.evaluate(() => ({
      active: unoCall.active, btn: document.getElementById('unoCallBtn').classList.contains('show'), over: gameOver
    }));
    console.log('免喊 UNO 状态', JSON.stringify(unoOff));
    if (unoOff.active || unoOff.btn) throw new Error('关闭喊 UNO 后仍触发 UNO 流程');
    if (unoOff.over) throw new Error('出掉一张不该结束对局');
    await page.evaluate(() => { gameOver = true; });

    if (pageErrors.length) throw new Error('页面报错: ' + pageErrors.join(' | '));
    console.log('MOD RULES TEST OK | pageerrors:', pageErrors.length);
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e => { console.error('TEST FAILED:', e.message); process.exit(1); });
