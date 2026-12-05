const CACHE = 'forja-lab-v3';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './vendor/workout-motion/LICENSE', './vendor/workout-motion/NOTICE',
  './vendor/workout-motion/dist/geometry.js',
  './vendor/workout-motion/dist/h2.js',
  './vendor/workout-motion/dist/index.js',
  './vendor/workout-motion/dist/lower.js',
  './vendor/workout-motion/dist/player.js',
  './vendor/workout-motion/dist/presses.js',
  './vendor/workout-motion/dist/review.js',
  './vendor/workout-motion/dist/types.js',
  './vendor/workout-motion/dist/vertical.js',
  './vendor/workout-motion/dist/studies/anatomy.js',
  './vendor/workout-motion/dist/studies/barbell-curl.js',
  './vendor/workout-motion/dist/studies/bench.js',
  './vendor/workout-motion/dist/studies/bent-over-row.js',
  './vendor/workout-motion/dist/studies/bodyweight-common.js',
  './vendor/workout-motion/dist/studies/bodyweight-floor.js',
  './vendor/workout-motion/dist/studies/bodyweight-lower.js',
  './vendor/workout-motion/dist/studies/bodyweight-upper.js',
  './vendor/workout-motion/dist/studies/box-jumps.js',
  './vendor/workout-motion/dist/studies/cable-common.js',
  './vendor/workout-motion/dist/studies/cable-dip.js',
  './vendor/workout-motion/dist/studies/cables-core.js',
  './vendor/workout-motion/dist/studies/cables-lower.js',
  './vendor/workout-motion/dist/studies/cables-upper.js',
  './vendor/workout-motion/dist/studies/character.js',
  './vendor/workout-motion/dist/studies/clean.js',
  './vendor/workout-motion/dist/studies/contact-occlusion.js',
  './vendor/workout-motion/dist/studies/contours.js',
  './vendor/workout-motion/dist/studies/core-common.js',
  './vendor/workout-motion/dist/studies/core-stability.js',
  './vendor/workout-motion/dist/studies/deadlifts.js',
  './vendor/workout-motion/dist/studies/draw.js',
  './vendor/workout-motion/dist/studies/dumbbell-expansion.js',
  './vendor/workout-motion/dist/studies/expansion-common.js',
  './vendor/workout-motion/dist/studies/expansion-lower.js',
  './vendor/workout-motion/dist/studies/expansion-pull.js',
  './vendor/workout-motion/dist/studies/expansion-push.js',
  './vendor/workout-motion/dist/studies/feet.js',
  './vendor/workout-motion/dist/studies/floor-contact.js',
  './vendor/workout-motion/dist/studies/front-squat.js',
  './vendor/workout-motion/dist/studies/grip.js',
  './vendor/workout-motion/dist/studies/landmine.js',
  './vendor/workout-motion/dist/studies/local-overlap.js',
  './vendor/workout-motion/dist/studies/lower-expansion.js',
  './vendor/workout-motion/dist/studies/machine-common.js',
  './vendor/workout-motion/dist/studies/machines-accessory.js',
  './vendor/workout-motion/dist/studies/machines-lower.js',
  './vendor/workout-motion/dist/studies/machines-smith.js',
  './vendor/workout-motion/dist/studies/machines-upper.js',
  './vendor/workout-motion/dist/studies/overhead.js',
  './vendor/workout-motion/dist/studies/power-clean.js',
  './vendor/workout-motion/dist/studies/pullup.js',
  './vendor/workout-motion/dist/studies/rig.js',
  './vendor/workout-motion/dist/studies/romanian.js',
  './vendor/workout-motion/dist/studies/shorts.js',
  './vendor/workout-motion/dist/studies/squat.js',
  './vendor/workout-motion/dist/studies/surface-depth.js',
  './vendor/workout-motion/dist/studies/torso-curve.js'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
    if (response.ok) caches.open(CACHE).then(cache => cache.put(event.request, response.clone()));
    return response;
  }).catch(() => caches.match('./index.html'))));
});
