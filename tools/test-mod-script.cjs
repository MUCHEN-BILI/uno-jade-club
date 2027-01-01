#!/usr/bin/env node
/* 模组卡自定义脚本实测：编辑器脚本框 / 脚本执行（draw+skip / extraTurn / reverse）/ 报错容错 / 导入导出保留代码
   用法：NODE_PATH=D:/doooo/2026-12-14-18-26-42/node_modules node tools/test-mod-script.cjs */
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'promo', '.mod-test');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

const MIME = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const SCRIPT_CODE = "api.draw(api.next, 2);\napi.skip();\napi.toast('脚本跑通了');";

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

    // —— 1. 模板库 13 个；「炼金工坊」载入后脚本卡代码预填
    await page.click('.mod-tab[data-modtab="tpl"]'); await page.waitForTimeout(350);
    const tplCount = await page.locator('#modTplList .mod-item').count();
    if (tplCount !== 13) throw new Error('模板库应为 13 项，实际 ' + tplCount);
    await page.locator('#modTplList .mod-item').filter({ hasText: '炼金工坊' }).locator('[data-tpl-use]').click();
    await page.waitForTimeout(400);
    const taInfo = await page.evaluate(() => {
      const tas = [...document.querySelectorAll('#mfCards textarea.mf-c-code')];
      return { n: tas.length, first: (tas[0] || {}).value || '' };
    });
    console.log('炼金工坊脚本卡', JSON.stringify({ n: taInfo.n, hasApi: taInfo.first.includes('api.handCount') }));
    if (taInfo.n !== 3 || !taInfo.first.includes('api.handCount')) throw new Error('脚本模板载入后代码框不对');

    // —— 2. 手动新建脚本模组（UI 路径）
    await page.click('.mod-tab[data-modtab="edit"]'); await page.waitForTimeout(300);
    await page.fill('#mfName', '脚本试验场');
    await page.fill('#mfCards .mf-card:nth-child(1) .mf-c-name', '试脚本');
    await page.selectOption('#mfCards .mf-card:nth-child(1) .mf-c-effect', 'script');
    await page.waitForTimeout(250);
    const taN = await page.locator('#mfCards .mf-card:nth-child(1) textarea.mf-c-code').count();
    if (taN !== 1) throw new Error('选「自定义脚本」后未出现代码框');
    await page.fill('#mfCards .mf-card:nth-child(1) textarea.mf-c-code', SCRIPT_CODE);
    await page.screenshot({ path: path.join(OUT, '40-script-editor.png') });
    await page.click('#mfSave'); await page.waitForTimeout(600);
    const dbg = await page.evaluate(() => JSON.stringify((LOCAL_MODS.mods[0] || {}).cards || [], null, 0).slice(0, 400));
    console.log('保存后首模组卡', dbg);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('uno_local_mods_v1') || 'null'));
    if (!saved || !saved.mods.length || saved.mods[0].cards[0].effect !== 'script' || !saved.mods[0].cards[0].code.includes('api.skip')) throw new Error('脚本代码未保存进本地模组');
    console.log('脚本模组已保存，代码长度', saved.mods[0].cards[0].code.length);

    // —— 3. 开局执行脚本：draw 下家 2 张 + skip（0 → 跳到 2）
    await page.click('.mod-tab[data-modtab="list"]'); await page.waitForTimeout(250);
    await page.locator('#modList .mod-item').filter({ hasText: '脚本试验场' }).locator('[data-mod-go]').click();
    await page.waitForFunction(() => typeof phase !== 'undefined' && phase === 'human' && !busy, null, { timeout: 15000 });
    await page.waitForTimeout(250);
    await page.evaluate(() => {
      try { stopTurnTimer(); } catch (e) {}
      gameOver = false; current = 0; phase = 'human'; busy = false; drawStack = 0; stackType = null; wd4Ctx = null; drewThisTurn = false; currentColor = 'red'; pendingWild = null;
      players[0].hand = [{ id: cardSeq++, color: 'red', type: 'mod', value: 0, modName: '测script', modIcon: '🧪', modEffect: 'script', modN: 1, modCode: 'api.draw(api.next, 2);\napi.skip();' },
        { id: cardSeq++, color: 'red', type: 'num', value: 2 }, { id: cardSeq++, color: 'red', type: 'num', value: 3 }];
      window.__f1 = players[1].hand.length;
      render();
    });
    await page.evaluate(() => { onCardClick(0, document.querySelector('#hand .card')); });
    await page.waitForFunction(() => current === 2 && phase === 'ai' && players[1].hand.length === window.__f1 + 2, null, { timeout: 4000 });
    console.log('脚本执行 ok：下家 +2 且跳过下家（0→2）');
    await page.evaluate(() => { gameOver = true; });
    await page.waitForTimeout(1900);

    // —— 4. extraTurn / reverse / 报错容错
    await page.evaluate(() => {
      try { stopTurnTimer(); } catch (e) {}
      gameOver = false; current = 0; phase = 'human'; busy = false; drawStack = 0; stackType = null; wd4Ctx = null; drewThisTurn = false; currentColor = 'red'; pendingWild = null;
      players[0].hand = [{ id: cardSeq++, color: 'red', type: 'mod', value: 0, modName: '连击', modIcon: '⚡', modEffect: 'script', modN: 1, modCode: 'api.extraTurn();' },
        { id: cardSeq++, color: 'red', type: 'num', value: 2 }, { id: cardSeq++, color: 'red', type: 'num', value: 3 }];
      render();
    });
    await page.evaluate(() => { onCardClick(0, document.querySelector('#hand .card')); });
    await page.waitForFunction(() => phase === 'human' && current === 0 && !busy && !gameOver && players[0].hand.length === 2, null, { timeout: 3000 });
    console.log('extraTurn 脚本 ok：仍是自己回合');

    await page.evaluate(() => {
      try { stopTurnTimer(); } catch (e) {}
      gameOver = false; current = 0; phase = 'human'; busy = false; drawStack = 0; stackType = null; wd4Ctx = null; drewThisTurn = false; currentColor = 'red'; pendingWild = null;
      window.__dir0 = dir;
      players[0].hand = [{ id: cardSeq++, color: 'red', type: 'mod', value: 0, modName: '反向', modIcon: '🔄', modEffect: 'script', modN: 1, modCode: 'api.reverse();' },
        { id: cardSeq++, color: 'red', type: 'num', value: 2 }, { id: cardSeq++, color: 'red', type: 'num', value: 3 }];
      render();
    });
    await page.evaluate(() => { onCardClick(0, document.querySelector('#hand .card')); });
    await page.waitForFunction(() => dir !== window.__dir0 && players[0].hand.length === 2, null, { timeout: 3000 });
    console.log('reverse 脚本 ok：方向已翻转');

    // —— chosenColor：wild 脚本卡可读到玩家刚选的颜色
    await page.evaluate(() => {
      try { stopTurnTimer(); } catch (e) {}
      gameOver = false; current = 0; phase = 'human'; busy = false; drawStack = 0; stackType = null; wd4Ctx = null; drewThisTurn = false; currentColor = 'red'; pendingWild = null; dir = 1;
      players[0].hand = [{ id: cardSeq++, color: 'wild', type: 'mod', value: 0, modName: '变色', modIcon: '🌈', modEffect: 'script', modN: 1, modCode: 'api.toast(api.chosenColor);' },
        { id: cardSeq++, color: 'red', type: 'num', value: 2 }, { id: cardSeq++, color: 'red', type: 'num', value: 3 }];
      render();
    });
    await page.evaluate(() => { onCardClick(0, document.querySelector('#hand .card')); });
    await page.waitForFunction(() => document.getElementById('colorOverlay').classList.contains('show'), null, { timeout: 3000 });
    await page.click('.color-btn[data-c="green"]');
    await page.waitForFunction(() => players[0].hand.length === 2, null, { timeout: 3000 });
    await page.waitForTimeout(150);
    const cc = await page.evaluate(() => (document.getElementById('toast').textContent || '').trim());
    console.log('chosenColor 脚本', JSON.stringify(cc));
    if (cc !== 'green') throw new Error('api.chosenColor 未返回玩家选的颜色: ' + cc);
    await page.evaluate(() => { gameOver = true; });
    await page.waitForTimeout(1900);
    await page.evaluate(() => { gameOver = true; });
    await page.waitForTimeout(1900);   // 让上一步排下的 AI 延时调用在 gameOver=true 下自然结束

    await page.evaluate(() => {
      try { stopTurnTimer(); } catch (e) {}
      gameOver = false; current = 0; phase = 'human'; busy = false; drawStack = 0; stackType = null; wd4Ctx = null; drewThisTurn = false; currentColor = 'red'; pendingWild = null; dir = 1;
      players[0].hand = [{ id: cardSeq++, color: 'red', type: 'mod', value: 0, modName: '坏脚本', modIcon: '💥', modEffect: 'script', modN: 1, modCode: 'api.notExist();' },
        { id: cardSeq++, color: 'red', type: 'num', value: 2 }, { id: cardSeq++, color: 'red', type: 'num', value: 3 }];
      render();
    });
    await page.evaluate(() => { onCardClick(0, document.querySelector('#hand .card')); });
    await page.waitForTimeout(1500);
    const dbgErr = await page.evaluate(() => ({ current, phase, busy, over: gameOver, hand: players[0].hand.length, toast: (document.getElementById('toast').textContent || '').slice(0, 40), dirNow: dir }));
    console.log('报错用例状态', JSON.stringify(dbgErr));
    await page.waitForFunction(() => current === 1 && players[0].hand.length === 2, null, { timeout: 4000 });
    const errToast = await page.evaluate(() => (document.getElementById('toast').textContent || ''));
    console.log('报错容错', JSON.stringify({ toast: errToast.slice(0, 30) }));
    if (!errToast.includes('出错')) throw new Error('脚本报错未提示');
    await page.evaluate(() => { gameOver = true; });

    // —— 5. 导入导出保留代码
    await page.evaluate(() => { gameOver = true; phase = 'menu'; gen++; try { clearTableStage(); } catch (e) {} if (MOD_SANDBOX.active) { modSandboxExit(); gameMode = 'classic'; } $('menuOverlay').classList.add('show'); });
    await page.waitForTimeout(400);
    await page.click('#menuMore'); await page.waitForTimeout(300);
    await page.click('#modeMod'); await page.waitForTimeout(400);
    await page.click('.mod-tab[data-modtab="io"]'); await page.waitForTimeout(300);
    const dlPromise = page.waitForEvent('download', { timeout: 6000 });
    await page.click('#modExportBtn');
    const dl = await dlPromise;
    const exported = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
    const expScript = (exported.mods[0].cards || []).find(c => c.effect === 'script');
    console.log('导出含脚本代码', !!(expScript && expScript.code && expScript.code.includes('api.skip')));
    if (!(expScript && expScript.code && expScript.code.includes('api.skip'))) throw new Error('导出的模组包丢失脚本代码');
    await page.fill('#modPaste', JSON.stringify(exported));
    await page.click('#modPasteBtn'); await page.waitForTimeout(500);
    const reImport = await page.evaluate(() => {
      const m = LOCAL_MODS.mods.filter(x => x.name === '脚本试验场');
      return m.length && m.every(x => x.cards.some(c => c.effect === 'script' && c.code && c.code.includes('api.skip')));
    });
    if (!reImport) throw new Error('粘贴导入后脚本代码丢失');
    console.log('粘贴导入后脚本代码保留 ok');

    if (pageErrors.length) throw new Error('页面报错: ' + pageErrors.join(' | '));
    console.log('MOD SCRIPT TEST OK | pageerrors:', pageErrors.length);
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e => { console.error('TEST FAILED:', e.message); process.exit(1); });
