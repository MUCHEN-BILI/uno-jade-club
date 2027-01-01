#!/usr/bin/env node
/* 三连福利多期机制实测：独立发奖 / 不重发 / 老存档迁移 / 各期跳转 / UI 渲染
   用法：NODE_PATH=D:/doooo/2026-12-14-18-26-42/node_modules node tools/test-triple-phases.cjs */
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'promo', '.vote-test');
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };

const SAVE_BASE = { beans: 500, wins: 1, losses: 0, name: '测试牌友', tutorial: 'old', tutGameDone: true,
  toySynced: true, toyOpenId: 'oid-triple-test', owned: { skins: ['classic'], frames: [], titles: [] },
  equipped: { skin: 'classic', frame: '', title: '' } };

(async () => {
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    let p = path.join(ROOT, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(200, { 'content-type': 'application/json' }); res.end('{}'); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  });
  await new Promise(z => server.listen(0, '127.0.0.1', z));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', e => errors.push(e.message));
  // 用可控 mock 覆盖三连状态
  await page.addInitScript(() => {
    window.__tripleSet = {};
    window.__navCalls = [];
    window.toy = {
      isSupport: async () => true,
      getAuthorRelation: async () => ({ status: 'ok', data: { isFollowing: false } }),
      getVideoUserActions: async req => ({ items: (req.videos || []).map(v => {
        const s = window.__tripleSet[v.bvid] || {};
        return { status: 'ok', bvid: v.bvid, liked: !!s.liked, coinCount: s.coin ? 2 : 0, favorited: !!s.fav };
      }) }),
      getCloudStorage: async () => ({}),
      setCloudStorage: async () => ({}),
      navigate: async arg => { window.__navCalls.push(arg); return {}; }
    };
  });
  await page.route('https://s1.hdslb.com/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
  await page.goto(base + '/', { waitUntil: 'load' });
  const boot = async (extra) => {
    await page.evaluate(s => localStorage.setItem('uno_save_v1', JSON.stringify(s)), { ...SAVE_BASE, ...(extra || {}) });
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      document.querySelectorAll('.overlay, .shop-scene').forEach(e => e.classList.remove('show'));
      const g = document.getElementById('giftOverlay'); // 兼容旧 id（不存在也无妨）
      if (g) g.classList.remove('show');
    });
  };
  const state = () => page.evaluate(() => ({
    beans: SAVE.beans, gifts: SAVE.toyGifts, skins: SAVE.owned.skins, frames: SAVE.owned.frames, titles: SAVE.owned.titles,
    phases: TOY_TRIPLE_PHASES.map(p => ({ id: p.id, bvid: p.bvid, label: p.label }))
  }));

  // 1) 面板渲染 3 期，3 期筹备中
  await boot();
  await page.evaluate(() => openToyGifts());
  await page.waitForTimeout(350);
  const rows = await page.locator('#giftPhaseList .gift-phase').count();
  console.log('期数行', rows);
  if (rows !== 3) throw new Error('应显示 3 期，实际 ' + rows);
  const goBtns = await page.locator('#giftPhaseList [data-gpgo]').count();
  console.log('去三连按钮', goBtns);
  if (goBtns !== 2) throw new Error('应有 2 个可跳按钮（三期筹备中），实际 ' + goBtns);
  await page.screenshot({ path: path.join(OUT, '70-triple-phases.png') });

  // 2) 一期三连 → 只领一期整套
  await page.evaluate(() => { window.__tripleSet = { BV1ZySEzZEeZ: { liked: true, coin: true, fav: true } }; });
  await page.evaluate(() => checkToyGifts(true));
  await page.waitForTimeout(350);
  let s = await state();
  console.log('一期领取后', s.beans, JSON.stringify(s.gifts), s.skins.includes('sanlian'), s.frames.includes('sanlian'), s.titles.includes('triple'));
  if (s.beans !== 2000) throw new Error('一期 UO 不对: ' + s.beans);
  if (!s.gifts.phases['1'] || s.gifts.phases['2'] || s.gifts.phases['3']) throw new Error('期数记录不对: ' + JSON.stringify(s.gifts.phases));
  if (!s.skins.includes('sanlian') || !s.frames.includes('sanlian') || !s.titles.includes('triple')) throw new Error('一期外观未发全');

  // 3) 一二期都三连 → 补发二期，一期不重发
  await page.evaluate(() => { window.__tripleSet = { BV1ZySEzZEeZ: { liked: true, coin: true, fav: true }, BV1Jc2azREA7: { liked: true, coin: true, fav: true } }; });
  await page.evaluate(() => checkToyGifts(true));
  await page.waitForTimeout(350);
  s = await state();
  console.log('一二期都领后', s.beans, JSON.stringify(s.gifts.phases));
  if (s.beans !== 4000) throw new Error('二期 UO 不对: ' + s.beans);
  if (!s.gifts.phases['1'] || !s.gifts.phases['3'] || s.gifts.phases['2']) throw new Error('一三期未正确记录');
  await page.evaluate(() => renderToyGifts());
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(OUT, '71-triple-phases-done.png') });

  // 4) 重复刷新不重发
  await page.evaluate(() => checkToyGifts(true));
  await page.waitForTimeout(300);
  s = await state();
  if (s.beans !== 4000) throw new Error('重复刷新重复发奖: ' + s.beans);
  console.log('重复刷新不重发 OK');

  // 5) 各期去三连按钮跳各自 bvid
  await page.evaluate(() => { window.__navCalls = []; });
  await page.locator('#giftPhaseList [data-gpgo="1"]').click();
  await page.locator('#giftPhaseList [data-gpgo="3"]').click();
  await page.waitForTimeout(250);
  const nav = await page.evaluate(() => window.__navCalls);
  console.log('跳转', JSON.stringify(nav));
  if (nav.length !== 2 || nav[0].id !== 'BV1ZySEzZEeZ' || nav[1].id !== 'BV1Jc2azREA7') throw new Error('跳转 bvid 不对: ' + JSON.stringify(nav));

  // 6) 老存档迁移：triple=true 但无 phases → 记为已领一期，不重复发
  await boot({ toyGifts: { follow: true, triple: true } });
  s = await state();
  console.log('老存档迁移', JSON.stringify(s.gifts), s.beans);
  if (!s.gifts.phases['1'] || s.beans !== 500) throw new Error('老存档迁移不对');

  // 7) 新玩家只三连二期 → 只领二期、不领一期
  await boot();
  await page.evaluate(() => { window.__tripleSet = { BV1Jc2azREA7: { liked: true, coin: true, fav: true } }; });
  await page.evaluate(() => checkToyGifts(true));
  await page.waitForTimeout(350);
  s = await state();
  console.log('只三连三期', s.beans, JSON.stringify(s.gifts.phases));
  if (s.beans !== 2500 || s.gifts.phases['3'] !== true || s.gifts.phases['1'] || s.gifts.phases['2']) throw new Error('单领三期不对: ' + JSON.stringify(s));

  console.log('pageerrors:', errors.length, errors.slice(0, 3));
  if (errors.length) throw new Error('页面报错');
  console.log('TRIPLE PHASES TEST OK');
  await browser.close(); server.close();
})();
