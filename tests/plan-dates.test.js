// v364 (his asks and picks of 8 Dec 2026, after the pictures Starts-idea.jpg, Ends-editable.jpg and Sunday-end.jpg in .claude/mockups/packages/): Starts and
// Ends on a client's Plan & Access page, the coach's view, in place of Active until and +4 weeks, driven through the page's own listeners and the real
// sync in plan-dates-probe.mjs. This file replaces plan-until.test.js (v316's twenty-third to twenty-fifth check rounds). Its findings about the box itself
// (a date typed digit by digit on a computer, a year left half typed, a year before 2000, a date typed back to the one drawn: R23-HND-3, R24-TW-3, R25-TW-12)
// went with the box: Starts and Ends are the app's own menus and day picker, which pick a whole day or nothing. Its findings about the page showing the plan
// as it is now (R24-HND-2, R25-HND-1, R25-HND-2) and his iPad's change standing (R24-HND-1, R25-HND-1) are tested here for Starts and Ends.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { daysLater } from "../app/util.js";
import { spanWords, lastDayOf } from "../app/model.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "plan-dates-probe.mjs")], { encoding: "utf8", timeout: 180000 }).trim().split("\n").pop());
const T = r.T, D = r.days;
const words = (iso) => { if (iso === T || (iso === r.L && r.L < T)) return "Today";   /* (v365's round 2, R2-2: a start on LA's day on a device past it reads Today) */ if (iso === daysLater(T, 1)) return "Tomorrow"; if (iso === daysLater(T, -1)) return "Yesterday"; const d = new Date(iso + "T12:00:00"); return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) }); };   // the rows' day, as Time Away's pills write it
const page = (s) => ({ sel: s.sel, plan: s.selWords, rows: s.rows, start: s.rows ? s.start : null, end: s.rows ? s.end : null, foot: s.foot });
const PM = (start, end, set) => ({ id: "pm", startedOn: start, until: end, spans: set ? [{ start: set, end }] : null }),   /* (set: an Ends he set on the stretch begun that day, kept as a span too: v364's round 3) */ PM2 = { id: "pm2", startedOn: r.T0, until: D.naturalSw, spans: null }, PM2T = { id: "pm2", startedOn: r.T0, until: lastDayOf(r.T0, { kind: "monthly" }), spans: null },   /* (v365: the switch on the earlier clock's day, his own and the iPad's alike) */   /* (R15: the Plan pop-up switches on this device's day, today(); Starts Today and the iPad here on the app's, r.A: a day apart west of Los Angeles after its midnight) */ NONE = { id: null, startedOn: null, until: null, spans: null };

test("v364: no listener threw while the probe drove Plan & Access", () => {
  assert.deepStrictEqual(r.errors, []);
});

test("v364 (R24-HND-2's rule): Starts Today on a 4-week package that ended shows its new days at once, before any sync, then saves once; nothing is asked, it had ended", () => {
  const s = r.restart;
  assert.deepStrictEqual(page(s.before), { sel: "pm", plan: "4-week plan", rows: true, start: words(daysLater(D.ended, -27)), end: words(D.ended), foot: "" }, "her 4 weeks, ended three days ago");
  assert.deepStrictEqual({ here: s.picked.here, marked: s.picked.touched, queued: s.picked.queued, server: s.picked.server }, { here: PM(r.L, D.natural), marked: true, queued: true, server: PM(daysLater(D.ended, -27), D.ended) }, "picked: hers here at once, the server's as it was until the save goes");
  assert.deepStrictEqual(page(s.picked), { sel: "pm", plan: "4-week plan", rows: true, start: words(r.L), end: words(D.natural), foot: "" }, "Starts Today, Ends four weeks on (today and 27 days), the page drawn at once");
  assert.deepStrictEqual({ server: s.saved.server, sent: s.saved.writes }, { server: PM(r.L, D.natural), sent: 1 }, "one save");
});

test("v364: Ends' Sunday after 4 weeks shows at once with its grey line, and After 4 weeks puts it back", () => {
  const s = r.sunday;
  assert.deepStrictEqual(page(s.before), { sel: "pm", plan: "4-week plan", rows: true, start: words(r.S0), end: words(r.OLD), foot: "" });
  assert.deepStrictEqual({ here: s.picked.here, page: page(s.picked) }, { here: PM(r.S0, D.sunday, r.S0), page: { sel: "pm", plan: "4-week plan", rows: true, start: words(r.S0), end: words(D.sunday), foot: spanWords(r.S0, D.sunday, "weeks") + "." } }, "Ends on the Sunday, its length in the grey line");
  assert.deepStrictEqual({ server: s.saved.server, sent: s.saved.writes }, { server: PM(r.S0, D.sunday, r.S0), sent: 1 }, "saved once");
  assert.deepStrictEqual({ here: s.back.here, page: page(s.back), server: s.backSaved.server }, { here: PM(r.S0, r.OLD), page: { sel: "pm", plan: "4-week plan", rows: true, start: words(r.S0), end: words(r.OLD), foot: "" }, server: PM(r.S0, r.OLD) }, "After 4 weeks: back on its own last day, no grey line");
});

test("v364 (R24-HND-2's rule): a package picked in the Plan pop-up shows at once: another Time package's Starts and Ends, no dates for None or a Sessions package, and the dates back for a Time package", () => {
  const s = r.switchMonthly;
  assert.deepStrictEqual({ here: s.switched.here, page: page(s.switched) }, { here: PM2T, page: { sel: "pm2", plan: "Monthly plus", rows: true, start: "Today", end: words(PM2T.until), foot: "" } }, "Monthly plus: it starts today, for four weeks");
  assert.deepStrictEqual(s.saved.server, PM2T, "saved");
  assert.deepStrictEqual(page(s.none), { sel: "", plan: "None", rows: false, start: null, end: null, foot: "" }, "None: no Starts or Ends");
  assert.deepStrictEqual(page(s.sessions), { sel: "ps", plan: "10 sessions", rows: false, start: null, end: null, foot: "" }, "a Sessions package has no dates");
  assert.deepStrictEqual({ here: s.back.here, page: page(s.back) }, { here: PM(r.S0, r.OLD), page: { sel: "pm", plan: "4-week plan", rows: true, start: words(r.S0), end: words(r.OLD), foot: "" } }, "her own package again the same day: as it was (planSwitch), its dates back");
});

test("v364 (R25-HND-1's rule): an Ends he picks within the minute after his iPad's switch to Monthly plus, or its None, loses to it: once his save lands the iPad's switch stands, here and on the server, and the page shows it at once", () => {
  const s = r.r25_switch;
  assert.deepStrictEqual({ here: s.picked.here, end: s.picked.end, server: s.picked.server }, { here: PM(r.S0, D.later, r.S0), end: words(D.later), server: PM2 }, "his Ends shows at once on her 4-week plan; the iPad's switch is on the server, not read here yet");
  assert.deepStrictEqual({ here: s.saved.here, server: s.saved.server }, { here: PM2, server: PM2 }, "once his save lands, the iPad's switch stands");
  assert.deepStrictEqual(page(s.saved), { sel: "pm2", plan: "Monthly plus", rows: true, start: words(r.T0), end: words(D.naturalSw), foot: "" }, "the page shows Monthly plus and its days as soon as the save lands");
  const n = r.r25_none;
  assert.deepStrictEqual({ here: n.saved.here, server: n.saved.server, page: page(n.saved) }, { here: NONE, server: NONE, page: { sel: "", plan: "None", rows: false, start: null, end: null, foot: "" } }, "the iPad's None stands, and the page shows None with no dates");
  const o = r.otherClient;
  assert.deepStrictEqual({ omarHere: o.saved.omarHere, omarThere: o.saved.omarThere }, { omarHere: "pm2", omarThere: "pm2" }, "Omar's save, landing while Mia's page is open, took the iPad's switch of his plan");
  assert.deepStrictEqual({ here: o.saved.here, page: page(o.saved) }, { here: PM(r.S0, r.OLD), page: { sel: "pm", plan: "4-week plan", rows: true, start: words(r.S0), end: words(r.OLD), foot: "" } }, "Mia's page stays hers (the redraw is for the client whose page is open)");
});

test("v364 (R25-HND-1's rule): her phone typed on the card within the minute after his iPad's Ends: that save takes her plan's new end from the iPad's copy, and Ends shows it as soon as the save lands", () => {
  const s = r.r25_phone;
  assert.deepStrictEqual({ end: s.typed.end, server: s.typed.server }, { end: words(r.OLD), server: PM(r.S0, D.ipad, r.S0) }, "the iPad's Ends is on the server, not read here yet, as he types her phone");
  assert.deepStrictEqual({ here: s.saved.here, server: s.saved.server, page: page(s.saved) }, { here: PM(r.S0, D.ipad, r.S0), server: PM(r.S0, D.ipad, r.S0), page: { sel: "pm", plan: "4-week plan", rows: true, start: words(r.S0), end: words(D.ipad), foot: spanWords(r.S0, D.ipad, "weeks") + "." } }, "once the save lands: the iPad's Ends, here, on the server and on the page");
});

test("v364 (R25-HND-1's rule): her page, no card open: Change Count's +1 and Save after the iPad switched her to Monthly plus, or a note saved after the iPad's Starts Today on her ended plan: her page shows the plan her record now holds as soon as that save lands", () => {
  const a = r.r25_pageAdjust;
  assert.deepStrictEqual(a.before, { name: "10 sessions", card: "0 of 10" });
  assert.deepStrictEqual(a.saved, { name: "Monthly plus", card: "Until " + new Date(D.naturalSw + "T12:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric", ...(new Date(D.naturalSw + "T12:00:00").getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) }), here: "pm2", server: "pm2" }, "Monthly plus and its last day, four weeks on (v364: today and 27 days)");
  const n = r.r25_pageNote;
  assert.deepStrictEqual(n.before.kicker, "Plan ended");
  assert.deepStrictEqual(n.saved, { kicker: "", here: PM(r.L, D.natural), server: PM(r.L, D.natural) }, "the iPad's Starts Today stands, and her page has no Plan ended over it");
});

test("v364 (R25-HND-2's rule): Plan & Access open, nothing touched, while his iPad's Ends, its switch to Monthly plus or its Starts lands by a sync: the page shows her plan as it now is", () => {
  assert.deepStrictEqual(page(r.sync_ends.synced), { sel: "pm", plan: "4-week plan", rows: true, start: words(r.S0), end: words(D.ipad), foot: spanWords(r.S0, D.ipad, "weeks") + "." }, "the iPad's Ends");
  assert.deepStrictEqual(page(r.sync_switch.synced), { sel: "pm2", plan: "Monthly plus", rows: true, start: words(r.T0), end: words(D.naturalSw), foot: "" }, "the iPad's switch");
  const st = daysLater(r.A, 2);
  assert.deepStrictEqual(page(r.sync_starts.synced), { sel: "pm", plan: "4-week plan", rows: true, start: words(st), end: words(daysLater(st, 27)), foot: "Mia sees no workouts until " + words(st) + ", when their package starts." }, "the iPad's Starts (in two days: Ends four weeks from it; v365, his rule of 8 Dec 2026: the grey line says she sees no workouts until then)");
});
