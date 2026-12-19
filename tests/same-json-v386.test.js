// v386 (the owner's report of 18 Dec 2026: "everyonce in a while the app randomly freezes"): a full read (every launch, a return after 15 minutes, every 15
// minutes on the coach's devices) asks sameRec for every record of the account in one go. A record this device wrote keeps this device's
// order of keys, while the server sends its own (shortest first): the plain comparison never matched, and both copies were written out with
// sorted keys at every read (measured in Node, 1,426 workouts: 209 ms against 31; four times that on a phone). sameJson now walks the two
// copies side by side first and says "the same" when they hold the very same JSON whatever the order of their keys; whenever it is not sure
// it says no and the old comparisons decide. So sameRec answers exactly as it did, for every pair: checked here against v385's own code.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
await load();
const { sameRec } = await import("../app/sync.js");
const { ALIASES } = await import("../app/catalog.js");
// v385's sameRec, word for word
const trimEnd = (a) => { if (!Array.isArray(a)) return a; let n = a.length; while (n && (a[n - 1] == null || a[n - 1] === "")) n--; return n === a.length ? a : a.slice(0, n); };
const normRow = (x) => { if (!x || typeof x !== "object") return x; const y = { ...x, weights: trimEnd(x.weights), repsDone: trimEnd(x.repsDone), ...(typeof x.name === "string" && ALIASES[x.name] ? { name: ALIASES[x.name] } : {}) }; for (const g of ["weights", "repsDone", "alts"]) if (Array.isArray(y[g]) && !y[g].length) delete y[g]; if (!y.done) delete y.done; return y; };
const canon = (v) => JSON.stringify(v, (k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((kk) => [kk, x[kk]])) : x));
const was = (a, b) => JSON.stringify(a) === JSON.stringify(b) || (!!a && !!b && canon(Array.isArray(a.rows) ? { ...a, rows: a.rows.map(normRow) } : a) === canon(Array.isArray(b.rows) ? { ...b, rows: b.rows.map(normRow) } : b));
const jsonb = (v) => (Array.isArray(v) ? v.map(jsonb) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort((a, b) => a.length - b.length || (a < b ? -1 : a > b ? 1 : 0)).map((k) => [k, jsonb(v[k])])) : v);   // a record as the server hands it back: keys shortest first
const workout = (n) => ({ id: "t" + n, clientId: "c1", title: "Upper body", date: "2026-12-18", createdAt: "2026-12-01T10:00:00.000Z", completedAt: null, skippedAt: null, inPerson: true,
  rows: [1, 2, 3].map((k) => ({ id: "r" + n + k, label: String(k), name: "Barbell bench press", sets: 4, reps: "8", rest: "90 sec", tempo: "", weights: ["100", "100", "", ""], repsDone: ["8", "8"], setsDone: 2, done: false, note: "", alts: [] })) });
const counting = (fn) => { const own = JSON.stringify; let n = 0; JSON.stringify = function (...a) { n++; return own.apply(this, a); }; try { return [fn(), n]; } finally { JSON.stringify = own; } };

test("v386: a record this device wrote against the server's copy of it (the same words, the server's order of keys): the same, and nothing is written out to tell (v385: four times, twice with sorted keys)", () => {
  const mine = workout(1), theirs = jsonb(JSON.parse(JSON.stringify(mine)));
  assert.notStrictEqual(JSON.stringify(mine), JSON.stringify(theirs), "the two orders really differ");
  const [same, writes] = counting(() => sameRec(mine, theirs));
  assert.strictEqual(same, true); assert.strictEqual(writes, 0, "JSON.stringify calls: " + writes);
});

test("v386: a real difference is still seen, and what counted as the same by a row's own rules still does (empty sets at the end, an empty list for none, an old name for its new one)", () => {
  const mine = workout(2), theirs = jsonb(JSON.parse(JSON.stringify(mine)));
  for (const change of [(t) => { t.title = "Lower body"; }, (t) => { t.rows[1].weights[1] = "102.5"; }, (t) => { t.rows.pop(); }, (t) => { t.completedAt = "2026-12-18T10:00:00.000Z"; }, (t) => { delete t.inPerson; }, (t) => { t.extra = 1; }, (t) => { t.rows[0].done = true; }]) {
    const other = JSON.parse(JSON.stringify(theirs)); change(other); assert.strictEqual(sameRec(mine, other), false); assert.strictEqual(was(mine, other), false);
  }
  const loose = JSON.parse(JSON.stringify(theirs)); loose.rows[0].weights = ["100", "100"]; delete loose.rows[1].alts; delete loose.rows[2].done;   // what normRow reads as no difference
  assert.strictEqual(was(mine, loose), true); assert.strictEqual(sameRec(mine, loose), true);
  const old = Object.keys(ALIASES)[0]; if (old) { const a = workout(3), b = jsonb(JSON.parse(JSON.stringify(a))); a.rows[0].name = old; b.rows[0].name = ALIASES[old]; assert.strictEqual(was(a, b), true); assert.strictEqual(sameRec(a, b), true); }
});

test("v386: sameRec answers as v385's did for every one of 60,000 made-up pairs, odd values among them (what JSON leaves out or rewrites, objects that are no plain ones)", () => {
  let seed = 7; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, pick = (a) => a[Math.floor(rnd() * a.length)];
  const VALS = [0, -0, 1, 1.5, NaN, Infinity, "", "a", "8", true, false, null, undefined, [], [""], ["", ""], [null], [undefined], {}, { a: 1 }, { a: undefined }, new Date(0), () => 1, Symbol.for("x"), Object.keys(ALIASES)[0] || "x", Object.values(ALIASES)[0] || "y", Object.create({ inherited: 1 })];
  const row = () => { const r = {}; for (const k of ["id", "label", "name", "sets", "reps", "weights", "repsDone", "alts", "done", "note", "x"]) if (rnd() < 0.7) r[k] = pick(VALS); return r; };
  const rec = () => { const t = {}; for (const k of ["id", "clientId", "title", "date", "completedAt", "zone", "inPerson"]) if (rnd() < 0.7) t[k] = pick(VALS); if (rnd() < 0.8) t.rows = rnd() < 0.1 ? pick(VALS) : Array.from({ length: Math.floor(rnd() * 3) }, row); return t; };
  const shuffle = (v) => (Array.isArray(v) ? v.map(shuffle) : v && typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype ? Object.fromEntries(Object.keys(v).sort(() => rnd() - 0.5).map((k) => [k, shuffle(v[k])])) : v);
  const tweak = (v) => { const c = shuffle(v); if (c && typeof c === "object") { const ks = Object.keys(c); if (ks.length && rnd() < 0.5) { const k = pick(ks); if (rnd() < 0.5) delete c[k]; else c[k] = pick(VALS); } else c["k" + Math.floor(rnd() * 3)] = pick(VALS); } return c; };
  let same = 0, differ = 0;
  for (let i = 0; i < 60000; i++) {
    const a = rnd() < 0.05 ? pick(VALS) : rec(), b = rnd() < 0.5 ? shuffle(a) : rnd() < 0.5 ? tweak(a) : rec();
    let x, y; try { x = was(a, b); } catch (_) { x = "threw"; } try { y = sameRec(a, b); } catch (_) { y = "threw"; }
    if (x !== y) assert.fail("pair " + i + ": v385 " + x + ", now " + y + ": " + (() => { try { return JSON.stringify([a, b]); } catch (_) { return "(unprintable)"; } })());
    if (x === true) same++; else differ++;
  }
  assert.ok(same > 10000 && differ > 10000, "both answers well covered: " + same + " the same, " + differ + " not");
});

test("v386 guard: sameRec tries the side-by-side walk first, then v385's two comparisons", () => {
  const src = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "app", "sync.js"), "utf8");
  assert.ok(src.includes("const sameRec = (a, b) => sameJson(a, b) || JSON.stringify(a) === JSON.stringify(b) || (!!a && !!b && canon(Array.isArray(a.rows) ? { ...a, rows: a.rows.map(normRow) } : a) === canon(Array.isArray(b.rows) ? { ...b, rows: b.rows.map(normRow) } : b));"));
});
