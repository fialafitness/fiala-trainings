// v374, check round 20 (T-1 to T-4): rounds 18 and 19 voided an agreement given by a client parent known since to be under 18, and so left a
// child open at 13 though shut at 12 (T-1), judged an answer by whichever parent is linked now (T-2) and left a Waiting card no one could
// answer for a parent 17 when agreeing and 18 now (T-3); taken back: an agreement already given stands, as given (a known limit: Change Parent
// or Guardian to an adult, who agrees anew), while a child still waiting whose linked parent is known to be under 18 offers Choose and their
// answer is refused (Q-5). All fail on the code before round 20. Made-up people only.
import { test, assert } from "./assert.js";
import { load } from "./load.js";
const app = await load();
const { fns, maps } = app;
const Y = new Date().getFullYear();
const coach = () => { app.reset(); fns.leaveSettings(); app.set({ signedIn: true, clientMode: false, sessionEmail: "coach@example.com", backend: fns.cloudBackend }); maps.clients.set("t0p", { id: "t0p", name: "Alex Lee", first: "Alex", last: "Lee", email: "alex@example.com", unit: "lb" }); };
const quiet = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); maps.dirty.clear(); };
const OWN = () => maps.trainings.set("t0t", { id: "t0t", clientId: "t0k", title: "Her own", date: (Y - 2) + "-05-01", createdAt: (Y - 2) + "-05-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, setsDone: 1, weights: [30], repsDone: [8], logSeq: 1 }] });

test("v374 round 20 (T-3): Alex 17 when agreeing, 18 now: the agreement stands, no Waiting card no one can answer", () => {
  try {
    coach(); maps.clients.get("t0p").birthday = (Y - 18) + "-01-01";
    maps.clients.set("t0k", { id: "t0k", name: "Mia Smith", first: "Mia", last: "Smith", unit: "lb", birthday: (Y - 9) + "-04-02", dobAt: "2026-11-30T10:00:00.000Z", parent: { id: "t0p" }, choices: { child: { state: "agreed", at: (Y - 1) + "-12-05T10:00:00.000Z", by: "parent", name: "Alex Lee", via: "app" }, log: [] } });
    assert.deepStrictEqual([fns.canPlan(maps.clients.get("t0k")), fns.childWords(maps.clients.get("t0k")).state], [true, "agreed"], "agreed, open");
  } finally { quiet(); app.reset(); }
});

test("v374 round 20 (T-1): Alex known since to be under 18, his agreement on her record: the same at 12 and at 13", () => {
  try {
    coach(); maps.clients.get("t0p").minor = true;
    const kid = (age) => ({ id: "t0k", name: "Mia Smith", first: "Mia", last: "Smith", unit: "lb", birthday: (Y - age) + "-01-01", dobAt: "2026-11-30T10:00:00.000Z", parent: { id: "t0p" }, choices: { child: { state: "agreed", at: (Y - 2) + "-06-05T10:00:00.000Z", by: "parent", name: "Alex Lee", via: "app" }, log: [{ kind: "child", answer: "made", at: (Y - 2) + "-06-01T10:00:00.000Z", by: "coach", rows: ["t0t/r1"] }] } });
    OWN(); maps.clients.set("t0k", kid(12)); const at12 = fns.canPlan(maps.clients.get("t0k"));
    maps.clients.set("t0k", kid(13)); const at13 = fns.canPlan(maps.clients.get("t0k"));
    assert.deepStrictEqual([at12, at13], [true, true], "the same at 12 and at 13");
  } finally { quiet(); app.reset(); }
});

test("v374 round 20 (T-2): Jane (an adult) agreed, then he changed the parent to Alex (17 that day): at 13 Jane's agreement still stands", () => {
  try {
    coach(); maps.clients.get("t0p").birthday = (Y - 18) + "-01-01";
    maps.clients.set("t0k", { id: "t0k", name: "Mia Smith", first: "Mia", last: "Smith", unit: "lb", birthday: (Y - 13) + "-01-01", dobAt: "2026-11-30T10:00:00.000Z", parent: { id: "t0p" }, choices: { log: [{ kind: "child", answer: "made", at: (Y - 2) + "-06-01T10:00:00.000Z", by: "coach", rows: ["t0t/r1"] }, { kind: "child", answer: "agree", at: (Y - 1) + "-06-05T10:00:00.000Z", by: "parent", name: "Jane Smith", via: "app" }, { kind: "child", answer: "made", at: (Y - 1) + "-08-01T10:00:00.000Z", by: "coach", rows: ["t0t/r1"] }] } });
    OWN();
    assert.strictEqual(fns.canPlan(maps.clients.get("t0k")), true, "Jane's agreement stands");
  } finally { quiet(); app.reset(); }
});
