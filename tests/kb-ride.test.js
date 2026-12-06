// v347 (his ask, 5 Dec 2026, with Apple's Messages beside the app: "our keyboard lifts the whole card up and in apples messages it only moves the
// conversation and that makes everything smoother and in the coaching view it just shows keyboard and doesn't move the conversation so the keyboard
// appears in the middle of the conversation unlike apples messages fix it"). Until now only sheet-pull.test.js's source-text lines stood for it (the
// constants and a regex over psLift): a ride that never ran, or ran the wrong way, still passed. Here the real app code plays the keyboard coming
// and going (kb-ride-probe.mjs, its own clock), and every frame is held against the spring measured on the iOS 27.2 simulator (response 0.305 s,
// damping 0.95; the ride starts 35 ms in, as the viewport's resize comes 30-50 ms after the keys set off; the sheet's bar 20 ms more ahead).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "kb-ride-probe.mjs")], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());
// the keyboard's motion, as measured (written out here on its own, never read from main.js)
const spring = (t) => { if (t <= 0) return 0; const w = 2 * Math.PI / 0.305, z = 0.95, wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t)); };
const px = (v) => (v === "" ? null : Math.round(parseFloat(v)));
const ty = (v) => { const m = /translateY\((-?[\d.]+)px\)/.exec(v || ""); return m ? -Math.round(parseFloat(m[1])) : 0; };
// every frame of a ride against the spring: from, to, its lead (s); the frames in between many, each within a point of the spring, the end exact
function rides(frames, get, from, to, lead, what) {
  const mid = frames.filter((f) => !f.end && f.t > 0 && f.t < 560);
  assert.ok(mid.length >= 25, what + ": played frame by frame (" + mid.length + " frames), not set at once");
  for (const f of mid) {
    const want = Math.round(from + (to - from) * spring(f.t / 1000 + lead)), got = get(f);
    assert.ok(Math.abs(got - want) <= 1, what + " at " + f.t + " ms: " + got + ", the keyboard's spring " + want);
  }
  const vals = mid.map(get), steps = vals.filter((v, i) => i > 0 && v !== vals[i - 1]).length;
  assert.ok(steps >= 15, what + ": " + steps + " steps on the way, as the keys move (a jump would be one)");
  assert.ok(vals.every((v, i) => i === 0 || (to > from ? v >= vals[i - 1] : v <= vals[i - 1])), what + ": always toward the keys' place, never back");
}

test("v347, the conversation page: the keys coming up, the conversation takes its own scroll (.kb-own) at once and its foot rides the keyboard's spring to 336, the box with it frame by frame; the page itself never scrolls (iOS would slide the whole view, the bar off the top)", () => {
  assert.ok(!P.convError, P.convError);
  const up = P.convUp;
  assert.strictEqual(up[0].own, false, "before the keys: the page's own scroll");
  assert.ok(up.filter((f) => f.t > 0).every((f) => f.own), "with the keys up: the conversation's own scroll, from the first frame");
  rides(up, (f) => px(f.bottom), 0, 336, 0.035, "the conversation's foot");
  assert.ok(up.filter((f) => f.t > 0).every((f) => ty(f.box) === px(f.bottom)), "the box rides with it, on the keys, every frame");
  assert.deepStrictEqual([px(up[up.length - 1].bottom), ty(up[up.length - 1].box)], [336, 336], "at rest on the keys");
  assert.strictEqual(P.convUpPage, 0, "the page was never scrolled while the keys came");
});

test("v347, the conversation page: the keys going, both ride the spring back down to the foot, then the page takes the scroll back (.kb-own off, its styles cleared)", () => {
  assert.ok(!P.convError, P.convError);
  const dn = P.convDown;
  rides(dn, (f) => px(f.bottom), 336, 0, 0.035, "the conversation's foot going down");
  const end = dn[dn.length - 1];
  assert.deepStrictEqual([end.own, end.bottom, end.box], [false, "", ""], "the keys gone: one scroll again, as the page draws it");
});

test("v347, the note sheet: only its padding under the bar rides the keys (50 at rest to 344, the keys' 336 and 8), its height and its place never set, so its top, X and title never move; the chat keeps its newest in sight every frame", () => {
  assert.ok(!P.sheetError, P.sheetError);
  assert.ok(P.sheetOpen && P.sheetChat, "her exercise's chat open in the sheet");
  const up = P.sheetUp;
  rides(up, (f) => px(f.pad) ?? 50, 50, 344, 0.055, "the sheet's padding under the bar");
  assert.ok(up.every((f) => f.height === "" && f.margin === ""), "the sheet's height and place: never touched (v346 set them at once, and the workout showed between the bar and the coming keys)");
  assert.ok(up.every((f) => f.pinned === 1400), "the newest in sight above the bar");
  assert.strictEqual(px(up[up.length - 1].pad), 344);
});

test("v347, the note sheet: the keys going, the padding rides back to the sheet's own 50 and is then left to the page; with Reduce Motion it goes there at once", () => {
  assert.ok(!P.sheetError, P.sheetError);
  const dn = P.sheetDown;
  rides(dn, (f) => px(f.pad) ?? 50, 344, 50, 0.035, "the sheet's padding going down");
  assert.ok(dn.every((f) => f.height === "" && f.margin === ""), "its height and place still untouched");
  assert.strictEqual(dn[dn.length - 1].pad, "", "at rest: the sheet's own padding, as the page draws it");
  assert.deepStrictEqual(P.sheetCalm.map((f) => f.pad), ["", "344px"], "Reduce Motion: on the keys at once, no frames in between");
});
