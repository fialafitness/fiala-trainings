// Run by package-limit.test.js in its own process: the real page in headless Chrome (chrome-page.js), a phone's width, made-up people only. A client whose
// package's last day is three days on opens Reschedule each way there is (the row, the workout page's "…", its date), taps days, and the coach does the same.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => p.evalJs(`(async () => {
  const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); }, out = {};
  const PK = { id: "pk", name: "4 weeks", kind: "monthly", length: 4, unit: "weeks", startedOn: day(-24), until: day(3) }, { until, ...on } = PK, RENEW = { ...on, whenDone: "renew" };
  const seed = (client, plan, view = "client", at = 1) => { __seed({ client, view, c: { plan }, t: { date: day(at) } }); };
  const cell = (n) => document.querySelector('#dpGrid button[data-day="' + day(n) + '"]'), shown = (el) => !!el && el.getClientRects().length > 0;
  const look = () => ({ up: !$("datePick").hidden, last: !!cell(3) && !cell(3).disabled, after: cell(4) ? cell(4).disabled : "no month", line: shown($("dpLine")) ? $("dpLine").textContent : "", done: shown($("dpDone")), by: $("datePick").querySelector(".sheet").getAttribute("aria-describedby") });
  const shut = async () => { if (!$("datePick").hidden) { $("dpCancel").click(); await __cardHome(); await __wait(450); } };
  const open = { row: async () => { fns.rowReschedule("t1"); await __cardHome(); }, date: async () => { $("tDate").click(); await __cardHome(); },
    more: async () => { const m = fns.moreItems(maps.trainings.get("t1")).find((x) => x.label === "Reschedule"); m.onPick(); await __cardHome(); } };
  for (const k of ["row", "date", "more"]) { seed(true, PK, k === "row" ? "client" : "training"); await open[k](); out[k] = look(); await shut(); }
  out.words = "Your package ends " + new Date(day(3) + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", ...(day(3).slice(0, 4) === day(0).slice(0, 4) ? {} : { year: "numeric" }) });
  // a tap on the last day moves it; asked for a later day past the days (an old tap), nothing moves
  seed(true, PK); await open.row(); cell(3).click(); await __cardHome(); await __wait(450); out.moved = maps.trainings.get("t1").date === day(3);
  out.refused = [fns.applyReschedule("t1", day(4)), maps.trainings.get("t1").date === day(3)];
  // the coach moves Ends on while the days are up (a sync's redraw): a day later can be picked and the line says so; then the package renews: no line, no limit
  seed(true, PK); await open.row(); maps.clients.get("c1").plan = { ...PK, until: day(5) }; fns.render(); out.longer = [cell(4) ? cell(4).disabled : "no month", $("dpLine").textContent !== out.words];
  maps.clients.get("c1").plan = RENEW; fns.render(); out.renewsNow = [shown($("dpFoot")), cell(4) ? cell(4).disabled : "no month"]; await shut();
  // (check round 1) the end moved on into a later month, back again with that month in sight, then a package that renews: the months follow, the next arrow with them
  const line = (n) => "Your package ends " + new Date(day(n) + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", ...(day(n).slice(0, 4) === day(0).slice(0, 4) ? {} : { year: "numeric" }) });
  const months = () => { const d = fns.datePicker(); return { last: d.months[d.months.length - 1], on: d.month, next: $("dpNext").getAttribute("aria-disabled") !== "true", line: $("dpLine").textContent, by: $("datePick").querySelector(".sheet").getAttribute("aria-describedby") }; };
  seed(true, PK); await open.row(); const P = (x) => { maps.clients.get("c1").plan = x; fns.render(); return months(); };
  out.follow = { far: P({ ...PK, until: day(70) }), farCell: !!cell(70) && !cell(70).disabled, farLine: line(70), farMonth: day(70).slice(0, 7), nearMonth: day(3).slice(0, 7) };
  for (let n = 0; n < 4; n++) { $("dpNext").click(); await __wait(500); } out.follow.turned = months(); out.follow.back = P(PK); out.follow.backLine = line(3); out.follow.renew = P(RENEW); await shut();
  // (check round 1) its last day in a month gone by: the days open on this month, none of them to pick, nothing thrown
  seed(true, { ...PK, until: day(-40) }); fns.openDatePicker({ clientId: "c1", title: "Reschedule", selected: day(0), min: () => day(0), max: () => day(-40), note: () => "x", onPick: () => {} }); await __cardHome(); out.gone = fns.datePicker() ? [fns.datePicker().months.length, !!cell(0) && cell(0).disabled] : null; await shut();
  for (const [k, plan] of [["renews", RENEW], ["sessions", { id: "s", name: "10 sessions", kind: "sessions", size: 10 }], ["none", null]]) { seed(true, plan); await open.row(); out[k] = look(); await shut(); }
  seed(false, PK); await open.row(); out.coach = look(); await shut();
  seed(false, PK, "training"); fns.setPreview(true); fns.render(); await open.more(); out.coachClientView = look(); await shut(); fns.setPreview(false);
  // planned by the coach after the package's last day: the days open all the same, on this month, and it can come back into the package
  seed(true, PK, "client", 70); await open.row(); out.beyond = { ...look(), month: fns.datePicker().month === day(0).slice(0, 7) }; cell(2).click(); await __cardHome(); await __wait(450); out.back = maps.trainings.get("t1").date === day(2);
  // the days that use the same foot after it: the coach's Starts has its Done back
  seed(false, PK); fns.openDatePicker({ clientId: "c1", title: "Starts", selected: day(0), range: { mode: "start", plan: PK }, onPick: () => {} }); await __cardHome(); out.starts = { done: shown($("dpDone")), line: shown($("dpLine")) }; await shut();
  return out;
})()`));
