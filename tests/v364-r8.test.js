// v364's check round 8 (checks-v316/v364/findings-r8/R8.txt): each finding with a test that fails on the build before its fix. Made-up people only.
// - R8-1: the package builder told him a Time package that pauses waits "until you add more on their card": v364 took +4 weeks away; Starts it is;
// - R8-2, R8-3 (older than v364, R7-1's kind): a double tap on a row of the sets count's menu (his view) or on an alternative in the exercise name's
//   menu (her app and his) also completed set 1 of the card drawn under it: every menu pick now eats a double press's second (askEat in showMenu's
//   own row click and in openKids').
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import { TEMPLATES_ID } from "../app/model.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load();
const { fns, maps } = app;
const $ = (id) => document.getElementById(id);
const tap = { detail: 0, isTrusted: false, preventDefault() {}, stopPropagation() {} };

test("R8-1: the builder's line under When it's done for a Time package that pauses names Starts on Plan & Access (no \"add more on their card\": +4 weeks is gone)", () => {
  for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear();
  fns.closePk(); app.reset(); fns.setPreview(false); app.set({ signedIn: true, clientMode: false, myClientId: null, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: [{ id: "pp", name: "4-Week Program", kind: "monthly", size: 8, inPerson: true }] });
  fns.showPackages(); fns.openPk("pp", tap); fns.pkWords();
  assert.strictEqual($("pkFootDone").textContent, "Pause puts the client’s app on hold when its time is up, until you set Starts again on their Plan & Access.");
  fns.closePk(); for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear();
});

test("R8-2, R8-3: a double tap on the sets count's menu row lying over Complete set (his view) or on the alternative lying over it (her app) picks that row and logs nothing (402 by 874, two touches 110 ms apart)", () => {
  const out = JSON.parse(execFileSync(process.execPath, [path.join(here, "v364-r8-probe.mjs")], { encoding: "utf8", timeout: 120000 }));
  assert.ok(!out.error, out.error);
  assert.ok(out.sets.row, "a row of the sets count's menu lies over Complete set");
  assert.deepStrictEqual([out.sets.logged, out.sets.through], [0, 0], "R8-2: the sets count (" + out.sets.row + "): no set logged, the second tap eaten");
  assert.ok(out.alts.row, "an alternative lies over Complete set");
  assert.deepStrictEqual([out.alts.swapped, out.alts.logged, out.alts.through], [true, 0, 0], "R8-3: the alternative (" + out.alts.row + "): swapped in, no set logged, the second tap eaten");
});
