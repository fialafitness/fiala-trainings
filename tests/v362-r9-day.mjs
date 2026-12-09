// v362's check round 9 (v362-r9.test.js runs it with TZ=Pacific/Honolulu): at 22:30 there (00:30 the next day in Los Angeles) a Time package's days
// heads-up is never dated after this device's today (R9-1), nor a Pause package bought ahead with more days asked than its length (R9-2).
// (v365: a package that pauses counts today in, so Q's 10-day heads-up is due Dec 7, the day her card first says 10 days left; v364's count made it Dec 6.)
const Real = Date, AT = Real.parse("2026-12-08T08:30:00Z"), off = AT - Real.now();
class F extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); } static now() { return Real.now() + off; } }
globalThis.Date = F;
const { load } = await import("./load.js");
const { TEMPLATES_ID } = await import("../app/model.js");
const app = await load(); const { fns, maps } = app;
app.reset(); app.set({ signedIn: true, clientMode: false, myClientId: null, tab: "workouts" });
maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: [] });
const out = [];
for (const [plan, days] of [[{ id: "pc", name: "M", kind: "monthly", size: 8, startedOn: "2026-11-12", whenDone: "renew" }, 2], [{ id: "pp", name: "P", kind: "monthly", size: null, startedOn: "2026-12-03", until: "2026-12-17", whenDone: "pause", length: 1, unit: "weeks" }, 10], [{ id: "pq", name: "Q", kind: "monthly", size: null, startedOn: "2026-12-03", until: "2026-12-16", whenDone: "pause", length: 1, unit: "weeks" }, 10]]) {   // (round 10, R10-1) the third: due Dec 6, inside the stretch she is in (Dec 3-10), before this device's today   // due on Los Angeles's day (Dec 8, still Dec 7 here); a 1-week package bought ahead with 10 days asked
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", notes: { log: [] }, plan });
  const rn = fns.remindNow(maps.clients.get("c1"), { on: true, to: "coach", sessions: 2, days });
  out.push(!rn ? "none" : rn.at > Date.now() ? "ahead" : plan.id === "pq" && rn.at !== Date.parse("2026-12-07T00:00:00") ? "day " + new Date(rn.at).toDateString() : "ok");
}
console.log(out.join(","));
for (const t of maps.timers.values()) clearTimeout(t);
process.exit(0);
