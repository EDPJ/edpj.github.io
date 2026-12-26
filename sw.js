/* Service Worker: macht die Seiten offline nutzbar.
   Zuerst wird das Netz gefragt (Änderungen kommen sofort an). Ohne Netz oder wenn es zu lange
   dauert, hilft der Zwischenspeicher.
   NEUE DATEIEN hier eintragen und die Versionsnummer in CACHE erhöhen. */
"use strict";
const PREFIX = "edpj-";   /* der Ursprung wird evtl. mit anderen Projekten geteilt */
const CACHE = PREFIX + "v7";
const WAIT_MS = 3000;     /* so lange wird auf das Netz gewartet */
const FILES = [
  "common.js",
  "habits/index.html",
  "index.html",
  "manifest.webmanifest",
  "spiele/double-it.html",
  "spiele/imposter.html",
  "spiele/reversi.html",
  "spiele/wizard.html",
  "tools/counter.html",
  "tools/dehnen.html",
  "tools/klang/dezibelmesser.html",
  "tools/klang/index.html",
  "tools/klang/metronom.html",
  "tools/klang/stimmgeraet.html",
  "tools/klang/tongenerator.html"
];
const KNOWN = new Set(FILES.map(f => new URL(f, self.location).href));

/* Adresse ohne ?... und #..., Ordner zeigen auf ihre index.html */
function keyFor(url) {
  const u = new URL(url);
  u.search = u.hash = "";
  if (u.pathname.endsWith("/")) u.pathname += "index.html";
  return u.href;
}

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const key = keyFor(e.request.url);
  if (!KNOWN.has(key)) return;   /* fremde Seiten nicht anfassen */
  const network = fetch(e.request.url, { cache: "no-cache" });
  /* Zwischenspeicher auffrischen, auch wenn die Antwort erst nach WAIT_MS kommt */
  e.waitUntil(network
    .then(res => {
      if (!res.ok) return;
      const copy = res.clone();
      return caches.open(CACHE).then(c => c.put(key, copy));
    })
    .catch(() => {}));
  e.respondWith(caches.open(CACHE).then(c => c.match(key)).then(cached => {
    if (!cached) return network.catch(() => Response.error());
    return new Promise(resolve => {
      const timer = setTimeout(() => resolve(cached), WAIT_MS);
      network
        .then(res => resolve(res.ok ? res : cached), () => resolve(cached))
        .finally(() => clearTimeout(timer));
    });
  }));
});
