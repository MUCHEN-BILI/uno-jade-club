// 本地逻辑测试：不依赖 wrangler / Cloudflare，直接用假 DurableObject 运行时跑 worker.js 的房间逻辑
import fs from 'node:fs';

let src = fs.readFileSync(new URL('./worker.js', import.meta.url), 'utf8');
src = src.replace(
  "import { DurableObject } from 'cloudflare:workers';",
  'class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }'
);
const mod = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));

const results = [];
function check(name, ok, detail) {
  results.push(ok);
  console.log((ok ? 'PASS' : 'FAIL') + ' | ' + name + (detail ? ' | ' + detail : ''));
}

class FakeWS {
  constructor() { this.att = null; this.sent = []; this.closed = false; }
  serializeAttachment(a) { this.att = a; }
  deserializeAttachment() { return this.att; }
  send(s) { this.sent.push(JSON.parse(s)); }
  close() { this.closed = true; }
  last(t) { return this.sent.filter((m) => m.t === t).pop() || null; }
}
function makeCtx() {
  const store = new Map();
  const sockets = [];
  let alarmAt = null;
  const ctx = {
    storage: {
      async get(k) { return store.get(k); },
      async put(k, v) { store.set(k, JSON.parse(JSON.stringify(v))); },
      async setAlarm(t) { alarmAt = t; },
    },
    blockConcurrencyWhile(fn) { ctx._p = Promise.resolve(fn()); return ctx._p; },
    waitUntil(p) { Promise.resolve(p).catch(() => {}); },
    acceptWebSocket(ws) { sockets.push(ws); },
    getWebSockets() { return sockets.filter((s) => !s.closed); },
    _store: store, _alarm: () => alarmAt,
  };
  return ctx;
}
async function connect(room, ctx) {
  const ws = new FakeWS();
  ctx.acceptWebSocket(ws);
  ws.serializeAttachment({ pid: null });
  room.send(ws, { t: 'welcome', service: 'uno-mp', ver: '0.1.0', room: room.publicRoom() });
  return ws;
}
const sendMsg = (room, ws, msg) => room.webSocketMessage(ws, JSON.stringify(msg));

// ---------- Worker 路由 ----------
const env = {};
const h = await mod.default.fetch(new Request('https://uno-mp.test/health'), env);
const hj = await h.json();
check('1 /health 返回 ok + 服务信息', h.status === 200 && hj.ok === true && hj.service === 'uno-mp', JSON.stringify(hj));
const r426 = await mod.default.fetch(new Request('https://uno-mp.test/room/ABCD/ws'), env);
check('2 /room/:code/ws 非 WebSocket 请求返回 426', r426.status === 426, 'status=' + r426.status);

// ---------- 房间：加入 / 准备 / 开局 ----------
const ctx = makeCtx();
const room = new mod.UnoRoom(ctx, {});
await ctx._p;
room.state = room.newState('ABCD');
await room.save();
const wsA = await connect(room, ctx);
const wsB = await connect(room, ctx);
check('3 连接后收到 welcome', wsA.last('welcome') && wsA.last('welcome').service === 'uno-mp', JSON.stringify(wsA.last('welcome')));

await sendMsg(room, wsA, { t: 'ping', ts: 12345 });
const pong = wsA.last('pong');
check('4 ping → pong 回显时间戳', pong && pong.ts === 12345 && typeof pong.now === 'number', JSON.stringify(pong));

await sendMsg(room, wsA, { t: 'join', pid: 'pA', name: '玩家A', skin: 'meteor' });
await sendMsg(room, wsB, { t: 'join', pid: 'pB', name: '玩家B', skin: 'frost' });
const stA = wsA.last('state');
const stB = wsB.last('state');
check('5 两名玩家加入：座位 0/1、房主 A、B 看自己 you=1', stA.you === 0 && stB.you === 1 && stA.seats[0].name === '玩家A' && stA.seats[0].host === true && stA.seats[1].name === '玩家B' && stA.seats[0].skin === 'meteor', JSON.stringify({ youA: stA.you, youB: stB.you, seats: stA.seats.map((s) => s && s.name) }));

await sendMsg(room, wsB, { t: 'start' });
check('6 非房主不能开始对局', wsB.last('error') && wsB.last('error').msg.includes('房主'), JSON.stringify(wsB.last('error')));

await sendMsg(room, wsA, { t: 'start' });
const g1 = wsA.last('state');
check('7 房主开始：空位 AI 补齐 4 人、各 7 张手牌、轮到房主(0)', g1.room.phase === 'playing' && g1.seats.filter(Boolean).length === 4 && g1.seats[2].bot === true && g1.seats[3].bot === true && g1.game.hand.length === 7 && g1.seats.every((s) => s.count === 7) && g1.game.current === 0, JSON.stringify({ phase: g1.room.phase, seats: g1.seats.map((s) => s && (s.bot ? 'BOT' : s.name)), counts: g1.seats.map((s) => s.count), cur: g1.game.current }));

// ---------- 出牌校验 ----------
await sendMsg(room, wsB, { t: 'play', cid: 'nope' });
check('8 非当前回合玩家出牌被拒绝', wsB.last('error') && wsB.last('error').msg.includes('还没轮到'), JSON.stringify(wsB.last('error')));

// A 找一张能出的牌；没有就先摸
function canPlay(card, top, color) {
  if (card.color === 'wild') return true;
  if (card.color === color) return true;
  if (card.type === 'num') return top.type === 'num' && top.value === card.value;
  return card.type === top.type;
}
const g = room.state.game;
const playable = g.hands[0].find((c) => canPlay(c, g.discard[g.discard.length - 1], g.color));
if (playable) {
  await sendMsg(room, wsA, { t: 'play', cid: playable.id, color: playable.color === 'wild' ? 'blue' : undefined });
  const after = wsA.last('state');
  check('9 合法出牌：手牌 -1、弃牌堆顶变为该牌、轮到下家', after.game.hand.length === 6 && after.game.top.id === playable.id && after.game.current !== 0, JSON.stringify({ top: after.game.top, cur: after.game.current, hand: after.game.hand.length }));
} else {
  await sendMsg(room, wsA, { t: 'draw' });
  const after = wsA.last('state');
  check('9 无牌可出时摸牌成功（手牌 +1）', after.game.hand.length === 8, JSON.stringify({ hand: after.game.hand.length, cur: after.game.current, drawn: after.game.drawnCardId }));
}

// ---------- AI 自动行动（alarm 兜底路径） ----------
const beforeCounts = room.state.game.hands.map((h) => h.length);
const beforeTop = room.state.game.discard.length;
room._botRun = true;   // 关掉节奏线程，单独验证 alarm 兜底能推进
for (let k = 0; k < 12; k++) {
  if (room.state.phase !== 'playing') break;
  const cur = room.state.seats[room.state.game.current];
  if (cur && !cur.bot && cur.online) break;   // 轮到真人，停
  room.state.timerAt = 0;
  await room.alarm();
}
room._botRun = false;
check('10 AI 回合自动出牌/摸牌并推进到下一个真人', room.state.phase !== 'playing' || !room.state.seats[room.state.game.current].bot, JSON.stringify({ phase: room.state.phase, cur: room.state.game && room.state.game.current, bot: room.state.game && room.state.seats[room.state.game.current] && room.state.seats[room.state.game.current].bot, discard: room.state.game && room.state.game.discard.length }));

// ---------- 断线重连 / 托管 ----------
wsB.closed = true;
await room.webSocketClose(wsB);
const off = room.state.seats[1];
check('11 玩家断线：座位标记离线并由 AI 托管', off.online === false && off.bot === true, JSON.stringify({ online: off.online, bot: off.bot }));
const wsB2 = await connect(room, ctx);
await sendMsg(room, wsB2, { t: 'join', pid: 'pB', name: '玩家B' });
const back = room.state.seats[1];
check('12 同一 pid 重连：恢复在线并收回托管', back.online === true && back.bot === false && wsB2.last('state').you === 1, JSON.stringify({ online: back.online, bot: back.bot, you: wsB2.last('state').you }));

// ---------- 万能牌 / 罚牌 / 胜利 ----------
room.state.phase = 'playing';
room.state.game = {
  deck: [{ id: 'x1', color: 'red', type: 'num', value: 1 }, { id: 'x2', color: 'red', type: 'num', value: 2 }, { id: 'x3', color: 'red', type: 'num', value: 3 }, { id: 'x4', color: 'red', type: 'num', value: 4 }],
  hands: [[{ id: 'w1', color: 'wild', type: 'wild' }], [{ id: 'a1', color: 'red', type: 'num', value: 1 }], [{ id: 'a2', color: 'red', type: 'num', value: 2 }], [{ id: 'a3', color: 'red', type: 'num', value: 3 }]],
  discard: [{ id: 't0', color: 'red', type: 'num', value: 5 }], color: 'red', current: 0, dir: 1, drawnCardId: null, winner: null,
};
const e1 = room.actPlay(0, 'w1', null);
const e2 = room.actPlay(0, 'w1', 'green');
check('13 万能牌必须选色，选了颜色后打出并获胜', e1 === '万能牌需要先选颜色' && e2 === null && room.state.phase === 'over' && room.state.game.winner === 0 && room.state.game.color === 'green', JSON.stringify({ e1, e2, phase: room.state.phase, winner: room.state.game.winner, color: room.state.game.color }));

room.state.phase = 'playing';
room.state.game = {
  deck: [{ id: 'x1', color: 'red', type: 'num', value: 1 }, { id: 'x2', color: 'red', type: 'num', value: 2 }, { id: 'x3', color: 'red', type: 'num', value: 3 }, { id: 'x4', color: 'red', type: 'num', value: 4 }],
  hands: [[{ id: 'd1', color: 'red', type: 'draw2' }, { id: 'd9', color: 'blue', type: 'num', value: 9 }], [{ id: 'a1', color: 'red', type: 'num', value: 1 }], [{ id: 'a2', color: 'red', type: 'num', value: 2 }], [{ id: 'a3', color: 'red', type: 'num', value: 3 }]],
  discard: [{ id: 't0', color: 'red', type: 'num', value: 5 }], color: 'red', current: 0, dir: 1, drawnCardId: null, winner: null,
};
const e3 = room.actPlay(0, 'd1', undefined);
check('14 +2：下家摸 2 张并被跳过，轮到下下家', e3 === null && room.state.game.hands[1].length === 3 && room.state.game.current === 2 && room.state.game.hands[2].length === 1, JSON.stringify({ e3, h1: room.state.game.hands[1].length, cur: room.state.game.current }));

// ---------- AI 节奏（照经典人机场思考模式） ----------
const ctx2 = makeCtx();
const room2 = new mod.UnoRoom(ctx2, {});
await ctx2._p;
room2.state = room2.newState('PACE');
const mkSeat = (pid, seat, name, bot) => ({ pid, seat, name, avatar: '', skin: 'classic', frame: '', title: '', ready: true, online: true, bot });
room2.state.seats = [mkSeat('pX', 0, '真人', false), mkSeat('bot_1', 1, '机器人·阿呆', true), mkSeat('bot_2', 2, '机器人·小智', true), mkSeat('bot_3', 3, '机器人·铁蛋', true)];
room2.state.phase = 'playing';
const mkGame = (over) => Object.assign({ deck: [], hands: [[], [], [], []], discard: [{ id: 't0', color: 'red', type: 'num', value: 5 }], color: 'red', current: 1, dir: 1, drawnCardId: null, winner: null, seq: 0, last: null }, over);
const ws2 = new FakeWS(); ctx2.acceptWebSocket(ws2); ws2.serializeAttachment({ pid: 'pX' });
const log = []; const rawSend = ws2.send.bind(ws2); ws2.send = (s) => { rawSend(s); const m = JSON.parse(s); if (m.t === 'state' && m.game && m.game.last) log.push({ at: Date.now(), last: m.game.last }); };

room2.state.game = mkGame({ hands: [[], [{ id: 'b1', color: 'red', type: 'num', value: 7 }, { id: 'b2', color: 'blue', type: 'num', value: 2 }], [], []] });
const a1 = room2.botStep(1);
check('15 AI 有牌可出：出一张，last 带牌面/颜色/序号', a1 === 'played' && room2.state.game.current === 2 && room2.state.game.last.act === 'play' && room2.state.game.last.by === 1 && room2.state.game.last.card.id === 'b1' && room2.state.game.last.seq === 1, JSON.stringify(room2.state.game.last));

room2.state.game = mkGame({ deck: [{ id: 'w1', color: 'red', type: 'num', value: 9 }], hands: [[], [{ id: 'b1', color: 'blue', type: 'num', value: 7 }, { id: 'b2', color: 'green', type: 'num', value: 3 }], [], []] });
const a2 = room2.botStep(1);
check('16 AI 无牌可出：只摸一张、留在本回合等 950ms，last.act=draw', a2 === 'drew' && room2.state.game.hands[1].length === 3 && room2.state.game.last.act === 'draw' && room2.state.game.last.n === 1 && room2.state.game.current === 1 && room2.state.game.drawnCardId === 'w1', JSON.stringify({ a2, last: room2.state.game.last, cur: room2.state.game.current, drawn: room2.state.game.drawnCardId }));
const a3 = room2.botStep(1);
check('17 停够时间后把摸到的那张打出去', a3 === 'played' && room2.state.game.current === 2 && room2.state.game.last.act === 'play' && room2.state.game.last.card.id === 'w1' && room2.state.game.drawnCardId === null, JSON.stringify({ a3, last: room2.state.game.last }));

// 18 出牌节奏：思考 0.62~1.04s + 出牌后停顿 750ms；下一位是真人就停
room2.state.seats[2].bot = false; room2.state.seats[3].bot = false;
room2.state.game = mkGame({ hands: [[], [{ id: 'b1', color: 'red', type: 'num', value: 7 }, { id: 'b9', color: 'green', type: 'num', value: 3 }], [], []] });
log.length = 0;
let t0 = Date.now();
await room2.runBotsPaced();
const dtPlay = Date.now() - t0;
const nPlay = log.filter((x) => x.last.act === 'play').length;
check('18 出牌节奏 = 思考(0.62~1.04s)+停顿 750ms，且只广播一次', dtPlay >= 1300 && dtPlay <= 2400 && nPlay === 1 && room2.state.game.current === 2, JSON.stringify({ ms: dtPlay, nPlay, cur: room2.state.game.current }));

// 19 摸牌节奏：思考 → 广播 draw → 停 950ms → 广播 play → 停 750ms
room2.state.game = mkGame({ deck: [{ id: 'w1', color: 'red', type: 'num', value: 9 }], hands: [[], [{ id: 'b1', color: 'blue', type: 'num', value: 7 }, { id: 'b9', color: 'green', type: 'num', value: 3 }], [], []] });
log.length = 0;
t0 = Date.now();
await room2.runBotsPaced();
const dtDraw = Date.now() - t0;
const iDraw = log.findIndex((x) => x.last.act === 'draw');
const iPlay = log.findIndex((x, i) => i > iDraw && x.last.act === 'play');
const gap = iDraw >= 0 && iPlay >= 0 ? log[iPlay].at - log[iDraw].at : 0;
check('19 摸牌节奏：先广播摸牌、950ms 后再广播出牌，总分 ≥ 2.3s', iDraw >= 0 && iPlay === iDraw + 1 && gap >= 900 && dtDraw >= 2300 && room2.state.game.current === 2, JSON.stringify({ iDraw, iPlay, gap, total: dtDraw, cur: room2.state.game.current }));


// ---------- B5：快速匹配 / 房间回收 / 限量编号 ----------
const r426m = await mod.default.fetch(new Request('https://uno-mp.test/match/ws'), env);
check('20 /match/ws 非 WebSocket 返回 426', r426m.status === 426, 'status=' + r426m.status);
const r503 = await mod.default.fetch(new Request('https://uno-mp.test/serial/next'), {});
check('21 未配置计数器时 /serial/next 返回 503', r503.status === 503, 'status=' + r503.status);

// 21.5 快速匹配：2 人排队立刻成组并收到 matched
const mctx = makeCtx();
const mm = new mod.Matchmaker(mctx, { ROOMS: { idFromName: (n) => n, get: (name) => ({ fetch: async (req) => { const b = await req.json(); mctx._inits.push({ name, b }); return new Response(JSON.stringify({ ok: true }), { status: 200 }); } }) } });
mctx._inits = [];
const mw1 = new FakeWS(), mw2 = new FakeWS();
mctx.acceptWebSocket(mw1); mctx.acceptWebSocket(mw2);
await mm.webSocketMessage(mw1, JSON.stringify({ t: 'queue', pid: 'pA', rp: 100 }));
await mm.webSocketMessage(mw2, JSON.stringify({ t: 'queue', pid: 'pB', rp: 120 }));
await new Promise((r) => setTimeout(r, 30));
const matched1 = mw1.sent.filter((m) => m.t === 'matched').pop();
const matched2 = mw2.sent.filter((m) => m.t === 'matched').pop();
const initCall = mctx._inits[0];
check('22 快速匹配：2 人排队立刻成组、同一房间码、房间标记 quick', !!matched1 && !!matched2 && matched1.code === matched2.code && matched1.mode === 'quick' && initCall && initCall.b.mode === 'quick' && initCall.b.pids.length === 2 && initCall.b.pids.includes('pA') && initCall.b.pids.includes('pB'), JSON.stringify({ m1: matched1, m2: matched2, init: initCall && initCall.b }));

// 22.5 快速匹配：单人等待超时后跨段位 AI 补齐（单人成组）
const mctx2 = makeCtx();
const mm2 = new mod.Matchmaker(mctx2, { ROOMS: { idFromName: (n) => n, get: (name) => ({ fetch: async (req) => { const b = await req.json(); mctx2._inits.push({ name, b }); return new Response(JSON.stringify({ ok: true }), { status: 200 }); } }) } });
mctx2._inits = [];
const mw3 = new FakeWS(); mctx2.acceptWebSocket(mw3);
await mm2.webSocketMessage(mw3, JSON.stringify({ t: 'queue', pid: 'pSolo', rp: 50 }));
await new Promise((r) => setTimeout(r, 30));
const soloBefore = mw3.sent.filter((m) => m.t === 'matched').length;
mw3.serializeAttachment(Object.assign({}, mw3.deserializeAttachment(), { since: Date.now() - 6000 }));
await mm2.pump();
const matched3 = mw3.sent.filter((m) => m.t === 'matched').pop();
check('23 快速匹配：单人等待超时 → 跨段位单人成组（AI 补齐）', soloBefore === 0 && !!matched3 && matched3.n === 1 && mctx2._inits.length === 1, JSON.stringify({ soloBefore, matched3, inits: mctx2._inits.length }));

// 24 快速房：/init 后所有匹配玩家进房 → 自动开局
const qctx = makeCtx();
const qroom = new mod.UnoRoom(qctx, {});
await qctx._p;
const initRes = await qroom.fetch(new Request('https://room/init', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: 'QUIK', mode: 'quick', pids: ['qA', 'qB'] }) }));
const initJson = await initRes.json();
const qw1 = new FakeWS(), qw2 = new FakeWS();
for (const w of [qw1, qw2]) { qctx.acceptWebSocket(w); w.serializeAttachment({ pid: null }); }
await sendMsg(qroom, qw1, { t: 'join', pid: 'qA', name: '快A' });
const afterOne = { phase: qroom.state.phase, mode: qroom.state.mode };
await sendMsg(qroom, qw2, { t: 'join', pid: 'qB', name: '快B' });
await new Promise((r) => setTimeout(r, 30));
const afterTwo = { phase: qroom.state.phase, cur: qroom.state.game && qroom.state.game.current, seats: qroom.state.seats.filter(Boolean).length, bots: qroom.state.seats.filter((s) => s && s.bot).length, mode: qroom.state.mode };
check('24 快速房 /init 标记 quick；人没齐不开局，凑齐自动开局 + AI 补齐 4 人', initJson.ok && initJson.mode === 'quick' && afterOne.phase === 'lobby' && afterOne.mode === 'quick' && afterTwo.phase === 'playing' && afterTwo.seats === 4 && afterTwo.bots === 2 && afterTwo.mode === 'quick', JSON.stringify({ initJson, afterOne, afterTwo }));

// 25 快速房超时兜底：有人一直没进房 → alarm 到点用现有真人 + AI 开局
const qctx2 = makeCtx();
const qroom2 = new mod.UnoRoom(qctx2, {});
await qctx2._p;
await qroom2.fetch(new Request('https://room/init', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: 'WAIT', mode: 'quick', pids: ['wA', 'wMissing'] }) }));
const qw4 = new FakeWS(); qctx2.acceptWebSocket(qw4); qw4.serializeAttachment({ pid: null });
await sendMsg(qroom2, qw4, { t: 'join', pid: 'wA', name: '等A' });
const waitBefore = qroom2.state.phase;
qroom2.state.joinDeadline = Date.now() - 10;
await qroom2.alarm();
await new Promise((r) => setTimeout(r, 20));
check('25 快速房等待超时：alarm 到点不再等，现有真人 + AI 直接开局', waitBefore === 'lobby' && qroom2.state.phase === 'playing' && qroom2.state.seats.filter(Boolean).length === 4, JSON.stringify({ waitBefore, phase: qroom2.state.phase }));

// 26 空房回收：最后一名真人离开后设定回收时间，到点 alarm 清空房间
const gctx = makeCtx();
const groom = new mod.UnoRoom(gctx, {});
await gctx._p;
groom.state = groom.newState('GARB');
const gw = new FakeWS(); gctx.acceptWebSocket(gw); gw.serializeAttachment({ pid: null });
await sendMsg(groom, gw, { t: 'join', pid: 'gA', name: '房主' });
const gcBefore = groom.state.gcAt;
gw.closed = true;
await groom.webSocketClose(gw);
const gcAfter = groom.state.gcAt;
groom.state.gcAt = Date.now() - 5;
await groom.alarm();
check('26 空房回收：真人全走 → 记录回收时间 → 到点清空座位/状态', gcBefore === 0 && gcAfter > Date.now() && groom.state.seats.every((s) => !s) && groom.state.phase === 'lobby' && groom.state.game === null, JSON.stringify({ gcBefore, gcAfter, seats: groom.state.seats, phase: groom.state.phase }));

// 27 神话限量编号：全局自增不重复
const cctx = makeCtx();
const counter = new mod.SerialCounter(cctx, {});
const s1 = await (await counter.fetch(new Request('https://c/serial/next'))).json();
const s2 = await (await counter.fetch(new Request('https://c/serial/next'))).json();
const s3 = await (await counter.fetch(new Request('https://c/serial/next'))).json();
const pk = await (await counter.fetch(new Request('https://c/serial/peek'))).json();
check('27 限量编号：连续取号 1/2/3 不重复，peek 返回当前最大号', s1.n === 1 && s2.n === 2 && s3.n === 3 && pk.n === 3, JSON.stringify({ s1, s2, s3, pk }));


// 28 一键清服神话：错 key 拒绝；对 key 编号归零 + epoch+1；之后取号从 001 重新开始
const st0 = await (await counter.fetch(new Request('https://c/serial/state'))).json();
const bad = await counter.fetch(new Request('https://c/admin/reset-mythics', { method: 'POST', headers: { 'x-admin-key': 'wrong' } }));
const okR = await (await counter.fetch(new Request('https://c/admin/reset-mythics', { method: 'POST', headers: { 'x-admin-key': 'uno-dev-8523' } }))).json();
const s4 = await (await counter.fetch(new Request('https://c/serial/next'))).json();
check('28 一键清服：错误 key 403；正确 key 编号归零且 epoch+1；再取号从 1 开始并带新 epoch', st0.n === 3 && st0.epoch === 1 && bad.status === 403 && okR.ok && okR.n === 0 && okR.epoch === 2 && s4.n === 1 && s4.epoch === 2, JSON.stringify({ st0, bad: bad.status, okR, s4 }));

console.log(`==== ${results.filter(Boolean).length}/${results.length} passed ====`);
if (results.some((x) => !x)) process.exit(1);
