// The service worker: here only so LastMind can be installed as an app. It answers no requests.
// It used to stand in front of every page and file, and when it stalled the installed app opened to a blank window (2026-12-24). It kept nothing
// worth having offline, so everything now goes straight to the network. Do not add a fetch handler back without testing the installed app on a slow line.
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (event) => {
    event.waitUntil(caches.keys().then((names) => Promise.all(names.filter((n) => n.startsWith('lastmind-shell')).map((n) => caches.delete(n)))).catch(() => {}).then(() => self.clients.claim()));
});
