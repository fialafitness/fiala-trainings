// v301 (the owner's ask, 15 Nov 2026: every workout reads in the unit picked, 135 lb as 61.2 kg): the monthly report's set cells grew to 87
// points so a set with one decimal prints whole ("20.4 kg × 120 sec", in bold where it is the month's new best). No test printed such a set:
// the cells' widths were in report.js alone. Here the real report is built (fns.buildReport, the real app/pdf.js) for a made-up client logging
// a hold in kilograms, and its Progress line is read back from the PDF.
import { test, assert } from "./assert.js";
import { load } from "./load.js";
const app = await load();
const { fns, maps } = app;
const inMonth = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(Math.max(1, d.getDate() - n)); return fns.localIso(d); };

test("v301: the report's Progress line prints a set with one decimal whole in its Start, End and Best cells (\"18.2 kg × 90 sec\", \"20.4 kg × 120 sec\"), never cut short", () => {
  try {
    app.reset(); const c = { id: "c1", name: "Alex Moreno", unit: "kg", notes: { log: [] } }; maps.clients.set("c1", c);
    const hold = (w, s) => [{ id: "r1", name: "Farmer hold", reps: "120 sec", sets: 1, setsDone: 1, weights: [w], repsDone: [s], unit: "kg" }];
    const done = (id, n, w, s) => maps.trainings.set(id, { id, clientId: "c1", title: "Grip", date: inMonth(n), createdAt: "2026-10-01T10:00:00.000Z", completedAt: new Date(inMonth(n) + "T18:00:00").toISOString(), skippedAt: null, rows: hold(w, s) });
    done("a", 2, "18.2", "90"); done("b", 0, "20.4", "120");
    const s = Buffer.from(fns.buildReport("month", null, c).bytes).toString("latin1");
    const at = s.indexOf("(Farmer hold) Tj"); assert.ok(at >= 0, "the exercise's Progress line");
    const cells = s.slice(at).split("\n").slice(0, 5).map((l) => (/\(([^)]*)\) Tj/.exec(l) || [])[1]);   // its five cells, a line each: the name, its count, Start, End and Best
    assert.deepStrictEqual(cells.slice(2), ["18.2 kg × 90 sec", "20.4 kg × 120 sec", "20.4 kg × 120 sec"], "Start, End and Best, whole");
  } finally { app.reset(); localStorage.clear(); }
});
