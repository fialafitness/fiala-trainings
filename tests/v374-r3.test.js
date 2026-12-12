// v374, check round 3 (C-1 to C-4): C-2: only what a child logged in her own app before her 13th birthday keeps a record of 13 shut when no parent
// answered (a set she logs at 13 or later, given the app as any teen, never shuts it); C-1: the coach's Stop sharing in an emergency says
// Settings → Privacy; C-3 and the line on a child's card: v374-r3-probe.mjs; C-4: his Late cancel row keeps v366's "Late cancel · 4 of 10"
// (inperson-bar.test.js). All fail on the code before round 3's fixes. Made-up people only.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load();
const { fns, maps } = app;
const now = new Date(), Y = now.getFullYear(), pad = (n) => String(n).padStart(2, "0");
const day = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const coach = () => { app.reset(); fns.leaveSettings(); app.set({ signedIn: true, clientMode: false, sessionEmail: "coach@example.com", backend: fns.cloudBackend }); };
const quiet = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const work = (id, cid, date, loggedAt) => ({ id, clientId: cid, title: "Upper", date, createdAt: date + "T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, reps: "8", weights: [50], repsDone: [8], setsDone: 1, done: false, logSeq: 1, ...(loggedAt ? { loggedAt } : {}) }] });

test("v374 round 3 (C-2): 13 now with no parent's answer: a set she logs at 13 or later (given the app as any teen) never shuts her record; one she logged before 13 does (by date, or by the year kept)", () => {
  try {
    coach(); maps.clients.set("r3p", { id: "r3p", name: "Jane Smith", first: "Jane", email: "jane@example.com", unit: "lb" });
    const b13 = new Date(now.getFullYear() - 13, now.getMonth(), now.getDate() - 30, 12);   // 13 a month ago
    maps.clients.set("r3k", { id: "r3k", name: "Mia Smith", first: "Mia", last: "Smith", unit: "lb", email: "mia@example.com", birthday: day(b13), dobAt: "2026-11-01T10:00:00.000Z", parent: { id: "r3p" }, choices: { log: [{ kind: "child", answer: "made", at: new Date(Date.now() - 45 * 864e5).toISOString(), by: "coach" }] } });
    const c = maps.clients.get("r3k");
    maps.trainings.set("r3a", work("r3a", "r3k", day(new Date(now.getTime() - 2 * 864e5)), new Date(now.getTime() - 2 * 864e5).toISOString()));
    assert.deepStrictEqual([fns.childOf(c), fns.canPlan(c)], [false, true], "her first set at 13, in the app he gave her: her record stays open");
    const before = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 60, 12);   // at 12, before her 13th birthday
    maps.trainings.set("r3b", work("r3b", "r3k", day(before), before.toISOString()));
    assert.strictEqual(fns.canPlan(c), false, "a set she logged at 12 (before he knew), no parent's answer: still used nowhere");
    maps.trainings.get("r3b").rows[0].loggedAt = undefined; delete maps.trainings.get("r3b").rows[0].loggedAt;
    assert.strictEqual(fns.canPlan(c), false, "with no time of its own (before v357): the workout's day decides");
    maps.trainings.delete("r3b");
    maps.clients.set("r3y", { id: "r3y", name: "Ava Smith", first: "Ava", unit: "lb", minorUntil: Y + 5, parent: { id: "r3p" }, email: "ava@example.com", choices: { log: [{ kind: "child", answer: "made", at: (Y - 1) + "-09-01T10:00:00.000Z", by: "coach" }] } });   // 13 this year, by the year kept
    const y = maps.clients.get("r3y");
    maps.trainings.set("r3c", work("r3c", "r3y", (Y) + "-01-05", Y + "-01-05T12:00:00.000Z"));
    assert.strictEqual(fns.canPlan(y), true, "the year kept, her own sign-in: a set in the year she turns 13 is one of hers at 13 (check round 5, E-2)");
    maps.trainings.set("r3d", work("r3d", "r3y", (Y - 1) + "-06-05", (Y - 1) + "-06-05T12:00:00.000Z"));
    assert.strictEqual(fns.canPlan(y), false, "one the year before: under 13");
  } finally { quiet(); app.reset(); }
});

test("v374 round 3 (C-1): the coach's Stop sharing in an emergency? says where she allows it again: Settings → Privacy", () => {
  const src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8");
  assert.ok(src.includes('" can allow it again in Settings \\u2192 Privacy" + (c.paused') && !src.includes('" can allow it again in Settings" + '), "Stop sharing in an emergency?");
});

const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "v374-r3-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());

test("v374 round 3 in the real page (v374-r3-probe.mjs): the + on a record closed at 13 says the card's words (C-3); a child's card draws no line over Weights in, now first in its box", () => {
  assert.ok(!P.error, P.error);
  assert.deepStrictEqual({ ...P.c3, text: null }, { card: "Mia is 13 now", title: "Mia is 13 now", text: null, made: 1 }, "C-3: " + JSON.stringify(P.c3));
  assert.ok(/No parent or guardian answered while Mia was under 13/.test(P.c3.text) && !/agrees/.test(P.c3.text), P.c3.text);
  assert.deepStrictEqual(P.line, { goals: false, weights: true, top: "0px", between: "1px", planFirst: "0px" }, "the line: " + JSON.stringify(P.line));
  assert.deepStrictEqual(P.errs, [], "no errors");
});
