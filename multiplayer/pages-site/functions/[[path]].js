// Cloudflare Pages Function：把 /health 和 /room/:code/ws 转发到已部署的 Worker（uno-mp）里的 Durable Object
// 这样对外入口就是 *.pages.dev（国内可直连），不需要自定义域名。
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
};
const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', ...CORS },
});

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (url.pathname === '/health') {
    return json({ ok: true, service: 'uno-mp', ver: '0.1.0', via: 'pages', time: Date.now() });
  }
  const m = /^\/room\/([A-Za-z0-9_-]{3,12})\/ws$/.exec(url.pathname);
  if (m) {
    if ((request.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') {
      return json({ ok: false, error: '需要 WebSocket 升级' }, 426);
    }
    if (!env.ROOMS) return json({ ok: false, error: 'ROOMS binding missing' }, 500);
    const code = m[1].toUpperCase();
    const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
    return stub.fetch(request);
  }
  return env.ASSETS ? env.ASSETS.fetch(request) : new Response('uno-mp', { status: 200 });
}
