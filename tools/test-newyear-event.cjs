#!/usr/bin/env node
/* 2027 元旦活动弹窗实测：5天窗口 / 上线只弹一次 / 整套自动入账 / 一键装备 / 播报
   用法：NODE_PATH=D:/doooo/2026-12-14-18-26-42/node_modules node tools/test-newyear-event.cjs */
const fs = require('fs'), path = require('path'), http = require('http');
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'promo', '.vote-test');
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const T_IN = Date.parse('2027-01-02T08:00:00+08:00');
const T_OUT = Date.parse('2027-01-07T08:00:00+08:00');

(async () => {
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    const p = path.join(ROOT, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end('{}'); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  });
  await new Promise(z => server.listen(0, '127.0.0.1', z));
  const base = 'http://127.0.0.1:' + server.address().port + '/index.html';
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.addInitScript(t => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    window.__clock = { now: () => t };
    window.__TOY_READY = Promise.resolve(true);
    window.toy = {
      isSupport: async () => true,
      getAuthorRelation: async () => ({ status: 'ok', data: { isFollowing: false } }),
      getVideoUserActions: async () => ({ items: [] }),
      getCloudStorage: async () => ({}), setCloudStorage: async () => ({ ok: true }),
      navigate: async () => {}, on: () => {}, off: () => {}
    };
  }, T_IN);
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  try {
    // 1) 窗口内上线：弹一次，整套自动入账但尚未装备
    await page.goto(base);
    await page.waitForFunction(() => typeof maybeShowNewyear !== 'undefined' && TOY.on === true);
    await page.evaluate(() => {
      document.querySelectorAll('.overlay.show,.shop-scene.show').forEach(e => e.classList.remove('show'));
      maybeShowNewyear();
    });
    await page.waitForFunction(() => document.getElementById('nyOverlay').classList.contains('show') && +getComputedStyle(document.getElementById('nyOverlay')).opacity > 0.98);
    assert.equal(await page.locator('#nyOverlay.show').count(), 1, '上线未弹元旦活动页');
    const s1 = await page.evaluate(() => ({
      pop: SAVE.nyPopShown, gift: SAVE.nyGift,
      owned: SAVE.owned, equipped: SAVE.equipped,
      cards: document.querySelectorAll('#nyCards .card.skin-newyear').length,
      anim: getComputedStyle(document.querySelector('#nyCards .card:not(.back)'), '::after').animationName,
      bg: getComputedStyle(document.querySelector('.ny-modal')).backgroundImage
    }));
    assert.equal(s1.pop, true);
    assert.equal(s1.gift, true);
    assert.ok(s1.owned.skins.includes('newyear') && s1.owned.frames.includes('newyear') && s1.owned.titles.includes('newyear'), '未自动入账整套');
    assert.equal(s1.equipped.skin, 'classic', '入账阶段不该自动装备');
    assert.equal(s1.cards, 3, '展示卡数不对');
    assert.equal(s1.anim, 'newyearBloom', '卡面动效不对');
    assert.ok(s1.bg.includes('newyear-2027-bg.webp'), '背景图未引用');
    await page.screenshot({ path: path.join(OUT, '90-newyear-popup.png') });

    // 2) 点「立即装备整套」：三件全装备 + 入场播报 + 弹窗关闭
    await page.click('#nyEquip');
    await page.waitForTimeout(120);
    const s2 = await page.evaluate(() => ({
      open: document.getElementById('nyOverlay').classList.contains('show'),
      eq: SAVE.equipped, fx: document.getElementById('stage').classList.contains('fx-newyear'),
      intro: document.getElementById('legendIntro').classList.contains('show'),
      introName: document.querySelector('#legendIntro .li-name').textContent
    }));
    assert.equal(s2.open, false);
    assert.equal(s2.eq.skin, 'newyear');
    assert.equal(s2.eq.frame, 'newyear');
    assert.equal(s2.eq.title, 'newyear');
    assert.equal(s2.fx, true);
    assert.equal(s2.intro, true);
    assert.equal(s2.introName, '元日金笺');

    // 3) 重新上线：不再弹，也不重复发奖
    await page.reload();
    await page.waitForFunction(() => typeof maybeShowNewyear !== 'undefined' && TOY.on === true);
    await page.evaluate(() => {
      document.querySelectorAll('.overlay.show,.shop-scene.show').forEach(e => e.classList.remove('show'));
      maybeShowNewyear();
    });
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#nyOverlay.show').count(), 0, '已弹过还重复弹');
    assert.equal(await page.evaluate(() => SAVE.owned.skins.filter(k => k === 'newyear').length), 1);

    // 4) 活动时间外新玩家：不弹不送
    const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await ctx2.addInitScript(t => {
      window.__clock = { now: () => t };
      window.toy = {
        isSupport: async () => true,
        getAuthorRelation: async () => ({ status: 'ok', data: { isFollowing: false } }),
        getVideoUserActions: async () => ({ items: [] }),
        on: () => {}, off: () => {}
      };
    }, T_OUT);
    const p2 = await ctx2.newPage();
    p2.on('pageerror', e => errors.push(e.message));
    await p2.goto(base);
    await p2.waitForFunction(() => typeof maybeShowNewyear !== 'undefined' && TOY.on === true);
    await p2.evaluate(() => {
      document.querySelectorAll('.overlay.show,.shop-scene.show').forEach(e => e.classList.remove('show'));
      maybeShowNewyear();
    });
    await p2.waitForTimeout(300);
    assert.equal(await p2.locator('#nyOverlay.show').count(), 0, '过期不该弹');
    assert.equal(await p2.evaluate(() => SAVE.owned.skins.includes('newyear')), false, '过期不该发奖');
    await ctx2.close();

    assert.deepEqual(errors, []);
    console.log('PASS 元旦活动：5天窗口内上线弹一次 / 整套自动入账 / 一键装备+入场播报 / 重开不再弹 / 过期不弹不送');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
