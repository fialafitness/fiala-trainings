// v386 (the owner's report of 18 Dec 2026: "everyonce in a while the app randomly freezes"; he works on a Mac): every sync ends with a redraw (the quiet
// minute's too, and the one that follows 0.3 s after he clicks back into the window), and a redraw makes each list's rows anew. One that landed
// between a mouse's press and its release took the row from under the press, and the browser then gives no click: a client's row or a Today
// circle pressed, and nothing happened. A sync's redraw now waits while a press is down (0.7 s at most) and is drawn right after the press's
// own click. The real page in headless Chrome as a Mac's window, a real mouse press (press-redraw-v386-probe.mjs). "row" and "pin" fail on v385,
// "set" (v418) on every release from v386 to v415.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (how) => JSON.parse(execFileSync(process.execPath, [path.join(here, "press-redraw-v386-probe.mjs"), how], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());
const WAS = ["Alex Example", "Jane Smith", "Sam Sample"], NOW = ["Alex Example", "Jane Smith", "Sam Renamed"];

for (const [how, what] of [["row", "a client's row"], ["pin", "a Today circle"]]) {
  test("v386: a sync's redraw that lands while the mouse is down on " + what + " waits for the click: the client opens (v385: no click, the app stayed on Clients), and the redraw follows", () => {
    const r = run(how);
    assert.ok(!r.error, r.error); assert.strictEqual(r.found, true); assert.deepStrictEqual(r.before, WAS);
    assert.deepStrictEqual(r.whilePressed, WAS, "nothing is drawn anew under the press");
    assert.deepStrictEqual(r.view, { name: "client", id: "c2" }, "the click landed: Alex's page");
    assert.deepStrictEqual(r.after, NOW, "what the sync brought is on the Clients page afterwards");
  });
}

test("v386: a press held (no click to wait for) gets the redraw by itself after 0.7 s; with no press it is made at once, as before", () => {
  const h = run("hold");
  assert.ok(!h.error, h.error); assert.deepStrictEqual(h.whilePressed, WAS); assert.deepStrictEqual(h.heldLong, NOW, "drawn while the mouse is still down, 1.2 s on");
  const q = run("quiet");
  assert.ok(!q.error, q.error); assert.deepStrictEqual(q.atOnce, NOW);
});

test("v418: the coach's change to a workout that lands while the client's finger is down on Complete Set: the set is logged, in the record the app keeps and on the card (the sync took the server's copy under the finger while its redraw waited, and the tap went into the old one: nothing was logged and nothing said)", () => {
  const s = run("set"), was = { logged: 0, card: "1 of 3", plan: "Plank", shown: "plank" };
  assert.ok(!s.error, s.error); assert.deepStrictEqual([s.before, s.whilePressed], [was, was], "that workout is left for a later sync"); assert.deepStrictEqual(s.after, { ...was, logged: 1, card: "2 of 3" });
});
test("v418: the same under a tap that does nothing: the change comes with the next sync, on the card too", () => {
  const s = run("title"), was = { logged: 0, card: "1 of 3", plan: "Plank", shown: "plank" };
  assert.ok(!s.error, s.error); assert.deepStrictEqual([s.whilePressed, s.after], [was, was]); assert.deepStrictEqual(s.next, { ...was, plan: "Side plank", shown: "side plank" });
});

test("v386 guard: the sync's redraw (ui.render) asks whether a press is down, and so does the redraw that was waiting", () => {
  const src = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");
  assert.ok(src.includes("const renderUnlessSwiping = () => { if ((sw && (sw.on || sw.busy)) || rowHolds() || pressHolds()) { renderAfterSwipe = true; return; } render(); };"));
  assert.ok(src.includes("const rsFlush = () => { if (renderAfterSwipe && !(sw && (sw.on || sw.busy)) && !rowHolds() && !pressHolds()) { renderAfterSwipe = false; render(); } };"));
  assert.ok(src.includes('if (e && (e.isPrimary === false || e.ctrlKey || (typeof e.button === "number" && e.button > 0))) return; downAt = performance.now();'), "only a press that can end in a click holds one (never a Control-click or another button)");
  assert.ok(src.includes("const PRESS_MS = 700;") && src.includes("downT = setTimeout(pressOver, PRESS_MS);"), "a press never holds a redraw longer than PRESS_MS");
});
