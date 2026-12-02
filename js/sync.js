'use strict';
/* 旅迹 · 云同步与旅友分享
 * 云同步：把记录保存到你自己 GitHub 账号下的一个 secret Gist，多设备自动合并（按记录的修改时间，删除也会同步）。
 *         可选「同步密码」：上传前在浏览器里用 AES-GCM 加密，GitHub 上只看得到密文。
 * 旅友墙：没有服务器，靠分享链接交换「足迹摘要」（国家、省份、城市、足迹点和统计数字）。
 *         链接可以是一次性快照（数据就在链接里），也可以指向一个公开摘要 Gist（之后自动更新）。
 */
const SYNC = (() => {
  const LS = 'wanderlog.sync';
  const FILE = 'journey-atlas.json', PUB_FILE = 'journey-atlas-public.json';
  const API = 'https://api.github.com';
  const blank = () => ({ token: '', gistId: '', pass: '', pubId: '', lastSync: 0, lastError: '' });
  let cfg = (() => { try { return { ...blank(), ...(JSON.parse(localStorage.getItem(LS) || 'null') || {}) }; } catch { return blank(); } })();
  const save = () => { try { localStorage.setItem(LS, JSON.stringify(cfg)); } catch { /* 忽略 */ } };
  const enabled = () => !!(cfg.token && cfg.gistId);
  let state = 'idle', timer = null, running = null, dirty = false;

  async function gh(path, opt = {}) {
    const headers = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(opt.headers || {}) };
    if (cfg.token && !opt.anon) headers.Authorization = 'Bearer ' + cfg.token;
    let r;
    try { r = await fetch(API + path, { ...opt, headers, cache: 'no-store' }); }
    catch (e) { throw { code: 'network', message: String(e?.message || e) }; }
    if (r.status === 204) return null;
    const j = await r.json().catch(() => null);
    if (!r.ok) throw { code: r.status === 401 ? 'auth' : r.status === 404 ? 'not_found' : r.status === 403 ? 'forbidden' : 'http', status: r.status, message: j?.message || '' };
    return j;
  }
  async function fileContent(g, name) {
    const f = g?.files?.[name]; if (!f) return null;
    if (!f.truncated) return f.content;
    const r = await fetch(f.raw_url, { cache: 'no-store' });
    if (!r.ok) throw { code: 'http', status: r.status };
    return r.text();
  }

  /* ---------- 可选加密：PBKDF2 + AES-GCM ---------- */
  const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function deriveKey(pass, salt) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 210000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function seal(obj) {
    const txt = JSON.stringify(obj);
    if (!cfg.pass) return txt;
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const k = await deriveKey(cfg.pass, salt);
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(txt));
    return JSON.stringify({ app: 'journey-atlas', enc: 'AES-GCM/PBKDF2-SHA256', salt: b64(salt), iv: b64(iv), data: b64(ct) });
  }
  async function open(txt) {
    if (!txt) return null;
    const o = JSON.parse(txt);
    if (!o?.enc) return o;
    if (!cfg.pass) throw { code: 'need_pass' };
    try {
      const k = await deriveKey(cfg.pass, unb64(o.salt));
      const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(o.iv) }, k, unb64(o.data));
      return JSON.parse(new TextDecoder().decode(pt));
    } catch { throw { code: 'bad_pass' }; }
  }

  /* ---------- 合并：每条记录取较新的版本；删除记录留下“墓碑”一并同步 ---------- */
  const ts = r => +(r?.updatedAt || r?.createdAt || 0);
  const DEVICE_ONLY = ['lastBackup', 'changes'];
  function snapshot() {
    const d = plain(db);
    DEVICE_ONLY.forEach(k => delete d.settings[k]);
    return { app: 'journey-atlas', version: 3, savedAt: Date.now(), ...d };
  }
  // 规范化后比较：内容没变就不重复上传
  function canon(d) {
    const byId = (a, b) => String(a.id).localeCompare(String(b.id));
    const sortObj = o => Object.keys(o || {}).sort().map(k => [k, o[k]]);
    const st = { ...(d.settings || {}) }; DEVICE_ONLY.forEach(k => delete st[k]);
    return JSON.stringify([COLLECTIONS.map(c => (d[c] || []).slice().sort(byId)), sortObj(d.deleted), sortObj(st), (d.friends || []).slice().sort(byId), sortObj(d.airportCache)]);
  }
  function merge(local, remote) {
    const out = { ...local, deleted: { ...(local.deleted || {}) } };
    let changedLocal = false;
    Object.entries(remote.deleted || {}).forEach(([k, t]) => { if (!(out.deleted[k] >= t)) out.deleted[k] = t; });
    const cutoff = Date.now() - 400 * 86400000;
    Object.keys(out.deleted).forEach(k => { if (out.deleted[k] < cutoff) delete out.deleted[k]; });
    COLLECTIONS.forEach(c => {
      const m = new Map((local[c] || []).map(r => [r.id, r]));
      (remote[c] || []).forEach(r => {
        if (!r?.id) return;
        const mine = m.get(r.id);
        if (!mine || ts(r) > ts(mine)) { m.set(r.id, r); changedLocal = true; }
      });
      for (const [id, r] of m) { const t = out.deleted[c + ':' + id]; if (t && t >= ts(r)) { m.delete(id); if ((local[c] || []).some(x => x.id === id)) changedLocal = true; } }
      out[c] = [...m.values()];
    });
    const rs = remote.settings || {}, ls = local.settings || {};
    if ((rs.updatedAt || 0) > (ls.updatedAt || 0)) {
      const keep = Object.fromEntries(DEVICE_ONLY.map(k => [k, ls[k]]));
      out.settings = { ...ls, ...rs, ...keep }; changedLocal = true;
    }
    out.airportCache = { ...(remote.airportCache || {}), ...(local.airportCache || {}) };
    const fm = new Map((local.friends || []).map(f => [f.id, f]));
    (remote.friends || []).forEach(f => { const mine = fm.get(f.id); if (!mine || (f.updatedAt || 0) > (mine.updatedAt || 0)) { fm.set(f.id, f); changedLocal = true; } });
    out.friends = [...fm.values()].filter(f => !out.deleted['friends:' + f.id]);
    return { merged: out, changedLocal };
  }

  async function syncNow({ quiet = false } = {}) {
    if (!enabled()) return;
    if (running) { dirty = true; return running; }
    running = (async () => {
      setState('syncing');
      try {
        const g = await gh('/gists/' + cfg.gistId);
        const remote = await open(await fileContent(g, FILE));
        let changedLocal = false;
        if (remote && COLLECTIONS.some(k => Array.isArray(remote[k]))) {
          const r = merge(db, remote); changedLocal = r.changedLocal;
          if (changedLocal) { db = normalizeDB(r.merged); saveLocal(); renderAll(); if (db.settings.lang && db.settings.lang !== LANG) applyLang(db.settings.lang); }
        }
        if (!remote || canon(db) !== canon(remote)) await gh('/gists/' + cfg.gistId, { method: 'PATCH', body: JSON.stringify({ files: { [FILE]: { content: await seal(snapshot()) } } }) });
        cfg.lastSync = Date.now(); cfg.lastError = ''; save();
        db.settings.changes = 0; saveLocal();
        setState('ok');
        if (cfg.pubId && db.settings.shareCommunity) publishPublic().catch(() => {});
        if (!quiet && changedLocal) toast(TL('已从云端合并最新记录', 'Merged the latest records from the cloud'));
      } catch (e) {
        cfg.lastError = errMsg(e); save(); setState('error');
        if (!quiet) toast(cfg.lastError, 5000);
      } finally {
        running = null;
        if (dirty) { dirty = false; schedule(); }
      }
    })();
    return running;
  }
  function schedule(ms = 4000) {
    if (!enabled()) return;
    clearTimeout(timer); timer = setTimeout(() => syncNow({ quiet: true }), ms);
  }
  function setState(s) { state = s; setSync(); }

  async function connect({ token, pass }) {
    cfg.token = token.trim(); cfg.pass = pass || ''; save();
    const me = await gh('/user').catch(() => null);
    // 先找已有的同步 Gist（换设备时自动接上）
    let found = null;
    for (let page = 1; page <= 5 && !found; page++) {
      const list = await gh(`/gists?per_page=100&page=${page}`);
      if (!list?.length) break;
      found = list.find(g => g.files && g.files[FILE]);
    }
    if (found) cfg.gistId = found.id;
    else {
      const g = await gh('/gists', { method: 'POST', body: JSON.stringify({ description: 'Journey Atlas 旅迹 · data sync (do not share)', public: false, files: { [FILE]: { content: await seal(snapshot()) } } }) });
      cfg.gistId = g.id;
    }
    save();
    await syncNow({ quiet: true });
    if (state === 'error') throw { code: 'sync', message: cfg.lastError };
    return { login: me?.login || '', existed: !!found };
  }
  function disconnect() { clearTimeout(timer); cfg = { ...blank() }; save(); setState('idle'); }
  function setPass(p) { cfg.pass = p || ''; save(); }

  function errMsg(e) {
    if (e?.code === 'sync' && e.message) return e.message;
    return ({
      auth: TL('GitHub 令牌无效或已过期', 'The GitHub token is invalid or expired'),
      forbidden: TL('GitHub 拒绝了请求：令牌需要 Gist 读写权限，或触发了频率限制', 'GitHub refused: the token needs Gist read/write permission, or you hit a rate limit'),
      not_found: TL('找不到同步用的 Gist（可能被删除了），请重新连接', 'The sync gist was not found (maybe deleted). Please reconnect'),
      network: TL('连不上 GitHub，请检查网络', 'Can\'t reach GitHub. Check your connection'),
      need_pass: TL('云端数据已加密，请在设置里填写同步密码', 'The cloud data is encrypted: enter the sync password in Settings'),
      bad_pass: TL('同步密码不对，无法解密云端数据', 'Wrong sync password: can\'t decrypt the cloud data'),
    })[e?.code] || (TL('同步失败', 'Sync failed') + (e?.status ? ` (HTTP ${e.status})` : '') + (e?.message ? TL(`：${e.message}`, `: ${e.message}`) : ''));
  }
  const status = () => ({ state, enabled: enabled(), lastSync: cfg.lastSync, lastError: cfg.lastError, gistId: cfg.gistId, hasPass: !!cfg.pass, pubId: cfg.pubId, hasToken: !!cfg.token });

  /* ---------- 旅友墙：分享链接 ---------- */
  const b64url = bytes => { let s = ''; bytes.forEach(b => { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64url = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
  async function pack(obj) {
    const raw = new TextEncoder().encode(JSON.stringify(obj));
    if (typeof CompressionStream === 'undefined') return 'j' + b64url(raw);
    const buf = await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer();
    return 'z' + b64url(new Uint8Array(buf));
  }
  async function unpack(s) {
    const kind = s[0], bytes = unb64url(s.slice(1));
    let raw = bytes;
    if (kind === 'z') raw = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    return JSON.parse(new TextDecoder().decode(raw));
  }
  const appURL = () => location.origin + location.pathname;
  async function shareLink() { return `${appURL()}#friend=${await pack(publicSummary())}`; }
  async function publishPublic() {
    if (!cfg.token) throw { code: 'auth' };
    const content = JSON.stringify(publicSummary());
    if (cfg.pubId) {
      try { await gh('/gists/' + cfg.pubId, { method: 'PATCH', body: JSON.stringify({ files: { [PUB_FILE]: { content } } }) }); return cfg.pubId; }
      catch (e) { if (e?.code !== 'not_found') throw e; }
    }
    const g = await gh('/gists', { method: 'POST', body: JSON.stringify({ description: 'Journey Atlas 旅迹 · public travel summary', public: false, files: { [PUB_FILE]: { content } } }) });
    cfg.pubId = g.id; save();
    return g.id;
  }
  async function unpublish() {
    if (cfg.pubId && cfg.token) { try { await gh('/gists/' + cfg.pubId, { method: 'DELETE' }); } catch { /* 已不存在 */ } }
    cfg.pubId = ''; save();
  }
  const gistLink = () => (cfg.pubId ? `${appURL()}?friend=gist:${cfg.pubId}` : '');
  async function fetchPublic(id) {
    const g = await gh('/gists/' + id, { anon: true });
    const txt = await fileContent(g, PUB_FILE);
    if (!txt) throw { code: 'not_found' };
    return JSON.parse(txt);
  }
  // 解析打开页面时带的分享参数
  async function incoming() {
    const h = location.hash.match(/[#&]friend=([^&]+)/), q = new URLSearchParams(location.search).get('friend');
    if (h) return { src: 'link', data: await unpack(decodeURIComponent(h[1])) };
    if (q && /^gist:[0-9a-f]{20,40}$/i.test(q)) { const id = q.slice(5); return { src: 'gist:' + id, data: await fetchPublic(id) }; }
    return null;
  }
  function clearIncoming() {
    const u = new URL(location.href); u.hash = ''; u.searchParams.delete('friend');
    history.replaceState(null, '', u.pathname + u.search);
  }

  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && enabled() && Date.now() - cfg.lastSync > 60000) syncNow({ quiet: true }); });
  window.addEventListener('online', () => schedule(500));

  return { enabled, status, connect, disconnect, setPass, syncNow, schedule, errMsg, shareLink, publishPublic, unpublish, gistLink, fetchPublic, incoming, clearIncoming, unpack };
})();
