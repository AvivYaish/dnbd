// Optional. With this file beside index.html on a website, the app also opens without internet. Online you always get the newest page, unless the network takes over 3 seconds
const KEEP = 'nback', WAIT = 3000, address = url => { const { origin, pathname } = new URL(url); return origin + pathname.replace(/index\.html?$/, '') }   // Without what follows ? or #, which can hold a code
async function keep(url, answer) {   // Kept only if it is the app, not an error, a sign-in page or another page of the site
  if (!answer.ok || answer.redirected) return
  const text = await answer.text(); if (text.includes('<title>Double N-Backs on the Dime')) await (await caches.open(KEEP)).put(address(url), new Response(text, { headers: { 'content-type': 'text/html; charset=utf-8' } }))
}
// The page that is open right now is kept at once, so the very next visit can be without internet
addEventListener('install', e => e.waitUntil((async () => {
  for (const { url } of await clients.matchAll({ includeUncontrolled: true, type: 'window' })) await fetch(url.split(/[?#]/)[0], { cache: 'no-cache' }).then(answer => keep(url, answer)).catch(() => {})
  await skipWaiting()
})()))
addEventListener('activate', e => e.waitUntil(clients.claim()))
// Only opening a page is answered here. Everything else goes on as if this file weren't there
addEventListener('fetch', e => {
  if (e.request.mode != 'navigate' || e.request.method != 'GET') return
  const { url } = e.request, fresh = fetch(e.request, { cache: 'no-cache' })
  e.waitUntil(fresh.then(answer => keep(url, answer.clone())).catch(() => {}))
  e.respondWith((async () => {
    const kept = await (await caches.open(KEEP)).match(address(url)); if (!kept) return fresh
    return Promise.race([fresh.then(answer => answer.status >= 400 ? kept : answer, () => kept), new Promise(done => setTimeout(done, WAIT, kept))])
  })())
})
