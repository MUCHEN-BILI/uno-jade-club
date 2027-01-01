#!/usr/bin/env node
/* 投票服务端离线验证：把 worker.js 的 cloudflare:workers 依赖 stub 掉，直接测 PollBox
   用法：node tools/test-vote-worker.mjs */
import fs from 'fs';
import path from 'path';
import assert from 'assert';

const src = fs.readFileSync(path.resolve('multiplayer/worker.js'), 'utf8')
  .replace(/^import\s*\{[^}]*\}\s*from\s*'cloudflare:workers';?\s*$/m, 'class DurableObject { constructor(ctx, env){ this.ctx=ctx; this.env=env; } }');
const mod = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const { PollBox } = mod;

function makeBox() {
  const store = new Map();
  const ctx = {
    storage: {
      async get(k) { return store.get(k); },
      async put(k, v) { if (typeof k === 'object') for (const [a, b] of Object.entries(k)) store.set(a, b); else store.set(k, v); },
      async delete(k) { store.delete(k); }
    }
  };
  return new PollBox(ctx, { ADMIN_KEY: 'test-key' });
}
const req = (p, body, headers = {}) => new Request('https://example.com' + p, {
  method: body ? 'POST' : 'GET',
  headers: { 'content-type': 'application/json', ...headers },
  body: body ? JSON.stringify(body) : undefined
});
const call = async (box, p, body, headers) => {
  const r = await box.fetch(req(p, body, headers), { ADMIN_KEY: 'test-key' });
  return { status: r.status, body: await r.json() };
};

const box = makeBox();
const A = 'openid-A', B = 'openid-B';
const out = [];
const check = (name, cond, extra) => {
  assert.ok(cond, name + ' FAIL ' + JSON.stringify(extra));
  out.push('✓ ' + name);
};

let r = await call(box, '/vote/state');
check('空身份可读公共状态', r.status === 200 && r.body.me === null && r.body.options === undefined, r.body);

r = await call(box, '/vote/cast', { openId: '', optionId: 'flip' });
check('未授权不能投票', r.status === 401 && r.body.error === 'need_auth', r.body);

r = await call(box, '/vote/cast', { openId: A, optionId: 'flip', name: '牌友A' });
check('保底 1 票成功', r.body.ok && r.body.counts.flip === 1 && r.body.me.used === 1, r.body);

r = await call(box, '/vote/cast', { openId: A, optionId: 'flip' });
check('同身份重复投票被拒', r.status === 409 && r.body.error === 'no_quota', r.body);

// 模拟「清除本地+云存档」：客户端什么本地状态都没了，但平台返回的 toyOpenId 仍是 A
r = await call(box, '/vote/state?openId=' + A);
check('清档后票额仍被服务端锁定', r.body.me.used === 1 && r.body.me.allow === 1, r.body.me);
r = await call(box, '/vote/cast', { openId: A, optionId: 'flip' });
check('清档后无法刷出新票', r.status === 409, r.body);

r = await call(box, '/vote/task', { openId: A, task: 'visit', games: 0 });
check('visit 任务 +1 票', r.body.ok && r.body.me.allow === 2, r.body);
r = await call(box, '/vote/task', { openId: A, task: 'visit' });
check('visit 任务不重复发', r.body.already === true && r.body.me.allow === 2, r.body);

r = await call(box, '/vote/task', { openId: A, task: 'game1', games: 0 });
check('未完成对局不发任务票', r.status === 400 && r.body.error === 'not_done', r.body);
r = await call(box, '/vote/task', { openId: A, task: 'game1', games: 1 });
check('完成 1 局 +1 票', r.body.ok && r.body.me.allow === 3, r.body);
r = await call(box, '/vote/task', { openId: A, task: 'game3', games: 3 });
check('累计 3 局 +1 票', r.body.ok && r.body.me.allow === 4, r.body);
r = await call(box, '/vote/task', { openId: A, task: 'alt', alt: true });
check('逛详情任务 +1 票，上限 5 票', r.body.ok && r.body.me.allow === 5, r.body);
r = await call(box, '/vote/task', { openId: A, task: 'alt', alt: true });
check('任务票不可重复领取', r.body.already === true && r.body.me.allow === 5, r.body);

r = await call(box, '/vote/cast', { openId: A, optionId: 'crazy8', n: 4 });
check('一次可把剩余 4 票投同一选项', r.body.ok && r.body.counts.crazy8 === 4 && r.body.me.used === 5, r.body);
r = await call(box, '/vote/cast', { openId: A, optionId: 'crazy8', n: 1 });
check('总额度 5 票封顶', r.status === 409, r.body);

r = await call(box, '/vote/cast', { openId: B, optionId: 'nonexistent' });
check('非法选项被拒', r.status === 400 && r.body.error === 'bad_option', r.body);

r = await call(box, '/vote/create', { openId: B, name: '倒着打', desc: '从 9 往 0 出，颜色也要反着来', origin: '跟室友打牌自创', byName: '牌友B' });
check('自定义模式创建成功', r.body.ok && r.body.createdOption && r.body.createdOption.name === '倒着打', r.body);
const customId = r.body.createdOption.id;
r = await call(box, '/vote/state');
check('自定义模式对所有人可见', r.body.custom.length === 1 && r.body.custom[0].byName === '牌友B', r.body.custom);
r = await call(box, '/vote/cast', { openId: A, optionId: customId });
// A 已用完 5 票，换 C 来投
r = await call(box, '/vote/cast', { openId: 'openid-C', optionId: customId });
check('别人可以给自定义模式投票', r.body.ok && r.body.counts[customId] === 1, r.body);

r = await call(box, '/vote/create', { openId: B, name: '第二个', desc: '另一套自创规则测试一下', byName: '牌友B' });
check('同人可创建第 2 个', r.body.ok, r.body);
r = await call(box, '/vote/create', { openId: B, name: '第三个', desc: '超过上限应该被拦住', byName: '牌友B' });
check('每人最多 2 个自定义', r.status === 409 && r.body.error === 'limit', r.body);
r = await call(box, '/vote/create', { openId: 'openid-D', name: 'X', desc: '名字太短' });
check('短名字被拒', r.status === 400 && r.body.error === 'bad_name', r.body);

// 并发 10 人同时投票，不丢票
await Promise.all(Array.from({ length: 10 }, (_, i) => call(box, '/vote/cast', { openId: 'burst-' + i, optionId: 'maumau' })));
r = await call(box, '/vote/state');
check('10 人并发投票一票不丢', r.body.counts.maumau === 10, r.body.counts.maumau);

r = await call(box, '/vote/admin/extend', { hours: 1 }, { 'x-admin-key': 'wrong' });
check('管理接口鉴权', r.status === 403, r.body);
r = await call(box, '/vote/admin/extend', { hours: 1 }, { 'x-admin-key': 'test-key' });
check('管理接口可延长截止', r.body.ok && r.body.endsAt > Date.now(), r.body);

console.log(out.join('\n'));
console.log('\nALL ' + out.length + ' CHECKS PASSED');
