// v374, check round 4 (D-1 to D-9): at 13 with no parent's answer, anything logged before her 13th birthday keeps her record shut, by her app or
// by him (D-9: the policy, what the coach planned and logged stays only if a parent agrees), by Los Angeles's day on every device (D-2), the whole
// year she turns 13 when only the year is kept (D-3); the closed card says her age (D-5); a restore keeps such a record a child's (D-7); New Client
// for a child draws no line over Date of birth (D-1); a teen with no phone of her own is texted through her parent (D-8); an adult whose wrong date
// was put right has no parent box and no parent in the words (D-4). All fail on the code before round 4's fixes. Made-up people only.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load();
const { fns, maps } = app;
const Y = new Date().getFullYear();
const coach = () => { app.reset(); fns.leaveSettings(); app.set({ signedIn: true, clientMode: false, sessionEmail: "coach@example.com", backend: fns.cloudBackend }); maps.clients.set("r4p", { id: "r4p", name: "Jane Smith", first: "Jane", last: "Smith", email: "jane@example.com", unit: "lb" }); };
const quiet = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const kid = (id, extra) => ({ id, name: "Mia Smith", first: "Mia", last: "Smith", unit: "lb", parent: { id: "r4p" }, choices: { log: [] }, ...(extra || {}) });

test("v374 round 4 (D-9, D-3, D-5): at 13 with no parent's answer, a set her own app logged before 13 keeps it shut (his own records never do: round 5); with only the year kept and no sign-in, the whole year she turns 13; the closed card says her age", () => {
  try {
    coach();
    maps.clients.set("r4a", kid("r4a", { birthday: (Y - 14) + "-12-20", dobAt: "2026-11-01T10:00:00.000Z", choices: { log: [{ kind: "child", answer: "made", at: (Y - 1) + "-12-06T10:00:00.000Z", by: "coach" }] } }));   // made a child the day after a set of her own (check round 6: the stamp)   // 13 until Dec 20
    const c = maps.clients.get("r4a");
    maps.trainings.set("r4t", { id: "r4t", clientId: "r4a", title: "In person", date: (Y - 1) + "-12-10", createdAt: (Y - 1) + "-12-01T10:00:00.000Z", completedAt: (Y - 1) + "-12-10T18:00:00.000Z", completedBy: "coach", skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, reps: "8", weights: [40, 40, 40], repsDone: [8, 8, 8], setsDone: 3, done: true }] });
    assert.deepStrictEqual([fns.childOf(c), fns.canPlan(c)], [false, true], "his own session at 12, no parent's answer: at 13 his records are any teen's (the policy, check round 5, E-4)");
    maps.trainings.set("r4s", { id: "r4s", clientId: "r4a", title: "Her own", date: (Y - 1) + "-12-05", createdAt: (Y - 1) + "-12-05T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, reps: "8", weights: [30], repsDone: [8], setsDone: 1, done: false, logSeq: 1 }] });
    assert.deepStrictEqual([fns.canPlan(c), fns.childWords(c).state], [false, "closed"], "a set her own app logged at 12: used nowhere");
    delete c.birthday; delete c.dobAt; c.minorUntil = (Y - 14) + 18;   // her date deleted: the year she turns 18 kept (keepTeenYear)
    assert.deepStrictEqual([fns.childOf(c), fns.canPlan(c)], [false, false], "her date deleted, the year kept, no sign-in of her own: the year she turned 13 still counts (D-3)");
    maps.trainings.delete("r4t"); maps.trainings.delete("r4s");
    maps.clients.set("r4b", kid("r4b", { birthday: (Y - 15) + "-01-01", dobAt: "2026-11-01T10:00:00.000Z", choices: { log: [{ kind: "child", answer: "made", at: (Y - 3) + "-07-01T10:00:00.000Z", by: "coach" }] } }));
    maps.trainings.set("r4u", { id: "r4u", clientId: "r4b", title: "Her own", date: (Y - 3) + "-06-01", createdAt: (Y - 3) + "-06-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, reps: "8", weights: [30], repsDone: [8], setsDone: 1, done: false, logSeq: 1 }] });
    assert.deepStrictEqual([fns.canPlan(maps.clients.get("r4b")), fns.childWords(maps.clients.get("r4b")).title], [false, "Mia is 15 now"], "the closed card says her age (D-5)");
  } finally { quiet(); app.reset(); }
});

test("v374 round 4 (D-2): the day a set was logged is Los Angeles's on every device: one logged at 8 pm in Los Angeles on the eve of her 13th birthday counts as under 13 in Tokyo too", () => {
  const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "v374-r4-tz-probe.mjs")], { encoding: "utf8", timeout: 60000, env: { ...process.env, TZ: "Asia/Tokyo" } }).trim().split("\n").pop());
  assert.deepStrictEqual(r, { tz: "Asia/Tokyo", localDay: 10, canPlan: false }, JSON.stringify(r));
});

test("v374 round 4 (D-7): a backup from before she was made a child, restored over a record of 13 still shut, keeps the parent link and brings back no email or phone of hers", () => {
  try {
    const AT = "2026-12-11T10:00:00.000Z", L = "1b4e28ba-2fa1-41d2-883f-0016d3cca4c1", P = "3b4e28ba-2fa1-41d2-883f-0016d3cca4c2", T1 = "5b4e28ba-2fa1-41d2-883f-0016d3cca4c3";
    app.reset(); fns.leaveSettings(); app.set({ signedIn: true, clientMode: false, backend: fns.cloudBackend });
    const jane = { id: P, name: "Jane Smith", first: "Jane", last: "Smith", unit: "lb", email: "jane@example.com" };
    const now = { id: L, name: "Lia Smith", first: "Lia", last: "Smith", unit: "lb", birthday: (Y - 13) + "-01-01", dobAt: AT, parent: { id: P }, notes: { log: [] }, choices: { log: [{ kind: "child", answer: "made", at: (Y - 1) + "-12-15T10:00:00.000Z", by: "coach" }] } };
    const w = { id: T1, clientId: L, title: "Upper", date: (Y - 1) + "-11-30", createdAt: (Y - 1) + "-11-29T10:00:00.000Z", completedAt: (Y - 1) + "-11-30T18:00:00.000Z", completedBy: "client", skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, reps: "8", weights: [50, 50], repsDone: [8, 8], setsDone: 2, done: false, logSeq: 4 }] };
    for (const [m, r] of [[maps.clients, jane], [maps.clients, now], [maps.trainings, w]]) { m.set(r.id, JSON.parse(JSON.stringify(r))); maps.seenAt.set((m === maps.clients ? "clients/" : "trainings/") + r.id, "S1"); }
    assert.strictEqual(fns.canPlan(maps.clients.get(L)), false, "(the setup: 13, no parent's answer, her own set at 12: shut)");
    const file = { app: "fiala-trainings", format: 1, clients: { [P]: jane, [L]: { id: L, name: "Lia Smith", first: "Lia", last: "Smith", unit: "lb", email: "lia@example.com", phone: "+1 555 0177", birthday: (Y - 13) + "-01-01", dobAt: AT, notes: { log: [{ id: "n1", at: AT, text: "Knee" }] } } }, trainings: { [T1]: { ...w, completedZone: { zone: "Europe/Paris", at: w.completedAt } } } };
    fns.applyRestore(fns.planRestore(JSON.parse(JSON.stringify(file))));
    const l = maps.clients.get(L);
    assert.deepStrictEqual([l.email || null, l.phone || null, l.parent || null, (l.notes && l.notes.log) || null, maps.trainings.get(T1).completedZone || null, fns.canPlan(l)], [null, null, { id: P }, [], null, false], "still shut, a child's record as before the restore");
  } finally { quiet(); app.reset(); }
});

const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "v374-r4-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());

test("v374 round 4 in the real page (v374-r4-probe.mjs): no line over a child's Date of birth in New Client (D-1); a 13-year-old with no phone is texted through her parent (D-8); an adult whose wrong date was put right has no parent box (D-4)", () => {
  assert.ok(!P.error, P.error);
  assert.deepStrictEqual(P.d1, { kid: true, email: false, phone: false, dobLine: "0px" }, "D-1: " + JSON.stringify(P.d1));
  assert.ok(P.d8.childOf === false && P.d8.msg === true && /5550100/.test(P.d8.to), "D-8: " + JSON.stringify(P.d8));
  assert.deepStrictEqual(P.d4, { parentBox: false, foot: "Dana is 35 now. To give Dana the app, add Dana’s own email as Sign-in email.", email: true }, "D-4: " + JSON.stringify(P.d4));
  assert.deepStrictEqual(P.errs, [], "no errors");
});
