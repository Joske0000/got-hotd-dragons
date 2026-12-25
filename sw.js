// GitHub Pages lets browsers keep every file for ten minutes. Right after an update that mixes old and new files,
// and parts of the world go missing. This worker asks the server about each of our files whether it is still the
// current one; unchanged files are not downloaded again.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  e.respondWith(current(request));
});

async function current(request) {
  let response;
  try {
    response = await fetch(new Request(request, { cache: 'no-cache' }));
  } catch {
    return fetch(request); // no connection: a kept copy is better than nothing
  }
  if (response.status !== 200) return response;
  // The page must not keep its own copy either, or the next visit would not ask again.
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'no-store');
  return new Response(response.body, { status: 200, headers });
}
