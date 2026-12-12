// v374, check round 15 (O-1, O-2, and a lock order): New Client's date wheel stays under the finger as the date crosses 13, the rows above it
// following once it closes (O-1); Back from the parent's page a child's Personal Details opened keeps its way back to her through one of the
// parent's workouts, and says "Personal Details" (O-2) (both: v374-r15-probe.mjs); client_set_child locks the child's record before the
// parent's, as coach_child_agree does (two answers at once never wait on each other). All fail on the code before round 15. Made-up people only.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let P = null; const probe = () => P || (P = JSON.parse(execFileSync(process.execPath, [path.join(here, "v374-r15-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop()));

test("v374 round 15 (O-1) in the real page: New Client's date wheel stays put as the date crosses 13; Email and Phone follow once it closes", () => {
  const w = probe().wheel; assert.ok(w && !probe().wheelError, "probe: " + probe().wheelError);
  assert.deepStrictEqual([w.age14.wheelTop, w.age12.wheelTop, w.age15.wheelTop, w.age12b.wheelTop].every((y) => y === w.age14.wheelTop), true, "the wheel never moved: " + JSON.stringify([w.age14.wheelTop, w.age12.wheelTop, w.age15.wheelTop, w.age12b.wheelTop]));
  assert.deepStrictEqual([w.age12.parent, w.age15.parent], [true, false], "(the date crossed 13 both ways: the parent's row, below it, came and went)");
  assert.deepStrictEqual([w.closed.email, w.closed.phone, w.closed.parent, w.closed.hint], [false, false, true, "done"], "closed on a child's date: Email and Phone gone, the parent's row, Last name's key says done");
});

test("v374 round 15 (O-2) in the real page: the parent's page from a child's Personal Details, one of the parent's workouts, Back, Back: her Personal Details again, and Back says so", () => {
  const b = probe().back; assert.ok(b && !probe().backError, "probe: " + probe().backError);
  assert.deepStrictEqual(b, ["client/c2(from kid) [Personal Details]", "training/tj", "client/c2(from kid) [Personal Details]", "client/k1 +personal"], "one step at a time");
});

test("v374 round 15: client_set_child locks the child's record before the parent's, as coach_child_agree does", () => {
  const sql = fs.readFileSync(new URL("../supabase/client-child.sql", import.meta.url), "utf8"), body = sql.slice(sql.indexOf("create or replace function client_set_child"), sql.indexOf("revoke execute on function client_set_child"));
  const child = body.indexOf("where c.id = p_child for update"), parent = body.indexOf("where c.id = v_me for update");
  assert.ok(child > 0 && parent > child, "the child's first: " + child + ", " + parent);
});
