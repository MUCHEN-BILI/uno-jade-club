#!/usr/bin/env node
/* Worker 0.8.2 优化项离线验证：写库合并 / 在线节流 / 投票缓存 / 匹配 2s 闹钟 / 开局流程 */
const fs = require('fs'), path = require('path'), assert = require('node:assert/strict');
const ROOT = path.resolve(__dirname, '..');
const src = fs.readFileSync(path.join(ROOT, 'multiplayer/worker.js'), 'utf8')
  .replace(/^import \{ DurableObject \} from 'cloudflare:workers';\s*$/m, '')
  .replace(/^export default /m, 'const __default = ')
  .replace(/^export class /gm, 'class ');
const mod = { exports: {} };
class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }
new Function('DurableObject', 'module', 'exports', src + '\nmodule.exports={UnoRoom,Matchmaker,PresenceHub,PollBox,VERSION};')(DurableObject, mod, mod.exports);
const { UnoRoom, Matchmaker, PresenceHub, PollBox, VERSION } = mod.exports;

function mockCtx() {
  const map = new Map(), counts = { get: 0, put: 0, delete: 0, alarm: 0 }, alarms = [], waits = [], sockets = [];
  const storage = {
    async get(k) { counts.get++; return k === undefined ? Object.fromEntries(map) : (map.has(k) ? JSON.parse(JSON.stringify(map.get(k))) : undefined); },
    async put(k, v) { counts.put++; if (typeof k === 'object') for (const [kk, vv] of Object.entries(k)) map.set(kk, JSON.parse(JSON.stringify(vv))); else map.set(k, JSON.parse(JSON.stringify(v))); },
    async delete(k) { counts.delete++; map.delete(k); },
    async setAlarm(t) { counts.alarm++; alarms.push(t); },
  };
  return { ctx: { storage, waitUntil: p => waits.push(p), blockConcurrencyWhile: f => f(), getWebSockets: () => sockets }, counts, alarms, waits, sockets, map };
}
const req = (u, method = 'GET', body = null) => new Request('https://uno.test' + u, {
  method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined
});
const mockWs = pid => ({ pid, sent: [], send(s) { this.sent.push(JSON.parse(s)); }, serializeAttachment(a) { this.att = a; }, deserializeAttachment() { return this.att || { pid: this.pid }; }, close() {} });

(async () => {
  assert.equal(VERSION, '0.8.2');

  // 1) UnoRoom.save 合并：同一 tick 多次 save 只落盘一次
  {
    const m = mockCtx(), room = new UnoRoom(m.ctx, {});
    await room.fetch(req('/init', 'POST', { code: 'TEST' }));
    assert.equal(m.counts.put, 1);
    room.save(); room.save(); room.save();
    await room.save();
    assert.equal(m.counts.put, 2, '同 tick 多次 save 应合并为 1 次');
  }

  // 2) PresenceHub：同 pid 30 秒内重复上报不写盘，在线/今日统计正确
  {
    const m = mockCtx(), hub = new PresenceHub(m.ctx, {});
    const before = m.counts.put;
    await hub.fetch(req('/presence', 'POST', { pid: 'p1' }));
    assert.equal(m.counts.put, before + 1);
    const r2 = await (await hub.fetch(req('/presence', 'POST', { pid: 'p1' }))).json();
    assert.equal(m.counts.put, before + 1, '30 秒内重复 pid 不该写盘');
    assert.equal(r2.online, 1); assert.equal(r2.today, 1);
    const r3 = await (await hub.fetch(req('/presence', 'POST', { pid: 'p2' }))).json();
    assert.equal(m.counts.put, before + 2, '新 pid 应该写盘');
    assert.equal(r3.online, 2); assert.equal(r3.today, 2);
    const tBefore = hub._live.p1;
    await hub.fetch(req('/presence', 'POST', { pid: 'p1' }));
    assert.equal(m.counts.put, before + 2, '节流期内不该写盘');
    assert.ok(hub._live.p1 >= tBefore, '内存在线时间戳必须每次刷新，保证 180s 窗口准确');
    hub._putAt.p1 = Date.now() - 31000;
    await hub.fetch(req('/presence', 'POST', { pid: 'p1' }));
    assert.equal(m.counts.put, before + 3, '超过 30s 后应恢复写盘');
    await hub.fetch(req('/presence'));
    assert.equal(m.counts.put, before + 3, 'GET 不该写盘');
  }

  // 3) PollBox：内存缓存，GET 只加载一次 storage，写后缓存同步
  {
    const m = mockCtx(), box = new PollBox(m.ctx, {});
    await box.fetch(req('/vote/state'));
    await box.fetch(req('/vote/state'));
    assert.equal(m.counts.get, 1, '轮询不该每次读 storage');
    const r = await (await box.fetch(req('/vote/task', 'POST', { openId: 'o1', task: 'visit' }))).json();
    assert.equal(r.ok, true);
    const r2 = await (await box.fetch(req('/vote/state?openId=o1'))).json();
    assert.equal(r2.me && r2.me.allow, 2, '任务票应写入缓存');
  }

  // 4) Matchmaker：等待复查闹钟 2 秒，readySince 不重复读盘
  {
    const m = mockCtx(), mm = new Matchmaker(m.ctx, {});
    const ws = mockWs('p1'); m.sockets.push(ws);
    ws.serializeAttachment({ pid: 'p1', rp: 0, since: Date.now(), room: null });
    const t0 = Date.now();
    await mm.pump();
    assert.equal(m.counts.alarm, 1);
    assert.ok(m.alarms[0] - t0 >= 1900 && m.alarms[0] - t0 <= 2100, '复查闹钟应为 2 秒');
    await mm.pump();
    assert.equal(m.counts.get, 1, 'readySince 应走内存缓存');
  }

  // 5) 房间开局流程冒烟：2 真人 join + start，进入 playing 且落盘
  {
    const m = mockCtx(), room = new UnoRoom(m.ctx, {});
    await room.fetch(req('/init', 'POST', { code: 'SMOK' }));
    const w1 = mockWs('p1'), w2 = mockWs('p2');
    m.sockets.push(w1, w2);
    await room.webSocketMessage(w1, JSON.stringify({ t: 'join', pid: 'p1', name: '甲' }));
    await room.webSocketMessage(w2, JSON.stringify({ t: 'join', pid: 'p2', name: '乙' }));
    await room.webSocketMessage(w1, JSON.stringify({ t: 'start' }));
    await Promise.all(m.waits.splice(0));
    assert.equal(room.state.phase, 'playing');
    assert.equal(room.state.seats.filter(Boolean).length, 4);
    assert.equal(room.state.game.hands.length, 4);
  }

  console.log('PASS Worker 0.8.2：save 合并 / presence 30s 节流 / poll 缓存 / match 2s 闹钟 / 开局冒烟');
})().catch(e => { console.error(e); process.exit(1); });
