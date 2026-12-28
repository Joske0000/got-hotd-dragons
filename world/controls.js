// The controls on the screen: see-through buttons that show their key and what it does right now, light up while
// the key is held, and work with mouse and touch too. They send the same key events as a keyboard.
const LEFT = [
  ['KeyW', 'W', 'w', 'Faster', 'Walk'],
  ['KeyA', 'A', 'a', 'Turn left', 'Turn left'],
  ['KeyS', 'S', 's', 'Slower · hover', 'Back'],
  ['KeyD', 'D', 'd', 'Turn right', 'Turn right'],
];
const RIGHT = [
  ['KeyR', 'R', 'r', 'Roar', 'Roar'],
  ['Space', 'Space', 'u', 'Fly up', 'Hold: take off'],
  ['KeyF', 'F', 'f', 'Breathe fire', 'Breathe fire'],
  ['ShiftLeft', 'Shift', 'b', 'Boost', 'Run'],
  ['KeyC', 'C', 'c', 'Fly down', ''],
];
const TOP = [
  ['KeyM', 'M', '', 'Map · travel'],
  ['KeyV', 'V', '', 'Camera'],
  ['KeyT', 'T', '', 'Time of day'],
  ['KeyH', 'H', '', 'Hide controls'],
  ['Escape', 'Esc', '', 'Menu'],
];
const STYLE = `
  #controls { position: fixed; inset: 0; pointer-events: none; display: none; user-select: none; -webkit-user-select: none; }
  #controls > div { position: absolute; display: grid; gap: 7px; }
  #controls .left { left: 16px; bottom: 16px; grid-template: ". w ." 62px "a s d" 62px / 88px 88px 88px; }
  #controls .right { right: 16px; bottom: 16px; grid-template: "r u f" 62px "b c ." 62px / 88px 88px 88px; }
  #controls .top { left: 50%; bottom: 16px; transform: translateX(-50%); display: flex; }
  #controls button { width: auto; margin: 0; padding: 4px; pointer-events: auto; touch-action: none; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;
    background: rgba(12, 16, 25, 0.3); border: 1px solid rgba(255, 255, 255, 0.3); border-radius: 12px; color: #fff; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9); transition: background 0.12s, opacity 0.2s; }
  #controls button b { font-size: 17px; line-height: 1; }
  #controls button span { font-size: 11px; line-height: 1.15; }
  #controls .top button { padding: 6px 10px; border-radius: 9px; }
  #controls .top button b { font-size: 13px; }
  #controls button:hover { background: rgba(12, 16, 25, 0.5); }
  #controls button.on { background: rgba(245, 197, 107, 0.55); border-color: #f5c56b; }
  #controls button.off { opacity: 0; pointer-events: none; }
  #controls.bare .left, #controls.bare .right, #controls.bare .top button:not([data-code="KeyH"]) { display: none; }
  @media (max-width: 1000px) {
    #controls .left { grid-template: ". w ." 52px "a s d" 52px / 62px 62px 62px; }
    #controls .right { grid-template: "r u f" 52px "b c ." 52px / 62px 62px 62px; }
    #controls .top { bottom: auto; top: 14px; gap: 5px; }
    #controls .top button { padding: 5px 6px; }
    #controls button span { font-size: 9.5px; }
  }`;

/** @param pressed the set of key codes that are held down */
export function createControls(pressed) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const root = Object.assign(document.createElement('div'), { id: 'controls' });
  const buttons = [];
  const send = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code }));
  for (const [side, list] of [['left', LEFT], ['right', RIGHT], ['top', TOP]]) {
    const box = Object.assign(document.createElement('div'), { className: side });
    for (const [code, key, area, air, ground = air] of list) {
      const button = Object.assign(document.createElement('button'), { type: 'button', tabIndex: -1 });
      button.dataset.code = code;
      button.style.gridArea = area;
      const label = document.createElement('span');
      button.append(Object.assign(document.createElement('b'), { textContent: key }), label);
      button.addEventListener('pointerdown', (e) => {
        e.preventDefault(); // keeps the focus away, or the space bar would press the button again
        button.setPointerCapture(e.pointerId);
        send('keydown', code);
      });
      for (const end of ['pointerup', 'pointercancel']) button.addEventListener(end, () => send('keyup', code));
      button.addEventListener('contextmenu', (e) => e.preventDefault());
      box.append(button);
      buttons.push({ button, label, code, air, ground, shown: null });
    }
    root.append(box);
  }
  document.body.append(root);
  const hide = buttons.find((b) => b.code === 'KeyH');
  const bare = (on) => {
    root.classList.toggle('bare', on);
    hide.air = hide.ground = on ? 'Show controls' : 'Hide controls';
  };
  try {
    bare(localStorage.getItem('controls') === 'hidden');
  } catch {
    bare(false);
  }
  return {
    show: (on) => (root.style.display = on ? 'block' : 'none'),
    toggle() {
      const on = !root.classList.contains('bare');
      bare(on);
      try {
        localStorage.setItem('controls', on ? 'hidden' : 'shown');
      } catch {
        // Without storage the choice lasts until the page is closed.
      }
    },
    update(landed) {
      for (const b of buttons) {
        const text = landed ? b.ground : b.air;
        if (text !== b.shown) {
          b.label.textContent = b.shown = text;
          b.button.setAttribute('aria-label', text);
          b.button.classList.toggle('off', !text);
        }
        b.button.classList.toggle('on', pressed.has(b.code) || (b.code === 'ShiftLeft' && pressed.has('ShiftRight')));
      }
    },
  };
}
