#!/usr/bin/env node
/* 开发者「预览全部外观」实测：非神话全解锁 / 神话全跳过 / 卡面动效可看 / 零存档与服务器写入 / 退出还原
   用法：NODE_PATH=D:/doooo/2026-12-14-18-26-42/node_modules node tools/test-dev-skins.cjs */
const fs = require('fs');
const path = require('path');
const http = require('http');
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };

(async () => {
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    const p = path.join(ROOT, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end('{}'); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  });
  await new Promise(z => server.listen(0, '127.0.0.1', z));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    localStorage.setItem('uno_dev_unlocked', '1');
    localStorage.setItem('uno_save_v1', JSON.stringify({
      beans: 500, wins: 1, losses: 0, name: '外观预览测试', tutorial: 'old', tutGameDone: true,
      toySynced: true, toyOpenId: 'oid-dev-preview',
      owned: { skins: ['classic', 'paper'], frames: ['ivory'], titles: ['newbie'] },
      equipped: { skin: 'classic', frame: '', title: '' }, achUo: {}
    }));
    window.__cloudWrites = 0;
    window.__serverPosts = [];
    const origFetch = window.fetch;
    window.fetch = function (url, opt) {
      if (opt && opt.method && opt.method.toUpperCase() !== 'GET') window.__serverPosts.push(String(url));
      return origFetch.apply(this, arguments);
    };
    window.toy = {
      isSupport: async () => true,
      getCloudStorage: async () => ({}),
      setCloudStorage: async () => { window.__cloudWrites++; return { ok: true }; },
      removeCloudStorage: async () => { window.__cloudWrites++; return { ok: true }; },
      getAuthorRelation: async () => ({ status: 'ok', data: { isFollowing: false } }),
      on: () => {}, off: () => {},
      getVideoUserActions: async () => ({ items: [] })
    };
  });

  try {
    await page.goto(base + '/index.html');
    await page.waitForFunction(() => typeof SAVE !== 'undefined' && typeof devPreviewAll !== 'undefined');
    await page.evaluate(() => { document.querySelectorAll('.overlay.show').forEach(e => e.classList.remove('show')); openSettings(); selectSettings(3); });

    const snap = () => page.evaluate(() => ({
      raw: localStorage.getItem('uno_save_v1'),
      cloud: window.__cloudWrites,
      posts: window.__serverPosts.slice(),
      owned: JSON.parse(JSON.stringify(SAVE.owned)),
      equipped: JSON.parse(JSON.stringify(SAVE.equipped))
    }));
    const before = await snap();
    assert.equal(before.equipped.skin, 'classic');
    assert.ok(before.owned.skins.includes('paper'));
    assert.ok(!before.owned.skins.includes('starry'));
    assert.ok(await page.locator('#devPanel.show').count());

    await page.click('#devUnlockAll');
    const on = await snap();
    assert.equal(on.cloud, before.cloud, '开启预览不得写云存档');
    assert.deepEqual(on.posts, before.posts, '开启预览不得请求服务器');
    assert.equal(on.raw, before.raw, '开启预览不得写 localStorage');

    const flags = await page.evaluate(() => ({
      preview: devPreviewAll,
      note: getComputedStyle(document.getElementById('devPreviewNote')).display,
      skippedSkins: ['clock', 'hourglass', 'astrolabe', 'rankapex'].filter(k => SAVE.owned.skins.includes(k)),
      skippedFrames: ['clockwork'].filter(k => SAVE.owned.frames.includes(k)),
      skippedTitles: ['nightwatch', 'p1_clock'].filter(k => SAVE.owned.titles.includes(k)),
      needSkins: ['newyear', 'starry', 'workshop', 'sanlian', 'meteor', 'wasteland', 'glacier'],
      needFrames: ['newyear', 'starry', 'workshop', 'sanlian', 'gear'],
      needTitles: ['newyear', 'starry', 'workshop', 'triple', 'legend'],
      btn: document.getElementById('devUnlockAll').textContent
    }));
    assert.equal(flags.preview, true);
    assert.equal(flags.note, 'block');
    assert.deepEqual(flags.skippedSkins, []);
    assert.deepEqual(flags.skippedFrames, []);
    assert.deepEqual(flags.skippedTitles, []);
    for (const k of flags.needSkins) assert.ok(SAVE_SKINS_HAS(on.owned.skins, k), '缺皮肤 ' + k);
    for (const k of flags.needFrames) assert.ok(on.owned.frames.includes(k), '缺头像框 ' + k);
    for (const k of flags.needTitles) assert.ok(on.owned.titles.includes(k), '缺称号 ' + k);
    assert.ok(flags.btn.includes('退出'));

    // 商城实际装备三期皮肤，验证动效在运行且全程零写入
    await page.evaluate(() => openShop());
    await page.click('.buy-btn[data-id="sanlian"]');
    assert.equal(await page.evaluate(() => SAVE.equipped.skin), 'sanlian');
    assert.equal(await page.locator('#stage.fx-sanlian').count(), 1);
    const tripleMotion = await page.locator('#shopOverlay .skin-card .card.skin-sanlian:not(.back)').first().evaluate(c => {
      const s = getComputedStyle(c, '::after');
      return [s.animationName, s.animationPlayState, s.pointerEvents];
    });
    assert.deepEqual(tripleMotion, ['tripleGlint', 'running', 'none']);
    assert.equal((await snap()).raw, before.raw, '一期试穿不得写 localStorage');

    await page.click('.buy-btn[data-id="starry"]');
    await page.waitForTimeout(80);
    assert.equal(await page.evaluate(() => SAVE.equipped.skin), 'starry');
    assert.equal(await page.locator('#stage.fx-starry').count(), 1);
    const starMotion = await page.evaluate(() => {
      const c = document.querySelector('#shopOverlay .skin-card .card.skin-starry:not(.back)');
      const s = getComputedStyle(c, '::after');
      return { name: s.animationName, state: s.animationPlayState, pe: s.pointerEvents };
    });
    assert.equal(starMotion.name, 'brassRotor');
    assert.equal(starMotion.state, 'running');
    assert.equal(starMotion.pe, 'none');

    await page.click('.buy-btn[data-id="workshop"]');
    await page.waitForTimeout(80);
    assert.equal(await page.evaluate(() => SAVE.equipped.skin), 'workshop');
    assert.equal(await page.locator('#stage.fx-workshop').count(), 1);
    const wsMotion = await page.evaluate(() => {
      const c = document.querySelector('#shopOverlay .skin-card .card.skin-workshop:not(.back)');
      const s = getComputedStyle(c, '::after');
      return { name: s.animationName, state: s.animationPlayState };
    });
    assert.equal(wsMotion.name, 'rewardLatch');
    assert.equal(wsMotion.state, 'running');

    await page.click('.buy-btn[data-id="newyear"]');
    assert.equal(await page.evaluate(() => SAVE.equipped.skin), 'newyear');
    assert.equal(await page.locator('#shopOverlay .card.skin-newyear:not(.back)').first().evaluate(c=>getComputedStyle(c,'::after').animationName),'newyearBloom');
    await page.evaluate(()=>showLegendIntro('newyear'));
    assert.equal(await page.locator('#legendIntro.show.li-newyear .li-name').textContent(),'元日金笺');

    // 预览期间直接调 saveGame/queueCloudSave/flushCloud 也必须被拦住
    await page.evaluate(async () => { saveGame(); queueCloudSave(); await flushCloud(); });
    const during = await snap();
    assert.equal(during.cloud, before.cloud, '预览期间不得写云存档');
    assert.deepEqual(during.posts, before.posts, '预览期间不得请求服务器');
    assert.equal(during.raw, before.raw, '预览期间不得写 localStorage');

    // 退出预览：内存状态精确还原，且仍然零写入
    await page.evaluate(() => closeShop());
    await page.click('#devUnlockAll');
    const off = await snap();
    assert.equal(await page.evaluate(() => devPreviewAll), false);
    assert.deepEqual(off.owned, before.owned, '退出后 owned 未还原');
    assert.deepEqual(off.equipped, before.equipped, '退出后 equipped 未还原');
    assert.equal(off.raw, before.raw);
    assert.equal(off.cloud, before.cloud);
    assert.deepEqual(off.posts, before.posts);
    assert.equal(await page.locator('#devPreviewNote:visible').count(), 0);

    assert.deepEqual(errors, []);
    console.log('PASS 预览全部外观：非神话全解锁 / 神话池与神话品质全跳过 / sanlian=tripleGlint & starry=brassRotor & workshop=rewardLatch & newyear=newyearBloom 动效运行 / 本地存档·云存档·服务器零写入 / 退出精确还原');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e => { console.error(e); process.exit(1); });

function SAVE_SKINS_HAS(arr, k) { return arr.includes(k); }
