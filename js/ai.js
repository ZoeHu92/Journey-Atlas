'use strict';
/* 旅迹 · 外部 AI
 * 支持 Claude（Anthropic 官方 SDK，浏览器直连）以及所有 OpenAI 兼容接口：
 * DeepSeek、通义千问、Kimi、智谱 GLM、豆包、硅基流动、OpenAI、Gemini、OpenRouter、自定义 / 本地 Ollama。
 * API Key 只保存在当前浏览器的 localStorage，不会写进备份或云同步。
 */
const AIX = (() => {
  const LS = 'wanderlog.ai';
  // 模型名只是默认值：服务商经常更新，可以在设置里修改，或点「获取模型列表」
  const PROVIDERS = {
    anthropic: { name: 'Claude（Anthropic）', en: 'Claude (Anthropic)', base: 'https://api.anthropic.com', model: 'claude-opus-5-5', vision: true, keyUrl: 'https://console.anthropic.com/settings/keys', sdk: true },
    deepseek: { name: 'DeepSeek 深度求索', en: 'DeepSeek', base: 'https://api.deepseek.com/v1', model: 'deepseek-chat', vision: false, keyUrl: 'https://platform.deepseek.com/api_keys' },
    qwen: { name: '通义千问（阿里云百炼）', en: 'Qwen (Alibaba Cloud Model Studio)', base: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus', visionModel: 'qwen-vl-plus', vision: true, keyUrl: 'https://bailian.console.aliyun.com/' },
    kimi: { name: 'Kimi（月之暗面）', en: 'Kimi (Moonshot AI)', base: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-32k', visionModel: 'moonshot-v1-32k-vision-preview', vision: true, keyUrl: 'https://platform.moonshot.cn/console/api-keys' },
    glm: { name: '智谱 GLM', en: 'Zhipu GLM', base: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4-flash', visionModel: 'glm-4v-flash', vision: true, keyUrl: 'https://open.bigmodel.cn/usercenter/apikeys' },
    doubao: { name: '豆包（火山方舟）', en: 'Doubao (Volcano Engine Ark)', base: 'https://ark.cn-beijing.volces.com/api/v3', model: '', vision: true, keyUrl: 'https://console.volcengine.com/ark', modelHint: { zh: '填方舟控制台里的模型 ID 或推理接入点 ID（ep-…）', en: 'Model ID or endpoint ID (ep-…) from the Ark console' } },
    siliconflow: { name: '硅基流动 SiliconFlow', en: 'SiliconFlow', base: 'https://api.siliconflow.cn/v1', model: 'Qwen/Qwen2.5-72B-Instruct', visionModel: 'Qwen/Qwen2.5-VL-72B-Instruct', vision: true, keyUrl: 'https://cloud.siliconflow.cn/account/ak' },
    openai: { name: 'OpenAI', en: 'OpenAI', base: 'https://api.openai.com/v1', model: 'gpt-4o-mini', vision: true, keyUrl: 'https://platform.openai.com/api-keys' },
    gemini: { name: 'Google Gemini', en: 'Google Gemini', base: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-2.5-flash', vision: true, keyUrl: 'https://aistudio.google.com/apikey' },
    openrouter: { name: 'OpenRouter', en: 'OpenRouter', base: 'https://openrouter.ai/api/v1', model: 'openrouter/auto', vision: true, keyUrl: 'https://openrouter.ai/keys' },
    custom: { name: '自定义 / 本地（OpenAI 兼容，如 Ollama）', en: 'Custom / local (OpenAI-compatible, e.g. Ollama)', base: 'http://localhost:11434/v1', model: 'qwen2.5', vision: false, noKey: true },
  };
  const blank = () => ({ provider: '', keys: {}, model: '', quickModel: '', visionModel: '', base: '', proxy: '', vision: null });
  let cfg = (() => { try { return { ...blank(), ...(JSON.parse(localStorage.getItem(LS) || 'null') || {}) }; } catch { return blank(); } })();
  const save = () => { try { localStorage.setItem(LS, JSON.stringify(cfg)); } catch { /* 忽略 */ } };
  const P = () => PROVIDERS[cfg.provider] || null;
  const key = () => (cfg.keys || {})[cfg.provider] || '';
  const base = () => (cfg.base || P()?.base || '').replace(/\/+$/, '');
  const model = (tier, images) => {
    const p = P() || {};
    if (images && (cfg.visionModel || p.visionModel)) return cfg.visionModel || p.visionModel;
    if (tier === 'quick' && cfg.quickModel) return cfg.quickModel;
    return cfg.model || p.model || '';
  };
  const visionOK = () => { const p = P(); if (!p) return false; return cfg.vision != null ? !!cfg.vision : !!(p.vision || cfg.visionModel); };
  const ready = () => { const p = P(); return !!p && (p.noKey || !!key()) && !!model('default'); };
  const pname = (p, short) => { const n = isEN() ? p.en || p.name : p.name; return short ? n.replace(/（.*）|\s*\(.*\)/, '') : n; };
  const label = () => { const p = P(); return p ? `${pname(p, true)}${model('default') ? ' · ' + model('default') : ''}` : ''; };
  // 经由 CORS 代理：代理地址 + 完整目标地址（见 worker/ai-proxy.js）
  const via = url => (cfg.proxy ? cfg.proxy.replace(/\/+$/, '') + '/' + url : url);

  function update(patch) {
    if ('key' in patch) { cfg.keys = { ...(cfg.keys || {}), [patch.provider || cfg.provider]: patch.key }; delete patch.key; }
    cfg = { ...cfg, ...patch }; save();
  }
  function setProvider(p) {
    if (p === cfg.provider) return;
    cfg.provider = p; cfg.model = ''; cfg.quickModel = ''; cfg.visionModel = ''; cfg.base = ''; cfg.vision = null; save();
  }
  function clearKeys() { cfg.keys = {}; save(); }

  /* ---------- 图片：缩小到 1600px 内并转成 JPEG base64，避免超出各家限制 ---------- */
  async function imageData(blob) {
    try {
      const bmp = await createImageBitmap(blob);
      const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
      const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(bmp, 0, 0, c.width, c.height);
      const url = c.toDataURL('image/jpeg', 0.86);
      return { mediaType: 'image/jpeg', data: url.split(',')[1], url };
    } catch {
      const url = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(blob); });
      const m = /^data:([^;]+);base64,/.exec(url) || [];
      return { mediaType: m[1] || 'image/png', data: url.split(',')[1], url };
    }
  }

  const SYS = 'You are the assistant built into a personal travel-log web app. Follow the output format requested in the user message exactly. When JSON is requested, reply with JSON only — no explanations, no markdown fences.';

  /* ---------- Claude：Anthropic 官方 SDK ---------- */
  let sdk = null;
  const loadSDK = () => (sdk ||= import(new URL('vendor/anthropic-sdk.mjs', document.baseURI).href).then(m => m.default).catch(e => { sdk = null; throw e; }));
  async function callAnthropic(prompt, imgs, tier) {
    const Anthropic = await loadSDK();
    const client = new Anthropic({ apiKey: key(), baseURL: cfg.base || cfg.proxy ? via(base()) : undefined, dangerouslyAllowBrowser: true, maxRetries: 2, timeout: 180000 });
    const content = [...imgs.map(i => ({ type: 'image', source: { type: 'base64', media_type: i.mediaType, data: i.data } })), { type: 'text', text: prompt }];
    const full = { model: model(tier, imgs.length), max_tokens: 16000, system: SYS, messages: [{ role: 'user', content }], betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', output_config: { effort: tier === 'quick' ? 'low' : 'medium' } };
    let msg;
    try { msg = await client.beta.messages.stream(full).finalMessage(); }
    catch (e) {
      // 旧模型或代理不支持新参数时，去掉可选参数再试一次
      if (e?.status !== 400) throw e;
      const { betas, fallbacks, output_config, ...basic } = full;
      msg = await client.messages.stream({ ...basic, max_tokens: 8000 }).finalMessage();
    }
    if (msg.stop_reason === 'refusal') throw { code: 'refused' };
    const text = (msg.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
    if (!text && msg.stop_reason === 'max_tokens') throw { code: 'prompt_too_large' };
    return text;
  }

  /* ---------- OpenAI 兼容接口 ---------- */
  async function callOpenAI(prompt, imgs, tier) {
    const content = imgs.length ? [{ type: 'text', text: prompt }, ...imgs.map(i => ({ type: 'image_url', image_url: { url: i.url } }))] : prompt;
    const body = { model: model(tier, imgs.length), messages: [{ role: 'system', content: SYS }, { role: 'user', content }], temperature: 0.2, stream: false };
    const headers = { 'Content-Type': 'application/json' };
    if (key()) headers.Authorization = 'Bearer ' + key();
    if (cfg.provider === 'openrouter') { headers['HTTP-Referer'] = location.origin; headers['X-Title'] = 'Journey Atlas'; }
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 180000);
    let r;
    try { r = await fetch(via(base() + '/chat/completions'), { method: 'POST', headers, body: JSON.stringify(body), signal: ctl.signal }); }
    catch (e) { throw { code: e?.name === 'AbortError' ? 'timeout' : 'network', message: String(e?.message || e) }; }
    finally { clearTimeout(timer); }
    const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch { /* 非 JSON */ }
    if (!r.ok) throw { code: r.status === 401 || r.status === 403 ? 'auth' : r.status === 429 ? 'rate_limited' : r.status === 413 ? 'prompt_too_large' : 'http', status: r.status, message: j?.error?.message || j?.message || txt.slice(0, 200) };
    const m = j?.choices?.[0]?.message;
    const out = typeof m?.content === 'string' ? m.content : Array.isArray(m?.content) ? m.content.map(c => c.text || '').join('') : '';
    if (!out) throw { code: 'empty', message: txt.slice(0, 200) };
    return out;
  }

  async function text(prompt, { tier = 'default', images = [] } = {}) {
    if (!ready()) throw { code: 'not_configured' };
    if (images.length && !visionOK()) throw { code: 'images_unavailable' };
    const imgs = await Promise.all(images.map(imageData));
    try { return P().sdk ? await callAnthropic(prompt, imgs, tier) : await callOpenAI(prompt, imgs, tier); }
    catch (e) {
      if (e?.code) throw e;
      // Anthropic SDK 的错误
      const st = e?.status;
      if (st === 401 || st === 403) throw { code: 'auth', message: e.message };
      if (st === 429 || st === 529) throw { code: 'rate_limited', message: e.message };
      if (st === 413) throw { code: 'prompt_too_large', message: e.message };
      if (st) throw { code: 'http', status: st, message: e?.error?.error?.message || e.message };
      throw { code: 'network', message: String(e?.message || e) };
    }
  }
  // 宽松解析：去掉 ```json 包裹、思考过程，取第一个完整的 {…} 或 […]
  function parseJSON(txt) {
    let t = String(txt || '').replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/```(?:json)?/gi, '').trim();
    try { return JSON.parse(t); } catch { /* 继续 */ }
    const a = t.search(/[[{]/); if (a < 0) throw { code: 'invalid_json' };
    const open = t[a], close = open === '{' ? '}' : ']';
    const b = t.lastIndexOf(close); if (b < a) throw { code: 'invalid_json' };
    try { return JSON.parse(t.slice(a, b + 1)); } catch { throw { code: 'invalid_json' }; }
  }
  async function json(prompt, opts = {}) {
    const out = await text(prompt, opts);
    try { return parseJSON(out); }
    catch (e) {
      // 再给一次机会：请模型只输出 JSON
      if (opts.retried) throw e;
      const again = await text(prompt + '\n\n（上一次的回答不是合法 JSON。这次只输出 JSON 本身。）', { ...opts, retried: true });
      return parseJSON(again);
    }
  }
  function errMsg(e) {
    const c = e?.code;
    // 从 "401 {json}" 这类报错里取出可读的那句
    let raw = String(e?.message || ''); const mj = raw.match(/"message"\s*:\s*"([^"]{1,200})"/); if (mj) raw = mj[1];
    const detail = raw ? TL(`（${raw.slice(0, 120)}）`, ` (${raw.slice(0, 120)})`) : '';
    const m = {
      not_configured: TL('还没有设置 AI：到「设置 → AI 助手」选择服务商并填写 API Key', 'AI isn\'t set up yet: choose a provider and enter an API key in Settings → AI assistant'),
      auth: TL('API Key 无效或没有权限，请在设置里检查', 'The API key is invalid or lacks permission. Check it in Settings') + detail,
      rate_limited: TL('调用太频繁或额度不足，请稍后再试', 'Too many requests or out of quota. Please try again later'),
      invalid_json: TL('AI 的回答格式不对，请再试一次或换个模型', 'The AI reply wasn\'t valid JSON. Try again or use another model'),
      refused: TL('AI 拒绝了这个请求，请换个说法', 'The AI declined this request. Try rephrasing it'),
      images_unavailable: TL('当前模型不支持图片：请在设置里填写视觉模型，或点「用其他 AI」', 'This model can\'t read images: set a vision model in Settings, or use "Use another AI"'),
      prompt_too_large: TL('内容太长，请分几次识别', 'Too much content. Please split it up'),
      timeout: TL('AI 响应超时，请稍后再试', 'The AI timed out. Please try again'),
      network: TL('连不上 AI 服务：可能是网络问题，或该服务商不允许浏览器直接调用（可在设置里填 CORS 代理）', 'Couldn\'t reach the AI service: a network problem, or the provider blocks browser calls (set a CORS proxy in Settings)'),
      empty: TL('AI 没有返回内容，请再试一次', 'The AI returned nothing. Please try again'),
    }[c];
    return m || TL('AI 调用失败', 'AI request failed') + (e?.status ? ` (HTTP ${e.status})` : '') + detail;
  }
  async function listModels() {
    const p = P(); if (!p) throw { code: 'not_configured' };
    if (p.sdk) {
      const Anthropic = await loadSDK();
      const client = new Anthropic({ apiKey: key(), baseURL: cfg.base || cfg.proxy ? via(base()) : undefined, dangerouslyAllowBrowser: true });
      const out = []; for await (const m of client.models.list({ limit: 100 })) out.push(m.id); return out;
    }
    const headers = key() ? { Authorization: 'Bearer ' + key() } : {};
    let r; try { r = await fetch(via(base() + '/models'), { headers }); } catch (e) { throw { code: 'network', message: String(e?.message || e) }; }
    if (!r.ok) throw { code: r.status === 401 ? 'auth' : 'http', status: r.status };
    const j = await r.json();
    return (j.data || j.models || []).map(m => m.id || m.name).filter(Boolean).sort();
  }
  async function test() {
    const t0 = Date.now();
    const r = await json('Reply with this JSON exactly: {"ok":true}', { tier: 'quick' });
    if (!r || r.ok !== true) throw { code: 'invalid_json' };
    return Date.now() - t0;
  }
  return { PROVIDERS, pname, cfg: () => cfg, ready, visionOK, label, key, model, base, update, setProvider, clearKeys, text, json, parseJSON, errMsg, listModels, test };
})();
