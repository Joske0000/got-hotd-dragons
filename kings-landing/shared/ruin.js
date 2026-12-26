// Where buildings have been torn down, for everything that hangs on them: small details, flames and smoke that a
// module draws by itself. Whoever draws such things signs in here; world/ruins.js calls them all.
const lists = new WeakMap();

/** Set of functions (zone) => void. A zone is { inside(x, z), top } in world metres. */
export function ruinsOf(THREE) {
  if (!lists.has(THREE)) lists.set(THREE, new Set());
  return lists.get(THREE);
}

/** Calls `clear(inside)` with a test in the coordinates of the kit's own group, for as long as the kit exists. */
export function onRuin(THREE, kit, clear) {
  const list = ruinsOf(THREE);
  const hear = ({ inside }) => {
    const { elements: e } = kit.group.matrixWorld;
    clear((x, z) => inside(x + e[12], z + e[14]));
  };
  list.add(hear);
  kit.own({ dispose: () => list.delete(hear) });
}
