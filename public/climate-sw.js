// Futels Climate's notification worker. It only shows the weather warnings the server sends and opens the Climate
// page when one is tapped; it doesn't cache or change any page. Registered by the Climate page with the scope
// /futels-climate-push/, a path with no pages, so it never controls the site.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const url = typeof data.url === "string" && data.url.startsWith("/") ? data.url : "/futels-climate";
  event.waitUntil(
    self.registration.showNotification(data.title || "Futels Climate", {
      body: data.body || "",
      icon: "/icons/futels-climate-192.png",
      badge: "/icons/futels-climate-badge.png",
      tag: data.tag || "futels-climate",
      renotify: true,
      data: { url },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/futels-climate", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if (client.url.split("#")[0] === url && "focus" in client) return client.focus();
      }
      return self.clients.openWindow(url);
    }),
  );
});
