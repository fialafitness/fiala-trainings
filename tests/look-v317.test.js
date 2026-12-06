// v317 (the owner's ask of 25 Nov 2026, his pick B after the pictures): Coach | Client in a workout's top bar, drawn as Apple's own switch for a
// top bar (measured on the iOS 27.2 simulator: the bar circles' 44, two halves of 64 with the words at 15 in Inter 500, the chosen half on a
// darker lens 4 in all round, 56 by 36, sliding across; no slide with Reduce Motion), centred; Saved after the back circle at 13 points, two
// lines for a longer message; narrower than 384 points it follows the back circle (halves 52 at 13); its check rounds (the lens slid for
// another workout opened in the other view; a finger slid along the switch started the home-screen app's swipe back; his Client view kept 100
// points of nothing at its foot); and v318 (the 390- and 393-point iPhones: the status at 11, it lost a letter at 13; at 370 and less it
// steps aside). workout-bar.test.js pinned the CSS as text. Here headless Chrome lays out the real bar and plays the touches (look-v317-probe.mjs).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v317-probe.mjs")], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());
const ok = (x, k) => { assert.ok(!P.error, P.error); assert.ok(x && !x.error && x.seg, k + ": the switch in the bar: " + JSON.stringify(x).slice(0, 300)); return x; };

test("v317: on a 402-point iPhone the switch is centred in the top bar, as tall as the bar's circles (44) on their line, two halves of 64 with the words at 15 in Inter 500, the chosen half on Apple's darker lens 56 by 36, 4 in all round", () => {
  const x = ok(P.w402, "402");
  assert.ok(Math.abs(x.seg.x + x.seg.w / 2 - x.vw / 2) <= 0.5, "centred");
  assert.deepStrictEqual([x.seg.h, x.seg.y], [44, x.back.y], "44 tall, on the circles' line");
  assert.deepStrictEqual(x.halves.map((h) => [h.box.w, h.size, h.weight, h.family]), [[64, "15px", "500", "Inter"], [64, "15px", "500", "Inter"]]);
  assert.deepStrictEqual([x.lens.w, x.lens.h, x.lens.top, x.lens.left], ["56px", "36px", "4px", "4px"]);
  assert.strictEqual(x.lens.bg, x.lens.want, "the lens: the bar's lens colour");
  assert.strictEqual(P.dark.bg, P.dark.want, "and in dark");
  assert.strictEqual(x.lens.transition, "0.35s", "it slides"); assert.strictEqual(P.calm.transition, "0s", "with Reduce Motion it does not");
});

test("v317: with the switch up, Saved sits after the back circle, never under the switch, at 13 points; a longer message (Offline · will sync) on two lines, never cut", () => {
  const x = ok(P.w402, "402");
  assert.ok(x.status.shown && x.status.box.x >= x.back.r - 0.5 && x.status.box.r <= x.seg.x + 0.5, "between the back circle and the switch");
  assert.strictEqual(x.status.size, "13px");
  assert.ok(x.long && x.long.shown && !x.long.cut && x.long.box.h >= 2 * 13 && x.long.box.r <= x.seg.x + 0.5, "two lines, whole: " + JSON.stringify(x.long));
});

test("v318: on the 390- and 393-point iPhones the status beside the centred switch is 11 points and whole (at 13 a word lost a letter)", () => {
  const x = ok(P.w393, "393");
  assert.ok(Math.abs(x.seg.x + x.seg.w / 2 - x.vw / 2) <= 0.5, "still centred");
  assert.ok(x.status.shown && x.status.size === "11px" && !x.status.cut && x.status.box.r <= x.seg.x + 0.5, JSON.stringify(x.status));
});

test("v317 (check round) and v318: narrower than 384 points the switch follows the back circle (halves 52 at 13), the status at 11 after it, clear of Messages; at 370 and less the status steps aside and the switch keeps to the back circle", () => {
  const a = ok(P.w375, "375"), b = ok(P.w360, "360");
  for (const x of [a, b]) {
    assert.ok(x.seg.x >= x.back.r && x.seg.x - x.back.r <= 16, x.vw + ": after the back circle (" + x.seg.x + ")");
    assert.deepStrictEqual(x.halves.map((h) => [h.box.w, h.size]), [[52, "13px"], [52, "13px"]], x.vw + ": halves 52 at 13");
    assert.ok(x.seg.r < x.msg.x - 8, x.vw + ": clear of Messages");
  }
  assert.ok(a.status.shown && a.status.size === "11px" && a.status.box.x >= a.seg.r && a.status.box.r <= a.msg.x, "375: the status after the switch, before Messages");
  assert.strictEqual(b.status.shown, false, "360: the status steps aside");
});

test("v317 (check rounds): a tap on Client slides the lens and gives the client's look; another workout opened in that view lands the lens at once; his Client view keeps no empty room at its foot (100 points in his Coach view, for the +)", () => {
  assert.ok(!P.error, P.error); const l = P.lens; assert.ok(l && !l.error, JSON.stringify(l));
  assert.ok(l.tap.running >= 1 && l.tap.on === "client" && l.tap.body, "the tap: the lens slides to Client");
  assert.strictEqual(l.other.title, "t2"); assert.strictEqual(l.other.running, 0, "another workout: no slide");
  assert.deepStrictEqual([l.coachPad, l.clientPad], ["100px", "0px"]);
});

test("v317 (check round): in the home-screen app a finger slid along the switch starts no swipe back (the page stays); slid along the page, it goes back", () => {
  assert.ok(!P.error, P.error); const s = P.swipe; assert.ok(s && !s.error, JSON.stringify(s));
  assert.strictEqual(s.onPage, "client", "the swipe back works here (on the page)");
  assert.strictEqual(s.onSwitch, "training", "on the switch: no swipe back");
});

test("v317 (check round): the swipe back from a workout (the bar with the switch) to her page (none): at the let-go Saved fades with the bar's buttons where it stands, never staying to jump 150 points as the page lands", () => {
  assert.ok(!P.error, P.error); const f = P.fade; assert.ok(f && !f.error && f.frames, JSON.stringify(f).slice(0, 300));
  assert.strictEqual(f.view, "client", "the swipe back went to her page");
  const seen = f.frames.filter((x) => x.text === "Saved" && x.vis === "visible" && x.op > 0.05);
  assert.ok(f.frames.some((x) => x.text === "Saved" && x.op <= 0.5), "it fades as the page lands");
  assert.ok(seen.every((x) => Math.abs(x.x - f.x0) <= 10), "never moved while it shows: " + JSON.stringify(seen.map((x) => x.x)));
});
