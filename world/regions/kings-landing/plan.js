// The country round King's Landing: roads from its gates, villages, orchards and what covers the ground. Written like
// the `layout.json` of the other towns, because the same builders read it (builder/ground.js, builder/town.js). The city
// itself stays in kings-landing/layout.json. Pure data and maths: workers use it too.
const road = (id, line, width, more = {}) => ({ id, line, width, kind: 'main', level: true, empty: true, slope: 9, ...more });
const lane = (line, width = 5) => ({ line, width, kind: 'lane', level: true, slope: 6 });

/** `layout`: that of the city. */
export function surroundings(layout) {
  const ring = layout.walls.segments[0];
  const { north_shore: north, south_shore: south } = layout.water;
  const { tourney_grounds: tourney, red_keep: keep, harbour } = layout.landmarks;
  const [x0, x1] = layout.world_bounds.x;
  const [z0, z1] = layout.world_bounds.z;
  const [quay0, quay1] = harbour.quay_x;

  const streets = [
    road('kingsroad', [[-1450, -1238], [-1530, -1430], [-1500, -1780], [-1600, -2280], [-1560, -3000]], 14),
    road('goldroad', [[-1988, -372], [-2180, -430], [-2600, -350], [-3000, -430], [-3500, -330]], 13),
    road('roseroad', [[-2238, 812], [-2420, 822], [-2620, 790], [-2900, 880], [-3200, 1010], [-3500, 1040]], 13),
    road('rosby_road', [[1925, -946], [2080, -1080], [2350, -1300], [2600, -1700], [2900, -2050], [3500, -2300]], 13),
    road('coast_road', [[2256, 0], [2420, -50], [2700, -190], [3050, -330], [3500, -520]], 11),
    road('old_road', [[411, -1148], [420, -1360], [330, -1750], [460, -2250], [400, -3000]], 10),
    road('tow_path', [[quay0 - 20, 1306], [-1900, 1262], [-2230, 1180], [-2440, 1130], [-2420, 822]], 6),
    road('wood_road', [[-530, 1712], [-500, 1950], [-620, 2300], [-560, 2650], [-600, 3000]], 11),
    // Villages.
    lane([[-1500, -1780], [-1390, -1800], [-1300, -1880]]), lane([[-1500, -1780], [-1610, -1760], [-1700, -1800]]), lane([[-1390, -1800], [-1400, -1900], [-1540, -2000]]),
    lane([[-2800, -388], [-2810, -500], [-2760, -600]]), lane([[-2800, -388], [-2790, -280], [-2830, -190]]),
    lane([[2600, -1700], [2500, -1760], [2440, -1870]]), lane([[2600, -1700], [2700, -1650], [2790, -1560]]), lane([[2500, -1760], [2580, -1860], [2740, -1862]]),
    lane([[330, -1750], [220, -1770], [130, -1850]]), lane([[330, -1750], [430, -1700], [540, -1720]]),
    lane([[2700, -190], [2690, -90], [2740, 20]]), lane([[2690, -90], [2590, -40], [2520, 60]]), lane([[2690, -90], [2800, -70], [2880, -40]]),
    lane([[-512, 1800], [-420, 1820], [-330, 1800], [-250, 1822]]), lane([[-512, 1800], [-610, 1810], [-700, 1800]]), lane([[-420, 1820], [-400, 1910], [-300, 1960]]),
  ];
  // [x, z, wide, deep, turned, blossom]
  const orchards = [
    [-1290, -1690, 130, 90, 12, '#e6c3c8'], [-1750, -1560, 120, 100, -20, null], [-2560, -600, 150, 90, 6, '#efe6d6'], [-2960, -190, 120, 110, 15, null], [2330, -1640, 130, 90, 35, '#e6c3c8'],
    [2890, -1720, 110, 100, -30, null], [640, -1560, 140, 90, 5, '#efe6d6'], [150, -2010, 110, 90, -14, '#e6c3c8'], [2960, -200, 110, 70, 22, null], [-2700, 560, 140, 100, 10, '#e6c3c8'], [-960, -1660, 120, 90, 25, null],
  ];
  // Rows of vines on sunny slopes, along the same turn.
  const vineyards = [[1050, -1420, 150, 110, 14], [1310, -1500, 140, 100, 20], [-2420, 420, 120, 130, 4], [-2330, -760, 130, 100, -30]];

  const between = (line, from, to) => line.filter(([x]) => x > from && x < to);
  const plot = ([x, z, wide, deep, turn], by) => ({ at: [x, z], size: [wide + by, deep + by], turn_deg: turn });
  const forms = [
    // Fields to the north and west, the Kingswood to the south; copses between them.
    { outline: [[x0, z0], [x1, z0], [x1, -100], ...[...between(north, x0, x1)].reverse(), [x0, 1500]], farm: 0.85, wood: 0.04, fray: 60, ragged: 30 },
    { outline: [[x0, 2010], ...between(south, x0, x1).map(([x, z]) => [x, z + 60]), [x1, 2660], [x1, z1], [x0, z1]], wood: 1, farm: 0, fray: 40, ragged: 30 },
    { at: [-512, 1850], radius: 215, wood: 0.05, farm: 0.4, tone: 'meadow', amount: 0.4, fray: 50, ragged: 20 },
    ...[[-1050, -2350, 330], [-2300, -1500, 360], [-3050, -900, 260], [1300, -2300, 380], [3050, -1150, 260], [900, -2820, 260], [-2650, -2500, 420], [-3200, 420, 190], [2050, -2550, 300]].map(([x, z, radius]) => ({ at: [x, z], radius, wood: 0.95, farm: 0, fray: 50, ragged: 45 })),
    // Pine and cypress hold on to the slopes under the Red Keep.
    { at: keep.center, radius: 600, farm: 0, wood: 0.35, fray: 50, ragged: 25 },
    // Nobody lets a wood come close to the walls.
    { line: [...ring, ring[0]], width: 130, wood: 0, farm: 0, fray: 30, ragged: 12 },
    ...orchards.map((o) => ({ ...plot(o, 12), wood: 0, farm: 0, bare: 0.3, tone: 'orchard', amount: 0.6, fray: 5 })),
    ...vineyards.map((o) => ({ ...plot(o, 8), wood: 0, farm: 0, bare: 0.36, tone: 'vines', amount: 0.75, fray: 4 })),
    { at: tourney.center, size: [300, 210], turn_deg: 0, wood: 0, farm: 0, bare: 0.3, tone: 'meadow', amount: 0.5, fray: 14, ragged: 6 },
    { at: tourney.center, size: [230, 130], turn_deg: 0, bare: 0.9, tone: 'lists', amount: 0.8, fray: 8, ragged: 5 },
    { at: keep.center, size: [470, 370], turn_deg: 0, wood: 0, bare: 0.3, tone: 'yard', amount: 0.35, fray: 16, ragged: 10 },
    // Trodden ground along the foot of the walls and before the gates.
    { line: ring, width: 34, bare: 0.4, tone: 'yard', amount: 0.55, fray: 7, ragged: 7 },
    ...layout.walls.gates.map(({ pos }) => ({ at: pos, radius: 58, wood: 0, farm: 0, bare: 0.95, tone: 'road', amount: 0.85, fray: 16, ragged: 9 })),
    // The strip between wall and river is all quay and yards.
    { outline: [[quay0 - 90, 1040], [-1320, 1100], [-530, 1210], [-20, 1220], [500, 1080], ...[...between(north, quay0 - 90, 520)].reverse(), [quay0 - 90, 1330]], wood: 0, farm: 0, bare: 1, rocky: 2, tone: 'wharf', amount: 0.9, fray: 5, ragged: 4 },
    ...[[-1500, -1800, 40], [2600, -1700, 36], [2690, -90, 30], [-512, 1800, 34], [-2800, -388, 32], [330, -1750, 30]].map(([x, z, radius]) => ({ at: [x, z], radius, wood: 0, farm: 0, bare: 0.75, tone: 'yard', amount: 0.75, fray: 12, ragged: 8 })),
    ...streets.map(({ line, width, kind }) => ({ line, width: width + (kind === 'main' ? 9 : 22), wood: 0, farm: 0, bare: 0.3, fray: 6, ragged: 3 })),
    { outline: ring, wood: 0, farm: 0, bare: 1, rocky: 2, fray: 3, ragged: 0 },
    // The cliff below the Red Keep stands on shingle and rock.
    { line: layout.cliffs[0].line, width: 170, rocky: 1, farm: 0, fray: 30 },
    { line: layout.cliffs[0].line, width: 74, wood: 0, bare: 0.8, fray: 8 },
  ];

  return {
    id: 'kings-landing-country',
    ground: {
      tones: { meadow: '#6c7b3a', orchard: '#5f7a35', vines: '#7a6b45', yard: '#86725a', road: '#b39a70', lists: '#a8905f', wharf: '#8d7f69' },
      streets: { main: 'road', lane: 'road', yard: 'yard' },
      forms,
    },
    streets,
    orchards,
    vineyards,
    town: {
      moss: 1.2,
      colours: { stone: '#b5a68a', dark: '#85765f', trim: '#cfc1a4', roof: '#a5633f', timber: '#4f3d2e', wood: '#7a6248', banner: '#a3151a' },
      homes: { stoneShare: 0.6, colours: { logs: ['#7a6650', '#8a7257', '#6a5844'], roofs: ['#a08650', '#8f7748', '#ab9159', '#a5633f'], rubble: ['#c2b394', '#b3a283', '#d0c2a3', '#a69678'], doors: ['#8a3a2a', '#3f5a48', '#4a3a2c', '#38506a'] } },
      piers: [{ from: [2722, 124], heading_deg: 8, length: 46 }, { from: [2800, 92], heading_deg: 4, length: 34 }, { from: [-556, 1704], heading_deg: 180, length: 30 }, { from: [-420, 1705], heading_deg: 176, length: 26 }],
      deck: 1.6,
      flock: { at: [-1180, -1980], radius: 60, count: 46 },
      density: 0.92, gap: [3, 11], tall: 0.12, per_route: 7,
      squares: [{ at: [-1500, -1800], radius: 26, stalls: 5, well: true }, { at: [2600, -1700], radius: 24, stalls: 4, well: true }, { at: [-512, 1800], radius: 24, stalls: 5, well: true }],
      houses: [
        { at: [-1463, -1762], facing_deg: 250, size: [20, 11], floors: 2, sign: true }, { at: [2566, -1664], facing_deg: 130, size: [18, 10], floors: 2, sign: true }, { at: [-2836, -420], facing_deg: 40, size: [17, 10], floors: 2, sign: true },
        { at: [-560, 1764], facing_deg: 100, size: [18, 10], floors: 2, sign: true }, { at: [2650, -232], facing_deg: 20, size: [16, 9], floors: 2, sign: true }, { at: [294, -1712], facing_deg: 110, size: [15, 9], floors: 2 },
      ],
    },
  };
}
