// v362's check round 7 (v362-r7.test.js runs it with TZ=Pacific/Honolulu): at 23:30 there (01:30 the next day in Los Angeles), a renewing Time package's
// stretch turns over on the Los Angeles day; Progress's Sessions counts the same stretch as the card (R6-7).
const Real = Date, AT = Real.parse("2026-12-08T09:30:00Z"), off = AT - Real.now();
class F extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); } static now() { return Real.now() + off; } }
globalThis.Date = F;
const { load } = await import("./load.js");
const { TEMPLATES_ID } = await import("../app/model.js");
const app = await load(); const { fns, maps } = app;
app.reset(); app.set({ signedIn: true, clientMode: false, myClientId: null, tab: "profile" });
maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: [{ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, inPerson: true, whenDone: "renew" }] });
maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", notes: { log: [] }, plan: { id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: "2026-11-10", whenDone: "renew" } });   // stretches turn over on Dec 8
maps.trainings.set("a", { id: "a", clientId: "c1", title: "Legs", date: "2026-12-07", createdAt: "2026-12-05T10:00:00.000Z", completedAt: "2026-12-07T20:00:00.000Z", completedBy: "trainer", inPerson: true, skippedAt: null, rows: [] });
app.set({ view: { name: "client", id: "c1" } }); fns.render();
const prog = (String(document.getElementById("pgSessions").innerHTML).match(/This package: \d+ of \d+/) || [""])[0];
app.set({ tab: "workouts" }); fns.render();
console.log(prog + " | card " + document.getElementById("planBig").textContent);
for (const t of maps.timers.values()) clearTimeout(t);
process.exit(0);
