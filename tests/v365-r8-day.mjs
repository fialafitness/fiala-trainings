// v365's check round 8 (v365-r8.test.js runs it with TZ=Asia/Tokyo): Node's clock at Wed Dec 9 2026, noon in Tokyo (Tue 7 pm in Los Angeles): R8-1 (b), the
// package builder's Renew -> Pause edit (replan, as pkSave calls it) of a renewing package whose first stretch he ended by hand on Dec 8 keeps her start
// (the stretch she is in on Los Angeles's day), never Los Angeles's tomorrow. Made-up people only.
const Real = Date, off = Real.parse("2026-12-09T03:00:00Z") - Real.now();
class F extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); } static now() { return Real.now() + off; } }
globalThis.Date = F;
const { load } = await import("./load.js");
const { laToday } = await import("../app/util.js");
const app = await load(); const { fns } = app;
const R4 = { id: "r4", name: "4-Week Renew", kind: "monthly", length: 4, unit: "weeks", whenDone: "renew", size: null };
const n = fns.replan({ ...R4, startedOn: "2026-11-04", spans: [{ start: "2026-11-04", end: "2026-12-08" }] }, { ...R4, whenDone: "pause" }, []);
console.log(JSON.stringify({ today: fns.today(), la: laToday(), startedOn: n.startedOn, until: n.until }));
for (const t of app.maps.timers.values()) clearTimeout(t);
process.exit(0);
