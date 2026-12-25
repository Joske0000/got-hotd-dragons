// Keeps all files of the published site at the same version; see sw.js. Local servers do not need it.
if (location.hostname.endsWith('.github.io') && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(new URL('sw.js', document.currentScript.src), { updateViaCache: 'none' }).catch(() => {});
}
