// v319 (25 Nov 2026, the owner's ask: the tab bar and the round + as Apple Fitness's, after the pictures): Fitness's glass, measured on the iOS 27.2
// simulator and checked against his iPhone's screenshot; the chosen tab Apple's capsule (the glass under it darker, 4 points in, no rim: it was a
// white capsule in light); the bar 21 points from an iPhone's foot (it was 26), 60 tall; on a 320-point phone the tabs keep 6 points at each side
// ("Workouts" lost a pixel inside the capsule). v320: the + keeps its sign while the page is pulled past its top (the layers under it at 0, the
// sign at 1, inside the button's own stacking). tab-glass.test.js models the glass from the CSS text. Here headless Chrome lays out the real bar
// with an iPhone's safe area (look-v319-probe.mjs), and reads the glass the real elements end up with; the drawing itself is WebKit's alone.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v319-probe.mjs")], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());
const GLASS = { light: { frost: ["blur(17px) saturate(1.5)", "0.88"], tone: ["none", "1", "rgba(251, 251, 251, 0.53)"], cap: "contrast(1.557) brightness(0.7275)" },
  dark: { frost: ["brightness(1.35) blur(17px) saturate(1.35)", "0.84"], tone: ["brightness(2.8)", "0.541", "rgba(70, 70, 70, 0.843)"], cap: "contrast(1.2186) brightness(0.718)" } };

test("v319: on an iPhone (34 points of home bar) the tab bar and the round + sit 21 points from the foot, 60 tall; the chosen tab's capsule 4 points in, 52 tall", () => {
  assert.ok(!P.error, P.error); const x = P.light; assert.ok(x && !x.error, JSON.stringify(x));
  for (const [n, b] of [["the tab bar", x.bar], ["the +", x.add]]) { assert.strictEqual(x.vh - b.b, 21, n + ": 21 from the foot"); assert.strictEqual(b.h, 60, n + ": 60 tall"); }
  assert.strictEqual(x.add.w, 60, "the + round, 60 across");
  const on = x.tabs.find((t) => t.on); assert.ok(on, "a chosen tab");
  assert.deepStrictEqual([on.box.x - x.bar.x, on.box.y - x.bar.y, on.box.h], [4, 4, 52], "4 in, 52 tall");
});

test("v319: the chosen tab is Apple's capsule (the glass under it darker, no fill of its own: it was a white capsule in light); the other tabs have none; light and dark", () => {
  assert.ok(!P.error, P.error);
  for (const m of ["light", "dark"]) {
    const x = P[m]; assert.ok(x && !x.error, m);
    for (const t of x.tabs) { assert.strictEqual(t.bg, "rgba(0, 0, 0, 0)", m + ": no fill"); assert.strictEqual(t.bf, t.on ? GLASS[m].cap : "none", m + (t.on ? ": the capsule" : ": no capsule")); }
    assert.strictEqual(x.capWant, GLASS[m].cap, m + ": the capsule's measured values");
  }
});

test("v319: the bar's and the +'s glass layers carry Fitness's measured glass (the frost, the tone), light and dark: no later rule takes a layer away", () => {
  assert.ok(!P.error, P.error);
  for (const m of ["light", "dark"]) {
    const l = P[m].layers, g = GLASS[m];
    for (const k of ["barFrost", "addFrost"]) assert.deepStrictEqual([l[k].bf, l[k].opacity], g.frost, m + " " + k);
    for (const k of ["barTone", "addTone"]) assert.deepStrictEqual([l[k].bf, l[k].opacity, l[k].bg], g.tone, m + " " + k);
  }
});

test("v320: the +'s sign and the tabs stand above the glass layers inside their own stacking (layers at 0, sign and tabs at 1, the + isolated), so a pull past the page's top never hides the sign", () => {
  assert.ok(!P.error, P.error);
  for (const m of ["light", "dark"]) {
    const x = P[m]; assert.deepStrictEqual(x.addZ, { sign: "1", signPos: "relative", iso: "isolate" }, m);
    assert.ok(Object.values(x.layers).every((l) => l.z === "0"), m + ": the layers at 0"); assert.ok(x.tabs.every((t) => t.z === "1"), m + ": the tabs at 1");
  }
});

test("v319: on a 320-point phone the tabs keep 6 points at each side and every word whole inside its capsule", () => {
  assert.ok(!P.error, P.error); const x = P.w320; assert.ok(x && !x.error, JSON.stringify(x));
  for (const t of x.tabs) { assert.strictEqual(t.pad, "6px 6px"); assert.ok(!t.cut, "nothing cut"); }
  assert.ok(x.bar.x >= 16 && x.add.r <= x.vw - 16, "inside the screen");
});
