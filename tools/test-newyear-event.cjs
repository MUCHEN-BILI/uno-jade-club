#!/usr/bin/env node
/* 2027 元旦活动弹窗实测：5天窗口 / 上线只弹一次 / 整套自动入账 / 一键装备 / 播报
   以及 2769 回归：主菜单不被自己挡住、本地匹配/对局/联机匹配中不弹、回菜单后自动补弹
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

function mockToyScript(t) {
  return `
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    window.__clock = { now: () => ${t} };
    window.__TOY_READY = Promise.resolve(true);
    window.toy = {
      isSupport: async () => true,
      getAuthorRelation: async () => ({ status: 'ok', data: { isFollowing: false } }),
      getVideoUserActions: async () => ({ items: [] }),
      getCloudStorage: async () => ({}), setCloudStorage: async () => ({ ok: true }),
      navigate: async () => {}, on: () => {}, off: () => {}
    };
  `;
}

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
  const newCtx = async (t) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await ctx.addInitScript(mockToyScript(t));
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(base);
    return { ctx, page };
  };
  const enterMenu = async (page) => {
    await page.waitForFunction(() => typeof maybeShowNewyear !== 'undefined' && TOY.on === true);
    if (await page.evaluate(() => document.getElementById('onboardOverlay').classList.contains('show'))) {
      await page.click('#onboardOld');
      await page.waitForSelector('#qualityOverlay.show');
      await page.click('#qualityOverlay .q-card[data-q="2"]');
      await page.waitForFunction(() => !document.getElementById('qualityOverlay').classList.contains('show'));
    }
    await page.waitForFunction(() => document.getElementById('menuOverlay').classList.contains('show'));
  };
  try {
    /* ============ 1) 窗口内：真正的主菜单上直接弹（2769 回归：menuOverlay 自己也是 .overlay.show，不能把自己挡掉） ============ */
    const { ctx, page } = await newCtx(T_IN);
    await enterMenu(page);
    const idle = await page.evaluate(() => ({ menu: document.getElementById('menuOverlay').classList.contains('show'), phase, busy: matchBusy }));
    assert.deepEqual(idle, { menu: true, phase: 'menu', busy: false }, '应已站在空闲主菜单');
    // 不手动清任何 overlay，按真实状态触发
    await page.evaluate(() => maybeShowNewyear());
    await page.waitForFunction(() => document.getElementById('nyOverlay').classList.contains('show') && +getComputedStyle(document.getElementById('nyOverlay')).opacity > 0.98);
    assert.equal(await page.locator('#nyOverlay.show').count(), 1, '主菜单上没弹元旦活动页');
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

    // 2b) 商城三栏：领到后应显示并可单件装备（giftOnly 只在未拥有时隐藏）
    const shop = await page.evaluate(() => {
      const out = {};
      for (const cat of ['skins', 'frames', 'titles']) {
        document.getElementById('nyOverlay').classList.remove('show');
        document.getElementById('legendIntro').classList.remove('show');
        shopCat = cat; document.getElementById('shopOverlay').classList.add('show'); renderShop();
        const b = document.querySelector('#shopGrid .buy-btn[data-id="newyear"]');
        const card = b && b.closest('.skin-card');
        out[cat] = b ? { label: b.textContent.trim(), mark: card.querySelector('.toy-mark') && card.querySelector('.toy-mark').textContent, eqMark: card.querySelector('.equipped-mark') && card.querySelector('.equipped-mark').textContent } : null;
      }
      return out;
    });
    for (const cat of ['skins', 'frames', 'titles']) {
      assert.ok(shop[cat], '商城 ' + cat + ' 栏未显示元旦限定');
      assert.ok(shop[cat].label.includes('使用中'), '商城按钮应显示使用中: '+shop[cat].label);
      assert.equal(shop[cat].eqMark, '使用中');
    }
    // 单件装备：先把皮肤脱回经典，再在商城点「装备」应能装回元旦
    const eqBack = await page.evaluate(() => {
      shopCat = 'skins'; renderShop();
      SAVE.equipped.skin = 'classic'; renderShop();
      const b = document.querySelector('#shopGrid .buy-btn[data-id="newyear"]');
      const label = b.textContent.trim();
      b.click();
      return { label, skin: SAVE.equipped.skin };
    });
    assert.equal(eqBack.label, '装备');
    assert.equal(eqBack.skin, 'newyear', '商城单件装备元旦卡套失败');

    // 2c) 活动展示页：有元旦活动条目，状态「已领取 ✓」，点击能重新打开活动页
    const ev = await page.evaluate(() => {
      document.getElementById('shopOverlay').classList.remove('show');
      openEvents();
      const item = document.getElementById('evNewyearEntry');
      return {
        exists: !!item,
        state: document.getElementById('evNewyearState').textContent,
        first: document.querySelector('#evPaneEvents .ev-list .ev-item') === item,
        title: item && item.querySelector('.ev-title').textContent,
        art: item && item.querySelector('.ev-art').getAttribute('src')
      };
    });
    assert.equal(ev.exists, true, '活动展示页缺少元旦活动条目');
    assert.equal(ev.first, true, '元旦活动应排在近期活动首位');
    assert.equal(ev.state, '已领取 ✓');
    assert.ok(ev.title.includes('元日金笺'));
    assert.ok(ev.art.includes('newyear-2027-bg.webp'));
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(OUT, '91-newyear-events-entry.png') });
    await page.click('#evNewyearEntry');
    await page.waitForFunction(() => document.getElementById('nyOverlay').classList.contains('show'));
    assert.equal(await page.evaluate(() => ({
      tip: document.getElementById('nyTips').textContent,
      btn: document.getElementById('nyEquip').textContent
    })).then(o => o.btn.includes('已装备')), true, '重新打开活动页应显示已装备状态');
    await page.evaluate(() => { document.getElementById('nyOverlay').classList.remove('show'); document.getElementById('eventsOverlay').classList.remove('show'); });

    // 3) 重新上线：不再弹，也不重复发奖
    await page.reload();
    await enterMenu(page);
    await page.evaluate(() => maybeShowNewyear());
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#nyOverlay.show').count(), 0, '已弹过还重复弹');
    assert.equal(await page.evaluate(() => SAVE.owned.skins.filter(k => k === 'newyear').length), 1);
    await ctx.close();

    /* ============ 4) 2769 回归：匹配界面/对局中绝不弹；打完回主菜单后自动补弹（轮询不再 90 秒放弃） ============ */
    const { ctx: ctx3, page: p3 } = await newCtx(T_IN);
    await enterMenu(p3);
    assert.equal(await p3.evaluate(() => SAVE.nyPopShown), false);
    // 点「经典游戏」进入本地匹配（matchOverlay 不是 .overlay，旧逻辑就是这里漏过去的）
    await p3.evaluate(() => startMatch('classic'));
    await p3.waitForFunction(() => document.getElementById('matchOverlay').classList.contains('show'));
    assert.equal(await p3.evaluate(() => matchBusy), true);
    await p3.evaluate(() => maybeShowNewyear());
    await p3.waitForTimeout(400);
    assert.equal(await p3.locator('#nyOverlay.show').count(), 0, '本地匹配界面不该弹元旦弹窗');
    // 模拟轮询在匹配过程中多次触发，也不能弹
    await p3.evaluate(() => { for (let i = 0; i < 3; i++) maybeShowNewyear(); });
    await p3.waitForTimeout(300);
    assert.equal(await p3.locator('#nyOverlay.show').count(), 0, '匹配中轮询仍不该弹');
    // 等匹配结束、真正进入对局
    await p3.waitForFunction(() => phase !== 'menu', null, { timeout: 8000 });
    await p3.waitForTimeout(300);
    assert.equal(await p3.locator('#nyOverlay.show').count(), 0, '对局中不该弹');
    await p3.evaluate(() => maybeShowNewyear());
    await p3.waitForTimeout(300);
    assert.equal(await p3.locator('#nyOverlay.show').count(), 0, '对局中手动触发也不该弹');
    // 回到主菜单：轮询应自己把弹窗补出来（不手动调用）
    await p3.evaluate(() => {
      document.getElementById('endOverlay').classList.remove('show');
      document.getElementById('backMenuBtn').onclick();
    });
    await p3.waitForFunction(() => document.getElementById('menuOverlay').classList.contains('show') && phase === 'menu');
    await p3.waitForFunction(() => document.getElementById('nyOverlay').classList.contains('show'), null, { timeout: 6000 });
    assert.equal(await p3.locator('#nyOverlay.show').count(), 1, '回到主菜单后轮询应自动补弹元旦弹窗');
    // 联机匹配状态（onlineOverlay.show + ONLINE.on）也不能弹
    await ctx3.close();

    const { ctx: ctx4, page: p4 } = await newCtx(T_IN);
    await enterMenu(p4);
    await p4.evaluate(() => {
      SAVE.nyPopShown = false; SAVE.nyGift = false;
      document.getElementById('menuOverlay').classList.remove('show');
      document.getElementById('nyOverlay').classList.remove('show');
      document.getElementById('onlineOverlay').classList.add('show');
      document.getElementById('onlineMatching').style.display = 'flex';
      ONLINE.on = true; ONLINE.quick = true; ONLINE.matchStart = Date.now();
      maybeShowNewyear();
    });
    await p4.waitForTimeout(400);
    assert.equal(await p4.locator('#nyOverlay.show').count(), 0, '联机匹配中不该弹元旦弹窗');
    await ctx4.close();

    /* ============ 4b) 活动展示页入口：活动期内还没领 → 点条目现场补发并弹页；过期未领 → 只提示不发放 ============ */
    const { ctx: ctx5, page: p5 } = await newCtx(T_IN);
    await enterMenu(p5);
    await p5.evaluate(() => openEvents());
    await p5.waitForTimeout(300);
    assert.equal(await p5.locator('#nyOverlay.show').count(), 0, '打开活动页时不应自动叠弹元旦页');
    const evState0 = await p5.evaluate(() => document.getElementById('evNewyearState').textContent);
    assert.equal(evState0, '进行中');
    await p5.click('#evNewyearEntry');
    await p5.waitForFunction(() => document.getElementById('nyOverlay').classList.contains('show'));
    const s5 = await p5.evaluate(() => ({ owned: SAVE.owned.skins.includes('newyear') && SAVE.owned.frames.includes('newyear') && SAVE.owned.titles.includes('newyear'), gift: SAVE.nyGift, pop: SAVE.nyPopShown }));
    assert.deepEqual(s5, { owned: true, gift: true, pop: true }, '活动页入口点击应补发整套');
    await ctx5.close();

    /* ============ 5) 活动时间外新玩家：不弹不送 ============ */
    const { ctx: ctx2, page: p2 } = await newCtx(T_OUT);
    await enterMenu(p2);
    await p2.evaluate(() => maybeShowNewyear());
    await p2.waitForTimeout(400);
    assert.equal(await p2.locator('#nyOverlay.show').count(), 0, '过期不该弹');
    assert.equal(await p2.evaluate(() => SAVE.owned.skins.includes('newyear')), false, '过期不该发奖');
    // 过期后点活动页条目：只提示，不发放、不弹页
    await p2.evaluate(() => openEvents());
    assert.equal(await p2.locator('#evNewyearState').textContent(), '已结束');
    await p2.click('#evNewyearEntry');
    await p2.waitForTimeout(400);
    assert.equal(await p2.locator('#nyOverlay.show').count(), 0, '过期点击入口不该弹活动页');
    assert.equal(await p2.evaluate(() => SAVE.owned.skins.includes('newyear')), false, '过期点击入口不该补发');
    await ctx2.close();

    assert.deepEqual(errors, []);
    console.log('PASS 元旦活动：主菜单正常弹 / 自动入账 / 一键装备+播报 / 商城三栏显示并可单件装备 / 活动展示页条目可重开或补领 / 匹配与对局中不弹 / 回菜单补弹 / 过期不弹不送');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
