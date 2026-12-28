const VERSION = "noni-v3";
const STATIC = `${VERSION}-static`;
const OFFLINE = "/offline.html";
const MAX_ASSETS = 120;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC)
      .then((cache) => cache.add(new Request(OFFLINE, { cache: "reload" })))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  const body = typeof data.body === "string" ? data.body.slice(0, 200) : "";
  const tag = typeof data.tag === "string" ? data.tag.slice(0, 80) : "noni";
  const href =
    typeof data.href === "string" && data.href.startsWith("/") && !data.href.startsWith("//")
      ? data.href
      : "/";
  event.waitUntil(self.registration.showNotification("NONI", { body, tag, data: { href } }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.href || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (list) => {
      const open = list[0];
      if (!open) return self.clients.openWindow(target);
      await open.focus();
      return "navigate" in open ? open.navigate(target) : undefined;
    }),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (self.location.hostname === "localhost" || self.location.hostname === "127.0.0.1") return;
  // Sign-in pages under /__/ belong to Firebase. The worker must never answer for them.
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/__/")
  )
    return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE)));
    return;
  }

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.open(STATIC).then(async (cache) => {
        const hit = await cache.match(request);
        if (hit) return hit;
        const response = await fetch(request);
        if (response.ok) {
          await cache.put(request, response.clone());
          const keys = await cache.keys();
          if (keys.length > MAX_ASSETS) await cache.delete(keys[0]);
        }
        return response;
      }),
    );
  }
});