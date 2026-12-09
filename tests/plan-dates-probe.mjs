// Run by plan-dates.test.js in its own process (v364, his asks of 8 Dec 2026): Starts and Ends on a client's Plan & Access page, the coach's view, in
// place of Active until and +4 weeks (plan-until-probe.mjs, v316's twenty-third to twenty-fifth check rounds, tested that box; its rounds' findings about
// the card showing the plan as it is now, and his iPad's change standing, are ported here). The page's own listeners and the real sync against
// fake-supabase, real timers: Starts and Ends are picked through the app's own functions (their menus and the day picker: v364-probe.mjs, on a real page).
{ const now = new Date(), next = new Date(now); next.setHours(24, 0, 0, 0); const left = next - now; if (left < 60000) await new Promise((r) => setTimeout(r, left + 50)); }   // as plan-until-probe did: a run that would cross local midnight waits for it first (Starts Today and the dates count from today)
const env = await import("./env.js");
const { byId, el } = env;
const L = {};                                                              // the document's listeners, with their phase
document.addEventListener = (t, fn, o) => { (L[t] ||= []).push({ fn, capture: o === true || !!(o && o.capture) }); };
document.removeEventListener = (t, fn) => { const a = L[t] || []; const i = a.findIndex((x) => x.fn === fn); if (i >= 0) a.splice(i, 1); };
const keep = (id, tag) => { const e = el(tag); const H = {}; e.H = H; e.id = id; e.addEventListener = (t, fn) => { (H[t] ||= []).push(fn); }; e.removeEventListener = (t, fn) => { const a = H[t] || []; const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); }; byId.set(id, e); return e; };   // these keep their listeners
const planSel = keep("planSel", "button");                                // the Plan pop-up (v364: the app's own menu; a pick is its change)
const phone = keep("cPhone", "input"), planCard = keep("planCard", "div"), noteSave = keep("noteSave", "button"), cNotes = keep("cNotes", "textarea");   // the card's Phone box; her page's plan card (Change Count's steps, Save); Save note on her Notes tab and its box
{ const wb = el(); wb.hidden = true; byId.set("whenBg", wb); const was = document.querySelector; document.querySelector = (sel) => (/sheet-bg|crop-view/.test(String(sel)) ? null : was(sel)); }   // no menu, sheet or photo framing up
globalThis.fetch = async () => { throw new Error("no network in this probe"); };
const { load } = await import("./load.js");
const { makeSupabase } = await import("./fake-supabase.js");
const { daysLater, fmtDate: fmtDay } = await import("../app/util.js");
const model = await import("../app/model.js");
const app = await load(); const { fns, maps } = app;
const $ = (id) => document.getElementById(id);
const cardWords = () => { const sm = $("planSmall").textContent; return sm.startsWith("Until ") ? sm : $("planBig").textContent; };   // the plan card's day: "Until Dec 25", or "Ended" / "Ends"

const T = fns.today(), A = [T, (await import("../app/util.js")).laToday()].sort()[1], LA0 = (await import("../app/util.js")).laToday(), T0 = [T, LA0].sort()[0];   /* (v365: a start made today is Los Angeles's day, LA0 (Starts > Today, rounds 1-2), the Plan pop-up's switch the earlier clock's, T0 (round 1): east of LA before its midnight both are LA's, the device's day ahead) */   // this device's day, and the app's (the later of it and the server's)
const errors = [];
const fire = (target, type, extra = {}) => { const ev = { type, target, isTrusted: true, detail: 1, ...extra, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() {}, stopImmediatePropagation() {} }; for (const fn of [...((target.H || {})[type] || [])]) { try { fn(ev); } catch (e) { errors.push(type + ": " + String((e && e.stack) || e).split("\n").slice(0, 3).join(" | ")); } } return ev; };
const TPL = model.TEMPLATES_ID, PM = { id: "pm", name: "4-week plan", kind: "monthly", inPerson: true };
const PM2 = { id: "pm2", name: "Monthly plus", kind: "monthly", inPerson: true }, PS = { id: "ps", name: "10 sessions", kind: "sessions", size: 10, inPerson: true };
const tplRec = { id: TPL, name: "Templates", kind: "templates", templatesVersion: 999, builtinsAdopted: true, packages: [PM, PM2, PS] };
const S0 = ((s) => (new Date(daysLater(s, 27) + "T12:00:00").getDay() === 0 ? daysLater(s, -1) : s))(daysLater(A, -20)), OLD = daysLater(S0, 27);   /* (R14: never a length that ends on a Sunday, where Ends has no Sunday after) */                    // her 4 weeks began 20 days ago: a week left, its last day S0 + 27
const mia = (until, startedOn = S0) => ({ id: "c1", name: "Mia Torres", email: "mia@example.com", unit: "lb", plan: { id: "pm", name: "4-week plan", kind: "monthly", startedOn, until } });
const tick = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };   // whatever save the app has queued goes out
const quiet = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const idOf = (l) => (l.payload && l.payload.id) || ((l.filters || []).find((f) => f[0] === "eq" && f[1] === "id") || [])[2];
const writes = (sb) => sb.log.filter((l) => l.table === "ft_clients" && /^(update|upsert|insert)$/.test(l.op) && idOf(l) === "c1").length;
const planOf = (rec) => (rec && rec.plan) || {};
const dates = (p) => ({ id: p.id ?? null, startedOn: p.startedOn ?? null, until: p.until ?? null, spans: p.spans ?? null });
const state = (sb) => ({ here: dates(planOf(maps.clients.get("c1"))), server: dates(planOf(sb.tables.ft_clients.get("c1").data)), touched: maps.planTouched.has("c1"), queued: maps.dirty.has("clients/c1"), writes: writes(sb),
  sel: planSel.value, selWords: $("planSelV").textContent, rows: !$("planStartRow").hidden && !$("planEndRow").hidden, start: $("planStartV").textContent, end: $("planEndV").textContent, foot: $("planDatesFoot").hidden ? "" : $("planDatesFoot").textContent, card: cardWords() });
async function open(rec = mia(OLD)) {                                      // the coach's Mac, signed in: Mia's Plan & Access open, her 4 weeks running a week more (or the record given)
  quiet(); app.reset(); fns.leaveSettings(); document.activeElement = document.body; document.visibilityState = "visible"; document.hidden = false;
  const sb = makeSupabase();
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@example.com", view: { name: "client", id: "c1" }, tab: "workouts" });
  sb.seed("ft_clients", TPL, tplRec); sb.seed("ft_clients", "c1", rec);
  await fns.syncDownNow(); await settle();
  fns.render(); fns.showClientCard(); fns.showSub("plan", "card"); sb.log.length = 0;
  return sb;
}
const choose = (id) => { planSel.value = id; fire(planSel, "change"); };   // a package picked in the Plan pop-up's menu (its pick is the change the select made)
const ipadSaves = (sb, change) => { const cur = JSON.parse(JSON.stringify(sb.tables.ft_clients.get("c1").data)); change(cur); sb.seed("ft_clients", "c1", cur); sb.log.length = 0; };   // his iPad's save of her record reached the server (stamped newer); this Mac has not read it yet
const ipadPlan = (to) => (c) => { const pk = to ? tplRec.packages.find((p) => p.id === to) : null, sw = model.planSwitch(c, pk, [], T0);   /* (the iPad a v365 device: its switch on T0) */ if (sw.planHistory) { if (sw.planHistory.length) c.planHistory = sw.planHistory; else delete c.planHistory; } if (sw.plan) c.plan = sw.plan; else delete c.plan; };
const ipadEnds = (to) => (c) => { c.plan = model.endPlan(c.plan, A, to); };   // the iPad's Ends
const ipadStarts = (day) => (c) => { c.plan = model.startPlan(c.plan, day); };   // the iPad's Starts
const out = { T, A, L: LA0, T0, S0, OLD, words: (d) => (d ? fmtDay(d) : "") };
out.days = { natural: model.lastDayOf(LA0, PM), naturalSw: model.lastDayOf(T0, PM), sunday: model.sundayAfter(OLD), later: daysLater(OLD, 9), ended: daysLater(A, -3), ipad: daysLater(OLD, 4) };
out.cards = Object.fromEntries(Object.entries(out.days).map(([k, d]) => [k, "Until " + fmtDay(d)]));

{ const sb = await open(mia(out.days.ended, daysLater(out.days.ended, -27))); const s = out.restart = { before: state(sb) };   // (1) her 4 weeks ended three days ago: Starts, Today (nothing asked: it had ended), then its save lands
  await fns.startsTo("c1", "pm", A); s.picked = state(sb); await settle(); s.saved = state(sb);
}
{ const sb = await open(); const s = out.sunday = { before: state(sb) };  // (2) her 4 weeks running: Ends, Sunday after 4 weeks, then its save lands
  fns.endsTo("c1", "pm", S0, out.days.sunday); s.picked = state(sb); await settle(); s.saved = state(sb);
  fns.endsTo("c1", "pm", S0, OLD); s.back = state(sb); await settle(); s.backSaved = state(sb);   // and After 4 weeks puts it back
}
{ const sb = await open(); const s = out.switchMonthly = {};             // (3) the Plan pop-up: another Time package (it starts today, for four weeks); then None; then a Sessions package
  choose("pm2"); s.switched = state(sb); await settle(); s.saved = state(sb);
  choose(""); s.none = state(sb); await settle();
  choose("ps"); s.sessions = state(sb); await settle();
  choose("pm"); s.back = state(sb); await settle(); s.backSaved = state(sb);
}
for (const [name, to] of [["r25_switch", "pm2"], ["r25_none", null]]) {  // (4, 5) the iPad switches her to Monthly plus (or to None); within the minute, before this Mac's next sync, he picks Ends here on her old package
  const sb = await open(); const s = out[name] = {};
  ipadSaves(sb, ipadPlan(to));
  fns.endsTo("c1", "pm", S0, out.days.later); s.picked = state(sb);
  await settle(); s.saved = state(sb);
}
{ const sb = await open(); const s = out.r25_phone = {};                  // (6) the iPad's Ends on the server; here, within the minute, he types her phone number on the card (that save takes her plan from the iPad's copy)
  ipadSaves(sb, ipadEnds(out.days.ipad));
  phone.value = "(310) 555-0142"; fire(phone, "input"); s.typed = state(sb);
  await settle(); s.saved = state(sb);
}
{ const sess = mia(OLD); sess.plan = { id: "ps", name: "10 sessions", kind: "sessions", size: 10, startedOn: daysLater(A, -10), adjust: 0 };   // (7) her page, no card open: a Sessions plan; the iPad switches her to Monthly plus; here Change Count, +1 and Save on her plan card
  const sb = await open(sess); fns.leaveSettings(); app.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); const s = out.r25_pageAdjust = { before: { name: $("planName").textContent, card: cardWords() } };
  ipadSaves(sb, ipadPlan("pm2"));
  fns.planMenuItems(maps.clients.get("c1")).find((it) => it.label === "Change Count").onPick({}); fire(planCard, "click", { target: { closest: (q) => (q === ".step" ? { id: "planPlus" } : null) } }); fire(planCard, "click", { target: { closest: (q) => (q === "#planSave" ? { id: "" } : null) } });
  await settle(); s.saved = { name: $("planName").textContent, card: cardWords(), here: planOf(maps.clients.get("c1")).id, server: planOf(sb.tables.ft_clients.get("c1").data).id };
}
{ const sb = await open(mia(out.days.ended, daysLater(out.days.ended, -27))); fns.leaveSettings(); app.set({ view: { name: "client", id: "c1" }, tab: "notes" }); fns.render();   // (8) her page: her 4 weeks ended three days ago; the iPad's Starts Today on the server; here a note saved on her Notes tab
  const s = out.r25_pageNote = { before: { kicker: $("pausedKicker").hidden ? "" : $("pausedKicker").textContent } };
  ipadSaves(sb, ipadStarts(LA0));   /* (its Starts Today: LA's day) */
  cNotes.value = "Knee felt better today"; fire(noteSave, "click");
  await settle(); s.saved = { kicker: $("pausedKicker").hidden ? "" : $("pausedKicker").textContent, here: dates(planOf(maps.clients.get("c1"))), server: dates(planOf(sb.tables.ft_clients.get("c1").data)) };
}
for (const [name, change] of [["sync_ends", ipadEnds(out.days.ipad)], ["sync_switch", ipadPlan("pm2")], ["sync_starts", ipadStarts(daysLater(A, 2))]]) {   // (9-11) Plan & Access open, nothing touched; the iPad's Ends, its switch to Monthly plus or its Starts lands by a sync
  const sb = await open(); const s = out[name] = {};
  ipadSaves(sb, change); await fns.syncDownNow(); await settle(); s.synced = state(sb);
}
{ const sb = await open(); const s = out.otherClient = {};               // (12) Mia's Plan & Access open; Omar's save from a moment before meets the iPad's switch of his plan to Monthly plus: Mia's page stays hers
  sb.seed("ft_clients", "c2", { ...mia(OLD), id: "c2", name: "Omar Reyes", email: "omar@example.com" }); await fns.syncDownNow(); await settle(); s.before = state(sb);
  { const cur = JSON.parse(JSON.stringify(sb.tables.ft_clients.get("c2").data)); ipadPlan("pm2")(cur); sb.seed("ft_clients", "c2", cur); sb.log.length = 0; }
  maps.clients.get("c2").phone = "3105550111"; fns.scheduleSave("clients", "c2"); await settle();
  s.saved = { ...state(sb), omarHere: planOf(maps.clients.get("c2")).id ?? null, omarThere: planOf(sb.tables.ft_clients.get("c2").data).id ?? null };
}
quiet();
out.errors = errors;
console.log(JSON.stringify(out));
process.exit(0);
