// v340 (the owner's ask of 4 Dec 2026: "I want to be able to skip individual exercises since the beginning"), its check round's F3: the monthly report
// said "not started · finished early: <reason>" for an exercise skipped before its first set. The commit's tests did not reach app/report.js. Here the
// real report is built (the in-process app, as report.test.js does) and its words read: "skipped · <reason>".
import { test, assert } from "./assert.js";
import { load } from "./load.js";
const app = await load();
const { fns, maps } = app;
const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(Math.max(1, d.getDate() - n)); return fns.localIso(d); };   // this month, n days back (never before its 1st)

test("v340 (check round F3): the monthly report says \"skipped · Sick\" for an exercise skipped before its first set (never \"not started · finished early\"), and \"finished early\" only for one stopped after a set", () => {
  app.reset();
  try {
    const row = (id, label, name, extra) => ({ id, label, name, sets: 3, reps: "10", weights: [], repsDone: [], setsDone: 0, done: false, note: "", ...extra });
    const c = { id: "c1", name: "Jane Smith", unit: "lb", notes: { log: [] } }; maps.clients.set("c1", c);
    maps.trainings.set("w1", { id: "w1", clientId: "c1", title: "Legs", date: day(1), createdAt: "2026-11-01T10:00:00.000Z", completedAt: new Date(day(1) + "T18:00:00").toISOString(), completedBy: "client", skippedAt: null,
      rows: [row("a", "1a", "Walking lunge", { done: true, earlyReason: "Sick" }),                                                      // skipped from the start: nothing logged
        row("b", "1b", "Step-up", { setsDone: 3, done: true, weights: ["40", "40", "40"], repsDone: ["10", "10", "10"] }),
        row("d", "2", "Leg curl", { setsDone: 1, done: true, weights: ["60"], repsDone: ["10"], earlyReason: "Discomfort" })] });   // stopped after its first set
    const s = Buffer.from(fns.buildReport("month", null, c).bytes).toString("latin1");
    const said = (name) => { const at = s.lastIndexOf("(" + name + ") Tj"); return at < 0 ? null : (/\(([^)]*)\) Tj/.exec(s.slice(at + name.length + 6)) || [])[1]; };   // the words after the exercise's name in Sessions (the last place it is named: Progress comes first)
    assert.ok(/^skipped\s+·\s+Sick$/.test(said("Walking lunge") || ""), "skipped from the start: " + said("Walking lunge"));
    assert.ok(!/not started\s+·\s+finished early/.test(s), "never \"not started · finished early\"");
    assert.ok(/finished early: Discomfort/.test(said("Leg curl") || ""), "one stopped after a set: " + said("Leg curl"));
  } finally { app.reset(); maps.clients.delete("c1"); maps.trainings.delete("w1"); }
});
