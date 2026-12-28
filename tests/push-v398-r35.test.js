// v398's check round 35 (27 Dec 2026, two reviewers: the whole of the phone alerts' code, adversarially, on the final files; the whole feature
// end to end). KA2: a sign-out in one window of Fiala as "Use here" is tapped in another. KB1: a phone's line back between the test's look and
// the sign-in's read. In Node, the real main.js, sync.js and win.js on the stand-in server (push-v398-r35-probe.mjs, one mode a process, all at
// once); KA4, the row at 320 points, on the real page in headless Chrome (push-v398-r35-fit-probe.mjs). Made-up people.
import fs from "node:fs";
import path from "node:path";
import { execFile, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url)), mainSrc = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");
const run = (m) => new Promise((done) => execFile(process.execPath, [path.join(here, "push-v398-r35-probe.mjs"), ...m.split(" ")], { encoding: "utf8", timeout: 60000 }, (e, so, se) => {
  try { if (e) throw e; done(JSON.parse(String(so).trim().split("\n").pop())); } catch (x) { done({ err: m + ": " + String((se || "") + (x.message || x) + so).slice(-600) }); }
}));
const MODES = ["waiting coach", "waiting client", "went coach", "went client", "alone coach", "alone client",
  "line right iphone", "line secret iphone", "line none iphone", "line right mac", "line answered iphone", "line away iphone", "line away mac", "line cut iphone"];
const r = Object.fromEntries(await Promise.all(MODES.map(async (m) => [m, await run(m)])));
const EP = "https://web.push.apple.com/made-up-1";
const ok = (m) => { assert.strictEqual(r[m].err, undefined, r[m].err); assert.deepStrictEqual(r[m].before, { signedIn: true, client: / client$/.test(m), lost: false, address: EP, saved: true, browser: EP }, "alerts on before it: " + JSON.stringify(r[m])); return r[m]; };

for (const who of ["coach", "client"]) {
  test("check round 35, KA2 (" + who + "): \u201cUse here\u201d tapped in another window while a sign-out waits for the server's drop: the library's sign-out is left out, the sign-in stands there, and this browser's one address with it (before: given up, so alerts were off for good in the window he works in, whose switch still said on)", () => {
    const x = ok("waiting " + who);
    assert.deepStrictEqual(x.log, ["push_drop", "another window takes Fiala"], JSON.stringify(x));
    assert.deepStrictEqual(x.after, { signedIn: false, lost: true, browser: EP, signInStands: true, record: true }, JSON.stringify(x));
  });
  test("check round 35, KA2 (" + who + "): taken over once the library's sign-out is on its way, the sign-in goes for both windows, and the address is given up as before", () => {
    const x = ok("went " + who);
    assert.deepStrictEqual(x.log, ["push_drop", "the library's sign-out", "another window takes Fiala", "the address given up"], JSON.stringify(x));
    assert.strictEqual(x.after.browser, null); assert.strictEqual(x.after.signInStands, false);
  });
  test("a sign-out with no other window (" + who + "): the server's drop, the library's sign-out, then the address given up and its record gone, as before", () => {
    const x = ok("alone " + who);
    assert.deepStrictEqual([...new Set(x.log)], ["push_drop", "the library's sign-out", "the address given up"], JSON.stringify(x));
    assert.deepStrictEqual(x.after, { signedIn: false, lost: false, browser: null, signInStands: false, record: false }, JSON.stringify(x));
  });
}

const NONE = "Couldn\u2019t reach the push function. Check that it\u2019s deployed as push with this release\u2019s code, and that its JWT verification is off.", LOCK = "The answer didn\u2019t come back. Lock your iPhone now: if it went through, the alert comes in a few seconds.", MACLOST = "The answer didn\u2019t come back. If no alert comes in a few seconds, try again.", SECRET = "Alerts aren\u2019t set up on the server yet: the push function\u2019s secret is missing or wrong.";
const line = (m) => { const { err, said, awaited, asks, looks, reads } = r["line " + m]; assert.strictEqual(err, undefined, err); return { said, awaited, asks, looks, reads }; };
test("check round 35, KB1: the ask and its look lost on a phone's bad line, the sign-in's read answered: the function is asked once more, the line known to work by then, so a right setup keeps the order to lock (on his Mac the lost answer's words) and a wrong secret is named (before: \u201cCouldn\u2019t reach the push function\u2026\u201d for each, and the alert then came with Fiala open)", () => {
  assert.deepStrictEqual(line("right iphone"), { said: LOCK, awaited: true, asks: 1, looks: 2, reads: 1 });
  assert.deepStrictEqual(line("right mac"), { said: MACLOST, awaited: true, asks: 1, looks: 2, reads: 1 });
  assert.deepStrictEqual(line("secret iphone"), { said: SECRET, awaited: false, asks: 1, looks: 2, reads: 1 });
});
test("check round 35, KB1's limits: a function that is not there is still named, one look later; a look that was answered is asked nothing more; the page put away by then (a phone), or over that look, it is asked once the page is back in front (since round 36: before, the setup was blamed); a hidden tab on his Mac is asked all the same", () => {
  assert.deepStrictEqual(line("none iphone"), { said: NONE, awaited: true, asks: 1, looks: 2, reads: 1 });
  assert.deepStrictEqual(line("answered iphone"), { said: LOCK, awaited: true, asks: 1, looks: 1, reads: 0 });
  assert.deepStrictEqual(line("away iphone"), { said: LOCK, awaited: true, asks: 1, looks: 2, reads: 1 });
  assert.deepStrictEqual(line("cut iphone"), { said: LOCK, awaited: true, asks: 1, looks: 3, reads: 1 });
  assert.deepStrictEqual(line("away mac"), { said: MACLOST, awaited: true, asks: 1, looks: 2, reads: 1 });
});

test("check round 35, KA1: the comment over round 32's branch says how long a line that hangs can take, a look away counted", () => {
  const sec = mainSrc.slice(mainSrc.indexOf("// ---------- phone alerts (v398) ----------"), mainSrc.indexOf("// ---------- packages: what he sells"));
  assert.ok(sec.includes("31.5 s after the page last came in front at most, about 26.5 s past the alert's time with no look away once it was due,"));
});

test("check round 35, KA4: \u201cAllow Notifications\u201d never pushes its switch over the card's edge: on a screen 320 points wide its words wrap beside it at the larger Text Sizes (before: the switch cut by the card), one line on his iPhone's width as before", () => {
  const x = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r35-fit-probe.mjs")], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop()); assert.strictEqual(x.error, undefined, x.error);
  for (const k of ["320 as is", "32021.6px", "32024px", "402 as is", "40221.6px", "40224px"]) assert.deepStrictEqual({ open: x[k].open, inside: x[k].inside, apart: x[k].apart }, { open: "notif", inside: x["402 as is"].inside, apart: true }, k + ": " + JSON.stringify(x));   // the same margin from the card's edge everywhere (21 px measured)
  assert.ok(x["402 as is"].inside >= 16, JSON.stringify(x["402 as is"]));
  assert.deepStrictEqual([x["320 as is"].lines, x["32024px"].lines, x["402 as is"].lines, x["40224px"].lines], [1, 2, 1, 1], JSON.stringify(x));
});
