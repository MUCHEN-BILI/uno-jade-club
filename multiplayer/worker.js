// UNO 联机服务（Cloudflare Workers + Durable Objects）v0.1 脚手架
// 部署：在 multiplayer 目录执行  npx wrangler login  →  npx wrangler deploy
// 路由：
//   GET /health                     → 健康检查（游戏内「测试连接」用）
//   WS  /room/:code/ws              → 进入房间（每房间一个 Durable Object，经典场 UNO，2~4 人，空位 AI 补齐）
//   GET /vote/state                 → 模式投票：票数、我的额度与任务进度（服务端按 toyOpenId 记账，清存档不重置）
//   POST /vote/cast|task|create     → 投票 / 完成任务领票 / 提交自定义模式
//   POST /vote/admin/extend         → 管理员延长投票截止
// 消息协议（JSON，t 为类型）：
//   客户端 → 服务端：ping | join | ready | start | play | draw | pass | restart | leave
//   服务端 → 客户端：welcome | pong | state | error

import { DurableObject } from 'cloudflare:workers';

const COLORS = ['red', 'yellow', 'blue', 'green'];
const BOT_NAMES = ['机器人·阿呆', '机器人·小智', '机器人·铁蛋'];
const MAX_SEATS = 4;
const TURN_MS = 45000;   // 人类回合超时
// AI 节奏：照搬经典人机场的“思考模式”（index.html beginTurn / aiTurn / doPlay）
const BOT_THINK_MIN = 620;   // 思考下限（经典：520 + rand*320）
const BOT_THINK_RAND = 420;  // 思考随机量
const BOT_SETTLE = 750;      // 出牌后停顿，下一位才开始想（经典 doPlay 后 setTimeout(beginTurn,750)）
const BOT_DRAW_WAIT = 950;   // 摸牌后停顿，再决定出不出（经典 aiTurn 摸牌后 950ms）
const BOT_ALARM_MS = 4000;
const VERSION = '0.8.2';
const MATCH_MIN_HUMANS = 2;    // 随机匹配：至少 2 位真人才能开局
const MATCH_FILL_MS = 10000;   // 凑齐 2 人后再等 10 秒收第 3/4 人，满 4 人或到点开局
const MATCH_LIMIT_MS = 5 * 60 * 1000;   // 随机匹配：最长等待 5 分钟
const QUICK_JOIN_MS = 15000;   // 快速匹配：凑齐后等全部玩家进房的最长时间
const ROOM_TTL_MS = 5 * 60 * 1000;   // 空房回收：无在线真人多久后清理   // 兜底闹钟：正常由 runBotsPaced 驱动，闹钟只防节奏线程意外中断

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'content-type, x-admin-key',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (url.pathname === '/health') {
      return json({ ok: true, service: 'uno-mp', ver: VERSION, time: Date.now() }, cors);
    }
    if (url.pathname === '/presence' && (request.method === 'POST' || request.method === 'GET')) {
      if (!env.PRESENCE) return json({ ok: false, error: '未配置在线统计' }, cors, 503);
      return env.PRESENCE.get(env.PRESENCE.idFromName('global')).fetch(request);
    }
    if (url.pathname === '/match/abandon' && request.method === 'POST') {
      return env.MATCH.get(env.MATCH.idFromName('global')).fetch(request);
    }
    if (url.pathname === '/match/ws') {
      if ((request.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') {
        return json({ ok: false, error: '需要 WebSocket 升级' }, cors, 426);
      }
      return env.MATCH.get(env.MATCH.idFromName('global')).fetch(request);
    }
    if (url.pathname === '/serial/next' || url.pathname === '/serial/peek' || url.pathname === '/serial/state' || url.pathname === '/serial/list' || url.pathname === '/serial/clear' || url.pathname === '/admin/reset-mythics') {
      if (!env.COUNTER) return json({ ok: false, error: '未配置计数器' }, cors, 503);
      return env.COUNTER.get(env.COUNTER.idFromName('global')).fetch(request);
    }
    if (url.pathname.startsWith('/vote/')) {
      if (!env.VOTE) return json({ ok: false, error: '未配置投票服务' }, cors, 503);
      return env.VOTE.get(env.VOTE.idFromName('mode-poll')).fetch(request);
    }
    const m = /^\/room\/([A-Za-z0-9_-]{3,12})\/ws$/.exec(url.pathname);
    if (m) {
      if ((request.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') {
        return json({ ok: false, error: '需要 WebSocket 升级' }, cors, 426);
      }
      const code = m[1].toUpperCase();
      const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
      return stub.fetch(request);
    }
    return json({ ok: false, error: 'not found' }, cors, 404);
  },
};

function json(obj, headers = {}, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...headers },
  });
}

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

let CID = 0;
function makeDeck() {
  const deck = [];
  const add = (color, type, value) => deck.push({ id: 'c' + (++CID), color, type, value });
  for (const c of COLORS) {
    add(c, 'num', 0);
    for (let n = 1; n <= 9; n++) { add(c, 'num', n); add(c, 'num', n); }
    for (const t of ['skip', 'reverse', 'draw2']) { add(c, t); add(c, t); }
  }
  for (let i = 0; i < 4; i++) { add('wild', 'wild'); add('wild', 'wd4'); }
  return shuffle(deck);
}

export class UnoRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx = ctx;
    this.env = env;
    this.state = null;
    this._flushPromise = null;
    this._dirty = false;
    ctx.blockConcurrencyWhile(async () => {
      this.state = (await ctx.storage.get('room')) || null;
    });
  }

  newState(code) {
    return { code, createdAt: Date.now(), phase: 'lobby', hostPid: null, seats: [null, null, null, null], game: null, timerAt: 0, timerKind: null, mode: 'casual', expected: [], joinDeadline: 0, gcAt: 0 };
  }
  // 写库合并：同一事件循环内的多次 save 只落盘一次，取最后一次状态
  save() {
    if (!this.state) return Promise.resolve();
    this._dirty = true;
    if (!this._flushPromise) {
      this._flushPromise = (async () => {
        while (this._dirty && this.state) {
          await Promise.resolve();   // 让同 tick 内的多次 save 先全部标记完，只落盘一次
          this._dirty = false;
          await this.ctx.storage.put('room', this.state);
        }
      })().finally(() => { this._flushPromise = null; });
    }
    return this._flushPromise;
  }
  send(ws, obj) { try { ws.send(JSON.stringify(obj)); } catch (e) {} }
  seatOf(pid) { return this.state ? this.state.seats.findIndex((s) => s && s.pid === pid) : -1; }
  topCard() { const g = this.state.game; return g.discard[g.discard.length - 1]; }
  nextIdx(from, dir) { return (from + dir + MAX_SEATS) % MAX_SEATS; }

  canPlay(card, top, color) {
    if (card.color === 'wild') return true;
    if (card.color === color) return true;
    if (card.type === 'num') return top.type === 'num' && top.value === card.value;
    return card.type === top.type;
  }
  drawOne(g) {
    if (!g.deck.length) {
      const top = g.discard.pop();
      g.deck = shuffle(g.discard.slice());
      g.discard = [top];
    }
    return g.deck.pop() || null;
  }
  bestColor(hand) {
    const cnt = { red: 0, yellow: 0, blue: 0, green: 0 };
    hand.forEach((c) => { if (cnt[c.color] !== undefined) cnt[c.color]++; });
    return COLORS.slice().sort((a, b) => cnt[b] - cnt[a])[0] || 'red';
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/init' && request.method === 'POST') {
      let b = {}; try { b = await request.json(); } catch (e) {}
      if (!this.state) this.state = this.newState(b.code || 'ROOM');
      this.state.mode = b.mode === 'quick' ? 'quick' : 'casual';
      this.state.expected = Array.isArray(b.pids) ? b.pids.map(String) : [];
      this.state.joinDeadline = Date.now() + QUICK_JOIN_MS;
      this.state.gcAt = 0;
      await this.save();
      await this.ctx.storage.setAlarm(this.state.joinDeadline);
      return json({ ok: true, code: this.state.code, mode: this.state.mode });
    }
    const m = /\/room\/([A-Za-z0-9_-]{3,12})\/ws/.exec(url.pathname);
    const code = (m ? m[1] : 'ROOM').toUpperCase();
    if (!this.state) { this.state = this.newState(code); await this.save(); }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ pid: null });
    this.send(server, { t: 'welcome', service: 'uno-mp', ver: VERSION, room: this.publicRoom() });
    return new Response(null, { status: 101, webSocket: client });
  }

  publicRoom() {
    const st = this.state;
    if (!st) return null;
    return { code: st.code, phase: st.phase, seats: st.seats.filter(Boolean).length };
  }

  async webSocketMessage(ws, message) {
    let msg = null;
    try { msg = JSON.parse(typeof message === 'string' ? message : new TextDecoder().decode(message)); } catch (e) { return; }
    if (!msg || typeof msg.t !== 'string') return;
    if (msg.t === 'ping') { this.send(ws, { t: 'pong', ts: msg.ts || 0, now: Date.now() }); return; }
    if (!this.state) return;
    const att = ws.deserializeAttachment() || {};
    const pid = att.pid;

    if (msg.t === 'join') { await this.onJoin(ws, msg); return; }
    if (!pid) { this.send(ws, { t: 'error', msg: '请先加入房间' }); return; }
    const idx = this.seatOf(pid);
    if (idx < 0) { this.send(ws, { t: 'error', msg: '不在房间里' }); return; }

    if (msg.t === 'ready') {
      if (this.state.phase === 'lobby') { this.state.seats[idx].ready = !!msg.ready; this.kick(); }
      return;
    }
    if (msg.t === 'start') {
      if (pid !== this.state.hostPid) { this.send(ws, { t: 'error', msg: '只有房主可以开始' }); return; }
      if (this.state.phase !== 'lobby') return;
      this.startGame();
      this.kick();
      this.ctx.waitUntil(this.runBotsPaced());
      return;
    }
    if (msg.t === 'restart') {
      if (pid !== this.state.hostPid || this.state.phase !== 'over') return;
      this.state.phase = 'lobby'; this.state.game = null; this.state.timerAt = 0; this.state.timerKind = null;
      this.state.seats.forEach((s) => { if (s) { s.ready = !!s.bot; } });
      this.kick();
      return;
    }
    if (msg.t === 'leave') {
      const s = this.state.seats[idx];
      if (s) {
        this.markAbandon(idx);
        s.online = false; if (this.state.phase === 'playing') s.bot = true;
      }
      try { ws.serializeAttachment({ pid: null }); } catch (e) {}
      this.kick();
      this.ctx.waitUntil(this.runBotsPaced());
      return;
    }
    if (msg.t === 'uno' || msg.t === 'catch') {
      if (this.state.phase !== 'playing' || !this.state.game) return;
      const g = this.state.game;
      if (msg.t === 'uno') {
        if (g.unoPending !== idx || g.unoCalled[idx] || g.hands[idx].length !== 1) return;
        g.unoCalled[idx] = true; g.unoPending = -1; g.unoBotCatchAt = 0;
        g.last = { seq: ++g.seq, by: idx, act: 'uno', n: 0 };
        this.kick(); return;
      }
      if (msg.t === 'catch') {
        const target = Number(msg.target);
        if (!Number.isInteger(target) || target < 0 || target >= MAX_SEATS) return;
        if (!this.penalizeUno(target, idx)) { this.send(ws, { t: 'error', msg: '抓漏失败：对方已喊 UNO 或不符合条件' }); return; }
        this.kick();
        this.ctx.waitUntil(this.runBotsPaced());
        return;
      }
    }
    if (msg.t === 'play' || msg.t === 'draw' || msg.t === 'pass') {
      if (this.state.phase !== 'playing' || !this.state.game) return;
      if (this.state.game.current !== idx) { this.send(ws, { t: 'error', msg: '还没轮到你' }); return; }
      let err = null;
      if (msg.t === 'play') err = this.actPlay(idx, String(msg.cid || ''), msg.color);
      else if (msg.t === 'draw') err = this.actDraw(idx);
      else err = this.actPass(idx);
      if (err) { this.send(ws, { t: 'error', msg: err }); return; }
      this.kick();                          // 先把真人这一步立刻广播出去
      this.ctx.waitUntil(this.runBotsPaced());  // AI 回合按经典思考节奏一步步走、每步广播
    }
  }

  async onJoin(ws, msg) {
    const st = this.state;
    const pid = String(msg.pid || '').slice(0, 40) || ('p' + Math.random().toString(36).slice(2, 10));
    let idx = st.seats.findIndex((s) => s && s.pid === pid);
    if (idx < 0) {
      if (st.phase === 'playing') { this.send(ws, { t: 'error', msg: '对局进行中，暂时不能加入' }); return; }
      idx = st.seats.findIndex((s) => !s);
      if (idx < 0) { this.send(ws, { t: 'error', msg: '房间已满（最多 4 人）' }); return; }
      st.seats[idx] = {
        pid, seat: idx,
        name: String(msg.name || '牌友').slice(0, 12),
        avatar: String(msg.avatar || '').slice(0, 300),
        skin: String(msg.skin || 'classic').slice(0, 20),
        frame: String(msg.frame || '').slice(0, 20),
        title: String(msg.title || '').slice(0, 20),
        ready: false, online: true, bot: false,
      };
      if (!st.hostPid) st.hostPid = pid;
    } else {
      const seat = st.seats[idx];
      seat.online = true; seat.bot = false; seat.abandoned = false;   // 重连接管后恢复结算资格
      if (msg.name) seat.name = String(msg.name).slice(0, 12);
      if (msg.avatar) seat.avatar = String(msg.avatar).slice(0, 300);
      if (msg.skin) seat.skin = String(msg.skin).slice(0, 20);
      if (msg.frame !== undefined) seat.frame = String(msg.frame || '').slice(0, 20);
      if (msg.title !== undefined) seat.title = String(msg.title || '').slice(0, 20);
      for (const other of this.ctx.getWebSockets()) {
        if (other === ws) continue;
        const a = other.deserializeAttachment() || {};
        if (a.pid === pid) { try { other.close(4001, 'replaced'); } catch (e) {} }
      }
    }
    ws.serializeAttachment({ pid });
    this.broadcast();
    this.ctx.waitUntil(this.save());
    // 快速匹配房：凑齐全部匹配到的玩家就自动开局（没来的由 AI 补齐 / 超时兜底在 alarm 里）
    const st2 = this.state;
    if (st2.mode === 'quick' && st2.phase === 'lobby' && st2.expected.length) {
      const allIn = st2.expected.every((p2) => st2.seats.some((s) => s && s.pid === p2 && s.online));
      if (allIn) {
        this.startGame();
        this.kick();
        this.ctx.waitUntil(this.runBotsPaced());
      }
    }
  }

  startGame() {
    const st = this.state;
    const names = shuffle(BOT_NAMES.slice());
    st.seats.forEach((s, i) => {
      if (!s) {
        st.seats[i] = { pid: 'bot_' + i, seat: i, name: names.pop() || ('机器人' + i), avatar: '', skin: 'classic', frame: '', title: '', ready: true, online: true, bot: true };
      } else { s.bot = (s.pid || '').indexOf('bot_') === 0; s.ready = true; }
    });
    const deck = makeDeck();
    const hands = st.seats.map(() => []);
    for (let k = 0; k < 7; k++) for (let i = 0; i < MAX_SEATS; i++) hands[i].push(deck.pop());
    let top;
    do { top = deck.pop(); } while (top.type !== 'num');
    const hostIdx = Math.max(0, st.seats.findIndex((s) => s && s.pid === st.hostPid));
    st.game = { deck, hands, discard: [top], color: top.color, current: hostIdx, dir: 1, drawnCardId: null, winner: null, startedAt: Date.now(), seq: 0, last: null,
      unoPending: -1, unoCalled: [false, false, false, false], unoBotCatchAt: 0 };
    st.phase = 'playing';
    st.timerAt = 0; st.timerKind = null;
  }

  actPlay(seatIdx, cid, color) {
    const st = this.state, g = st.game;
    if (!g || st.phase !== 'playing') return '对局未开始';
    if (g.current !== seatIdx) return '还没轮到你';
    const hand = g.hands[seatIdx];
    const ci = hand.findIndex((c) => c.id === cid);
    if (ci < 0) return '手牌里没有这张牌';
    const card = hand[ci], top = this.topCard();
    if (!this.canPlay(card, top, g.color)) return '这张牌不符合出牌规则';
    // 联机版经典 UNO 网游规则：打最后一张牌前必须先喊 UNO
    if (hand.length === 1 && !g.unoCalled[seatIdx]) return '请先喊 UNO，再打最后一张牌';
    let chosen = null;
    if (card.color === 'wild') {
      if (!COLORS.includes(color)) return '万能牌需要先选颜色';
      chosen = color;
    }
    hand.splice(ci, 1);
    g.discard.push(card);
    g.color = chosen || card.color;
    g.drawnCardId = null;
    // 出牌后的 UNO 待喊状态（真人与 AI 同规则）
    if (hand.length === 1) {
      const isBot = !!(st.seats[seatIdx] && st.seats[seatIdx].bot);
      const shout = isBot ? Math.random() >= 0.25 : false;   // AI 75% 喊、25% 忘喊给玩家抓
      g.unoCalled[seatIdx] = shout;
      g.unoPending = shout ? -1 : seatIdx;
      g.unoBotCatchAt = 0;
    } else if (g.unoPending === seatIdx) {
      g.unoPending = -1; g.unoCalled[seatIdx] = false;
    }
    let extra = 0;
    if (hand.length === 0) {
      g.unoPending = -1;
      g.winner = seatIdx; st.phase = 'over'; st.timerAt = 0; st.timerKind = null;
      g.last = { seq: ++g.seq, by: seatIdx, act: 'play', card, color: g.color, n: 0 };
      return null;
    }
    let next = this.nextIdx(seatIdx, g.dir);
    if (card.type === 'reverse') { g.dir *= -1; next = this.nextIdx(seatIdx, g.dir); }
    else if (card.type === 'skip') { next = this.nextIdx(next, g.dir); }
    else if (card.type === 'draw2' || card.type === 'wd4') {
      const n = card.type === 'draw2' ? 2 : 4;
      extra = n;
      const victim = g.hands[next];
      for (let k = 0; k < n; k++) { const c = this.drawOne(g); if (c) victim.push(c); }
      next = this.nextIdx(next, g.dir);
    }
    g.current = next;
    g.last = { seq: ++g.seq, by: seatIdx, act: 'play', card, color: g.color, n: extra };
    return null;
  }

  actDraw(seatIdx) {
    const st = this.state, g = st.game;
    if (!g || st.phase !== 'playing') return '对局未开始';
    if (g.current !== seatIdx) return '还没轮到你';
    if (g.drawnCardId) return '本回合已经摸过牌了';
    const card = this.drawOne(g);
    if (!card) { g.current = this.nextIdx(seatIdx, g.dir); return null; }
    g.hands[seatIdx].push(card);
    if (g.unoPending === seatIdx) { g.unoPending = -1; g.unoCalled[seatIdx] = false; g.unoBotCatchAt = 0; }
    g.last = { seq: ++g.seq, by: seatIdx, act: 'draw', n: 1 };
    const top = this.topCard();
    if (this.canPlay(card, top, g.color)) {
      g.drawnCardId = card.id;   // 摸到能出的牌：可以出，也可以点「过」
    } else {
      g.current = this.nextIdx(seatIdx, g.dir);   // 摸到出不了：自动过
    }
    return null;
  }

  actPass(seatIdx) {
    const st = this.state, g = st.game;
    if (!g || st.phase !== 'playing') return '对局未开始';
    if (g.current !== seatIdx) return '还没轮到你';
    if (!g.drawnCardId) return '还没摸牌，不能过';
    g.drawnCardId = null;
    g.current = this.nextIdx(seatIdx, g.dir);
    g.last = { seq: ++g.seq, by: seatIdx, act: 'pass', n: 0 };
    return null;
  }

  // 中途退出：交给 AI 托管打完本局，标记 abandoned 用于跳过经济结算；仅随机匹配计入连退冷却
  markAbandon(idx) {
    const st = this.state, g = st && st.game;
    if (!st || st.phase !== 'playing' || !g || g.winner !== null) return;
    const s = st.seats[idx];
    if (!s || s.abandoned) return;
    s.abandoned = true;
    if (st.mode === 'quick' && s.pid) {
      try {
        const stub = this.env.MATCH.get(this.env.MATCH.idFromName('global'));
        this.ctx.waitUntil(stub.fetch(new Request('https://match/abandon', {
          method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ pid: s.pid })
        })));
      } catch (e) {}
    }
  }

  penalizeUno(target, by) {
    const st = this.state, g = st && st.game;
    if (!g || st.phase !== 'playing') return false;
    if (g.unoPending !== target || g.unoCalled[target] || g.hands[target].length !== 1) return false;
    for (let k = 0; k < 2; k++) { const c = this.drawOne(g); if (c) g.hands[target].push(c); }
    g.unoPending = -1; g.unoCalled[target] = false; g.unoBotCatchAt = 0;
    g.last = { seq: ++g.seq, by, act: 'catch', target, n: 2 };
    return true;
  }
  // AI 补位有 70% 概率抓漏：真人剩 1 张且未喊 UNO 时触发（30% 放过，仍可补喊）
  async checkUnoBotCatch() {
    const st = this.state, g = st && st.game;
    if (!g || st.phase !== 'playing' || g.unoPending < 0 || g.unoCalled[g.unoPending]) return false;
    const target = g.unoPending;
    const tSeat = st.seats[target];
    if (!tSeat || tSeat.bot || g.hands[target].length !== 1) return false;
    const bots = st.seats.map((s, i) => (s && s.bot) ? i : -1).filter(i => i >= 0);
    if (!bots.length) return false;
    if (!g.unoBotCatchAt) {
      g.unoBotCatchAt = Math.random() < 0.70 ? Date.now() + 900 : -1;
      return false;
    }
    if (g.unoBotCatchAt < 0 || Date.now() < g.unoBotCatchAt) return false;
    if (!this.penalizeUno(target, bots[0])) return false;
    this.kick();
    this.ctx.waitUntil(this.runBotsPaced());
    return true;
  }

  // AI 轮到自己出最后一张牌时，若之前故意忘喊 UNO 且玩家没抓漏，自动补喊，避免 actPlay 拒绝出牌导致对局卡死
  ensureUnoShout(seatIdx) {
    const st = this.state, g = st && st.game;
    if (!g || st.phase !== 'playing') return false;
    if (g.unoPending !== seatIdx || g.unoCalled[seatIdx] || g.hands[seatIdx].length !== 1) return false;
    g.unoCalled[seatIdx] = true;
    g.unoPending = -1;
    g.unoBotCatchAt = 0;
    g.last = { seq: ++g.seq, by: seatIdx, act: 'uno', n: 0 };
    return true;
  }

  // AI 一步：能出就出一张（'played'）；不能出就只摸一张（'drew'，摸到能出的记 drawnCardId，等 BOT_DRAW_WAIT 后再出）
  botStep(seatIdx) {
    const st = this.state, g = st.game;
    if (!g || st.phase !== 'playing' || g.current !== seatIdx) return null;
    this.ensureUnoShout(seatIdx);
    const hand = g.hands[seatIdx], top = this.topCard();
    const playable = hand.filter((c) => this.canPlay(c, top, g.color));
    if (playable.length) {
      playable.sort((a, b) => (a.color === 'wild' ? 1 : 0) - (b.color === 'wild' ? 1 : 0));
      const card = playable[0];
      const color = card.color === 'wild' ? this.bestColor(hand) : undefined;
      return this.actPlay(seatIdx, card.id, color) ? null : 'played';
    }
    if (g.drawnCardId) {           // 上一步摸到能出的牌 → 停够时间后打出去
      const card = hand.find((c) => c.id === g.drawnCardId);
      if (card) {
        const color = card.color === 'wild' ? this.bestColor(hand) : undefined;
        return this.actPlay(seatIdx, card.id, color) ? null : 'played';
      }
      g.drawnCardId = null;
    }
    const c = this.drawOne(g);
    if (!c) { g.current = this.nextIdx(seatIdx, g.dir); return 'pass'; }
    hand.push(c);
    g.last = { seq: ++g.seq, by: seatIdx, act: 'draw', n: 1 };
    if (this.canPlay(c, top, g.color)) { g.drawnCardId = c.id; return 'drew'; }
    g.current = this.nextIdx(seatIdx, g.dir);
    return 'drew';
  }

  autoMove(seatIdx) {
    const st = this.state, g = st.game;
    if (!g || st.phase !== 'playing' || g.current !== seatIdx) return;
    this.ensureUnoShout(seatIdx);
    const hand = g.hands[seatIdx], top = this.topCard();
    const playable = hand.filter((c) => this.canPlay(c, top, g.color));
    if (playable.length) {
      const card = playable[0];
      const color = card.color === 'wild' ? this.bestColor(hand) : undefined;
      if (!this.actPlay(seatIdx, card.id, color)) return;
      return;
    }
    const c = this.drawOne(g);
    if (c) {
      hand.push(c);
      if (this.canPlay(c, top, g.color)) {
        const color = c.color === 'wild' ? this.bestColor(hand) : undefined;
        if (!this.actPlay(seatIdx, c.id, color)) return;
      }
    }
    g.current = this.nextIdx(seatIdx, g.dir);
    g.drawnCardId = null;
  }

  // 立刻广播 + 后台落盘 + 后台重设闹钟（不阻塞当前消息）
  kick() {
    this.broadcast();
    this.ctx.waitUntil(this.save());
    this.ctx.waitUntil(this.schedule());
    this.touchGC();
  }

  // 空房回收：没有在线真人且不在对局中 → ROOM_TTL_MS 后清理（有真人回来就取消）
  touchGC() {
    const st = this.state;
    if (!st) return;
    const anyOnline = st.seats.some((s) => s && s.online && !s.bot);
    if (!anyOnline && st.phase !== 'playing') {
      if (!st.gcAt) st.gcAt = Date.now() + ROOM_TTL_MS;
      this.ctx.waitUntil(this.ctx.storage.setAlarm(st.gcAt));
    } else {
      st.gcAt = 0;
    }
  }

  // AI 回合：照经典人机场的思考节奏 —— 思考 0.6~1.0s → 出牌/摸牌 → 出牌后停 750ms / 摸牌后停 950ms，
  // 每一步单独广播，客户端逐张渲染并提示“谁出了什么牌”。
  async runBotsPaced() {
    if (this._botRun) return;              // 已有 AI 节奏在跑
    this._botRun = true;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    try {
      let guard = 0;
      while (guard++ < 24) {
        const st = this.state;
        if (!st || st.phase !== 'playing' || !st.game) break;
        await this.checkUnoBotCatch();   // AI 70% 抓漏：玩家剩 1 张未喊 UNO 时触发
        const g = st.game;
        const cur = st.seats[g.current];
        if (!cur) break;
        if (!(cur.bot || !cur.online)) break;      // 轮到真人就停
        const seatIdx = g.current;
        const still = () => {
          const s2 = this.state;
          return !!(s2 && s2.phase === 'playing' && s2.game && s2.game.current === seatIdx);
        };
        // ① 思考（随机 0.6~1.0s，和经典人机场一样）
        await sleep(BOT_THINK_MIN + Math.random() * BOT_THINK_RAND);
        if (!still()) break;                       // 等待期间轮次变了（重连/退出等）
        // ② 行动：出一张 / 摸一张
        const act = this.botStep(seatIdx);
        if (!act) break;
        this.broadcast();                          // 每出一张牌 / 每摸一张牌都单独广播，客户端逐张渲染
        this.ctx.waitUntil(this.save());
        this.ctx.waitUntil(this.schedule());
        if (act === 'drew') {
          // ③ 摸牌后停 950ms 再决定（摸到能出的就打出去，否则下一位）
          await sleep(BOT_DRAW_WAIT);
          if (!still()) break;
          const g2 = this.state.game;
          if (g2 && g2.drawnCardId) {
            const act2 = this.botStep(seatIdx);
            if (act2 === 'played') {
              // 中间这一步只广播，落盘与闹钟由下一轮或 finally 统一收尾，省一半写入
              this.broadcast();
              await sleep(BOT_SETTLE);
            }
          }
        } else if (act === 'played') {
          // ④ 出牌后停 750ms，下一位才开始想（经典人机场同款停顿）
          await sleep(BOT_SETTLE);
        }
      }
    } finally {
      this._botRun = false;
      // 节奏线程结束时补一次落盘与闹钟，确保最后一步不丢
      this.ctx.waitUntil(this.save());
      try { await this.schedule(); } catch (e) {}
    }
  }

  async schedule() {
    const st = this.state;
    if (!st || st.phase !== 'playing' || !st.game) {
      if (st) { st.timerAt = 0; st.timerKind = null; }
      return;
    }
    const g = st.game;
    const cur = st.seats[g.current];
    const isBot = !cur || cur.bot || !cur.online;
    const at = Date.now() + (isBot ? BOT_ALARM_MS : TURN_MS);
    st.timerAt = at; st.timerKind = isBot ? 'bot' : 'timeout';
    await this.ctx.storage.setAlarm(at);
  }

  async alarm() {
    const st = this.state;
    if (!st) return;
    // 空房回收
    if (st.gcAt && Date.now() >= st.gcAt) {
      const anyOnline = st.seats.some((s) => s && s.online && !s.bot);
      if (!anyOnline && st.phase !== 'playing') {
        this.state = this.newState(st.code);
        await this.save();
        return;
      }
      st.gcAt = 0;
    }
    // 快速匹配房：到点还有人没进来 → 不等了，现有真人 + AI 补齐直接开
    if (st.phase === 'lobby') {
      if (st.mode === 'quick' && st.joinDeadline && Date.now() + 50 >= st.joinDeadline && st.seats.some((s) => s && s.online && !s.bot)) {
        this.startGame();
        this.kick();
        this.ctx.waitUntil(this.runBotsPaced());
      }
      return;
    }
    if (st.phase !== 'playing' || !st.game) return;
    await this.checkUnoBotCatch();
    if (st.timerAt && Date.now() + 50 < st.timerAt) return;   // 旧闹钟
    const g = st.game;
    const cur = st.seats[g.current];
    if (!cur) return;
    if (cur.bot || !cur.online) this.botStep(g.current);
    else this.autoMove(g.current);
    this.broadcast();
    await this.save();
    await this.schedule();
    this.ctx.waitUntil(this.runBotsPaced());
  }

  broadcast() {
    if (!this.state) return;
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment() || {};
      const seatIdx = a.pid ? this.seatOf(a.pid) : -1;
      this.send(ws, this.viewFor(seatIdx));
    }
  }

  viewFor(seatIdx) {
    const st = this.state, g = st.game;
    return {
      t: 'state',
      room: { code: st.code, phase: st.phase, host: st.hostPid, mode: st.mode || 'casual' },
      you: seatIdx,
      seats: st.seats.map((s, i) => s ? {
        pid: s.pid, abandoned: !!s.abandoned,
        name: s.name, avatar: s.avatar, skin: s.skin, frame: s.frame, title: s.title,
        ready: !!s.ready, online: !!s.online, bot: !!s.bot, host: s.pid === st.hostPid,
        count: g ? g.hands[i].length : 0,
      } : null),
      game: g ? {
        color: g.color, current: g.current, dir: g.dir, top: g.discard[g.discard.length - 1],
        deckCount: g.deck.length, discardCount: g.discard.length,
        hand: seatIdx >= 0 ? g.hands[seatIdx] : [],
        drawnCardId: g.drawnCardId, winner: g.winner,
        last: g.last || null,
        unoPending: g.unoPending ?? -1, unoCalled: g.unoCalled || [false, false, false, false],
      } : null,
    };
  }

  async webSocketClose(ws) {
    const att = ws.deserializeAttachment() || {};
    if (!att.pid || !this.state) return;
    const idx = this.seatOf(att.pid);
    if (idx < 0) return;
    const seat = this.state.seats[idx];
    this.markAbandon(idx);
    seat.online = false;
    if (this.state.phase === 'playing') seat.bot = true;   // 掉线由 AI 托管，随时可重连接管
    this.kick();
    this.ctx.waitUntil(this.runBotsPaced());
  }

  async webSocketError(ws) {
    try { await this.webSocketClose(ws); } catch (e) {}
  }
}

/* ============ 快速匹配（全局队列 DO） ============ */
function randomRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

export class Matchmaker extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx = ctx; this.env = env; this._pumping = false;
    this._readySince = null; this._abandons = null;
  }
  async fetch(request) {
    const url = new URL(request.url);
    if ((url.pathname === '/abandon' || url.pathname === '/match/abandon') && request.method === 'POST') {
      let b = {}; try { b = await request.json(); } catch (e) {}
      await this.recordAbandon(String(b.pid || ''));
      return json({ ok: true });
    }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ pid: null });
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, message) {
    let msg = null;
    try { msg = JSON.parse(typeof message === 'string' ? message : new TextDecoder().decode(message)); } catch (e) { return; }
    if (!msg || typeof msg.t !== 'string') return;
    if (msg.t === 'ping') { try { ws.send(JSON.stringify({ t: 'pong', ts: msg.ts || 0 })); } catch (e) {} return; }
    if (msg.t === 'queue') {
      const pid = String(msg.pid || '').slice(0, 40) || ('p' + Math.random().toString(36).slice(2, 10));
      const ab = this._abandons || ((this._abandons = (await this.ctx.storage.get('abandons')) || {}));
      const rec = ab[pid];
      if (rec && rec.cooldownUntil > Date.now()) {
        try { ws.send(JSON.stringify({ t: 'match_blocked', msg: '退出局数太多，需要休息 5 分钟后再匹配', remainSec: Math.ceil((rec.cooldownUntil - Date.now()) / 1000) })); } catch (e) {}
        return;
      }
      ws.serializeAttachment({ pid, rp: Number(msg.rp) || 0, since: Date.now(), room: null });
      this.pumpSoon();
      return;
    }
    if (msg.t === 'cancel') { try { ws.close(4002, 'cancel'); } catch (e) {} }
  }
  async recordAbandon(pid) {
    if (!pid) return;
    const all = this._abandons || ((this._abandons = (await this.ctx.storage.get('abandons')) || {}));
    const now = Date.now();
    const rec = all[pid] || { count: 0, lastAt: 0, cooldownUntil: 0 };
    rec.count = (now - (rec.lastAt || 0) < 30 * 60 * 1000) ? (rec.count | 0) + 1 : 1;
    rec.lastAt = now;
    if (rec.count > 2) { rec.cooldownUntil = now + 5 * 60 * 1000; rec.count = 0; }
    all[pid] = rec;
    for (const k of Object.keys(all)) if (now - (all[k].lastAt || 0) > 86400000) delete all[k];
    this._abandons = all;
    await this.ctx.storage.put('abandons', all);
  }
  async webSocketClose() { this.pumpSoon(); }
  async webSocketError() { this.pumpSoon(); }
  pumpSoon() { this.ctx.waitUntil(this.pump()); }
  async pump() {
    if (this._pumping) { this._pumpAgain = true; return; }
    this._pumping = true;
    this._pumpAgain = false;
    try {
      const now = Date.now();
      const waiting = [];
      for (const ws of this.ctx.getWebSockets()) {
        const a = ws.deserializeAttachment() || {};
        if (a.pid && !a.room) {
          if (now - (a.since || now) >= MATCH_LIMIT_MS) {
            try { ws.send(JSON.stringify({ t: 'match_timeout', limit: MATCH_LIMIT_MS })); } catch (e) {}
            try { ws.serializeAttachment({ pid: null }); } catch (e) {}
            try { ws.close(4003, 'match_timeout'); } catch (e) {}
            continue;
          }
          waiting.push({ ws, a });
        }
      }
      if (!waiting.length) return;
      waiting.sort((x, y) => x.a.since - y.a.since);   // 等得最久的优先
      let readySince = this._readySince;
      if (readySince == null) readySince = this._readySince = Number((await this.ctx.storage.get('readySince')) || 0);
      let group = null, fillLeft = 0, nextAlarm = 0;
      if (waiting.length >= MATCH_MIN_HUMANS) {
        const since = readySince || now;
        if (!readySince) { this._readySince = since; await this.ctx.storage.put('readySince', since); }
        fillLeft = Math.max(0, MATCH_FILL_MS - (now - since));
        if (waiting.length >= MAX_SEATS || fillLeft <= 0) {
          const anchor = waiting[0];
          // 优先凑 RP 最接近的 2~4 位真人；不跨段位硬凑单人 AI 局
          const rest = waiting.slice(1).sort((x, y) => Math.abs(x.a.rp - anchor.a.rp) - Math.abs(y.a.rp - anchor.a.rp));
          group = [anchor, ...rest.slice(0, MAX_SEATS - 1)];
          this._readySince = 0;
          await this.ctx.storage.delete('readySince');
        } else {
          nextAlarm = now + fillLeft;
        }
      } else {
        if (readySince) { this._readySince = 0; await this.ctx.storage.delete('readySince'); }
        nextAlarm = Math.min(...waiting.map(w => w.a.since + MATCH_LIMIT_MS));
      }
      for (const w of waiting) {
        try { w.ws.send(JSON.stringify({ t: 'match_status', waiting: waiting.length, need: MATCH_MIN_HUMANS, fillLeft, elapsed: now - w.a.since, limit: MATCH_LIMIT_MS })); } catch (e) {}
      }
      if (!group) {
        // 每 2 秒复查一次（新玩家入队会由 pumpSoon 立即触发，不影响凑人手感），alarm 请求减半
        await this.ctx.storage.setAlarm(now + 2000);
        return;
      }
      await this.form(group);
      if (waiting.length > group.length) await this.ctx.storage.setAlarm(Date.now() + 300);   // 剩下的人下一轮再配
    } finally {
      this._pumping = false;
      if (this._pumpAgain) { this._pumpAgain = false; this.ctx.waitUntil(this.pump()); }
    }
  }
  async alarm() { this.ctx.waitUntil(this.pump()); }
  async form(group) {
    const code = randomRoomCode();
    const pids = group.map((g) => g.a.pid);
    const stub = this.env.ROOMS.get(this.env.ROOMS.idFromName(code));
    const r = await stub.fetch(new Request('https://room/init', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code, mode: 'quick', pids }) }));
    if (!r.ok) return;
    for (const g of group) {
      try { g.ws.serializeAttachment(Object.assign({}, g.a, { room: code })); } catch (e) {}
      try { g.ws.send(JSON.stringify({ t: 'matched', code, mode: 'quick', n: pids.length })); } catch (e) {}
    }
  }
}

/* ============ 神话限量编号（第 1 期全服限量 200 份 + 编号名册 + epoch 清服） ============ */
const MYTHIC_MAX = 200;
export class SerialCounter extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.ctx = ctx; this.env = env; }
  async fetch(request) {
    const url = new URL(request.url);
    const corsH = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'content-type, x-admin-key',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsH });
    const cur = (await this.ctx.storage.get('serial')) || 0;
    const epoch = (await this.ctx.storage.get('epoch')) || 1;
    const owners = (await this.ctx.storage.get('owners')) || [];
    const pub = () => owners.filter(o => o.epoch === epoch).map(o => ({ n: o.n, name: o.name, avatar: o.avatar, ts: o.ts }));
    if (url.pathname === '/serial/peek' || url.pathname === '/serial/state')
      return json({ ok: true, n: cur, max: MYTHIC_MAX, epoch, soldout: cur >= MYTHIC_MAX }, corsH);
    if (url.pathname === '/serial/list')
      return json({ ok: true, n: cur, max: MYTHIC_MAX, epoch, soldout: cur >= MYTHIC_MAX, owners: pub() }, corsH);
    if (url.pathname === '/serial/next') {
      let body = {};
      try { body = await request.json(); } catch (e) {}
      const openId = String(body.openId || '').slice(0, 64);
      if (!openId) return json({ ok: false, error: 'need_auth', msg: '需先授权 B 站资料才能领取全服编号' }, corsH, 401);
      if (cur >= MYTHIC_MAX) return json({ ok: false, error: 'soldout', n: cur, max: MYTHIC_MAX, epoch }, corsH);
      if (owners.some(o => o.oid === openId && o.epoch === epoch))
        return json({ ok: false, error: 'already_claimed', n: cur, epoch }, corsH);
      const next = cur + 1;
      const rec = {
        n: next,
        name: String(body.name || '神秘牌友').slice(0, 20),
        avatar: String(body.avatar || '').slice(0, 300),
        oid: openId, epoch, ts: Date.now()
      };
      owners.push(rec);
      await this.ctx.storage.put({ serial: next, owners });
      return json({ ok: true, n: next, max: MYTHIC_MAX, epoch, soldout: next >= MYTHIC_MAX }, corsH);
    }
    if (url.pathname === '/serial/clear' && request.method === 'POST') {
      let body = {};
      try { body = await request.json(); } catch (e) {}
      const openId = String(body.openId || '').slice(0, 64);
      if (!openId) return json({ ok: false, error: 'need_auth', msg: '需提供 toyOpenId' }, corsH, 401);
      // 清空存档时移除本人名册记录，后续编号依次前移补位（002→001），保证编号连续且不被后来者抢先号
      const keep = owners.filter(o => !(o.epoch === epoch && o.oid === openId));
      const cleared = owners.length - keep.length;
      let n = 0;
      const updated = keep.map(o => {
        if (o.epoch === epoch) { o.n = ++n; return o; }
        return o;
      });
      await this.ctx.storage.put({ serial: n, owners: updated });
      return json({ ok: true, cleared, n, max: MYTHIC_MAX, epoch, soldout: n >= MYTHIC_MAX }, corsH);
    }
    if (url.pathname === '/admin/reset-mythics' && request.method === 'POST') {
      const key = request.headers.get('x-admin-key') || '';
      if (key !== (this.env.ADMIN_KEY || 'uno-dev-8523')) return json({ ok: false, error: 'forbidden' }, corsH, 403);
      const ne = epoch + 1;
      await this.ctx.storage.put({ serial: 0, owners: [], epoch: ne });
      return json({ ok: true, n: 0, max: MYTHIC_MAX, epoch: ne }, corsH);
    }
    return json({ ok: false, error: 'not found' }, corsH, 404);
  }
}

/* ============ 在线统计（匿名 pid，免登录/免授权也计入；客户端手动刷新，180s 在线窗口） ============ */
const PRESENCE_TTL_MS = 180000;
function bjDay(ts) { return new Date(ts + 8 * 3600000).toISOString().slice(0, 10); }
export class PresenceHub extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.ctx = ctx; this.env = env; this._live = null; this._day = null; this._putAt = {}; }
  async fetch(request) {
    const corsH = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'content-type',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsH });
    const now = Date.now();
    if (!this._live || !this._day) {
      const [live, day] = await Promise.all([this.ctx.storage.get('live'), this.ctx.storage.get('day')]);
      this._live = live || {};
      this._day = day || { key: '', pids: {} };
    }
    const live = this._live, day = this._day;
    const key = bjDay(now);
    let dirty = false;
    if (day.key !== key) { day.key = key; day.pids = {}; dirty = true; }
    let pruned = false;
    for (const pid in live) if (now - live[pid] > PRESENCE_TTL_MS) { delete live[pid]; delete this._putAt[pid]; pruned = true; }
    if (request.method === 'POST') {
      let body = {};
      try { body = await request.json(); } catch (e) {}
      const pid = String(body.pid || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
      // 内存时间戳每次都刷新，保证 180s 在线窗口准确；只在距上次落盘 >30s 时写库
      if (pid) {
        live[pid] = now; day.pids[pid] = 1;
        if (now - (this._putAt[pid] || 0) > 30000 || pruned) {
          this._putAt[pid] = now; dirty = true;
        }
      }
      if (dirty) await this.ctx.storage.put({ live, day });
    }
    return json({ ok: true, online: Object.keys(live).length, today: Object.keys(day.pids).length, day: key }, corsH);
  }
}

/* ============ 模式投票（5 天选举 + 4 个小任务发票 + 玩家自定义模式全员可见可投） ============
   防刷核心：身份只认 B站 Toy 平台下发的稳定 toyOpenId，票额/已投/任务进度全存服务端，
   与本地 localStorage 和 Toy 云存档彻底解耦——清存档后重新授权仍是同一个 openId，刷不出新票。
   所有写操作经内存串行队列，查重与加票原子完成。 */
const VOTE_MS = 5 * 24 * 3600 * 1000;
const VOTE_TASK_KEYS = ['visit', 'game1', 'game3', 'alt'];
const VOTE_BUILTIN = new Set([
  'flip', 'nomercy', '70swap', 'samecolor', '2v2', 'jumpin', 'challenge4', 'allwild',
  'spin', 'dare', 'pairmatch', 'reverse4', 'crazy8', 'maumau', 'stack', 'party'
]);
const VOTE_CUSTOM_MAX = 80;
const VOTE_CREATE_MAX = 2;
const cleanText = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);

export class PollBox extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.ctx = ctx; this.env = env; this._q = Promise.resolve(); this._poll = null; }
  // 串行化所有请求，避免 get→改→put 之间交错丢票
  locked(fn) {
    const prev = this._q;
    let release;
    this._q = new Promise((r) => { release = r; });
    return prev.then(async () => { try { return await fn(); } finally { release(); } });
  }
  async load() {
    if (this._poll) return this._poll;   // 所有读写都在 locked 串行队列内，内存缓存安全
    let d = await this.ctx.storage.get('poll');
    if (!d) {
      d = { endsAt: Date.now() + VOTE_MS, counts: {}, custom: [], ballots: {} };
      await this.ctx.storage.put('poll', d);
    }
    this._poll = d;
    return d;
  }
  async fetch(request) {
    const url = new URL(request.url);
    const corsH = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'content-type, x-admin-key',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsH });
    return this.locked(async () => {
      const d = await this.load();
      const now = Date.now();
      const expired = () => now >= (d.endsAt || 0);
      const oidOf = (body) => cleanText(body.openId, 64);
      const ballotOf = (oid) => {
        if (!oid) return null;
        if (!d.ballots[oid]) d.ballots[oid] = { used: 0, picks: {}, tasks: {}, baseGames: null, created: 0, name: '' };
        return d.ballots[oid];
      };
      const allowed = (b) => 1 + VOTE_TASK_KEYS.filter((k) => b && b.tasks && b.tasks[k]).length;
      const optionExists = (id) => VOTE_BUILTIN.has(id) || d.custom.some((c) => c.id === id);
      const bodyOf = async () => { let b = {}; try { b = await request.json(); } catch (e) {} return b || {}; };
      const pubOptions = () => d.custom.map((c) => ({
        id: c.id, name: c.name, desc: c.desc, origin: c.origin,
        custom: true, by: c.by, byName: c.byName, ts: c.ts, votes: d.counts[c.id] || 0
      }));
      const pubMe = (oid) => {
        const b = d.ballots[oid];
        if (!b) return null;
        return { used: b.used || 0, allow: allowed(b), picks: b.picks || {}, tasks: b.tasks || {}, created: b.created || 0 };
      };
      const pub = (oid, extra = {}) => json({
        ok: true, endsAt: d.endsAt, serverNow: now, expired: expired(),
        counts: d.counts, custom: pubOptions(),
        totalVotes: Object.values(d.counts).reduce((a, b) => a + (Number(b) || 0), 0),
        voterCount: Object.keys(d.ballots).filter((k) => (d.ballots[k].used || 0) > 0).length,
        me: pubMe(oid), ...extra
      }, corsH);

      if (url.pathname === '/vote/state' && request.method === 'GET') {
        return pub(cleanText(url.searchParams.get('openId'), 64));
      }
      if (url.pathname === '/vote/cast' && request.method === 'POST') {
        if (expired()) return json({ ok: false, error: 'ended', msg: '投票已截止' }, corsH, 403);
        const body = await bodyOf();
        const oid = oidOf(body);
        if (!oid) return json({ ok: false, error: 'need_auth', msg: '需先授权 B 站资料才能投票' }, corsH, 401);
        const optId = cleanText(body.optionId, 48);
        if (!optionExists(optId)) return json({ ok: false, error: 'bad_option', msg: '选项不存在' }, corsH, 400);
        const n = Math.max(1, Math.min(5, parseInt(body.n, 10) || 1));
        const b = ballotOf(oid);
        b.name = cleanText(body.name, 20) || b.name;
        const allow = allowed(b);
        if ((b.used || 0) + n > allow)
          return json({ ok: false, error: 'no_quota', msg: '票不够了，完成活动任务可领更多票', used: b.used, allow }, corsH, 409);
        b.used = (b.used || 0) + n;
        b.picks = b.picks || {};
        b.picks[optId] = (b.picks[optId] || 0) + n;
        d.counts[optId] = (d.counts[optId] || 0) + n;
        await this.ctx.storage.put('poll', d);
        return pub(oid, { voted: n, optionId: optId });
      }
      if (url.pathname === '/vote/task' && request.method === 'POST') {
        if (expired()) return json({ ok: false, error: 'ended', msg: '投票已截止' }, corsH, 403);
        const body = await bodyOf();
        const oid = oidOf(body);
        if (!oid) return json({ ok: false, error: 'need_auth', msg: '需先授权 B 站资料才能领票' }, corsH, 401);
        const task = cleanText(body.task, 16);
        if (!VOTE_TASK_KEYS.includes(task)) return json({ ok: false, error: 'bad_task' }, corsH, 400);
        const b = ballotOf(oid);
        b.name = cleanText(body.name, 20) || b.name;
        const games = Math.max(0, parseInt(body.games, 10) || 0);
        if (b.baseGames == null) b.baseGames = games;
        if (!b.tasks[task]) {
          let ok = false;
          if (task === 'visit') ok = true;
          else if (task === 'game1') ok = (games - b.baseGames) >= 1;
          else if (task === 'game3') ok = (games - b.baseGames) >= 3;
          else if (task === 'alt') ok = !!body.alt;
          if (!ok) return json({ ok: false, error: 'not_done', msg: '任务还没完成', me: pubMe(oid) }, corsH, 400);
          b.tasks[task] = now;
          await this.ctx.storage.put('poll', d);
          return pub(oid, { reward: 1, task });
        }
        return pub(oid, { already: true });
      }
      if (url.pathname === '/vote/create' && request.method === 'POST') {
        if (expired()) return json({ ok: false, error: 'ended', msg: '投票已截止' }, corsH, 403);
        const body = await bodyOf();
        const oid = oidOf(body);
        if (!oid) return json({ ok: false, error: 'need_auth', msg: '需先授权 B 站资料才能提交自定义模式' }, corsH, 401);
        const name = cleanText(body.name, 24);
        const desc = cleanText(body.desc, 160);
        const origin = cleanText(body.origin, 60);
        if (name.length < 2) return json({ ok: false, error: 'bad_name', msg: '模式名至少 2 个字' }, corsH, 400);
        if (desc.length < 4) return json({ ok: false, error: 'bad_desc', msg: '简单写两句这个模式怎么玩吧' }, corsH, 400);
        const b = ballotOf(oid);
        b.name = cleanText(body.name, 20) || b.name;
        if ((b.created || 0) >= VOTE_CREATE_MAX)
          return json({ ok: false, error: 'limit', msg: '每人最多提交 ' + VOTE_CREATE_MAX + ' 个自定义模式' }, corsH, 409);
        if (d.custom.length >= VOTE_CUSTOM_MAX)
          return json({ ok: false, error: 'full', msg: '自定义模式已满，过几天再来吧' }, corsH, 409);
        const opt = {
          id: 'u' + now.toString(36) + Math.random().toString(36).slice(2, 6),
          name, desc, origin, by: oid,
          byName: cleanText(body.byName, 20) || b.name || '神秘牌友',
          ts: now
        };
        d.custom.push(opt);
        b.created = (b.created || 0) + 1;
        await this.ctx.storage.put('poll', d);
        return pub(oid, { createdOption: { ...opt, custom: true, votes: 0 } });
      }
      if (url.pathname === '/vote/admin/extend' && request.method === 'POST') {
        const key = request.headers.get('x-admin-key') || '';
        if (key !== (this.env.ADMIN_KEY || 'uno-dev-8523')) return json({ ok: false, error: 'forbidden' }, corsH, 403);
        const body = await bodyOf();
        const hours = Math.max(1, Math.min(24 * 30, parseInt(body.hours, 10) || 24));
        d.endsAt = Math.max(now, d.endsAt || now) + hours * 3600 * 1000;
        await this.ctx.storage.put('poll', d);
        return json({ ok: true, endsAt: d.endsAt }, corsH);
      }
      // 管理员清票：按 openId 移除某个投票者的全部票（用于清理测试/刷票数据）
      if (url.pathname === '/vote/admin/purge-voter' && request.method === 'POST') {
        const key = request.headers.get('x-admin-key') || '';
        if (key !== (this.env.ADMIN_KEY || 'uno-dev-8523')) return json({ ok: false, error: 'forbidden' }, corsH, 403);
        const body = await bodyOf();
        const oid = String(body.openId || '');
        const rec = oid && d.ballots && d.ballots[oid];
        if (!rec) return json({ ok: false, error: 'voter not found', knownBallots: Object.keys(d.ballots || {}).length }, corsH, 404);
        for (const [optId, n] of Object.entries(rec.picks || {})) {
          if (d.counts[optId]) { d.counts[optId] = Math.max(0, d.counts[optId] - n); if (!d.counts[optId]) delete d.counts[optId]; }
        }
        d.totalVotes = Math.max(0, (d.totalVotes || 0) - (rec.used || 0));
        delete d.ballots[oid];
        const voterCount = Object.keys(d.ballots).filter((k) => (d.ballots[k].used || 0) > 0).length;
        await this.ctx.storage.put('poll', d);
        return json({ ok: true, purged: rec.used || 0, counts: d.counts, totalVotes: d.totalVotes, voterCount }, corsH);
      }
      return json({ ok: false, error: 'not found' }, corsH, 404);
    });
  }
}
