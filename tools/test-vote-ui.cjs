#!/usr/bin/env node
/* 投票页浏览器实测：本地起静态 + PollBox 模拟服务，走完整交互并截图
   用法：NODE_PATH=D:/doooo/2026-12-14-18-26-42/node_modules node tools/test-vote-ui.cjs */
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'promo', '.vote-test');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

const MIME = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };

(async () => {
  // 载入 PollBox（stub 掉 cloudflare:workers）
  const src = fs.readFileSync(path.join(ROOT, 'multiplayer/worker.js'), 'utf8')
    .replace(/^import\s*\{[^}]*\}\s*from\s*'cloudflare:workers';?\s*$/m, 'class DurableObject { constructor(ctx, env){ this.ctx=ctx; this.env=env; } }');
  const mod = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
  const store = new Map();
  const box = new mod.PollBox({
    storage: {
      async get(k) { return store.get(k); },
      async put(k, v) { if (typeof k === 'object') for (const [a, b] of Object.entries(k)) store.set(a, b); else store.set(k, v); }
    }
  }, { ADMIN_KEY: 'test' });

  const server = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname.startsWith('/vote/')) {
      let body = '';
      for await (const c of req) body += c;
      const r = await box.fetch(new Request('https://x' + req.url, {
        method: req.method,
        headers: { 'content-type': 'application/json' },
        body: body || undefined
      }), { ADMIN_KEY: 'test' });
      res.writeHead(r.status, { 'content-type': 'application/json; charset=utf-8' });
      res.end(await r.text());
      return;
    }
    let p = path.join(ROOT, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) {
      if (u.pathname.startsWith('/')) { res.writeHead(200, { 'content-type': 'application/json' }); res.end('{}'); return; }
      res.writeHead(404); res.end('not found'); return;
    }
    res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const base = 'http://127.0.0.1:' + port;

  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    await page.route('https://s1.hdslb.com/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
    await page.addInitScript(() => {
      window.__safetyMode = 'pass';
      window.__safetyCalls = [];
      window.toy = {
        isSupport: async (a) => a === 'checkInputSafety',
        checkInputSafety: async (req) => {
          window.__safetyCalls.push(req);
          if (window.__safetyMode === 'reject') return { passed: false, status: 'rejected' };
          if (window.__safetyMode === 'unavailable') return { passed: false, status: 'unavailable' };
          return { passed: true, status: 'ok' };
        }
      };
    });
    page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.evaluate((b) => {
      localStorage.setItem('uno_mp_base', b);
      localStorage.setItem('uno_save_v1', JSON.stringify({
        beans: 500, wins: 3, losses: 2, name: '测试牌友', toySynced: true,
        tutorial: 'old', tutGameDone: true,
        toyOpenId: 'ui-test-openid-001', owned: { skins: ['classic'], frames: [], titles: [] },
        equipped: { skin: 'classic', frame: '', title: '' }
      }));
    }, base);
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(OUT, '01-hall.png') });
    const hallVote = await page.locator('#menuEvent').getAttribute('class');
    const hallName = await page.locator('#menuEvent .hc-name').textContent();
    console.log('首页活动首帧', hallName, hallVote);
    if (!hallVote.includes('vote-now') || hallName !== '模式公投') throw new Error('首页活动首帧不是投票');

    // 首帧点击直达投票页
    await page.click('#menuEvent');
    await page.waitForTimeout(700);
    if (!await page.locator('#voteOverlay').evaluate(e => e.classList.contains('show'))) throw new Error('首帧未直达投票页');
    await page.click('#voteClose');

    // 切到第二帧再点，进入活动展示弹窗
    await page.click('#evDots [data-evdot="1"]');
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(OUT, '01b-hall-rotation.png') });
    await page.click('#menuEvent');
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT, '02-events.png') });

    await page.click('#evVoteEntry');
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(OUT, '03-vote-list.png') });

    const rows = await page.locator('#voteList .vote-row').count();
    const tasks = await page.locator('#voteTasks .vote-task.done').count();
    console.log('选项行数', rows, '已完成任务', tasks);
    if (rows !== 16) throw new Error('预设选项数量不对: ' + rows);
    if (tasks < 1) throw new Error('visit 任务未自动完成');

    // 投一票给「疯狂八」
    const quotaBefore = Number(await page.locator('#voteQuota').textContent());
    await page.locator('#voteList .vote-row').filter({ hasText: '疯狂八' }).locator('[data-vcast]').click();
    await page.waitForTimeout(500);
    const quota = Number(await page.locator('#voteQuota').textContent());
    const crazy8Row = page.locator('#voteList .vote-row').filter({ hasText: '疯狂八' });
    const crazy8Votes = await crazy8Row.locator('.vote-num').textContent();
    console.log('投票前后剩余票', quotaBefore, quota, '疯狂八', crazy8Votes);
    if (quota !== quotaBefore - 1 || !crazy8Votes.startsWith('1 ')) throw new Error('投票未正确计票');
    await page.screenshot({ path: path.join(OUT, '04-voted.png') });

    // 打开详情（疯狂八）
    await page.locator('#voteList .vote-row').filter({ hasText: '疯狂八' }).locator('.vote-btn.det').click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT, '05-detail.png') });
    await page.click('#vdClose');
    await page.waitForTimeout(200);

    // 打开自定义表单并提交
    await page.click('#voteAddBtn');
    await page.waitForTimeout(250);
    await page.fill('#vcName', '倒着打 UNO');
    await page.fill('#vcHow', '从 9 往 0 出牌，颜色也必须反着跟，谁先出完谁赢');
    await page.fill('#vcOrigin', '跟室友打牌时的自创规则');
    await page.screenshot({ path: path.join(OUT, '06-create.png') });

    // 内容安全三态：rejected / unavailable 不得放行，passed 才提交
    await page.evaluate(() => { window.__safetyMode = 'reject'; });
    await page.click('#vcSubmit');
    await page.waitForTimeout(300);
    if (await page.locator('#voteList .vote-row.custom').count() !== 0) throw new Error('rejected 仍被提交');
    const rejectTip = await page.locator('#toast').textContent();
    console.log('rejected 提示', rejectTip);
    if (!rejectTip.includes('安全检测')) throw new Error('rejected 提示不对: ' + rejectTip);

    await page.evaluate(() => { window.__safetyMode = 'unavailable'; });
    await page.click('#vcSubmit');
    await page.waitForTimeout(300);
    if (await page.locator('#voteList .vote-row.custom').count() !== 0) throw new Error('unavailable 仍被提交');
    const unavailTip = await page.locator('#toast').textContent();
    console.log('unavailable 提示', unavailTip);
    if (!unavailTip.includes('没法验证')) throw new Error('unavailable 提示不对: ' + unavailTip);

    await page.evaluate(() => { window.__safetyMode = 'pass'; });
    await page.click('#vcSubmit');
    await page.waitForTimeout(600);
    const safetyCalls = await page.evaluate(() => window.__safetyCalls);
    const lastCall = safetyCalls[safetyCalls.length - 1];
    console.log('安全检测调用次数', safetyCalls.length, 'scene', lastCall && lastCall.scene);
    if (safetyCalls.length !== 3 || !lastCall || lastCall.scene !== 'mode_vote_create' ||
        !lastCall.text.includes('倒着打 UNO') || !lastCall.text.includes('从 9 往 0') || !lastCall.text.includes('室友'))
      throw new Error('安全检测未按预期检测全部字段');
    const customRows = await page.locator('#voteList .vote-row.custom').count();
    console.log('自定义选项数', customRows);
    if (customRows !== 1) throw new Error('自定义模式未出现在列表');
    await page.screenshot({ path: path.join(OUT, '07-custom.png') });

    // 切到「玩家自建」筛选
    await page.click('[data-vsort="custom"]');
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(OUT, '08-custom-filter.png') });

    // 手机横屏尺寸复查
    await page.click('[data-vsort="hot"]');
    await page.setViewportSize({ width: 720, height: 420 });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT, '09-mobile-landscape.png') });

    console.log('pageerrors:', errors.length, errors.slice(0, 5));
    if (errors.length) throw new Error('页面出现报错');
  } finally {
    await browser.close();
    server.close();
  }
  console.log('UI 测试通过，截图目录：' + OUT);
})();
