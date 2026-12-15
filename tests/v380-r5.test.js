// v380's check round 5 (checks-v316/v380/findings-r5/R5.txt in the parent folder): his workout left in the view that is not his default
// (Coach | Client) comes back in it from another client's page (round 4's `pv`): the switch's lens on that side from the first frame (it slid
// across from the default side, R5-1); the swipe shows the workout's picture in that view and the bar copy's switch on that side (no picture,
// R5-2); it lands where it was left, the picture's rows where they land (4 points off in the Client view: the first card's name box grew a
// frame after the scroll, R5-O1). And a trip's swipe back to About in the band of a Mac window with classic scroll bars lands as its picture
// whether her own page has a bar or not (R5-4). In headless Chrome (v380-r5-probe.mjs, each scene on a fresh page; the Mac scenes style a
// 15-point scroll bar).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo = null;
const P = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "v380-r5-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop()));
const ok = (o, k) => { assert.ok(o[k] && !o[k].error, k + ": " + JSON.stringify(o[k] && o[k].error)); return o[k]; };
const SIDE = { client: "matrix(1, 0, 0, 1, 64, 0)", coach: ["none", "matrix(1, 0, 0, 1, 0, 0)"] };
const lensOn = (seen, side) => seen.length > 0 && seen.every((tf) => (side === "client" ? tf === SIDE.client : SIDE.coach.includes(tf)));

test("R5-1: his workout left in his Client view (his default Coach), another client's message, Back, Back: the workout in the Client view, its switch's lens on Client from the first frame (it showed Coach and slid across)", () => {
  const r = ok(P(), "lensClient");
  assert.ok(r.left.client && r.mia === "client/c2|" && r.landed.v === "training/t1" && r.landed.client && r.landed.on === "client", "back in the Client view: " + JSON.stringify(r));
  assert.ok(lensOn(r.lens, "client"), "the lens never left the Client side: " + JSON.stringify(r.lens));
});

test("R5-1: the other way round, his Coach view with his default Client: the lens on Coach from the first frame", () => {
  const r = ok(P(), "lensCoach");
  assert.ok(!r.left.client && r.landed.v === "training/t1" && !r.landed.client && r.landed.on === "coach", "back in the Coach view: " + JSON.stringify(r));
  assert.ok(lensOn(r.lens, "coach"), "the lens never left the Coach side: " + JSON.stringify(r.lens));
});

test("R5-2 and R5-O1: the swipe back to his Client-view workout shows its picture in the client's look, the bar copy's switch on Client, and the workout lands where it was, under the picture's rows", () => {
  const r = ok(P(), "swipeClient");
  assert.ok(r.mid.shot && r.mid.look === "client" && r.mid.copyOn === "client", "its picture, the switch's copy on Client: " + JSON.stringify(r.mid));
  assert.ok(r.landed.v === "training/t1" && r.landed.client && Math.abs(r.landed.y - r.left.y) <= 1, "where it was left: " + JSON.stringify([r.left, r.landed]));
  assert.ok(r.mid.rowTop != null && Math.abs(r.mid.rowTop - r.landed.rowTop) <= 1, "the picture's row where it lands: " + JSON.stringify([r.mid, r.landed]));
});

test("R5-2: his Coach-view workout with his default Client: its picture in the coach's look, the switch's copy on Coach", () => {
  const r = ok(P(), "swipeCoach");
  assert.ok(r.mid.shot && r.mid.look === "coach" && r.mid.copyOn === "coach", "its picture, the switch's copy on Coach: " + JSON.stringify(r.mid));
  assert.ok(r.landed.v === "training/t1" && !r.landed.client && Math.abs(r.landed.y - r.left.y) <= 1, "where it was left: " + JSON.stringify([r.left, r.landed]));
});

test("R5-2: the switch drawn on the other side meanwhile (as a reload leaves it): the bar copy's switch still on the side the workout lands on", () => {
  const r = ok(P(), "swipeFresh");
  assert.ok(r.mid.copyOn === "client" && r.landed.v === "training/t1" && r.landed.on === "client", "the copy on Client, as it lands: " + JSON.stringify([r.mid, r.landed]));
});

// R5-4 (a Mac window with a 15-point scroll bar; the same scene as round 4's R4-1): a trip's swipe back to About in its band lands as its picture
const near = (a, b) => a != null && b != null && Math.abs(a - b) <= 1;
const ROWS = ["title", "limits", "emergency", "doctor", "foot"];
test("R5-4 (b): About in its band with its bar, another client's message, Back, the swipe back, her own page short (no bar): About lands without the bar and the picture is About as it lands (it kept the bar: 15 points narrower, rows 20 off)", () => {
  const r = ok(P(), "tripShort");
  assert.ok(r.left.bars === 15 && r.conv.v === "c2" && !r.conv.so, "About in its band with its bar, then the other client's page: " + JSON.stringify(r));
  assert.ok(r.page === "about" && r.landed.bars === 0 && r.landed.w === r.left.w + 15, "About lands without its bar: " + JSON.stringify(r));
  assert.ok(r.mid && r.mid.w === r.landed.w && ROWS.every((k) => near(r.mid[k], r.landed[k])), "every row under the finger where it lands: " + JSON.stringify([r.mid, r.landed]));
});

test("R5-4 (c): About in its band WITHOUT its bar, the same trip, her own page long (its bar): About lands with the bar and the picture is narrowed with it (it kept the full width)", () => {
  const r = ok(P(), "tripNoBar");
  assert.ok(r.left.bars === 0 && r.conv.v === "c2" && !r.conv.so, "About in its band with no bar, then the other client's page: " + JSON.stringify(r));
  assert.ok(r.page === "about" && r.landed.bars === 15 && r.landed.w === r.left.w - 15, "About lands with the bar: " + JSON.stringify(r));
  assert.ok(r.mid && r.mid.w === r.landed.w && ROWS.every((k) => near(r.mid[k], r.landed[k])), "every row under the finger where it lands: " + JSON.stringify([r.mid, r.landed]));
});
