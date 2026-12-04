// 마이 다이어트 & 루틴 매니저 - 오프라인 지원 서비스워커
// 앱 파일은 항상 인터넷에서 최신본을 먼저 받아오므로, 수정해서 올릴 때 버전을 바꿀 필요가 없어요.
// (아래 이름은 저장 방식 자체를 바꿀 때만 올리면 됩니다)
const CACHE = 'diet-routine-v3';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

// 외부 CDN (Tailwind, Pretendard 글꼴) — 한 번 받아두면 인터넷 없이도 동작
const CDN_HOSTS = ['cdn.tailwindcss.com', 'cdn.jsdelivr.net'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // 앱 화면: 인터넷 되면 최신본, 안 되면 저장본
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('./index.html', copy)); return res; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // 운동 사진(exercises/): 저장본 우선 — 데이터 절약 & 오프라인에서도 보이게
  // (사진을 바꿀 땐 파일 이름을 바꾸거나 위 CACHE 이름을 올려주세요)
  if (url.origin === self.location.origin && url.pathname.includes('/exercises/')) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      }))
    );
    return;
  }

  // 같은 주소의 파일(앱 아이콘 등): 인터넷 되면 최신본, 안 되면 저장본
  if (url.origin === self.location.origin) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }))
    );
    return;
  }

  // CDN 파일(Tailwind, 글꼴): 저장본 우선, 없으면 받아서 저장
  if (CDN_HOSTS.includes(url.hostname)) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res && (res.ok || res.type === 'opaque')) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }))
    );
  }
});
