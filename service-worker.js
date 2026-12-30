"use strict";

// Keep the offline shell in sync with the stylesheet and script referenced in index.html.
const VERSION = "20261230-heroes";
const SHARED_VERSION = "20261228-matte";
const PREFIX = "campbellweb-shell-";
const CACHE_NAME = PREFIX + VERSION;
const scopeUrl = path => new URL(path, self.registration.scope).href;
const CORE_ASSETS = [
  "./", "index.html", "offline.html",
  "style.css?v=" + VERSION,
  "image-protection.js",
  "script.js?v=" + SHARED_VERSION,
  "site.webmanifest",
  "assets/icons.css?v=" + SHARED_VERSION,
  "assets/fonts/fa-solid-subset.woff2",
  "assets/fonts/fa-brands-subset.woff2",
  "assets/fonts/Montserrat_700Bold.woff",
  "assets/fonts/DMSans_400Regular.woff",
  "assets/fonts/DMSans_700Bold.woff",
  "code.webp", "hero.webp", "code2.webp",
  "images/brand-360.webp", "images/brand-630.webp",
  "images/bluebg.webp", "images/og-image.webp",
  "images/background.webp", "images/logo2-420.webp",
  "images/flyer-720.webp", "images/carey-sharpened.png",
  // Cache one compact preview of each project, even on high-density screens.
  "images/projects/project1-hero-640.webp",
  "images/projects/project2-fruitstop-hero-640.webp",
  "images/projects/project3-hero-640.webp",
  "images/projects/project4-hero-640.webp",
  "images/projects/project5-640.webp",
  "images/projects/project6-hero-640.webp",
  "images/projects/project7-hero-640.webp",
  "images/projects/project8-hero-640.webp",
  "images/projects/project9-640.webp",
  "images/projects/project10-hero-640.webp",
  "images/projects/project11-hero-640.webp",
  "images/projects/project12-hero-640.webp",
  "images/projects/project13-kylie-640.webp?v=20260810-kylie-refresh",
  "images/projects/sage-still-hero-640.webp",
  "images/projects/life-admin-app-hero-640.webp",
  "images/campbellweb-contact-qr.png", "campbellweb-contact.vcf",
  "images/pwa-192.png", "images/pwa-512.png",
  "images/pwa-maskable-192.png", "images/pwa-maskable-512.png"
].map(scopeUrl);

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(CORE_ASSETS);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith(PREFIX) && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function fetchAndStore(request, cache) {
  const response = await fetch(request);
  if (response.ok && response.status !== 206) {
    try {
      await cache.put(request, response.clone());
    } catch {
      // Storage may be unavailable. The response is still usable.
    }
  }
  return response;
}

function smallImage(url) {
  const file = url.slice(self.registration.scope.length);
  if (file.startsWith("images/projects/")) {
    return file.replace("-1100.webp", "-640.webp").replace("project4-650.webp", "project4-480.webp");
  }
  return {
    "images/logo.webp": "images/brand-630.webp",
    "images/logo2.webp": "images/logo2-420.webp",
    "images/logo2-1020.webp": "images/logo2-420.webp",
    "images/logo2-720.webp": "images/logo2-420.webp",
    "images/flyer.webp": "images/flyer-720.webp"
  }[file];
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    if (request.mode === "navigate") {
      try {
        return await fetchAndStore(request, cache);
      } catch {
        return (await cache.match(request, {ignoreSearch: true})) || cache.match(scopeUrl("offline.html"));
      }
    }
    const cached = await cache.match(request);
    if (cached) {
      // On the next visit, pick up replacements to unversioned images at the same path.
      if (request.destination === "image") {
        event.waitUntil(fetchAndStore(request, cache).catch(() => {}));
      }
      return cached;
    }
    try {
      return await fetchAndStore(request, cache);
    } catch (error) {
      const preview = request.destination === "image" && smallImage(request.url);
      if (preview) {
        const fallback = await cache.match(scopeUrl(preview));
        if (fallback) return fallback;
      }
      throw error;
    }
  })());
});
