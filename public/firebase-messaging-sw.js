// Firebase Cloud Messaging Background Service Worker for Jama Masjid Mobile Companion
// Delivers high-priority push notifications even when the app is closed, removed from
// Recent Apps, or the device screen is locked — without polling timers or wake locks.

const FCM_SW_FIRED_TAGS = new Set();
const MAX_TRACKED_TAGS = 120;

function trackTag(tag) {
  if (!tag) return false;
  if (FCM_SW_FIRED_TAGS.has(tag)) return true;
  FCM_SW_FIRED_TAGS.add(tag);
  if (FCM_SW_FIRED_TAGS.size > MAX_TRACKED_TAGS) {
    const oldest = FCM_SW_FIRED_TAGS.values().next().value;
    if (oldest) FCM_SW_FIRED_TAGS.delete(oldest);
  }
  return false;
}

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let title = 'Jama Masjid Kodwatand, TTPS Lalpania';
  let body = 'मस्जिद नमाज़ और ऐलान रिमाइंडर';
  let tag = 'masjid-fcm-' + Date.now();
  let targetUrl = '/?mobile=1';

  try {
    if (event.data) {
      const payload = event.data.json();
      const notif = payload && typeof payload.notification === 'object' ? payload.notification : null;
      const data = payload && typeof payload.data === 'object' ? payload.data : null;

      if (notif && notif.title) title = String(notif.title);
      else if (data && data.title) title = String(data.title);
      else if (payload && payload.title) title = String(payload.title);

      if (notif && notif.body) body = String(notif.body);
      else if (data && data.body) body = String(data.body);
      else if (payload && payload.body) body = String(payload.body);

      if (data && data.tag) tag = String(data.tag);
      else if (data && data.id) tag = String(data.id);
      else if (notif && notif.tag) tag = String(notif.tag);
      else if (payload && payload.tag) tag = String(payload.tag);

      if (data && typeof data.url === 'string' && data.url.startsWith('/') && !data.url.startsWith('//')) {
        targetUrl = data.url;
      }
    }
  } catch {
    try {
      if (event.data) {
        const text = event.data.text();
        if (text) body = text;
      }
    } catch {
      // ignore malformed push payload
    }
  }

  if (trackTag(tag)) return;

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20viewBox%3D'0%200%20128%20128'%3E%3Ccircle%20cx%3D'64'%20cy%3D'64'%20r%3D'60'%20fill%3D'%230b4a34'%20stroke%3D'%23f5c518'%20stroke-width%3D'4'%2F%3E%3Cpath%20d%3D'M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z'%20fill%3D'%23f5c518'%2F%3E%3Crect%20x%3D'34'%20y%3D'54'%20width%3D'60'%20height%3D'36'%20rx%3D'4'%20fill%3D'%23f7f2e3'%2F%3E%3Cpath%20d%3D'M54%2090V72a10%2010%200%200%201%2020%200v18z'%20fill%3D'%230b4a34'%2F%3E%3C%2Fsvg%3E",
      badge: "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20viewBox%3D'0%200%20128%20128'%3E%3Ccircle%20cx%3D'64'%20cy%3D'64'%20r%3D'60'%20fill%3D'%230b4a34'%20stroke%3D'%23f5c518'%20stroke-width%3D'4'%2F%3E%3Cpath%20d%3D'M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z'%20fill%3D'%23f5c518'%2F%3E%3Crect%20x%3D'34'%20y%3D'54'%20width%3D'60'%20height%3D'36'%20rx%3D'4'%20fill%3D'%23f7f2e3'%2F%3E%3Cpath%20d%3D'M54%2090V72a10%2010%200%200%201%2020%200v18z'%20fill%3D'%230b4a34'%2F%3E%3C%2Fsvg%3E",
      tag,
      renotify: true,
      vibrate: [250, 120, 250, 120, 400],
      data: { url: targetUrl, tag },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl =
    event.notification &&
    event.notification.data &&
    typeof event.notification.data.url === 'string' &&
    event.notification.data.url.startsWith('/')
      ? event.notification.data.url
      : '/?mobile=1';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
