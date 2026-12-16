// Only workers predating this script served a stale home on every launch.
// Check the previous precache before Workbox starts installing the new files.
let legacyLaunch = false
self.addEventListener('install', (event) => {
  if (!self.registration.active) return
  event.waitUntil(
    caches.match('./upgrade.js', { ignoreSearch: true }).then((prior) => {
      legacyLaunch = !prior
    }),
  )
  event.waitUntil(keepEditorExport())
})

self.addEventListener('activate', (event) => {
  if (!legacyLaunch) return
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      for (const client of windows) {
        const url = new URL(client.url)
        const age = Date.now() - Number(url.searchParams.get('launch')) * 1000
        // Never navigate an unmarked editor or an earlier launch.
        if (!(age >= 0 && age <= 5000) || url.pathname !== new URL(self.registration.scope).pathname) continue
        url.searchParams.delete('launch')
        // The resulting request can only finish once activation completes.
        void client.navigate(url.href)
      }
    }),
  )
})

// Workbox drops obsolete modules on activation. A tab can still request its
// first PDF after that point. Save just the lazy PDF module, never song data.
async function keepEditorExport() {
  const names = await caches.keys()
  const name = names.find((key) => key.startsWith('workbox-precache-') && key.endsWith(self.registration.scope))
  if (!name) return
  const precache = await caches.open(name)
  const backup = await caches.open('texttree-editor-export')
  for (const request of await precache.keys()) {
    if (!/\/assets\/Export-[\w-]+\.js$/.test(request.url)) continue
    const response = await precache.match(request)
    if (response) await backup.put(request, response)
  }
  // Bound storage across repeated launches and upgrades.
  const entries = await backup.keys()
  await Promise.all(entries.slice(0, -2).map((request) => backup.delete(request)))
}
