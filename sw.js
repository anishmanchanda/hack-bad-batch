"use strict";

importScripts("match.js", "store.js", "text.js");

const SHELL = "bad-batch-shell-v2";
const LIST = "bad-batch-list-v1";
const SHELL_FILES = [
  "./index.html", "./style.css", "./text.js", "./match.js", "./scan.js", "./store.js",
  "./app.js", "./manifest.json", "./icon.svg", "./vendor/jsQR.js",
];
const listURL = new URL("data/list.json", self.registration.scope).href;

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    await cache.addAll(SHELL_FILES.map(path => new Request(path, { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith("bad-batch-") && key !== SHELL && key !== LIST) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

async function listResponse() {
  const cache = await caches.open(LIST);
  try {
    const response = await fetch(listURL, { cache: "no-store" });
    if (!response.ok || !BadBatchStore.valid(BadBatch.unpack(await response.clone().json()))) {
      throw new Error("List unavailable");
    }
    await cache.put(listURL, response.clone());
    return response;
  } catch {
    const copy = await cache.match(listURL);
    if (!copy) return Response.error();
    const headers = new Headers(copy.headers);
    headers.set("X-Bad-Batch-Copy", "yes");
    return new Response(copy.body, { headers, status: 200 });
  }
}

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  if (request.url === listURL) {
    event.respondWith(listResponse());
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(SHELL);
    if (request.mode === "navigate") return await cache.match("./index.html") || fetch(request);
    return await cache.match(request) || fetch(request);
  })());
});

self.addEventListener("periodicsync", event => {
  if (event.tag !== "lists") return;
  event.waitUntil((async () => {
    const response = await listResponse();
    if (!response.ok) return;
    const { changes, language } = await BadBatchStore.applyList(BadBatch.unpack(await response.json()));
    const warned = BadBatchStore.alerts(changes);
    if (warned && self.Notification?.permission === "granted") {
      const text = BadBatchText[language] || BadBatchText.en;
      await self.registration.showNotification(text.notification, { tag: "bad-batch-lists" });
    }
    const windows = await self.clients.matchAll({ type: "window" });
    for (const window of windows) window.postMessage({ type: "lists", warned });
  })());
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const app = windows.find(window => window.url.startsWith(self.registration.scope));
    if (app) await app.focus();
    else await self.clients.openWindow(self.registration.scope);
  })());
});
