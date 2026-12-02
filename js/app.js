'use strict';
/* =================== 工具 =================== */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
// 用户数据里的中文转成 HTML 实体：界面翻译只替换模板文字，不会误改用户填写的内容
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
  .replace(/[　-鿿＀-￯]/g, c => '&#' + c.charCodeAt(0) + ';');

/* ---------- 语言 ---------- */
// 界面语言：默认中文；第一次打开时让用户在语言选择页里选（见 chooseLang）
let LANG = (() => { try { const v = localStorage.getItem('wanderlog.lang'); if (v === 'zh' || v === 'en') return v; } catch { /* 忽略 */ } return 'zh'; })();
const EN_KEYS = Object.keys(EN).sort((a, b) => b.length - a.length);
const isEN = () => LANG === 'en';
const TL = (zh, en) => (isEN() ? en : zh);
const LOC = () => (isEN() ? 'en-US' : 'zh-CN');
function tr(s) {
  if (!isEN() || s == null) return s;
  s = String(s);
  if (!/[　-鿿＀-￯]/.test(s)) return s;
  for (const k of EN_KEYS) if (s.includes(k)) s = s.split(k).join(EN[k]);
  return s;
}
// 提示消息：「」里通常是用户数据，保持原样
function trMsg(s) {
  if (!isEN()) return s;
  return String(s).split(/(「[^」]*」)/).map(p => p.startsWith('「') ? '“' + p.slice(1, -1) + '”' : tr(p)).join('');
}
const aiLangNote = () => (isEN() ? '\n\nIMPORTANT: write every human-readable text value (names, cities, countries, descriptions, benefits, notes) in English.' : '');
const todayISO = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const num = v => (v === '' || v == null || isNaN(+v)) ? null : +v;
const fmtNum = n => Math.round(n).toLocaleString('en-US');
const pad = n => String(n).padStart(2, '0');
const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const COLLECTIONS = ['places', 'hotels', 'flights', 'members', 'plans', 'journal'];
const isNarrow = () => window.innerWidth <= 860;
let REGION = null;
function setRegion() { try { REGION = new Intl.DisplayNames([isEN() ? 'en' : 'zh-CN'], { type: 'region' }); } catch { REGION = null; } }
setRegion();
const regionName = cc => { if (!cc) return ''; try { return REGION ? REGION.of(cc) : cc; } catch { return cc; } };
const ccTag = cc => /^[A-Z]{2}$/.test(cc || '') ? `<span class="cc">${cc}</span>` : '';
const imgSrc = (key, thumb) => `img/${thumb ? 't/' : ''}${key}.jpg`;

function toast(msg, ms = 2800) {
  const t = $('#toast'); t.textContent = trMsg(msg); t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, ms);
}
// 页面内确认框（Artifact 中原生 confirm 不可用）
function ask(msg, { title = '请确认', yes = '确定', no = '取消', danger = false, extra = '' } = {}) {
  return new Promise(res => {
    $('#dlgTitle').textContent = trMsg(title); $('#dlgMsg').textContent = trMsg(msg); $('#dlgExtra').innerHTML = tr(extra);
    const y = $('#dlgYes'), n = $('#dlgNo');
    y.textContent = tr(yes); n.textContent = tr(no); n.hidden = !no;
    y.classList.toggle('danger', danger);
    const done = v => { $('#dialog').hidden = true; y.onclick = n.onclick = null; res(v); };
    y.onclick = () => done(true); n.onclick = () => done(false);
    $('#dialog').hidden = false; y.focus();
  });
}
function nightsBetween(a, b) {
  if (!a || !b) return 0;
  const d = (new Date(b) - new Date(a)) / 86400000;
  return d > 0 && d < 400 ? Math.round(d) : 0;
}
function dateRange(a, b) { if (!a && !b) return ''; if (!b || a === b) return a || b; return `${a || '?'} → ${b}`; }
function haversine(a, b) {
  const R = 6371, r = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lng - a.lng) * r / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICONS = {
  overview: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>'),
  places: svg('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>'),
  hotels: svg('<path d="M3 20V6M3 13h18v7M21 13a3 3 0 0 0-3-3h-7v3"/><circle cx="7" cy="10" r="1.8"/>'),
  flights: svg('<path d="M10.5 13.5 3 11l1.5-1.5 7 1 4-4.5c1-1 2.6-1.4 3.3-.7s.3 2.3-.7 3.3l-4.5 4 1 7L13 21l-2.5-7.5z"/>'),
  plans: svg('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'),
  journal: svg('<path d="M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6z"/><path d="M6 3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2M9 8h6M9 12h6"/>'),
  inspire: svg('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>'),
  friends: svg('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.4 3-5.5 6-5.5s5.4 2.1 6 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.6c2.4.3 4 2.2 4.5 5.4"/>'),
  import: svg('<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>'),
  settings: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>'),
};
ICONS.members = svg('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 10h18M7 15h4"/>');
const TABS = [['overview', '总览'], ['places', '足迹'], ['hotels', '酒店'], ['flights', '航班'], ['members', '会员'], ['plans', '清单'], ['journal', '日记'], ['inspire', '灵感'], ['friends', '旅友'], ['import', '导入'], ['settings', '设置']];

/* =================== 机场 / 国家 =================== */
const AIRPORTS = {};
AIRPORT_DATA.trim().split('\n').forEach(l => {
  const [code, name, city, country, cc, lat, lng] = l.split(',');
  AIRPORTS[code] = { code, name, city, country, cc, lat: +lat, lng: +lng };
});
const getAirport = c => { c = (c || '').toUpperCase().trim(); return AIRPORTS[c] || db.airportCache?.[c] || null; };
const cityOf = a => (isEN() && AIRPORT_EN[a.code] ? AIRPORT_EN[a.code] : a.city);
const countryOf = a => (isEN() && a.cc ? regionName(a.cc) : a.country);
const airportName = a => (isEN() && AIRPORT_EN[a.code] ? `${AIRPORT_EN[a.code]} (${a.code})` : a.name);
const NAME2CC = {};
Object.values(AIRPORTS).forEach(a => { NAME2CC[a.country] = a.cc; });
INSP.forEach(i => { NAME2CC[i.country] = i.cc; });
Object.assign(NAME2CC, { '中华人民共和国': 'CN', '香港': 'HK', '澳门': 'MO', '台湾': 'TW', '韩国': 'KR', '英国': 'GB', '美国': 'US' });

/* =================== 数据存储 =================== */
// 记录保存在本浏览器（localStorage）。开启云同步后，会和你 GitHub 账号下的私密 Gist 自动合并（见 js/sync.js）。
const LOCAL_KEY = 'wanderlog.v1';
const DEFAULT_SETTINGS = { birthYear: '', lastBackup: '', shareCommunity: false, nickname: '', color: '' };
const blankDB = () => ({ places: [], hotels: [], flights: [], members: [], plans: [], journal: [], airportCache: {}, settings: { ...DEFAULT_SETTINGS }, friends: [], deleted: {} });
function normalizeDB(d) {
  const b = blankDB(); if (!d || typeof d !== 'object') return b;
  COLLECTIONS.forEach(k => { if (Array.isArray(d[k])) b[k] = d[k].filter(r => r && r.id); });
  b.airportCache = d.airportCache && typeof d.airportCache === 'object' ? d.airportCache : {};
  b.settings = { ...DEFAULT_SETTINGS, ...(d.settings || {}) };
  b.friends = Array.isArray(d.friends) ? d.friends.filter(f => f && f.id) : [];
  b.deleted = d.deleted && typeof d.deleted === 'object' ? d.deleted : {};
  return b;
}
function loadLocal() { try { return normalizeDB(JSON.parse(localStorage.getItem(LOCAL_KEY) || 'null')); } catch { return blankDB(); } }
let quotaWarned = false;
function saveLocal() {
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify(db)); quotaWarned = false; }
  catch { if (!quotaWarned) { quotaWarned = true; toast(TL('浏览器存储空间已满，请导出备份后删除一些记录', 'Browser storage is full. Export a backup and delete some records'), 6000); } }
}
const hasRecords = d => COLLECTIONS.some(k => d[k] && d[k].length);
let db = loadLocal();
const store = { mode: 'local' };
const findRec = (type, id) => db[type].find(r => r.id === id);
const plain = o => JSON.parse(JSON.stringify(o));
function persist() { saveLocal(); SYNC.schedule(); }
function persistSettings() { db.settings.updatedAt = Date.now(); persist(); setSync(); }
async function upsert(type, rec) {
  rec = { ...rec, updatedAt: Date.now() };
  const i = db[type].findIndex(r => r.id === rec.id);
  if (i >= 0) db[type][i] = rec; else db[type].push(rec);
  delete db.deleted[type + ':' + rec.id];
  markChanged(); persist(); renderAll(); setSync();
}
async function upsertMany(items) {
  const now = Date.now();
  items.forEach(([t, r]) => { r = { ...r, updatedAt: now }; const i = db[t].findIndex(x => x.id === r.id); if (i >= 0) db[t][i] = r; else db[t].push(r); delete db.deleted[t + ':' + r.id]; });
  markChanged(items.length); persist(); renderAll(); setSync();
}
async function removeRec(type, id) {
  db[type] = db[type].filter(r => r.id !== id);
  db.deleted[type + ':' + id] = Date.now();
  markChanged(); persist(); renderAll(); setSync();
}
function removeAll() {
  const now = Date.now();
  COLLECTIONS.forEach(k => { db[k].forEach(r => { db.deleted[k + ':' + r.id] = now; }); db[k] = []; });
  markChanged(); persist(); renderAll(); setSync();
}
function setSync() {
  const el = $('#sync'), tx = $('#syncText'); if (!el || !tx) return;
  el.className = 'sync';
  const s = SYNC.status();
  if (s.enabled) {
    if (s.state === 'syncing') { el.classList.add('loading'); tx.textContent = TL('正在同步…', 'Syncing…'); return; }
    if (s.state === 'error') { el.classList.add('local', 'due'); tx.textContent = TL('云同步失败：', 'Sync failed: ') + s.lastError; return; }
    el.classList.add('cloud');
    tx.textContent = TL('已开启云同步（GitHub Gist）', 'Cloud sync on (GitHub Gist)') + (s.lastSync ? ` · ${new Date(s.lastSync).toLocaleTimeString(LOC(), { hour: '2-digit', minute: '2-digit' })}` : '');
    return;
  }
  if (backupDue()) { el.classList.add('local', 'due'); tx.textContent = tr(db.settings.lastBackup ? `保存在本浏览器 · 有 ${changesSinceBackup()} 处改动还没备份` : '保存在本浏览器 · 还没有备份过'); }
  else { el.classList.add('local'); tx.textContent = tr('保存在本浏览器' + (db.settings.lastBackup ? ` · ${new Date(db.settings.lastBackup).toLocaleDateString(LOC())} 已备份` : '')); }
}
// 记录改动次数，用于提醒备份（开启云同步后不再提醒）
function markChanged(n = 1) { db.settings.changes = (db.settings.changes || 0) + n; }
const changesSinceBackup = () => db.settings.changes || 0;
const backupDue = () => !SYNC.enabled() && hasRecords(db) && (!db.settings.lastBackup || changesSinceBackup() > 0);

/* =================== AI =================== */
// 识别、地点查找、推荐都通过 js/ai.js 调用你在设置里配置的 AI（Claude 或 OpenAI 兼容接口）
const aiReady = () => AIX.ready();
const aiErrMsg = e => AIX.errMsg(e);
async function ai(prompt, { tier = 'default', images } = {}) {
  return AIX.json(prompt + aiLangNote(), { tier, images: images || [] });
}
const GEO_ITEM = '{"name":"中文名","display":"中文完整描述（地名, 城市, 国家）","city":"所在城市中文名","province":"所在省/州中文名","country":"国家/地区中文名","countryCode":"ISO 3166-1 两位大写字母","lat":纬度数字,"lng":经度数字}';
const geoFix = x => ({ ...x, lat: +x.lat, lng: +x.lng, countryCode: String(x.countryCode || '').toUpperCase(), src: 'ai' });
async function aiGeocode(q) {
  const r = await ai(`你是地理编码助手。为下面的地点给出最多 5 个可能的匹配，按可能性排序；不确定是否存在的不要列出。只回复 JSON 数组，每项格式：${GEO_ITEM}。坐标保留 4 位小数。\n地点：${q}`, { tier: 'quick' });
  return (Array.isArray(r) ? r : Array.isArray(r?.results) ? r.results : []).filter(x => x && num(x.lat) != null && num(x.lng) != null).map(geoFix);
}
async function aiGeocodeMany(list) {
  // list: [{i, q}] -> map i -> geo
  const r = await ai(`你是地理编码助手。为下面每一行地点给出最可能的坐标。只回复 JSON 数组，每项格式：{"i":行号, ${GEO_ITEM.slice(1)}。实在无法确定的行省略。\n${list.map(x => `${x.i}. ${x.q}`).join('\n')}`, { tier: 'default' });
  const out = {};
  (Array.isArray(r) ? r : Array.isArray(r?.results) ? r.results : []).forEach(x => { if (x && num(x.lat) != null && num(x.lng) != null) out[x.i] = geoFix(x); });
  return out;
}
// 查一个地点：本地数据 → OpenStreetMap → AI
async function geocodeOne(q, exactLocal = true) {
  const loc = localMatches(q); const hit = exactLocal ? loc.find(x => x.name === q) : loc[0];
  if (hit) return hit;
  const r = await GEO.search(q, 1).catch(() => []);
  if (r[0]) return r[0];
  if (aiReady()) { try { return (await aiGeocode(q))[0] || null; } catch { /* 忽略 */ } }
  return null;
}
// 批量定位：OpenStreetMap 每秒只能查一次，地点很多且配置了 AI 时先让 AI 一次定位
async function geocodeMany(list, progress) {
  const out = {};
  list.forEach(x => { const m = localMatches(x.q).find(y => y.name === x.q); if (m) out[x.i] = m; });
  let rest = list.filter(x => !out[x.i]);
  if (rest.length > 20 && aiReady()) { try { Object.assign(out, await aiGeocodeMany(rest)); } catch (e) { toast(aiErrMsg(e)); } rest = rest.filter(x => !out[x.i]); }
  for (let k = 0; k < rest.length; k++) {
    progress?.(k + 1, rest.length);
    const r = await GEO.search(rest[k].q, 1).catch(() => []);
    if (r[0]) out[rest[k].i] = r[0];
  }
  rest = rest.filter(x => !out[x.i]);
  if (rest.length && aiReady()) { try { Object.assign(out, await aiGeocodeMany(rest)); } catch (e) { toast(aiErrMsg(e)); } }
  return out;
}
// 坐标 → 地名：OpenStreetMap，失败时用 AI
async function reverseLookup(lat, lng) {
  try { const r = await GEO.reverse(lat, lng); if (r && r.name) return r; } catch { /* 换用 AI */ }
  if (!aiReady()) return null;
  try {
    const r = await ai(`坐标 (${lat}, ${lng}) 位于哪里？给出最接近的城市或著名地名。只回复 JSON：{"name":"中文地名","city":"城市中文名","province":"省/州中文名","country":"国家中文名","countryCode":"两位代码"}`, { tier: 'quick' });
    return r && r.name ? r : null;
  } catch { return null; }
}
// 本地快速匹配：机场城市、灵感目的地、已有记录
function localMatches(q) {
  q = q.trim().toLowerCase(); if (!q) return [];
  const out = [], seen = new Set();
  const add = (o) => { const k = o.name + '|' + o.lat.toFixed(1); if (!seen.has(k)) { seen.add(k); out.push(o); } };
  [...db.places, ...db.hotels, ...db.plans].filter(r => r.lat != null && r.name && r.name.toLowerCase().includes(q)).slice(0, 4)
    .forEach(r => add({ name: r.name, display: [r.city, r.country].filter(Boolean).join(' · ') || TL('我的记录', 'My records'), city: r.city || '', country: r.country || '', countryCode: r.countryCode || '', lat: +r.lat, lng: +r.lng }));
  INSP.map(inspL).filter(i => i.name.toLowerCase().includes(q) || (i.zhName || '').includes(q)).slice(0, 3).forEach(i => add({ name: i.name, display: i.country + TL(' · 灵感目的地', ' · inspiration'), city: '', country: i.country, countryCode: i.cc, lat: i.lat, lng: i.lng }));
  Object.values(AIRPORTS).filter(a => a.city.toLowerCase().includes(q) || (AIRPORT_EN[a.code] || '').toLowerCase().includes(q) || a.code.toLowerCase() === q).slice(0, 3)
    .forEach(a => add({ name: cityOf(a), display: `${cityOf(a)} · ${countryOf(a)}`, city: cityOf(a), country: countryOf(a), countryCode: a.cc, lat: a.lat, lng: a.lng }));
  return out;
}

/* =================== 地图 =================== */
let map, layers = {}, worldFeatures = null, baseLayer = null, baseRenderer, visitRenderer;
const layerVis = { places: true, hotels: true, flights: true, plans: true, countries: true, regions: true };
let mapYear = '', pickCb = null;
const ccCache = new Map();
function featCC(f) { return NUM2A2[String(+f.id)] || ''; }
function countryLabel(f) { const cc = featCC(f); return cc ? regionName(cc) : (f.properties?.name || ''); }
function initMap() {
  map = L.map('map', { zoomControl: false, minZoom: 2, maxZoom: GEO.cur().maxZoom, worldCopyJump: false, maxBounds: [[-85, -250], [85, 250]], maxBoundsViscosity: 0.7, zoomSnap: 0.5 }).setView([28, 100], 3);
  map.attributionControl.setPrefix(false);
  map._attrText = tr('边界 © Natural Earth · 照片 Wikimedia Commons');
  map.attributionControl.addAttribution(map._attrText);
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  L.control.scale({ position: 'bottomright', imperial: false, maxWidth: 90 }).addTo(map);
  map.createPane('base').style.zIndex = 210;
  map.createPane('visit').style.zIndex = 250;
  const lp = map.createPane('labels'); lp.style.zIndex = 380; lp.style.pointerEvents = 'none';
  baseRenderer = L.canvas({ pane: 'base', padding: 0.5 });
  visitRenderer = L.canvas({ pane: 'visit', padding: 0.5 });
  ['land', 'grat', 'countries', 'admin', 'people', 'flights', 'plans', 'hotels', 'places'].forEach(k => { layers[k] = L.layerGroup().addTo(map); });
  GEO.apply(map);
  drawGraticule();
  map.on('click', onMapClick);
  map.on('contextmenu', e => {
    if (pickCb) return;
    const [lat, lng] = GEO.fromMap(e.latlng.lat, e.latlng.lng);
    L.popup().setLatLng(e.latlng).setContent(tr(`<div class="pop-t">在这里添加</div><div class="pop-acts">
      <button class="btn sm" data-act="quick-add" data-type="places" data-lat="${lat}" data-lng="${lng}">我去过</button>
      <button class="btn sm" data-act="quick-add" data-type="plans" data-lat="${lat}" data-lng="${lng}">我想去</button>
      <button class="btn sm" data-act="quick-add" data-type="hotels" data-lat="${lat}" data-lng="${lng}">住过的酒店</button></div>`)).openOn(map);
  });
  GEO.onData(() => renderAll());
  // 底图加载失败时 GEO 会临时换一个，这里同步界面并提示
  GEO.onFail((from, to) => {
    buildBase(); drawGraticule(); renderMap(); fillBaseSel();
    if (currentTab === 'settings') renderView();
    const nm = k => GEO.options().find(([x]) => x === k)?.[1] || k;
    toast(TL(`底图「${nm(from)}」加载不出来，已临时换成「${nm(to)}」。可以在地图右上角切换。`, `The "${nm(from)}" base map didn't load, so "${nm(to)}" is used for now. You can switch it at the top right of the map.`), 6000);
  });
  loadWorld();
}
// 切换底图：在线瓦片（街道 / 卫星）或离线矢量
function setBasemap(k) {
  GEO.set(k, map);
  buildBase(); drawGraticule(); renderMap();
  fillBaseSel();
}
function drawGraticule() {
  layers.grat.clearLayers();
  if (GEO.tiles()) return;
  const c = cssVar('--grat'), opt = { color: c, weight: 0.8, interactive: false, renderer: baseRenderer };
  for (let lat = -60; lat <= 60; lat += 30) L.polyline([[lat, -250], [lat, 250]], opt).addTo(layers.grat);
  for (let lng = -240; lng <= 240; lng += 30) L.polyline([[-85, lng], [85, lng]], opt).addTo(layers.grat);
}
// 离线矢量底图：用 Natural Earth 国界画陆地；在线底图时不需要
function buildBase() {
  layers.land.clearLayers(); baseLayer = null;
  if (!worldFeatures || GEO.tiles()) return;
  baseLayer = L.geoJSON({ type: 'FeatureCollection', features: worldFeatures.map(f => f._disp).filter(f => f && f.geometry) }, {
    renderer: baseRenderer, style: baseStyle,
    onEachFeature: (f, layer) => { layer.bindTooltip(() => esc(countryLabel(f)), { sticky: true, direction: 'top', offset: [0, -8] }); },
  }).addTo(layers.land);
}
async function loadWorld() {
  try {
    const topo = await (await fetch('countries.json')).json();
    worldFeatures = topojson.feature(topo, topo.objects.countries).features;
    worldFeatures.forEach(f => {
      let a = 180, b = 90, c = -180, d = -90;
      const g = f.geometry; if (!g) return;
      (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).forEach(p => p.forEach(ring => ring.forEach(([x, y]) => { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; })));
      f._bbox = [a, b, c, d];
      f._disp = { type: 'Feature', id: f.id, properties: f.properties, geometry: displayGeom(g) };
    });
    buildBase();
    ccCache.clear();
    renderAll();
  } catch (e) { console.warn('国界数据加载失败', e); }
}
// 跨越 180° 经线的国家（俄罗斯楚科奇、斐济）：原始轮廓会在 ±180 之间跳变，平面地图上会被画成横贯全图的错位色带。
// 显示时把轮廓“展开”成连续的经度，并在地图另一侧补一份副本；判断点在哪个国家时仍用原始数据。
function unwrapRing(ring) {
  const out = []; let prev = null, off = 0;
  for (const [x, y] of ring) {
    if (prev !== null) { const d = x + off - prev; if (d > 180) off -= 360; else if (d < -180) off += 360; }
    const nx = x + off; out.push([nx, y]); prev = nx;
  }
  const xs = out.map(p => p[0]).sort((a, b) => a - b), med = xs[xs.length >> 1];
  const shift = med > 180 ? -360 : med < -180 ? 360 : 0;
  return shift ? out.map(([x, y]) => [x + shift, y]) : out;
}
function displayGeom(g) {
  if (!g) return null;
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  const jumps = r => { let n = 0; for (let i = 1; i < r.length; i++) if (Math.abs(r[i][0] - r[i - 1][0]) > 180) n++; return n; };
  const out = [];
  polys.forEach(p => {
    // 只有 1 次跳变的是环绕极点的轮廓（南极洲），保持原样
    if (jumps(p[0]) < 2) { out.push(p); return; }
    const np = p.map(r => (jumps(r) >= 2 ? unwrapRing(r) : r));
    out.push(np);
    const xs = np[0].map(q => q[0]), mx = Math.max(...xs), mn = Math.min(...xs);
    if (mx > 180) out.push(np.map(r => r.map(([x, y]) => [x - 360, y])));
    if (mn < -180) out.push(np.map(r => r.map(([x, y]) => [x + 360, y])));
  });
  return { type: 'MultiPolygon', coordinates: out };
}
const baseStyle = () => ({ fillColor: cssVar('--land'), fillOpacity: 1, color: cssVar('--border'), weight: 0.6 });
function ringContains(ring, x, y) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function featContains(f, x, y) {
  if (!f._bbox) return false;
  const [a, b, c, d] = f._bbox;
  if (x < a || x > c || y < b || y > d) return false;
  // 用展开后的轮廓判断（跨 180° 的国家原始轮廓会让射线法失效），并同时试 x±360 以覆盖副本
  const g = f._disp?.geometry || f.geometry;
  return (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).some(p => [x, x + 360, x - 360].some(xx => ringContains(p[0], xx, y) && !p.slice(1).some(h => ringContains(h, xx, y))));
}
function featureAt(lat, lng) { if (!worldFeatures) return null; return worldFeatures.find(f => featContains(f, +lng, +lat)) || null; }
function pointCC(lat, lng) {
  if (lat == null || lng == null || !worldFeatures) return '';
  const k = (+lat).toFixed(2) + ',' + (+lng).toFixed(2);
  if (!ccCache.has(k)) { const f = featureAt(lat, lng); ccCache.set(k, f ? featCC(f) : ''); }
  return ccCache.get(k);
}
function greatCircle(a, b, n = 64) {
  const R = Math.PI / 180;
  const p1 = a.lat * R, l1 = a.lng * R, p2 = b.lat * R, l2 = b.lng * R;
  const d = 2 * Math.asin(Math.sqrt(Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin((l2 - l1) / 2) ** 2));
  if (d < 1e-6) return [[a.lat, a.lng], [b.lat, b.lng]];
  const pts = []; let prev = null;
  for (let i = 0; i <= n; i++) {
    const f = i / n, A = Math.sin((1 - f) * d) / Math.sin(d), B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(p1) * Math.cos(l1) + B * Math.cos(p2) * Math.cos(l2);
    const y = A * Math.cos(p1) * Math.sin(l1) + B * Math.cos(p2) * Math.sin(l2);
    const z = A * Math.sin(p1) + B * Math.sin(p2);
    let lat = Math.atan2(z, Math.sqrt(x * x + y * y)) / R, lng = Math.atan2(y, x) / R;
    if (prev !== null) { while (lng - prev > 180) lng -= 360; while (lng - prev < -180) lng += 360; }
    prev = lng; pts.push([lat, lng]);
  }
  return pts;
}
const pinIcon = (cls, html = '') => L.divIcon({ className: '', html: `<div class="pin ${cls}">${html}</div>`, iconSize: [16, 16], iconAnchor: [8, 8], popupAnchor: [0, -8] });
const hasXY = r => r && r.lat != null && r.lng != null && r.lat !== '' && r.lng !== '' && !isNaN(+r.lat);
const inYear = d => !mapYear || String(d || '').startsWith(mapYear);
const recCC = r => (r.countryCode && /^[A-Z]{2}$/.test(r.countryCode) ? r.countryCode : '') || (hasXY(r) ? pointCC(r.lat, r.lng) : '') || NAME2CC[r.country] || '';

function popupFor(type, r) {
  const T = TYPES[type];
  let s = '';
  if (type === 'places') s = [esc([r.city !== r.name ? r.city : '', r.country].filter(Boolean).join(' · ')), esc(dateRange(r.dateFrom, r.dateTo))].filter(Boolean).join('<br>');
  if (type === 'hotels') { const nn = nightsBetween(r.checkIn, r.checkOut); s = [esc(r.city), esc(dateRange(r.checkIn, r.checkOut)) + (nn ? ` · ${nn} 晚` : ''), r.confirmation ? '确认号 ' + esc(r.confirmation) : ''].filter(Boolean).join('<br>'); }
  if (type === 'plans') s = whenLabel(r);
  const js = type === 'places' ? db.journal.filter(j => j.placeId === r.id) : [];
  return `<div class="pop-t">${esc(r.name)}</div><div class="pop-s">${T.label}${s ? '<br>' + s : ''}</div>
    ${r.note ? `<div class="pop-n">${esc(r.note)}</div>` : ''}
    ${js.length ? `<div class="pop-s" style="margin-top:4px">日记 ${js.length} 篇：${js.map(j => esc(j.title || j.date)).join('、')}</div>` : ''}
    <div class="pop-acts"><button class="btn sm" data-act="edit" data-type="${type}" data-id="${r.id}">编辑</button>
    ${type === 'places' ? `<button class="btn sm" data-act="add-journal" data-id="${r.id}">写日记</button>` : ''}
    ${type === 'plans' ? `<button class="btn sm primary" data-act="plan-done" data-id="${r.id}">去过了</button>` : ''}</div>`;
}
function flightPopup(f) {
  const a = getAirport(f.from), b = getAirport(f.to);
  const km = a && b ? haversine(a, b) : 0;
  return `<div class="pop-t">${esc(f.flightNo || '航班')} · ${esc(f.from)} → ${esc(f.to)}</div>
    <div class="pop-s">${esc(airlineName(f.airline, f.flightNo))}<br>${esc(f.date || '')}${km ? ` · ${fmtNum(km)} km` : ''}${f.pnr ? `<br>PNR ${esc(f.pnr)}` : ''}</div>
    <div class="pop-acts"><button class="btn sm" data-act="edit" data-type="flights" data-id="${f.id}">编辑</button></div>`;
}
// 点击地图：按缩放级别显示国家 / 省份 / 城市，并可以直接标记去过或加入清单
let popSeq = 0;
function regionPopup(at, lat, lng) {
  const cc = pointCC(lat, lng);
  if (!cc) return;
  const seq = ++popSeq, z = map.getZoom();
  const pop = L.popup({ maxWidth: 300 }).setLatLng(at).setContent(regionHTML(lat, lng, cc, null, true)).openOn(map);
  const loads = [GEO.ensureA1(cc)];
  if (cc === 'CN') loads.push(GEO.ensureCN().catch(() => null));
  const rev = z >= 7 && cc !== 'CN' ? GEO.reverse(lat, lng).catch(() => null) : Promise.resolve(null);
  Promise.all([...loads, rev]).then(res => { if (seq === popSeq && map.hasLayer(pop)) pop.setContent(regionHTML(lat, lng, cc, res[res.length - 1])); });
}
function regionHTML(lat, lng, cc, rev, loading = false) {
  const g = GEO.regionOf(lat, lng, cc), z = map.getZoom();
  const country = regionName(cc);
  const provName = g.a1 ? GEO.a1Name(g.a1) : (rev?.province || '');
  const cityName = g.city?.name || (rev?.countryCode === cc ? rev?.city : '') || '';
  const level = z >= 6 && cityName ? 'city' : z >= 4 && provName ? 'prov' : 'country';
  const recs = [...db.places, ...db.hotels].filter(r => recCC(r) === cc);
  const inProv = r => hasXY(r) && (g.a1 ? GEO.regionOf(r.lat, r.lng, cc).a1 === g.a1 : r.province && r.province === provName);
  const inCity = r => (g.city ? hasXY(r) && GEO.regionOf(r.lat, r.lng, cc).city?.key === g.city.key : (r.city || '') === cityName);
  const hits = level === 'city' ? recs.filter(inCity) : level === 'prov' ? recs.filter(inProv) : recs;
  const visited = level === 'country' ? visitedSet().has(cc) : hits.length > 0;
  const wish = db.plans.filter(p => !p.done && recCC(p) === cc).length;
  const name = level === 'city' ? cityName : level === 'prov' ? provName : country;
  const path = [country, level !== 'country' ? provName : '', level === 'city' ? cityName : ''].filter(Boolean);
  const preset = { name, country, countryCode: cc, province: level === 'country' ? '' : provName, city: level === 'city' ? cityName : '', lat: +lat.toFixed(5), lng: +lng.toFixed(5) };
  const pj = esc(JSON.stringify(preset));
  const what = { country: TL('国家', 'country'), prov: TL('省 / 州', 'province / state'), city: TL('城市', 'city') }[level];
  return `<div class="pop-t">${esc(name)} ${ccTag(cc)}</div>
    ${path.length > 1 ? `<div class="pop-s">${path.map(esc).join(' › ')}</div>` : ''}
    <div class="pop-s">${visited ? TL(`去过这个${what} · ${hits.length} 条足迹 / 酒店记录`, `Visited this ${what} · ${hits.length} place / hotel records`) : TL(`还没有去过这个${what}`, `You haven't visited this ${what} yet`)}${wish ? TL(` · 清单里有 ${wish} 个想去的地方`, ` · ${wish} on your bucket list`) : ''}</div>
    ${loading ? `<div class="pop-s"><span class="spin"></span> ${TL('正在读取省市边界…', 'Loading boundaries…')}</div>` : level === 'country' && z < 4 ? `<div class="pop-s">${TL('放大地图后点击，可以精确到省份和城市', 'Zoom in and click to pick a province or city')}</div>` : ''}
    <div class="pop-acts">
      <button class="btn sm ${visited ? '' : 'primary'}" data-act="region-add" data-type="places" data-preset="${pj}">${visited ? TL('再添加一个足迹', 'Add another place') : TL('标记去过', 'Mark as visited')}</button>
      <button class="btn sm" data-act="region-add" data-type="plans" data-preset="${pj}">${TL('加入人生清单', 'Add to bucket list')}</button></div>`;
}
function visitedSet() {
  const s = new Set();
  db.places.filter(r => inYear(r.dateFrom)).forEach(r => { const c = recCC(r); if (c) s.add(c); });
  db.hotels.filter(r => inYear(r.checkIn)).forEach(r => { const c = recCC(r); if (c) s.add(c); });
  db.flights.filter(f => inYear(f.date)).forEach(f => [getAirport(f.from), getAirport(f.to)].forEach(a => { if (a?.cc) s.add(a.cc); }));
  return s;
}
// 去过的省份和城市：省级用 Natural Earth 边界，中国地级市用 DataV 边界；其他国家的城市按记录里的城市名统计
function visitedRegions(useYear = true) {
  const prov = new Map(), city = new Map();
  const want = new Set();
  const add = r => {
    const cc = recCC(r); if (!cc) return;
    want.add(cc);
    const g = hasXY(r) ? GEO.regionOf(+r.lat, +r.lng, cc) : null;
    const pName = g?.a1 ? GEO.a1Name(g.a1) : (r.province || '').trim();
    const pKey = g?.a1 ? GEO.a1Key(g.a1) : pName;
    if (pKey) { const k = cc + '|' + pKey; if (!prov.has(k)) prov.set(k, { cc, name: pName, f: g?.a1 || null, n: 0 }); prov.get(k).n++; }
    const cName = g?.city?.name || (r.city || '').trim() || (r._kind === 'places' ? (r.name || '').trim() : '');
    const cKey = g?.city ? 'cn:' + g.city.key : cName.toLowerCase();
    if (cKey) { const k = cc + '|' + cKey; if (!city.has(k)) city.set(k, { cc, name: cName, prov: pName, key: g?.city?.key || '', n: 0 }); city.get(k).n++; }
  };
  db.places.filter(r => !useYear || inYear(r.dateFrom)).forEach(r => add({ ...r, _kind: 'places' }));
  db.hotels.filter(r => !useYear || inYear(r.checkIn)).forEach(add);
  want.forEach(cc => { GEO.ensureA1(cc); });
  if (want.has('CN') && layerVis.regions) GEO.ensureCN().catch(() => {});
  return { prov, city, ccs: want };
}
const toMapLL = (lat, lng) => GEO.toMap(+lat, +lng);
function renderMap() {
  if (!map) return;
  ['countries', 'admin', 'people', 'flights', 'plans', 'hotels', 'places'].forEach(k => layers[k].clearLayers());
  const C = { flight: cssVar('--flight'), visited: cssVar('--visited'), wish: cssVar('--wish'), border: cssVar('--border') };
  const tiles = GEO.tiles();
  if (layerVis.countries && worldFeatures) {
    const vs = visitedSet();
    const ws = new Set(db.plans.filter(p => !p.done).map(recCC).filter(c => c && !vs.has(c)));
    // 南极洲在墨卡托投影下面积失真严重，不着色
    const vf = worldFeatures.filter(f => featCC(f) !== 'AQ' && vs.has(featCC(f))), wf = worldFeatures.filter(f => featCC(f) !== 'AQ' && ws.has(featCC(f)));
    if (vf.length) L.geoJSON({ type: 'FeatureCollection', features: vf.map(f => f._disp).filter(Boolean) }, { renderer: visitRenderer, interactive: false, style: { color: C.visited, weight: tiles ? 1.4 : 1, fillColor: C.visited, fillOpacity: tiles ? 0.16 : 0.3 } }).addTo(layers.countries);
    if (wf.length) L.geoJSON({ type: 'FeatureCollection', features: wf.map(f => f._disp).filter(Boolean) }, { renderer: visitRenderer, interactive: false, style: { color: C.wish, weight: 1, dashArray: '4 4', fillColor: C.wish, fillOpacity: tiles ? 0.1 : 0.16 } }).addTo(layers.countries);
  }
  if (layerVis.regions) {
    const { prov, city, ccs } = visitedRegions();
    // 离线矢量底图：给去过的国家画出省界，方便看清位置
    if (!tiles) ccs.forEach(cc => { const fs = GEO.a1Features(cc); if (fs.length > 1) L.geoJSON({ type: 'FeatureCollection', features: fs.map(f => f._disp) }, { renderer: visitRenderer, interactive: false, style: { color: C.border, weight: 0.5, fill: false, opacity: 0.9 } }).addTo(layers.admin); });
    const pf = [...prov.values()].map(v => v.f).filter(Boolean);
    if (pf.length) L.geoJSON({ type: 'FeatureCollection', features: pf.map(f => f._disp) }, { renderer: visitRenderer, interactive: false, style: { color: C.visited, weight: 1, fillColor: C.visited, fillOpacity: tiles ? 0.2 : 0.3 } }).addTo(layers.admin);
    const keys = new Set([...city.values()].map(v => v.key).filter(Boolean));
    if (keys.size && GEO.cnReady()) {
      const cf = GEO.cnFeatures().filter(f => keys.has(f.properties.key));
      // DataV 边界是 GCJ-02 坐标：非高德底图时换算回 WGS-84 再画
      const gcj = GEO.cur().gcj;
      const feats = cf.map(f => (gcj ? f._disp : f._wgs ||= { type: 'Feature', properties: f.properties, geometry: gcjGeomToWgs(f._disp.geometry) }));
      L.geoJSON({ type: 'FeatureCollection', features: feats }, { renderer: visitRenderer, interactive: false, style: { color: C.visited, weight: 1.2, fillColor: C.visited, fillOpacity: tiles ? 0.24 : 0.32 } }).addTo(layers.admin);
    }
  }
  if (layerVis.flights) {
    const seen = new Set();
    db.flights.filter(f => inYear(f.date)).forEach(f => {
      const a = getAirport(f.from), b = getAirport(f.to);
      if (!a || !b) return;
      const pts = greatCircle(a, b).map(([la, ln]) => { const [x, y] = toMapLL(la, ((ln + 540) % 360) - 180); return [x, y + (ln - (((ln + 540) % 360) - 180))]; });
      const lngs = pts.map(p => p[1]), copies = [pts];
      if (Math.max(...lngs) > 180) copies.push(pts.map(([la, ln]) => [la, ln - 360]));
      if (Math.min(...lngs) < -180) copies.push(pts.map(([la, ln]) => [la, ln + 360]));
      copies.forEach(c => L.polyline(c, { color: C.flight, weight: 2, opacity: 0.8, bubblingMouseEvents: false }).bindPopup(tr(flightPopup(f))).addTo(layers.flights));
      [a, b].forEach(p => {
        if (seen.has(p.code)) return; seen.add(p.code);
        L.circleMarker(toMapLL(p.lat, p.lng), { radius: 3, color: C.flight, weight: 1.5, fillColor: '#fff', fillOpacity: 1, bubblingMouseEvents: false }).bindTooltip(`${esc(p.code)} ${esc(airportName(p))}`).addTo(layers.flights);
      });
    });
  }
  const jp = new Set(db.journal.map(j => j.placeId));
  if (layerVis.places) db.places.filter(r => hasXY(r) && inYear(r.dateFrom)).forEach(r => L.marker(toMapLL(r.lat, r.lng), { icon: pinIcon('place' + (jp.has(r.id) ? ' journal' : '')) }).bindPopup(tr(popupFor('places', r))).bindTooltip(esc(r.name)).addTo(layers.places));
  if (layerVis.hotels) db.hotels.filter(r => hasXY(r) && inYear(r.checkIn)).forEach(r => L.marker(toMapLL(r.lat, r.lng), { icon: pinIcon('hotel') }).bindPopup(tr(popupFor('hotels', r))).bindTooltip(esc(r.name)).addTo(layers.hotels));
  if (layerVis.plans) db.plans.filter(r => hasXY(r) && !r.done).forEach(r => L.marker(toMapLL(r.lat, r.lng), { icon: pinIcon('plan', '★') }).bindPopup(tr(popupFor('plans', r))).bindTooltip(tr('想去：') + esc(r.name)).addTo(layers.plans));
  // 旅友足迹
  db.friends.filter(p => shownPeople.has(p.id)).forEach(p => {
    const col = p.color || cssVar('--accent');
    (p.data?.points || []).forEach(pt => L.circleMarker(toMapLL(pt[0], pt[1]), { radius: 5, color: '#fff', weight: 1.5, fillColor: col, fillOpacity: 0.9, bubblingMouseEvents: false })
      .bindTooltip(`${esc(p.name || TL('旅友', 'Friend'))} · ${esc(pt[2])}${pt[3] ? ' · ' + esc(pt[3]) : ''}`).addTo(layers.people));
  });
  renderYearSelect();
}
function gcjGeomToWgs(g) {
  const conv = ring => ring.map(([x, y]) => { const [la, ln] = GEO.gcj2wgs(y, x); return [ln, la]; });
  return { type: 'MultiPolygon', coordinates: (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map(p => p.map(conv)) };
}
function renderYearSelect() {
  const years = new Set();
  db.places.forEach(r => r.dateFrom && years.add(r.dateFrom.slice(0, 4)));
  db.hotels.forEach(r => r.checkIn && years.add(r.checkIn.slice(0, 4)));
  db.flights.forEach(r => r.date && years.add(r.date.slice(0, 4)));
  $('#yearSel').innerHTML = `<option value="">${tr('全部年份')}</option>` + [...years].sort().reverse().map(y => `<option ${y === mapYear ? 'selected' : ''}>${esc(y)}</option>`).join('');
}
const panelOffset = () => isNarrow() ? 0 : ($('#panel').offsetWidth + 16);
function fitAll() {
  const b = L.latLngBounds([]);
  ['places', 'hotels', 'plans', 'flights', 'people'].forEach(k => layers[k].eachLayer(m => { if (m.getLatLng) b.extend(m.getLatLng()); }));
  if (b.isValid()) map.fitBounds(b.pad(0.12), { maxZoom: 6, paddingTopLeft: [panelOffset(), 60], paddingBottomRight: [20, 20] });
}
function flyTo(lat, lng, z = 7) {
  if (lat == null || lng == null) return toast('这条记录还没有坐标，编辑后可以查找或在地图上选点');
  if (GEO.tiles()) z += 3;
  const zoom = Math.min(Math.max(map.getZoom(), z), map.getMaxZoom());
  const pt = map.project(GEO.toMap(+lat, +lng), zoom).subtract([panelOffset() / 2, 0]);
  map.flyTo(map.unproject(pt, zoom), zoom, { duration: 0.8 });
  if (isNarrow()) window.scrollTo({ top: 0, behavior: 'smooth' });
}
async function onMapClick(e) {
  const [la, ln] = GEO.fromMap(e.latlng.lat, e.latlng.lng);
  const lat = +la.toFixed(5), lng = +ln.toFixed(5);
  if (!pickCb) { regionPopup(e.latlng, lat, lng); return; }
  const cb = pickCb; endPick();
  const cc = pointCC(lat, lng);
  const info = { lat, lng, countryCode: cc, country: regionName(cc) };
  cb(info);
  const r = await reverseLookup(lat, lng);
  if (r) fillLoc({ name: r.name, city: r.city, province: r.province, country: r.country, countryCode: String(r.countryCode || cc).toUpperCase() }, true);
}
function startPick(cb) {
  pickCb = cb; $('#modal').hidden = true; $('#pickBanner').hidden = false; document.body.classList.add('picking');
  if (isNarrow()) window.scrollTo({ top: 0, behavior: 'smooth' });
}
function endPick(reopen = false) {
  pickCb = null; $('#pickBanner').hidden = true; document.body.classList.remove('picking');
  if (reopen) $('#modal').hidden = false;
}

/* =================== 记录类型 =================== */
const TYPES = {
  places: { label: '足迹', fields: [
    { k: 'name', label: '地点 *', type: 'location', ph: '城市、景点或地址，如：京都 / 少女峰' },
    { k: 'dateFrom', label: '到达日期', type: 'date', half: true }, { k: 'dateTo', label: '离开日期', type: 'date', half: true },
    { k: 'tags', label: '标签', type: 'text', ph: '逗号分隔，如：出差, 蜜月, 自驾' },
    { k: 'rating', label: '喜欢程度', type: 'select', half: true, options: [['', '—'], ['5', '★★★★★ 超爱'], ['4', '★★★★'], ['3', '★★★'], ['2', '★★'], ['1', '★']] },
    { k: 'with', label: '同行的人', type: 'text', half: true },
    { k: 'note', label: '备注', type: 'textarea' },
  ] },
  hotels: { label: '酒店', fields: [
    { k: 'name', label: '酒店名称 *', type: 'location', ph: '如：京都丽思卡尔顿' },
    { k: 'checkIn', label: '入住', type: 'date', half: true }, { k: 'checkOut', label: '退房', type: 'date', half: true },
    { k: 'confirmation', label: '确认号 / 订单号', type: 'text', half: true }, { k: 'platform', label: '预订渠道', type: 'text', half: true, list: 'dl-platforms' },
    { k: 'room', label: '房型', type: 'text', half: true }, { k: 'price', label: '价格', type: 'text', half: true, ph: '如：¥1200/晚' },
    { k: 'rating', label: '评分', type: 'select', options: [['', '—'], ['5', '★★★★★ 还想再住'], ['4', '★★★★'], ['3', '★★★'], ['2', '★★'], ['1', '★ 踩雷']] },
    { k: 'note', label: '备注', type: 'textarea' },
  ] },
  flights: { label: '航班', fields: [
    { k: 'flightNo', label: '航班号', type: 'text', half: true, ph: '如：CA981', upper: true }, { k: 'airline', label: '航空公司', type: 'text', half: true, list: 'dl-airlines' },
    { k: 'from', label: '出发机场三字码 *', type: 'text', half: true, list: 'dl-airports', upper: true, ph: 'PEK' }, { k: 'to', label: '到达机场三字码 *', type: 'text', half: true, list: 'dl-airports', upper: true, ph: 'JFK' },
    { k: 'date', label: '日期', type: 'date', half: true }, { k: 'pnr', label: '预订编号 (PNR)', type: 'text', half: true, upper: true },
    { k: 'seat', label: '舱位 / 座位', type: 'text', half: true }, { k: 'ticket', label: '票号', type: 'text', half: true },
    { k: 'note', label: '备注', type: 'textarea' },
  ] },
  members: { label: '会员', fields: [
    { k: 'kind', label: '类型', type: 'select', half: true, options: [['airline', '航空公司'], ['hotel', '酒店集团'], ['other', '其他（租车/信用卡等）']] },
    { k: 'program', label: '会员计划 *', type: 'text', half: true, list: 'dl-programs', ph: '如：国航凤凰知音' },
    { k: 'memberNo', label: '会员号', type: 'text', half: true }, { k: 'tier', label: '会籍等级', type: 'text', half: true, list: 'dl-tiers', ph: '如：金卡' },
    { k: 'tierExpiry', label: '会籍有效期至', type: 'date', half: true }, { k: 'tierSince', label: '会籍获得日期', type: 'date', half: true },
    { k: 'points', label: '里程 / 积分余额', type: 'text', half: true, ph: '如：58200' }, { k: 'pointsExpiry', label: '最近一批过期日', type: 'date', half: true },
    { k: 'qualifyText', label: '定级进度（每行：项目 当前/目标）', type: 'qualify' },
    { k: 'note', label: '备注', type: 'textarea', ph: '如：通过会籍匹配获得、挑战截止日期、绑定的信用卡' },
  ] },
  plans: { label: '人生清单', fields: [
    { k: 'name', label: '想去的地方 *', type: 'location', ph: '如：冰岛 / 马丘比丘' },
    { k: 'when', label: '什么时候', type: 'when' },
    { k: 'priority', label: '有多想去', type: 'select', half: true, options: [['3', '非常想去'], ['2', '想去'], ['1', '有机会再说']] },
    { k: 'who', label: '和谁一起', type: 'text', half: true },
    { k: 'budget', label: '预算 / 天数', type: 'text' },
    { k: 'note', label: '想做的事', type: 'textarea', ph: '如：看极光、泡蓝湖温泉、自驾环岛' },
  ] },
  journal: { label: '日记', fields: [
    { k: 'date', label: '日期', type: 'date', half: true }, { k: 'placeId', label: '关联足迹', type: 'placeRef', half: true },
    { k: 'title', label: '标题', type: 'text' }, { k: 'body', label: '正文', type: 'textarea', rows: 10, ph: '写下这一天的见闻和心情…' },
  ] },
};
const WHEN_TYPES = [['someday', '有生之年（不定）'], ['year', '某一年'], ['month', '某年某月'], ['date', '具体日期'], ['age', '某个年龄之前']];
function whenLabel(r) {
  const v = esc(r.whenValue);
  switch (r.whenType) {
    case 'year': return v ? TL(`${v} 年`, `In ${v}`) : TL('某一年', 'Some year');
    case 'month': return v ? TL(`${v.replace('-', ' 年 ')} 月`, `In ${v}`) : TL('某月', 'Some month');
    case 'date': return v || TL('待定', 'TBD');
    case 'age': { const by = +db.settings.birthYear; return v ? TL(`${v} 岁之前${by ? `（${by + +v} 年前）` : ''}`, `Before age ${v}${by ? ` (by ${by + +v})` : ''}`) : TL('某个年龄前', 'Before a certain age'); }
    default: return TL('有生之年', 'Someday');
  }
}
function planYear(r) {
  const v = r.whenValue; if (!v) return null;
  if (['year', 'month', 'date'].includes(r.whenType)) return +String(v).slice(0, 4) || null;
  if (r.whenType === 'age' && db.settings.birthYear) return +db.settings.birthYear + +v;
  return null;
}
function airlineName(code, flightNo) { const fc = (flightNo || '').toUpperCase().slice(0, 2); const c = AIRLINES[fc] ? fc : (code || '').toUpperCase().trim(); return AIRLINES[c] ? (isEN() ? AIRLINE_EN[c] || AIRLINES[c][0] : AIRLINES[c][0]) : code || ''; }
function airlineSite(f) {
  const byCode = AIRLINES[(f.flightNo || '').toUpperCase().slice(0, 2)] || AIRLINES[(f.airline || '').toUpperCase()];
  if (byCode) return byCode[1];
  const hit = Object.values(AIRLINES).find(a => f.airline && (a[0].includes(f.airline) || f.airline.includes(a[0])));
  return hit ? hit[1] : '';
}
function platformSite(p) {
  if (!p) return '';
  const k = Object.keys(PLATFORMS).find(k => k.toLowerCase().includes(p.toLowerCase()) || p.toLowerCase().includes(k.split(' ')[0].toLowerCase()));
  return k ? PLATFORMS[k] : '';
}

/* =================== 表单 =================== */
let formCtx = null, locResults = [];
function fieldHTML(f, rec) {
  const v = rec[f.k] ?? '';
  const cls = 'field' + (f.half ? ' half' : '');
  const ph = f.ph ? `placeholder="${esc(f.ph)}"` : '';
  const id = 'f_' + f.k;
  switch (f.type) {
    case 'location': return `<div class="field"><label for="f_name">${f.label}</label>
      <div class="loc-row"><input id="f_name" name="name" value="${esc(v)}" ${ph} data-loc-input required>
        <button type="button" class="btn sm" data-act="loc-search">查找</button>
        <button type="button" class="btn sm" data-act="loc-pick">地图选点</button></div>
      <div class="loc-results" id="locResults"></div>
      <div class="loc-meta">
        <input id="f_city" name="city" placeholder="城市" aria-label="城市" value="${esc(rec.city || '')}">
        <input id="f_province" name="province" placeholder="${TL('省 / 州', 'Province / state')}" aria-label="${TL('省 / 州', 'Province / state')}" value="${esc(rec.province || '')}">
        <input id="f_country" name="country" placeholder="国家/地区" aria-label="国家/地区" value="${esc(rec.country || '')}">
        <input id="f_lat" class="ll" name="lat" placeholder="纬度" aria-label="纬度" value="${esc(rec.lat ?? '')}">
        <input id="f_lng" class="ll" name="lng" placeholder="经度" aria-label="经度" value="${esc(rec.lng ?? '')}">
        <input name="countryCode" type="hidden" value="${esc(rec.countryCode || '')}">
      </div><div class="muted small" style="margin-top:4px">查找或地图选点会自动填写坐标；没有坐标时保存会自动查找一次。</div></div>`;
    case 'textarea': return `<div class="${cls}"><label for="${id}">${f.label}</label><textarea id="${id}" name="${f.k}" rows="${f.rows || 3}" ${ph}>${esc(v)}</textarea></div>`;
    case 'select': return `<div class="${cls}"><label for="${id}">${f.label}</label><select id="${id}" name="${f.k}">${f.options.map(([val, l]) => `<option value="${val}" ${String(v) === val ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`;
    case 'date': return `<div class="${cls}"><label for="${id}">${f.label}</label><input id="${id}" type="date" name="${f.k}" value="${esc(v)}"></div>`;
    case 'when': { const wt = rec.whenType || 'someday';
      return `<div class="field half"><label for="f_whenType">${f.label}</label><select id="f_whenType" name="whenType" data-when-type>${WHEN_TYPES.map(([val, l]) => `<option value="${val}" ${wt === val ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="field half"><label>&nbsp;</label>${whenInput(wt, rec.whenValue || '')}</div>`; }
    case 'qualify': {
      const txt = rec.qualifyText ?? (rec.qualify || []).map(q => `${q.label} ${q.current ?? ''}/${q.target ?? ''}`).join('\n');
      return `<div class="field"><label for="${id}">${f.label}</label><textarea id="${id}" name="qualifyText" rows="3" placeholder="定级里程 23000/40000&#10;定级航段 12/30">${esc(txt)}</textarea></div>`; }
    case 'placeRef': return `<div class="${cls}"><label for="${id}">${f.label}</label><select id="${id}" name="placeId"><option value="">（不关联）</option>${[...db.places].sort((a, b) => (b.dateFrom || '').localeCompare(a.dateFrom || '')).map(p => `<option value="${esc(p.id)}" ${v === p.id ? 'selected' : ''}>${esc(p.name)} ${esc(p.dateFrom || '')}</option>`).join('')}</select></div>`;
    default: return `<div class="${cls}"><label for="${id}">${f.label}</label><input id="${id}" name="${f.k}" value="${esc(v)}" ${ph} ${f.list ? `list="${f.list}"` : ''} ${f.upper ? 'style="text-transform:uppercase"' : ''}></div>`;
  }
}
function whenInput(t, v) {
  if (t === 'someday') return `<input id="f_whenValue" name="whenValue" value="" disabled placeholder="不需要具体时间">`;
  if (t === 'year') return `<input id="f_whenValue" type="number" name="whenValue" min="1900" max="2200" value="${esc(v)}" placeholder="如：2028">`;
  if (t === 'month') return `<input id="f_whenValue" type="month" name="whenValue" value="${esc(v)}">`;
  if (t === 'date') return `<input id="f_whenValue" type="date" name="whenValue" value="${esc(v)}">`;
  if (t === 'age') return `<input id="f_whenValue" type="number" name="whenValue" min="1" max="120" value="${esc(v)}" placeholder="如：40（岁）">`;
  return '';
}
function openForm(type, id = null, preset = {}, after = null) {
  const T = TYPES[type];
  const rec = id ? { ...findRec(type, id) } : { ...preset };
  if (type === 'journal' && !rec.date) rec.date = todayISO();
  formCtx = { type, id, after }; locResults = [];
  $('#modalTitle').textContent = tr(`${id ? '编辑' : '添加'}${T.label}`);
  $('#modalForm').innerHTML = tr(T.fields.map(f => fieldHTML(f, rec)).join('') + `
    <div class="form-actions">${id ? `<button type="button" class="btn danger" data-act="del" data-type="${type}" data-id="${esc(id)}" style="margin-right:auto">删除</button>` : ''}
    <button type="button" class="btn" data-act="close-modal">取消</button><button type="submit" class="btn primary">保存</button></div>`);
  $('#modal').hidden = false;
  if (type === 'members') updateTiers(rec.program || '');
  if (!id) setTimeout(() => $('#modalForm input:not([type=hidden]), #modalForm textarea')?.focus(), 30);
}
function closeModal() { $('#modal').hidden = true; formCtx = null; }
function fillLoc(info, onlyEmptyName = false) {
  const f = $('#modalForm'); if (!f || !f.elements.name) return;
  const set = (n, v) => { const el = f.elements[n]; if (el && v != null && v !== '') el.value = v; };
  const keepName = formCtx?.type === 'hotels' || onlyEmptyName;
  if (info.name && (!f.elements.name.value || !keepName)) set('name', info.name);
  set('city', info.city); set('province', info.province); set('country', info.country); set('countryCode', info.countryCode);
  set('lat', info.lat); set('lng', info.lng);
}
async function locSearch() {
  const f = $('#modalForm'); const q = f.elements.name.value.trim(); const box = $('#locResults');
  if (!q) return toast('先输入地点名称');
  const ctxQ = [q, formCtx?.type === 'hotels' ? f.elements.city?.value.trim() : ''].filter(Boolean).join(' ');
  locResults = localMatches(q);
  let note = '';
  const draw = loading => {
    box.innerHTML = tr(locResults.map((r, i) => `<button type="button" data-act="loc-choose" data-i="${i}">${ccTag(r.countryCode)} <b>${esc(r.name)}</b> <span class="muted">${esc(r.display || [r.city, r.province, r.country].filter(Boolean).join(' · '))}</span>${r.src === 'ai' ? ' <span class="cc">AI</span>' : ''}</button>`).join(''))
      + (loading ? `<span class="muted small"><span class="spin"></span> ${loading}</span>` : '')
      + (!loading && !locResults.length ? `<span class="muted small">${tr('没找到。可以换个写法（加上城市或国家），或者用「地图选点」。')}</span>` : '')
      + note;
  };
  const addAll = r => { const seen = new Set(locResults.map(x => x.name + (+x.lat).toFixed(2))); r.forEach(x => { if (!seen.has(x.name + (+x.lat).toFixed(2))) locResults.push(x); }); };
  draw(TL('正在搜索 OpenStreetMap…', 'Searching OpenStreetMap…'));
  addAll(await GEO.search(ctxQ, 6).catch(() => []));
  if (locResults.length < 2 && aiReady()) {
    draw(TL('正在请 AI 查找…', 'Asking AI…'));
    try { addAll(await aiGeocode(ctxQ)); } catch (e) { note = `<span class="warn-text">${esc(aiErrMsg(e))}</span>`; }
  }
  draw('');
}
async function submitForm(ev) {
  ev.preventDefault();
  if (!formCtx) return;
  const { type, id, after } = formCtx;
  const T = TYPES[type], form = $('#modalForm'), data = {};
  for (const [k, v] of new FormData(form)) data[k] = typeof v === 'string' ? v.trim() : v;
  T.fields.filter(f => f.upper).forEach(f => { if (data[f.k]) data[f.k] = data[f.k].toUpperCase(); });
  if (type === 'plans' && data.whenType === 'someday') data.whenValue = '';
  if (type === 'flights') {
    if (!data.from || !data.to) return toast('请填写出发和到达机场三字码');
    if (!data.airline && data.flightNo) data.airline = airlineName('', data.flightNo);
  }
  if (type === 'members') {
    if (!data.program) return toast('请填写会员计划');
    data.qualify = parseQualify(data.qualifyText); delete data.qualifyText;
    data.points = data.points === '' ? '' : (num(String(data.points).replace(/[,，\s]/g, '')) ?? data.points);
    const prev = id ? findRec(type, id) : null;
    const merged = memberMerge(prev || { id: uid(), createdAt: Date.now() }, data, '手动');
    closeModal(); await upsert('members', merged); toast('已保存会员信息'); return;
  }
  const isLoc = T.fields.some(f => f.type === 'location');
  if (isLoc) {
    if (!data.name) return toast('请填写名称');
    data.lat = num(data.lat); data.lng = num(data.lng);
    if (data.lat == null || data.lng == null) {
      const q = [data.name, data.city, data.country].filter(Boolean).join(' ');
      let g = localMatches(data.name).find(x => x.name === data.name);
      if (!g) {
        const btn = form.querySelector('[type=submit]'); btn.disabled = true; btn.innerHTML = '<span class="spin"></span> ' + tr('定位中');
        try { g = await geocodeOne(q, false); } catch { /* 忽略 */ }
        btn.disabled = false; btn.textContent = tr('保存');
      }
      if (g) { data.lat = g.lat; data.lng = g.lng; data.city ||= g.city || ''; data.province ||= g.province || ''; data.country ||= g.country || ''; data.countryCode ||= g.countryCode || ''; }
      else toast('没找到坐标：记录已保存，但不会显示在地图上');
    }
    if (!data.countryCode) data.countryCode = (data.lat != null ? pointCC(data.lat, data.lng) : '') || NAME2CC[data.country] || '';
    if (!data.country && data.countryCode) data.country = regionName(data.countryCode);
  }
  const rec = id ? { ...findRec(type, id), ...data, updatedAt: Date.now() } : { id: uid(), createdAt: Date.now(), ...data };
  closeModal();
  await upsert(type, rec);
  if (type === 'flights') resolveUnknownAirports();
  if (after) after(rec);
  toast(`已保存${T.label}`);
  if (isLoc && hasXY(rec)) flyTo(+rec.lat, +rec.lng, 5);
}

async function deleteRec(type, id) {
  const r = findRec(type, id); if (!r) return;
  if (!(await ask(`确定删除「${r.name || r.title || r.flightNo || '这条记录'}」吗？删除后无法恢复。`, { yes: '删除', danger: true }))) return;
  closeModal();
  await removeRec(type, id);
  if (type === 'places') for (const j of db.journal.filter(j => j.placeId === id)) await upsert('journal', { ...j, placeId: '' });
  toast('已删除');
}
async function resolveUnknownAirports() {
  const codes = new Set();
  db.flights.forEach(f => [f.from, f.to].forEach(c => { c = (c || '').toUpperCase().trim(); if (/^[A-Z]{3}$/.test(c) && !getAirport(c) && db.airportCache[c] !== false) codes.add(c); }));
  if (!codes.size || !aiReady()) return;
  try {
    const r = await ai(`以下是机场 IATA 三字码。给出每个机场的信息，只回复 JSON 数组，每项：{"code":"三字码","name":"机场中文名","city":"城市中文名","country":"国家中文名","cc":"两位国家代码","lat":纬度,"lng":经度}。不存在的代码省略。\n${[...codes].join(', ')}`, { tier: 'quick' });
    (Array.isArray(r) ? r : []).forEach(a => { if (a && a.code && num(a.lat) != null) db.airportCache[String(a.code).toUpperCase()] = { code: String(a.code).toUpperCase(), name: a.name || a.code, city: a.city || '', country: a.country || '', cc: String(a.cc || '').toUpperCase(), lat: +a.lat, lng: +a.lng }; });
    codes.forEach(c => { if (!db.airportCache[c]) db.airportCache[c] = false; });
    persistSettings(); renderAll();
  } catch { /* 下次再试 */ }
}

/* =================== 会员与会籍 =================== */
function parseQualify(txt) {
  return String(txt || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    const m = l.match(/^(.*?)[\s:：]*([\d,.]+)\s*[/／]\s*([\d,.]+)\s*$/);
    if (m) return { label: m[1].trim() || '进度', current: +m[2].replace(/,/g, ''), target: +m[3].replace(/,/g, '') };
    const m2 = l.match(/^(.*?)[\s:：]*([\d,.]+)\s*$/);
    return m2 ? { label: m2[1].trim() || '进度', current: +m2[2].replace(/,/g, ''), target: null } : { label: l, current: null, target: null };
  }).slice(0, 8);
}
const tail4 = s => String(s || '').replace(/\s/g, '').slice(-4);
function findMember(m) {
  const pk = m.programKey || guessProgram(m.program, m.kind)?.key;
  return db.members.find(x => {
    const samePk = pk ? x.programKey === pk : (x.program || '').toLowerCase() === String(m.program || '').toLowerCase();
    if (!samePk) return false;
    return !m.memberNo || !x.memberNo || tail4(m.memberNo) === tail4(x.memberNo);
  }) || null;
}
// 把新信息合并进会员记录：只覆盖有值的字段，并记录等级/余额变化
function memberMerge(base, inc, src) {
  const r = { ...base };
  ['kind', 'program', 'memberNo', 'tier', 'tierExpiry', 'tierSince', 'pointsExpiry', 'note'].forEach(k => { if (inc[k] != null && String(inc[k]).trim() !== '') r[k] = String(inc[k]).trim(); });
  if (inc.points !== undefined && inc.points !== '' && inc.points !== null) r.points = num(inc.points) ?? inc.points;
  if (Array.isArray(inc.qualify) && inc.qualify.length) r.qualify = inc.qualify.map(q => ({ label: String(q.label || '进度'), current: num(q.current), target: num(q.target) }));
  if (inc.pointsUnit) r.pointsUnit = String(inc.pointsUnit);
  const p = guessProgram(r.program, r.kind);
  r.programKey = p?.key || r.programKey || '';
  if (p && !r.kind) r.kind = p.kind;
  r.kind ||= 'other';
  r.pointsUnit ||= r.kind === 'airline' ? '里程' : '积分';
  const last = (r.history || [])[0];
  if (!last || last.tier !== (r.tier || '') || last.points !== (r.points ?? '')) {
    r.history = [{ d: todayISO(), tier: r.tier || '', points: r.points ?? '', src }, ...(r.history || [])].slice(0, 24);
  }
  r.updatedAt = Date.now();
  return r;
}
function memberProgress(m) {
  // 根据你记录的航班 / 酒店，自动统计今年与该计划相关的航段和房晚
  const p = programByKey(m.programKey); if (!p) return '';
  const y = String(new Date().getFullYear());
  if (p.kind === 'airline') {
    const yearFl = db.flights.filter(f => (f.date || '').startsWith(y));
    const code = f => (f.flightNo || '').toUpperCase().slice(0, 2);
    const own = yearFl.filter(f => p.match.includes(code(f))).length;
    const ally = p.alliance ? yearFl.filter(f => (ALLIANCES[p.alliance] || []).includes(code(f))).length : 0;
    return TL(`今年你记录的航班：${p.match.join(' / ')} 承运 ${own} 段${p.alliance ? `，${p.alliance}成员共 ${ally} 段` : ''}`,
      `Flights you recorded this year: ${own} on ${p.match.join(' / ')}${p.alliance ? `, ${ally} on ${tr(p.alliance)} airlines` : ''}`);
  }
  if (p.kind === 'hotel') {
    const hs = db.hotels.filter(h => (h.checkIn || '').startsWith(y) && p.match.some(k => `${h.name} ${h.platform || ''}`.toLowerCase().includes(k.toLowerCase())));
    const nn = hs.reduce((s, h) => s + nightsBetween(h.checkIn, h.checkOut), 0);
    return TL(`今年你记录的入住：${hs.length} 次，${nn} 晚`, `Stays you recorded this year: ${hs.length} stays, ${nn} nights`);
  }
  return '';
}
const daysUntil = d => d ? Math.ceil((new Date(d) - new Date(todayISO())) / 86400000) : null;
function memberAlerts() {
  const out = [];
  db.members.forEach(m => {
    const t = daysUntil(m.tierExpiry), p = daysUntil(m.pointsExpiry);
    if (t != null && t >= 0 && t <= 60) out.push(TL(`${m.program} ${m.tier || '会籍'} 将在 ${t} 天后到期`, `${m.program} ${m.tier || 'tier'} expires in ${t} days`));
    if (p != null && p >= 0 && p <= 60) out.push(TL(`${m.program} 有${unitL(m.pointsUnit)}将在 ${p} 天后过期`, `${m.program}: some ${unitL(m.pointsUnit)} expire in ${p} days`));
  });
  return out;
}
// 按等级名称决定卡面颜色：0 普通 · 2 银 · 3 金 · 4 白金 · 5 顶级
function tierRank(m) {
  const t = String(m.tier || '').toLowerCase(); if (!t) return 0;
  if (/钻石|diamond|大使|ambassador|环球客|globalist|1k|hon|终身|pps|executive platinum|ultimate|million|premier$|jgc/.test(t)) return 5;
  if (/白金|铂金|钛|platinum|titanium|senator|翡翠|morning calm premium/.test(t)) return 4;
  if (/金|gold|冒险家|explorer\b(?!.*flying)|elite plus/.test(t)) return 3;
  if (/银|silver|探索者|bronze|frequent traveller|classic plus|sapphire|crystal|morning calm/.test(t)) return 2;
  return 0;
}
const MEMBER_SCHEMA = `"memberships":[{"kind":"airline|hotel|other","program":"会员计划名称，如 国航凤凰知音、万豪旅享家","memberNo":"会员号（照抄原文）","tier":"会籍等级","tierExpiry":"YYYY-MM-DD","points":数字,"pointsUnit":"里程|积分|点数","pointsExpiry":"YYYY-MM-DD","qualify":[{"label":"定级项目，如 定级里程 / 定级航段 / 房晚","current":数字,"target":数字}]}]`;

/* =================== 统计 =================== */
function computeStats() {
  const saved = mapYear; mapYear = '';
  const vs = visitedSet(); mapYear = saved;
  const extra = new Set();
  [...db.places, ...db.hotels].forEach(r => { if (!recCC(r) && r.country) extra.add(r.country); });
  let km = 0;
  db.flights.forEach(f => { const a = getAirport(f.from), b = getAirport(f.to); if (a && b) km += haversine(a, b); });
  const reg = visitedRegions(false);
  const nights = db.hotels.reduce((s, h) => s + nightsBetween(h.checkIn, h.checkOut), 0);
  const years = {};
  const bump = (y, k, v = 1) => { if (!y) return; years[y] ||= { places: 0, nights: 0, flights: 0 }; years[y][k] += v; };
  db.places.forEach(p => bump((p.dateFrom || '').slice(0, 4), 'places'));
  db.hotels.forEach(h => bump((h.checkIn || '').slice(0, 4), 'nights', nightsBetween(h.checkIn, h.checkOut)));
  db.flights.forEach(f => bump((f.date || '').slice(0, 4), 'flights'));
  const countries = [...[...vs].map(cc => ({ cc, name: regionName(cc) })), ...[...extra].map(n => ({ cc: '', name: n }))];
  return { countries, provinces: reg.prov.size, cities: reg.city.size, reg, nights, km, flights: db.flights.length, years, plansOpen: db.plans.filter(p => !p.done).length, plansDone: db.plans.filter(p => p.done).length };
}
const isVisitedNear = (lat, lng, km = 60) => [...db.places, ...db.hotels].filter(hasXY).some(p => haversine({ lat, lng }, { lat: +p.lat, lng: +p.lng }) < km);

/* =================== 旅友墙 =================== */
// 没有服务器：每个人生成自己的「足迹摘要」分享链接，朋友打开链接就能把你加到他的旅友墙（数据只存在各自的浏览器里）
let shownPeople = new Set();
function publicSummary() {
  const s = computeStats();
  return {
    v: 1, app: 'journey-atlas', at: todayISO(),
    name: String(db.settings.nickname || '').slice(0, 24) || TL('旅友', 'Traveler'), color: db.settings.color || '',
    countries: s.countries.map(c => c.cc).filter(Boolean).slice(0, 260),
    provinces: [...s.reg.prov.values()].map(p => [p.cc, p.name]).slice(0, 600),
    cities: s.cities, provs: s.provinces, nights: s.nights, flights: s.flights, km: Math.round(s.km), plans: s.plansOpen, done: s.plansDone,
    points: db.places.filter(hasXY).slice(0, 300).map(p => [+(+p.lat).toFixed(2), +(+p.lng).toFixed(2), String(p.name).slice(0, 24), (p.dateFrom || '').slice(0, 4)]),
  };
}
function cleanSummary(d) {
  if (!d || typeof d !== 'object') return null;
  const str = (v, n) => String(v ?? '').slice(0, n);
  const nn = v => (Number.isFinite(+v) ? +v : 0);
  return {
    name: str(d.name, 24) || TL('旅友', 'Traveler'), color: /^#[0-9a-f]{3,8}$/i.test(d.color || '') ? d.color : '', at: str(d.at, 10),
    countries: (Array.isArray(d.countries) ? d.countries : []).filter(c => /^[A-Z]{2}$/.test(c)).slice(0, 260),
    provinces: (Array.isArray(d.provinces) ? d.provinces : []).filter(p => Array.isArray(p)).map(p => [str(p[0], 2), str(p[1], 40)]).slice(0, 600),
    cities: nn(d.cities), provs: nn(d.provs), nights: nn(d.nights), flights: nn(d.flights), km: nn(d.km), plans: nn(d.plans), done: nn(d.done),
    points: (Array.isArray(d.points) ? d.points : []).filter(p => Array.isArray(p) && Number.isFinite(+p[0]) && Number.isFinite(+p[1])).slice(0, 400).map(p => [+p[0], +p[1], str(p[2], 40), str(p[3], 4)]),
  };
}
const FRIEND_COLORS = ['#e4572e', '#3567d6', '#7a5cf0', '#e08a1e', '#1f9d7a', '#c43d8f', '#2a9fd6', '#8a6d3b'];
async function addFriend(src, raw, { silent = false } = {}) {
  const data = cleanSummary(raw); if (!data) return toast(TL('链接里没有读到足迹摘要', 'No travel summary found in this link'));
  const existing = db.friends.find(f => f.src === src || (src === 'link' && f.src === 'link' && f.name === data.name));
  const f = { id: existing?.id || uid(), src, name: data.name, color: existing?.color || data.color || FRIEND_COLORS[db.friends.length % FRIEND_COLORS.length], data, addedAt: existing?.addedAt || Date.now(), updatedAt: Date.now() };
  db.friends = [...db.friends.filter(x => x.id !== f.id), f];
  delete db.deleted['friends:' + f.id];
  persist();
  if (!silent) toast(existing ? TL(`已更新「${f.name}」的足迹`, `Updated ${f.name}'s travels`) : TL(`已把「${f.name}」加到旅友墙`, `Added ${f.name} to your friends wall`));
  return f;
}
async function refreshFriends() {
  const gs = db.friends.filter(f => f.src?.startsWith('gist:'));
  let n = 0;
  for (const f of gs) { try { await addFriend(f.src, await SYNC.fetchPublic(f.src.slice(5)), { silent: true }); n++; } catch { /* 下次再试 */ } }
  return n;
}
/* =================== 视图 =================== */
let currentTab = 'overview';
const filters = { places: '', hotels: '', flights: '', journal: '' };
let showDonePlans = false, inspFilter = { tag: '', season: false, unvisited: true }, aiSuggestions = [];
let pending = { places: [], hotels: [], flights: [], memberships: [] }, pasteDraft = '', memDraft = '';
const fileSets = { import: [], members: [] };
const filesOf = t => fileSets[t] || fileSets.import;

function renderTabs() {
  $('#tabs').innerHTML = tr(TABS.map(([k, l]) => `<button data-act="tab" data-tab="${k}" class="${k === currentTab ? 'active' : ''}" aria-label="${l}">${ICONS[k]}<span>${l}</span></button>`).join(''));
}
function renderAll() { renderMap(); renderView(); }
function renderView() {
  renderTabs();
  if (currentTab === 'import') pasteDraft = $('#pasteText')?.value ?? pasteDraft;
  if (currentTab === 'members') memDraft = $('#memText')?.value ?? memDraft;
  const fn = { overview: viewOverview, places: () => viewList('places'), hotels: () => viewList('hotels'), flights: () => viewList('flights'), members: viewMembers, plans: viewPlans, journal: () => viewList('journal'), inspire: viewInspire, friends: viewFriends, import: viewImport, settings: viewSettings, help: viewHelp }[currentTab];
  const v = $('#view'), st = v.scrollTop;
  v.innerHTML = tr(fn());
  v.scrollTop = st;
  if (currentTab === 'import' || currentTab === 'members') renderCandidates();
}
const shownNo = new Set();
function fileChips(target) {
  return `<div class="files">${filesOf(target).map((f, i) => `<span class="file-chip">${f.kind === 'image' ? '图片' : f.pdf ? 'PDF' : '邮件'} · ${esc(f.name)}<button class="icon-btn" data-act="file-rm" data-target="${target}" data-i="${i}" aria-label="移除">✕</button></span>`).join('')}</div>`;
}
function aiButtons(act, target) {
  return `<button class="btn primary" data-act="${act}" ${aiReady() ? '' : `title="${TL('先在设置里配置 AI', 'Set up AI in Settings first')}"`}>AI 识别</button>
    <button class="btn" data-act="bridge" data-target="${target}">用其他 AI（GPT / 豆包…）</button>`;
}
const openPerks = new Set();
function perksHTML(m) {
  if (!m.tier) return '';
  const base = perksFor(m), ai = m.perksAI && m.perksAI.tier === m.tier ? m.perksAI : null;
  const list = items => `<ul>${items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const asks = `<div class="row">${aiReady() ? `<button class="btn sm" data-act="perks-ai" data-id="${esc(m.id)}">${ai ? '请 AI 重新整理' : '请 AI 整理最新福利'}</button>` : ''}<button class="btn sm" data-act="bridge" data-target="benefits" data-id="${esc(m.id)}">用其他 AI 查询</button></div>`;
  return `<details class="perks" data-id="${esc(m.id)}" ${openPerks.has(m.id) ? 'open' : ''}><summary>${TL(`${esc(m.tier)} 的会籍福利`, `${esc(m.tier)} perks`)}</summary>
    ${base ? `${list(base.items)}<div class="src">${base.generic ? '同类会员等级的常见权益，' : base.title !== m.tier ? esc(base.title) + '，' : ''}具体以官网最新条款为准</div>` : '<p class="muted small" style="margin:6px 0">还没有内置这个计划或等级的福利资料。</p>'}
    ${ai ? `<div style="margin-top:8px"><b class="small">AI 整理（${esc(ai.at)}，可能不是最新）</b>${list(ai.items)}${ai.requirement ? `<div class="src">获得 / 保级：${esc(ai.requirement)}</div>` : ''}</div>` : ''}
    ${asks}</details>`;
}
function savePerks(id, js) {
  const m = findRec('members', id); if (!m) return;
  const items = (Array.isArray(js?.benefits) ? js.benefits : []).map(String).filter(Boolean).slice(0, 10);
  if (!items.length) return toast('回答里没有找到福利信息');
  openPerks.add(id);
  upsert('members', { ...m, perksAI: { tier: m.tier, items, requirement: String(js.requirement || '').slice(0, 200), at: todayISO() } });
  toast('已更新会籍福利');
}
function viewMembers() {
  const ms = [...db.members].sort((a, b) => (a.kind || '').localeCompare(b.kind || '') || tierRank(b) - tierRank(a));
  const alerts = memberAlerts();
  const card = m => {
    const p = programByKey(m.programKey), rank = Math.min(tierRank(m), 4);
    const isTop = tierRank(m) === 5;
    const te = daysUntil(m.tierExpiry), pe = daysUntil(m.pointsExpiry);
    const q = (m.qualify || []).map(x => `<div class="q"><span>${esc(x.label)}</span><span class="num">${x.current != null ? fmtNum(x.current) : '—'}${x.target ? ' / ' + fmtNum(x.target) : ''}</span>${x.target ? `<div class="progress"><div style="width:${Math.min(100, (x.current || 0) / x.target * 100)}%"></div></div>` : ''}</div>`).join('');
    const no = m.memberNo ? (shownNo.has(m.id) ? esc(m.memberNo) : '•••• ' + esc(tail4(m.memberNo))) : '未填写会员号';
    return `<div class="member"><div class="mcard tier${rank} ${isTop ? 'top' : ''}">
        <div class="mc-top"><span>${m.kind === 'airline' ? '航空公司' : m.kind === 'hotel' ? '酒店集团' : '会员计划'}${p?.alliance ? ' · ' + esc(tr(p.alliance)) : ''}</span><span class="mc-tier">${esc(m.tier || '未填写等级')}</span></div>
        <div class="mc-name">${esc(m.program)}</div>
        <div class="mc-no num" data-act="mno" data-id="${esc(m.id)}" title="点击显示 / 隐藏会员号">${no}</div>
        <div class="mc-row"><div><b class="num">${m.points !== '' && m.points != null ? (typeof m.points === 'number' ? fmtNum(m.points) : esc(m.points)) : '—'}</b> <span>${esc(unitL(m.pointsUnit))}</span></div>
          <div class="mc-exp">${m.tierExpiry ? `会籍有效期至 ${esc(m.tierExpiry)}` : ''}</div></div></div>
      <div class="mbody">
        ${te != null && te < 0 ? `<div class="warn-text">会籍已于 ${esc(m.tierExpiry)} 到期，记得更新</div>` : te != null && te <= 60 ? `<div class="warn-text">会籍还有 ${te} 天到期</div>` : ''}
        ${pe != null && pe >= 0 && pe <= 60 ? `<div class="warn-text">${TL(`有${esc(unitL(m.pointsUnit))}将在 ${pe} 天后过期（${esc(m.pointsExpiry)}）`, `Some ${esc(unitL(m.pointsUnit))} expire in ${pe} days (${esc(m.pointsExpiry)})`)}</div>` : ''}
        ${q}${memberProgress(m) ? `<div class="muted small">${esc(memberProgress(m))}</div>` : ''}
        ${perksHTML(m)}
        <div class="muted small">更新于 ${m.updatedAt ? new Date(m.updatedAt).toLocaleDateString(LOC()) : '—'}${(m.history || []).length > 1 ? ` · <a href="#" data-act="mhist" data-id="${esc(m.id)}">变化记录（${m.history.length}）</a>` : ''}</div>
        <div class="row"><button class="btn sm" data-act="edit" data-type="members" data-id="${esc(m.id)}">编辑</button>
          <button class="btn sm" data-act="mem-update">截图更新</button>
          ${p?.site ? `<a class="btn sm" href="${p.site}" target="_blank" rel="noopener">官网 ↗</a>` : ''}
          <button class="btn sm danger" data-act="del" data-type="members" data-id="${esc(m.id)}">删除</button></div></div></div>`;
  };
  return `<div class="view-head"><h2>会员与会籍</h2><button class="btn primary sm" data-act="add" data-type="members">＋ 添加</button></div>
    <p class="lead">航司里程、酒店积分、会籍等级和有效期都放在这里，快到期会提醒你。</p>
    ${alerts.length ? `<div class="notice"><span>${alerts.map(x => esc(x)).join('<br>')}</span></div>` : ''}
    ${ms.length ? ms.map(card).join('') : ''}
    <div class="card" id="memImport"><h3>截图 / PDF / 文字导入</h3>
      <p class="muted small">在航司或酒店 App 的「我的」「会员」页面截图拖进来，一次可以放好几张。识别后会按会员号自动更新已有的卡（等级、余额、有效期、定级进度），并保留变化记录。航司和酒店不开放会员接口，所以没法自动登录拉取，想更新时再截一张即可。</p>
      <div class="drop" data-drop="members">拖入截图 / PDF，或 <label class="link">选择文件<input type="file" data-files="members" multiple hidden accept="image/png,image/jpeg,image/webp,image/gif,application/pdf,.pdf"></label></div>
      ${fileChips('members')}
      <textarea id="memText" rows="3" placeholder="也可以直接输入或粘贴文字，例如：&#10;国航凤凰知音 金卡 会员号 CA001234567 里程 58200 会籍有效期 2026-03-31">${esc(memDraft)}</textarea>
      <div class="row" style="margin-top:8px">${aiButtons('mem-ai', 'members')}<button class="btn" data-act="add" data-type="members">手动填写</button></div></div>
    <div id="memCandidates"></div>
    ${ms.length ? '' : `<div class="empty"><div class="big">▭</div>还没有会员卡<br><span class="small">截一张 App 会员页的图，或者手动添加</span></div>`}`;
}
const stat = (n, l) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`;
// 足迹明细：国家 → 省 / 州 → 城市，点开可以在地图上定位
const openCountries = new Set();
function regionBreakdown(s) {
  if (!s.countries.length) return '';
  const byCC = {};
  s.reg.prov.forEach(p => { (byCC[p.cc] ||= { prov: [], city: [] }).prov.push(p); });
  s.reg.city.forEach(c => { (byCC[c.cc] ||= { prov: [], city: [] }).city.push(c); });
  const rows = s.countries.map(c => {
    const d = byCC[c.cc] || { prov: [], city: [] };
    const np = d.prov.length, nc = d.city.length;
    if (!c.cc || (!np && !nc)) return `<span class="chip">${esc(c.name)}</span>`;
    const cities = d.city.sort((a, b) => b.n - a.n);
    return `<details class="cty" data-cc="${c.cc}" ${openCountries.has(c.cc) ? 'open' : ''}><summary><b>${esc(c.name)}</b> ${ccTag(c.cc)}<span class="muted small">${np ? TL(`${np} 个省/州`, `${np} ${np > 1 ? 'regions' : 'region'}`) : ''}${np && nc ? ' · ' : ''}${nc ? TL(`${nc} 座城市`, `${nc} ${nc > 1 ? 'cities' : 'city'}`) : ''}</span></summary>
      ${np ? `<div class="sub">${TL('省 / 州', 'Provinces / states')}</div><div class="chips">${d.prov.sort((a, b) => b.n - a.n).map(p => `<span class="chip">${esc(p.name)}${p.n > 1 ? ` <small class="num">${p.n}</small>` : ''}</span>`).join('')}</div>` : ''}
      ${nc ? `<div class="sub">${TL('城市', 'Cities')}</div><div class="chips">${cities.map(x => `<span class="chip" title="${esc(x.prov)}">${esc(x.name)}${x.n > 1 ? ` <small class="num">${x.n}</small>` : ''}</span>`).join('')}</div>` : ''}</details>`;
  });
  const chips = rows.filter(r => r.startsWith('<span')), det = rows.filter(r => !r.startsWith('<span'));
  return `<div class="ctys">${det.join('')}</div>${chips.length ? `<div class="chips" style="margin-top:6px">${chips.join('')}</div>` : ''}`;
}

function spotCard(s0) {
  const s = inspL(s0);
  return `<div class="next-spot" data-act="lock-open" data-spot="${SPOTS.indexOf(s0)}"><img src="${imgSrc(s.img, true)}" alt="${esc(s.where)}" loading="lazy"><div><span>下一站去哪？</span><b>${esc(s.name)}</b><span>${esc(s.country)} · ${esc(s.where)}</span></div></div>`;
}
function viewOverview() {
  const total = COLLECTIONS.reduce((a, k) => a + db[k].length, 0);
  const pick = SPOTS[(spotIndex + 3) % SPOTS.length];
  const head = `<div class="view-head"><h2>我的旅行地图</h2></div>`;
  const migrate = '';
  if (!total) return `${head}${migrate}
    <p class="lead">把去过的城市、住过的酒店、坐过的航班都放到这张地图上，再写下这辈子还想去的地方。第一次用？先看看<a href="#" data-act="tab" data-tab="help">使用说明</a>。</p>
    <div class="card"><h3>从这里开始</h3><div class="row" style="margin-top:8px">
      <button class="btn primary" data-act="add" data-type="places">添加去过的地方</button>
      <button class="btn" data-act="tab" data-tab="import">从邮件或截图导入</button>
      <button class="btn" data-act="add" data-type="plans">写下想去的地方</button></div>
      <p class="muted small" style="margin:10px 0 0">也可以直接点地图上的国家，标记「去过」或「想去」。</p></div>
    ${spotCard(pick)}
    <div class="card"><p class="muted" style="margin-bottom:8px">想先看看效果？示例数据随时可以删除。</p><button class="btn" data-act="sample">加载示例数据</button></div>`;
  const s = computeStats();
  const last = db.settings.lastBackup;
  const needBackup = backupDue();
  const ys = Object.keys(s.years).sort().reverse();
  const maxY = Math.max(1, ...ys.map(y => s.years[y].places + s.years[y].flights + s.years[y].nights / 3));
  const recent = [...db.places.map(r => ({ t: 'places', d: r.dateFrom, r })), ...db.hotels.map(r => ({ t: 'hotels', d: r.checkIn, r })), ...db.flights.map(r => ({ t: 'flights', d: r.date, r }))]
    .filter(x => x.d).sort((a, b) => b.d.localeCompare(a.d)).slice(0, 5);
  const upcoming = db.plans.filter(p => !p.done && planYear(p)).sort((a, b) => planYear(a) - planYear(b)).slice(0, 3);
  return `${head}${migrate}
    ${memberAlerts().length ? `<div class="notice"><span>${memberAlerts().map(esc).join('<br>')}</span><button class="btn sm" data-act="tab" data-tab="members">查看</button></div>` : ''}
    ${needBackup ? `<div class="notice"><span>你的记录只存在这个浏览器里，${last ? `上次备份后又有 ${changesSinceBackup()} 处改动` : '还没有备份过'}。清理浏览器或换设备都会丢失，建议导出到 iCloud 云盘等网盘。</span><button class="btn sm" data-act="export">立即备份</button></div>` : ''}
    <div class="stats stats4">
      ${stat(s.countries.length, '国家 / 地区')}${stat(s.provinces, TL('省 / 州', 'Provinces'))}${stat(s.cities, TL('城市', 'Cities'))}${stat(s.nights, '酒店晚数')}
      ${stat(s.flights, '航班')}${stat(fmtNum(s.km), '飞行公里')}${stat(`${s.plansDone}<small style="font-size:15px;color:var(--muted)">/${s.plansOpen + s.plansDone}</small>`, '清单已实现')}${stat(db.journal.length, TL('日记', 'Journal'))}
    </div>
    ${s.km ? `<p class="muted small" style="margin:8px 0 0">累计飞行约绕地球 <span class="num">${(s.km / 40075).toFixed(2)}</span> 圈</p>` : ''}
    <div class="eyebrow">去过的国家和地区</div>
    ${regionBreakdown(s) || '<div class="chips"><span class="muted small">添加足迹后会显示在这里</span></div>'}
    ${ys.length ? `<div class="eyebrow">每年的旅程</div><div class="bars">${ys.map(y => { const o = s.years[y]; const w = (o.places + o.flights + o.nights / 3) / maxY * 100; return `<div class="bar-row"><span class="num">${esc(y)}</span><div class="bar" style="width:${Math.max(3, w)}%"></div><span class="muted">${o.places} 地 · ${o.nights} 晚 · ${o.flights} 班</span></div>`; }).join('')}</div>` : ''}
    ${upcoming.length ? `<div class="eyebrow">接下来的计划</div>${upcoming.map(p => `<div class="item" data-act="fly" ${hasXY(p) ? `data-lat="${p.lat}" data-lng="${p.lng}"` : ''}><div class="t"><span class="dot" style="background:var(--plan)"></span><span class="nm">${esc(p.name)}</span></div><div class="s">${whenLabel(p)}</div></div>`).join('')}` : ''}
    <div class="eyebrow">灵感</div>${spotCard(pick)}
    ${recent.length ? `<div class="eyebrow">最近的旅程</div>${recent.map(({ t, r }) => itemHTML(t, r, true)).join('')}` : ''}`;
}
function listItems(type) {
  const q = (filters[type] || '').toLowerCase();
  let arr = [...db[type]];
  if (q) arr = arr.filter(r => JSON.stringify(r).toLowerCase().includes(q));
  const key = { places: 'dateFrom', hotels: 'checkIn', flights: 'date', journal: 'date' }[type];
  return arr.sort((a, b) => (b[key] || '').localeCompare(a[key] || '') || (b.createdAt || 0) - (a.createdAt || 0));
}
function itemHTML(type, r, compact = false) {
  let t = '', s = '', n = '', extra = '', fly = '';
  if (type === 'places') {
    t = `<span class="dot" style="background:var(--place)"></span><span class="nm">${esc(r.name)}</span>${ccTag(recCC(r))}`;
    s = [esc([r.city !== r.name ? r.city : '', r.country].filter(Boolean).join(' · ')), esc(dateRange(r.dateFrom, r.dateTo)), r.rating ? '★'.repeat(+r.rating) : '', r.with ? '与 ' + esc(r.with) : ''].filter(Boolean).join(' ｜ ');
    if (r.tags && !compact) extra = `<div class="chips" style="margin-top:6px">${r.tags.split(/[,，、]/).filter(x => x.trim()).map(x => `<span class="chip">${esc(x.trim())}</span>`).join('')}</div>`;
    n = r.note; fly = hasXY(r) ? `data-lat="${r.lat}" data-lng="${r.lng}"` : '';
  } else if (type === 'hotels') {
    const nn = nightsBetween(r.checkIn, r.checkOut);
    t = `<span class="dot" style="background:var(--hotel);border-radius:2px"></span><span class="nm">${esc(r.name)}</span>`;
    s = [esc([r.city, r.country].filter(Boolean).join(' · ')), esc(dateRange(r.checkIn, r.checkOut)) + (nn ? `（${nn} 晚）` : ''), r.rating ? '★'.repeat(+r.rating) : ''].filter(Boolean).join(' ｜ ');
    const site = platformSite(r.platform);
    if (!compact && (r.confirmation || r.platform || r.room || r.price)) extra = `<div class="s">${r.confirmation ? '确认号 <b>' + esc(r.confirmation) + '</b> ' : ''}${r.platform ? (site ? `· <a href="${site}" target="_blank" rel="noopener">${esc(r.platform)} ↗</a> ` : '· ' + esc(r.platform) + ' ') : ''}${r.room ? '· ' + esc(r.room) + ' ' : ''}${r.price ? '· ' + esc(r.price) : ''}</div>`;
    n = r.note; fly = hasXY(r) ? `data-lat="${r.lat}" data-lng="${r.lng}"` : '';
  } else if (type === 'flights') {
    const a = getAirport(r.from), b = getAirport(r.to), km = a && b ? haversine(a, b) : 0;
    t = `<span class="dot" style="background:var(--flight)"></span><span class="nm">${esc(r.flightNo || '航班')} · ${esc(r.from)} → ${esc(r.to)}</span>`;
    s = [airlineName(r.airline, r.flightNo), r.date, a && b ? `${cityOf(a)} → ${cityOf(b)}` : '', km ? fmtNum(km) + ' km' : ''].filter(Boolean).map(esc).join(' ｜ ');
    const site = airlineSite(r);
    if (!compact && (r.pnr || r.seat || site)) extra = `<div class="s">${r.pnr ? 'PNR <b>' + esc(r.pnr) + '</b> ' : ''}${r.seat ? '· ' + esc(r.seat) + ' ' : ''}${site ? `· <a href="${site}" target="_blank" rel="noopener">航司官网 ↗</a>` : ''}</div>`;
    if (!a || !b) extra += `<div class="warn-text">有机场三字码没有识别出来，${aiReady() ? '编辑后保存会请 AI 补全' : '请检查拼写'}</div>`;
    n = r.note; fly = b ? `data-lat="${b.lat}" data-lng="${b.lng}" data-z="4"` : '';
  } else if (type === 'journal') {
    const p = r.placeId ? findRec('places', r.placeId) : null;
    t = `<span class="nm">${esc(r.title || '无标题')}</span>`;
    s = [esc(r.date), p ? '📍 ' + esc(p.name) : ''].filter(Boolean).join(' ｜ ');
    n = compact ? (r.body || '').slice(0, 80) : r.body; fly = p && hasXY(p) ? `data-lat="${p.lat}" data-lng="${p.lng}"` : '';
  }
  return `<div class="item" data-act="fly" ${fly}><div class="t">${t}</div>${s ? `<div class="s">${s}</div>` : ''}${extra}
    ${n && !compact ? `<div class="n">${esc(n)}</div>` : ''}
    ${compact ? '' : `<div class="acts"><button class="btn sm" data-act="edit" data-type="${type}" data-id="${esc(r.id)}">编辑</button>
      ${type === 'places' ? `<button class="btn sm" data-act="add-journal" data-id="${esc(r.id)}">写日记</button>` : ''}
      <button class="btn sm danger" data-act="del" data-type="${type}" data-id="${esc(r.id)}">删除</button></div>`}</div>`;
}
function viewList(type) {
  const T = TYPES[type], items = listItems(type);
  const hints = { places: '记录去过的城市、景点、国家公园……', hotels: '住过的酒店会以蓝色方块显示在地图上', flights: '航线会画成大圆弧线，并统计飞行里程', journal: '为旅途写几句话，可以关联到某个足迹' };
  let extra = '';
  if (type === 'flights' && db.flights.length) extra = `<p class="lead">共 ${db.flights.length} 段航班，约 <span class="num">${fmtNum(computeStats().km)}</span> 公里</p>`;
  if (type === 'hotels' && db.hotels.length) extra = `<p class="lead">共 ${db.hotels.length} 家酒店，${computeStats().nights} 晚</p>`;
  return `<div class="view-head"><h2>${T.label}</h2><div class="row">
      ${type === 'flights' || type === 'hotels' ? `<button class="btn sm" data-act="tab" data-tab="import">用预订号导入</button>` : ''}
      <button class="btn primary sm" data-act="add" data-type="${type}">＋ 添加</button></div></div>${extra}
    <input class="search" id="search-${type}" data-filter="${type}" placeholder="搜索${T.label}…" value="${esc(filters[type])}">
    <div id="list-${type}">${listBody(type, items, hints[type])}</div>`;
}
function listBody(type, items, hint) {
  if (!items.length) return `<div class="empty"><div class="big">·</div>${filters[type] ? '没有匹配的记录' : '还没有记录<br><span class="small">' + (hint || '') + '</span>'}</div>`;
  if (type === 'journal') return items.map(r => itemHTML(type, r)).join('');
  const key = { places: 'dateFrom', hotels: 'checkIn', flights: 'date' }[type];
  let html = '', last = null;
  items.forEach(r => { const y = (r[key] || '').slice(0, 4) || '未注明日期'; if (y !== last) { html += `<div class="group-title">${esc(tr(y))}</div>`; last = y; } html += itemHTML(type, r); });
  return html;
}
function viewPlans() {
  const open = db.plans.filter(p => !p.done), done = db.plans.filter(p => p.done), total = db.plans.length;
  const groups = {};
  open.forEach(p => { const y = planYear(p); const k = y ? String(y) : (p.whenType === 'age' ? '按年龄（未设置出生年份）' : '有生之年'); (groups[k] ||= []).push(p); });
  const keys = Object.keys(groups).sort((a, b) => (isNaN(a) ? 1e9 : +a) - (isNaN(b) ? 1e9 : +b));
  const pri = { 3: '非常想去', 2: '想去', 1: '有机会再说' };
  const card = p => `<div class="item ${p.done ? 'done' : ''}" data-act="fly" ${hasXY(p) ? `data-lat="${p.lat}" data-lng="${p.lng}"` : ''}>
      <div class="t"><span class="dot" style="background:var(--plan)"></span><span class="nm">${esc(p.name)}</span>${ccTag(recCC(p))} ${p.done ? '<span class="badge">已实现 ' + esc(p.doneDate || '') + '</span>' : `<span class="badge warn">${pri[p.priority] || '想去'}</span>`}</div>
      <div class="s">${whenLabel(p)}${p.who ? ' ｜ 和 ' + esc(p.who) : ''}${p.budget ? ' ｜ ' + esc(p.budget) : ''}</div>
      ${p.note ? `<div class="n">${esc(p.note)}</div>` : ''}
      <div class="acts">${p.done ? '' : `<button class="btn sm primary" data-act="plan-done" data-id="${esc(p.id)}">去过了</button>`}
        <button class="btn sm" data-act="edit" data-type="plans" data-id="${esc(p.id)}">编辑</button>
        <button class="btn sm danger" data-act="del" data-type="plans" data-id="${esc(p.id)}">删除</button></div></div>`;
  return `<div class="view-head"><h2>人生旅行清单</h2><button class="btn primary sm" data-act="add" data-type="plans">＋ 想去</button></div>
    <p class="lead">不必有具体日期：可以是「有生之年」「2028 年」或「40 岁之前」。实现后点「去过了」，会自动变成一条足迹。</p>
    ${total ? `<div class="progress"><div style="width:${done.length / total * 100}%"></div></div><p class="muted small">已实现 ${done.length} / ${total}</p>` : ''}
    ${!db.settings.birthYear && open.some(p => p.whenType === 'age') ? `<div class="notice"><span>填写出生年份后，「某个年龄之前」会自动换算成年份。</span><button class="btn sm" data-act="tab" data-tab="settings">去设置</button></div>` : ''}
    ${open.length ? keys.map(k => `<div class="group-title">${esc(tr(k))}</div>${groups[k].sort((a, b) => (b.priority || 2) - (a.priority || 2)).map(card).join('')}`).join('')
      : `<div class="empty"><div class="big">☆</div>还没有计划<br><span class="small">写下第一个想去的地方，或者去「灵感」里逛逛</span><br><br><button class="btn" data-act="tab" data-tab="inspire">找灵感</button></div>`}
    ${done.length ? `<div class="group-title" style="cursor:pointer" data-act="toggle-done">${showDonePlans ? '▾' : '▸'} 已实现（${done.length}）</div>${showDonePlans ? done.map(card).join('') : ''}` : ''}`;
}
let inspList = [];
function viewInspire() {
  const month = new Date().getMonth() + 1;
  const tc = {}; INSP.forEach(i => i.tags.forEach(t => { tc[t] = (tc[t] || 0) + 1; }));
  const tags = Object.keys(tc).sort((a, b) => tc[b] - tc[a]).slice(0, 12);
  const planned = new Set(db.plans.map(p => p.name));
  let list = INSP.map(i => ({ ...inspL(i), visited: isVisitedNear(i.lat, i.lng), planned: planned.has(i.name) || planned.has(inspL(i).name) }));
  if (inspFilter.tag) list = list.filter(i => i.tags.includes(inspFilter.tag));
  if (inspFilter.season) list = list.filter(i => i.months.includes(month));
  if (inspFilter.unvisited) list = list.filter(i => !i.visited);
  list.sort((a, b) => (b.img ? 1 : 0) - (a.img ? 1 : 0));
  inspList = list;
  const card = (i, idx, src) => `<div class="insp">
      <div class="ph" data-act="${i.img ? 'lock-open' : 'fly'}" ${i.img ? `data-spot="${SPOTS.findIndex(s => s.img === i.img)}"` : `data-lat="${i.lat}" data-lng="${i.lng}" data-z="5"`}>
        ${i.img ? `<img src="${imgSrc(i.img, true)}" alt="${esc(i.where || i.name)}" loading="lazy">` : `<div class="noimg">${esc(i.name.slice(0, 4))}</div>`}
        ${i.visited ? '<span class="badge">去过</span>' : i.planned ? '<span class="badge warn">在清单里</span>' : (i.months || []).includes(month) ? '<span class="badge">本月正好</span>' : ''}</div>
      <div class="bd"><div class="t">${esc(i.name)}<small>${esc(i.country)}</small></div><p>${esc(i.desc)}</p>
        <div class="acts"><button class="btn sm" data-act="fly" data-lat="${i.lat ?? ''}" data-lng="${i.lng ?? ''}" data-z="5">地图</button>
        ${i.planned ? '' : `<button class="btn sm primary" data-act="insp-add" data-src="${src}" data-i="${idx}">想去</button>`}</div></div></div>`;
  return `<h2>旅行灵感</h2>
    <div class="card" style="margin-top:12px"><h3>请 AI 推荐</h3>
      <p class="muted small">根据你去过的地方和清单，推荐还没去过、你可能会喜欢的目的地。</p>
      <textarea id="aiWish" rows="2" placeholder="可选：说说想法，如「明年春节 7 天，预算 1 万，想看海」"></textarea>
      <div class="row" style="margin-top:8px"><button class="btn primary" data-act="ai-inspire">AI 推荐</button><button class="btn" data-act="bridge" data-target="inspire">用其他 AI</button></div>
      ${aiSuggestions.length ? `<div class="insp-grid" style="margin-top:12px">${aiSuggestions.map((i, idx) => card(i, idx, 'ai')).join('')}</div>` : ''}</div>
    <div class="row" style="margin:14px 0 8px">
      <button class="chip ${inspFilter.season ? 'on' : ''}" data-act="insp-season">适合 ${month} 月</button>
      <button class="chip ${inspFilter.unvisited ? 'on' : ''}" data-act="insp-unvisited">只看没去过</button>
      <button class="chip" data-act="insp-random">随机一个</button></div>
    <div class="chips" style="margin-bottom:12px">${tags.map(t => `<button class="chip ${inspFilter.tag === t ? 'on' : ''}" data-act="insp-tag" data-tag="${esc(t)}">${esc(tagL(t))}</button>`).join('')}</div>
    <div class="insp-grid">${list.map((i, idx) => card(i, idx, 'builtin')).join('') || '<div class="empty">没有符合条件的目的地，换个筛选试试</div>'}</div>`;
}
function viewFriends() {
  const me = publicSummary();
  const mySet = new Set(me.countries);
  const people = [{ id: '__me', name: me.name, color: db.settings.color || cssVar('--accent'), data: me, me: true }, ...db.friends]
    .sort((a, b) => (b.data?.countries?.length || 0) - (a.data?.countries?.length || 0));
  const allC = new Set(people.flatMap(p => p.data?.countries || []));
  const st = SYNC.status(), gl = SYNC.gistLink();
  const row = (p, i) => {
    const d = p.data || {}, common = (d.countries || []).filter(c => mySet.has(c)).length;
    return `<div class="person"><span class="avatar" style="background:${esc(p.color || 'var(--accent-soft)')}">${esc((p.name || '?').slice(0, 1))}</span>
      <div class="who"><span class="rank">#${i + 1}</span> ${esc(p.name || TL('旅友', 'Friend'))} ${p.me ? `<small>${TL('（你）', '(you)')}</small>` : ''}
        <div class="meta"><span class="num">${(d.countries || []).length}</span> 国 · <span class="num">${d.provs || 0}</span> ${TL('省', 'regions')} · <span class="num">${d.cities || 0}</span> 城 · <span class="num">${fmtNum(d.km || 0)}</span> 公里${!p.me && mySet.size ? ` · 共同去过 ${common} 国` : ''}${!p.me && d.at ? ` · ${TL('更新于', 'updated')} ${esc(d.at)}` : ''}</div>
        <div class="chips" style="margin-top:4px">${(d.countries || []).slice(0, 10).map(c => `<span class="chip" style="font-size:11px;padding:1px 7px">${esc(regionName(c))}</span>`).join('')}${(d.countries || []).length > 10 ? `<span class="muted small">等</span>` : ''}</div></div>
      <div class="col">${p.me ? '' : `<button class="btn sm ${shownPeople.has(p.id) ? 'primary' : ''}" data-act="people-toggle" data-id="${esc(p.id)}">${shownPeople.has(p.id) ? '隐藏' : '看地图'}</button>
        <button class="btn sm ghost danger" data-act="friend-rm" data-id="${esc(p.id)}" aria-label="${TL('移除', 'Remove')}">✕</button>`}</div></div>`;
  };
  return `<div class="view-head"><h2>旅友墙</h2>${db.friends.length ? `<button class="btn sm" data-act="people-all">${shownPeople.size ? '隐藏所有人' : '在地图上显示所有人'}</button>` : ''}</div>
    <p class="lead">${TL('把你的足迹摘要分享给朋友，朋友打开链接就能把你加到他的旅友墙；他把他的链接发给你，你也能看到他的足迹。', 'Share your travel summary with friends: opening your link adds you to their wall, and their link adds them to yours.')}</p>
    <div class="card"><h3>${TL('分享我的足迹', 'Share my travels')}</h3>
      <div class="grid2"><div><label for="sNick">${TL('昵称', 'Nickname')}</label><input id="sNick" maxlength="24" value="${esc(db.settings.nickname || '')}" placeholder="${TL('朋友看到的名字', 'Name your friends will see')}"></div>
        <div><label for="sColor">${TL('颜色', 'Colour')}</label><input id="sColor" type="color" value="${esc(db.settings.color || '#0b7a86')}" style="height:34px;padding:2px"></div></div>
      <p class="muted small" style="margin:8px 0">${TL('只分享：去过的国家和省份、足迹地点名称、大致坐标和年份，以及统计数字。酒店、航班、预订号、会员信息、备注和日记都不会分享。', 'Only shared: countries and provinces visited, place names, rough coordinates and years, and totals. Hotels, flights, booking numbers, memberships, notes and journals are never shared.')}</p>
      <div class="row"><button class="btn primary" data-act="share-link">${TL('复制分享链接', 'Copy share link')}</button>
        ${st.hasToken ? `<button class="btn" data-act="share-gist">${gl ? TL('更新公开摘要', 'Update public summary') : TL('发布可自动更新的链接', 'Publish an auto-updating link')}</button>` : ''}
        ${gl ? `<button class="btn" data-act="share-gist-copy">${TL('复制自动更新链接', 'Copy auto-updating link')}</button><button class="btn ghost danger" data-act="share-gist-rm">${TL('停止公开', 'Unpublish')}</button>` : ''}</div>
      <p class="muted small" style="margin:8px 0 0">${st.hasToken ? TL('「自动更新链接」把摘要放在你 GitHub 账号下的一个 Gist 里，你的足迹变了，朋友那边会自动更新。', 'The auto-updating link keeps the summary in a gist on your GitHub account, so friends see your latest travels.') : TL('分享链接是当前足迹的快照；在「设置 → 云同步」连接 GitHub 后，还可以生成自动更新的链接。', 'The share link is a snapshot. Connect GitHub in Settings → Cloud sync to get an auto-updating link.')}</p></div>
    <div class="card"><h3>${TL('添加旅友', 'Add a friend')}</h3>
      <div class="row"><input id="friendLink" placeholder="${TL('粘贴朋友发给你的链接', 'Paste the link a friend sent you')}" style="flex:1;min-width:0"><button class="btn" data-act="friend-add">${TL('添加', 'Add')}</button></div>
      ${db.friends.some(f => f.src?.startsWith('gist:')) ? `<div class="row" style="margin-top:8px"><button class="btn sm" data-act="friend-refresh">${TL('刷新旅友的最新足迹', 'Refresh friends')}</button></div>` : ''}</div>
    <p class="muted small">${people.length} 位旅友一共去过 <b class="num">${allC.size}</b> 个国家和地区</p>
    <div class="card">${people.map(row).join('')}</div>
    ${db.friends.length ? '' : `<div class="empty"><div class="big">◎</div>${TL('还没有旅友', 'No friends yet')}<br><span class="small">${TL('复制上面的链接发给朋友，请他也把他的链接发给你', 'Send your link to a friend and ask for theirs')}</span></div>`}`;
}
function viewImport() {
  const airlineOpts = Object.keys(AIRLINES).map(c => `<option value="${c}">${c} ${esc(airlineName(c))}</option>`).join('');
  return `<h2>导入</h2>
    <div class="card" style="margin-top:12px"><h3>邮件 / PDF / 截图识别</h3>
      <p class="muted small">打开机票或酒店的确认邮件，选择「下载邮件」（Gmail：⋮ → 下载邮件；Outlook：另存为 .eml）拖进来，可一次多封。电子行程单、酒店确认单等 PDF 和订单截图也可以直接拖进来；会员页截图会同时识别出会员信息。也可以复制文字粘贴到下面。</p>
      <div class="drop" data-drop="import">把 .eml / .txt / .html / PDF / 截图拖到这里，或 <label class="link">选择文件<input type="file" data-files="import" multiple hidden accept=".eml,.txt,.html,.htm,.mht,.pdf,application/pdf,image/png,image/jpeg,image/webp,image/gif"></label></div>
      ${fileChips('import')}
      <textarea id="pasteText" rows="6" placeholder="粘贴邮件 / 短信 / 订单文字……&#10;也可以直接描述：2019 年国庆去了东京和大阪，在大阪住了 3 晚瑞吉（需要 AI 识别）">${esc(pasteDraft)}</textarea>
      <div class="row" style="margin-top:8px"><button class="btn" data-act="parse-rule">规则识别（离线）</button>${aiButtons('parse-ai', 'import')}</div>
      <p class="muted small" style="margin:8px 0 0">${aiReady() ? TL(`「AI 识别」使用你在设置里配置的 ${esc(AIX.label())}，费用由该服务商按你的 API Key 计费。`, `"Recognize with AI" uses ${esc(AIX.label())} from Settings, billed to your own API key.`) : TL('「AI 识别」需要先在<a href="#" data-act="tab" data-tab="settings">设置</a>里填写 AI 服务商和 API Key。', '"Recognize with AI" needs an AI provider and API key in <a href="#" data-act="tab" data-tab="settings">Settings</a>.')}「用其他 AI」会生成提示词，复制给 GPT、豆包、DeepSeek 等，再把回答粘贴回来。</p></div>
    <div id="candidates"></div>
    <div class="card"><h3>航空公司预订号</h3>
      <p class="muted small">预订号（PNR）只能在航司系统里查询，这个页面没法直接读取。这里记下预订号和航班，并给出航司官网入口；填了航班号可以请 AI 补全航线（请核对）。</p>
      <div class="grid2">
        <div><label for="qfAirline">航空公司</label><select id="qfAirline"><option value="">选择或留空</option>${airlineOpts}</select></div>
        <div><label for="qfPnr">预订编号 PNR</label><input id="qfPnr" placeholder="6 位字母数字" style="text-transform:uppercase"></div>
        <div><label for="qfNo">航班号</label><input id="qfNo" placeholder="如 CA981" style="text-transform:uppercase"></div>
        <div><label for="qfDate">日期</label><input id="qfDate" type="date"></div>
        <div><label for="qfFrom">出发（三字码）</label><input id="qfFrom" list="dl-airports" placeholder="PEK" style="text-transform:uppercase"></div>
        <div><label for="qfTo">到达（三字码）</label><input id="qfTo" list="dl-airports" placeholder="JFK" style="text-transform:uppercase"></div></div>
      <label class="inline small" style="margin-top:8px"><input type="checkbox" id="qfAddPlace" checked> 同时把目的地城市加入足迹</label>
      <div class="row" style="margin-top:8px"><button class="btn primary" data-act="qf-save">保存航班</button>
        <button class="btn" data-act="qf-ai" ${aiReady() ? '' : 'disabled'}>AI 补全航线</button>
        <a class="btn" id="qfSite" href="#" target="_blank" rel="noopener" hidden>航司官网 ↗</a></div></div>
    <div class="card"><h3>酒店确认号</h3>
      <p class="muted small">确认号同样需要去酒店集团或预订平台查看。填上酒店名称和城市，会自动定位到地图。</p>
      <div class="grid2">
        <div style="grid-column:1/-1"><label for="qhName">酒店名称</label><input id="qhName" placeholder="如：上海外滩华尔道夫"></div>
        <div><label for="qhCity">城市</label><input id="qhCity"></div>
        <div><label for="qhConf">确认号 / 订单号</label><input id="qhConf"></div>
        <div><label for="qhIn">入住</label><input id="qhIn" type="date"></div>
        <div><label for="qhOut">退房</label><input id="qhOut" type="date"></div>
        <div style="grid-column:1/-1"><label for="qhPlat">预订渠道</label><input id="qhPlat" list="dl-platforms" placeholder="携程 / Booking.com / 万豪 Marriott …"></div></div>
      <div class="row" style="margin-top:8px"><button class="btn primary" data-act="qh-save">保存酒店</button><a class="btn" id="qhSite" href="#" target="_blank" rel="noopener" hidden>官网 ↗</a></div></div>
    <div class="card"><h3>批量补录足迹</h3>
      <p class="muted small">每行一个地点，后面可以加日期或年份，例如 <code>东京 2019-10</code>、<code>巴黎 2023</code>、<code>大理</code>。</p>
      <textarea id="bulkText" rows="5" placeholder="东京 2019-10&#10;巴黎 2023&#10;大理"></textarea>
      <div class="row" style="margin-top:8px"><button class="btn primary" data-act="bulk-add">定位并添加</button><span id="bulkStatus" class="muted small"></span></div></div>`;
}
let aiModelList = [];
function aiSettingsCard() {
  const c = AIX.cfg(), P = AIX.PROVIDERS[c.provider], ready = AIX.ready();
  const opt = Object.entries(AIX.PROVIDERS).map(([k, p]) => `<option value="${k}" ${k === c.provider ? 'selected' : ''}>${esc(AIX.pname(p))}</option>`).join('');
  const ph = (v, d) => `value="${esc(v || '')}" placeholder="${esc(d || '')}"`;
  return `<div class="card" id="aiCard"><h3>${TL('AI 助手', 'AI assistant')}</h3>
    <p class="small">${ready ? `<span class="ok-dot"></span>${TL('已启用：', 'On: ')}<b>${esc(AIX.label())}</b>${AIX.visionOK() ? TL(' · 可识别图片', ' · reads images') : ''}` : TL('用你自己的 API Key 接入 AI，用来识别邮件 / PDF / 截图、查找地点、补全航线、整理会籍福利、推荐目的地。不配置也能用：识别时选「用其他 AI」复制粘贴即可。', 'Connect an AI with your own API key to read emails / PDFs / screenshots, find places, fill in routes, list perks and suggest trips. Without one, use "Use another AI" to copy and paste instead.')}</p>
    <div class="grid2">
      <div style="grid-column:1/-1"><label for="aiProv">${TL('服务商', 'Provider')}</label><select id="aiProv"><option value="">${TL('不使用', 'None')}</option>${opt}</select></div>
      ${P ? `
      ${P.noKey ? '' : `<div style="grid-column:1/-1"><label for="aiKey">API Key ${P.keyUrl ? `· <a href="${P.keyUrl}" target="_blank" rel="noopener">${TL('获取', 'get one')} ↗</a>` : ''}</label><input id="aiKey" type="password" autocomplete="off" spellcheck="false" value="${esc(AIX.key())}" placeholder="${P.sdk ? 'sk-ant-…' : 'sk-…'}"></div>`}
      <div><label for="aiModel">${TL('模型', 'Model')}</label><input id="aiModel" list="dl-models" ${ph(c.model, P.model || (P.modelHint ? (isEN() ? P.modelHint.en : P.modelHint.zh) : ''))}></div>
      <div><label for="aiQuick">${TL('快速模型（可选）', 'Fast model (optional)')}</label><input id="aiQuick" list="dl-models" ${ph(c.quickModel, TL('同上', 'same as above'))}></div>
      <div><label for="aiVisionM">${TL('图片用模型（可选）', 'Model for images (optional)')}</label><input id="aiVisionM" list="dl-models" ${ph(c.visionModel, P.visionModel || TL('同上', 'same as above'))}></div>
      <div><label>&nbsp;</label><label class="inline small"><input type="checkbox" id="aiVisionOn" ${AIX.visionOK() ? 'checked' : ''}> ${TL('能识别图片 / 截图', 'Can read images')}</label></div>
      <details style="grid-column:1/-1" ${c.base || c.proxy ? 'open' : ''}><summary class="small">${TL('高级：接口地址、CORS 代理', 'Advanced: API URL, CORS proxy')}</summary>
        <div class="grid2" style="margin-top:6px">
          <div style="grid-column:1/-1"><label for="aiBase">${TL('接口地址', 'API base URL')}</label><input id="aiBase" ${ph(c.base, P.base)}></div>
          <div style="grid-column:1/-1"><label for="aiProxy">${TL('CORS 代理（可选）', 'CORS proxy (optional)')}</label><input id="aiProxy" ${ph(c.proxy, 'https://your-proxy.workers.dev')}></div></div>
        <p class="muted small" style="margin:6px 0 0">${TL('有些服务商不允许网页直接调用（浏览器会报跨域错误）。可以用仓库里的 worker/ai-proxy.js 免费部署一个 Cloudflare Worker 代理，再把地址填在这里。', 'Some providers block calls from web pages (CORS). Deploy worker/ai-proxy.js from the repo as a free Cloudflare Worker and enter its URL here.')}</p></details>` : ''}
    </div>
    ${P ? `<div class="row" style="margin-top:10px"><button class="btn primary" data-act="ai-save">${TL('保存', 'Save')}</button><button class="btn" data-act="ai-test">${TL('测试连接', 'Test')}</button><button class="btn" data-act="ai-models">${TL('获取模型列表', 'List models')}</button></div>` : ''}
    ${P?.sdk ? `<p class="muted small" style="margin:8px 0 0">${TL('Claude 通过 Anthropic 官方 SDK 直接从浏览器调用。Claude API 只在受支持的国家和地区提供；在不支持的地区请选择其他服务商。', 'Claude is called from the browser with the official Anthropic SDK. The Claude API is only offered in supported countries and regions; elsewhere, choose another provider.')}</p>` : ''}
    <p class="muted small" style="margin:8px 0 0">${TL('API Key 只保存在这个浏览器里，不会写进备份或云同步，只发送给你选的服务商（或你填写的代理）。在公用电脑上用完请点「清除 Key」。', 'API keys stay in this browser only: never in backups or cloud sync, and sent only to the provider you chose (or your proxy). On a shared computer, clear them when you are done.')}
      ${Object.keys(c.keys || {}).some(k => c.keys[k]) ? `<a href="#" data-act="ai-clear">${TL('清除 Key', 'Clear keys')}</a>` : ''}</p></div>`;
}
function syncSettingsCard() {
  const st = SYNC.status();
  if (st.enabled) return `<div class="card"><h3>${TL('云同步', 'Cloud sync')}</h3>
    <p class="small" style="margin:0 0 8px">${st.state === 'error' ? `<span class="warn-text">${esc(st.lastError)}</span>` : `<span class="ok-dot"></span>${TL('已连接 GitHub Gist', 'Connected to GitHub Gist')}${st.lastSync ? TL(` · 上次同步 ${new Date(st.lastSync).toLocaleString(LOC())}`, ` · last synced ${new Date(st.lastSync).toLocaleString(LOC())}`) : ''}`}
      ${st.hasPass ? `<br><span class="muted">${TL('已加密：GitHub 上只保存密文', 'Encrypted: GitHub only stores ciphertext')}</span>` : `<br><span class="warn-text">${TL('未加密：知道 Gist 链接的人能看到你的记录，建议设置同步密码', 'Not encrypted: anyone with the gist link can read it. Consider setting a sync password')}</span>`}</p>
    <p class="muted small">${TL('换设备时，在新设备上填入同一个 GitHub 令牌（和同步密码）即可自动接上。', 'On another device, enter the same GitHub token (and sync password) to pick up your records.')}</p>
    <div class="row"><button class="btn primary" data-act="sync-now">${TL('立即同步', 'Sync now')}</button>
      <a class="btn" href="https://gist.github.com/${esc(st.gistId)}" target="_blank" rel="noopener">${TL('查看 Gist', 'View gist')} ↗</a>
      <button class="btn" data-act="sync-pass">${st.hasPass ? TL('修改同步密码', 'Change password') : TL('设置同步密码', 'Set password')}</button>
      <button class="btn danger" data-act="sync-off">${TL('断开', 'Disconnect')}</button></div></div>`;
  return `<div class="card"><h3>${TL('云同步（可选）', 'Cloud sync (optional)')}</h3>
    <p class="small">${TL('记录默认只保存在这个浏览器。想在手机和电脑之间同步，可以连接你自己的 GitHub 账号：记录会保存在你账号下的一个不公开的 Gist 里，每次改动后自动合并。', 'Records are saved in this browser by default. To sync between phone and computer, connect your own GitHub account: records are kept in an unlisted gist on your account and merged after every change.')}</p>
    <ol class="small" style="margin:0 0 8px;padding-left:18px">
      <li>${TL('打开', 'Open')} <a href="https://github.com/settings/tokens/new?scopes=gist&description=Journey%20Atlas" target="_blank" rel="noopener">${TL('GitHub → 新建令牌', 'GitHub → new token')} ↗</a>${TL('，只勾选 gist 权限，生成后复制。', ', tick only the "gist" scope, generate and copy it.')}</li>
      <li>${TL('粘贴到下面，建议再设一个同步密码（加密后 GitHub 上只有密文；忘记密码就无法解密）。', 'Paste it below. A sync password is recommended (GitHub then only stores ciphertext; a forgotten password cannot be recovered).')}</li></ol>
    <div class="grid2"><div><label for="syncToken">${TL('GitHub 令牌', 'GitHub token')}</label><input id="syncToken" type="password" autocomplete="off" spellcheck="false" placeholder="ghp_… / github_pat_…"></div>
      <div><label for="syncPass">${TL('同步密码（可选）', 'Sync password (optional)')}</label><input id="syncPass" type="password" autocomplete="new-password"></div></div>
    <div class="row" style="margin-top:8px"><button class="btn primary" data-act="sync-connect">${TL('连接并同步', 'Connect & sync')}</button></div></div>`;
}
function mapSettingsCard() {
  return `<div class="card"><h3>${TL('地图', 'Map')}</h3>
    <div class="grid2"><div style="grid-column:1/-1"><label for="baseSel2">${TL('底图', 'Base map')}</label><select id="baseSel2" data-basemap>${GEO.options().map(([k, l]) => `<option value="${k}" ${k === GEO.key() ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div></div>
    <p class="muted small" style="margin:8px 0 0">${TL('在中国大陆建议用高德地图，海外用 Esri 浅色或街道地图；离线矢量不需要网络。底图加载失败时会自动临时换成能用的底图。点击地图上的国家、省份或城市（先放大）可以直接标记去过；去过的省份和中国的地级市会在地图上着色。', 'In mainland China use AutoNavi; elsewhere Esri Light or Streets; the vector map works offline. If a base map fails to load, another one is used automatically. Click a country, province or city on the map (zoom in first) to mark it visited; visited provinces and Chinese prefecture-level cities are shaded.')}</p></div>`;
}
function viewSettings() {
  const s = db.settings;
  const counts = COLLECTIONS.map(k => `${TYPES[k].label} ${db[k].length}`).join(' · ');
  let lockOn = true; try { lockOn = localStorage.getItem('wanderlog.lock') !== 'off'; } catch { /* 默认开启 */ }
  return `<div class="view-head"><h2>设置</h2></div>
    ${syncSettingsCard()}
    ${aiSettingsCard()}
    ${mapSettingsCard()}
    <div class="card"><h3>语言 / Language</h3>
      <div class="grid2"><div><label for="langSel">界面语言 / Interface language</label><select id="langSel"><option value="zh" ${!isEN() ? 'selected' : ''}>中文</option><option value="en" ${isEN() ? 'selected' : ''}>English</option></select></div></div>
      <p class="muted small" style="margin:8px 0 0">切换后界面、内置资料和 AI 回答都会使用所选语言；你已经填写的记录保持原样。</p></div>
    <div class="card"><h3>个人</h3>
      <div class="grid2"><div><label for="sBirth">出生年份（用于「某个年龄之前」）</label><input id="sBirth" type="number" min="1900" max="2100" value="${esc(s.birthYear)}" placeholder="如 1995"></div></div>
      <div class="row" style="margin-top:8px"><button class="btn" data-act="save-birth">保存</button></div>
      <div class="switch" style="margin-top:14px"><span>打开页面时显示锁屏封面</span><input type="checkbox" id="lockToggle" ${lockOn ? 'checked' : ''} aria-label="显示锁屏封面"></div></div>
    <div class="card"><h3>备份与恢复</h3>
      <p class="small">当前数据：${counts}<br>上次导出：${s.lastBackup ? new Date(s.lastBackup).toLocaleString(LOC()) : '从未'}${!SYNC.enabled() && s.lastBackup && changesSinceBackup() ? `（之后又有 ${changesSinceBackup()} 处改动）` : ''}</p>
      <p class="muted small">${TL('导出的 .json 文件可以存到 iCloud 云盘、OneDrive、坚果云等网盘；恢复时点「导入备份」，同样可以直接从网盘里选文件。iPhone / iPad 导出时选「存储到“文件”」。', 'Save the exported .json file to iCloud Drive, OneDrive, Dropbox or another drive; to restore, tap "Import backup" and pick it from there. On iPhone / iPad choose "Save to Files".')}</p>
      <div class="row"><button class="btn primary" data-act="export">导出备份</button>
        <label class="btn">导入备份<input type="file" id="bkFile" accept=".json,application/json" hidden></label></div>
      <div class="row small" style="margin-top:8px">导入方式：
        <label class="inline"><input type="radio" name="bkMode" value="merge" checked> 合并</label>
        <label class="inline"><input type="radio" name="bkMode" value="replace"> 覆盖全部</label></div></div>
    <div class="card"><h3>其他</h3><div class="row"><button class="btn" data-act="sample">加载示例数据</button><button class="btn danger" data-act="wipe">清空我的全部数据</button></div></div>
    <div class="card"><h3>${TL('数据与图片来源', 'Data & photo credits')}</h3>
      <p class="muted small">${TL('国界和省级边界：Natural Earth（公有领域）；中国地级市边界：阿里云 DataV.GeoAtlas；地点搜索：OpenStreetMap Nominatim / Photon（© OpenStreetMap 贡献者，ODbL）；底图版权见地图右下角。', 'Country and province boundaries: Natural Earth (public domain); Chinese city boundaries: Alibaba Cloud DataV.GeoAtlas; place search: OpenStreetMap Nominatim / Photon (© OpenStreetMap contributors, ODbL); base-map credits are shown at the bottom right of the map.')}</p>
      <p class="muted small">目的地照片来自 Wikimedia Commons，按各自的许可协议使用：</p>
      <div class="small" style="display:grid;gap:3px">${SPOTS.map(sp => { const c = PHOTO_CREDITS[sp.img]; return c ? `<div>${esc(inspL(sp).where)}：<a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(c[0])}" target="_blank" rel="noopener">${esc(c[1] || '作者')}</a> · ${esc(c[2])}</div>` : ''; }).join('')}</div></div>`;
}
function viewHelpEN() {
  const status = SYNC.enabled()
    ? '<b>Cloud sync is on</b>: your records are saved in this browser and merged with a gist on your own GitHub account, so other devices connected to the same account stay up to date.'
    : '<b>Your records are saved only in this browser.</b> Clearing browser data, private browsing, or switching browsers or devices will lose them — turn on cloud sync or export a backup regularly in Settings.';
  const go = (tab, label) => `<button class="btn sm" data-act="tab" data-tab="${tab}">${label}</button>`;
  return `<div class="help"><div class="view-head"><h2>Help</h2>${go('overview', 'Back')}</div>
    <div class="notice" style="display:block">${status}</div>
    <div class="card"><h3>1 · Record places you've been</h3><ol>
      <li>On "Places", tap "＋ Add", type a name and tap "Search" (OpenStreetMap, no key needed), then choose a result — or use "Pick on map". City, province and country are filled in automatically.</li>
      <li>Faster: click the map. Zoomed out you pick a country; zoom in to pick a province or state, and further to pick a city. Right-click (long-press on phones) to add a precise point.</li>
      <li>"Import → Add many places at once": one place per line, e.g. <code>Tokyo 2019-10</code>.</li>
      <li>Visited countries, provinces / states and (in China) prefecture-level cities are shaded; "Overview" lists them country by country.</li></ol></div>
    <div class="card"><h3>2 · Import flight and hotel bookings</h3><ol>
      <li>Email: download the confirmation as .eml (Gmail: ⋮ → Download message) and drop it on "Import". PDFs and screenshots work too; screenshots can be pasted with Ctrl+V.</li>
      <li>Choose how to recognise them:<br>· <b>Rule-based</b>: free and offline, good for standard emails and PDFs;<br>· <b>Recognize with AI</b>: uses the AI you set up in Settings (Claude, DeepSeek, Qwen, Kimi, GLM, Doubao, OpenAI, Gemini…), billed to your own API key;<br>· <b>Use another AI</b>: copy the prompt to any chat AI (upload screenshots / PDFs with it), then paste the reply back.</li>
      <li>Results are listed first; check them and tap "Import selected".</li></ol></div>
    <div class="card"><h3>3 · Memberships & tiers</h3><ol>
      <li>Screenshot the membership page in an airline or hotel app and drop it on "Cards", or enter it manually.</li>
      <li>To update later, take another screenshot: the card is matched by member number and updated, with a history of changes.</li>
      <li>You'll get a reminder when a tier or points expire within 60 days.</li></ol></div>
    <div class="card"><h3>4 · Bucket list & ideas</h3><ol>
      <li>On "Bucket", add places you want to go — an open date, a year, or "before age 40".</li>
      <li>When it happens, tap "Been there" and it becomes a visited place.</li>
      <li>"Ideas" lets you browse destinations by season and theme, or ask AI for suggestions.</li></ol></div>
    <div class="card"><h3>5 · Friends wall</h3><p style="margin:0">On "Friends", copy your share link and send it to a friend; opening it adds you to their wall (and theirs to yours). Only countries, provinces, place names, rough coordinates, years and totals are shared — never hotels, flights, booking numbers, memberships, notes or journals. With cloud sync connected you can also publish an auto-updating link.</p></div>
    <div class="card"><h3>6 · Set up AI</h3><ol>
      <li>Settings → AI assistant: choose a provider, paste your API key, Save, then "Test".</li>
      <li>In mainland China, DeepSeek, Qwen (DashScope), Kimi, GLM, Doubao and SiliconFlow work well. The Claude API is only available in supported countries and regions.</li>
      <li>If a provider blocks calls from web pages, deploy <code>worker/ai-proxy.js</code> as a free Cloudflare Worker and enter it as the CORS proxy.</li>
      <li>Keys stay in this browser and are never included in backups or cloud sync.</li></ol></div>
    <div class="card"><h3>7 · Back up & sync</h3><ol>
      <li>Settings → Cloud sync: connect a GitHub token with the "gist" scope; set a sync password to encrypt the data.</li>
      <li>Or Settings → "Export backup" to get a .json file, saved to iCloud Drive, OneDrive, Dropbox, etc.; "Import backup" on another device.</li></ol></div>
    <div class="card"><h3>8 · Use it like an app</h3><p style="margin:0">On iPhone / iPad, open the page in Safari → Share → "Add to Home Screen". On Android or desktop Chrome / Edge, choose "Install app". It then opens full-screen and the map works offline in vector mode.</p></div>
    <div class="card"><h3>FAQ</h3><ul>
      <li><b>Can it look up details from a booking reference?</b> No — only the airline or hotel's own system can. The page records the number and links to the official site.</li>
      <li><b>Is AI recognition accurate?</b> Usually, but check dates, flight numbers and booking references before importing.</li>
      <li><b>Map tiles don't load?</b> Switch the base map in Settings → Map (AutoNavi in mainland China; Esri Light / Streets elsewhere; vector works offline).</li></ul></div>
    <div class="row">${go('import', 'Go to Import')}${go('members', 'Add a membership card')}${go('settings', 'Settings')}</div></div>`;
}
function viewHelp() {
  if (isEN()) return viewHelpEN();
  const status = SYNC.enabled()
    ? '<b>已开启云同步</b>：记录保存在本浏览器，并和你自己 GitHub 账号下的 Gist 自动合并，连接同一账号的其他设备会保持一致。'
    : '<b>你的记录只保存在这个浏览器里。</b>清理浏览器数据、使用无痕模式、换浏览器或换设备都会让记录丢失，请在「设置」里开启云同步，或定期导出备份。';
  const go = (tab, label) => `<button class="btn sm" data-act="tab" data-tab="${tab}">${label}</button>`;
  return `<div class="help"><div class="view-head"><h2>使用说明</h2>${go('overview', '返回')}</div>
    <div class="notice" style="display:block">${status}</div>
    <div class="card"><h3>1 · 记录去过的地方</h3><ol>
      <li>在「足迹」页点「＋添加」，输入地名后点「查找」（使用 OpenStreetMap，无需 Key），从结果里选一个；也可以点「地图选点」。城市、省份和国家会自动填好。</li>
      <li>更快的方式：直接点地图。缩小时点到的是国家，放大后可以点省份 / 州，再放大可以点城市，选「标记去过」或「加入人生清单」。右键（手机上长按）可以添加精确位置。</li>
      <li>「导入 → 批量补录」每行写一个地点，例如 <code>东京 2019-10</code>。</li>
      <li>去过的国家、省份 / 州，以及中国的地级市会在地图上着色；「总览」里按国家列出去过的省份和城市。</li></ol></div>
    <div class="card"><h3>2 · 导入机票、酒店订单</h3><ol>
      <li>邮件：把确认邮件下载为 .eml（Gmail：右上角 ⋮ → 下载邮件），拖进「导入」页；PDF 和截图也可以直接拖进来，截图还可以 Ctrl+V 粘贴。</li>
      <li>选择识别方式：<br>· <b>规则识别</b>：免费、离线，适合标准格式的邮件和 PDF；<br>· <b>AI 识别</b>：使用你在设置里配置的 AI（Claude、DeepSeek、通义千问、Kimi、智谱、豆包、OpenAI、Gemini 等），按你自己的 API Key 计费；<br>· <b>用其他 AI</b>：复制提示词发给任意 AI 对话（截图和 PDF 一起上传），再把回答粘贴回来。</li>
      <li>识别结果会先列出来，核对无误后点「导入选中」。</li></ol></div>
    <div class="card"><h3>3 · 会员与会籍</h3><ol>
      <li>在航司或酒店 App 的会员页截图，拖进「会员」页识别；也可以手动填写。</li>
      <li>以后再截一张图即可更新：会按会员号自动更新原来的卡，并记下等级和余额的变化。</li>
      <li>会籍或积分 60 天内到期时会提醒你。</li></ol></div>
    <div class="card"><h3>4 · 人生清单与灵感</h3><ol>
      <li>「清单」页写下想去的地方，时间可以不定、写年份，或写「40 岁之前」。</li>
      <li>去过之后点「去过了」，会自动变成一条足迹。</li>
      <li>「灵感」页可以按季节和主题浏览目的地，或者请 AI 根据你的足迹推荐。</li></ol></div>
    <div class="card"><h3>5 · 旅友墙</h3><p style="margin:0">在「旅友」页复制你的分享链接发给朋友，朋友打开就会把你加到他的旅友墙；他把他的链接发给你，你也能看到他。只分享去过的国家、省份、足迹地点名称、大致坐标、年份和统计数字，酒店、航班、预订号、会员信息、备注和日记都不会分享。连接云同步后，还可以发布自动更新的链接。</p></div>
    <div class="card"><h3>6 · 配置 AI</h3><ol>
      <li>「设置 → AI 助手」选择服务商，粘贴 API Key，保存后点「测试连接」。</li>
      <li>在中国大陆可以直接用 DeepSeek、通义千问（阿里云百炼）、Kimi、智谱 GLM、豆包、硅基流动；Claude API 只在受支持的国家和地区提供。</li>
      <li>如果某个服务商不允许网页直接调用（跨域错误），可以把仓库里的 <code>worker/ai-proxy.js</code> 免费部署到 Cloudflare Workers，再填到「CORS 代理」。</li>
      <li>Key 只保存在这个浏览器里，不会写进备份或云同步。</li></ol></div>
    <div class="card"><h3>7 · 备份与同步</h3><ol>
      <li>「设置 → 云同步」：填入只勾选 gist 权限的 GitHub 令牌即可多设备同步；设置同步密码后数据会先加密再上传。</li>
      <li>或者在「设置」里「导出备份」，把 .json 文件存到 iCloud 云盘、OneDrive、坚果云等网盘；换设备时「导入备份」。</li></ol></div>
    <div class="card"><h3>8 · 像 App 一样使用</h3><p style="margin:0">iPhone / iPad 用 Safari 打开网页 → 分享 → 「添加到主屏幕」；安卓或电脑上的 Chrome / Edge 选「安装应用」。之后从桌面图标打开就是全屏的，离线时也能用矢量地图查看记录。</p></div>
    <div class="card"><h3>常见问题</h3><ul>
      <li><b>能查到航班预订号 / 酒店确认号的详情吗？</b> 不能，这些只能在航司和酒店系统里查询；这里会记下编号并给出官网入口。</li>
      <li><b>AI 识别的内容准吗？</b> 大多数情况下准确，但请在导入前核对日期、航班号和预订号。</li>
      <li><b>地图底图加载不出来？</b> 在「设置 → 地图」换一个底图：中国大陆用高德，海外用 Esri 浅色 / 街道地图，离线矢量不需要网络。</li></ul></div>
    <div class="row">${go('import', '去导入')}${go('members', '去添加会员卡')}${go('settings', '去设置')}</div></div>`;
}

/* =================== 导入解析 =================== */
function decodeHeader(s) {
  return s.replace(/\?=\s+=\?/g, '?==?').replace(/=\?([^?]+)\?([BQ])\?([^?]*)\?=/gi, (m, cs, enc, txt) => {
    try { return new TextDecoder(cs).decode(enc.toUpperCase() === 'B' ? b64bytes(txt) : qpBytes(txt.replace(/_/g, ' '))); } catch { return m; }
  });
}
function b64bytes(s) { const bin = atob(s.replace(/[^A-Za-z0-9+/=]/g, '')); return Uint8Array.from(bin, c => c.charCodeAt(0)); }
function qpBytes(s) {
  s = s.replace(/=\r?\n/g, ''); const out = [];
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '=' && /^[0-9A-F]{2}$/i.test(s.substr(i + 1, 2))) { out.push(parseInt(s.substr(i + 1, 2), 16)); i += 2; }
    else { const c = s.charCodeAt(i); if (c < 128) out.push(c); else out.push(...new TextEncoder().encode(s[i])); }
  }
  return new Uint8Array(out);
}
function htmlToText(html) {
  const h = html.replace(/<(br|\/p|\/div|\/tr|\/li|\/h\d|\/table)[^>]*>/gi, '\n').replace(/<\/t[dh]>/gi, ' \t ');
  const doc = new DOMParser().parseFromString(h, 'text/html');
  doc.querySelectorAll('style,script,head').forEach(e => e.remove());
  return (doc.body?.textContent || '').replace(/ /g, ' ').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
}
function mimeHeader(h, name) { const m = h.match(new RegExp('^' + name + ':\\s*((?:.*)(?:\\r?\\n[ \\t].*)*)', 'mi')); return m ? m[1].replace(/\r?\n[ \t]+/g, ' ') : ''; }
function collectParts(entity, out) {
  const m = entity.match(/\r?\n\r?\n/); const idx = m ? m.index : entity.length;
  const headers = entity.slice(0, idx), body = m ? entity.slice(idx + m[0].length) : '';
  const ct = mimeHeader(headers, 'Content-Type') || 'text/plain';
  const bm = ct.match(/boundary="?([^";]+)"?/i);
  if (/multipart\//i.test(ct) && bm) { body.split('--' + bm[1]).slice(1).forEach(p => { if (!p.startsWith('--')) collectParts(p.replace(/^\r?\n/, ''), out); }); return; }
  if (!/text\/(plain|html)/i.test(ct)) return;
  const enc = mimeHeader(headers, 'Content-Transfer-Encoding').trim().toLowerCase();
  const cs = (ct.match(/charset="?([^";\s]+)/i) || [])[1] || 'utf-8';
  let text = body;
  try { if (enc === 'base64') text = new TextDecoder(cs).decode(b64bytes(body)); else if (enc === 'quoted-printable') text = new TextDecoder(cs).decode(qpBytes(body)); } catch { /* 保留原文 */ }
  out.push(/html/i.test(ct) ? { html: true, text: htmlToText(text) } : { html: false, text });
}
function parseEml(raw) {
  const m = raw.match(/\r?\n\r?\n/); const head = m ? raw.slice(0, m.index) : '';
  const parts = []; collectParts(raw, parts);
  const plain = parts.find(p => !p.html && p.text.trim()), html = parts.find(p => p.html);
  const body = (html && html.text.length > (plain?.text.length || 0) * 0.6 ? html.text : plain?.text) || html?.text || raw;
  return `主题：${decodeHeader(mimeHeader(head, 'Subject'))}\n邮件日期：${mimeHeader(head, 'Date')}\n\n${body}`;
}
const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
function findDates(text) {
  const out = []; let r;
  const push = (y, m, d, idx) => { y = +y; m = +m; d = +d; if (y > 1950 && y < 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31) out.push({ iso: `${y}-${pad(m)}-${pad(d)}`, idx }); };
  const re1 = /(\d{4})\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})\s*日?/g; while ((r = re1.exec(text))) push(r[1], r[2], r[3], r.index);
  const re2 = /\b(\d{1,2})[\s-]*(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?[\s,-]*(\d{4})\b/gi; while ((r = re2.exec(text))) push(r[3], MONTHS[r[2].slice(0, 3).toLowerCase()], r[1], r.index);
  const re3 = /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})\b/gi; while ((r = re3.exec(text))) push(r[3], MONTHS[r[1].slice(0, 3).toLowerCase()], r[2], r.index);
  return out.sort((a, b) => a.idx - b.idx);
}
function dateNear(dates, idx, after = true) {
  if (!dates.length) return '';
  const c = after ? dates.filter(d => d.idx >= idx) : dates.filter(d => d.idx <= idx);
  if (c.length) return (after ? c[0] : c[c.length - 1]).iso;
  return dates.reduce((b, d) => Math.abs(d.idx - idx) < Math.abs(b.idx - idx) ? d : b).iso;
}
function ruleParse(raw) {
  const text = raw.replace(/\r/g, ''), out = { places: [], hotels: [], flights: [] }, dates = findDates(text);
  const pnr = (text.match(/(?:预订编号|预订号|订座记录编号|记录编号|PNR|Booking\s*(?:reference|ref\.?|code)|Reservation\s*code|Confirmation\s*code)[^A-Z0-9]{0,15}([A-Z0-9]{6})\b/i) || [])[1] || '';
  const airports = []; let r;
  const reCode = /(?:\(|（|\b)([A-Z]{3})(?:\)|）|\b)/g; while ((r = reCode.exec(text))) if (AIRPORTS[r[1]]) airports.push({ code: r[1], idx: r.index });
  const flights = [];
  const reFl = /\b([A-Z]{2}|[A-Z]\d|\d[A-Z])\s?(\d{2,4})\b/g;
  while ((r = reFl.exec(text))) { if (!AIRLINES[r[1]]) continue; const no = r[1] + r[2]; if (!flights.some(f => f.no === no)) flights.push({ no, idx: r.index }); }
  const dedupe = arr => arr.filter((a, j) => j === 0 || a.code !== arr[j - 1].code);
  flights.forEach((f, i) => {
    const end = flights[i + 1]?.idx ?? text.length;
    const after = dedupe(airports.filter(a => a.idx >= f.idx && a.idx < end));
    const pick = after.length >= 2 ? after : dedupe(airports.filter(a => a.idx > f.idx - 200 && a.idx < end));
    out.flights.push({ flightNo: f.no, airline: airlineName('', f.no), from: pick[0]?.code || '', to: pick[1]?.code || '', date: dateNear(dates, f.idx), pnr });
  });
  if (!out.flights.length) {
    const reRoute = /\b([A-Z]{3})\s*(?:-|–|—|→|->|>|to|至|飞往)\s*([A-Z]{3})\b/g;
    while ((r = reRoute.exec(text))) if (AIRPORTS[r[1]] && AIRPORTS[r[2]]) out.flights.push({ flightNo: '', airline: '', from: r[1], to: r[2], date: dateNear(dates, r.index), pnr });
  }
  if (/酒店|宾馆|民宿|旅馆|hotel|resort|inn\b|suites|check-?in|入住/i.test(text)) {
    const reName = /([^\n，。,:：|\t]{1,40}?(?:酒店|宾馆|饭店|民宿|客栈|旅馆|度假村|Hotel|Resort|Inn|Suites|Hostel|Lodge|Hyatt|Hilton|Marriott|Sheraton|Westin|Ritz-Carlton|Four Seasons|InterContinental|Shangri-La|Mandarin Oriental|Peninsula|Conrad|Kempinski|Novotel|Sofitel|Fairmont|St\. Regis|Waldorf Astoria|Aman\w*)(?:[^\n，。,|\t]{0,24}?(?:店|Hotel|Resort)|(?: +[A-Za-z-]+){0,2})?)/gi;
    const strip = s => s.replace(/^.*?(?:成功预订了?|已预订|预订了|预定了|您预订的|您的|酒店名称[:：]?|Hotel name[:：]?|your stay at)\s*/i, '').replace(/^(酒店|Hotel)\s+/i, '').trim();
    const names = [...text.matchAll(reName)].map(m => strip(m[1])).filter(n => n.length >= 4 && !/预订|预定|确认|订单|入住|退房|booking|confirm|reservation|check/i.test(n));
    const ci = text.search(/入住|check-?in|arrival|到店/i), co = text.search(/退房|离店|check-?out|departure/i);
    const conf = (text.match(/(?:确认号|确认码|酒店确认|订单号|订单编号|Confirmation\s*(?:number|no\.?|#)?|Reservation\s*(?:number|no\.?|#))[^A-Z0-9]{0,12}([A-Z0-9-]{5,20})/i) || [])[1] || '';
    if (names.length) {
      const cityM = text.match(/(?:城市|City)[:：\s]*([^\n，,]{2,20})/i);
      out.hotels.push({ name: names.sort((a, b) => b.length - a.length)[0], city: cityM ? cityM[1].trim() : '', confirmation: conf,
        checkIn: ci >= 0 ? dateNear(dates, ci) : (dates[0]?.iso || ''), checkOut: co >= 0 ? dateNear(dates, co) : (dates[1]?.iso || ''),
        platform: Object.keys(PLATFORMS).find(k => text.toLowerCase().includes(k.split(' ')[0].toLowerCase())) || '' });
    }
  }
  return out;
}
function mergePending(res, src = '') {
  let n = 0;
  for (const k of ['places', 'hotels', 'flights', 'memberships']) (Array.isArray(res?.[k]) ? res[k] : []).forEach(x => {
    if (!x || typeof x !== 'object') return;
    if (k === 'memberships' && !x.program && !x.memberNo) return;
    pending[k].push({ ...x, _sel: true, _src: src }); n++;
  });
  return n;
}
function renderCandidates() {
  const box = $('#candidates') || $('#memCandidates'); if (!box) return;
  const total = pending.places.length + pending.hotels.length + pending.flights.length + pending.memberships.length;
  if (!total) { box.innerHTML = ''; return; }
  const inp = (k, i, f, ph) => `<input data-cand="${k}|${i}|${f}" value="${esc(pending[k][i][f] ?? '')}" placeholder="${ph}" aria-label="${ph}">`;
  const row = (k, i, title, inner) => `<div class="cand"><input type="checkbox" data-cand-sel="${k}|${i}" ${pending[k][i]._sel ? 'checked' : ''} aria-label="选择">
    <div class="g"><div class="kind">${title} ${pending[k][i]._src ? `<span class="muted small">· ${esc(pending[k][i]._src)}</span>` : ''}</div>${inner}</div></div>`;
  const rows = [
    ...pending.memberships.map((x, i) => row('memberships', i, '会员' + (findMember(x) ? ' <span class="badge">将更新已有的卡</span>' : ' <span class="badge warn">新卡</span>'),
      `<div style="grid-column:1/-1">${inp('memberships', i, 'program', '会员计划')}</div>` + inp('memberships', i, 'tier', '会籍等级') + inp('memberships', i, 'memberNo', '会员号') + inp('memberships', i, 'points', '里程/积分余额') + inp('memberships', i, 'tierExpiry', '会籍有效期 YYYY-MM-DD')
      + (Array.isArray(x.qualify) && x.qualify.length ? `<div class="muted small" style="grid-column:1/-1">定级进度：${x.qualify.map(q => `${esc(q.label)} ${esc(q.current ?? '—')}${q.target ? '/' + esc(q.target) : ''}`).join('；')}</div>` : ''))),
    ...pending.flights.map((x, i) => row('flights', i, '航班', inp('flights', i, 'flightNo', '航班号') + inp('flights', i, 'date', '日期 YYYY-MM-DD') + inp('flights', i, 'from', '出发三字码') + inp('flights', i, 'to', '到达三字码') + inp('flights', i, 'airline', '航空公司') + inp('flights', i, 'pnr', 'PNR'))),
    ...pending.hotels.map((x, i) => row('hotels', i, '酒店', `<div style="grid-column:1/-1">${inp('hotels', i, 'name', '酒店名称')}</div>` + inp('hotels', i, 'city', '城市') + inp('hotels', i, 'confirmation', '确认号') + inp('hotels', i, 'checkIn', '入住 YYYY-MM-DD') + inp('hotels', i, 'checkOut', '退房 YYYY-MM-DD'))),
    ...pending.places.map((x, i) => row('places', i, '足迹', inp('places', i, 'name', '地点') + inp('places', i, 'country', '国家') + inp('places', i, 'dateFrom', '到达 YYYY-MM-DD') + inp('places', i, 'dateTo', '离开 YYYY-MM-DD'))),
  ];
  box.innerHTML = tr(`<div class="card"><h3>识别结果（${total}）· 请核对后导入</h3>${rows.join('')}
    ${pending.flights.length ? '<label class="inline small" style="margin-top:8px"><input type="checkbox" id="candDest" checked> 把航班目的地城市也加入足迹</label>' : ''}
    <div class="row" style="margin-top:8px"><button class="btn primary" data-act="cand-import">导入选中</button><button class="btn" data-act="cand-clear">清空</button><span id="candStatus" class="muted small"></span></div></div>`);
}
const dateOK = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d : '';
function destPlace(f) {
  const ap = getAirport(f.to); if (!ap) return null;
  const name = cityOf(ap) || ap.name;
  if (db.places.some(p => p.name === name && (p.dateFrom || '') === (f.date || ''))) return null;
  return { id: uid(), createdAt: Date.now(), name, city: cityOf(ap), country: countryOf(ap), countryCode: ap.cc, lat: ap.lat, lng: ap.lng, dateFrom: f.date || '', dateTo: '', note: TL(`乘 ${f.flightNo || '航班'} 抵达`, `Arrived on ${f.flightNo || 'a flight'}`) };
}
async function importCandidates() {
  const status = $('#candStatus'), addDest = $('#candDest')?.checked;
  const clean = o => { const c = {}; for (const k in o) if (!k.startsWith('_')) c[k] = typeof o[k] === 'string' ? o[k].trim() : o[k]; return c; };
  const items = [];
  for (const x of pending.memberships.filter(x => x._sel)) {
    const m = clean(x); if (!m.program) continue;
    m.points = m.points === '' || m.points == null ? '' : (num(String(m.points).replace(/[,，\s]/g, '')) ?? m.points);
    ['tierExpiry', 'pointsExpiry'].forEach(k => { m[k] = dateOK(m[k]); });
    const existing = findMember(m) || items.find(([t, r]) => t === 'members' && r.programKey && r.programKey === guessProgram(m.program, m.kind)?.key && (!m.memberNo || tail4(r.memberNo) === tail4(m.memberNo)))?.[1];
    const merged = memberMerge(existing || { id: uid(), createdAt: Date.now() }, m, x._src || '识别');
    const at = items.findIndex(([t, r]) => t === 'members' && r.id === merged.id);
    if (at >= 0) items[at] = ['members', merged]; else items.push(['members', merged]);
  }
  for (const x of pending.flights.filter(x => x._sel)) {
    const f = clean(x);
    f.from = (f.from || '').toUpperCase(); f.to = (f.to || '').toUpperCase(); f.flightNo = (f.flightNo || '').toUpperCase().replace(/\s/g, ''); f.date = dateOK(f.date);
    if (!f.from || !f.to || db.flights.some(o => o.flightNo === f.flightNo && o.date === f.date && o.from === f.from)) continue;
    items.push(['flights', { id: uid(), createdAt: Date.now(), ...f }]);
    if (addDest) { const p = destPlace(f); if (p && !items.some(([t, r]) => t === 'places' && r.name === p.name && r.dateFrom === p.dateFrom)) items.push(['places', p]); }
  }
  const geo = [];
  for (const [type, arr] of [['hotels', pending.hotels], ['places', pending.places]]) for (const x of arr.filter(x => x._sel)) {
    const r = clean(x); if (!r.name) continue;
    if (type === 'hotels') { r.checkIn = dateOK(r.checkIn); r.checkOut = dateOK(r.checkOut); if (db.hotels.some(o => (r.confirmation && o.confirmation === r.confirmation) || (o.name === r.name && o.checkIn === r.checkIn))) continue; }
    else { r.dateFrom = dateOK(r.dateFrom); r.dateTo = dateOK(r.dateTo); if (db.places.some(o => o.name === r.name && (o.dateFrom || '') === r.dateFrom)) continue; }
    r.lat = num(r.lat); r.lng = num(r.lng);
    geo.push([type, r]);
  }
  const need = geo.map(([, r], i) => ({ i, r })).filter(({ r }) => r.lat == null || r.lng == null);
  if (need.length) {
    need.forEach(({ r }) => { const m = localMatches(r.name).find(x => x.name === r.name) || (r.city ? localMatches(r.city)[0] : null); if (m) Object.assign(r, { lat: m.lat, lng: m.lng, countryCode: r.countryCode || m.countryCode, country: r.country || m.country }); });
    const still = need.filter(({ r }) => r.lat == null);
    if (still.length) {
      const prog = (k, n) => { if (status) status.innerHTML = `<span class="spin"></span> ${TL(`正在定位地点 ${k}/${n}…`, `Locating places ${k}/${n}…`)}`; };
      prog(0, still.length);
      const res = await geocodeMany(still.map(({ i, r }) => ({ i, q: [r.name, r.city, r.country].filter(Boolean).join(', ') })), prog);
      still.forEach(({ i, r }) => { const g = res[i]; if (g) Object.assign(r, { lat: g.lat, lng: g.lng, city: r.city || g.city || '', province: r.province || g.province || '', country: r.country || g.country || '', countryCode: r.countryCode || g.countryCode || '' }); });
    }
  }
  geo.forEach(([type, r]) => { if (!r.countryCode) r.countryCode = (hasXY(r) ? pointCC(r.lat, r.lng) : '') || NAME2CC[r.country] || ''; items.push([type, { id: uid(), createdAt: Date.now(), ...r }]); });
  pending = { places: [], hotels: [], flights: [], memberships: [] };
  await upsertMany(items);
  resolveUnknownAirports();
  toast(items.length ? `已导入 ${items.length} 条记录` : '没有新的记录（可能已存在或信息不完整）');
  setTimeout(fitAll, 300);
}
const AI_EXTRACT = () => `你是旅行记录整理助手。从下面的邮件、短信、截图或文字描述中提取旅行信息。只回复一个 JSON 对象，格式：
{"places":[{"name":"","city":"","country":"","countryCode":"","lat":0,"lng":0,"dateFrom":"","dateTo":"","note":""}],
 "hotels":[{"name":"","city":"","country":"","countryCode":"","lat":0,"lng":0,"checkIn":"","checkOut":"","confirmation":"","platform":"","room":"","price":"","note":""}],
 "flights":[{"airline":"","flightNo":"","pnr":"","date":"","from":"","to":"","seat":"","note":""}],
 ${MEMBER_SCHEMA}}
规则：日期一律 YYYY-MM-DD，缺年份时根据上下文推断（今天是 ${todayISO()}）；from/to 用机场 IATA 三字码，往返和联程拆成多条；lat/lng 填大致坐标（数字），不确定填 null；country 用中文，countryCode 用 ISO 3166-1 两位大写；预订号、确认号只能照抄原文，原文没有就留空，绝不编造；places 只放明确去过或要去的城市/景点，航班目的地不必重复；没有的信息留空字符串；没有旅行信息就返回三个空数组。`;
const MEMBER_PROMPT = () => `你是会员信息整理助手。从下面的截图、PDF 或文字中提取航空公司、酒店集团或其他会员计划的会员信息（一张图里可能有多个计划）。只回复一个 JSON 对象：{${MEMBER_SCHEMA}}
规则：会员号和等级照抄原文，看不清就留空，绝不编造；日期一律 YYYY-MM-DD（今天是 ${todayISO()}）；数字不带逗号；program 用常见中文名称；没有会员信息就返回空数组。`;
function gather(target) {
  const fs = filesOf(target);
  const typed = (target === 'members' ? $('#memText')?.value : $('#pasteText')?.value) || '';
  const text = [typed.trim(), ...fs.filter(f => f.kind === 'text').map(f => `=== 文件：${f.name} ===\n${f.text}`)].filter(Boolean).join('\n\n');
  const imgs = fs.filter(f => f.kind === 'image');
  return { text, imgs, uploads: [...new Set(imgs.map(f => f.src || f.name))] };
}
const promptFor = target => target === 'members' ? MEMBER_PROMPT() : AI_EXTRACT();
async function parseAI(btn, target = 'import') {
  const { text, imgs } = gather(target);
  if (!text && !imgs.length) return toast('请先粘贴文字或添加文件');
  if (!aiReady()) { toast(TL('先到「设置 → AI 助手」配置 AI，也可以点「用其他 AI」', 'Set up AI in Settings → AI assistant first, or use "Use another AI"'), 4500); return; }
  if (new Blob([text]).size > 240000) return toast('文字太长了，请分几次识别（每次少放几个文件）', 4500);
  if (imgs.length && !AIX.visionOK()) return toast(aiErrMsg({ code: 'images_unavailable' }), 5000);
  if (imgs.length > 8) return toast(TL('一次最多识别 8 张图片，请分几次', 'Up to 8 images at a time. Please split them up'));
  setBusy(btn, true, TL('AI 识别中', 'Recognizing'));
  try {
    const js = await ai(promptFor(target) + '\n\n' + (text || '请识别附带的图片。') + (imgs.length ? `\n\n（另附 ${imgs.length} 张图片：${imgs.map(f => f.name).join('、')}）` : ''), { tier: 'default', images: imgs.map(f => f.blob) });
    const n = mergePending(js, 'AI');
    renderCandidates();
    toast(n ? `识别出 ${n} 条，请核对` : '没有找到可导入的信息');
    ($('#candidates') || $('#memCandidates'))?.scrollIntoView({ behavior: 'smooth' });
  } catch (e) { toast(aiErrMsg(e), 5000); }
  setBusy(btn, false);
}
function parseRules() {
  const sources = []; const paste = ($('#pasteText')?.value || '').trim();
  if (paste) sources.push(['粘贴文字', paste]);
  fileSets.import.filter(f => f.kind === 'text').forEach(f => sources.push([f.name, f.text]));
  if (!sources.length) return toast(fileSets.import.length ? '截图和扫描版 PDF 需要用 AI 识别' : '请先粘贴文字或添加邮件文件');
  let n = 0; sources.forEach(([nm, t]) => { n += mergePending(ruleParse(t), nm); });
  renderCandidates();
  toast(n ? `识别出 ${n} 条，请核对（规则识别可能不完整）` : '没有识别到航班或酒店，可以试试 AI 识别', 4000);
}
function setBusy(btn, on, label = '处理中') {
  if (!btn) return;
  if (on) { btn._html = btn.innerHTML; btn.disabled = true; btn.innerHTML = `<span class="spin"></span> ${tr(label)}…`; }
  else { btn.disabled = false; if (btn._html) btn.innerHTML = btn._html; }
}
// PDF：先提取文字层（电子行程单、确认单通常都有）；扫描件则把前几页渲染成图片交给 AI
const PDFJS = 'vendor/pdfjs/';
let pdfLib = null;
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('script')); document.head.appendChild(s); }); }
function loadPdfJs() {
  pdfLib ||= (async () => {
    await loadScript(PDFJS + 'pdf.min.js');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(PDFJS + 'pdf.worker.min.js', document.baseURI).href;
    return window.pdfjsLib;
  })().catch(e => { pdfLib = null; throw e; });
  return pdfLib;
}
async function readPdf(file) {
  const lib = await loadPdfJs();
  const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false, useSystemFonts: true }).promise;
  const n = Math.min(doc.numPages, 15);
  let text = '';
  for (let i = 1; i <= n; i++) {
    const tc = await (await doc.getPage(i)).getTextContent();
    text += tc.items.map(it => (it.str || '') + (it.hasEOL ? '\n' : ' ')).join('') + '\n';
  }
  text = text.replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
  const images = [];
  if (text.replace(/\s/g, '').length < 40) {
    const max = Math.min(doc.numPages, 4);
    for (let i = 1; i <= max; i++) {
      const pg = await doc.getPage(i), vp = pg.getViewport({ scale: 1.8 });
      const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
      await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
      images.push(await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85)));
    }
  }
  return { text, images, pages: doc.numPages, truncated: doc.numPages > n };
}
async function handleFiles(files, target = 'import') {
  const list = filesOf(target);
  for (const file of files) {
    if (file.type.startsWith('image/')) {
      if (file.size > 25 * 1024 * 1024) { toast(file.name + ' 太大了'); continue; }
      list.push({ name: file.name, kind: 'image', blob: file });
    } else if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
      toast(`正在读取 ${file.name}…`, 1500);
      try {
        const r = await readPdf(file);
        if (r.text.replace(/\s/g, '').length >= 40) {
          list.push({ name: file.name, kind: 'text', text: r.text, pdf: true });
          if (r.truncated) toast(`${file.name} 有 ${r.pages} 页，只读取了前 15 页`, 4000);
        } else if (r.images.length) {
          r.images.forEach((b, i) => list.push({ name: `${file.name} 第 ${i + 1} 页`, kind: 'image', blob: b, pdf: true, src: file.name }));
          toast(`${file.name} 是扫描件，已转成图片，请用 AI 识别`, 4000);
        } else toast(`${file.name} 里没有读到内容`);
      } catch (e) { toast('PDF 读取失败，可以截图后再识别', 4000); }
    } else {
      const raw = await file.text(); let text = raw;
      if (/\.(eml|mht)$/i.test(file.name) || /^(Received|From|Return-Path|MIME-Version|Delivered-To):/mi.test(raw.slice(0, 3000))) text = parseEml(raw);
      else if (/\.html?$/i.test(file.name)) text = htmlToText(raw);
      list.push({ name: file.name, kind: 'text', text });
    }
  }
  renderView();
}

/* =================== 其他 AI（复制粘贴桥接） =================== */
let bridgeTarget = null;
function parseJSONLoose(txt) {
  const t = String(txt || '').replace(/```(?:json)?/gi, '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('没有找到 JSON');
  return JSON.parse(t.slice(a, b + 1));
}
function inspirePrompt() {
  const visited = [...new Set([...db.places.map(p => [p.name, p.country].filter(Boolean).join('/')), ...db.hotels.map(h => [h.city, h.country].filter(Boolean).join('/'))])].slice(0, 300);
  const plans = db.plans.map(p => p.name + (p.done ? '（已去）' : '')).slice(0, 100);
  const wish = ($('#aiWish')?.value || '').trim();
  return `你是有品味的旅行顾问。根据用户的足迹和想法，推荐 6 个 TA 还没去过的目的地，兼顾不同类型。只回复 JSON：{"suggestions":[{"name":"目的地中文名","country":"国家中文名","cc":"ISO 两位代码","lat":纬度,"lng":经度,"months":[适合的月份数字],"desc":"60 字以内的推荐理由，结合 TA 的偏好","tags":["标签"]}]}\n今天是 ${todayISO()}。\n去过：${visited.join('，') || '（暂无）'}\n清单：${plans.join('，') || '（暂无）'}\n想法：${wish || '没有特别要求，给我一些惊喜'}`;
}
let bridgeId = null;
function openBridge(target, id) {
  let prompt, note = '';
  bridgeId = id || null;
  if (target === 'inspire') { prompt = inspirePrompt(); note = '把提示词发给 AI，它会推荐 6 个目的地。'; }
  else if (target === 'benefits') { const m = findRec('members', id); if (!m) return; prompt = PERKS_PROMPT(m); note = '建议使用能联网搜索的 AI（如开启联网的豆包、Kimi、ChatGPT），结果会更新。'; }
  else {
    const g = gather(target);
    if (!g.text && !g.imgs.length) return toast('请先粘贴文字或添加文件');
    prompt = promptFor(target) + '\n\n' + (g.text || '请识别我上传的图片 / 文件。');
    note = g.uploads.length ? `发送提示词时，请在同一条消息里上传这些文件：${g.uploads.join('、')}（AI 需要支持图片或文件识别）。` : '内容已经包含在提示词里，直接发送即可。';
  }
  bridgeTarget = target;
  $('#brPrompt').value = prompt + aiLangNote(); $('#brNote').textContent = tr(note); $('#brAnswer').value = '';
  $('#bridge').hidden = false;
}
function bridgeApply() {
  let js;
  try { js = parseJSONLoose($('#brAnswer').value); } catch { return toast('没有在回答里找到 JSON，请把 AI 的完整回答粘贴进来', 4000); }
  $('#bridge').hidden = true;
  if (bridgeTarget === 'inspire') { setSuggestions(js); return; }
  if (bridgeTarget === 'benefits') { savePerks(bridgeId, js); return; }
  const n = mergePending(js, '其他 AI');
  renderCandidates();
  toast(n ? `读到 ${n} 条，请核对后导入` : '回答里没有可导入的信息');
  ($('#candidates') || $('#memCandidates'))?.scrollIntoView({ behavior: 'smooth' });
}
function setSuggestions(js) {
  aiSuggestions = (js?.suggestions || []).filter(s => s && s.name).map(s => ({ name: String(s.name), country: String(s.country || ''), cc: String(s.cc || '').toUpperCase(), lat: num(s.lat), lng: num(s.lng), months: Array.isArray(s.months) ? s.months.map(Number) : [], desc: String(s.desc || ''), tags: Array.isArray(s.tags) ? s.tags.map(String).slice(0, 3) : [] }));
  aiSuggestions.forEach(s => { s.visited = s.lat != null && isVisitedNear(s.lat, s.lng); s.planned = db.plans.some(p => p.name === s.name); });
  renderView();
}
async function qfAI(btn) {
  const no = $('#qfNo').value.trim().toUpperCase();
  if (!no) return toast('请先填写航班号');
  if (!aiReady()) return toast(aiErrMsg({ code: 'not_configured' }), 5000);
  setBusy(btn, true, '查询中');
  try {
    const js = await ai(`航班号 ${no}${$('#qfDate').value ? '（日期 ' + $('#qfDate').value + '）' : ''} 通常执飞哪条航线？只回复 JSON：{"airline":"航空公司中文名","from":"出发机场三字码","to":"到达机场三字码","confidence":"high|medium|low"}。不知道就把 from/to 留空。`, { tier: 'quick' });
    if (js?.from) $('#qfFrom').value = String(js.from).toUpperCase();
    if (js?.to) $('#qfTo').value = String(js.to).toUpperCase();
    if (AIRLINES[no.slice(0, 2)]) $('#qfAirline').value = no.slice(0, 2);
    updateSiteLinks();
    toast(js?.from ? `已补全 ${js.from} → ${js.to}（可信度 ${js.confidence || '未知'}），航线可能调整，请核对` : 'AI 不确定这个航班的航线，请手动填写', 5000);
  } catch (e) { toast(aiErrMsg(e), 5000); }
  setBusy(btn, false);
}
async function qfSave() {
  const no = $('#qfNo').value.trim().toUpperCase().replace(/\s/g, '');
  const code = $('#qfAirline').value || no.slice(0, 2);
  const f = { id: uid(), createdAt: Date.now(), flightNo: no, airline: AIRLINES[code] ? airlineName(code) : '', pnr: $('#qfPnr').value.trim().toUpperCase(), date: $('#qfDate').value, from: $('#qfFrom').value.trim().toUpperCase(), to: $('#qfTo').value.trim().toUpperCase(), seat: '', note: '' };
  if (!f.from || !f.to) return toast('请填写出发和到达机场三字码');
  const items = [['flights', f]];
  if ($('#qfAddPlace').checked) { const p = destPlace(f); if (p) items.push(['places', p]); }
  await upsertMany(items); resolveUnknownAirports(); toast('航班已保存');
}
async function qhSave(btn) {
  const name = $('#qhName').value.trim();
  if (!name) return toast('请填写酒店名称');
  const r = { id: uid(), createdAt: Date.now(), name, city: $('#qhCity').value.trim(), confirmation: $('#qhConf').value.trim(), checkIn: $('#qhIn').value, checkOut: $('#qhOut').value, platform: $('#qhPlat').value.trim(), lat: null, lng: null, country: '', countryCode: '' };
  setBusy(btn, true, '定位中');
  let g = await geocodeOne([name, r.city].filter(Boolean).join(' '), false).catch(() => null);
  if (!g && r.city) g = await geocodeOne(r.city, false).catch(() => null);
  setBusy(btn, false);
  if (g) Object.assign(r, { lat: g.lat, lng: g.lng, country: g.country || '', countryCode: g.countryCode || pointCC(g.lat, g.lng), city: r.city || g.city || '', province: g.province || '' });
  else toast('没找到酒店坐标，可以稍后在酒店列表里编辑选点');
  await upsert('hotels', r);
  if (hasXY(r)) flyTo(r.lat, r.lng, 8);
  toast('酒店已保存');
}
async function bulkAdd(btn) {
  const lines = ($('#bulkText').value || '').split('\n').map(s => s.trim()).filter(Boolean);
  if (!lines.length) return toast('请输入地点，每行一个');
  const rows = lines.map((line, i) => {
    const dm = line.match(/(\d{4})(?:[-/.年](\d{1,2}))?(?:[-/.月](\d{1,2}))?日?\s*$/);
    const name = (dm ? line.slice(0, dm.index) : line).trim();
    const date = dm ? (dm[3] ? `${dm[1]}-${pad(dm[2])}-${pad(dm[3])}` : dm[2] ? `${dm[1]}-${pad(dm[2])}-01` : `${dm[1]}-01-01`) : '';
    return { i, name, date, note: dm && !dm[3] ? `（${dm[0].trim()}）` : '', g: null };
  }).filter(r => r.name);
  setBusy(btn, true, '定位中');
  const res = await geocodeMany(rows.map(r => ({ i: r.i, q: r.name })), (k, n) => { $('#bulkStatus').textContent = TL(`正在定位 ${k}/${n}…`, `Locating ${k}/${n}…`); });
  rows.forEach(r => { r.g = res[r.i] || null; });
  const ok = rows.filter(r => r.g), fail = rows.filter(r => !r.g).map(r => r.name);
  await upsertMany(ok.map(r => ['places', { id: uid(), createdAt: Date.now(), name: r.name, city: r.g.city || '', province: r.g.province || '', country: r.g.country || '', countryCode: r.g.countryCode || pointCC(r.g.lat, r.g.lng), lat: r.g.lat, lng: r.g.lng, dateFrom: r.date, dateTo: '', note: r.note }]));
  setBusy(btn, false);
  $('#bulkStatus').textContent = tr(`添加了 ${ok.length} 个${fail.length ? `；没找到：${fail.join('、')}` : ''}`);
  fitAll();
}
async function aiInspire(btn) {
  if (!aiReady()) return toast(aiErrMsg({ code: 'not_configured' }), 5000);
  setBusy(btn, true, TL('AI 思考中', 'Thinking'));
  try { setSuggestions(await ai(inspirePrompt(), { tier: 'default', cache: false })); }
  catch (e) { toast(aiErrMsg(e), 5000); setBusy(btn, false); }
}
async function addInspToPlan(i) {
  await upsert('plans', { id: uid(), createdAt: Date.now(), name: i.name, country: i.country, countryCode: i.cc || '', city: '', lat: i.lat, lng: i.lng, whenType: 'someday', whenValue: '', priority: '2', note: i.desc || '' });
  toast(`「${i.name}」已加入人生清单`);
}

/* =================== 备份 =================== */
async function exportBackup() {
  const data = { app: 'wanderlog', version: 3, exportedAt: new Date().toISOString(), ...plain({ ...db, settings: { ...db.settings } }) };
  const json = JSON.stringify(data, null, 1);
  const filename = `journey-atlas-backup-${todayISO()}.json`;
  let saved = false;
  try { downloadBlob(new Blob([json], { type: 'application/json' }), filename); saved = true; } catch { /* 显示文字，手动复制 */ }
  if (!saved) {
    await ask('无法直接下载文件。请复制下面的全部内容，保存为 .json 文件：', { title: '导出备份', yes: '关闭', no: '', extra: `<textarea id="bkText" rows="8" readonly style="margin-bottom:12px">${esc(json)}</textarea><button class="btn sm" id="bkCopy" style="margin-bottom:12px">复制</button>` });
  }
  db.settings.lastBackup = new Date().toISOString(); db.settings.changes = 0; persistSettings(); renderView(); setSync();
  if (saved) toast('备份已保存');
}
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = filename; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
document.addEventListener('click', async e => {
  if (e.target.id !== 'bkCopy') return;
  const ta = $('#bkText');
  try { await navigator.clipboard.writeText(ta.value); toast('已复制'); } catch { ta.select(); toast('请按 Ctrl+C 复制'); }
});
async function importBackup(file) {
  let d;
  try { d = JSON.parse(await file.text()); } catch { return toast('文件不是有效的 JSON 备份'); }
  if (!COLLECTIONS.some(k => Array.isArray(d[k]))) return toast('这个文件看起来不是旅迹的备份');
  const mode = ($$('input[name=bkMode]').find(x => x.checked) || {}).value || 'merge';
  if (mode === 'replace') {
    if (!(await ask('覆盖会用备份替换你当前的全部记录，确定吗？', { yes: '覆盖', danger: true }))) return;
    removeAll();
  }
  const items = [];
  COLLECTIONS.forEach(k => (d[k] || []).forEach(r => { if (r && r.id && typeof r.id === 'string' && /^[\w.~:@+-]{1,60}$/.test(r.id) && !db[k].some(x => x.id === r.id)) items.push([k, r]); }));
  if (d.airportCache) Object.assign(db.airportCache, d.airportCache);
  if (d.settings?.birthYear && !db.settings.birthYear) db.settings.birthYear = d.settings.birthYear;
  if (Array.isArray(d.friends)) d.friends.forEach(f => { if (f?.id && f.data && !db.friends.some(x => x.id === f.id)) db.friends.push(f); });
  persistSettings();
  await upsertMany(items);
  toast(`已导入 ${items.length} 条记录`); setTimeout(fitAll, 200);
}

/* =================== 示例数据 =================== */
async function loadSample() {
  const SD = TL('示例数据', 'Sample data');
  const P = (name, city, country, cc, lat, lng, dateFrom, dateTo, x = {}) => ['places', { id: uid(), createdAt: Date.now(), name, city, country, countryCode: cc, lat, lng, dateFrom, dateTo, note: SD, ...x }];
  const H = (name, city, country, cc, lat, lng, checkIn, checkOut, x = {}) => ['hotels', { id: uid(), createdAt: Date.now(), name, city, country, countryCode: cc, lat, lng, checkIn, checkOut, note: SD, ...x }];
  const F = (flightNo, from, to, date) => ['flights', { id: uid(), createdAt: Date.now(), flightNo, airline: airlineName('', flightNo), from, to, date, pnr: '', note: SD }];
  const kyotoN = TL('京都', 'Kyoto'), tokyoN = TL('东京', 'Tokyo'), parisN = TL('巴黎', 'Paris'), nyN = TL('纽约', 'New York');
  const kyoto = P(kyotoN, kyotoN, regionName('JP'), 'JP', 35.01, 135.77, '2023-11-18', '2023-11-22', { tags: TL('秋叶, 古都', 'autumn leaves, old capital'), rating: '5', note: TL('示例数据：清水寺的红叶比想象中更美。', 'Sample data: the maple leaves at Kiyomizu-dera were even better than I imagined.') });
  const items = [kyoto,
    P(tokyoN, tokyoN, regionName('JP'), 'JP', 35.68, 139.69, '2023-11-14', '2023-11-18', { tags: TL('城市, 美食', 'city, food'), rating: '4' }),
    P(parisN, parisN, regionName('FR'), 'FR', 48.86, 2.35, '2024-05-02', '2024-05-07', { rating: '4', with: TL('家人', 'family') }),
    P(TL('因特拉肯', 'Interlaken'), TL('因特拉肯', 'Interlaken'), regionName('CH'), 'CH', 46.69, 7.86, '2024-05-07', '2024-05-10', { tags: TL('雪山, 火车', 'mountains, train'), rating: '5' }),
    P(TL('大理', 'Dali'), TL('大理', 'Dali'), regionName('CN'), 'CN', 25.61, 100.27, '2022-03-10', '2022-03-15', { tags: TL('慢生活', 'slow travel') }),
    P(nyN, nyN, regionName('US'), 'US', 40.71, -74.01, '2025-09-20', '2025-09-26', { tags: TL('出差', 'business') }),
    H(TL('京都虹夕诺雅', 'Hoshinoya Kyoto'), kyotoN, regionName('JP'), 'JP', 35.017, 135.672, '2023-11-18', '2023-11-21', { platform: TL('携程', 'Trip.com'), confirmation: 'DEMO1234', rating: '5' }),
    H(TL('巴黎卢浮宫酒店', 'Hôtel du Louvre'), parisN, regionName('FR'), 'FR', 48.863, 2.335, '2024-05-02', '2024-05-07', { platform: 'Booking.com' }),
    H(TL('纽约时代广场万豪', 'New York Marriott Marquis'), nyN, regionName('US'), 'US', 40.759, -73.986, '2025-09-20', '2025-09-26', { platform: TL('万豪 Marriott', 'Marriott') }),
    F('NH922', 'PVG', 'HND', '2023-11-14'), F('MU516', 'KIX', 'PVG', '2023-11-22'), F('AF111', 'PVG', 'CDG', '2024-05-02'), F('LX19', 'ZRH', 'PEK', '2024-05-10'), F('CA981', 'PEK', 'JFK', '2025-09-20'), F('CA982', 'JFK', 'PEK', '2025-09-26'),
    ['plans', { id: uid(), createdAt: Date.now(), name: TL('冰岛环岛', 'Iceland Ring Road'), country: regionName('IS'), countryCode: 'IS', lat: 64.15, lng: -21.94, whenType: 'year', whenValue: '2027', priority: '3', note: TL('示例数据：看极光、泡蓝湖', 'Sample data: northern lights, Blue Lagoon'), who: TL('伴侣', 'partner') }],
    ['plans', { id: uid(), createdAt: Date.now(), name: TL('马丘比丘', 'Machu Picchu'), country: regionName('PE'), countryCode: 'PE', lat: -13.16, lng: -72.55, whenType: 'age', whenValue: '40', priority: '2', note: TL('示例数据：走一次印加古道', 'Sample data: hike the Inca Trail') }],
    ['plans', { id: uid(), createdAt: Date.now(), name: TL('南极半岛', 'Antarctic Peninsula'), country: regionName('AQ'), countryCode: 'AQ', lat: -64.8, lng: -62.8, whenType: 'someday', whenValue: '', priority: '3', note: SD }],
    ['members', memberMerge({ id: uid(), createdAt: Date.now() }, { kind: 'airline', program: TL('国航凤凰知音', 'Air China PhoenixMiles'), memberNo: 'CA000000000', tier: TL('金卡', 'Gold'), tierExpiry: '2027-03-31', points: 58200, qualify: [{ label: TL('定级里程', 'Qualifying miles'), current: 23400, target: 40000 }, { label: TL('定级航段', 'Qualifying segments'), current: 12, target: 30 }], note: SD }, TL('示例', 'sample'))],
    ['members', memberMerge({ id: uid(), createdAt: Date.now() }, { kind: 'hotel', program: TL('万豪旅享家 Marriott Bonvoy', 'Marriott Bonvoy'), memberNo: '000000000', tier: TL('白金卡', 'Platinum Elite'), tierExpiry: '2027-02-28', points: 126000, pointsExpiry: '', qualify: [{ label: TL('今年房晚', 'Nights this year'), current: 31, target: 50 }], note: SD }, TL('示例', 'sample'))],
    ['journal', { id: uid(), createdAt: Date.now(), date: '2023-11-19', title: TL('清水寺的清晨（示例）', 'Morning at Kiyomizu-dera (sample)'), placeId: kyoto[1].id, body: TL('六点出门，石板路上几乎没有人。阳光一点点照到舞台上，整面山都是红的。', 'Out at six; the stone lanes were almost empty. The sun crept onto the wooden stage and the whole hillside turned red.') }]];
  await upsertMany(items);
  setTimeout(fitAll, 200); toast('已加载示例数据，可以随时删除');
}

/* =================== 锁屏 =================== */
const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
let spotIndex = dayOfYear % SPOTS.length;
function lockPref() { try { return localStorage.getItem('wanderlog.lock') !== 'off'; } catch { return true; } }
function setSpot(i) {
  spotIndex = (i + SPOTS.length) % SPOTS.length;
  const s = inspL(SPOTS[spotIndex]), c = PHOTO_CREDITS[s.img];
  $('#lockImg').src = imgSrc(s.img); $('#lockImg').alt = s.where;
  $('#lockName').textContent = s.name;
  $('#lockWhere').textContent = `${s.country} · ${s.where}`;
  $('#lockDesc').textContent = s.desc;
  $('#lockCredit').innerHTML = c ? `${tr('照片：')}<a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(c[0])}" target="_blank" rel="noopener">${esc(c[1] || 'Wikimedia Commons')}</a> · ${esc(c[2])}` : '';
  const liked = db.plans.some(p => p.name === s.name || p.name === s.zhName);
  const likeBtn = $('[data-act=lock-like]'); likeBtn.textContent = tr(liked ? '已在你的清单里' : '喜欢，加入人生清单'); likeBtn.disabled = liked;
  $('#bannerImg').src = imgSrc(s.img, true); $('#bannerTag').textContent = s.name;
  const im = $('#lockImg'); im.style.animation = 'none'; void im.offsetWidth; im.style.animation = '';
}
function tickClock() {
  const d = new Date();
  $('#lockTime').textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  $('#lockDate').textContent = d.toLocaleDateString(LOC(), { month: 'long', day: 'numeric', weekday: 'long' });
}
function showLock(i) { if (i != null) setSpot(i); tickClock(); const l = $('#lock'); l.classList.remove('leaving'); l.hidden = false; }
function hideLock() { const l = $('#lock'); if (l.hidden) return; l.classList.add('leaving'); setTimeout(() => { l.hidden = true; }, 700); }
setInterval(tickClock, 15000);
(() => {
  const l = $('#lock'); let y0 = null;
  l.addEventListener('click', e => { if (!e.target.closest('.info, button, a')) hideLock(); });
  l.addEventListener('wheel', e => { if (e.deltaY > 10) hideLock(); }, { passive: true });
  l.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, { passive: true });
  l.addEventListener('touchend', e => { if (y0 != null && y0 - e.changedTouches[0].clientY > 40) hideLock(); y0 = null; }, { passive: true });
})();

/* =================== 事件 =================== */
function updateSiteLinks() {
  const a = $('#qfSite'); if (a) { const s = airlineSite({ flightNo: $('#qfNo').value.trim().toUpperCase(), airline: $('#qfAirline').value }); a.hidden = !s; if (s) a.href = s; }
  const h = $('#qhSite'); if (h) { const s = platformSite($('#qhPlat').value.trim()); h.hidden = !s; if (s) h.href = s; }
}
async function quickAdd(type, lat, lng, cc) {
  map.closePopup();
  cc = cc || pointCC(lat, lng);
  const info = { lat: +(+lat).toFixed(5), lng: +(+lng).toFixed(5), countryCode: cc, country: regionName(cc) };
  openForm(type, null, type === 'hotels' ? info : { ...info, name: '' });
  const r = await reverseLookup(info.lat, info.lng);
  if (r && formCtx?.type === type) fillLoc({ name: type === 'hotels' ? '' : r.name, city: r.city, province: r.province, country: r.country, countryCode: String(r.countryCode || cc).toUpperCase() }, true);
}
const ACTIONS = {
  tab: t => { if ($('#pasteText')) pasteDraft = $('#pasteText').value; currentTab = t.dataset.tab; renderView(); $('#view').scrollTop = 0; },
  add: t => openForm(t.dataset.type),
  edit: (t, e) => { e.stopPropagation(); map.closePopup(); openForm(t.dataset.type, t.dataset.id); },
  del: (t, e) => { e.stopPropagation(); deleteRec(t.dataset.type, t.dataset.id); },
  fly: (t, e) => { if (e.target.closest('a')) return; const lat = num(t.dataset.lat), lng = num(t.dataset.lng); if (lat == null) return; flyTo(lat, lng, +(t.dataset.z || 7)); },
  fit: () => fitAll(),
  'close-modal': () => closeModal(),
  'add-journal': (t, e) => { e.stopPropagation(); map.closePopup(); openForm('journal', null, { placeId: t.dataset.id, date: findRec('places', t.dataset.id)?.dateFrom || todayISO() }); },
  'plan-done': (t, e) => {
    e.stopPropagation(); map.closePopup();
    const p = findRec('plans', t.dataset.id); if (!p) return;
    openForm('places', null, { name: p.name, city: p.city, country: p.country, countryCode: p.countryCode, lat: p.lat, lng: p.lng, dateFrom: todayISO(), note: p.note, with: p.who },
      async () => { await upsert('plans', { ...findRec('plans', p.id), done: true, doneDate: todayISO() }); toast('恭喜，又实现了一个旅行梦想！'); });
  },
  'toggle-done': () => { showDonePlans = !showDonePlans; renderView(); },
  'quick-add': t => quickAdd(t.dataset.type, +t.dataset.lat, +t.dataset.lng),
  'region-add': t => {
    map.closePopup();
    let p = {}; try { p = JSON.parse(t.dataset.preset || '{}'); } catch { /* 忽略 */ }
    openForm(t.dataset.type, null, p);
  },
  'loc-search': () => locSearch(),
  'loc-choose': t => { const r = locResults[+t.dataset.i]; if (r) { fillLoc(r); $('#locResults').innerHTML = `<span class="muted small">${tr('已选择：')}${esc(r.display || r.name)}</span>`; map.flyTo(GEO.toMap(+r.lat, +r.lng), Math.min(map.getMaxZoom(), GEO.tiles() ? 11 : 6)); } },
  'loc-pick': () => startPick(info => { $('#modal').hidden = false; fillLoc(info, true); }),
  'pick-cancel': () => endPick(true),
  sample: () => loadSample(),
  wipe: async () => {
    if (!(await ask('确定清空你的全部记录吗？此操作无法撤销，建议先导出备份。', { yes: '清空', danger: true }))) return;
    removeAll();
    toast('已清空');
  },
  export: () => exportBackup(),
  'save-birth': () => { db.settings.birthYear = $('#sBirth').value.trim(); persistSettings(); toast('已保存'); },
  'parse-rule': () => parseRules(),
  'parse-ai': t => parseAI(t),
  'file-rm': t => { filesOf(t.dataset.target).splice(+t.dataset.i, 1); renderView(); },
  'mem-ai': t => parseAI(t, 'members'),
  bridge: t => openBridge(t.dataset.target, t.dataset.id),
  'perks-ai': async t => {
    const m = findRec('members', t.dataset.id); if (!m) return;
    if (!aiReady()) return toast(aiErrMsg({ code: 'not_configured' }), 5000);
    setBusy(t, true, TL('AI 整理中', 'Working'));
    try { savePerks(m.id, await ai(PERKS_PROMPT(m), { tier: 'default' })); }
    catch (e) { toast(aiErrMsg(e), 5000); setBusy(t, false); }
  },
  'bridge-close': () => { $('#bridge').hidden = true; },
  'bridge-go': () => bridgeApply(),
  'bridge-copy': async () => {
    const ta = $('#brPrompt');
    try { await navigator.clipboard.writeText(ta.value); toast('已复制，去 AI 对话里粘贴吧'); } catch { ta.focus(); ta.select(); toast('请按 Ctrl+C（手机上长按）复制'); }
  },
  mno: t => { const id = t.dataset.id; shownNo.has(id) ? shownNo.delete(id) : shownNo.add(id); renderView(); },
  mhist: (t, e) => {
    e.preventDefault();
    const m = findRec('members', t.dataset.id); if (!m) return;
    ask((m.history || []).map(h => `${h.d}　${h.tier || '—'}　${h.points !== '' && h.points != null ? h.points + ' ' + unitL(m.pointsUnit) : ''}${h.src ? '　（' + tr(h.src) + '）' : ''}`).join('\n'), { title: `「${m.program}」${TL('的变化记录', ' history')}`, yes: '关闭', no: '' });
  },
  'mem-update': () => { $('#memImport')?.scrollIntoView({ behavior: 'smooth' }); toast('把最新的会员页截图拖进来，会自动更新这张卡'); },
  'cand-import': t => { setBusy(t, true, '导入中'); importCandidates().finally(() => setBusy(t, false)); },
  'cand-clear': () => { pending = { places: [], hotels: [], flights: [], memberships: [] }; renderCandidates(); },
  'qf-save': () => qfSave(), 'qf-ai': t => qfAI(t), 'qh-save': t => qhSave(t), 'bulk-add': t => bulkAdd(t),
  'ai-inspire': t => aiInspire(t),
  'insp-add': t => { const list = t.dataset.src === 'ai' ? aiSuggestions : inspList; const i = list?.[+t.dataset.i]; if (i) { addInspToPlan(i); i.planned = true; } },
  'insp-tag': t => { inspFilter.tag = inspFilter.tag === t.dataset.tag ? '' : t.dataset.tag; renderView(); },
  'insp-season': () => { inspFilter.season = !inspFilter.season; renderView(); },
  'insp-unvisited': () => { inspFilter.unvisited = !inspFilter.unvisited; renderView(); },
  'insp-random': () => {
    const pool = INSP.filter(i => !isVisitedNear(i.lat, i.lng)), arr = pool.length ? pool : INSP;
    const i0 = arr[Math.floor(Math.random() * arr.length)], i = inspL(i0);
    if (i0.img) return showLock(SPOTS.indexOf(i0));
    flyTo(i.lat, i.lng, 5);
    L.popup().setLatLng([i.lat, i.lng]).setContent(tr(`<div class="pop-t">${esc(i.name)} ${ccTag(i.cc)}</div><div class="pop-s">${esc(i.country)} · 适合 ${i.months.join('、')} 月</div><div class="pop-n">${esc(i.desc)}</div>`)).openOn(map);
  },
  'lock-open': t => showLock(t.dataset.spot != null ? +t.dataset.spot : spotIndex),
  'lock-enter': () => hideLock(),
  'lock-next': () => setSpot(spotIndex + 1 + Math.floor(Math.random() * (SPOTS.length - 1))),
  'lock-like': async () => { await addInspToPlan(inspL(SPOTS[spotIndex])); setSpot(spotIndex); },
  // ---------- AI 设置 ----------
  'ai-save': () => { saveAIForm(); toast(TL('已保存 AI 设置', 'AI settings saved')); renderView(); },
  'ai-test': async t => {
    saveAIForm();
    setBusy(t, true, TL('测试中', 'Testing'));
    try { const ms = await AIX.test(); toast(TL(`连接成功（${(ms / 1000).toFixed(1)} 秒）：${AIX.label()}`, `Connected in ${(ms / 1000).toFixed(1)}s: ${AIX.label()}`), 4000); renderView(); }
    catch (e) { toast(aiErrMsg(e), 7000); setBusy(t, false); }
  },
  'ai-models': async t => {
    saveAIForm();
    setBusy(t, true, TL('读取中', 'Loading'));
    try {
      aiModelList = await AIX.listModels();
      $('#dl-models').innerHTML = aiModelList.map(m => `<option value="${esc(m)}">`).join('');
      toast(aiModelList.length ? TL(`找到 ${aiModelList.length} 个模型，点模型输入框即可选择`, `Found ${aiModelList.length} models: pick one in the model box`) : TL('没有读到模型列表', 'No models returned'), 4000);
    } catch (e) { toast(aiErrMsg(e), 6000); }
    setBusy(t, false);
  },
  'ai-clear': async (t, e) => {
    e.preventDefault();
    if (!(await ask(TL('清除这个浏览器里保存的所有 AI API Key？', 'Remove all AI API keys saved in this browser?'), { yes: TL('清除', 'Clear'), danger: true }))) return;
    AIX.clearKeys(); renderView(); toast(TL('已清除', 'Cleared'));
  },
  // ---------- 云同步 ----------
  'sync-connect': async t => {
    const token = ($('#syncToken')?.value || '').trim(), pass = $('#syncPass')?.value || '';
    if (!token) return toast(TL('请先粘贴 GitHub 令牌', 'Paste a GitHub token first'));
    setBusy(t, true, TL('连接中', 'Connecting'));
    try {
      const r = await SYNC.connect({ token, pass });
      toast(r.existed ? TL('已连接，并合并了云端已有的记录', 'Connected and merged your existing cloud records') : TL('已连接：记录会自动同步到你的 GitHub Gist', 'Connected: records now sync to your GitHub gist'), 5000);
    } catch (e) { SYNC.disconnect(); toast(SYNC.errMsg(e), 6000); }
    setBusy(t, false); renderView(); setSync();
  },
  'sync-now': async t => { setBusy(t, true, TL('同步中', 'Syncing')); await SYNC.syncNow(); setBusy(t, false); renderView(); },
  'sync-off': async () => {
    if (!(await ask(TL('断开云同步？这个浏览器里的记录会保留，GitHub 上的 Gist 也不会删除。', 'Disconnect cloud sync? Records in this browser stay, and the gist on GitHub is not deleted.'), { yes: TL('断开', 'Disconnect') }))) return;
    SYNC.disconnect(); renderView(); setSync();
  },
  'sync-pass': async () => {
    const ok = await ask(TL('输入新的同步密码（留空表示不加密）。所有设备都要使用同一个密码；忘记后无法解密。', 'Enter a new sync password (leave empty for no encryption). Use the same password on every device; it cannot be recovered.'), { title: TL('同步密码', 'Sync password'), yes: TL('保存', 'Save'), extra: '<input id="newPass" type="password" autocomplete="new-password" style="margin-bottom:12px">' });
    if (!ok) return;
    SYNC.setPass($('#newPass')?.value || ''); await SYNC.syncNow(); renderView();
  },
  // ---------- 旅友墙 ----------
  'share-link': async () => { saveProfile(); copyText(await SYNC.shareLink(), TL('分享链接已复制，发给朋友吧', 'Share link copied: send it to a friend')); },
  'share-gist': async t => {
    saveProfile(); setBusy(t, true, TL('发布中', 'Publishing'));
    try { await SYNC.publishPublic(); db.settings.shareCommunity = true; persistSettings(); copyText(SYNC.gistLink(), TL('已发布，自动更新链接已复制', 'Published: auto-updating link copied')); }
    catch (e) { toast(SYNC.errMsg(e), 5000); }
    setBusy(t, false); renderView();
  },
  'share-gist-copy': () => copyText(SYNC.gistLink(), TL('链接已复制', 'Link copied')),
  'share-gist-rm': async () => {
    if (!(await ask(TL('停止公开并删除公开摘要 Gist？朋友那边会保留最后一次看到的数据。', 'Unpublish and delete the public summary gist? Friends keep the last copy they saw.'), { yes: TL('停止公开', 'Unpublish'), danger: true }))) return;
    await SYNC.unpublish(); db.settings.shareCommunity = false; persistSettings(); renderView();
  },
  'friend-add': async t => {
    const v = ($('#friendLink')?.value || '').trim(); if (!v) return toast(TL('请粘贴朋友的链接', 'Paste your friend\'s link'));
    setBusy(t, true, TL('读取中', 'Loading'));
    try {
      const u = new URL(v, location.href);
      const h = u.hash.match(/[#&]friend=([^&]+)/), q = u.searchParams.get('friend');
      if (h) await addFriend('link', await SYNC.unpack(decodeURIComponent(h[1])));
      else if (q && /^gist:[0-9a-f]{20,40}$/i.test(q)) await addFriend(q, await SYNC.fetchPublic(q.slice(5)));
      else throw new Error('bad link');
      renderAll();
    } catch { toast(TL('这个链接不是旅迹的分享链接，或已失效', 'This isn\'t a valid share link, or it has expired'), 4500); }
    setBusy(t, false);
  },
  'friend-rm': async t => {
    const f = db.friends.find(x => x.id === t.dataset.id); if (!f) return;
    if (!(await ask(TL(`从旅友墙移除「${f.name}」？`, `Remove ${f.name} from your wall?`), { yes: TL('移除', 'Remove'), danger: true }))) return;
    db.friends = db.friends.filter(x => x.id !== f.id); db.deleted['friends:' + f.id] = Date.now(); shownPeople.delete(f.id); persist(); renderAll();
  },
  'friend-refresh': async t => { setBusy(t, true, TL('刷新中', 'Refreshing')); const n = await refreshFriends(); setBusy(t, false); renderAll(); toast(TL(`已刷新 ${n} 位旅友`, `Refreshed ${n} friends`)); },
  'people-toggle': t => { const id = t.dataset.id; shownPeople.has(id) ? shownPeople.delete(id) : shownPeople.add(id); renderAll(); if (shownPeople.has(id)) fitAll(); },
  'lang-toggle': () => { applyLang(isEN() ? 'zh' : 'en'); toast(TL('已切换为中文', 'Switched to English')); },
  'people-all': () => { if (shownPeople.size) shownPeople.clear(); else db.friends.forEach(p => shownPeople.add(p.id)); renderAll(); if (shownPeople.size) fitAll(); },
};
function saveAIForm() {
  const v = id => ($('#' + id)?.value ?? '').trim();
  const patch = { model: v('aiModel'), quickModel: v('aiQuick'), visionModel: v('aiVisionM'), base: v('aiBase'), proxy: v('aiProxy') };
  if ($('#aiKey')) patch.key = $('#aiKey').value.trim();
  const vis = $('#aiVisionOn');
  if (vis) {
    const p = AIX.PROVIDERS[AIX.cfg().provider];
    // 新填了图片模型 → 视为能识别图片；否则勾选框与默认一致时不覆盖
    if (patch.visionModel && patch.visionModel !== AIX.cfg().visionModel) patch.vision = null;
    else patch.vision = vis.checked === !!(p?.vision || patch.visionModel) ? null : vis.checked;
  }
  AIX.update(patch);
}
function saveProfile() {
  const n = $('#sNick'), c = $('#sColor'); let ch = false;
  if (n && n.value.trim() !== (db.settings.nickname || '')) { db.settings.nickname = n.value.trim().slice(0, 24); ch = true; }
  if (c && c.value !== (db.settings.color || '')) { db.settings.color = c.value; ch = true; }
  if (ch) persistSettings();
}
async function copyText(txt, msg) {
  try { await navigator.clipboard.writeText(txt); toast(msg, 4000); }
  catch { await ask(TL('请复制下面的内容：', 'Copy the text below:'), { title: TL('复制', 'Copy'), yes: TL('关闭', 'Close'), no: '', extra: `<textarea rows="4" readonly style="margin-bottom:12px" onclick="this.select()">${esc(txt)}</textarea>` }); }
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t) return;
  const fn = ACTIONS[t.dataset.act];
  if (fn) { if (t.tagName === 'BUTTON' || t.getAttribute('href') === '#') e.preventDefault(); fn(t, e); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.filter) { const type = t.dataset.filter; filters[type] = t.value; $('#list-' + type).innerHTML = listBody(type, listItems(type)); }
  else if (t.dataset.cand) { const [k, i, f] = t.dataset.cand.split('|'); pending[k][+i][f] = t.value; }
  else if (['qfNo', 'qhPlat'].includes(t.id)) updateSiteLinks();
  else if (t.id === 'pasteText') pasteDraft = t.value;
  else if (t.id === 'memText') memDraft = t.value;
  else if (t.id === 'f_program') updateTiers(t.value);
});
function updateTiers(program) {
  const p = guessProgram(program);
  $('#dl-tiers').innerHTML = (p ? progTiers(p) : [...new Set(PROGRAMS.flatMap(x => progTiers(x)))]).map(t => `<option value="${esc(t)}">`).join('');
  const kind = $('#f_kind'); if (p && kind && formCtx && !formCtx.id) kind.value = p.kind;
}
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.files) { handleFiles([...t.files], t.dataset.files); }
  else if (t.id === 'bkFile' && t.files[0]) importBackup(t.files[0]);
  else if (t.dataset.candSel) { const [k, i] = t.dataset.candSel.split('|'); pending[k][+i]._sel = t.checked; }
  else if (t.dataset.layer) { layerVis[t.dataset.layer] = t.checked; renderMap(); }
  else if (t.id === 'yearSel') { mapYear = t.value; renderMap(); setTimeout(fitAll, 50); }
  else if (t.dataset.whenType !== undefined) { t.closest('.field').nextElementSibling.querySelector('input').outerHTML = whenInput(t.value, ''); }
  else if (t.id === 'aiProv') { saveAIForm(); AIX.setProvider(t.value); renderView(); }
  else if (t.dataset.basemap !== undefined) setBasemap(t.value);
  else if (t.id === 'sNick' || t.id === 'sColor') saveProfile();
  else if (t.id === 'langSel') { db.settings.lang = t.value; persistSettings(); applyLang(t.value); }
  else if (t.id === 'lockToggle') { try { localStorage.setItem('wanderlog.lock', t.checked ? 'on' : 'off'); } catch { /* 忽略 */ } }
  else if (t.id === 'qfAirline') updateSiteLinks();
});
document.addEventListener('keydown', e => {
  if (!$('#lock').hidden && ['Enter', ' ', 'Escape', 'ArrowUp'].includes(e.key) && !e.target.closest('button')) { e.preventDefault(); hideLock(); return; }
  if (e.key === 'Escape') { if (!$('#dialog').hidden) $('#dlgNo').hidden ? $('#dlgYes').click() : $('#dlgNo').click(); else if (!$('#bridge').hidden) $('#bridge').hidden = true; else if (pickCb) endPick(true); else if (!$('#modal').hidden) closeModal(); }
  if (e.key === 'Enter' && e.target.dataset?.locInput !== undefined) { e.preventDefault(); locSearch(); }
});
document.addEventListener('dragover', e => { const d = e.target.closest?.('.drop[data-drop]'); if (d) { e.preventDefault(); d.classList.add('over'); } });
document.addEventListener('dragleave', e => { const d = e.target.closest?.('.drop[data-drop]'); if (d) d.classList.remove('over'); });
document.addEventListener('drop', e => { const d = e.target.closest?.('.drop[data-drop]'); if (!d) return; e.preventDefault(); d.classList.remove('over'); handleFiles([...e.dataTransfer.files], d.dataset.drop); });
document.addEventListener('toggle', e => { const d = e.target; if (d.classList?.contains('perks')) d.open ? openPerks.add(d.dataset.id) : openPerks.delete(d.dataset.id); else if (d.classList?.contains('cty')) { d.open ? openCountries.add(d.dataset.cc) : openCountries.delete(d.dataset.cc); if (d.open) zoomToCountry(d.dataset.cc); } }, true);
// 在导入页或会员页直接粘贴截图（Ctrl+V）
document.addEventListener('paste', e => {
  if (!['import', 'members'].includes(currentTab) || !$('#modal').hidden) return;
  const imgs = [...(e.clipboardData?.files || [])].filter(f => f.type.startsWith('image/'));
  if (imgs.length) { e.preventDefault(); handleFiles(imgs.map((f, i) => new File([f], `粘贴的截图 ${filesOf(currentTab === 'members' ? 'members' : 'import').length + i + 1}.png`, { type: f.type })), currentTab === 'members' ? 'members' : 'import'); }
});
$('#modalForm').addEventListener('submit', submitForm);
$('#modal').addEventListener('mousedown', e => { if (e.target.id === 'modal') closeModal(); });
// 主题切换时重绘地图颜色
const restyle = () => { if (!map) return; GEO.apply(map); if (baseLayer) baseLayer.setStyle(baseStyle); drawGraticule(); renderMap(); };
// 展开某个国家的足迹明细时，地图移到这个国家
function zoomToCountry(cc) {
  const f = worldFeatures?.find(x => featCC(x) === cc); if (!f || !f._bbox) return;
  const pts = [...db.places, ...db.hotels].filter(r => hasXY(r) && recCC(r) === cc).map(r => GEO.toMap(+r.lat, +r.lng));
  const b = pts.length ? L.latLngBounds(pts) : L.latLngBounds([[f._bbox[1], f._bbox[0]], [f._bbox[3], f._bbox[2]]]);
  map.flyToBounds(b.pad(0.25), { maxZoom: GEO.tiles() ? 9 : 6, paddingTopLeft: [panelOffset(), 60], paddingBottomRight: [20, 20], duration: 0.8 });
}
try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', restyle); } catch { /* 忽略 */ }
new MutationObserver(restyle).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

/* =================== 语言切换 =================== */
// 页面里固定的文字（锁屏、地图控件、弹窗外框）：记下原文，按当前语言重新翻译
const STATIC_ROOTS = ['#lock', '#mapWrap .map-ctl', '#pickBanner', '#panel .banner-in', '#sync', '#modal .modal-head', '#bridge', '#dialog'];
const SKIP_IDS = new Set(['langBtn', 'lockName', 'lockWhere', 'lockDesc', 'lockCredit', 'lockTime', 'lockDate', 'bannerTag', 'syncText', 'brPrompt', 'brAnswer', 'brNote', 'dlgMsg', 'dlgTitle', 'dlgExtra', 'modalTitle', 'yearSel', 'baseSel']);
const staticText = new Map(), staticAttr = new Map();
function translateStatic() {
  STATIC_ROOTS.forEach(sel => $$(sel).forEach(root => {
    const walk = el => {
      if (el.id && SKIP_IDS.has(el.id)) return;
      ['placeholder', 'aria-label', 'title'].forEach(a => {
        if (!el.hasAttribute?.(a)) return;
        const k = el; if (!staticAttr.has(k)) staticAttr.set(k, {});
        const store = staticAttr.get(k); if (!(a in store)) store[a] = el.getAttribute(a);
        el.setAttribute(a, tr(store[a]));
      });
      el.childNodes.forEach(n => {
        if (n.nodeType === 3) { if (!staticText.has(n)) staticText.set(n, n.nodeValue); n.nodeValue = tr(staticText.get(n)); }
        else if (n.nodeType === 1) walk(n);
      });
    };
    walk(root);
  }));
  document.title = TL('旅迹', 'Lüji');
  document.documentElement.lang = TL('zh-CN', 'en');
}
function fillBaseSel() {
  const sel = $('#baseSel'); if (!sel) return;
  sel.innerHTML = GEO.options(true).map(([k, l]) => `<option value="${k}" ${k === GEO.key() ? 'selected' : ''}>${esc(l)}</option>`).join('');
  sel.title = GEO.options().find(([k]) => k === GEO.key())?.[1] || '';
}
// <html lang> 和右上角的切换按钮跟随当前语言
function setHtmlLang() {
  document.documentElement.lang = isEN() ? 'en' : 'zh-CN';
  const b = $('#langBtn'); if (b) { b.textContent = isEN() ? '中文' : 'English'; b.lang = isEN() ? 'zh-CN' : 'en'; }
}
// 第一次打开（还没选过语言）时显示语言选择页；选完才继续
function chooseLang() {
  let chosen = true; try { chosen = !!localStorage.getItem('wanderlog.lang'); } catch { /* 忽略 */ }
  const gate = $('#langGate');
  if (chosen || !gate) return Promise.resolve(LANG);
  gate.hidden = false;
  setTimeout(() => gate.querySelector('[data-lang-pick]')?.focus(), 50);
  return new Promise(resolve => {
    gate.addEventListener('click', e => {
      const b = e.target.closest('[data-lang-pick]'); if (!b) return;
      const v = b.dataset.langPick;
      if (v === LANG) { try { localStorage.setItem('wanderlog.lang', v); } catch { /* 忽略 */ } } else applyLang(v);
      gate.hidden = true; resolve(v);
    });
  });
}
function applyLang(v) {
  if (v !== 'zh' && v !== 'en') return;
  LANG = v;
  try { localStorage.setItem('wanderlog.lang', v); } catch { /* 忽略 */ }
  setHtmlLang();
  setRegion(); translateStatic(); fillDatalists(); setSpot(spotIndex); tickClock(); setSync();
  if (map) { map.attributionControl.removeAttribution(map._attrText || ''); map._attrText = tr('边界 © Natural Earth · 照片 Wikimedia Commons'); map.attributionControl.addAttribution(map._attrText); GEO.apply(map); }
  fillBaseSel();
  renderAll();
}

