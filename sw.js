// dJ予定表 service worker: アプリ本体だけをキャッシュ(データはFirebaseが管理)
const CACHE = "dj-shell-v96";
const SHELL = ["./", "index.html", "firebase-config.js", "manifest.webmanifest", "icon-192.png", "icon-512.png","icon-t.png","icon-gold.png", "icon-180.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  // 2026-12-30 起動を速く：アプリ本体はまず端末に保存した分ですぐ開き、裏で最新を取ってきて次回に使う
  // （?付きのアクセス＝新しい版のチェックなどは、今まで通り最新を取りに行く）
  if (u.search) {
    e.respondWith(fetch(e.request, { cache: "no-store" }).catch(() => caches.match(e.request, { ignoreSearch: true })));
    return;
  }
  const fresh = fetch(e.request, { cache: "no-store" }).then(r => { if (r && r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; });
  e.respondWith(caches.match(e.request).then(hit => {
    if (hit) { e.waitUntil(fresh.catch(() => {})); return hit; }
    return fresh.catch(() => caches.match("index.html"));
  }));
});
// 通知(Firebase Cloud Messaging)
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) {}
  const x = d.data || d.notification || d;
  const title = x.title || "dJ予定表";
  e.waitUntil(self.registration.showNotification(title, { body: x.body || "", icon: "icon-192.png", badge: "icon-192.png", tag: x.tag || undefined, data: { url: x.url || "./" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "./";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if ("focus" in c) { c.navigate && c.navigate(url).catch(() => {}); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
