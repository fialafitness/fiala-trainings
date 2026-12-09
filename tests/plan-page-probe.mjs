// Run by plan-page.test.js in its own process (v335, the check round): do the Plan & Access page's controls repaint when it is the page up? (v364: Ends,
// where Active until and +4 weeks were.)
const W = "./";
const env = await import(W + "env.js");
const { byId, el } = env;
const keep = (id, tag) => { const e = el(tag); const H = {}; e.H = H; e.id = id; e.addEventListener = (t, fn) => { (H[t] ||= []).push(fn); }; byId.set(id, e); return e; };
const seg = keep("accessSeg", "div");
const mk = (v) => { const b = el("button"); b.dataset = { access: v }; b.closest = () => b; return b; };
const bA = mk("active"), bP = mk("paused"); seg.querySelectorAll = () => [bA, bP];
const sel = keep("planSel", "button");
globalThis.fetch = async () => { throw new Error("no network"); };
const { load } = await import(W + "load.js");
const model = await import("../app/model.js");
const { daysLater } = await import("../app/util.js");
const app = await load(); const { fns, maps } = app;
app.reset(); fns.leaveSettings();
const T = fns.today(), TPL = model.TEMPLATES_ID;
maps.clients.set(TPL, { id: TPL, name: "Templates", kind: "templates", templatesVersion: 999, builtinsAdopted: true, packages: [{ id: "pm", name: "4-week plan", kind: "monthly" }] });
maps.clients.set("c1", { id: "c1", name: "Mia Torres", email: "mia@example.com", plan: { id: "pm", name: "4-week plan", kind: "monthly", startedOn: daysLater(T, -21), until: daysLater(T, 7) } });
app.set({ signedIn: true, clientMode: false, backend: fns.localBackend, view: { name: "client", id: "c1" }, tab: "workouts" });
fns.render(); fns.showClientCard();
const out = {};
const words = (iso) => { if (iso === T) return "Today"; if (iso === daysLater(T, 1)) return "Tomorrow"; if (iso === daysLater(T, -1)) return "Yesterday"; const d = new Date(iso + "T12:00:00"); return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) }); };   // the row's day, as Time Away's pills write it
const ends = () => ({ box: document.getElementById("planEndV").textContent, rec: words(maps.clients.get("c1").plan.until) });
out.onCard = { page: fns.settingsPage(), ...ends() };
fns.showSub("plan", "card");
out.planPage = { page: fns.settingsPage(), ...ends() };
fns.endsTo("c1", "pm", daysLater(T, -21), daysLater(T, 9));
out.afterPlus4 = ends();
fns.endsTo("c1", "pm", daysLater(T, -21), daysLater(T, 12));
out.afterPlus4Again = ends();
const onOf = () => ({ active: bA.classList.contains("on"), paused: bP.classList.contains("on") });
out.segBefore = onOf();
for (const fn of seg.H.click || []) fn({ target: bP, detail: 1 });
out.segAfterPausedTap = { ...onOf(), recPaused: !!maps.clients.get("c1").paused };
console.log(JSON.stringify(out));
process.exit(0);
