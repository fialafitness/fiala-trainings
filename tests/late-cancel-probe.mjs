// Run by late-cancel.test.js in its own process (v355 Late cancel): the "…", the skip sheet and Undo need their elements to record their listeners
// before the app loads (the shared stand-in drops them), so this loads the real app/main.js with recording stand-ins, taps them as a finger would,
// and prints, as JSON, what each step showed and stored. Made-up client and workouts only.
import { byId, el } from "./env.js";
{ const now = new Date(), next = new Date(now); next.setHours(24, 0, 0, 0); const left = next - now; if (left < 20000) await new Promise((r) => setTimeout(r, left + 50)); }   /* (a run that would cross local midnight waits for it: the days below are read once) */
const kids = (e) => {
  e.replaceChildren = (...k) => { e.children = k; e.firstElementChild = k[0] || null; };
  e.appendChild = (c) => { e.children = [...e.children, c]; e.firstElementChild = e.children[0]; return c; };
  e.append = (...k) => { e.children = [...e.children, ...k]; e.firstElementChild = e.children[0] || null; };
  return e;
};
const listens = (e) => { const L = {}; e.addEventListener = (type, fn) => { (L[type] ||= []).push(fn); }; e.fire = (type, ev) => { for (const fn of L[type] || []) fn(ev); }; e.focus = () => { document.activeElement = e; }; return e; };
const recorder = (id, extra = {}) => { const e = listens(kids(el("div"))); Object.assign(e, extra); byId.set(id, e); return e; };
const pop = recorder("whenPop"); pop.contains = (x) => !!x && pop.children.includes(x);
pop.querySelector = (sel) => (sel === ".wopt" ? pop.children.find((c) => /\bwopt\b/.test(c.className)) || null : null);
pop.querySelectorAll = (sel) => (sel === ".wopt" ? pop.children.filter((c) => /\bwopt\b/.test(c.className)) : []);
const bg = recorder("whenBg"), more = recorder("tMore");
const sheet = recorder("skipSheet"), go = recorder("skGo"), keep = recorder("skKeep"), unskip = recorder("unskipBtn");
for (const id of ["skTitle", "skLead", "skLate", "skippedText", "bx", "bxText", "skippedLine", "skFor"]) recorder(id);   /* (v366: In person's row in the top bar, where the pill under the date was) */
const sick = listens(el("button")); sick.dataset = { reason: "Sick" };
const reasons = recorder("skReasons"); reasons.querySelectorAll = () => [sick];
const attrs = (e) => { const A = {}; e.setAttribute = (k, v) => { A[k] = String(v); }; e.getAttribute = (k) => (k in A ? A[k] : null); return e; };
const make = document.createElement; document.createElement = (t) => attrs(listens(kids(make(t))));
document.contains = (x) => !!x;
const app = (await import("../app/main.js")).internals();
const { planProgress, sessionNo, lateCancelled } = await import("../app/model.js");
const { fns, maps } = app;
const $ = (id) => byId.get(id) || document.getElementById(id);
const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const PLAN = { id: "pk1", name: "10 sessions", kind: "sessions", size: 10, startedOn: day(-30), adjust: 0 };
const W = (id, d, extra = {}) => ({ id, clientId: "c1", title: "Legs", date: day(d), createdAt: new Date(Date.now() - 40 * 864e5).toISOString(), completedAt: null, skippedAt: null, inPerson: true, rows: [], ...extra });
const doneAt = (d) => day(d) + "T18:00:00.000Z";
const setup = (opts = {}, w1 = {}) => {
  for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear();
  app.reset(); fns.setPreview(!!opts.preview);
  app.set({ signedIn: true, clientMode: !!opts.client, myClientId: opts.client ? "c1" : null, tab: "workouts" });
  maps.clients.set("c1", { id: "c1", name: "Jane Doe", unit: "lb", plan: opts.plan === undefined ? { ...PLAN } : opts.plan });
  for (const [id, d] of [["d1", -20], ["d2", -15], ["d3", -10]]) maps.trainings.set(id, W(id, d, { completedAt: doneAt(d) }));
  maps.trainings.set("w1", W("w1", 0, w1)); maps.trainings.set("w2", W("w2", 3));
  app.set({ view: { name: "training", id: "w1" }, renderedTraining: null }); fns.render();
};
const T = () => maps.trainings.get("w1");
const used = () => (planProgress(maps.clients.get("c1").plan, [...maps.trainings.values()]) || {}).used;
const tap = () => { more.fire("click", { detail: 1, stopPropagation() {} }); return bg.hidden === false ? pop.children.map((r) => (/\bmsep\b/.test(r.className) ? "—" : (/\bdanger\b/.test(r.className) ? "red " : /\bbrand\b/.test(r.className) ? "purple " : "") + (r.children.at(-1) || {}).textContent)) : []; };
const pick = (label) => { const row = pop.children.find((r) => /\bwopt\b/.test(r.className) && (r.children.at(-1) || {}).textContent === label); if (!row) return false; row.fire("click", { detail: 1, stopPropagation() {}, preventDefault() {} }); return true; };
const sheetNow = () => ({ up: sheet.hidden === false, title: $("skTitle").textContent, lead: $("skLead").hidden, late: $("skLate").hidden ? null : $("skLate").textContent, go: go.textContent });
const pageNow = () => ({ line: $("skippedLine").hidden ? null : $("skippedText").textContent, undo: !unskip.hidden, pill: $("bx").hidden ? null : String($("bxText").innerHTML).replace(/<[^>]*>/g, "") });
const out = {};

// the menu, as drawn: his Coach view, his Client view, the client's app
setup(); out.menuCoach = tap(); bg.hidden = true;
setup({ preview: true }); out.menuPreview = tap(); bg.hidden = true;
setup({ client: true }); out.menuClient = tap(); bg.hidden = true;

// Late cancel from his Coach view: the sheet, a reason, the tap, the page, the count; Undo
setup(); out.usedBefore = used(); tap(); out.picked = pick("Late cancel"); await wait(10); out.sheet = sheetNow();
reasons.fire("click", { target: { closest: () => sick }, detail: 0 });
await wait(400); go.fire("click", { detail: 1, stopPropagation() {}, preventDefault() {} });
out.closed = sheetNow();
{ const t = T(); out.stored = { skipped: !!t.skippedAt, late: lateCancelled(t), reason: t.skipReason || null, missed: t.missed, marked: [...(maps.trainerState.get("w1") || [])].sort(), saving: maps.dirty.has("trainings/w1") }; out.mark = !!t.skippedAt && t.lateCancel === t.skippedAt; }
out.usedAfter = used(); out.page = pageNow();
out.next = sessionNo(maps.clients.get("c1").plan, [...maps.trainings.values()], maps.trainings.get("w2"));
out.menuAfter = tap(); bg.hidden = true;
{ const keepT = JSON.parse(JSON.stringify(T())); out.keepT = keepT;
  setup({ preview: true }, keepT); out.pagePreview = pageNow();
  setup({ client: true }, keepT); out.pageClient = pageNow();
  setup({}, keepT); unskip.fire("click", {}); const t = T(); out.undo = { skipped: !!t.skippedAt, late: "lateCancel" in t, reason: t.skipReason || null, used: used(), line: pageNow().line }; }

// Cancel leaves the workout as it was and the sheet's words as Skip's
setup(); tap(); pick("Late cancel"); await wait(400); keep.fire("click", { detail: 0 }); out.cancel = { sheet: sheetNow(), skipped: !!T().skippedAt, used: used() };

// a missed workout: overdue in its first week (no skip yet), and one filed as missed after a week
setup({}, { date: day(-3) }); out.menuOverdue = tap(); bg.hidden = true; tap(); pick("Late cancel"); await wait(10); out.sheetOverdue = sheetNow().late;
await wait(400); go.fire("click", { detail: 1, stopPropagation() {}, preventDefault() {} }); out.overdue = { skipped: !!T().skippedAt, missed: T().missed, late: lateCancelled(T()), used: used(), line: pageNow().line };
setup({}, { date: day(-12), skippedAt: day(-5) + "T09:00:00.000Z", missed: true }); out.usedFiledBefore = used(); out.menuFiled = tap(); bg.hidden = true;
tap(); pick("Late cancel"); await wait(10); out.sheetFiled = sheetNow().late; await wait(400); go.fire("click", { detail: 1, stopPropagation() {}, preventDefault() {} });
{ const t = T(); out.filed = { skippedAt: t.skippedAt, missed: t.missed, late: lateCancelled(t), used: used(), line: pageNow().line }; out.filedMark = t.lateCancel === day(-5) + "T09:00:00.000Z";
  const keepT = JSON.parse(JSON.stringify(t)); setup({ client: true }, keepT); out.filedClient = pageNow();
  setup({}, keepT); unskip.fire("click", {}); const u = T(); out.filedUndo = { skippedAt: u.skippedAt, missed: u.missed, late: "lateCancel" in u, used: used() }; }

// never offered: the client's own skip, a finished workout, no package, a monthly plan, a workout before the package began, a template
setup({}, { skippedAt: day(0) + "T08:00:00.000Z", missed: false }); out.menuHerSkip = tap(); bg.hidden = true;
setup({}, { completedAt: doneAt(0) }); out.menuDone = tap(); bg.hidden = true;
setup({ plan: null }); out.menuNoPlan = tap(); bg.hidden = true;
setup({ plan: { id: "m1", name: "Monthly", kind: "monthly", size: null, until: day(20) } }); out.menuMonthly = tap(); bg.hidden = true;
setup({}, { date: day(-40) }); out.menuBefore = tap(); bg.hidden = true;

console.log(JSON.stringify(out));
process.exit(0);
