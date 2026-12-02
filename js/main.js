'use strict';
/* =================== 启动 =================== */
function fillDatalists() {
  $('#dl-airports').innerHTML = Object.values(AIRPORTS).map(a => `<option value="${a.code}">${esc(airportName(a))} · ${esc(cityOf(a))} · ${esc(countryOf(a))}</option>`).join('');
  $('#dl-airlines').innerHTML = Object.keys(AIRLINES).map(c => `<option value="${esc(airlineName(c))}">${c}</option>`).join('');
  $('#dl-platforms').innerHTML = Object.keys(PLATFORMS).map(p => `<option value="${esc(isEN() ? PLATFORM_EN[p] || p : p)}">`).join('');
  $('#dl-programs').innerHTML = PROGRAMS.map(p => `<option value="${esc(progName(p))}">${TL(p.kind === 'airline' ? '航空' : '酒店', p.kind === 'airline' ? 'Airline' : 'Hotel')}</option>`).join('');
}
// 打开别人分享的足迹链接：确认后加到旅友墙
async function handleIncoming() {
  let inc = null;
  try { inc = await SYNC.incoming(); } catch { toast(TL('分享链接无法读取，可能已失效', 'Couldn\'t read this share link; it may have expired'), 5000); SYNC.clearIncoming(); return; }
  if (!inc) return;
  SYNC.clearIncoming();
  const name = String(inc.data?.name || TL('一位旅友', 'a friend')).slice(0, 24);
  const n = (inc.data?.countries || []).length;
  hideLock();
  const ok = await ask(TL(`「${name}」分享了 TA 的足迹（${n} 个国家和地区）。加到你的旅友墙吗？`, `${name} shared their travels (${n} countries and regions). Add them to your friends wall?`), { title: TL('旅友的足迹', 'A friend\'s travels'), yes: TL('添加', 'Add') });
  if (!ok) return;
  const f = await addFriend(inc.src, inc.data);
  if (f) { shownPeople.add(f.id); currentTab = 'friends'; renderAll(); setTimeout(fitAll, 300); }
}

setHtmlLang();
fillDatalists();
translateStatic();
fillBaseSel();
setSpot(spotIndex);
if (lockPref() && !/[?#&]friend=/.test(location.href)) showLock();
initMap();
setSync();
renderAll();
setTimeout(fitAll, 400);
(async () => {
  await chooseLang();
  await handleIncoming();
  if (SYNC.enabled()) { await SYNC.syncNow({ quiet: true }); setTimeout(fitAll, 300); }
  if (db.friends.some(f => f.src?.startsWith('gist:'))) { refreshFriends().then(n => { if (n) renderAll(); }); }
})();
// 离线可用 + 可添加到主屏幕
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => { /* 不影响使用 */ }); });
  // 新版本接管后刷新一次，拿到最新的网页文件；正在填表时只提示，不打断
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    const busy = !$('#modal').hidden || !$('#dialog').hidden || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
    if (busy) { toast(TL('新版本已就绪，刷新页面即可使用', 'A new version is ready. Reload the page to use it'), 6000); return; }
    reloading = true; location.reload();
  });
}
