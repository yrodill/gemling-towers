/* global self, caches, fetch */
/* Gemling Towers : jouable hors ligne une fois installé (08/11, docs/V1.md « Jouer sur téléphone »).
   La page passe par le réseau d'abord (une nouvelle version arrive dès qu'on est en ligne), le cache sinon ;
   les polices et les icônes viennent du cache et se rafraîchissent en arrière-plan. */
const CACHE = "gemling-v0.9.10";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];
/* Le navigateur range les caches par site, pas par dossier : sur yrodill.github.io, le jeu les partage avec les
   autres jeux publiés à la même adresse (Nostalgia). Au ménage, on ne supprime donc que nos propres anciens caches,
   jamais ceux d'un voisin (« bastions- » : le nom du cache avant la 0.2.0). */
const OURS = ["gemling-", "bastions-"];
const stale = (k) => k !== CACHE && OURS.some((p) => k.startsWith(p));

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(SHELL))
      .catch(() => {}),
  );
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter(stale).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put("./index.html", copy));
          return res;
        })
        .catch(() => caches.match("./index.html")),
    );
    return;
  }
  e.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req)
        .then((res) => {
          if (res.ok || res.type === "opaque") caches.open(CACHE).then((c) => c.put(req, res.clone()));
          return res;
        })
        .catch(() => hit);
      return hit || net;
    }),
  );
});
