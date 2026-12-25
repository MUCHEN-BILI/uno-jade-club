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

// ---------- AI 自动行动（alarm） ----------
const beforeCounts = room.state.game.hands.map((h) => h.length);
const beforeTop = room.state.game.discard.length;
for (let k = 0; k < 6; k++) {
  if (room.state.phase !== 'playing') break;
  const cur = room.state.seats[room.state.game.current];
  if (cur && !cur.bot && cur.online) break;   // 轮到真人，停
  room.state.timerAt = 0;
  await room.alarm();
}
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

console.log(`==== ${results.filter(Boolean).length}/${results.length} passed ====`);
if (results.some((x) => !x)) process.exit(1);
