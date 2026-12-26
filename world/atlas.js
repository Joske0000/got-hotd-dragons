// The world map: a picture of the whole land with its names, the dragon's position, and travel by a click.
// The same picture stays in a corner of the screen during the flight, with the dragon moving over it.

const SIDE = 0.63; // width of the small map for its height
// The small map shows the continent without the empty sea south of it: where its middle is and how far it reaches.
const MIDDLE = -25200;
const TALL = 76000;
// Yaw 0 looks south (+z), the arrow is drawn pointing up.
const turn = (state) => `translate(-50%, -50%) rotate(${Math.PI - state.yaw}rad)`;

export function createAtlas({ map, land, regions, workers, onTravel, onOpen }) {
  const root = document.createElement('div');
  root.id = 'atlas';
  root.innerHTML = `<style>
    #atlas { position: fixed; inset: 0; display: none; background: rgba(8, 11, 17, 0.88); z-index: 5; }
    #atlas .sheet { position: absolute; top: 50%; left: 50%; width: min(94vmin, 100vw); aspect-ratio: 1; transform: translate(-50%, -50%); border-radius: 8px; overflow: hidden; box-shadow: 0 0 0 1px #6b5a3c, 0 20px 80px #000; cursor: crosshair; background: #1f4656; }
    #atlas canvas { width: 100%; height: 100%; display: block; }
    #atlas span, #atlas button { position: absolute; transform: translate(-50%, -50%); white-space: nowrap; }
    #atlas .land, #atlas .water { pointer-events: none; font: italic 600 clamp(9px, 1.7vmin, 17px) Georgia, serif; letter-spacing: 0.12em; color: #21180c; text-shadow: 0 0 5px rgba(255, 240, 205, 0.75); opacity: 0.85; }
    #atlas .water { color: #b9d6df; text-shadow: none; }
    #atlas button { width: auto; margin: 0; padding: 0 0 0 14px; background: none; border: 0; color: #fff3d8; font: 600 clamp(9px, 1.5vmin, 14px) Georgia, serif; text-shadow: 0 0 3px #000, 0 0 6px #000; cursor: pointer; transform: translate(-5px, -50%); }
    #atlas button::before { content: ''; position: absolute; left: 0; top: 50%; width: 9px; height: 9px; box-sizing: border-box; transform: translateY(-50%) rotate(45deg); border: 2px solid #fff3d8; background: rgba(0, 0, 0, 0.55); }
    #atlas button.built::before { background: #f5a93b; }
    #atlas button:hover, #atlas button:focus-visible { color: #ffd37e; outline: none; }
    #atlas .me { width: 0; height: 0; border: 8px solid transparent; border-top: 0; border-bottom: 20px solid #ff5a3c; filter: drop-shadow(0 0 3px #000); pointer-events: none; }
    #atlas p { position: absolute; left: 14px; bottom: 10px; color: #f1e4c6; font-size: 12px; text-shadow: 0 0 4px #000; pointer-events: none; }
    #atlas h2 { position: absolute; left: 14px; top: 10px; color: #fff3d8; font: 600 clamp(15px, 3vmin, 28px) Georgia, serif; text-shadow: 0 0 6px #000; pointer-events: none; }
  </style><div class="sheet"><canvas></canvas><h2></h2><p>Filled mark: built · empty mark: place still to be built · click a mark or anywhere to travel · M or Esc closes</p></div>`;
  document.body.append(root);
  const sheet = root.querySelector('.sheet');
  root.querySelector('h2').textContent = map.name;

  const put = (element, x, z) => {
    element.style.left = `${(50 + (x / land.half) * 50).toFixed(2)}%`;
    element.style.top = `${(50 + (z / land.half) * 50).toFixed(2)}%`;
  };
  const label = (kind, { name, at }) => {
    const span = document.createElement('span');
    span.className = kind;
    span.textContent = name;
    put(span, at[0] * 1000, at[1] * 1000);
    sheet.append(span);
  };
  const named = new Set([...regions.map((r) => r.name), ...land.sites.map((s) => s.name)]);
  map.lands.filter((l) => !named.has(l.name) && !l.hidden).forEach((l) => label('land', l));
  map.waters.forEach((w) => label('water', w));
  const mark = (name, title, built, x, z, target) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    button.title = title;
    if (built) button.className = 'built';
    put(button, x, z);
    button.onclick = (e) => {
      e.stopPropagation();
      onTravel(target);
    };
    sheet.append(button);
  };
  for (const r of regions) mark(r.name, 'Built', true, r.origin[0], r.origin[1], { region: r.id });
  for (const s of land.sites) if (!regions.some((r) => r.place === s.id)) mark(s.name, `To be built: ${s.kind}`, false, s.x, s.z, { place: s.id });
  const me = document.createElement('span');
  me.className = 'me';
  sheet.append(me);
  sheet.onclick = (e) => {
    const box = sheet.getBoundingClientRect();
    onTravel({ point: [((e.clientX - box.left) / box.width - 0.5) * 2 * land.half, ((e.clientY - box.top) / box.height - 0.5) * 2 * land.half] });
  };

  // The small map: the whole land without the empty sea on both sides, so it can be large and still narrow.
  const mini = document.createElement('button');
  mini.id = 'minimap';
  mini.type = 'button';
  mini.title = 'Open the world map (M)';
  mini.tabIndex = -1;
  mini.innerHTML = `<style>
    #minimap { position: fixed; top: 14px; right: 14px; height: clamp(170px, 38vmin, 400px); width: auto; aspect-ratio: ${SIDE}; margin: 0; padding: 0; display: none; overflow: hidden; border: 1px solid rgba(255, 255, 255, 0.22); border-radius: 10px; background: #1f4656; opacity: 0.92; cursor: pointer; }
    #minimap canvas { width: 100%; height: 100%; display: block; }
    #minimap i { position: absolute; width: 6px; height: 6px; transform: translate(-50%, -50%) rotate(45deg); box-sizing: border-box; border: 1px solid #fff3d8; background: rgba(0, 0, 0, 0.6); }
    #minimap i.built { width: 8px; height: 8px; background: #f5a93b; }
    #minimap .me { position: absolute; width: 0; height: 0; border: 5px solid transparent; border-top: 0; border-bottom: 14px solid #ff5a3c; filter: drop-shadow(0 0 2px #000); }
  </style><canvas></canvas>`;
  document.body.append(mini);
  mini.onclick = () => {
    mini.blur();
    onOpen();
  };
  const pin = (element, x, z) => {
    element.style.left = `${(50 + (x / TALL / SIDE) * 50).toFixed(2)}%`;
    element.style.top = `${(50 + ((z - MIDDLE) / TALL) * 50).toFixed(2)}%`;
  };
  const dot = (x, z, built) => {
    const i = document.createElement('i');
    if (built) i.className = 'built';
    pin(i, x, z);
    mini.append(i);
  };
  for (const s of land.sites) if (!regions.some((r) => r.place === s.id)) dot(s.x, s.z, false);
  for (const r of regions) dot(r.origin[0], r.origin[1], true);
  const here = document.createElement('span');
  here.className = 'me';
  mini.append(here);

  let drawn = false;
  async function draw() {
    if (drawn) return;
    drawn = true;
    const count = 1024;
    const { pixels } = await workers.ask('picture', { count }, 1);
    const canvas = root.querySelector('canvas');
    canvas.width = canvas.height = count;
    const picture = canvas.getContext('2d');
    picture.putImageData(new ImageData(pixels, count, count), 0, 0);
    if (land.wall) {
      // Drawn wider than it is, or nobody would see it.
      const { from, to, centre } = land.wall;
      const spot = (v) => ((v / land.half + 1) * count) / 2;
      for (const [colour, wide, lower] of [['rgba(38, 66, 92, 0.75)', 3.4, 1.3], ['#eaf6ff', 2.4, 0]]) {
        picture.beginPath();
        for (let x = from; x <= to; x += 200) picture.lineTo(spot(x), spot(centre(x)) + lower);
        picture.strokeStyle = colour;
        picture.lineWidth = wide;
        picture.stroke();
      }
    }
    const small = mini.querySelector('canvas');
    const perMetre = count / 2 / land.half;
    small.height = Math.round(2 * TALL * perMetre);
    small.width = Math.round(small.height * SIDE);
    small.getContext('2d').drawImage(canvas, (small.width - count) / 2, (TALL - MIDDLE - land.half) * perMetre);
  }

  return {
    get open() {
      return root.style.display === 'block';
    },
    show(state) {
      draw();
      me.style.display = state ? 'block' : 'none';
      if (state) {
        put(me, state.x, state.z);
        me.style.transform = turn(state);
      }
      root.style.display = 'block';
    },
    hide: () => (root.style.display = 'none'),
    /** Keeps the small map in the corner up to date; without a state it goes away. */
    track(state) {
      mini.style.display = state ? 'block' : 'none';
      if (!state) return;
      draw();
      // Beyond the edge of the map the arrow waits at its border.
      const edge = (v, most) => Math.max(-most, Math.min(most, v));
      pin(here, edge(state.x, TALL * SIDE * 0.96), MIDDLE + edge(state.z - MIDDLE, TALL * 0.98));
      here.style.transform = turn(state);
    },
  };
}
