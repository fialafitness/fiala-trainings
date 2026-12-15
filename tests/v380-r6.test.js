// v380's check round 6 (checks-v316/v380/findings-r6/R6.txt in the parent folder): a trip's swipe back to About in its band (a Mac window with
// classic scroll bars) when the window changed since her own client page was pictured: round 5 read her page's scroll bar from that picture,
// so the picture of About was widened or narrowed the wrong way and About landed 15 points wider or narrower than it, its rows 20 off (R6-1).
// Now the picture keeps where her page ends, and the window as it is now decides. In headless Chrome (v380-r6-probe.mjs, each scene on a
// fresh page, a styled 15-point scroll bar).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo = null;
const P = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "v380-r6-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop()));
const ok = (o, k) => { assert.ok(o[k] && !o[k].error, k + ": " + JSON.stringify(o[k] && o[k].error)); return o[k]; };
const near = (a, b) => a != null && b != null && Math.abs(a - b) <= 1;
const ROWS = ["title", "limits", "emergency", "doctor", "foot"];

test("R6-1 (a): her page pictured with no bar, the window then made shorter and taller into About's band: About keeps its bar and lands with it, and the picture is About as it lands (it was widened: 15 points wider, rows 20 off)", () => {
  const r = ok(P(), "tallFirst");
  assert.ok(r.herAtOpen === 0 && r.her > r.band && r.left.bars === 15 && r.conv.v === "c2" && !r.conv.so, "her page fitted as pictured and runs past the band; About in its band with its bar; then the other client's page: " + JSON.stringify(r));
  assert.ok(r.page === "about" && r.landed.bars === 15 && r.landed.w === r.left.w && r.herNow === 15, "About lands with its bar, as her page has one: " + JSON.stringify(r));
  assert.ok(r.mid && r.mid.w === r.landed.w && ROWS.every((k) => near(r.mid[k], r.landed[k])), "every row under the finger where it lands: " + JSON.stringify([r.mid, r.landed]));
});

test("R6-1 (b): her page pictured with its bar, the window then made tall and shorter into About's band: About without a bar lands without one, and the picture is About as it lands (it was narrowed)", () => {
  const r = ok(P(), "shortFirst");
  assert.ok(r.herAtOpen === 15 && r.her < r.band && r.left.bars === 0 && r.conv.v === "c2" && !r.conv.so, "her page ran past as pictured and fits the band; About in its band with no bar; then the other client's page: " + JSON.stringify(r));
  assert.ok(r.page === "about" && r.landed.bars === 0 && r.landed.w === r.left.w && r.herNow === 0, "About lands without a bar, as her page has none: " + JSON.stringify(r));
  assert.ok(r.mid && r.mid.w === r.landed.w && ROWS.every((k) => near(r.mid[k], r.landed[k])), "every row under the finger where it lands: " + JSON.stringify([r.mid, r.landed]));
});
