// v398's check round 21 (25 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). The app's side on the real
// page in headless Chrome (push-v398-r21-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s and the alert's 5 s of way
// shortened to 2 s each). JWT verification left on stands as the ask and every look coming back with no status while the sign-in's read
// answers, a dead line as everything failing; a lock or a look away is the page's own visibility, at set times from the tap. Since round 21 a
// hide under way is judged once its length is known: at its return (a brief look away, read as on screen), or once it has lasted 1.5 s (a lock).
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r21-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop());
const NONE = "Couldn\u2019t reach the push function. Check that it\u2019s deployed as push with this release\u2019s code, and that its JWT verification is off.";   // each road that ends on it asks the function once more after the sign-in's read since round 35 (KB1): one look more than before, and one more yet where the page was away as that read answered (aq1, aq1d: round 36, LA1 and LB1), each once the page has been in front 1.5 s, "Sending…" until then
const OFFLINE = "Couldn\u2019t send. Check the connection and try again.";
const NOTYET = "No alert yet. If none comes, try again. If it still doesn\u2019t come, turn Allow Notifications off and on.";
const AGAIN = "Lock your iPhone again: if it went through, the alert comes in a few seconds.";
const LOST = "The answer didn\u2019t come back. Lock your iPhone now: if it went through, the alert comes in a few seconds.";
const pick = (s) => ({ said: s.said, looks: s.looks });

test("check round 21: the page's own words, as these tests read them", () => {
  assert.deepStrictEqual({ none: r.NONE, offline: r.OFFLINE, notyet: r.NOTYET }, { none: NONE, offline: OFFLINE, notyet: NOTYET });
});

test("check round 21, AQ1: with JWT verification left on, the ask's and the look's refusals read on screen, a lock or a brief look away begun after them, while the sign-in's read is out, cuts nothing: the setup named, standing, no look owed (round 20 gave the lock's hedge, then \u201cNo alert yet\u2026 off and on\u201d)", () => {
  for (const [k, said, looks] of [["+2000", "Sending\u2026", 1], ["+3400", "Sending\u2026", 1], ["+8500", NONE, 3]]) assert.deepStrictEqual(pick(r.aq1[k]), { said, looks }, "aq1 " + k + ": " + JSON.stringify(r.aq1));
  assert.deepStrictEqual(r.aq1["+8500"].lookVis, ["visible", "visible", "visible"], "each look sent on screen: " + JSON.stringify(r.aq1));
  for (const [k, said, looks] of [["+900", "Sending\u2026", 1], ["+6000", NONE, 3]]) assert.deepStrictEqual(pick(r.aq1d[k]), { said, looks }, "aq1d " + k + ": " + JSON.stringify(r.aq1d));
});

test("check round 21, AQ1's guard (round 14, AC2): on a dead line the sign-in's read fails too, while the lock begun just after the tap is still under way: the connection's words are the lock's order, as before", () => {
  assert.deepStrictEqual(pick(r.aq1dead["+2000"]), { said: AGAIN, looks: 1 }, JSON.stringify(r.aq1dead));
});

test("check round 21, AQ4: brief looks away no longer add up to a lock for the ask's own failure: four of 0.5 s, the failure 0.15 s after the last return, JWT verification left on: the setup named, no look owed; after a lock, a brief look away since: the failure 0.15 s after that brief return is read as on screen, dated from then", () => {
  assert.deepStrictEqual(pick(r.aq4["+3700"]), { said: "Sending\u2026", looks: 1 }, "aq4 +3700 (sent within a moment of the last return, the look goes once more 1.5 s on since round 22, AT3): " + JSON.stringify(r.aq4));
  assert.deepStrictEqual(pick(r.aq4["+7500"]), { said: NONE, looks: 3 }, "aq4 +7500: " + JSON.stringify(r.aq4));
  assert.deepStrictEqual(r.aq4["+7500"].lookVis, ["visible", "visible", "visible"], JSON.stringify(r.aq4));
  const a = r.aq4after["+3000"];
  assert.deepStrictEqual(pick(a), { said: LOST, looks: 1 }, JSON.stringify(r.aq4after));
  assert.ok(a.sinceAsk >= 2000, "dated from the answer read on screen, not from the ask: " + JSON.stringify(a));
});

test("check round 21, AQ4's guard (round 12, Z2; round 13, AB2): a lock of 2 s since the ask, the failure 0.15 s after its own return: still read after a lock, dated from the ask, the look owed sent on screen", () => {
  const a = r.aq4lock["+2600"];
  assert.deepStrictEqual({ ...pick(a), sinceAsk: a.sinceAsk, lookVis: a.lookVis }, { said: AGAIN, looks: 1, sinceAsk: 1000, lookVis: ["visible"] }, JSON.stringify(r.aq4lock));
});

test("check round 21, AR2: a dead line, the ask's failure read in the lock's first moment: the lock's words once the hide has lasted 1.5 s, nothing sent while locked; at the unlock the look owed and its one more lost, then the sign-in's read fails too: \u201cCouldn't send. Check the connection\u2026\u201d, never \u201c\u2026off and on\u201d; with JWT verification left on (the read answers) the hedge's known end, as before", () => {
  assert.deepStrictEqual(pick(r.ar2["+2000"]), { said: AGAIN, looks: 0 }, JSON.stringify(r.ar2));
  assert.deepStrictEqual({ ...pick(r.ar2["+7500"]), lookVis: r.ar2["+7500"].lookVis }, { said: OFFLINE, looks: 2, lookVis: ["visible", "visible"] }, JSON.stringify(r.ar2));
  assert.deepStrictEqual(pick(r.ar2jwt["+2000"]), { said: AGAIN, looks: 0 }, JSON.stringify(r.ar2jwt));
  assert.deepStrictEqual(pick(r.ar2jwt["+7500"]), { said: NOTYET, looks: 2 }, JSON.stringify(r.ar2jwt));
});

test("check round 21, AR3 and AR4: a brief look away at the answer is no lock, judged at its return as on screen: a slow line's cut answer gets the order to lock dated from then, never \u201cChecking\u2026\u201d at once; a phone never locked never reads \u201cagain\u201d or \u201cbefore your iPhone was locked\u201d; JWT verification left on is named; the ask past its 20 s reads the connection's words", () => {
  const a = r.ar3["+7500"];
  assert.deepStrictEqual({ ...pick(a), lookVis: a.lookVis }, { said: LOST, looks: 1, lookVis: ["visible"] }, JSON.stringify(r.ar3));
  assert.ok(a.sinceAsk >= 6600, "dated from the return, not from the ask: " + JSON.stringify(a));
  assert.deepStrictEqual(pick(r.ar4["+1300"]), { said: LOST, looks: 1 }, JSON.stringify(r.ar4));
  assert.deepStrictEqual(r.ar4unsaved, { saved: false }, JSON.stringify(r.ar4unsaved));
  assert.deepStrictEqual({ ...pick(r.ar4save["+1200"]), awaited: r.ar4save["+1200"].awaited }, { said: OFFLINE, looks: 0, awaited: false }, JSON.stringify(r.ar4save));
  assert.deepStrictEqual(pick(r.arjwt["+1500"]), { said: LOST, looks: 1 }, "arjwt +1500 (since round 22 the lost answer's order at the return, AS1, and the look once more 1.5 s on, AT3): " + JSON.stringify(r.arjwt));
  assert.deepStrictEqual(pick(r.arjwt["+6000"]), { said: NONE, looks: 3 }, "arjwt +6000: " + JSON.stringify(r.arjwt));
  assert.deepStrictEqual(r.arjwt["+6000"].lookVis, ["visible", "visible", "visible"], JSON.stringify(r.arjwt));
  assert.deepStrictEqual(pick(r.arslow["+2300"]), { said: OFFLINE, looks: 0 }, JSON.stringify(r.arslow));
});

test("check round 21: a queued answer read during a brief look away is read as on screen: dated from its reading, the order to lock with no count of seconds (the alert less than 5 s away by the return), never \u201cagain\u201d", () => {
  const a = r.arq["+1400"];
  assert.deepStrictEqual({ said: a.said, awaited: a.awaited }, { said: "Lock your iPhone now: the alert comes in a few seconds.", awaited: true }, JSON.stringify(r.arq));
  assert.ok(a.sinceAsk >= 400 && a.sinceAsk < 900, "dated from when the answer was read, during the look away: " + JSON.stringify(a));
});
