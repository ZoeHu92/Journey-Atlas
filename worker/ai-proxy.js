/**
 * 旅迹 Journey Atlas · AI 接口 CORS 代理（Cloudflare Workers）
 *
 * 有些 AI 服务商不允许浏览器直接调用（缺少 CORS 响应头），或者在你所在的网络里连不上。
 * 把这个文件部署成一个 Cloudflare Worker，然后在 App「设置 → AI 助手 → CORS 代理」里填它的地址，
 * 例如 https://journey-ai.你的子域.workers.dev
 *
 * App 会这样调用：  https://<worker>/https://api.deepseek.com/v1/chat/completions
 * 代理只转发到下面白名单里的主机，不保存任何内容；API Key 由浏览器随请求发出，代理只是原样转发。
 *
 * 部署：Cloudflare 控制台 → Workers & Pages → 创建 Worker → 粘贴本文件 → 部署。
 * 可选：在 Worker 的「设置 → 变量」里加 ALLOWED_ORIGINS，例如 https://zoehu92.github.io
 *       （逗号分隔；不填则允许任何网页使用这个代理）。
 */
const ALLOWED_HOSTS = new Set([
  'api.anthropic.com',
  'api.deepseek.com',
  'dashscope.aliyuncs.com',
  'dashscope-intl.aliyuncs.com',
  'api.moonshot.cn',
  'api.moonshot.ai',
  'open.bigmodel.cn',
  'ark.cn-beijing.volces.com',
  'api.siliconflow.cn',
  'api.openai.com',
  'generativelanguage.googleapis.com',
  'openrouter.ai',
]);
// 不转发的请求头（由 Cloudflare 或浏览器自动设置）
const DROP = ['host', 'origin', 'referer', 'cookie', 'cf-connecting-ip', 'cf-ipcountry', 'cf-ray', 'cf-visitor', 'x-forwarded-for', 'x-forwarded-proto', 'x-real-ip'];

function cors(origin, env) {
  const list = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const ok = !list.length || list.includes(origin);
  return {
    ok,
    headers: {
      'Access-Control-Allow-Origin': ok ? origin || '*' : 'null',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': '*',
      'Access-Control-Expose-Headers': '*',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    },
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const c = cors(origin, env);
    if (request.method === 'OPTIONS') return new Response(null, { status: c.ok ? 204 : 403, headers: c.headers });
    if (!c.ok) return new Response('Origin not allowed', { status: 403, headers: c.headers });

    const url = new URL(request.url);
    const raw = (url.pathname + url.search).slice(1);
    let target;
    try { target = new URL(raw); } catch { return new Response('Usage: https://<this-worker>/https://api.example.com/v1/…', { status: 400, headers: c.headers }); }
    if (target.protocol !== 'https:' || !ALLOWED_HOSTS.has(target.hostname)) return new Response('Host not allowed: ' + target.hostname, { status: 403, headers: c.headers });

    const headers = new Headers(request.headers);
    DROP.forEach(h => headers.delete(h));
    const init = { method: request.method, headers, redirect: 'follow' };
    if (!['GET', 'HEAD'].includes(request.method)) init.body = request.body;

    const resp = await fetch(target.toString(), init);
    const out = new Headers(resp.headers);
    Object.entries(c.headers).forEach(([k, v]) => out.set(k, v));
    return new Response(resp.body, { status: resp.status, statusText: resp.statusText, headers: out });
  },
};
