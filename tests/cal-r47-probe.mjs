// Run by cal-r47.test.js in its own process (check round 47, v355's calendar): the workout page's "Also on" pill and the busy day's list
// of the calendar (one showDay), in his Coach and Client views; and the preview a grey chip of his Late cancel opens, in his app and hers.
import { byId, el } from "./env.js";
{ const now = new Date(), next = new Date(now); next.setHours(24, 0, 0, 0); const left = next - now; if (left < 15000) await new Promise((r) => setTimeout(r, left + 50)); }   /* a run that would cross local midnight starts in the next day */
const kids = (e) => {
  e.replaceChildren = (...k) => { e.children = k; e.firstElementChild = k[0] || null; };
  e.appendChild = (c) => { e.children = [...e.children, c]; e.firstElementChild = e.children[0]; return c; };
  e.append = (...k) => { e.children = [...e.children, ...k]; e.firstElementChild = e.children[0] || null; };
  return e;
};
const listens = (e) => { const H = {}; e.addEventListener = (type, fn) => { (H[type] ||= []).push(fn); }; e.removeEventListener = () => {}; e.fire = (type, ev) => { for (const fn of [...(H[type] || [])]) fn(ev); }; e.setAttribute = (k, v) => { e["@" + k] = String(v); }; return e; };
const recorder = (id, extra = {}) => { const e = listens(kids(el("div"))); Object.assign(e, extra); byId.set(id, e); return e; };
for (const id of ["calView", "calTrack", "calTitle", "calToday", "calPrev", "calNext", "calWrap", "week", "weekHead", "calToggleText", "dayMore", "dayMoreText", "pvDay", "pvTitle", "pvCards", "pickSheet", "pickList", "pickNo", "pickTitle", "pvGo", "vHistory"]) recorder(id, { clientWidth: 350 });
recorder("calToggle");
const make = document.createElement;
const find = (e, tag) => { for (const c of e.children || []) { if (c.tagName === tag) return c; const f = find(c, tag); if (f) return f; } return null; };
document.createElement = (t) => { const e = listens(kids(make(t))); e.querySelector = (sel) => (sel === "button" ? find(e, "BUTTON") : null) || make("div"); e.cloneNode = () => e; e.replaceWith = () => {}; e.getClientRects = () => [1]; return e; };   /* (a row's button kept as it is: its words read back) */
document.createTextNode = (s) => ({ textContent: s });
globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
const app = (await import("../app/main.js")).internals();
const { fns, maps } = app;
const at = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
const day = (n) => fns.localIso(at(n));
const W = (id, n, made, extra = {}) => ({ id, clientId: "c1", title: id.toUpperCase(), date: day(n), createdAt: "2026-11-01T" + made + ":00.000Z", completedAt: null, skippedAt: null, rows: [], ...extra });
app.reset(); app.set({ signedIn: true, clientMode: false, tab: "workouts" });
maps.clients.set("c1", { id: "c1", name: "Jane", unit: "lb" });
const out = {};
{ const sk = at(2).toISOString();   /* a day ahead: A and B planned, S his Late cancel */
  for (const t of [W("a", 2, "08:00"), W("b", 2, "09:00"), W("s", 2, "10:00", { skippedAt: sk, missed: false, lateCancel: sk })]) maps.trainings.set(t.id, t);
  const words = (li) => { const got = []; const walk = (e) => { for (const c of e.children || []) { if (/\bsec\b/.test(c.className || "")) got.push(c.textContent); walk(c); } }; walk(li); return got.join("|"); };
  const pill = async (asClient) => {
    fns.go({ name: "training", id: "a" }); fns.setPreview(asClient); app.set({ renderedTraining: null }); fns.render();
    const text = byId.get("dayMoreText").textContent; byId.get("dayMore").fire("click", {});
    const rows = (byId.get("pickList").children || []).filter((li) => li.dataset && li.dataset.tid).map((li) => li.dataset.tid + ":" + words(li));
    byId.get("pickNo").fire("click", {}); for (let i = 0; i < 20; i++) await Promise.resolve();
    return { pill: text.replace(/ on .*:/, ":"), rows: rows.map((r) => r.replace(/:In 2 days.*$/, ":planned")) };
  };
  out.pill = { coach: await pill(false), clientView: await pill(true) };
  fns.setPreview(false); app.set({ view: { name: "client", id: "c1" } }); fns.render(); byId.get("calToggle").fire("click", {});   /* the client's page, its month */
  const label = at(2).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  const cell = (byId.get("calTrack").children || []).flatMap((p) => (p.children[0].children || [])).find((b) => String(b["@aria-label"] || "").split(":")[0] === label);
  cell.fire("click", {}); const rows = (byId.get("pickList").children || []).filter((li) => li.dataset && li.dataset.tid).map((li) => li.dataset.tid + ":" + words(li).replace(/^In 2 days.*$/, "planned"));
  byId.get("pickNo").fire("click", {}); for (let i = 0; i < 20; i++) await Promise.resolve();
  out.calendarDay = { label: String(cell["@aria-label"]).split(": ")[1], rows }; }
{ maps.trainings.clear();
  const sk = at(-5).toISOString(), sk2 = at(-1).toISOString();
  maps.trainings.set("filed", W("filed", -12, "08:00", { skippedAt: sk, missed: true, lateCancel: sk }));   /* missed, filed after a week, then his Late cancel */
  maps.trainings.set("fresh", W("fresh", -1, "08:00", { skippedAt: sk2, missed: false, lateCancel: sk2 }));   /* his Late cancel of one still in its week */
  maps.trainings.set("miss", W("miss", -13, "08:00", { skippedAt: sk, missed: true }));                         /* missed, filed: no Late cancel */
  app.set({ view: { name: "client", id: "c1" } });
  const look = (id, client) => {
    app.set({ clientMode: client });
    const chip = fns.chipState(maps.trainings.get(id)); fns.openPreview(id);
    const d = byId.get("pvDay"), w = (d.children || [])[0];
    const r = { chip, day: d.className.replace("pv-day ", ""), word: w ? w.className + ":" + w.textContent : d.textContent, cards: byId.get("pvCards").className.replace("pv-cards ", "") };
    fns.closePreview(); app.set({ clientMode: false }); return r;
  };
  out.preview = { coachFiled: look("filed", false), coachFresh: look("fresh", false), clientFiled: look("filed", true), clientFresh: look("fresh", true), coachMissed: look("miss", false), clientMissed: look("miss", true) }; }
{ /* round 47 F3 (his pick, 5 Dec 2026: "If the day is today then plus new if I click on the workout it shows preview"): a tap on the day itself, off its chips */
  maps.trainings.clear();
  const tapDay = async (n, client, ev = {}) => {
    app.set({ clientMode: client, myClientId: client ? "c1" : null, view: { name: "client", id: "c1" } }); fns.setPreview(false); app.set({ renderedTraining: null }); fns.render();
    byId.get("calToggle").fire("click", {}); byId.get("calToggle").fire("click", {});   /* the month closed and opened again: drawn with the day's workouts as they are now */
    const label = at(n).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
    const cell = (byId.get("calTrack").children || []).flatMap((p) => ((p.children[0] || {}).children || [])).find((b) => String(b["@aria-label"] || "").split(":")[0] === label);
    if (!cell) return { noCell: label };
    const before = new Set(maps.trainings.keys()); byId.get("pvTitle").textContent = ""; byId.get("pickList").children = [];
    cell.fire("click", ev); for (let i = 0; i < 20; i++) await Promise.resolve();
    const made = [...maps.trainings.keys()].filter((k) => !before.has(k));
    const listed = (byId.get("pickList").children || []).filter((li) => li.dataset && li.dataset.tid).map((li) => li.dataset.tid).sort();
    if (listed.length) { byId.get("pickNo").fire("click", {}); for (let i = 0; i < 20; i++) await Promise.resolve(); }
    const r = { day: String(cell["@aria-label"]).split(": ")[1] || "", made: made.length, madeOn: made.length ? maps.trainings.get(made[0]).date === day(n) : null, preview: byId.get("pvTitle").textContent || null, listed };
    for (const k of made) maps.trainings.delete(k); try { fns.closePreview(); } catch (_) {} app.set({ clientMode: false, myClientId: null }); return r;
  };
  const put = (...ts) => { maps.trainings.clear(); for (const t of ts) maps.trainings.set(t.id, t); };
  const her = W("s", 0, "08:00", { skippedAt: at(0).toISOString(), missed: false });                    /* today: her own skip only */
  put(her); out.dayTap = { todaySkipped: await tapDay(0, false), todaySkippedHerApp: await tapDay(0, true) };
  const sk = at(-5).toISOString(); put(W("f", -10, "08:00", { skippedAt: sk, missed: true }));           /* a missed one filed after a week, alone on its day */
  out.dayTap.filedMissed = await tapDay(-10, false);
  put(W("a", 1, "08:00"), W("s2", 1, "09:00", { skippedAt: at(0).toISOString(), missed: false }));       /* tomorrow: A planned, S2 skipped ahead */
  out.dayTap.plannedAndSkipped = await tapDay(1, false);
  put(W("p", 1, "07:00"), ...["x", "y", "z"].map((id, i) => W(id, 1, String(8 + i).padStart(2, "0") + ":00", { skippedAt: at(0).toISOString(), missed: false })));   /* four on a day: its "+2" */
  out.dayTap.plusN = await tapDay(1, false, { target: { closest: (sel) => (sel === ".day-ev-more" ? {} : null) } });
  put(W("m1", -10, "08:00", { skippedAt: sk, missed: true }), W("m2", -10, "17:00", { skippedAt: sk, missed: true }));   /* round 48: two filed missed ones on a day (a two-a-day she missed) */
  out.dayTap.herTwoFiled = await tapDay(-10, true); }
console.log(JSON.stringify(out));
process.exit(0);
