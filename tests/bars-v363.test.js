// v363, the owner's asks of 7 Dec 2026 (screenshots of a conversation and of the note sheet opened from a workout): "if I scroll all the way down the
// name and the whole top line disappear" and "in the view from workout the top line is not transparent like in every other card like that ... make sure
// design match everywhere and those cards have the top line/ bar slightly transparent". Measured on the real page in headless Chrome (bars-v363-probe.mjs):
// the top bar pinned to the screen with the page where it was, and the note sheet's bar and switch over its chat as the workout preview's bar, its veil
// coming with the scroll, the chat starting where it did. Every check here fails on v362 (sticky bar; a solid bar in the sheet's flow).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo = null;
const probe = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "bars-v363-probe.mjs")], { encoding: "utf8", timeout: 150000 }).trim().split("\n").pop()));

test("the top bar is pinned to the screen (sticky, iOS carried it off with a pull past the page's end), and the page starts where it did", () => {
  const r = probe(); assert.strictEqual(r.error, undefined, r.error); assert.strictEqual(r.bar.error, undefined, r.bar.error);
  assert.deepStrictEqual(r.bar.at0, { pos: "fixed", top: 0, bottom: 57, main: 57 }, "fixed, its 57 points (bar and line) at the top, the page under it as before");
  assert.strictEqual(r.bar.end.top, 0, "scrolled to the very end, the bar is still at the top");
  assert.strictEqual(r.bar.short.scroll, 0, "a short page does not become scrollable (the bar's room is inside the page's own height)");
});

test("the note sheet's bar and switch lie over the chat, see-through as the preview's: nothing at rest, half at 5 points, whole by 10", () => {
  const r = probe(); assert.strictEqual(r.coach.error, undefined, r.coach.error);
  const { s0, s5, s20 } = r.coach;
  assert.deepStrictEqual([s0.top && s0.top.pos, s0.top && s0.top.y, s0.bodyY], ["absolute", 0, 0], "the bar sits at the sheet's top over the chat, which runs up under it (at its very edge since the cards took Apple's look, 28 Dec 2026: no 1-point line along their top on a phone)");
  assert.strictEqual(s0.top.h, 112, "with his switch: the bar and the switch are one top, 16 + 44 + 12 + 36 + 4");
  assert.deepStrictEqual([s0.top.on, s0.top.veil, s5.top.veil, s20.top.veil], ["0", "0", "0.5", "1"], "the veil comes with the scroll (psCompact)");
  assert.strictEqual(s20.top.blur, "blur(6px)", "what scrolls under it is blurred, as under the preview's bar");
  assert.strictEqual(s0.card, 130, "the chat starts where it did (v362: 131 from the sheet's top, its 1-point line counted, which a phone's card no longer has)");
  assert.strictEqual(r.coach.opened.top.on, "1", "opened at the chat's newest: the veil is on");
  assert.strictEqual(s0.glass, "rgb(58, 58, 60)", "the sheet's glass on its buttons, as the preview's");
  assert.deepStrictEqual([r.pv.pv, r.pv.ps], ["#3a3a3c", "#3a3a3c"], "the same glass as the preview's (dark)");
});

test("her sheet (no switch): the preview's 70-point bar, the chat where v353 put it", () => {
  const r = probe(); assert.strictEqual(r.her.error, undefined, r.her.error);
  assert.deepStrictEqual([r.her.s0.top.h, r.her.s0.card, r.her.s0.seg], [70, 78, false]);   // (79 with the 1-point line along the card's top, gone on a phone since 28 Dec 2026)
  assert.deepStrictEqual([r.her.s0.top.veil, r.her.s20.top.veil], ["0", "1"]);
});
