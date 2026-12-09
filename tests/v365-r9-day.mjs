// v365's check round 9 (v365-r9.test.js runs it with TZ=Asia/Tokyo): Node's clock at Wed Dec 9 2026, noon in Tokyo (Tue 7 pm in Los Angeles), the first day
// of her next stretch by this device's clock: the package builder's Renew -> Pause edit (replan, as pkSave calls it) ends her package where his screen
// shows the stretch she is in ending (v364's), and still moves no start past Los Angeles's day (R8-1 (b)). Made-up people only.
const Real = Date, off = Real.parse("2026-12-09T03:00:00Z") - Real.now();
class F extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); } static now() { return Real.now() + off; } }
globalThis.Date = F;
const { load } = await import("./load.js");
const { laToday } = await import("../app/util.js");
const app = await load(); const { fns } = app;
const P = (whenDone, extra = {}) => ({ id: "r", name: "Monthly", kind: "monthly", size: null, length: 4, unit: "weeks", whenDone, ...extra });
const flip = (plan, extra = {}) => { const n = fns.replan(plan, P("pause", extra), []); return { startedOn: n.startedOn, until: n.until }; };
console.log(JSON.stringify({ today: fns.today(), la: laToday(),
  weeks: flip({ ...P("renew"), startedOn: "2026-11-11" }),
  month: flip({ ...P("renew", { length: 1, unit: "months" }), startedOn: "2026-11-09" }, { length: 1, unit: "months" }),
  days: flip({ ...P("renew", { length: 10, unit: "days" }), startedOn: "2026-11-29" }, { length: 10, unit: "days" }),
  sessions: flip({ ...P("renew", { size: 8, carry: true }), startedOn: "2026-11-11", carryFrom: { start: "2026-11-11", n: 0 } }, { size: 8, carry: true }),
  byHand: flip({ ...P("renew"), startedOn: "2026-11-04", spans: [{ start: "2026-11-04", end: "2026-12-08" }] }) }));
for (const t of app.maps.timers.values()) clearTimeout(t);
process.exit(0);
