// Keeps all files of the published site at the same version; see sw.js. Local servers do not need it.
if (location.hostname.endsWith('.github.io') && 'serviceWorker' in navigator) {
  const { serviceWorker } = navigator;
  const first = !serviceWorker.controller;
  const ready = serviceWorker.register(new URL('sw.js', document.currentScript.src), { updateViaCache: 'none' }).then(() => serviceWorker.ready);
  if (first) {
    // This page was put together without the worker, perhaps from old and new files. Load it once more, now with it.
    ready
      .then(async () => {
        const last = Number(sessionStorage.getItem('fresh') ?? 0);
        if (Date.now() - last < 20000) return;
        sessionStorage.setItem('fresh', Date.now());
        for (let i = 0; i < 40 && !serviceWorker.controller && !(i > 5 && performance.getEntriesByType('navigation')[0]?.type === 'reload'); i++) await new Promise((done) => setTimeout(done, 50));
        location.reload();
      })
      .catch(() => {});
  } else ready.catch(() => {});
}
