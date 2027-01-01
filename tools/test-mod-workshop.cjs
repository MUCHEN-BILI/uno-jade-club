#!/usr/bin/env node
/* 创意工坊浏览器实测：建模组 / 导入导出 / 开模组局 / 沙箱拦截 / 零上传断言
   用法：NODE_PATH=D:/doooo/2026-12-14-18-26-42/node_modules node tools/test-mod-workshop.cjs */
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'promo', '.mod-test');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

const MIME = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };

// 模组包（外部导入用）
const PACK1 = { unoLocalMods: 1, mods: [{ name: '导入来的模组', hand: 6, cards: [
  { icon: '🎁', name: '礼包', color: 'green', effect: 'draw', n: 2, count: 1 },
  { icon: '🔁', name: '折返', color: 'yellow', effect: 'reverse', n: 1, count: 2 }
] }] };
const PACK2 = { mods: [{ name: '文件导入包', hand: 8, cards: [
  { icon: '🃏', name: '恶作剧', color: 'wild', effect: 'wild', n: 1, count: 2 }
] }] };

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
  const errors = [];
  const pageErrors = [];
  const requests = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    await page.route('https://s1.hdslb.com/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
    // 拦截所有外站请求（除本地静态），用于断言模组流程零外发
    await page.route('**/*', route => {
      const u = route.request().url();
      if (u.startsWith(base) || u.startsWith('data:') || u.startsWith('blob:')) return route.continue();
      requests.push(u);
      return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    });
    await page.addInitScript(() => {
      window.__safetyMode = 'pass';
      window.__safetyCalls = [];
      window.__cloudCalls = 0;
      window.__cloudPayloads = [];
      window.__scoreCalls = 0;
      window.toy = {
        isSupport: async () => true,
        checkInputSafety: async (req) => {
          window.__safetyCalls.push(req && req.text || '');
          if (window.__safetyMode === 'reject') return { passed: false, status: 'rejected' };
          if (window.__safetyMode === 'unavailable') return { passed: false, status: 'unavailable' };
          return { passed: true, status: 'ok' };
        },
        setCloudStorage: async (payload) => { window.__cloudCalls++; try{window.__cloudPayloads.push(JSON.stringify(payload||{})); if(window.MOD_SANDBOX&&window.MOD_SANDBOX.active)window.__cloudInSandbox=(window.__cloudInSandbox||0)+1;}catch(e){} return {}; },
        getCloudStorage: async () => ({}),
        submitScore: async () => { window.__scoreCalls++; return {}; },
        getUserProfile: async () => ({})
      };
    });
    page.on('pageerror', e => pageErrors.push('PAGEERROR: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });

    await page.goto(base + '/', { waitUntil: 'load' });
    await page.evaluate(() => {
      localStorage.setItem('uno_save_v1', JSON.stringify({
        beans: 500, wins: 3, losses: 2, name: '测试牌友', toySynced: true,
        tutorial: 'old', tutGameDone: true, voted: 0,
        toyOpenId: 'mod-test-openid-001', owned: { skins: ['classic'], frames: [], titles: [] },
        equipped: { skin: 'classic', frame: '', title: '' }
      }));
      localStorage.removeItem('uno_local_mods_v1');
    });
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(900);
    if (!await page.locator('#menuOverlay').evaluate(e => e.classList.contains('show'))) throw new Error('未进入主菜单');
    await page.screenshot({ path: path.join(OUT, '01-hall.png') });

    // 更多玩法 → 三张卡
    await page.click('#menuMore');
    await page.waitForTimeout(450);
    const modeCards = await page.locator('#modeOverlay .mode-card').count();
    console.log('更多玩法卡片数', modeCards);
    if (modeCards !== 3) throw new Error('更多玩法应有 3 张卡，实际 ' + modeCards);
    await page.screenshot({ path: path.join(OUT, '02-more-modes.png') });

    // 进创意工坊
    await page.click('#modeMod');
    await page.waitForTimeout(500);
    if (!await page.locator('#modOverlay').evaluate(e => e.classList.contains('show'))) throw new Error('创意工坊未打开');
    await page.screenshot({ path: path.join(OUT, '03-workshop-empty.png') });

    // 记录进入工坊前的存档快照与网络计数起点
    const saveBefore = await page.evaluate(() => JSON.stringify(SAVE));
    const reqStart = requests.length;
    const cloudStart = await page.evaluate(() => window.__cloudCalls);
    const scoreStart = await page.evaluate(() => window.__scoreCalls);

    // 新建模组
    await page.click('.mod-tab[data-modtab="edit"]');
    await page.waitForTimeout(300);
    await page.fill('#mfName', '我的实验场');
    await page.selectOption('#mfHand', '6');
    await page.fill('#mfCards .mf-card:nth-child(1) .mf-c-name', '黑洞');
    await page.fill('#mfCards .mf-card:nth-child(1) .mf-c-icon', '💥');
    await page.selectOption('#mfCards .mf-card:nth-child(1) .mf-c-color', 'blue');
    await page.selectOption('#mfCards .mf-card:nth-child(1) .mf-c-effect', 'draw');
    await page.fill('#mfCards .mf-card:nth-child(1) .mf-c-n', '3');
    await page.fill('#mfCards .mf-card:nth-child(1) .mf-c-count', '2');
    await page.click('#mfAddCard');
    await page.waitForTimeout(200);
    await page.fill('#mfCards .mf-card:nth-child(2) .mf-c-name', '传送');
    await page.fill('#mfCards .mf-card:nth-child(2) .mf-c-icon', '🌀');
    await page.selectOption('#mfCards .mf-card:nth-child(2) .mf-c-color', 'wild');
    await page.selectOption('#mfCards .mf-card:nth-child(2) .mf-c-effect', 'swap');
    await page.fill('#mfCards .mf-card:nth-child(2) .mf-c-count', '2');
    await page.screenshot({ path: path.join(OUT, '04-editor.png') });
    await page.click('#mfSave');
    await page.waitForTimeout(700);
    const modCount1 = await page.locator('#modList .mod-item').count();
    console.log('保存后模组数', modCount1, '| 安全检测调用', await page.evaluate(() => window.__safetyCalls.length));
    if (modCount1 !== 1) throw new Error('新建模组未出现在列表');
    const safetyText = await page.evaluate(() => window.__safetyCalls[0] || '');
    if (!safetyText.includes('我的实验场') || !safetyText.includes('黑洞')) throw new Error('内容安全检测没有带上模组名/卡名: ' + safetyText);
    const lsState = await page.evaluate(() => ({
      mods: JSON.parse(localStorage.getItem('uno_local_mods_v1') || 'null'),
      save: localStorage.getItem('uno_save_v1')
    }));
    if (!lsState.mods || !lsState.mods.mods || lsState.mods.mods.length !== 1) throw new Error('模组未写入独立本地 key');
    if (lsState.save.includes('我的实验场') || lsState.save.includes('uno_local_mods')) throw new Error('模组泄露进了 SAVE');
    await page.screenshot({ path: path.join(OUT, '05-list.png') });

    // 检测被拒时不保存
    await page.click('.mod-tab[data-modtab="edit"]');
    await page.evaluate(() => { window.__safetyMode = 'reject'; });
    await page.fill('#mfName', '拒绝测试');
    await page.fill('#mfCards .mf-card:nth-child(1) .mf-c-name', '坏卡');
    await page.click('#mfSave');
    await page.waitForTimeout(500);
    const modCountReject = await page.evaluate(() => LOCAL_MODS.mods.length);
    console.log('检测被拒后模组数', modCountReject);
    if (modCountReject !== 1) throw new Error('安全检测被拒仍保存了模组');
    await page.evaluate(() => { window.__safetyMode = 'pass'; });
    await page.click('#mfCancel');
    await page.waitForTimeout(200);

    // 导入导出 tab：示例 + 粘贴 + 文件 + 导出
    await page.click('.mod-tab[data-modtab="io"]');
    await page.waitForTimeout(250);
    await page.click('#modSampleBtn');
    await page.waitForTimeout(350);
    await page.fill('#modPaste', JSON.stringify(PACK1));
    await page.click('#modPasteBtn');
    await page.waitForTimeout(350);
    await page.setInputFiles('#modFile', { name: 'pack2.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(PACK2)) });
    await page.waitForTimeout(500);
    await page.click('.mod-tab[data-modtab="list"]');
    await page.waitForTimeout(300);
    const names = await page.locator('#modList .mod-item .mi-name').allTextContents();
    console.log('导入后列表', names);
    for (const n of ['我的实验场', '传送实验场', '导入来的模组', '文件导入包']) {
      if (!names.includes(n)) throw new Error('列表缺少模组: ' + n);
    }
    await page.screenshot({ path: path.join(OUT, '06-list-full.png') });

    // 导出全部模组（Blob 下载）
    await page.click('.mod-tab[data-modtab="io"]');
    await page.waitForTimeout(200);
    const dlPromise = page.waitForEvent('download', { timeout: 6000 });
    await page.click('#modExportBtn');
    const dl = await dlPromise;
    const dlPath = await dl.path();
    const dlText = fs.readFileSync(dlPath, 'utf8');
    const dlObj = JSON.parse(dlText);
    console.log('导出文件名', dl.suggestedFilename(), '| mods', dlObj.mods.length);
    if (dl.suggestedFilename() !== 'uno-local-mods.json' || dlObj.mods.length !== 4) throw new Error('导出文件不对');
    await page.screenshot({ path: path.join(OUT, '07-io.png') });

    // 用「我的实验场」开一局
    await page.click('.mod-tab[data-modtab="list"]');
    await page.waitForTimeout(200);
    await page.locator('#modList .mod-item').filter({ hasText: '我的实验场' }).locator('[data-mod-go]').click();
    await page.waitForFunction(() => typeof phase !== 'undefined' && phase === 'human' && !busy, null, { timeout: 15000 });
    await page.waitForTimeout(400);
    const gameInfo = await page.evaluate(() => ({
      gameMode: gameMode,
      modName: MOD_GAME && MOD_GAME.name,
      sandbox: MOD_SANDBOX.active,
      hand: players[0].hand.length,
      hasModCard: deck.concat(discard, ...players.map(p => p.hand)).some(c => c.type === 'mod'),
      modCardCount: deck.concat(discard, ...players.map(p => p.hand)).filter(c => c.type === 'mod').length,
      phase: phase
    }));
    console.log('模组局状态', JSON.stringify(gameInfo));
    if (gameInfo.gameMode !== 'mod' || !gameInfo.sandbox) throw new Error('未进入模组沙箱局');
    if (gameInfo.hand !== 6) throw new Error('起手牌数应为 6，实际 ' + gameInfo.hand);
    if (!gameInfo.hasModCard || gameInfo.modCardCount !== 4) throw new Error('模组卡未混进牌堆: ' + gameInfo.modCardCount);
    // 塞两张模组卡进手牌，验证卡面渲染
    await page.evaluate(() => {
      players[0].hand.push({ id: cardSeq++, color: 'blue', type: 'mod', value: 0, modName: '黑洞', modIcon: '💥', modEffect: 'draw', modN: 3 });
      players[0].hand.push({ id: cardSeq++, color: 'wild', type: 'mod', value: 0, modName: '传送', modIcon: '🌀', modEffect: 'swap', modN: 1 });
      render();
    });
    await page.waitForTimeout(400);
    const modFace = await page.evaluate(() => {
      const els = document.querySelectorAll('#hand .card.mod-card');
      return { n: els.length, html: els[0] ? els[0].className : '' };
    });
    console.log('手牌模组卡', JSON.stringify(modFace));
    if (modFace.n < 2) throw new Error('模组卡面未渲染出 .mod-card');
    await page.screenshot({ path: path.join(OUT, '08-mod-table.png') });

    // 强制结算：验证零奖励零记录
    await page.evaluate(() => { endRound(0); });
    await page.waitForTimeout(1100);
    const endInfo = await page.evaluate(() => ({
      show: document.getElementById('endOverlay').classList.contains('show'),
      scoreText: document.getElementById('scoreText').textContent,
      lbBtn: getComputedStyle(document.getElementById('lbSubmitBtn')).display,
      beans: SAVE.beans, wins: SAVE.wins, losses: SAVE.losses,
      daily: JSON.stringify(SAVE.daily || null),
      voteGames: SAVE.voteGames || 0
    }));
    console.log('模组局结算', JSON.stringify(endInfo));
    if (!endInfo.show) throw new Error('结算页未弹出');
    if (!/本地模组/.test(endInfo.scoreText)) throw new Error('结算文案未标明本地模组局: ' + endInfo.scoreText);
    if (endInfo.lbBtn !== 'none') throw new Error('模组局不该显示排行榜提交');
    await page.screenshot({ path: path.join(OUT, '09-end.png') });
    const cloudInGame = await page.evaluate(() => window.__cloudInSandbox || 0);
    if (cloudInGame !== 0) throw new Error('模组局沙箱期间触发了云存档上传: ' + cloudInGame);

    // 返回主菜单：存档原样还原
    await page.click('#backMenuBtn');
    await page.waitForTimeout(700);
    const afterExit = await page.evaluate(() => ({
      phase: phase, sandbox: MOD_SANDBOX.active, modGame: MOD_GAME,
      save: JSON.stringify(SAVE), beans: SAVE.beans, wins: SAVE.wins,
      menuShown: document.getElementById('menuOverlay').classList.contains('show')
    }));
    if (afterExit.phase !== 'menu' || !afterExit.menuShown) throw new Error('未回到主菜单');
    if (afterExit.sandbox || afterExit.modGame) throw new Error('沙箱未退出');
    if (afterExit.save !== saveBefore) {
      console.log('before:', saveBefore.slice(0, 400));
      console.log('after :', afterExit.save.slice(0, 400));
      throw new Error('模组局改动了真实存档');
    }
    const modsLeft = await page.evaluate(() => JSON.parse(localStorage.getItem('uno_local_mods_v1')).mods.length);
    if (modsLeft !== 4) throw new Error('模组列表被模组局改动了');
    await page.screenshot({ path: path.join(OUT, '10-back-hall.png') });

    // 零外发断言
    const cloudEnd = await page.evaluate(() => window.__cloudCalls);
    const scoreEnd = await page.evaluate(() => window.__scoreCalls);
    const newReqs = requests.slice(reqStart);
    const cloudPayloads = await page.evaluate(() => window.__cloudPayloads || []);
    console.log('工坊+模组局期间外站请求', newReqs.length, newReqs.slice(0, 5));
    console.log('云存档调用', cloudStart, '→', cloudEnd, '（退出后允许补同步一次）| 排行榜提交', scoreStart, '→', scoreEnd);
    if (newReqs.length) throw new Error('工坊/模组局期间向外发了请求: ' + newReqs.join(', '));
    if (scoreEnd !== scoreStart) throw new Error('模组局触发了排行榜提交');
    if (cloudPayloads.some(p => /我的实验场|传送实验场|导入来的模组|uno_local_mods/.test(p))) throw new Error('云存档 payload 里带上了模组数据');

    if (pageErrors.length) throw new Error('页面报错: ' + pageErrors.join(' | '));

    // 手机横屏布局抽查
    const p2 = await browser.newPage({ viewport: { width: 720, height: 420 }, deviceScaleFactor: 1 });
    await p2.route('https://s1.hdslb.com/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
    await p2.route('**/*', route => {
      const u = route.request().url();
      if (u.startsWith(base) || u.startsWith('data:') || u.startsWith('blob:')) return route.continue();
      return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    });
    await p2.addInitScript(() => {
      window.toy = { isSupport: async () => true, checkInputSafety: async () => ({ passed: true, status: 'ok' }), getCloudStorage: async () => ({}), setCloudStorage: async () => ({}) };
    });
    await p2.goto(base + '/', { waitUntil: 'load' });
    await p2.evaluate(() => {
      localStorage.setItem('uno_save_v1', JSON.stringify({
        beans: 500, wins: 3, losses: 2, name: '测试牌友', toySynced: true,
        tutorial: 'old', tutGameDone: true,
        owned: { skins: ['classic'], frames: [], titles: [] },
        equipped: { skin: 'classic', frame: '', title: '' }
      }));
    });
    await p2.reload({ waitUntil: 'load' });
    await p2.waitForTimeout(700);
    await p2.click('#menuMore');
    await p2.waitForTimeout(350);
    await p2.click('#modeMod');
    await p2.waitForTimeout(450);
    await p2.screenshot({ path: path.join(OUT, '11-mobile-workshop.png') });
    const mob = await p2.evaluate(() => {
      const m = document.querySelector('#modOverlay .modal').getBoundingClientRect();
      const pane = document.getElementById('modPaneList').getBoundingClientRect();
      return { mw: Math.round(m.width), mh: Math.round(m.height), paneH: Math.round(pane.height), vh: window.innerHeight };
    });
    console.log('手机横屏工坊弹窗', JSON.stringify(mob));
    if (mob.mh > mob.vh + 2 || mob.paneH < 40) throw new Error('手机横屏工坊弹窗溢出或列表塌陷');
    await p2.close();

    console.log('MOD WORKSHOP TEST OK | pageerrors:', pageErrors.length, 'console errors:', errors.length);
    if (errors.length) console.log('console:', errors.slice(0, 5));
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e => { console.error('TEST FAILED:', e.message); process.exit(1); });
