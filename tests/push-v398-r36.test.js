// v398's check round 36 (27 Dec 2026, two reviewers: the newest code and the join with v397; the whole feature end to end), one finding of both,
// LA1 and LB1: Send a Test Alert on a phone's bad line, the ask lost and its look too, the sign-in's read answered, and the phone put away about the
// look that then decides (round 35, KB1); LB2 (LA2), found in the first shape of that fix, and LA3, in its second. In Node, the real main.js (push-v398-r36-probe.mjs, one
// scene a process, all at once). Made-up people.
import path from "node:path";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (m) => new Promise((done) => execFile(process.execPath, [path.join(here, "push-v398-r36-probe.mjs"), ...m.split(" ")], { encoding: "utf8", timeout: 60000 }, (e, so, se) => {
  try { if (e) throw e; done(JSON.parse(String(so).trim().split("\n").pop())); } catch (x) { done({ err: m + ": " + String((se || "") + (x.message || x) + so).slice(-600) }); }
}));
const SCENES = ["read-flick right iphone", "read-lock right iphone", "frozen right iphone", "look-flick right iphone", "look-lock right iphone", "down right iphone", "thrice right iphone", "read-flick secret iphone", "look-lock secret iphone",
  "read-flick none iphone", "look-flick none iphone", "read-flick right mac", "gone right iphone", "heard right iphone", "read-long right iphone", "look-long right iphone",
  "read-short right iphone", "read-short secret iphone", "frozen none iphone", "frozen-down right iphone", "read-early right iphone", "read-early none iphone",
  "obeyed right iphone", "obeyed-soon right iphone", "obeyed-first right iphone", "flick-long right iphone", "gone-read right iphone", "first-lock right iphone"];
const r = Object.fromEntries(await Promise.all(SCENES.map(async (m) => [m, await run(m)])));
const NONE = "Couldn\u2019t reach the push function. Check that it\u2019s deployed as push with this release\u2019s code, and that its JWT verification is off.", LOCK = "The answer didn\u2019t come back. Lock your iPhone now: if it went through, the alert comes in a few seconds.", MACLOST = "The answer didn\u2019t come back. If no alert comes in a few seconds, try again.", SECRET = "Alerts aren\u2019t set up on the server yet: the push function\u2019s secret is missing or wrong.", SENDING = "Sending\u2026", CHECKING = "Checking whether the alert came\u2026", AGAIN = "Lock your iPhone again: if it went through, the alert comes in a few seconds.";
// the words in their order, whether the alert is awaited, the looks sent, and for each look after the read whether the page had been in front long enough
const at = (m) => { const x = r[m]; assert.strictEqual(x.err, undefined, x.err); assert.strictEqual(x.on, true, "alerts on before it: " + JSON.stringify(x)); assert.deepStrictEqual([x.asks, x.reads], [1, 1], JSON.stringify(x)); return { words: x.words, awaited: x.awaited, looks: x.looks, front: x.front.map((f) => (f === null ? "never away" : f === -1 ? "away" : f >= 1450 ? "1.5 s in front" : f < 1000 ? "at the return" : f + " ms after the return")) }; };

test("check round 36, LA1, LB1: the phone put away as the sign-in's read answers, for a moment or locked, the function is asked once Fiala has been in front 1.5 s again, so a right setup keeps its order to lock and a wrong secret is named (before: nothing was sent, and \u201cCouldn\u2019t reach the push function\u2026\u201d stood for a setup that was right)", () => {
  for (const m of ["read-flick right iphone", "read-lock right iphone"]) assert.deepStrictEqual(at(m), { words: [SENDING, LOCK], awaited: true, looks: 2, front: ["1.5 s in front"] }, m);
  assert.deepStrictEqual(at("read-flick secret iphone"), { words: [SENDING, SECRET], awaited: false, looks: 2, front: ["1.5 s in front"] });
});
test("check round 36, LA1, LB1: put away over that look, it is asked again at the return, as every other request of the tap", () => {
  for (const m of ["look-flick right iphone", "look-lock right iphone"]) assert.deepStrictEqual(at(m), { words: [SENDING, LOCK], awaited: true, looks: 3, front: ["never away", "1.5 s in front"] }, m);
  assert.deepStrictEqual(at("look-lock secret iphone"), { words: [SENDING, SECRET], awaited: false, looks: 3, front: ["never away", "1.5 s in front"] });
});
test("check round 36, LA3: back already as the read's answer is handed over (iOS stops a locked phone's page), the look goes at once, so the order to lock comes before the alert, not 1.5 s on; unanswered, in the return's first moments, where a line not up yet blamed the setup, it goes twice more, 1.5 s in front each time", () => {
  for (const m of ["frozen right iphone", "read-short right iphone"]) assert.deepStrictEqual(at(m), { words: [SENDING, LOCK], awaited: true, looks: 2, front: ["at the return"] }, m);
  assert.deepStrictEqual(at("read-short secret iphone"), { words: [SENDING, SECRET], awaited: false, looks: 2, front: ["at the return"] });
  assert.deepStrictEqual(at("frozen-down right iphone"), { words: [SENDING, LOCK], awaited: true, looks: 4, front: ["at the return", "1.5 s in front", "1.5 s in front"] });
  assert.deepStrictEqual(at("frozen none iphone"), { words: [SENDING, NONE], awaited: true, looks: 4, front: ["at the return", "1.5 s in front", "1.5 s in front"] });
});
test("check round 36: put away as the read's answer came, the first look after the return unanswered goes once more; back 1.5 s and more before that answer, one look decides, as with the phone never away", () => {
  assert.deepStrictEqual(at("down right iphone"), { words: [SENDING, LOCK], awaited: true, looks: 3, front: ["1.5 s in front", "1.5 s in front"] });
  assert.deepStrictEqual(at("read-early right iphone"), { words: [SENDING, LOCK], awaited: true, looks: 2, front: ["1.5 s in front"] });
  assert.deepStrictEqual(at("read-early none iphone"), { words: [SENDING, NONE], awaited: true, looks: 2, front: ["1.5 s in front"] });
});
test("check round 36, LB2: a lock that held the read, or that look, past the alert's time counts as one at the return: the page checks whether the alert came, never the order to lock once more for an alert that can no longer come", () => {
  for (const [m, looks, front] of [["read-long right iphone", 2, ["at the return"]], ["look-long right iphone", 3, ["never away", "1.5 s in front"]]]) { const x = at(m); assert.deepStrictEqual({ ...x, words: x.words.slice(0, 2) }, { words: [SENDING, CHECKING], awaited: true, looks, front }, m); }
});
test("check round 37, MA1, MA3: the order to lock on screen already, obeyed over the look after the read, or over the tap's own before it, which is lost with it: his return is answered at once, once due by the page's checking, before then by the order again (before: the order he had just obeyed stood until the next answer)", () => {
  const x = at("obeyed right iphone"), y = at("obeyed-soon right iphone"), said = (m, w) => r[m].since[r[m].words.indexOf(w)];
  assert.deepStrictEqual([x.words.slice(0, 3), y.words.slice(0, 3)], [[SENDING, LOCK, CHECKING], [SENDING, LOCK, AGAIN]]);
  assert.ok(said("obeyed right iphone", CHECKING) < 1000 && said("obeyed-soon right iphone", AGAIN) < 1000, "said at the return, not 1.5 s on: " + JSON.stringify([r["obeyed right iphone"], r["obeyed-soon right iphone"]]));
  assert.deepStrictEqual([x.looks, y.looks, x.front.slice(2), y.front.slice(2)], [4, 4, ["1.5 s in front"], ["1.5 s in front"]]);
  assert.deepStrictEqual(at("obeyed-first right iphone").words, [SENDING, LOCK, CHECKING]); assert.ok(said("obeyed-first right iphone", CHECKING) < 1000, "before the read's answer: " + JSON.stringify(r["obeyed-first right iphone"]));
});
test("check round 37, MA2 (three ways to break that code no test caught): a brief look away over a slow read is no lock, so the order to lock, never the page's checking for a phone never locked; a sign-in that ends as the read is answered sends no look; the first look lost in a lock goes the lock's road, the order again", () => {
  assert.deepStrictEqual(at("flick-long right iphone"), { words: [SENDING, LOCK], awaited: true, looks: 2, front: ["1.5 s in front"] });
  assert.deepStrictEqual(at("gone-read right iphone"), { words: [SENDING, ""], awaited: false, looks: 1, front: [] });
  const x = at("first-lock right iphone"); assert.deepStrictEqual([x.words, x.awaited], [[SENDING, AGAIN], true]);
});
test("check round 36's limits: a function that is not there, or its JWT verification left on, is still named in that same test; three such looks at most, however often the phone is put away; a hidden tab on his Mac is asked at once", () => {
  assert.deepStrictEqual(at("read-flick none iphone"), { words: [SENDING, NONE], awaited: true, looks: 3, front: ["1.5 s in front", "1.5 s in front"] });
  assert.deepStrictEqual(at("look-flick none iphone"), { words: [SENDING, NONE], awaited: true, looks: 4, front: ["never away", "1.5 s in front", "1.5 s in front"] });
  assert.deepStrictEqual(at("thrice right iphone"), { words: [SENDING, NONE], awaited: true, looks: 4, front: ["never away", "1.5 s in front", "1.5 s in front"] });
  assert.deepStrictEqual(at("read-flick right mac"), { words: [SENDING, MACLOST], awaited: true, looks: 2, front: ["away"] });
});
test("check round 36: a sign-in that ends, or the alert heard, while that look waits for the return: nothing more is sent, and no words of the setup come over it", () => {
  assert.deepStrictEqual(at("gone right iphone"), { words: [SENDING, ""], awaited: false, looks: 1, front: [] });
  assert.deepStrictEqual(at("heard right iphone"), { words: [SENDING], awaited: true, looks: 1, front: [] });
});
