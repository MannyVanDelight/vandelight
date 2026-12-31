// Sparkle Run offline cache. Bump VERSION whenever you upload a changed file,
// and add any new file to FILES.
const VERSION = 'sparkle-run-v26';
const FILES = [
  './', './index.html', './manifest.webmanifest',
  './lib/three.module.min.js',
  './src/main.js', './src/tuning.js', './src/input.js', './src/player.js', './src/physics.js',
  './src/camera.js', './src/unicorn.js', './src/particles.js', './src/audio.js', './src/save.js', './src/levels.js',
  './src/world/levelLoader.js', './src/world/entities.js', './src/world/tiles.js', './src/world/enemies.js', './src/world/rails.js',
  './src/world/movers.js', './src/world/boss.js',
  './src/world/collectibles.js',
  './src/math/mathEngine.js', './src/math/rainbowGate.js', './src/math/hints.js',
  './src/ui/rotateOverlay.js', './src/ui/debugPanel.js', './src/ui/menus.js', './src/ui/parentScreen.js',
  './src/ui/levelSelect.js', './src/ui/story.js',
  './levels/sandbox.json', './levels/w1-l1.json', './levels/w1-l2.json', './levels/w1-l3.json',
  './levels/w1-l4.json', './levels/w1-l5.json', './levels/w1-l6.json',
  './levels/w2-l1.json', './levels/w2-l2.json', './levels/w2-l3.json',
  './levels/w2-l4.json', './levels/w2-l5.json', './levels/w2-l6.json',
  './levels/w1-sky.json', './levels/w1-boss.json', './levels/w2-sky.json', './levels/w2-boss.json',
  './levels/w3-l1.json', './levels/w3-l2.json', './levels/w3-l3.json', './levels/w3-l4.json', './levels/w3-l5.json', './levels/w3-sky.json', './levels/w3-l6.json', './levels/w3-boss.json',
  './levels/w4-l1.json', './levels/w4-l2.json', './levels/w4-l3.json', './levels/w4-l4.json', './levels/w4-l5.json', './levels/w4-sky.json', './levels/w4-l6.json', './levels/w4-boss.json',
  './levels/w5-l1.json', './levels/w5-l2.json', './levels/w5-l3.json', './levels/w5-l4.json', './levels/w5-l5.json', './levels/w5-sky.json', './levels/w5-l6.json', './levels/w5-boss.json',
  './levels/w6-l1.json', './levels/w6-l2.json', './levels/w6-l3.json', './levels/w6-l4.json', './levels/w6-l5.json', './levels/w6-sky.json', './levels/w6-l6.json', './levels/w6-boss.json',
  './levels/w7-l1.json', './levels/w7-l2.json', './levels/w7-l3.json', './levels/w7-l4.json', './levels/w7-l5.json', './levels/w7-sky.json', './levels/w7-l6.json', './levels/w7-boss.json',
  './levels/w8-l1.json', './levels/w8-l2.json', './levels/w8-l3.json', './levels/w8-l4.json', './levels/w8-l5.json', './levels/w8-sky.json', './levels/w8-l6.json', './levels/w8-boss.json',
  './levels/w9-l1.json', './levels/w9-l2.json', './levels/w9-l3.json', './levels/w9-l4.json', './levels/w9-l5.json', './levels/w9-sky.json', './levels/w9-l6.json', './levels/w9-boss.json',
  './levels/w10-l1.json', './levels/w10-l2.json', './levels/w10-l3.json', './levels/w10-l4.json', './levels/w10-l5.json', './levels/w10-sky.json', './levels/w10-l6.json', './levels/w10-boss.json',
  './levels/w11-l1.json', './levels/w11-l2.json', './levels/w11-l3.json', './levels/w11-l4.json', './levels/w11-l5.json', './levels/w11-sky.json', './levels/w11-l6.json', './levels/w11-boss.json',
  './levels/w12-l1.json', './levels/w12-l2.json', './levels/w12-l3.json', './levels/w12-l4.json', './levels/w12-l5.json', './levels/w12-sky.json', './levels/w12-l6.json', './levels/w12-boss.json',
  './levels/w13-l1.json', './levels/w13-l2.json', './levels/w13-l3.json', './levels/w13-l4.json', './levels/w13-l5.json', './levels/w13-sky.json', './levels/w13-l6.json', './levels/w13-boss.json',
  './levels/w14-l1.json', './levels/w14-l2.json', './levels/w14-l3.json', './levels/w14-l4.json', './levels/w14-l5.json', './levels/w14-sky.json', './levels/w14-l6.json', './levels/w14-boss.json',
  './levels/w15-l1.json', './levels/w15-l2.json', './levels/w15-l3.json', './levels/w15-l4.json', './levels/w15-l5.json', './levels/w15-sky.json', './levels/w15-l6.json', './levels/w15-boss.json',
  './levels/w16-l1.json', './levels/w16-l2.json', './levels/w16-l3.json', './levels/w16-l4.json', './levels/w16-l5.json', './levels/w16-sky.json', './levels/w16-l6.json', './levels/w16-boss.json',
  './levels/w17-l1.json', './levels/w17-l2.json', './levels/w17-l3.json', './levels/w17-l4.json', './levels/w17-l5.json', './levels/w17-sky.json', './levels/w17-l6.json', './levels/w17-boss.json',
  './levels/w18-l1.json', './levels/w18-l2.json', './levels/w18-l3.json', './levels/w18-l4.json', './levels/w18-l5.json', './levels/w18-sky.json', './levels/w18-l6.json', './levels/w18-boss.json',
  './levels/w19-l1.json', './levels/w19-l2.json', './levels/w19-l3.json', './levels/w19-l4.json', './levels/w19-l5.json', './levels/w19-sky.json', './levels/w19-l6.json', './levels/w19-boss.json',
  './levels/w20-l1.json', './levels/w20-l2.json', './levels/w20-l3.json', './levels/w20-l4.json', './levels/w20-l5.json', './levels/w20-sky.json', './levels/w20-l6.json', './levels/w20-boss.json',
  './icons/apple-touch-icon.png', './icons/icon-180.png', './icons/icon-192.png',
  './icons/icon-512.png', './icons/icon-maskable-512.png',
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    // (cache: 'reload' skips the browser's own cache, so a fresh upload is never stored stale)
    await cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(event.request, { ignoreSearch: true });
    if (hit) return hit;
    try {
      return await fetch(event.request);
    } catch (e) {
      if (event.request.mode === 'navigate') return (await cache.match('./index.html')) || Response.error();
      return Response.error();
    }
  })());
});
