// Review round 1 (lens "videos"): a small in-memory IndexedDB so the device database ("kv", the videos waiting as "vid:<post id>") can be read in Node.
// Imported before load.js. Values are kept as given (Blobs included); keys are strings.
export const idbStore = new Map();
const later = (f) => setTimeout(f, 0);
globalThis.IDBKeyRange = { bound: (lo, hi) => ({ lo, hi }) };
globalThis.indexedDB = {
  open() {
    const r = { result: null, onsuccess: null, onerror: null, onupgradeneeded: null };
    later(() => {
      const db = {
        createObjectStore() {}, close() {}, onversionchange: null,
        transaction(_name, _mode) {
          const tx = { oncomplete: null, onerror: null, onabort: null };
          const done = () => later(() => tx.oncomplete && tx.oncomplete());
          const req = (val) => { const q = { result: undefined, onsuccess: null, onerror: null }; later(() => { q.result = typeof val === "function" ? val() : val; if (q.onsuccess) q.onsuccess(); }); return q; };
          tx.objectStore = () => ({
            get: (k) => req(() => idbStore.get(k)),
            put: (v, k) => { idbStore.set(k, v); done(); return req(undefined); },
            delete: (k) => { idbStore.delete(k); done(); return req(undefined); },
            getAllKeys: (range) => req(() => [...idbStore.keys()].filter((k) => !range || (k >= range.lo && k <= range.hi))),
          });
          return tx;
        },
      };
      r.result = db; if (r.onupgradeneeded) r.onupgradeneeded(); if (r.onsuccess) r.onsuccess();
    });
    return r;
  },
};
