"use strict";

importScripts("match.js", "store.js", "text.js");

const SHELL = "bad-batch-shell-v3";
const LIST = "bad-batch-list-v1";
const SHELL_FILES = [
  "./index.html", "./style.css", "./text.js", "./match.js", "./scan.js", "./store.js",
  "./app.js", "./manifest.json", "./icon.svg", "./vendor/jsQR.js",
];
const listURL = new URL("data/list.json", self.registration.scope).href;
const shellURLs = new Set(SHELL_FILES.map(path => new URL(path, self.registration.scope).href));
const indexURL = new URL("index.html", self.registration.scope);
let listWork;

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

async function readList() {
  const cache = await caches.open(LIST).catch(() => null);
  const copy = await cache?.match(listURL).catch(() => undefined);
  let cached;
  if (copy) {
    try {
      cached = BadBatch.unpack(await copy.clone().json());
      if (!BadBatchStore.valid(cached)) cached = undefined;
    } catch {
      // A damaged cached list cannot be used as a fallback.
    }
  }
  try {
    const response = await fetch(listURL, { cache: "no-store" });
    if (!response.ok) throw new Error("List unavailable");
    const snapshot = BadBatch.unpack(await response.clone().json());
    if (!BadBatchStore.valid(snapshot) || cached && Date.parse(snapshot.made) < Date.parse(cached.made)) {
      throw new Error("List unavailable");
    }
    await cache?.put(listURL, response.clone()).catch(() => {});
    return response;
  } catch {
    if (!cached) return Response.error();
    const headers = new Headers(copy.headers);
    headers.set("X-Bad-Batch-Copy", "yes");
    return new Response(copy.body, { headers, status: 200 });
  }
}

async function listResponse() {
  if (!listWork) listWork = readList().finally(() => { listWork = undefined; });
  return (await listWork).clone();
}

async function shellResponse(request, key) {
  const cache = await caches.open(SHELL).catch(() => null);
  try {
    const response = await fetch(request, { cache: "no-cache" });
    if (response.ok) {
      await cache?.put(key, response.clone()).catch(() => {});
      return response;
    }
    return await cache?.match(key).catch(() => undefined) || response;
  } catch {
    return await cache?.match(key).catch(() => undefined) || Response.error();
  }
}

self.addEventListener("fetch", event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.url === listURL) {
    event.respondWith(listResponse());
    return;
  }
  const home = request.mode === "navigate" &&
    (url.pathname === indexURL.pathname || url.pathname === new URL(self.registration.scope).pathname);
  if (!home && !shellURLs.has(url.href)) return;
  event.respondWith(shellResponse(request, home ? indexURL.href : request));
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
      await self.registration.showNotification(text.notification, { tag: "bad-batch-lists" }).catch(() => {});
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
