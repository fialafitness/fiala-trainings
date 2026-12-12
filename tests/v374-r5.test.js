// v374, check round 5 (E-1 to E-6): only a set her own app logged before her 13th birthday keeps a record of 13 shut when no parent answered, and
// never once a parent had agreed (E-1: Change Parent or Guardian ended an agreement); his own records of her never do (E-4: a teen made a child by
// a wrong date, put right); her own app never gates (E-2); with only the year kept and a sign-in of her own, the year she turns 13 is hers (E-2);
// the closed card says "13 or older" with only the year kept (E-3); the 13th birthday's moment is worked out once, never per logged row (E-5);
// an adult once a child has a Phone row and the Messages circle (E-6). All fail on the code before round 5's fixes. Made-up people only.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load();
const { fns, maps } = app;
const Y = new Date().getFullYear(), now = new Date(), pad = (n) => String(n).padStart(2, "0");
const day = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const coach = () => { app.reset(); fns.leaveSettings(); app.set({ signedIn: true, clientMode: false, sessionEmail: "coach@example.com", backend: fns.cloudBackend }); maps.clients.set("r5p", { id: "r5p", name: "Jane Smith", first: "Jane", last: "Smith", email: "jane@example.com", unit: "lb" }); maps.clients.set("r5q", { id: "r5q", name: "Chris Lee", first: "Chris", last: "Lee", email: "chris@example.com", unit: "lb" }); };
const quiet = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const own = (id, cid, date, extra) => ({ id, clientId: cid, title: "Her own", date, createdAt: date + "T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, reps: "8", weights: [30], repsDone: [8], setsDone: 1, done: false, logSeq: 1 }], ...(extra || {}) });

test("v374 round 5 (E-1, E-4): a parent's agreement given once answers for what was logged while it stood; his own records of a teen put right never shut her", () => {
  try {
    coach();
    maps.clients.set("r5a", { id: "r5a", name: "Mia Smith", first: "Mia", last: "Smith", unit: "lb", birthday: (Y - 13) + "-01-01", dobAt: "2026-11-01T10:00:00.000Z", parent: { id: "r5q" }, choices: { log: [{ kind: "child", answer: "agree", at: (Y - 1) + "-06-01T10:00:00.000Z", got: (Y - 1) + "-06-01T10:00:00.000Z", by: "parent", name: "Jane Smith", via: "coach" }] } });
    maps.trainings.set("r5t", own("r5t", "r5a", (Y - 1) + "-05-20"));
    assert.deepStrictEqual([fns.childOf(maps.clients.get("r5a")), fns.canPlan(maps.clients.get("r5a"))], [false, true], "Jane agreed, then he chose Chris, who hasn't answered: 13 now, open (E-1)");
    maps.clients.set("r5b", { id: "r5b", name: "Ava Smith", first: "Ava", last: "Smith", unit: "lb", birthday: (Y - 15) + "-01-01", dobAt: "2026-12-01T10:00:00.000Z", parent: { id: "r5p" }, choices: { log: [] } });
    maps.trainings.set("r5u", { id: "r5u", clientId: "r5b", title: "In person", date: (Y - 3) + "-06-01", createdAt: (Y - 3) + "-06-01T10:00:00.000Z", completedAt: (Y - 3) + "-06-01T18:00:00.000Z", completedBy: "coach", skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, reps: "8", weights: [30, 30, 30], repsDone: [8, 8, 8], setsDone: 3, done: true }] });
    assert.strictEqual(fns.canPlan(maps.clients.get("r5b")), true, "a teen made a child by a wrong date, put right: his session at 12 keeps nothing shut (E-4)");
  } finally { quiet(); app.reset(); }
});

test("v374 round 5 (E-2, E-3): her own app never gates; a teen once a child, open, whose date of birth is deleted stays open; the closed card with only the year kept says \"13 or older\"", () => {
  try {
    coach();
    const b13 = new Date(now.getFullYear() - 13, 0, 2, 12);   // 13 since Jan 2 of this year
    maps.clients.set("r5c", { id: "r5c", name: "Lia Smith", first: "Lia", last: "Smith", unit: "lb", email: "lia@example.com", birthday: day(b13), dobAt: "2026-11-01T10:00:00.000Z", parent: { id: "r5p" }, choices: { log: [{ kind: "child", answer: "made", at: (Y - 1) + "-06-01T10:00:00.000Z", by: "coach" }] } });
    maps.trainings.set("r5v", own("r5v", "r5c", Y + "-01-05"));   // hers at 13, in the app he gave her
    const c = maps.clients.get("r5c");
    assert.strictEqual(fns.canPlan(c), true, "(the setup: open)");
    delete c.birthday; delete c.dobAt; c.minorUntil = b13.getFullYear() + 18;   // she deletes her date: the year she turns 18 kept (keepTeenYear)
    assert.strictEqual(fns.canPlan(c), true, "her date deleted: her sets of this year are hers at 13, her record stays open (E-2)");
    app.set({ clientMode: true, myClientId: "r5c" });
    c.email = ""; maps.trainings.set("r5w", own("r5w", "r5c", (Y - 2) + "-05-05"));
    assert.strictEqual(fns.canPlan(c), true, "in her own app nothing is ever gated (E-2)");
    app.set({ clientMode: false, myClientId: null }); c.minorUntil = Y + 4;   // 13 since last year, by the year kept; no sign-in; a set of hers two years back
    assert.deepStrictEqual([fns.childOf(c), fns.canPlan(c), fns.childWords(c).title], [false, false, "Lia is 13 or older now"], "in his: shut by a set of hers at 12; only the year kept: \"13 or older\" (E-3)");
  } finally { quiet(); app.reset(); }
});

test("v374 round 5 (E-5): the moment her 13th birthday begins in Los Angeles is worked out once, never for each logged row", () => {
  try {
    coach();
    maps.clients.set("r5e", { id: "r5e", name: "Kim Smith", first: "Kim", last: "Smith", unit: "lb", email: "kim@example.com", birthday: (Y - 14) + "-03-03", dobAt: "2026-11-01T10:00:00.000Z", parent: { id: "r5p" }, choices: { log: [{ kind: "child", answer: "made", at: "2099-01-01T00:00:00.000Z", by: "coach" }] } });
    for (let k = 0; k < 300; k++) { const d = new Date(Y, 0, 1 + (k % 300), 12); maps.trainings.set("r5x" + k, { ...own("r5x" + k, "r5e", day(d)), rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, setsDone: 1, logSeq: 1, loggedAt: d.toISOString() }] }); }
    maps.clients.set("r5f", { ...maps.clients.get("r5e"), id: "r5f" }); maps.trainings.set("r5y", { ...own("r5y", "r5f", Y + "-02-02"), rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, setsDone: 1, logSeq: 1, loggedAt: new Date(Y, 1, 2, 12).toISOString() }] });   // the same, with one logged row
    const P = Intl.DateTimeFormat.prototype, f0 = P.formatToParts; let n = 0; P.formatToParts = function (...a) { n++; return f0.apply(this, a); };
    const reads = (id) => { n = 0; fns.canPlan(maps.clients.get(id)); return n; };
    let many, one; try { reads("r5e"); many = reads("r5e"); one = reads("r5f"); } finally { P.formatToParts = f0; }
    assert.strictEqual(many, one, "time-zone reads for 300 logged rows as for one: " + many + " and " + one);
  } finally { quiet(); app.reset(); }
});

const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "v374-r5-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());

test("v374 round 5 in the real page (v374-r5-probe.mjs): an adult once a child has her own Phone row, and once a phone is there the Messages circle texts her (E-6)", () => {
  assert.ok(!P.error, P.error);
  assert.deepStrictEqual([P.before.msg, P.phoneRow, P.emailRow, P.saved], [false, true, true, "(310) 555-0188"], JSON.stringify(P));
  assert.ok(P.after.msg === true && /5550188/.test(P.after.to), JSON.stringify(P.after));
  assert.deepStrictEqual(P.errs, [], "no errors");
});
