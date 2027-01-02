#!/usr/bin/env node
/* 牌友礼遇分期大页 + 三套三连传说入场播报实测
   用法：NODE_PATH=D:/doooo/2026-12-14-18-26-42/node_modules node tools/test-gift-phase-page.cjs */
const fs = require('fs');
const path = require('path');
const http = require('http');
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'promo', '.vote-test');
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };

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
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    window.toy = {
      isSupport: async () => true,
      getAuthorRelation: async () => ({ status: 'ok', data: { isFollowing: false } }),
      getVideoUserActions: async () => ({ items: [] }),
      navigate: async () => {}, on: () => {}, off: () => {}
    };
  });
  try {
    await page.goto(base + '/index.html');
    await page.waitForFunction(() => typeof renderToyGifts !== 'undefined');
    await page.evaluate(() => {
      document.querySelectorAll('.overlay.show').forEach(e => e.classList.remove('show'));
      Object.assign(SAVE, { tutorial: 'old', tutGameDone: true, beans: 500 });
      SAVE.toyGifts = { follow: false, triple: false, phases: {} };
      SAVE.owned = { skins: ['classic'], frames: [], titles: [] };
      SAVE.equipped = { skin: 'classic', frame: '', title: '' };
      openToyGifts();
    });
    await page.waitForTimeout(350);

    assert.equal(await page.locator('#giftPhaseList .gift-phase').count(), 3);
    assert.equal(await page.locator('.tf-hero').count(), 1);
    const expected = [
      { id: 1, name: '一键三连', frame: '三连应援', chip: '三连之友', uo: '+1500 UO', anim: 'tripleGlint', cls: 'li-rose' },
      { id: 2, name: '星夜重画', frame: '星夜画框', chip: '星夜画友', uo: '+2000 UO', anim: 'brassRotor', cls: 'li-night' },
      { id: 3, name: '自由拼装', frame: '造物工坊', chip: '工坊造物师', uo: '+2000 UO', anim: 'rewardLatch', cls: 'li-brick' }
    ];
    for (const e of expected) {
      await page.click(`#giftPhaseList .gift-phase[data-tfp="${e.id}"]`);
      await page.waitForTimeout(120);
      const txt = await page.locator('#giftMain').innerText();
      assert.ok(txt.includes('第 ' + e.id + ' 期'), '缺期数 ' + e.id);
      assert.ok(txt.includes(e.name), '缺卡套 ' + e.name);
      assert.ok(txt.includes(e.frame), '缺头像框 ' + e.frame);
      assert.ok(txt.includes(e.chip), '缺称号 ' + e.chip);
      assert.ok(txt.includes(e.uo), '缺 UO ' + e.uo);
      assert.equal(await page.locator(`#giftMain .frame-ring.fr-${e.id === 1 ? 'sanlian' : e.name === '星夜重画' ? 'starry' : 'workshop'}`).count(), 1);
      const anim = await page.evaluate(() => {
        const c = document.querySelector('#giftMain .tf-cards .card:not(.back)');
        return getComputedStyle(c, '::after').animationName;
      });
      assert.equal(anim, e.anim, '卡面动效不对 ' + e.id);
      const intro = await page.evaluate(id => {
        showLegendIntro(id);
        const el = document.getElementById('legendIntro');
        return { show: el.classList.contains('show'), cls: el.className, name: el.querySelector('.li-name').textContent };
      }, e.id === 1 ? 'sanlian' : e.id === 2 ? 'starry' : 'workshop');
      assert.equal(intro.show, true, '入场播报未显示 ' + e.id);
      assert.ok(intro.cls.includes(e.cls), '播报主题色不对 ' + e.id);
      assert.equal(intro.name, e.name, '播报名不对 ' + e.id);
      await page.screenshot({ path: path.join(OUT, `80-gift-phase-${e.id}.png`) });
    }
    // 开局触发（showLegendIntro 由 startGame 延迟 200ms 调起）
    for (const [id, name] of [['sanlian', '一键三连'], ['starry', '星夜重画'], ['workshop', '自由拼装']]) {
      await page.evaluate(s => {
        document.getElementById('legendIntro').classList.remove('show');
        BGM.start = () => {};
        dealOpening = cb => cb();
        Object.assign(SAVE, { tutGameDone: true, aiRandomSkin: false });
        gameMode = 'classic';
        SAVE.equipped.skin = s;
        startGame();
      }, id);
      await page.waitForTimeout(320);
      const r = await page.evaluate(() => ({ show: document.getElementById('legendIntro').classList.contains('show'), name: document.querySelector('#legendIntro .li-name').textContent }));
      assert.equal(r.show, true, '开局未触发播报 ' + id);
      assert.equal(r.name, name, '开局播报名不对 ' + id);
    }
    // 关注礼页
    await page.click('#tfFollowBox .tf-follow-card');
    await page.waitForTimeout(100);
    assert.ok((await page.locator('#giftMain').innerText()).includes('牌馆贵宾'));
    // 轻载/性能档下弹窗底色不得被 body.lite .modal 刷成象牙白
    const bgCheck = await page.evaluate(() => {
      const out = {};
      for (const cls of ['', 'lite', 'perf', 'lite perf']) {
        document.body.className = cls;
        out[cls || 'normal'] = getComputedStyle(document.querySelector('.gift-modal.tf-scene')).backgroundImage
          + '|' + getComputedStyle(document.querySelector('.ny-modal')).backgroundImage;
      }
      document.body.className = '';
      return out;
    });
    for (const [k, v] of Object.entries(bgCheck)) {
      assert.ok(v.includes('linear-gradient') && !v.includes('253, 246, 227'), '轻载下弹窗底色被覆盖: ' + k);
      assert.ok(v.includes('newyear-2027-bg.webp'), '元旦背景丢失: ' + k);
    }
    assert.deepEqual(errors, []);
    console.log('PASS 礼遇分期大页（三期卡套/框/称号/UO/动效各自对应）+ 三连传说开局入场播报（玫瑰金/星夜/紫金）+ 关注礼页');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
