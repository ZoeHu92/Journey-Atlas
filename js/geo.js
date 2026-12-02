'use strict';
/* 旅迹 · 地图增强
 * - 在线底图：Esri 浅色 / 街道 / 卫星、高德、OpenStreetMap（都不需要 API Key），或离线矢量
 * - 坐标系：记录统一用 WGS-84；高德底图在中国境内用 GCJ-02，显示和点选时自动换算
 * - 地点搜索与逆地理编码：OpenStreetMap Nominatim（备用 Photon），不需要 API Key
 * - 省级边界（Natural Earth admin-1，随网页附带）和中国地级市边界（阿里云 DataV.GeoAtlas，按需加载）
 */
const GEO = (() => {
  const LS_BASEMAP = 'wanderlog.basemap';
  const OSM_ATTR = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
  const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
  const ESRI_ATTR = 'Tiles © <a href="https://www.esri.com/" target="_blank" rel="noopener">Esri</a> — Esri, HERE, Garmin, © OpenStreetMap contributors, and the GIS user community';
  const BASEMAPS = {
    // 浅色底图：不需要 API Key；深色模式自动换深灰版
    light: { zh: '浅色地图（Esri）', en: 'Light (Esri)', url: ESRI + 'Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', dark: ESRI + 'Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', labels: ESRI + 'Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}', labelsDark: ESRI + 'Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}', attr: ESRI_ATTR, maxZoom: 18, maxNative: 16 },
    street: { zh: '街道地图（Esri）', en: 'Streets (Esri)', url: ESRI + 'World_Street_Map/MapServer/tile/{z}/{y}/{x}', attr: ESRI_ATTR, maxZoom: 19, dim: true },
    amap: { zh: '高德地图（中国大陆推荐）', en: 'AutoNavi / Amap (best in mainland China)', url: 'https://webrd0{s}.is.autonavi.com/appmaptile?lang={lang}&size=1&scale=1&style=8&x={x}&y={y}&z={z}', subdomains: '1234', attr: '© 高德地图 AutoNavi', gcj: true, maxZoom: 18, minNative: 3, dim: true },
    osm: { zh: 'OpenStreetMap 标准', en: 'OpenStreetMap standard', url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attr: OSM_ATTR, maxZoom: 19, dim: true },
    esri: { zh: '卫星影像（Esri）', en: 'Satellite (Esri)', url: ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', labels: ESRI + 'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', attr: 'Imagery © Esri, Maxar, Earthstar Geographics', maxZoom: 18 },
    vector: { zh: '简洁矢量（离线）', en: 'Minimal vector (offline)', url: null, attr: '', maxZoom: 10 },
  };
  const inCNZone = () => { try { return /^Asia\/(Shanghai|Urumqi|Chongqing|Chungking|Harbin|Kashgar)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone); } catch { return false; } };
  const DEFAULT = inCNZone() ? 'amap' : 'light';
  // 以前存的 carto 已不能免费使用 → 自动改用默认底图
  let key = (() => { try { const v = localStorage.getItem(LS_BASEMAP); if (BASEMAPS[v]) return v; } catch { /* 忽略 */ } return DEFAULT; })();
  const failed = new Set(); let failCb = null, watch = null, fellFrom = null;
  let tileLayers = [];
  const cur = () => BASEMAPS[key];
  const tiles = () => !!cur().url;
  const isDark = () => document.documentElement.dataset.theme === 'dark' || (document.documentElement.dataset.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);

  function apply(m) {
    tileLayers.forEach(l => m.removeLayer(l)); tileLayers = [];
    clearTimeout(watch?.timer); watch = null;
    const b = cur();
    document.body.classList.toggle('has-tiles', !!b.url);
    document.body.classList.toggle('dim-tiles', !!b.dim);
    m.setMaxZoom(b.maxZoom);
    if (m.getZoom() > b.maxZoom) m.setZoom(b.maxZoom);
    if (!b.url) return;
    const dark = isDark();
    const opt = { subdomains: b.subdomains || 'abc', maxZoom: b.maxZoom, maxNativeZoom: b.maxNative || b.maxZoom, minNativeZoom: b.minNative || 0, attribution: b.attr, lang: isEN() ? 'en' : 'zh_cn', crossOrigin: true, detectRetina: false };
    const main = L.tileLayer(dark && b.dark ? b.dark : b.url, opt).addTo(m);
    tileLayers.push(main);
    const lab = dark && b.labelsDark ? b.labelsDark : b.labels;
    if (lab) tileLayers.push(L.tileLayer(lab, { ...opt, attribution: '', pane: 'labels' }).addTo(m));
    watchTiles(main, key, m);
  }
  // 底图加载不出来（被墙、离线、服务停用）时，本次临时换一个能用的
  function watchTiles(layer, k, m) {
    const w = watch = { start: 0, ok: 0, bad: 0, timer: null };
    const fail = () => {
      if (watch !== w || w.ok) return;
      watch = null; failed.add(k);
      const next = [DEFAULT, 'light', 'amap', 'street', 'osm', 'vector'].find(x => x !== k && !failed.has(x) && BASEMAPS[x]) || 'vector';
      fellFrom ||= k; key = next; apply(m);
      failCb && failCb(fellFrom, next);
    };
    layer.on('tileloadstart', () => { w.start++; if (!w.timer) w.timer = setTimeout(fail, 15000); });
    layer.on('tileload', () => { w.ok++; clearTimeout(w.timer); });
    layer.on('tileerror', () => { if (++w.bad >= 4) fail(); });
  }
  const onFail = fn => { failCb = fn; };
  function set(k, m) {
    if (!BASEMAPS[k]) return;
    key = k; failed.delete(k); fellFrom = null; try { localStorage.setItem(LS_BASEMAP, k); } catch { /* 忽略 */ }
    if (m) apply(m);
  }
  const SHORT = { light: ['浅色', 'Light'], street: ['街道', 'Streets'], amap: ['高德', 'Amap'], osm: ['OSM', 'OSM'], esri: ['卫星', 'Satellite'], vector: ['矢量', 'Vector'] };
  const options = short => Object.entries(BASEMAPS).map(([k, b]) => [k, short && SHORT[k] ? SHORT[k][isEN() ? 1 : 0] : isEN() ? b.en : b.zh]);

  /* ---------- GCJ-02（“火星坐标”）换算 ---------- */
  const A = 6378245.0, EE = 0.00669342162296594323, PI = Math.PI;
  const outOfChina = (lat, lng) => lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271;
  function tLat(x, y) {
    let r = -100 + 2 * x + 3 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
    r += (20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2 / 3;
    r += (20 * Math.sin(y * PI) + 40 * Math.sin(y / 3 * PI)) * 2 / 3;
    r += (160 * Math.sin(y / 12 * PI) + 320 * Math.sin(y * PI / 30)) * 2 / 3;
    return r;
  }
  function tLng(x, y) {
    let r = 300 + x + 2 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
    r += (20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2 / 3;
    r += (20 * Math.sin(x * PI) + 40 * Math.sin(x / 3 * PI)) * 2 / 3;
    r += (150 * Math.sin(x / 12 * PI) + 300 * Math.sin(x / 30 * PI)) * 2 / 3;
    return r;
  }
  function wgs2gcj(lat, lng) {
    if (outOfChina(lat, lng)) return [lat, lng];
    let dLat = tLat(lng - 105, lat - 35), dLng = tLng(lng - 105, lat - 35);
    const rad = lat / 180 * PI; let m = Math.sin(rad); m = 1 - EE * m * m; const s = Math.sqrt(m);
    dLat = (dLat * 180) / ((A * (1 - EE)) / (m * s) * PI);
    dLng = (dLng * 180) / (A / s * Math.cos(rad) * PI);
    return [lat + dLat, lng + dLng];
  }
  function gcj2wgs(lat, lng) {
    if (outOfChina(lat, lng)) return [lat, lng];
    let wl = lat, wg = lng;
    for (let i = 0; i < 4; i++) { const [gl, gg] = wgs2gcj(wl, wg); wl -= gl - lat; wg -= gg - lng; }
    return [wl, wg];
  }
  const GCJ_CC = new Set(['CN', 'HK', 'MO', 'TW']);
  // 只有中国境内（含港澳台）的点在高德底图上需要偏移
  const inGcjArea = (lat, lng) => !outOfChina(lat, lng) && (!worldFeatures || GCJ_CC.has(pointCC(lat, lng)));
  const toMap = (lat, lng) => (cur().gcj && inGcjArea(lat, lng) ? wgs2gcj(lat, lng) : [lat, lng]);
  const fromMap = (lat, lng) => {
    if (!cur().gcj || outOfChina(lat, lng)) return [lat, lng];
    const w = gcj2wgs(lat, lng);
    return inGcjArea(w[0], w[1]) ? w : [lat, lng];
  };

  /* ---------- 地点搜索 / 逆地理编码 ---------- */
  let lastNom = 0, nomQueue = Promise.resolve();
  // Nominatim 使用政策：每秒最多 1 次请求
  function nominatim(path) {
    const run = async () => {
      const wait = lastNom + 1100 - Date.now(); if (wait > 0) await sleep(wait);
      lastNom = Date.now();
      const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 12000);
      try {
        const r = await fetch('https://nominatim.openstreetmap.org/' + path, { signal: ctl.signal, headers: { Accept: 'application/json' } });
        if (!r.ok) throw new Error('nominatim ' + r.status);
        return await r.json();
      } finally { clearTimeout(timer); }
    };
    const p = nomQueue.then(run, run); nomQueue = p.catch(() => {}); return p;
  }
  const acceptLang = () => (isEN() ? 'en' : 'zh-CN,zh,en');
  const cityOfAddr = a => a.city || a.town || a.municipality || a.village || a.county || a.state_district || a.region || '';
  const provOfAddr = a => a.state || a.province || a.region || a.state_district || '';
  function fromNom(x) {
    const a = x.address || {};
    const name = x.name || String(x.display_name || '').split(',')[0];
    return { name, display: x.display_name || name, city: cityOfAddr(a) || '', province: provOfAddr(a), country: a.country || '', countryCode: String(a.country_code || '').toUpperCase(), lat: +(+x.lat).toFixed(5), lng: +(+x.lon).toFixed(5), src: 'osm' };
  }
  async function photon(q) {
    const r = await fetch(`https://photon.komoot.io/api/?limit=6&lang=${isEN() ? 'en' : 'default'}&q=${encodeURIComponent(q)}`);
    if (!r.ok) throw new Error('photon ' + r.status);
    const j = await r.json();
    return (j.features || []).map(f => {
      const p = f.properties || {}, [lng, lat] = f.geometry?.coordinates || [];
      return { name: p.name || p.city || q, display: [p.name, p.city, p.state, p.country].filter(Boolean).join(', '), city: p.city || (['city', 'town', 'village'].includes(p.osm_value) ? p.name : '') || p.county || '', province: p.state || '', country: p.country || '', countryCode: String(p.countrycode || '').toUpperCase(), lat: +(+lat).toFixed(5), lng: +(+lng).toFixed(5), src: 'photon' };
    }).filter(x => !isNaN(x.lat));
  }
  async function search(q, limit = 6) {
    q = String(q || '').trim(); if (!q) return [];
    try {
      const r = await nominatim(`search?format=jsonv2&addressdetails=1&limit=${limit}&accept-language=${encodeURIComponent(acceptLang())}&q=${encodeURIComponent(q)}`);
      if (Array.isArray(r) && r.length) return r.map(fromNom);
    } catch { /* 换用 Photon */ }
    try { return (await photon(q)).slice(0, limit); } catch { return []; }
  }
  const revCache = new Map();
  async function reverse(lat, lng) {
    const k = (+lat).toFixed(3) + ',' + (+lng).toFixed(3);
    if (revCache.has(k)) return revCache.get(k);
    const x = await nominatim(`reverse?format=jsonv2&addressdetails=1&zoom=10&accept-language=${encodeURIComponent(acceptLang())}&lat=${lat}&lon=${lng}`);
    if (!x || x.error) return null;
    const a = x.address || {};
    const out = { name: cityOfAddr(a) || x.name || provOfAddr(a) || a.country || '', city: cityOfAddr(a), province: provOfAddr(a), country: a.country || '', countryCode: String(a.country_code || '').toUpperCase() };
    revCache.set(k, out);
    return out;
  }

  /* ---------- 省级与城市边界 ---------- */
  const a1 = {};           // cc -> features[] | Promise | false
  let cn = null, cnLoading = null, cnFailAt = 0; // 中国地级市（加载失败后 5 分钟内不再重试）
  const listeners = [];
  const onData = fn => listeners.push(fn);
  let notifyTimer = null;
  const notify = () => { clearTimeout(notifyTimer); notifyTimer = setTimeout(() => { regionCache.clear(); listeners.forEach(f => f()); }, 120); };
  function prep(f) {
    const g = f.geometry; if (!g) return f;
    let a = 180, b = 90, c = -180, d = -90;
    (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).forEach(p => p.forEach(ring => ring.forEach(([x, y]) => { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; })));
    f._bbox = [a, b, c, d];
    f._disp = { type: 'Feature', properties: f.properties, geometry: displayGeom(g) };
    return f;
  }
  const pending = new Map();
  function loadA1(cc) {
    if (!/^[A-Z]{2}$/.test(cc || '')) return Promise.resolve(false);
    if (a1[cc] !== undefined) return Promise.resolve(a1[cc]);
    const p = fetch(`data/admin1/${cc}.json`).then(r => (r.ok ? r.json() : null)).then(t => {
      if (!t || !t.objects?.[cc]) { a1[cc] = false; return false; }
      const fs = topojson.feature(t, t.objects[cc]).features.map(prep);
      a1[cc] = fs; notify(); return fs;
    }).catch(() => { pending.delete(cc); return false; });
    pending.set(cc, p);
    return p;
  }
  const ensureA1 = cc => (a1[cc] !== undefined ? Promise.resolve(a1[cc]) : pending.get(cc) || loadA1(cc));
  const MUNI = { 110000: '北京市', 120000: '天津市', 310000: '上海市', 500000: '重庆市' };
  const CN_SRC = 'https://geo.datav.aliyun.com/areas_v3/bound/100000_full_city.json';
  function ensureCN() {
    if (cn) return Promise.resolve(cn);
    if (!cnLoading && Date.now() - cnFailAt < 300000) return Promise.reject(new Error('datav unavailable'));
    cnLoading ||= fetch(CN_SRC).then(r => { if (!r.ok) throw new Error('datav ' + r.status); return r.json(); }).then(j => {
      cn = (j.features || []).filter(f => {
        const p = f.properties || {}, ad = String(p.adcode || '');
        return /^\d{6}$/.test(ad) && !/^(71|81|82)/.test(ad) && (p.level === 'city' || p.level === 'district');
      }).map(f => {
        const p = f.properties, par = p.parent?.adcode;
        const muni = p.level === 'district' && MUNI[par];
        f.properties = { key: String(muni ? par : p.adcode), name: muni || p.name };
        return prep(f);
      });
      notify(); return cn;
    }).catch(e => { cnLoading = null; cnFailAt = Date.now(); throw e; });
    return cnLoading;
  }
  function ringIn(ring, x, y) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  function contains(f, x, y) {
    const bb = f._bbox; if (!bb || x < bb[0] || x > bb[2] || y < bb[1] || y > bb[3]) return false;
    const g = f._disp?.geometry || f.geometry;
    return (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).some(p => [x, x + 360, x - 360].some(xx => ringIn(p[0], xx, y) && !p.slice(1).some(h => ringIn(h, xx, y))));
  }
  // 点落在海岸线附近（简化后的边界外）时，取附近最近的区域
  function locate(list, lat, lng, tol = 0.25) {
    if (!list || !list.length) return null;
    const hit = list.find(f => contains(f, lng, lat)); if (hit) return hit;
    let best = null, bd = Infinity;
    list.forEach(f => {
      const bb = f._bbox; if (!bb || lng < bb[0] - tol || lng > bb[2] + tol || lat < bb[1] - tol || lat > bb[3] + tol) return;
      const dx = Math.max(bb[0] - lng, 0, lng - bb[2]), dy = Math.max(bb[1] - lat, 0, lat - bb[3]), d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = f; }
    });
    return best;
  }
  const regionCache = new Map();
  // 返回 { cc, a1: 省级 feature | null, city: { key, name } | null, ready: 数据是否齐全 }
  function regionOf(lat, lng, cc) {
    lat = +lat; lng = +lng; cc = cc || pointCC(lat, lng);
    const k = lat.toFixed(3) + ',' + lng.toFixed(3) + ',' + cc;
    if (regionCache.has(k)) return regionCache.get(k);
    const list = a1[cc];
    const prov = Array.isArray(list) ? locate(list, lat, lng) : null;
    let city = null;
    if (cc === 'CN' && cn) { const [gl, gg] = wgs2gcj(lat, lng); const f = locate(cn, gl, gg, 0.15); if (f) city = { key: f.properties.key, name: f.properties.name }; }
    const ready = Array.isArray(list) || list === false;
    const out = { cc, a1: prov, city, ready: ready && (cc !== 'CN' || !!cn) };
    if (out.ready) regionCache.set(k, out);
    return out;
  }
  const a1Name = f => { const p = f?.properties || {}; return (isEN() ? p.en || p.n : p.zh || p.n || p.en) || ''; };
  const a1Key = f => f?.properties?.id || '';
  const cnFeatures = () => cn || [];
  const a1Features = cc => (Array.isArray(a1[cc]) ? a1[cc] : []);
  const cnReady = () => !!cn;

  return { BASEMAPS, options, key: () => key, set, apply, onFail, tiles, cur, toMap, fromMap, wgs2gcj, gcj2wgs, search, reverse, ensureA1, ensureCN, regionOf, a1Name, a1Key, a1Features, cnFeatures, cnReady, onData, locate };
})();
