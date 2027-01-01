#!/usr/bin/env node
/* 三连福利三期实测：各期独立发奖 / 不重发 / 老存档迁移 / 各期跳转 / UI 渲染
   用法：NODE_PATH=D:/doooo/2026-12-14-18-26-42/node_modules node tools/test-triple-phases.cjs */
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'promo', '.vote-test');
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const B1 = 'BV1ZySEzZEeZ', B2 = 'BV1th2wzXEgi', B3 = 'BV1Jc2azREA7';
const SAVE_BASE = { beans: 500, wins: 1, losses: 0, name: '测试牌友', tutorial: 'old', tutGameDone: true,
  toySynced: true, toyOpenId: 'oid-triple-test', owned: { skins: ['classic'], frames: [], titles: [] },
  equipped: { skin: 'classic', frame: '', title: '' }, achUo: { a_beans5k: 1 } };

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
  await page.addInitScript(() => {
    window.__tripleSet = {}; window.__navCalls = [];
    window.toy = {
      isSupport: async () => true,
      getAuthorRelation: async () => ({ status: 'ok', data: { isFollowing: false } }),
      getVideoUserActions: async req => ({ items: (req.videos || []).map(v => {
        const s = window.__tripleSet[v.bvid] || {};
        return { status: 'ok', bvid: v.bvid, liked: !!s.liked, coinCount: s.coin ? 2 : 0, favorited: !!s.fav };
      }) }),
      getCloudStorage: async () => ({}), setCloudStorage: async () => ({}),
      navigate: async arg => { window.__navCalls.push(arg); return {}; }
    };
  });
  await page.route('https://s1.hdslb.com/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
  await page.goto(base + '/', { waitUntil: 'load' });
  const boot = async (extra) => {
    await page.evaluate(s => localStorage.setItem('uno_save_v1', JSON.stringify(s)), { ...SAVE_BASE, ...(extra || {}) });
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(500);
    await page.evaluate(() => document.querySelectorAll('.overlay, .shop-scene').forEach(e => e.classList.remove('show')));
  };
  const state = () => page.evaluate(() => ({
    beans: SAVE.beans, gifts: SAVE.toyGifts, skins: SAVE.owned.skins, frames: SAVE.owned.frames, titles: SAVE.owned.titles,
    phases: TOY_TRIPLE_PHASES.map(p => ({ id: p.id, bvid: p.bvid, label: p.label }))
  }));
  const setTriple = obj => page.evaluate(o => { window.__tripleSet = o; }, obj);
  const triple = (liked, coin, fav) => ({ liked, coin, fav });
  const check = () => page.evaluate(() => checkToyGifts(true));

  // 1) 三期面板 + 绑定核对
  await boot();
  await page.evaluate(() => openToyGifts());
  await page.waitForTimeout(350);
  const s0 = await state();
  console.log('三期配置', JSON.stringify(s0.phases));
  if (s0.phases.length !== 3 || s0.phases[0].bvid !== B1 || s0.phases[1].bvid !== B2 || s0.phases[2].bvid !== B3) throw new Error('BV 绑定不对');
  const rows = await page.locator('#giftPhaseList .gift-phase').count();
  const goBtns = await page.locator('#giftPhaseList [data-gpgo]').count();
  console.log('期数行', rows, '跳转按钮', goBtns);
  if (rows !== 3 || goBtns !== 3) throw new Error('UI 期数不对');
  await page.screenshot({ path: path.join(OUT, '70-triple-phases.png') });

  // 2) 只领一期整套
  await setTriple({ [B1]: triple(1, 1, 1) }); await check(); await page.waitForTimeout(300);
  let s = await state();
  console.log('一期', s.beans, JSON.stringify(s.gifts.phases));
  if (s.beans !== 2000 || !s.gifts.phases['1'] || s.gifts.phases['2'] || s.gifts.phases['3']) throw new Error('一期发奖不对');
  if (!s.skins.includes('sanlian') || !s.frames.includes('sanlian') || !s.titles.includes('triple')) throw new Error('一期外观未发全');

  // 3) 三期都三连 → 补发二、三期，一期不重发
  await setTriple({ [B1]: triple(1,1,1), [B2]: triple(1,1,1), [B3]: triple(1,1,1) }); await check(); await page.waitForTimeout(300);
  s = await state();
  console.log('三期全领', s.beans, JSON.stringify(s.gifts.phases));
  if (s.beans !== 6000 || !s.gifts.phases['1'] || !s.gifts.phases['2'] || !s.gifts.phases['3']) throw new Error('二/三期补发不对');
  await page.evaluate(() => renderToyGifts()); await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(OUT, '71-triple-phases-done.png') });

  // 4) 重复刷新不重发
  await check(); await page.waitForTimeout(250);
  if ((await state()).beans !== 6000) throw new Error('重复刷新重复发奖');
  console.log('重复刷新不重发 OK');

  // 5) 三个跳转各指各的视频
  await page.evaluate(() => { window.__navCalls = []; });
  for (const id of [1, 2, 3]) await page.locator(`#giftPhaseList [data-gpgo="${id}"]`).click();
  await page.waitForTimeout(250);
  const nav = await page.evaluate(() => window.__navCalls);
  console.log('跳转', JSON.stringify(nav));
  if (nav.length !== 3 || nav[0].id !== B1 || nav[1].id !== B2 || nav[2].id !== B3) throw new Error('跳转 bvid 不对');

  // 6) 老存档迁移
  await boot({ toyGifts: { follow: true, triple: true } });
  s = await state();
  console.log('老存档迁移', JSON.stringify(s.gifts), s.beans);
  if (!s.gifts.phases['1'] || s.beans !== 500) throw new Error('老存档迁移不对');

  // 7) 新玩家只三连二期 → 只领二期
  await boot();
  await setTriple({ [B2]: triple(1,1,1) }); await check(); await page.waitForTimeout(300);
  s = await state();
  console.log('只领二期', s.beans, JSON.stringify(s.gifts.phases));
  if (s.beans !== 2500 || !s.gifts.phases['2'] || s.gifts.phases['1'] || s.gifts.phases['3']) throw new Error('单领二期不对');

  // 8) 三连缺一项不解锁
  await boot();
  await setTriple({ [B3]: triple(1, 0, 1) }); await check(); await page.waitForTimeout(300);
  s = await state();
  console.log('缺投币', s.beans, JSON.stringify(s.gifts.phases));
  if (s.beans !== 500 || Object.keys(s.gifts.phases).length) throw new Error('缺项不该发奖');

  console.log('pageerrors:', errors.length, errors.slice(0, 3));
  if (errors.length) throw new Error('页面报错');
  console.log('TRIPLE PHASES TEST OK');
  await browser.close(); server.close();
})();
