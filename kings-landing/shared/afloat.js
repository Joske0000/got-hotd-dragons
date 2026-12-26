// Ships that can burn. Whoever draws ships signs them in here; world/fire.js sets them alight and counts the seconds in
// `ship.burnt`, and the one who draws them asks wreck() how a ship lies by then: it chars, fills with water and sinks.
const lists = new WeakMap();
// Length, width, height of the deck and of the masts for a ship of scale 1.
const SIZES = { boat: [6.5, 1.8, 0.6, 1], poleboat: [13, 3.2, 1, 2.4], barge: [18, 6, 1.4, 3.8], longship: [26, 4.6, 1.2, 10], cog: [21, 7, 3, 17], galley: [38, 6, 2.6, 19] };

/** Set of fleets { list, long, wide, deck, mast, at() } where at() is the offset of the fleet in the world. */
export function shipsOf(THREE) {
  if (!lists.has(THREE)) lists.set(THREE, new Set());
  return lists.get(THREE);
}

/** `type` as in ships.js and boats.js; `list` holds { x, z, yaw, scale, beached? } in the coordinates of the kit. Returns what wreck() wants to know. */
export function signShips(THREE, kit, type, list) {
  const [long, wide, deck, mast] = SIZES[type.split('_')[0]];
  const fleet = { list, long, wide, deck, mast, at: () => kit.group.matrixWorld.elements };
  shipsOf(THREE).add(fleet);
  kit.own({ dispose: () => shipsOf(THREE).delete(fleet) });
  return fleet;
}

const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const WHOLE = { char: 0, down: 0, trim: 0, heel: 0, gone: false };

/** { char 0..1, down metres, trim and heel in radians, gone }. */
export function wreck(ship, { long, mast }) {
  if (!ship.burnt) return WHOLE;
  const length = long * ship.scale;
  const floats = 7 + length * 0.22; // seconds until the first plank gives way
  const sinks = 7 + length * 0.36;
  const k = Math.min(1, Math.max(0, (ship.burnt - floats) / sinks));
  const [a, b] = [Math.sin(ship.x * 1.7 + ship.z), Math.cos(ship.x - ship.z * 2.3)];
  const char = smooth(ship.burnt / floats);
  // On the beach there is nothing to sink into: it falls on its side.
  if (ship.beached !== undefined) return { char, down: smooth(k) * 0.35 * ship.scale, trim: 0, heel: smooth(k) * 0.5 * Math.sign(a || 1), gone: false };
  return { char, down: k ** 1.7 * (mast + 3 + length * 0.2) * ship.scale ** 0.3, trim: smooth(k * 1.6) * (0.2 + 0.25 * Math.abs(b)) * Math.sign(b || 1), heel: smooth(k * 1.3) * 0.7 * a, gone: k >= 1 };
}
