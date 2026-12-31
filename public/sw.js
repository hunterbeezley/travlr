// Shows pages you've already opened, or the offline page, when there's no
// connection. While online, pages always come from the network.

const VERSION = 'v2';
const OFFLINE_CACHE = `travlr-offline-${VERSION}`;
const PAGE_CACHE = `travlr-pages-${VERSION}`;
const FILE_CACHE = `travlr-files-${VERSION}`;
const CACHES = [OFFLINE_CACHE, PAGE_CACHE, FILE_CACHE];

const OFFLINE_PAGE = '/offline';
const MAX_PAGES = 30;
const MAX_FILES = 200;

// The offline page is no use without its own styles and scripts, whose names
// change with every build, so they're read from the page itself
async function cacheOfflinePage() {
  const response = await fetch(OFFLINE_PAGE, { cache: 'reload' });
  if (!response.ok) throw new Error(`Offline page returned ${response.status}`);

  const html = await response.clone().text();
  const files = new Set(html.match(/\/_next\/static\/[^"'\\\s<>]+\.(?:js|css)[^"'\\\s<>]*/g));
  const cache = await caches.open(OFFLINE_CACHE);
  await cache.put(OFFLINE_PAGE, response);
  // One missing file shouldn't stop the rest from working offline
  await Promise.allSettled([...files].map((file) => cache.add(file)));
}

async function store(cacheName, request, response, limit) {
  const cache = await caches.open(cacheName);
  await cache.put(request, response);
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - limit)).map((key) => cache.delete(key)));
}

async function getPage(event) {
  try {
    const response = await fetch(event.request);
    if (response.ok) {
      event.waitUntil(store(PAGE_CACHE, event.request, response.clone(), MAX_PAGES));
    }
    return response;
  } catch {
    return (await caches.match(event.request)) || (await caches.match(OFFLINE_PAGE)) || Response.error();
  }
}

async function getFile(event) {
  const cached = await caches.match(event.request);
  if (cached) return cached;
  const response = await fetch(event.request);
  if (response.ok) {
    event.waitUntil(store(FILE_CACHE, event.request, response.clone(), MAX_FILES));
  }
  return response;
}

self.addEventListener('install', (event) => {
  event.waitUntil(cacheOfflinePage().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => !CACHES.includes(name)).map((name) => caches.delete(name))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(getPage(event));
  } else if (url.pathname.startsWith('/_next/static/')) {
    // Safe to keep: a changed file gets a new name
    event.respondWith(getFile(event));
  }
  // Everything else, including the data Next.js loads for links, goes
  // straight to the network so it's never out of date
});
