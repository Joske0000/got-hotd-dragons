// What was broken and burnt is still there on the next visit: it is written into the browser's own store (IndexedDB),
// on this computer only. Each part of the world that remembers something has a `past`:
//   take()            what has changed since the last call, as a Map key -> value (undefined: forget it)
//   give(key, value)  puts one such value back, before anything has been loaded
// Values are plain data and typed arrays. Without a store the world works as before and forgets.
const FORMAT = 1; // raise it when old records cannot be read any more
const EVERY = 3; // seconds

const asked = (request) => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

/** The store of this browser, or null where there is none (private windows, tests). */
export async function openStore(name = 'westeros') {
  try {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('past');
    // Some browsers never answer; the world does not wait for them.
    const db = await Promise.race([asked(request), new Promise((_, reject) => setTimeout(reject, 3000))]);
    db.onversionchange = () => db.close();
    const table = (mode) => db.transaction('past', mode).objectStore('past');
    return {
      async all() {
        const past = table('readonly');
        const [keys, values] = await Promise.all([asked(past.getAllKeys()), asked(past.getAll())]);
        return new Map(keys.map((key, n) => [key, values[n]]));
      },
      write(records) {
        const past = table('readwrite');
        for (const [key, value] of records) value === undefined ? past.delete(key) : past.put(value, key);
        return new Promise((resolve, reject) => {
          past.transaction.oncomplete = resolve;
          past.transaction.onerror = past.transaction.onabort = () => reject(past.transaction.error);
        });
      },
      clear: () => asked(table('readwrite').clear()),
    };
  } catch {
    return null;
  }
}

/** `parts`: { name: past }. */
export function createMemory(store, parts) {
  let wait = EVERY;
  let known = 0; // records that have been read or written
  let shut = !store;
  function collect() {
    const records = new Map();
    for (const [name, past] of Object.entries(parts)) for (const [key, value] of past?.take() ?? []) records.set(`${name}/${key}`, value);
    return records;
  }
  async function save() {
    if (shut) return;
    const records = collect();
    if (!records.size) return;
    known += records.size;
    try {
      await store.write(records.set('format', FORMAT));
    } catch (error) {
      // Full or taken away: go on without it.
      shut = true;
      console.warn('The world cannot remember any more:', error);
    }
  }
  return {
    get works() {
      return !shut;
    },
    /** Whether there is anything to forget. */
    get known() {
      return known > 0;
    },
    /** Call before the first region is loaded. */
    async recall() {
      if (shut) return;
      try {
        const records = await store.all();
        if (records.size && records.get('format') !== FORMAT) return void (await store.clear());
        for (const [record, value] of records) {
          const cut = record.indexOf('/');
          if (cut < 0) continue;
          known++;
          try {
            parts[record.slice(0, cut)]?.give(record.slice(cut + 1), value);
          } catch (error) {
            console.warn('A record of the past cannot be read:', record, error);
          }
        }
      } catch (error) {
        shut = true;
        console.warn('What was remembered cannot be read:', error);
      }
    },
    save,
    /** Every frame. */
    update(dt) {
      if ((wait -= dt) > 0) return;
      wait = EVERY;
      save();
    },
    /** Everything stands again, once the page has been loaded anew. */
    async forget() {
      const last = shut;
      shut = true; // or the ruins of this moment would be written down once more
      if (!last) await store.clear();
    },
  };
}
