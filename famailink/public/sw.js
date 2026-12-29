self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  const fallback = {
    title: "Famailink",
    body: "You have a new family update.",
    url: "/conversations",
    tag: "famailink-share",
    notificationId: "",
  };

  let payload = fallback;
  try {
    const incoming = event.data ? event.data.json() : null;
    if (incoming && typeof incoming === "object") {
      payload = {
        ...fallback,
        ...incoming,
      };
    }
  } catch {
    payload = fallback;
  }

  event.waitUntil(Promise.all([
    self.clients.matchAll({type:"window",includeUncontrolled:true}).then(windows => {
      for (const client of windows) client.postMessage({type:"famailink-share"});
    }),
    (async () => {
      let preview = false;
      try {
        const cache = await caches.open("famailink-alerts");
        preview = !(await cache.match("/hide-share-previews"));
      } catch { /* Use generic text when the setting cannot be read. */ }
      const show = preview || payload.tag === "famailink-test";
      // Group by conversation only when the browser can alert again on replacement.
      // Leave sound and vibration to the device's notification settings.
      const renotify = Boolean(payload.tag) && typeof Notification !== "undefined" && "renotify" in Notification.prototype;
      return self.registration.showNotification(show ? payload.title : fallback.title, {
        body: show ? payload.body : fallback.body,
        icon: "/android-chrome-192x192.png",
        badge: "/favicon-32x32.png",
        tag: renotify ? payload.tag : payload.notificationId || "",
        renotify,
        data: {
          url: payload.url,
          notificationId: payload.notificationId,
        },
      });
    })(),
  ]));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const destination = new URL(event.notification?.data?.url || "/conversations", self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("navigate" in client) {
          client.focus();
          return client.navigate(destination);
        }
      }
      return self.clients.openWindow(destination);
    }),
  );
});
