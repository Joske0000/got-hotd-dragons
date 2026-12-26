// The notice that this is a fan project, faint and out of the way at the top of every 3D page.
// It never takes a click and a screen reader finds it like any other text.
const note = document.createElement('div');
note.id = 'notice';
note.setAttribute('role', 'note');
note.textContent = 'Unofficial, non-commercial fan project. Not affiliated with HBO, Warner Bros. Discovery, or George R.R. Martin. All rights to original IP belong to their respective owners.';
const style = document.createElement('style');
style.textContent = `
  #notice { position: fixed; z-index: 1; top: max(6px, env(safe-area-inset-top)); left: 50%; transform: translateX(-50%); width: max-content; max-width: min(560px, calc(100vw - 560px)); pointer-events: none; text-align: center; text-wrap: balance; font: 11px/1.35 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #fff; opacity: 0.55; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.85); }
  /* Small screens have buttons along the top edge: it goes below them. */
  @media (max-width: 1000px) { #notice { top: calc(62px + env(safe-area-inset-top)); font-size: 9px; max-width: max(300px, calc(100vw - 340px)); } }`;
document.head.append(style);
document.body.append(note);
