// v373, check round 4: the date of birth's wheel keeps its date waiting through a redraw of its page and saves it only when the page or the wheel
// goes (R-1); Delete Date of Birth after a first pick (R-2); under 13 by a year kept, a client can enter her date again (R-3); a sign-out or a
// session ended elsewhere keeps the waiting date in her own queue (R-4); the coach's date marks the year too (R-5); a pause that came while her
// wheel was open keeps the date waiting on the phone (R-6).
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import { yearMine } from "../app/model.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load();
const { fns, maps } = app;
const Y = new Date().getFullYear();
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "v373-r4-probe.mjs")], { encoding: "utf8", timeout: 180000 }).trim().split("\n").pop());

test("v373 (check round 4, R-1, R-2, R-3, R-4, R-6): the date of birth's wheel in the real page", () => {
  assert.deepStrictEqual(P.r1, { afterRender: "1990-03-14", open: true, afterClose: "1990-03-14" }, "R-1: a sync's redraw saves nothing on the way; a child's year at the end leaves the date as it was");
  assert.deepStrictEqual(P.r2, { del: true, asked: false, wheel: false, birthday: null }, "R-2: a first pick taken back at once");
  assert.deepStrictEqual([P.r3.birthday, P.r3.minorUntil, P.r3.rowOff], [null, Y + 5, false], "R-3: under 13 by the year kept, her row still opens");
  assert.deepStrictEqual(P.r4.queued, true, "R-4: her own queue: " + JSON.stringify(P.r4));
  assert.deepStrictEqual([P.r6.wheel, P.r6.alert, P.r6.queued], [false, true, true], "R-6: closed, Access is paused, the date waiting: " + JSON.stringify(P.r6));
});

test("v373 (check round 4, R-5; round 6, T-1): a date the coach enters decides the year while it stands, so his save never brings the server's year back beside it", () => {
  app.reset();
  try {
    app.set({ signedIn: true, clientMode: false, view: { name: "client", id: "c1" } });
    maps.clients.set("c1", { id: "c1", name: "Ada Fox", unit: "lb", choices: { health: { state: "agreed", at: "2026-12-01T10:00:00.000Z", by: "client" } } });
    fns.setProfile("c1", "birthday", "1985-01-01");
    assert.ok(yearMine(maps.profileTouched.get("c1"), maps.clients.get("c1")), "his date decides: " + JSON.stringify([...(maps.profileTouched.get("c1") || [])]));
    fns.setProfile("c1", "birthday", null);
    assert.ok(!yearMine(maps.profileTouched.get("c1"), maps.clients.get("c1")), "deleted again: the server's year stands (check round 6, T-1; the merges in v373-r6.test.js)");
  } finally { app.reset(); }
});
