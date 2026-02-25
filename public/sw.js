const CACHE_NAME = "agenda-v1";
const STATIC_ASSETS = [
  "/",
  "/calendar",
  "/manifest.json",
  "/icon-192.png",
  "/icon-512.png",
  "/favicon.ico",
];

const API_CACHE = "agenda-api-v1";
const CACHEABLE_API = ["/api/calendars", "/api/events", "/api/calendar/bootstrap", "/api/settings/ai"];

// --- Install ---
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

// --- Activate ---
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== API_CACHE)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

// --- Fetch ---
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== "GET") return;

  if (url.pathname.startsWith("/api/")) {
    const isCacheable = CACHEABLE_API.some((p) => url.pathname.startsWith(p));
    if (!isCacheable) return;

    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(API_CACHE).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  if (
    url.pathname.startsWith("/_next/") ||
    url.pathname.match(/\.(js|css|png|jpg|svg|ico|woff2?)$/)
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        });
      })
    );
    return;
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok && url.pathname !== "/api/") {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      })
      .catch(() =>
        caches
          .match(request)
          .then((cached) => cached || caches.match("/"))
      )
  );
});

// --- Background Sync ---
self.addEventListener("sync", (event) => {
  if (event.tag === "sync-offline-actions") {
    event.waitUntil(syncOfflineActions());
  }
});

async function syncOfflineActions() {
  const db = await openDB();
  const tx = db.transaction("pending_actions", "readonly");
  const store = tx.objectStore("pending_actions");
  const actions = await getAllFromStore(store);

  for (const action of actions) {
    try {
      const res = await fetch(action.url, {
        method: action.method,
        headers: { "Content-Type": "application/json" },
        body: action.body ? JSON.stringify(action.body) : undefined,
      });

      if (res.ok) {
        const delTx = db.transaction("pending_actions", "readwrite");
        delTx.objectStore("pending_actions").delete(action.id);
      }
    } catch {
      break;
    }
  }
}

// --- Periodic notification check (background) ---
self.addEventListener("periodicsync", (event) => {
  if (event.tag === "check-reminders") {
    event.waitUntil(checkReminders());
  }
});

async function checkReminders() {
  try {
    const res = await fetch("/api/reminders/upcoming");
    if (!res.ok) return;
    const items = await res.json();

    for (const r of items) {
      const when =
        r.offsetMinutes > 0 ? `Dans ${r.offsetMinutes} min` : "Maintenant";
      const startStr = new Date(r.startDateTime).toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
      });

      self.registration.showNotification(`${when} — ${r.title}`, {
        body: `Début à ${startStr} · ${r.calendarName}`,
        tag: r.reminderId,
        icon: "/icon-192.png",
        badge: "/icon-192.png",
      });
    }
  } catch {
    /* offline */
  }
}

// --- Push notifications (fallback) ---
self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : {};
  event.waitUntil(
    self.registration.showNotification(data.title || "Mon Agenda", {
      body: data.body || "",
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: data.tag || "default",
      data: data.url || "/calendar",
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data || "/calendar";
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        for (const client of clients) {
          if (client.url.includes(url) && "focus" in client) {
            return client.focus();
          }
        }
        return self.clients.openWindow(url);
      })
  );
});

// --- Message handler for manual sync trigger ---
self.addEventListener("message", (event) => {
  if (event.data?.type === "SYNC_NOW") {
    syncOfflineActions().then(() => {
      event.source?.postMessage({ type: "SYNC_COMPLETE" });
    });
  }
  if (event.data?.type === "CHECK_REMINDERS") {
    checkReminders();
  }
});

// --- IndexedDB helpers ---
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("agenda_offline", 2);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains("events")) {
        db.createObjectStore("events", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("calendars")) {
        db.createObjectStore("calendars", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("pending_actions")) {
        db.createObjectStore("pending_actions", {
          keyPath: "id",
          autoIncrement: true,
        });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function getAllFromStore(store) {
  return new Promise((resolve, reject) => {
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
