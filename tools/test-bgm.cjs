#!/usr/bin/env node
/* 新双曲 BGM 接入回归（与 Toy 外壳同款的「跨域 iframe + 无 allow=autoplay」环境）
   1) 刚加载：不出声、AudioContext 未建、按钮「♪ 音乐」
   2) 无手势直接 _go('menu') 被浏览器拒绝（失败不毒化）→ 首次手势（点老牌友）解锁，主界面曲起播
   3) 进对局切对局曲（主界面曲淡出停） / 对局重开不重播 / 回主界面切回并从 0 起
   4) 切后台暂停、回来续播（从暂停位置）
   5) 音乐按钮关/开、设置开关同步、关掉会记住（新开一页仍是关，首手势不出声，点按钮才开）
   全程零 pageerror
   用法：NODE_PATH=D:/doooo/2026-12-14-18-26-42/node_modules node tools/test-bgm.cjs */
const fs = require('fs'), path = require('path'), http = require('http');
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'promo', '.bgm-test');
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.json': 'application/json' };

function makeFileServer() {
  return http.createServer((req, res) => {
    try {
      const u = new URL(req.url, 'http://127.0.0.1');
      let p = path.join(ROOT, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
      if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
      const stat = fs.statSync(p), total = stat.size;
      const mime = MIME[path.extname(p).toLowerCase()] || 'application/octet-stream';
      const range = req.headers.range;
      if (range) {
        const m = /bytes=(\d*)-(\d*)/.exec(range);
        let start = m && m[1] ? parseInt(m[1], 10) : 0;
        let end = m && m[2] ? parseInt(m[2], 10) : total - 1;
        if (isNaN(start) || start >= total) { res.writeHead(416, { 'content-range': `bytes */${total}` }); res.end(); return; }
        if (isNaN(end) || end >= total) end = total - 1;
        res.writeHead(206, { 'content-type': mime, 'content-range': `bytes ${start}-${end}/${total}`, 'accept-ranges': 'bytes', 'content-length': end - start + 1, 'cache-control': 'no-store' });
        fs.createReadStream(p, { start, end }).pipe(res);
      } else {
        res.writeHead(200, { 'content-type': mime, 'accept-ranges': 'bytes', 'content-length': total, 'cache-control': 'no-store' });
        fs.createReadStream(p).pipe(res);
      }
    } catch (e) { try { res.writeHead(500); res.end('err'); } catch (e2) { } }
  });
}

const state = f => f.evaluate(() => {
  const T = BGM._tracks;
  const tr = k => T[k] ? { paused: T[k].el.paused, t: +T[k].el.currentTime.toFixed(2), loop: T[k].el.loop, gain: +T[k].gain.gain.value.toFixed(3), ended: T[k].el.ended } : null;
  let off = null; try { off = localStorage.getItem('uno_bgm_off_v1'); } catch (e) { off = 'ERR'; }
  return {
    on: BGM.on, playing: BGM.playing, cur: BGM.cur, unlocked: BGM._unlocked, rejected: BGM._rejected, hidden: BGM._hidden,
    ctx: audioCtx ? audioCtx.state : null, ctxExists: !!audioCtx,
    menu: tr('menu'), game: tr('game'),
    btn: document.getElementById('musicBtn').textContent,
    off, sw: document.getElementById('setBgmToggle').classList.contains('on'),
    phase: (typeof phase !== 'undefined' ? phase : '-'),
    nTracks: Object.keys(T).length
  };
});
const waitPlay = (f, key, ms = 9000) => f.waitForFunction(k => {
  const t = BGM._tracks[k];
  return BGM.cur === k && BGM.playing && t && !t.el.paused && !t.el.ended;
}, key, { timeout: ms });
const log = (label, s) => console.log(label.padEnd(26), JSON.stringify({ on: s.on, playing: s.playing, cur: s.cur, ctx: s.ctx, menu: s.menu, game: s.game, btn: s.btn, off: s.off }));

(async () => {
  const fileSrv = makeFileServer();
  await new Promise(z => fileSrv.listen(0, '127.0.0.1', z));
  const childBase = 'http://127.0.0.1:' + fileSrv.address().port;
  const hostSrv = http.createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    res.end(`<!doctype html><html><head><meta charset="utf-8"><title>toy shell</title><style>html,body{margin:0;height:100%;background:#111}iframe{border:0;width:100%;height:100%;display:block}</style></head><body><iframe id="game" src="${childBase}/index.html" sandbox="allow-scripts allow-forms allow-same-origin allow-downloads allow-pointer-lock" allow="pointer-lock; gyroscope; accelerometer; magnetometer"></iframe></body></html>`);
  });
  await new Promise(z => hostSrv.listen(0, '127.0.0.1', z));
  const hostBase = 'http://127.0.0.1:' + hostSrv.address().port + '/shell.html';
  console.log('host(父页) ', hostBase);
  console.log('child(游戏)', childBase + '/index.html');

  // 关键：Playwright 默认会塞 --autoplay-policy=no-user-gesture-required，必须摘掉，才能还原真实浏览器/Toy 的严格策略
  const browser = await chromium.launch({ channel: 'msedge', headless: true, ignoreDefaultArgs: ['--autoplay-policy=no-user-gesture-required'], args: ['--autoplay-policy=document-user-activation-required', '--mute-audio'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.addInitScript(() => {
    /* —— 模拟 Chrome / Toy 跨域 iframe 的「首次手势前不许出声」——
       这台机器的 Edge 把自动播放放开了（实测连跨域 sandbox iframe 里 navigator.userActivation.hasBeenActive 都是 true、
       裸 AudioContext 直接 running），没法靠系统策略把关。这里只卡被测逻辑唯一依赖的约束：
       可信手势（isTrusted）发生之前，任何 HTMLMediaElement.play() 都按 Chrome 的真实规则返回 NotAllowedError。 */
    let armed = false;
    for (const ev of ['pointerdown', 'touchend', 'click', 'keydown'])
      window.addEventListener(ev, e => { if (e && e.isTrusted) armed = true; }, true);
    const origPlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (!armed) return Promise.reject(new DOMException("play() failed because the user didn't interact with the document first.", 'NotAllowedError'));
      return origPlay.apply(this, arguments);
    };
    window.__armed = () => armed;

    window.__TOY_READY = Promise.resolve(true);
    window.toy = {
      isSupport: async () => true,
      getAuthorRelation: async () => ({ status: 'ok', data: { isFollowing: false } }),
      getVideoUserActions: async () => ({ items: [] }),
      getCloudStorage: async () => ({}), setCloudStorage: async () => ({ ok: true }),
      navigate: async () => { }, on: () => { }, off: () => { }
    };
  });

  const errors = [];
  const openGame = async () => {
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    await page.goto(hostBase, { waitUntil: 'domcontentloaded' });
    let frame = null;
    for (let i = 0; i < 150 && !frame; i++) {
      frame = page.frames().find(f => f.url().includes('/index.html'));
      if (!frame) await page.waitForTimeout(100);
    }
    assert.ok(frame, '没拿到 iframe 里的游戏 frame');
    await frame.waitForFunction(() => typeof BGM !== 'undefined' && typeof BGM.prepare === 'function' && document.getElementById('musicBtn') && window.__BUILD__, null, { timeout: 30000 });
    await page.waitForTimeout(300);
    return { page, frame };
  };

  try {
    /* ================= 第一页 ================= */
    const { page, frame } = await openGame();
    console.log('build =', await frame.evaluate(() => window.__BUILD__));

    // 1) 刚加载：不出声、ctx 未建、按钮初始态
    let s = await state(frame);
    log('1.加载后', s);
    assert.equal(s.on, true, '默认应为期望开启');
    assert.equal(s.playing, false, '未手势前不该在播');
    assert.equal(s.cur, null);
    assert.equal(s.unlocked, false);
    assert.equal(s.ctxExists, false, 'prepare() 不应提前建 AudioContext');
    assert.equal(s.menu, null);
    assert.equal(s.btn, '♪ 音乐', '按钮初始文案应仍是「♪ 音乐」');
    assert.equal(s.off, null);

    // 2a) 无手势直接尝试播放：iframe 未获 autoplay 授权 → 必须被拒，且状态不被毒化
    const r0 = await frame.evaluate(() => BGM._go('menu'));
    await page.waitForTimeout(350);
    s = await state(frame);
    log('2a.无手势直放', s);
    assert.equal(r0, false, 'iframe 未授权 autoplay 时无手势播放应失败');
    assert.equal(s.playing, false, '被拒后 playing 应为 false');
    assert.equal(s.rejected, true, '被拒后应标记 _rejected 以便手势后重试');
    assert.equal(s.menu.paused, true, '音频元素应保持暂停');
    assert.equal(s.menu.t, 0, '被拒后不应有播放进度');
    assert.ok(s.menu.gain < 0.02, '被拒后增益应收回 0，实际 ' + s.menu.gain);
    assert.equal(s.btn, '♪ 音乐', '被拒后按钮不能谎报「音乐开」');

    // 2b) 首次真实手势（点老牌友）：同一下解锁 ctx、切 running、主界面曲起播
    await frame.locator('#onboardOld').click();
    await waitPlay(frame, 'menu');
    await page.waitForTimeout(1000);   // 等淡入 + 播放进度
    s = await state(frame);
    log('2b.首次手势后', s);
    assert.equal(s.ctx, 'running', '首次手势后 AudioContext 应为 running');
    assert.equal(s.unlocked, true);
    assert.equal(s.playing, true);
    assert.equal(s.cur, 'menu');
    assert.equal(s.rejected, false);
    assert.equal(s.menu.paused, false, '主界面曲应在播');
    assert.equal(s.menu.loop, true, '应循环');
    assert.ok(s.menu.t > 0.4, '主界面曲应已播进去，t=' + s.menu.t);
    assert.ok(s.menu.gain > 0.45 && s.menu.gain <= 0.51, '淡入后增益应≈0.5，实际 ' + s.menu.gain);
    assert.equal(s.btn, '♫ 音乐开', '按钮应显示「♫ 音乐开」');
    assert.equal(s.off, null, '没动过开关不应写偏好');
    await page.screenshot({ path: path.join(OUT, 'bgm-01-menu-playing.png') });

    // 3) 进对局 → 切到对局曲，主界面曲淡出并暂停
    await frame.evaluate(() => { document.querySelectorAll('.overlay.show').forEach(e => e.classList.remove('show')); startGame(); });
    await waitPlay(frame, 'game');
    await page.waitForTimeout(900);
    s = await state(frame);
    log('3a.进对局', s);
    assert.equal(s.cur, 'game');
    assert.equal(s.menu.paused, true, '主界面曲淡出后应暂停');
    assert.equal(s.game.paused, false, '对局曲应在播');
    assert.ok(s.game.t > 0.3, '对局曲应已播进去，t=' + s.game.t);
    assert.ok(s.game.gain > 0.45, '对局曲淡入后增益应≈0.5，实际 ' + s.game.gain);
    assert.equal(s.phase, 'human');

    // 3b) 对局中重开（startGame 再来一次）：同一首正在放 → 不重播、不归零
    const tBefore = s.game.t;
    await frame.evaluate(() => startGame());
    await page.waitForTimeout(500);
    s = await state(frame);
    log('3b.重开对局', s);
    assert.equal(s.cur, 'game');
    assert.equal(s.game.paused, false);
    assert.ok(s.game.t > tBefore + 0.2, `重开不该把对局曲归零重播（前 ${tBefore} → 后 ${s.game.t}）`);

    // 4) 回主界面：切回主界面曲（从头），对局曲淡出停
    await frame.evaluate(() => doExitGame());
    await waitPlay(frame, 'menu');
    await page.waitForTimeout(700);
    s = await state(frame);
    log('4.回主界面', s);
    assert.equal(s.phase, 'menu');
    assert.equal(s.cur, 'menu');
    assert.equal(s.menu.paused, false);
    assert.equal(s.game.paused, true, '对局曲淡出后应暂停');
    assert.ok(s.menu.t > 0.15 && s.menu.t < 3, '回主界面后主界面曲应从 0 起播，t=' + s.menu.t);

    // 5) 切后台：暂停；回前台：从暂停位置续播（不归零）
    await frame.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForTimeout(250);
    const sh = await state(frame);
    log('5a.切后台', sh);
    assert.equal(sh.hidden, true);
    assert.equal(sh.playing, false, '后台应报告未在播');
    assert.equal(sh.menu.paused, true, '后台应暂停主界面曲');
    const tPause = sh.menu.t;
    assert.ok(tPause > 0.1, '暂停前应已有进度');
    await page.waitForTimeout(400);
    const sh2 = await state(frame);
    assert.equal(sh2.menu.t, tPause, '后台期间进度不应前进');
    await frame.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await frame.waitForFunction(() => BGM.playing && BGM.cur === 'menu' && BGM._tracks.menu && !BGM._tracks.menu.el.paused, null, { timeout: 6000 });
    await page.waitForTimeout(700);
    s = await state(frame);
    log('5b.回前台', s);
    assert.equal(s.hidden, false);
    assert.equal(s.playing, true);
    assert.equal(s.menu.paused, false, '回前台应继续播主界面曲');
    assert.ok(s.menu.t >= tPause + 0.3, `回前台应接着暂停位置放（暂停 ${tPause}s → 现在 ${s.menu.t}s）`);
    assert.ok(s.menu.t < tPause + 4, '回前台不应从头开始，t=' + s.menu.t);
    await frame.evaluate(() => { delete document.visibilityState; });

    // 6) 「音乐」按钮：关 → 两首都停 + 文案/开关/偏好；开 → 续播
    //    主界面的 menuOverlay 盖着 topbar，把大厅让开（等价于对局里从顶栏点按钮）
    await frame.evaluate(() => document.getElementById('menuOverlay').classList.remove('show'));
    await frame.locator('#musicBtn').click();
    await page.waitForTimeout(650);
    s = await state(frame);
    log('6a.点音乐关', s);
    assert.equal(s.on, false, '点一下应关');
    assert.equal(s.playing, false);
    assert.equal(s.menu.paused, true, '关掉后主界面曲应停');
    assert.equal(s.game.paused, true, '关掉后对局曲应停');
    assert.equal(s.btn, '♪ 音乐(关)', '按钮文案应为「♪ 音乐(关)」');
    assert.equal(s.off, '1', '关掉应写入偏好');
    assert.equal(s.sw, false, '设置面板开关应同步为关');
    await frame.locator('#musicBtn').click();
    await waitPlay(frame, 'menu');
    await page.waitForTimeout(500);
    s = await state(frame);
    log('6b.再点音乐开', s);
    assert.equal(s.on, true);
    assert.equal(s.playing, true);
    assert.equal(s.cur, 'menu');
    assert.equal(s.menu.paused, false);
    assert.equal(s.btn, '♫ 音乐开');
    assert.equal(s.off, '0');
    assert.equal(s.sw, true, '设置面板开关应同步为开');

    // 7) 设置面板的开关（同一个 toggle）：先看 syncSettingsUI 的同步，再真点一下关、再点开
    await frame.evaluate(() => { document.getElementById('settingsOverlay').classList.add('show'); syncSettingsUI(); });
    s = await state(frame);
    assert.equal(s.sw, true, '打开设置面板时开关应与 BGM.on 一致（开）');
    await frame.locator('#setBgmToggle').click();
    await page.waitForTimeout(500);
    s = await state(frame);
    log('7a.设置开关关', s);
    assert.equal(s.on, false);
    assert.equal(s.playing, false);
    assert.equal(s.menu.paused, true);
    assert.equal(s.btn, '♪ 音乐(关)');
    assert.equal(s.sw, false);
    assert.equal(s.off, '1');
    await frame.locator('#setBgmToggle').click();
    await waitPlay(frame, 'menu');
    await page.waitForTimeout(300);
    s = await state(frame);
    log('7b.设置开关开', s);
    assert.equal(s.on, true);
    assert.equal(s.playing, true);
    assert.equal(s.sw, true);
    assert.equal(s.off, '0');
    await frame.evaluate(() => document.getElementById('settingsOverlay').classList.remove('show'));

    // 8) 关掉音乐后关页：偏好留给下一页
    await frame.locator('#musicBtn').click();
    await page.waitForTimeout(500);
    assert.equal((await state(frame)).off, '1');
    await page.close();

    /* ================= 第二页（同一 context，localStorage 保留） ================= */
    const { page: p2, frame: f2 } = await openGame();
    let s2 = await state(f2);
    log('8a.新页加载(上次关了)', s2);
    assert.equal(s2.on, false, '应记住上次关音乐');
    assert.equal(s2.playing, false);
    assert.equal(s2.unlocked, false);
    assert.equal(s2.btn, '♪ 音乐(关)', '加载即显示关');
    assert.equal(s2.sw, false, '设置开关初始就是关');
    assert.equal(s2.off, '1');

    // 首次手势点在非按钮的空白角落：应只解锁，不出声
    await p2.mouse.click(3, 700);
    await p2.waitForTimeout(500);
    s2 = await state(f2);
    log('8b.首手势(已记住关)', s2);
    assert.equal(s2.unlocked, true, '手势应把上下文解锁好');
    assert.equal(s2.on, false);
    assert.equal(s2.playing, false, '记住关了就不该自动出声');
    assert.equal(s2.cur, null);
    assert.ok(!s2.menu || s2.menu.paused, '没有曲子在播');

    // 点音乐按钮想开：不能被「首次点击防误关」拦截，必须直接开（先把大厅让开，露出顶栏）
    await f2.evaluate(() => document.getElementById('menuOverlay').classList.remove('show'));
    await f2.locator('#musicBtn').click();
    await waitPlay(f2, 'menu');
    await p2.waitForTimeout(500);
    s2 = await state(f2);
    log('8c.点按钮开', s2);
    assert.equal(s2.on, true, '关着状态点音乐按钮应直接开');
    assert.equal(s2.playing, true);
    assert.equal(s2.cur, 'menu');
    assert.equal(s2.menu.paused, false);
    assert.equal(s2.btn, '♫ 音乐开');
    assert.equal(s2.off, '0');

    // 9) 首次进入的默认开状态：点「老牌友」前 musicBtn 若没被点，首手势后自动开（第 2b 步已验）；
    //    这里再验「已解锁且在播时，点 musicBtn 第一次就是关」（不能被 _justAt 误拦）
    await f2.locator('#musicBtn').click();
    await p2.waitForTimeout(300);
    s2 = await state(f2);
    assert.equal(s2.on, false, '已在播时点音乐按钮应立刻关');
    assert.equal(s2.playing, false);

    assert.deepEqual(errors, [], '出现 pageerror：' + errors.join(' | '));
    console.log('\n✓ 全部通过（BGM 双曲接入 / 自动播放策略 / 切曲 / 后台续播 / 开关与记忆）');
    fs.writeFileSync(path.join(OUT, 'test-bgm-result.json'), JSON.stringify({ ok: true, at: new Date().toISOString(), build: await f2.evaluate(() => window.__BUILD__) }, null, 2));
  } catch (e) {
    console.error('\n✗ FAIL:', e && e.stack || e);
    console.error('pageerrors:', errors);
    process.exitCode = 1;
  } finally {
    await browser.close();
    hostSrv.close(); fileSrv.close();
  }
})();
