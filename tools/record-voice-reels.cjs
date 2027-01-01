#!/usr/bin/env node
/* 真人配音更新视频 · 干净实机素材录制（v3 定稿版：时长按分镜配额拉满）
   投票/工坊全走本地 mock，绝不碰线上真票、不点排行榜；每段出六帧联络表
   用法：NODE_PATH=D:/doooo/2026-12-14-18-26-42/node_modules node tools/record-voice-reels.cjs */
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'promo', '.voice2', 'clean');
const FF = 'D:/doooo/2026-12-14-18-26-42/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe';
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

let client, frames = [], recStart = 0;
async function startRec() { frames = []; recStart = Date.now(); await client.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 }); }
async function stopRec(name, minSec = 0) {
  await client.send('Page.stopScreencast');
  let elapsed = (Date.now() - recStart) / 1000;
  while (elapsed < minSec) { await pause(120); elapsed = (Date.now() - recStart) / 1000; }
  const dir = path.join(OUT, name);
  fs.mkdirSync(dir, { recursive: true });
  for (let i = 0; i < frames.length; i++) fs.writeFileSync(path.join(dir, `f${String(i).padStart(5, '0')}.jpg`), frames[i]);
  const fps = Math.max(24, Math.min(90, frames.length / Math.max(0.1, elapsed)));
  const mp4 = path.join(OUT, name + '.mp4');
  const r = spawnSync(FF, ['-y', '-loglevel', 'error', '-framerate', fps.toFixed(3),
    '-i', path.join(dir, 'f%05d.jpg'), '-r', '60', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19',
    '-pix_fmt', 'yuv420p', '-vf', 'scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080', mp4], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('编码失败 ' + name + ': ' + (r.stderr || '').slice(-400));
  spawnSync(FF, ['-y', '-loglevel', 'error', '-i', mp4,
    '-vf', 'fps=1/0.5,scale=480:270,tile=3x2:padding=4:margin=4:color=0x102018', '-frames:v', '1', path.join(OUT, name + '-sheet.jpg')]);
  console.log(`  ✓ ${name}: ${frames.length}帧/${elapsed.toFixed(1)}s`);
  return mp4;
}
const pause = ms => new Promise(r => setTimeout(r, ms));
async function clearToast(p) {
  await p.evaluate(() => { const t = document.getElementById('toast'); if (t) { t.textContent = ''; t.classList.remove('show'); } });
}
async function click(p, sel, wait = 500) {
  const l = p.locator(sel).first();
  if (await l.count()) await l.click({ force: true, timeout: 2500 }).catch(() => {});
  await pause(wait); await clearToast(p);
}
const SAVE_RAW = { beans: 5000, wins: 12, losses: 5, name: '沐晨', tutorial: 'old', tutGameDone: true, toySynced: true, toyOpenId: 'voice-rec-openid', voteGames: 3, owned: { skins: ['classic'], frames: [], titles: [] }, equipped: { skin: 'classic', frame: '', title: '' } };
const MOD_PACK = { v: 1, mods: [{ id: 'm_hua', name: '花活试验场', hand: 6, deck: 'classic', rules: { stack: 'classic', challenge: true, uno: true, zeroPass: false, sevenSwap: false, turnTime: 20 }, cards: [
  { id: 'c1', icon: '🎯', name: '精准打击', color: 'wild', effect: 'script', n: 3, count: 3, code: "var t=api.me,x;for(x=0;x<4;x++){if(x!==api.me&&api.handCount(x)>api.handCount(t))t=x;}api.draw(t,3);api.toast('精准打击：'+api.players[t].name+' 摸 3 张');" },
  { id: 'c2', icon: '🌀', name: '时之乱流', color: 'blue', effect: 'script', n: 1, count: 2, code: "api.recycleDiscard();api.shuffleHands();api.toast('时空被搅乱了');" },
  { id: 'c3', icon: '🔄', name: '交换生', color: 'red', effect: 'script', n: 1, count: 2, code: "if(api.handCount(api.me)>api.handCount(api.next)){api.swapHands(api.me,api.next);api.reverse();}else{api.steal(api.next,1);}" },
  { id: 'c4', icon: '🎲', name: '命运骰子', color: 'wild', effect: 'script', n: 1, count: 2, code: "if(api.rand()<0.5){api.steal(api.next,2);api.toast('骰运亨通：抢两张');}else{api.extraTurn();api.toast('骰运当头：再来一回');}" }
] }] };

function voteMock() {
  const counts = { flip: 214, nomercy: 186, stack: 178, crazy8: 132, maumau: 121, pairmatch: 96, '70swap': 88, reverse4: 76, samecolor: 61, '2v2': 55, dare: 44, party: 39, allwild: 33, spin: 27, challenge: 22, rush: 18 };
  const custom = [{ id: 'cu1', name: '夜间模式', desc: '只许在晚上十点后开打的神秘规则', origin: '玩家自创', byName: '翡翠小徒弟' }];
  let me = { allow: 5, used: 0, created: 0, tasks: { visit: 1, game1: 1 }, picks: {} };
  const total = () => Object.values(counts).reduce((a, b) => a + b, 0);
  const state = () => ({ ok: true, counts, custom, totalVotes: total() + 1320, voterCount: 214, expired: false, endsAt: Date.now() + 3.6e6 * 84, me });
  return (req, res) => {
    let b = '';
    req.on('data', c => b += c);
    req.on('end', () => {
      const u = new URL(req.url, 'http://x');
      let j = { ok: true };
      if (u.pathname === '/vote/state') j = state();
      else if (u.pathname === '/vote/cast') {
        const body = JSON.parse(b || '{}'); const id = body.optionId;
        counts[id] = (counts[id] || 0) + (body.n || 1);
        me.used = Math.min(me.allow, (me.used || 0) + (body.n || 1));
        me.picks[id] = Math.min(9, (me.picks[id] || 0) + (body.n || 1));
        j = state();
      } else if (u.pathname === '/vote/create') {
        const body = JSON.parse(b || '{}');
        custom.push({ id: 'cu' + (custom.length + 1) + Date.now(), name: body.name, desc: body.desc, origin: body.origin || '玩家自创', byName: body.byName });
        me.created = (me.created || 0) + 1; j = state();
      } else if (u.pathname === '/vote/task') {
        const body = JSON.parse(b || '{}'); me.tasks = me.tasks || {}; me.tasks[body.task] = 1;
        me.allow = 5; j = state();
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(j));
    });
  };
}

(async () => {
  const mock = voteMock();
  const MIME = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname.startsWith('/vote/')) return mock(req, res);
    let p = path.join(ROOT, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(200, { 'content-type': 'application/json' }); res.end('{}'); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  });
  await new Promise(z => server.listen(0, '127.0.0.1', z));
  const BASE = 'http://127.0.0.1:' + server.address().port;

  const b = await chromium.launch({ channel: 'msedge', headless: true });
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await ctx.newPage();
  await ctx.addInitScript(() => { window.toy = { isSupport: async () => true, checkInputSafety: async () => ({ passed: true, status: 'ok' }), getCloudStorage: async () => ({}), setCloudStorage: async () => ({}) }; });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  client = await ctx.newCDPSession(p);
  client.on('Page.screencastFrame', async ({ data, sessionId }) => {
    frames.push(Buffer.from(data, 'base64'));
    await client.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });

  const MPBASE = BASE;
  const boot = async (withMods) => {
    await p.goto(BASE + '/', { waitUntil: 'load' });
    await pause(300);
    await p.evaluate(([s, m]) => {
      localStorage.setItem('uno_save_v1', JSON.stringify(s));
      localStorage.setItem('uno_mp_base', MPBASE);
      if (m) localStorage.setItem('uno_local_mods_v1', JSON.stringify(m)); else localStorage.removeItem('uno_local_mods_v1');
    }, [SAVE_RAW, withMods ? MOD_PACK : null]);
    await p.reload({ waitUntil: 'load' });
    await pause(400);
    await p.locator('#onboardOld').click({ force: true }).catch(() => {});
    await pause(200);
    await p.locator('#qualityOverlay .q-card[data-q="2"]').click({ force: true }).catch(() => {});
    await pause(300);
    await p.evaluate(() => { try { SAVE.beans = 99999; saveGame(); } catch (e) {} });
    await p.evaluate(() => { document.querySelectorAll('.overlay, .shop-scene, .match-overlay').forEach(el => el.classList.remove('show')); const e = document.getElementById('menuOverlay'); if (e) e.classList.add('show'); });
    await pause(1600); await clearToast(p);
  };
  const closeAll = async () => {
    await p.evaluate(() => { document.querySelectorAll('.overlay').forEach(el => el.classList.remove('show')); const e = document.getElementById('menuOverlay'); if (e) e.classList.add('show'); });
    await pause(350); await clearToast(p);
  };
  const setupTable = async (mode) => {
    await p.evaluate(m => {
      try {
        document.querySelectorAll('.overlay, .shop-scene, .match-overlay').forEach(el => el.classList.remove('show'));
        gameMode = m || 'classic';
        if (typeof startGame === 'function') startGame();
        gen++; dealing = false; document.body.classList.remove('dealing');
        const fl = document.getElementById('flyLayer'); if (fl) fl.innerHTML = '';
        players[0].hand = [
          { id: 101, type: 'num', color: 'red', value: 7 }, { id: 102, type: 'num', color: 'blue', value: 2 },
          { id: 103, type: 'num', color: 'yellow', value: 5 }, { id: 104, type: 'num', color: 'green', value: 9 },
          { id: 105, type: 'draw2', color: 'red' }, { id: 106, type: 'num', color: 'blue', value: 1 },
          { id: 107, type: 'num', color: 'yellow', value: 3 }];
        players[0].name = '你';
        players[1].name = '翡翠小徒弟'; players[2].name = '银铃庄家'; players[3].name = '铜币老牌友';
        discard = [{ id: 99, type: 'num', color: 'blue', value: 4 }]; currentColor = 'blue';
        if (typeof render === 'function') render();
      } catch (e) { console.log('SETUP ERR', e.message); }
    }, mode);
    await pause(350); await clearToast(p);
  };
  const waitHuman = async (timeout = 12000) => {
    await p.waitForFunction(() => typeof phase !== 'undefined' && phase === 'human' && !busy && !gameOver, null, { timeout });
    await pause(250);
  };

  /* 1) 大厅 18s：活动展示轮播（投票帧在首）+ 入口巡礼 */
  console.log('录 v-hall…');
  await boot(false);
  await startRec();
  await pause(2600);
  await p.locator('#menuEvent').hover().catch(() => {}); await pause(2000);
  await p.locator('#menuClassic').hover().catch(() => {}); await pause(1600);
  await p.locator('#menuMore').hover().catch(() => {}); await pause(1700);
  await p.locator('#menuLog').hover().catch(() => {}); await pause(1500);
  await p.locator('#menuEvent').hover().catch(() => {}); await pause(2000);
  await pause(2200);
  await stopRec('v-hall', 17.5);

  /* 2) 更多玩法 5s：三卡（含创意工坊） */
  console.log('录 v-more…');
  await click(p, '#menuMore', 700);
  await startRec();
  await p.locator('#modeSkill').hover().catch(() => {}); await pause(1200);
  await p.locator('#modeStack').hover().catch(() => {}); await pause(1200);
  await p.locator('#modeMod').hover().catch(() => {}); await pause(1500);
  await stopRec('v-more', 4.6);
  await closeAll();

  /* 3) 活动展示 4.5s：投票条目在首位 */
  console.log('录 v-events…');
  await p.evaluate(() => { openEvents(); }); await pause(800);
  await startRec();
  await pause(900);
  await p.locator('#evVoteEntry').hover().catch(() => {}); await pause(1500);
  await p.evaluate(() => { const o = document.getElementById('eventsOverlay'); if (o) o.scrollTop = 240; }); await pause(900);
  await p.evaluate(() => { const o = document.getElementById('eventsOverlay'); if (o) o.scrollTop = 0; }); await pause(700);
  await stopRec('v-events', 4.2);
  await closeAll();

  /* 4) 投票列表 23s：候选巡礼 + 投两票 + 票数条 */
  console.log('录 v-vote-list…');
  await p.evaluate(() => { openVote(); }); await pause(1100);
  await startRec();
  await pause(1500);
  await p.evaluate(() => { const o = document.getElementById('voteList'); if (o) o.scrollTop = 320; }); await pause(1400);
  await p.evaluate(() => { const o = document.getElementById('voteList'); if (o) o.scrollTop = 640; }); await pause(1300);
  await p.evaluate(() => { const o = document.getElementById('voteList'); if (o) o.scrollTop = 980; }); await pause(1300);
  await p.evaluate(() => { const o = document.getElementById('voteList'); if (o) o.scrollTop = 0; }); await pause(900);
  await p.locator('#voteList .vote-row').filter({ hasText: '疯狂八' }).locator('[data-vcast]').click({ force: true });
  await pause(1600); await clearToast(p);
  await p.locator('#voteList .vote-row').filter({ hasText: 'MAU-MAU' }).locator('[data-vcast]').click({ force: true });
  await pause(1600); await clearToast(p);
  await p.locator('#voteList .vote-row').filter({ hasText: 'UNO Flip' }).hover().catch(() => {}); await pause(1600);
  await p.locator('#voteList .vote-row').filter({ hasText: 'MAU-MAU' }).hover().catch(() => {}); await pause(1800);
  await pause(2200);
  await stopRec('v-vote-list', 22);
  await closeAll();

  /* 5) 模式详情 9s：疯狂八（UNO 的祖宗） */
  console.log('录 v-vote-detail…');
  await p.evaluate(() => { openVote(); }); await pause(1000);
  await startRec();
  await pause(700);
  await p.locator('#voteList .vote-row').filter({ hasText: '疯狂八' }).locator('.vote-btn.det').click({ force: true });
  await pause(1700);
  await p.evaluate(() => { const o = document.getElementById('vdHow'); if (o && o.parentElement) o.parentElement.scrollTop = 140; }); await pause(1400);
  await p.evaluate(() => { const o = document.getElementById('vdOrigin'); if (o && o.parentElement) o.parentElement.scrollTop = 280; }); await pause(1400);
  await p.locator('#vdCast').hover().catch(() => {}); await pause(1300);
  await p.locator('#vdClose').click({ force: true }); await pause(900);
  await stopRec('v-vote-detail', 8.5);
  await closeAll();

  /* 6) 自定义提名 14s：滑到底 → 填表 → 提交 */
  console.log('录 v-vote-custom…');
  await p.evaluate(() => { openVote(); }); await pause(1000);
  await startRec();
  await pause(900);
  await p.evaluate(() => { const o = document.getElementById('voteList'); if (o) o.scrollTop = 99999; }); await pause(1400);
  await p.locator('#voteAddBtn').dispatchEvent('click'); await pause(900);
  await p.fill('#vcName', '好友房间大乱斗'); await pause(800);
  await p.fill('#vcHow', '支持 6 人同桌，+2 可以叠到 12，谁输谁表演'); await pause(1100);
  await p.fill('#vcOrigin', '玩家自创'); await pause(900);
  await p.locator('#vcSubmit').hover().catch(() => {}); await pause(1300);
  await p.locator('#vcSubmit').click({ force: true }); await pause(1600);
  await clearToast(p); await pause(900);
  await stopRec('v-vote-custom', 13);
  await closeAll();

  /* 7) 票额与任务 16s：5张票 · 4个小任务 */
  console.log('录 v-vote-tasks…');
  await p.evaluate(() => { openVote(); }); await pause(1000);
  await startRec();
  await pause(1400);
  await p.locator('#voteTasks .vote-task').nth(0).hover().catch(() => {}); await pause(1400);
  await p.locator('#voteTasks .vote-task').nth(1).hover().catch(() => {}); await pause(1300);
  await p.locator('#voteTasks .vote-task').nth(2).hover().catch(() => {}); await pause(1400);
  await p.locator('#voteTasks .vote-task').nth(3).hover().catch(() => {}); await pause(1400);
  await p.locator('.vote-quota').hover().catch(() => {}); await pause(1800);
  await p.locator('#voteTimer').hover().catch(() => {}); await pause(1800);
  await pause(2200);
  await stopRec('v-vote-tasks', 15);
  await closeAll();

  /* 8) 工坊入口 7s：更多玩法 → 创意工坊卡 → 打开工坊 */
  console.log('录 v-shop-open…');
  await click(p, '#menuMore', 700);
  await startRec();
  await pause(800);
  await p.locator('#modeMod').hover().catch(() => {}); await pause(1600);
  await p.locator('#modeMod').click({ force: true }); await pause(1400);
  await p.locator('.mod-item').first().hover().catch(() => {}); await pause(1600);
  await stopRec('v-shop-open', 6.5);
  await closeAll();

  /* 9) 编辑器拼卡 8s */
  console.log('录 v-shop-edit…');
  await p.evaluate(() => { openWorkshop(); }); await pause(800);
  await p.evaluate(() => { modOpenEditor(null); }); await pause(600);
  await startRec();
  await p.fill('#mfName', '海盗法则'); await pause(1000);
  await p.locator('#mfAddCard').click({ force: true }); await pause(600);
  await p.locator('#mfAddCard').click({ force: true }); await pause(700);
  await p.locator('#mfCards .mf-card').nth(1).locator('.mf-c-name').fill('夺宝'); await pause(400);
  await p.locator('#mfCards .mf-card').nth(1).locator('.mf-c-effect').selectOption('steal'); await pause(800);
  await p.locator('#mfCards .mf-card').nth(2).locator('.mf-c-name').fill('风浪'); await pause(400);
  await p.locator('#mfCards .mf-card').nth(2).locator('.mf-c-effect').selectOption('reverse'); await pause(900);
  await p.locator('#mfCards .mf-card').nth(1).locator('.mf-c-color').selectOption('yellow'); await pause(1000);
  await p.locator('#mfHand').selectOption('6'); await pause(1300);
  await stopRec('v-shop-edit', 7.5);
  await closeAll();

  /* 10) 脚本卡编辑 7s：自定义脚本 + API 速查 */
  console.log('录 v-shop-script…');
  await p.evaluate(() => { openWorkshop(); }); await pause(800);
  await p.evaluate(() => { modOpenEditor(null); }); await pause(500);
  await startRec();
  await p.fill('#mfName', '炼金工坊'); await pause(800);
  await p.locator('#mfCards .mf-card').nth(0).locator('.mf-c-effect').selectOption('script'); await pause(900);
  await p.locator('#mfCards .mf-card').nth(0).locator('.mf-c-name').fill('炼金术'); await pause(600);
  await p.locator('#mfCards .mf-card').nth(0).locator('textarea.mf-c-code').fill('api.steal(api.next, 2); api.toast(\'炼金术：抢两张\');'); await pause(1200);
  await p.evaluate(() => { const d = document.querySelector('#modPaneEdit details'); if (d) d.open = true; }); await pause(1600);
  await p.evaluate(() => { const d = document.querySelector('#modPaneEdit details'); if (d) d.parentElement.scrollTop = 400; }); await pause(1400);
  await stopRec('v-shop-script', 6.5);
  await closeAll();

  /* 11) 模板库 7s */
  console.log('录 v-shop-tpl…');
  await p.evaluate(() => { openWorkshop(); }); await pause(800);
  await p.evaluate(() => { modSwitchTab('tpl'); modRenderAll(); }); await pause(700);
  await startRec();
  await pause(1300);
  await p.evaluate(() => { const o = document.getElementById('modPaneTpl'); if (o) o.scrollTop = 340; }); await pause(1300);
  await p.evaluate(() => { const o = document.getElementById('modPaneTpl'); if (o) o.scrollTop = 760; }); await pause(1300);
  await p.evaluate(() => { const o = document.getElementById('modPaneTpl'); if (o) o.scrollTop = 0; }); await pause(1100);
  await stopRec('v-shop-tpl', 6.5);
  await closeAll();

  /* 12) 导入导出 + AI 提示词 24s：复制 → 抛给AI → 贴回导入 */
  console.log('录 v-shop-io…');
  await p.evaluate(() => { openWorkshop(); }); await pause(800);
  await p.evaluate(() => { modSwitchTab('io'); modRenderAll(); }); await pause(700);
  await startRec();
  await pause(1000);
  await p.locator('#modAiPromptBtn').hover().catch(() => {}); await pause(1600);
  await p.locator('#modAiPromptBtn').click({ force: true }); await pause(1700);
  await clearToast(p);
  await p.locator('#modExportBtn').hover().catch(() => {}); await pause(1400);
  await p.locator('#modImportFileBtn').hover().catch(() => {}); await pause(1500);
  const AI_STYLE = '好的！这是你要的模组包：\n```json\n' + JSON.stringify({ unoLocalMods: 1, mods: [{ name: '闪电聚会', hand: 5, deck: 'classic', rules: { stack: 'classic', challenge: true, uno: true, zeroPass: false, sevenSwap: false, turnTime: 10 }, cards: [{ icon: '⚡', name: '闪电', color: 'yellow', effect: 'skip', n: 1, count: 4 }] }] }) + '\n```\n祝你玩得开心！';
  await p.fill('#modPaste', AI_STYLE); await pause(1400);
  await p.locator('#modPasteBtn').hover().catch(() => {}); await pause(1300);
  await p.locator('#modPasteBtn').click({ force: true }); await pause(1800);
  await clearToast(p);
  await p.evaluate(() => { localStorage.removeItem('uno_local_mods_v1'); }); await pause(1500);
  await stopRec('v-shop-io', 23);
  await closeAll();

  /* 13) 模组局牌桌 15s：脚本卡花活 */
  console.log('录 v-mod-table…');
  await boot(true);
  await p.evaluate(() => { openWorkshop(); }); await pause(800);
  await p.evaluate(() => { modSwitchTab('list'); modRenderAll(); }); await pause(500);
  await p.locator('#modList .mod-item').filter({ hasText: '花活试验场' }).locator('[data-mod-go]').click({ force: true });
  await waitHuman(15000);
  await startRec();
  await p.evaluate(() => {
    try { stopTurnTimer(); } catch (e) {}
    dir = 1; currentColor = 'blue'; pendingWild = null; drawStack = 0; stackType = null; wd4Ctx = null; drewThisTurn = false; busy = false; gameOver = false; phase = 'human'; current = 0;
    players[0].hand = [
      { id: 901, color: 'wild', type: 'mod', value: 0, modName: '命运骰子', modIcon: '🎲', modEffect: 'script', modN: 1, modCode: "if(api.rand()<0.5){api.steal(api.next,2);api.toast('骰运亨通：抢两张');}else{api.extraTurn();api.toast('骰运当头：再来一回');}" },
      { id: 902, color: 'blue', type: 'mod', value: 0, modName: '时之乱流', modIcon: '🌀', modEffect: 'script', modN: 1, modCode: "api.recycleDiscard();api.shuffleHands();api.toast('时空被搅乱了');" },
      { id: 903, color: 'red', type: 'num', value: 7 }, { id: 904, color: 'blue', type: 'num', value: 2 }];
    discard = [{ id: 99, type: 'num', color: 'blue', value: 4 }]; currentColor = 'blue';
    render();
  });
  await pause(1300);
  await p.evaluate(() => { onCardClick(0, document.querySelector('#hand .card')); });
  await pause(800);
  await p.click('.color-btn[data-c="blue"]', { force: true });
  await pause(2400); await clearToast(p);
  await waitHuman(15000).catch(() => {});
  await p.evaluate(() => {
    try { stopTurnTimer(); } catch (e) {}
    if (phase === 'human' && !gameOver) {
      dir = 1; busy = false; phase = 'human'; current = 0; drawStack = 0; pendingWild = null; drewThisTurn = false; currentColor = 'blue';
      players[0].hand = [
        { id: 911, color: 'blue', type: 'mod', value: 0, modName: '时之乱流', modIcon: '🌀', modEffect: 'script', modN: 1, modCode: "api.recycleDiscard();api.shuffleHands();api.toast('时空被搅乱了');" },
        { id: 913, color: 'blue', type: 'num', value: 3 }];
      discard = [{ id: 98, type: 'num', color: 'blue', value: 4 }]; currentColor = 'blue'; render();
    }
  });
  await pause(800);
  await p.evaluate(() => { const c = document.querySelectorAll('#hand .card')[0]; if (c) onCardClick(0, c); });
  await pause(2600); await clearToast(p);
  await waitHuman(12000).catch(() => {});
  await pause(1500);
  await stopRec('v-mod-table', 14.5);

  /* 14) 模组局结算 8s：本地模组 · 不计战绩无奖励 */
  console.log('录 v-mod-end…');
  await p.evaluate(() => {
    try { stopTurnTimer(); } catch (e) {}
    if (!gameOver) {
      players[1].hand = [{ id: 950, color: 'red', type: 'num', value: 3 }, { id: 951, color: 'blue', type: 'num', value: 5 }];
      endRound(1);
    }
  });
  await pause(2300);
  await startRec();
  await pause(1200);
  await p.locator('#scoreText').hover().catch(() => {}); await pause(1800);
  await p.evaluate(() => { const e = document.getElementById('endOverlay'); if (e) { e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); } }); await pause(1800);
  await stopRec('v-mod-end', 7.5);
  await p.evaluate(() => { document.querySelectorAll('.overlay').forEach(el => el.classList.remove('show')); try { if (MOD_SANDBOX.active) modSandboxExit(); } catch (e) {} });
  await pause(300);

  /* 15) 经典场 +4 质疑 6.6s */
  console.log('录 v-wd4…');
  await setupTable('classic');
  await p.evaluate(() => {
    try { stopTurnTimer(); } catch (e) {}
    gameOver = false; phase = 'human'; busy = false; current = 0; dir = 1; drewThisTurn = false; pendingWild = null;
    drawStack = 4; stackType = 'wd4'; wd4Ctx = { by: 1, prevColor: 'blue' };
    players[0].hand = [{ id: 970, color: 'red', type: 'num', value: 7 }, { id: 971, color: 'green', type: 'num', value: 2 }];
    render();
  });
  await pause(800);
  await startRec();
  await pause(1500);
  await p.locator('#challengeBtn').hover().catch(() => {}); await pause(1400);
  await p.click('#challengeBtn', { force: true });
  await pause(2800); await clearToast(p);
  await stopRec('v-wd4', 6.3);

  /* 16) 经典场对局 28.8s：这是什么 / 感谢 / 结尾 */
  console.log('录 v-table-play…');
  await setupTable('classic');
  await startRec();
  await waitHuman(8000).catch(() => {});
  await p.evaluate(() => {
    try { stopTurnTimer(); } catch (e) {}
    dir = 1; busy = false; phase = 'human'; current = 0; drawStack = 0; stackType = null; wd4Ctx = null; drewThisTurn = false; currentColor = 'blue'; pendingWild = null;
    players[0].hand = [
      { id: 980, color: 'blue', type: 'num', value: 7 }, { id: 981, color: 'red', type: 'draw2' },
      { id: 982, color: 'green', type: 'num', value: 2 }, { id: 983, color: 'yellow', type: 'skip' }];
    render();
  });
  await pause(1000);
  await p.evaluate(() => { onCardClick(0, document.querySelector('#hand .card')); });
  await pause(2400); await clearToast(p);
  await waitHuman(15000).catch(() => {});
  await p.evaluate(() => {
    if (phase === 'human' && !gameOver) {
      try { stopTurnTimer(); } catch (e) {}
      busy = false; phase = 'human'; current = 0; drawStack = 0; pendingWild = null; drewThisTurn = false; dir = 1; currentColor = 'red';
      players[0].hand = [{ id: 985, color: 'red', type: 'draw2' }, { id: 986, color: 'red', type: 'num', value: 9 }];
      render();
    }
  });
  await pause(800);
  await p.evaluate(() => { onCardClick(0, document.querySelector('#hand .card')); });
  await pause(2500); await clearToast(p);
  await waitHuman(12000).catch(() => {});
  await p.evaluate(() => {
    if (phase === 'human' && !gameOver) {
      try { stopTurnTimer(); } catch (e) {}
      busy = false; phase = 'human'; current = 0; drawStack = 0; pendingWild = null; drewThisTurn = false; dir = 1; currentColor = 'green';
      players[0].hand = [{ id: 987, color: 'green', type: 'num', value: 4 }, { id: 988, color: 'yellow', type: 'num', value: 6 }];
      render();
    }
  });
  await pause(800);
  await p.evaluate(() => { onCardClick(0, document.querySelector('#hand .card')); });
  await pause(2400); await clearToast(p);
  await waitHuman(12000).catch(() => {});
  await pause(1800);
  await stopRec('v-table-play', 28);

  /* 17) 统计数字卡 9s */
  console.log('录 v-stat…');
  const statHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    body{margin:0;background:radial-gradient(1200px 700px at 50% 42%,#0f4030 0%,#0a241c 62%,#0c2d23 100%);overflow:hidden;width:1920px;height:1080px}
    .wrap{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px}
    .row{display:flex;gap:110px;align-items:flex-end}
    .card{text-align:center;color:#f6e7c0;font-family:'Microsoft YaHei',sans-serif}
    .num{font-size:210px;font-weight:900;background:linear-gradient(180deg,#fff6d8,#f5d47c 55%,#d99c3e);-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:0 10px 34px rgba(0,0,0,.55)}
    .lab{font-size:40px;letter-spacing:12px;color:#cfe6d2;margin-top:6px}
    .title{font-size:46px;letter-spacing:14px;color:#e8d7a8;font-family:'Microsoft YaHei',sans-serif;opacity:.92}
    .glow{position:absolute;width:900px;height:900px;border-radius:50%;filter:blur(90px);background:radial-gradient(circle,rgba(212,175,55,.10),transparent 65%)}
  </style></head><body><div class="glow" style="left:180px;top:60px"></div><div class="glow" style="right:180px;bottom:60px"></div>
  <div class="wrap"><div class="title">— 感 谢 一 路 打 牌 的 你 们 —</div>
  <div class="row">
    <div class="card"><div class="num" id="n1">0</div><div class="lab">累计游玩</div></div>
    <div class="card"><div class="num" id="n2">0</div><div class="lab">单日在线牌友</div></div>
  </div></div>
  <script>
  function tick(id,target,dur){const el=document.getElementById(id);const t0=performance.now();
    (function step(t){const u=Math.min(1,(t-t0)/dur);const e=1-Math.pow(1-u,3);
      el.textContent=Math.round(target*e).toLocaleString();if(u<1)requestAnimationFrame(step);})(t0);}
  requestAnimationFrame(()=>{tick('n1',2000,3400);tick('n2',240,3400);});
  <\/script></body></html>`;
  await p.goto('data:text/html;charset=utf-8,' + encodeURIComponent(statHtml));
  await pause(700);
  await startRec();
  await pause(9000);
  await stopRec('v-stat', 8.5);

  await b.close(); server.close();
  console.log('pageerrors:', errs.length, errs.slice(0, 4));
  console.log('全部素材输出到', OUT);
})();
