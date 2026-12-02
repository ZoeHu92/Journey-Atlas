'use strict';
/* 旅迹 · Service Worker：离线打开、加快二次加载。
 * 网页文件：先用缓存打开，同时在后台取最新版本；发布新版本（改 VERSION）后页面会自动刷新一次；
 * 边界数据、照片：缓存优先；地图瓦片、AI、GitHub、地点搜索不经过这里。 */
const VERSION = 'v2'; // 每次发布新版本时改一下，旧缓存会被替换
const SHELL = 'shell-' + VERSION, RUNTIME = 'runtime-' + VERSION;
const PRECACHE = [ "./", "index.html", "css/app.css", "js/data.js", "js/i18n-en.js", "js/geo.js", "js/ai.js", "js/sync.js", "js/app.js", "js/main.js", "vendor/leaflet/leaflet.css", "vendor/leaflet/leaflet.js", "vendor/topojson-client.min.js", "countries.json", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "img/t/angkor.jpg", "img/t/banff.jpg", "img/t/cappadocia.jpg", "img/t/fjord.jpg", "img/t/grandcanyon.jpg", "img/t/guilin.jpg", "img/t/hokkaido.jpg", "img/t/iceland.jpg", "img/t/interlaken.jpg", "img/t/istanbul.jpg", "img/t/kanas.jpg", "img/t/kyoto.jpg", "img/t/lhasa.jpg", "img/t/lisbon.jpg", "img/t/machupicchu.jpg", "img/t/mara.jpg", "img/t/marrakech.jpg", "img/t/petra.jpg", "img/t/prague.jpg", "img/t/queenstown.jpg", "img/t/santorini.jpg", "img/t/uyuni.jpg", "img/t/yading.jpg", "img/t/yellowstone.jpg", "img/t/zhangjiajie.jpg" ];
self.addEventListener('install', e => {
  // cache: 'reload' 绕过浏览器 HTTP 缓存，确保拿到刚发布的文件
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(PRECACHE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== SHELL && k !== RUNTIME).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const DATAV = 'https://geo.datav.aliyun.com/';
async function cacheFirst(req) {
  const hit = await caches.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) (await caches.open(RUNTIME)).put(req, res.clone());
  return res;
}
async function staleWhileRevalidate(req) {
  const cache = await caches.open(SHELL);
  const hit = await cache.match(req, { ignoreSearch: true });
  const net = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
  return hit || (await net) || new Response('offline', { status: 503 });
}
async function networkFirst(req) {
  const cache = await caches.open(SHELL);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put('index.html', res.clone());
    return res;
  } catch {
    return (await cache.match('index.html')) || new Response('offline', { status: 503 });
  }
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.href.startsWith(DATAV)) { e.respondWith(cacheFirst(req)); return; }
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') { e.respondWith(networkFirst(req)); return; }
  if (/\/(data|img|vendor\/pdfjs)\//.test(url.pathname)) { e.respondWith(cacheFirst(req)); return; }
  e.respondWith(staleWhileRevalidate(req));
});
