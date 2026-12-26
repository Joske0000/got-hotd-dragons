// The ground of a town: the natural land with the changes its layout asks for. Pure maths, used by the page, its
// workers and the tests (see "ground": "shared" in WORLD_MODULE_CONTRACT.md).
//
// layout.ground.forms, applied in order. Each is an area (see edgeOf in maths.js) with any of
//   top          height it is brought to; `slope` metres of bank outside its edge (default 20)
//   crag         metres its edge is broken in and out, for rock faces; colours keep the plain edge
//   only         'raise' never digs, 'dig' never fills
//   profile      true for a `line`: a road that is level from side to side and even along its length; with points
//                [x, z, height] it lies exactly that high
//   tone, amount colour of the ground and how much of it (0..1); `ragged` lets the edge fray
//   bare         0..1: above 0.2 no trees, above 0.35 no grass
//   wood, farm   share of forest and of fields
//   sand         0..1: how much of the desert's sand still lies there (streets and trodden yards keep a little)
//   rocky        0..1: shingle and broken rock on the shore instead of sand; 2 = trodden, neither of them (streets do this by themselves)
//   last         true: its colour and grass lie over the trodden ground between houses (parks, gardens)
// layout.ground.tones  named colours; layout.ground.cover { tone, amount } goes over the whole region
import { createIndex, edgeOf, mix, smooth, toLine, wave } from './maths.js';
import { createPlan } from './plan.js';

const linear = (hex) =>
  [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c < 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });

export function createTerrainMath(layout) {
  const { forms = [], tones = {}, cover = null, streets: paving = {} } = layout.ground;
  const colour = {};
  const toneOf = (name) => (name ? (colour[name] ??= linear(tones[name] ?? name)) : null);
  let open = () => 0;

  const shapes = createIndex();
  const looks = createIndex();
  const parks = [];
  const lasting = { add: (box, thing) => parks.push([box, thing]) };
  forms.forEach((form, order) => {
    const { edge, box } = edgeOf(form);
    const { slope = 20, crag = 0 } = form;
    const reach = slope + crag;
    const thing = { ...form, order, edge, slope, colour: toneOf(form.tone), amount: form.amount ?? 0.9 };
    if (form.top !== undefined || form.profile) shapes.add(box.map((v, i) => v + (i < 2 ? -reach : reach)), thing);
    if (form.tone || form.bare || form.wood !== undefined || form.farm !== undefined || form.snow !== undefined || form.rocky !== undefined) {
      const by = 14 + (form.fray ?? 0);
      (form.last ? lasting : looks).add(box.map((v, i) => v + (i < 2 ? -by : by)), thing);
    }
  });
  const { streets } = createPlan(layout);
  streets.forEach((street) => {
    const { edge, box } = edgeOf({ line: street.line, width: street.width });
    looks.add(box.map((v, i) => v + (i < 2 ? -5 : 5)), { edge, street: true, colour: toneOf(street.tone ?? paving[street.kind] ?? paving.lane ?? '#7a6e5e'), amount: 0.92, sand: street.kind === 'main' ? 0.24 : street.kind === 'path' ? 0.6 : 0.4, bare: street.kind === 'path' ? 0.7 : 1, fray: street.kind === 'main' ? 0.6 : 1.5 });
    if (street.level) {
      const wide = edgeOf({ line: street.line, width: street.width + 3 });
      const slope = street.slope ?? 14;
      shapes.add(wide.box.map((v, i) => v + (i < 2 ? -slope : slope)), { line: street.line, profile: true, order: forms.length, edge: wide.edge, slope });
    }
  });
  // Between the houses the grass is trodden down and nothing tall grows.
  const quarters = (layout.districts ?? []).filter((d) => d.outline).map((d) => ({ ...edgeOf({ outline: d.outline }), worn: d.worn ?? 0.5, colour: toneOf(paving.yard ?? paving.lane ?? '#7a6e5e') }));
  for (const q of quarters) looks.add(q.box.map((v, i) => v + (i < 2 ? -20 : 20)), { ...q, quarter: true });
  for (const park of parks) looks.add(...park);

  // Ribs and clefts of a cliff, -1..1.
  const broken = (x, z) => 0.62 * wave(x * 6.3 + 17, z * 6.3) + 0.38 * wave(x * 15 + 5, z * 15 + 60);

  // Heights along a road: what is there, evened out.
  function level(form) {
    const points = [];
    for (let i = 1; i < form.line.length; i++) {
      const [[ax, az], [bx, bz]] = [form.line[i - 1], form.line[i]];
      const pieces = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 9));
      for (let p = i === 1 ? 0 : 1; p <= pieces; p++) points.push([mix(ax, bx, p / pieces), mix(az, bz, p / pieces), mix(form.line[i - 1][2], form.line[i][2], p / pieces)]);
    }
    const given = form.line[0].length > 2;
    let heights = points.map(([x, z, h]) => (given ? h : heightAt(x, z, form.order)));
    const { ends = [] } = form;
    for (let round = 0; round < (form.even ?? (given ? 2 : 14)); round++) {
      heights = heights.map((h, i) => (i === 0 ? ends[0] ?? h : i === heights.length - 1 ? ends[1] ?? h : (heights[i - 1] + h * 2 + heights[i + 1]) / 4));
    }
    form.points = points;
    form.heights = heights;
  }
  function heightAt(x, z, before = Infinity) {
    let h = open(x, z);
    for (const form of shapes.at(x, z)) {
      if (form.order >= before) continue;
      const edge = form.edge(x, z) + (form.crag ? form.crag * broken(x, z) : 0);
      if (edge <= -form.slope) continue;
      let { top } = form;
      if (form.profile) {
        if (!form.heights) level(form);
        const [, along] = toLine(form.points, x, z);
        const i = Math.min(form.heights.length - 2, Math.floor(along));
        top = mix(form.heights[i], form.heights[i + 1], along - i);
      } else if (form.lumpy) top += form.lumpy * wave(x * 2.1 + 9, z * 2.1);
      const to = form.only === 'raise' ? Math.max(h, top) : form.only === 'dig' ? Math.min(h, top) : top;
      h = mix(h, to, smooth(-form.slope, 0, edge));
    }
    return h;
  }
  const getHeight = (x, z) => heightAt(x, z);

  const worn = (x, z, much) => smooth(0.35 - much, 0.95 - much, wave(x * 3.1 + 40, z * 3.1) * 0.6 + 0.5);
  function bare(x, z) {
    let v = 0;
    for (const form of looks.at(x, z)) {
      if (form.quarter) {
        const t = smooth(-18, 0, form.edge(x, z));
        if (t > 0) v = Math.max(v, 0.3 * t, worn(x, z, form.worn) * t);
      } else if (form.last) v = mix(v, form.bare ?? 0, smooth(-1.5, 1.5, form.edge(x, z)));
      else if (form.bare) v = Math.max(v, form.bare * smooth(-1.5, 1.5, form.edge(x, z)));
    }
    return v;
  }

  const blend = (out, tone, t) => {
    if (t <= 0 || !tone) return;
    out.r = mix(out.r, tone[0], t);
    out.g = mix(out.g, tone[1], t);
    out.b = mix(out.b, tone[2], t);
  };
  const shingle = forms.some((form) => form.rocky);
  const tread = (out, t) => shingle && (out.crag = mix(out.crag ?? 0, 2, t));
  const base = cover && { ...cover, colour: toneOf(cover.tone) };
  function paint(x, z, h, out) {
    if (base) blend(out, base.colour, base.amount * (1 - smooth(500, 1300, Math.max(Math.abs(x), Math.abs(z)) - 200)));
    for (const form of looks.at(x, z)) {
      const edge = form.edge(x, z);
      if (form.quarter) {
        const t = smooth(-18, 0, edge);
        out.farm *= 1 - t;
        tread(out, t);
        out.sand *= 1 - 0.35 * t * worn(x, z, form.worn);
        blend(out, form.colour, t * 0.85 * worn(x, z, form.worn));
        continue;
      }
      const t = smooth(-(form.fray ?? 3), form.fray ?? 3, edge + (form.ragged ?? form.fray ?? 0) * 1.4 * wave(x * 9, z * 9));
      if (t <= 0) continue;
      if (form.wood !== undefined) out.wood = mix(out.wood, form.wood, t);
      if (form.farm !== undefined || form.bare) out.farm = mix(out.farm, form.farm ?? 0, t);
      if (form.sand !== undefined) out.sand = Math.min(out.sand, mix(out.sand, form.sand, t));
      if (form.rocky !== undefined) out.crag = mix(out.crag ?? 0, form.rocky, t);
      else if (form.street) tread(out, t);
      if (form.snow !== undefined) out.snow = mix(out.snow, form.snow, t);
      // Trodden snow is dirty, but it is still snow.
      else if (form.bare && out.snow) out.snow *= 1 - 0.55 * t * form.bare;
      blend(out, form.colour, t * form.amount);
    }
  }

  return {
    /** Called once by land.js: `shape(x, z)` is the natural ground, in coordinates of this region. */
    join(shape) {
      open = shape;
      for (const form of forms) delete form.heights;
    },
    natural: (x, z) => open(x, z),
    getHeight,
    isWater: (x, z) => getHeight(x, z) < 0,
    paint,
    bare,
  };
}
