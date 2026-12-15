// Service worker de l'application "Elles · Espace du bureau".
// RÈGLE DE SÉCURITÉ : les données des membres (pages /admin, /api) ne sont JAMAIS
// enregistrées sur le téléphone. Seuls le logo, les icônes, le design (fichiers
// /_next/static) et la page "hors connexion" sont gardés.
const VERSION = "elles-admin-v2";
const HORS_LIGNE = "/admin-app/hors-ligne.html";
const A_GARDER = [HORS_LIGNE, "/logo-blanc.png", "/admin-app/icone-192.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(A_GARDER)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Ouverture d'une page : toujours depuis internet ; sans réseau, page "hors connexion".
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).catch(() => caches.match(HORS_LIGNE)));
    return;
  }

  // Fichiers de design et images fixes : depuis le téléphone si déjà gardés (plus rapide).
  if (url.pathname.startsWith("/_next/static/") || A_GARDER.includes(url.pathname)) {
    e.respondWith(
      caches.match(req).then(
        (deja) =>
          deja ||
          fetch(req).then((rep) => {
            if (rep.ok) {
              const copie = rep.clone();
              caches.open(VERSION).then((c) => c.put(req, copie));
            }
            return rep;
          }),
      ),
    );
  }
  // Tout le reste (données, API, export) : internet uniquement, rien n'est gardé.
});

// ---------- Notifications push (nouvelles inscriptions) ----------
self.addEventListener("push", (e) => {
  let m = {};
  try {
    m = e.data ? e.data.json() : {};
  } catch {
    m = { texte: e.data ? e.data.text() : "" };
  }
  // On n'ouvre que des pages de l'admin (jamais une adresse extérieure)
  const url = typeof m.url === "string" && m.url.startsWith("/admin") ? m.url : "/admin";
  e.waitUntil(
    self.registration.showNotification(m.titre || "Elles", {
      body: m.texte || "Nouvelle activité dans l'espace du bureau.",
      icon: "/admin-app/icone-192.png",
      badge: "/admin-app/badge-96.png",
      tag: m.tag || "elles",
      renotify: true,
      lang: "fr",
      data: { url },
    }),
  );
});

// Toucher la notification ouvre (ou ramène au premier plan) l'espace admin
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const cible = new URL(e.notification.data?.url || "/admin", self.location.origin).href;
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((fenetres) => {
      for (const f of fenetres) {
        if (new URL(f.url).pathname.startsWith("/admin") && "focus" in f) {
          f.navigate(cible).catch(() => {});
          return f.focus();
        }
      }
      return self.clients.openWindow(cible);
    }),
  );
});
