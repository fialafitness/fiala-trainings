// v362: Package Reminders (step 3 of the owner's packages; his picks of 6 Dec 2026 after the pictures in .claude/mockups/packages/, "Build it" on 7 Dec):
// a heads-up before a package runs out, in his Notifications (and her Unread in his view) and, when he picks Coach and client, on her package card.
// Made-up people only. Every test here fails on v361 (no reminders).
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import { laToday } from "../app/util.js";
import { TEMPLATES_ID } from "../app/model.js";
const app = await load();
const { fns, maps } = app;
const BASE = [fns.today(), laToday()].sort()[1];   // (v362's check round 1, R1-16) the app's own day: the later of this computer's and Los Angeles's, as it counts a Time package's days
const day = (n) => { const d = new Date(BASE + "T12:00:00"); d.setDate(d.getDate() + n); return fns.localIso(d); };
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const PKS = [{ id: "pa", name: "In-home 10", kind: "sessions", size: 10, inPerson: true }, { id: "pp", name: "Virtual 10", kind: "sessions", size: 10, inPerson: true, whenDone: "pause", sessionType: "virtual" }, { id: "pc", name: "Concierge Month", kind: "monthly", size: 8, inPerson: true, whenDone: "renew" }, { id: "pm", name: "4-Week Program", kind: "monthly", size: null, inPerson: false }];
const plan10 = (extra = {}) => ({ id: "pa", name: "In-home 10", kind: "sessions", size: 10, startedOn: day(-60), adjust: 8, ...extra });
function page(plan, { remind, client = false, view = "clients" } = {}) {
  stop(); app.reset(); fns.setPreview(false);
  app.set({ signedIn: true, clientMode: client, myClientId: client ? "c1" : null, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: JSON.parse(JSON.stringify(PKS)), ...(remind ? { remind } : {}) });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", notes: { log: [] }, plan: JSON.parse(JSON.stringify(plan)) });
  app.set({ view: view === "client" ? { name: "client", id: "c1" } : { name: "clients" }, renderedTraining: null }); fns.render();
  return maps.clients.get("c1");
}
const pkItems = () => fns.inboxItems().filter((it) => it.k === "pk").map((it) => fns.ibWords(it).lead + " · " + fns.ibWords(it).rest);

test("none set: on, to him alone, 2 sessions or 3 days; 2 sessions left is one notification in his tray, named and with its package, and the Clients list says so", () => {
  page(plan10());
  assert.deepStrictEqual(fns.remindOf(), { on: true, to: "coach", sessions: 2, days: 3 });
  assert.deepStrictEqual(pkItems(), ["2 sessions left · In-home 10"]);
  assert.ok(fns.newsWords(fns.clientNews(maps.clients.get("c1"))).includes("2 sessions left"), "the Clients list's words");
  assert.ok(!/Missed/.test(fns.newsWords(fns.clientNews(maps.clients.get("c1")))), "a reminder is no missed workout");
  page(plan10({ adjust: 7 })); assert.deepStrictEqual(pkItems(), [], "3 left: not yet");
  page(plan10({ adjust: 9 })); assert.deepStrictEqual(pkItems(), ["1 session left · In-home 10"], "still news until read");
  page(plan10({ adjust: 10 })); assert.deepStrictEqual(pkItems(), [], "complete: the card says so; the next package starts");
});

test("read once: Clear (or a tap) reads it; the next package's own heads-up is news again; Send Reminders off: none", () => {
  const c = page(plan10());
  fns.inboxClear(); assert.deepStrictEqual(pkItems(), []);
  assert.ok((c.seenOther || []).some((m) => m.startsWith("pk/pa/")), "read as the skips and misses are (c.seenOther)");
  c.plan = { ...c.plan, adjust: 18 }; assert.deepStrictEqual(pkItems(), ["2 sessions left · In-home 10"], "package 2 at 8 of 10");
  page(plan10(), { remind: { on: false } }); assert.deepStrictEqual(pkItems(), []);
});

test("a Time package: days left as its card counts them, renewing (Renews in 2 days) or ending (Ends Today); a package that pauses, renewed ahead of time, is not due", () => {
  const start = day(-26);   // 4 weeks from 26 days ago: 2 days left
  page({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: start, whenDone: "renew" });
  assert.deepStrictEqual(pkItems(), ["Renews in 2 days · Concierge Month"]);
  page({ id: "pm", name: "4-Week Program", kind: "monthly", startedOn: day(-27), until: day(0) });
  assert.deepStrictEqual(pkItems(), ["Ends Today · 4-Week Program"], "as her package card and his Clients list write it");
  page({ id: "pm", name: "4-Week Program", kind: "monthly", startedOn: day(-20), until: day(7) });
  assert.deepStrictEqual(pkItems(), [], "a week left");
  page({ id: "pp", name: "Virtual 10", kind: "sessions", size: 10, startedOn: day(-60), adjust: 8, whenDone: "pause", packs: 2 });
  assert.deepStrictEqual(pkItems(), [], "Renew tapped already: the next package is bought");
});

test("Coach and client: her plan carries the numbers (her app never receives his Templates record), Coach only takes them off; a paused client gets none", () => {
  const c = page(plan10());
  fns.remindPut({ to: "both" }); assert.deepStrictEqual(c.plan.remind, { sessions: 2, days: 3 });
  assert.deepStrictEqual(maps.clients.get(TEMPLATES_ID).remind, { on: true, to: "both", sessions: 2, days: 3 }, "kept on his Templates record");
  fns.remindPut({ sessions: 3 }); assert.deepStrictEqual(c.plan.remind, { sessions: 3, days: 3 });
  fns.remindPut({ to: "coach" }); assert.strictEqual(c.plan.remind, undefined);
  fns.remindPut({ to: "both", on: false }); assert.strictEqual(c.plan.remind, undefined, "off: none for her either");
  page(plan10()); maps.clients.get("c1").paused = true; assert.deepStrictEqual(pkItems(), []);
  stop();
});

test("a plan made since (a switch, a new client) takes the numbers at the next pass (a sync's), a record waiting to send too", () => {
  const c = page(plan10(), { remind: { to: "both" } });
  fns.remindPass(); assert.deepStrictEqual(c.plan.remind, { sessions: 2, days: 3 });
  c.plan = { id: "pp", name: "Virtual 10", kind: "sessions", size: 10, startedOn: day(0) };   // a switch: no numbers yet
  fns.remindPass(); assert.deepStrictEqual(c.plan.remind, { sessions: 2, days: 3 });
  stop();
});

test("her app: her package card says so while it is within the numbers on her plan (Coach and client); without them, nothing", () => {
  page(plan10({ remind: { sessions: 2, days: 3 } }), { client: true, view: "client" });
  const n = document.getElementById("planNote");
  assert.deepStrictEqual([n.hidden, document.getElementById("planNoteText").textContent], [false, "Your package is almost used up. The next one starts by itself."]);
  page(plan10({ remind: { sessions: 2, days: 3 }, whenDone: "pause" }), { client: true, view: "client" });
  assert.strictEqual(document.getElementById("planNoteText").textContent, "Your package is almost used up. Message Michal about the next one.");
  page({ id: "pm", name: "4-Week Program", kind: "monthly", startedOn: day(-25), until: day(2), remind: { sessions: 2, days: 3 } }, { client: true, view: "client" });
  assert.strictEqual(document.getElementById("planNoteText").textContent, "Your package ends in 3 days. Message Michal about the next one.", "v365 (his rule of 8 Dec 2026): today counted in, as her card (3 days left)");
  page({ id: "pm", name: "4-Week Program", kind: "monthly", startedOn: day(-27), until: day(0), remind: { sessions: 2, days: 3 } }, { client: true, view: "client" });
  assert.strictEqual(document.getElementById("planNoteText").textContent, "Your package ends today. Message Michal about the next one.", "(v365) its last day: ends today, never in 1 day");
  page({ id: "pm", name: "4-Week Program", kind: "monthly", startedOn: day(-24), until: day(3), remind: { sessions: 2, days: 3 } }, { client: true, view: "client" });
  assert.strictEqual(document.getElementById("planNote").hidden, true, "(v365) 4 days left on her card: not yet (3 days)");
  page(plan10(), { client: true, view: "client" }); assert.strictEqual(document.getElementById("planNote").hidden, true, "Coach only: her card as before");
  page(plan10({ adjust: 5, remind: { sessions: 2, days: 3 } }), { client: true, view: "client" }); assert.strictEqual(document.getElementById("planNote").hidden, true, "5 left: not yet");
});

test("the page: from the row at the foot of Packages (its grey line says the setting); Back goes to Packages, one step (his rule)", () => {
  page(plan10()); fns.showPackages();
  assert.strictEqual(document.getElementById("remindSub").textContent, "Coach Only · 2 sessions or 3 days left");
  fns.showRemind(); assert.deepStrictEqual([fns.settingsPage(), document.getElementById("backLabel").textContent], [{ open: "remind", from: "packages" }, "Packages"]);
  fns.remindPut({ on: false }); assert.strictEqual(document.getElementById("remindMore").hidden, true, "off: Send to and When go");
  fns.leaveSettings ? 0 : 0;
});
