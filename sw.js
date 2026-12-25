// 제이달력 웹 v1.26 — iOS PWA 자동 업데이트 서비스워커
// 전략: network-first (네트워크 우선 → 성공하면 캐시에 복사, 실패·오프라인일 때만 캐시 폴백)
const CACHE = 'j-shift-web-v126';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  // network-first: 항상 네트워크를 먼저 시도하고, 응답이 오면 최신본을 캐시에 저장한 뒤 바로 돌려준다.
  // 네트워크 실패(오프라인 등)일 때만 캐시 → 없으면 index.html 로 폴백한다.
  e.respondWith(
    fetch(req)
      .then(res => {
        try {
          if (res && res.ok && new URL(req.url).origin === self.location.origin) {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
          }
        } catch (_) {}
        return res;
      })
      .catch(() =>
        caches.match(req).then(hit => hit || caches.match('./index.html') || caches.match('./'))
      )
  );
});
