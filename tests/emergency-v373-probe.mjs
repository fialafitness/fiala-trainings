// Run by emergency-v373.test.js in its own process: sharing in an emergency, its own yes (v373, his pick A of 10 Dec 2026, after the picture
// Emergency-question.jpg): the first question one sentence shorter; right after Agree, the time zone's kind of question, "Share in an emergency?";
// a teen's parent or guardian answers it under the name just typed; a client who agreed before it existed is asked once at the next open (a teen's
// parent on a sheet with their name); the Settings switch; the coach's card (the answer, Stop sharing, the paper form's own switch). The stand-ins
// are consent-probe.mjs's.
import { byId, el } from "./env.js";
import { makeSupabase } from "./fake-supabase.js";
const Y = new Date().getFullYear();                                    // birthdays counted from this year, so each case keeps the age it needs on any day (the sixteenth check round: fixed dates failed every run from 1 Jan 2027)
let NOW = 10000, SEQ = 0; const Q = [];
globalThis.setTimeout = (fn, ms) => { const id = ++SEQ; Q.push({ id, at: NOW + Math.max(0, ms || 0), fn }); return id; };
globalThis.clearTimeout = (id) => { const i = Q.findIndex((q) => q.id === id); if (i >= 0) Q.splice(i, 1); };
try { performance.now = () => NOW; } catch (_) { Object.defineProperty(globalThis, "performance", { value: { now: () => NOW }, configurable: true }); }
const flush = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); };
async function advance(ms) { const end = NOW + ms; for (;;) { Q.sort((a, b) => a.at - b.at || a.id - b.id); const q = Q[0]; if (!q || q.at > end) break; Q.shift(); NOW = Math.max(NOW, q.at); q.fn(); await flush(); } NOW = end; await flush(); }
const L = {};
document.addEventListener = (t, fn, o) => { (L[t] ||= []).push({ fn, capture: o === true || !!(o && o.capture) }); };
document.removeEventListener = (t, fn) => { const a = L[t] || []; const i = a.findIndex((x) => x.fn === fn); if (i >= 0) a.splice(i, 1); };
const rejected = []; process.on("unhandledRejection", (e) => { rejected.push(String((e && e.message) || e)); });
// ---------- the stand-in elements: children with their parent, listeners, attributes, focus ----------
const MK = new WeakSet(), classesOf = (n) => new Set(String(n.className || "").split(/\s+/).filter(Boolean));
const kids = (n) => (n && n.nodes ? n.nodes.filter((c) => c && typeof c === "object") : []);
const findAll = (root, test, out = []) => { for (const c of kids(root)) { if (test(c)) out.push(c); findAll(c, test, out); } return out; };
const byClass = (root, c) => findAll(root, (n) => classesOf(n).has(c));
const byTag = (root, t) => findAll(root, (n) => String(n.tagName || "").toLowerCase() === t);
function mk(tag) {
  const e = el(tag);
  e.tagName = String(tag).toUpperCase(); e.nodes = []; e.parent = null; e.H = {}; e.attrs = {}; e.removed = false; e.inert = false; e.disabled = false; e.value = "";
  Object.defineProperty(e, "children", { get: () => kids(e), set: (v) => { e.nodes = [...v]; }, configurable: true });
  let text = ""; Object.defineProperty(e, "textContent", { get: () => text + kids(e).map((c) => c.textContent).join(""), set: (v) => { e.nodes = []; text = String(v); }, configurable: true });
  const cl = { add: (...c) => { const k = classesOf(e); for (const x of c) k.add(x); e.className = [...k].join(" "); }, remove: (...c) => { const k = classesOf(e); for (const x of c) k.delete(x); e.className = [...k].join(" "); }, toggle: (c, f) => { const on = f === undefined ? !classesOf(e).has(c) : !!f; (on ? cl.add : cl.remove)(c); return on; }, contains: (c) => classesOf(e).has(c) }; e.classList = cl;
  const st = {}; st.setProperty = (k, v) => { st[k] = v; }; st.removeProperty = (k) => { delete st[k]; }; e.style = st;
  e.appendChild = (c) => { if (c && typeof c === "object") { if (c.parent) c.parent.nodes = c.parent.nodes.filter((x) => x !== c); c.parent = e; } e.nodes.push(c); return c; };
  e.append = (...k) => { for (const c of k) e.appendChild(c); };
  e.remove = () => { e.removed = true; if (e.parent) { e.parent.nodes = e.parent.nodes.filter((x) => x !== e); e.parent = null; } };
  e.setAttribute = (k, v) => { e.attrs[k] = String(v); }; e.getAttribute = (k) => (k in e.attrs ? e.attrs[k] : null); e.removeAttribute = (k) => { delete e.attrs[k]; };
  e.addEventListener = (t, fn) => { (e.H[t] ||= []).push(fn); }; e.removeEventListener = (t, fn) => { const a = e.H[t] || []; const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); };
  e.focus = (o) => { document.activeElement = e; e.focusedWith = o || null; };
  e.closest = (sel) => null; e.querySelector = () => null; e.querySelectorAll = () => [];
  MK.add(e); return e;
}
document.createElement = mk;
const body = mk("body"); document.body = body;
const page = mk("main"); body.appendChild(page);
const fire = (e, type, extra = {}) => {                                     // the target and up through its parents, then the document's own
  const ev = { type, target: e, detail: 1, isTrusted: true, key: "", ...extra, stopped: false, defaultPrevented: false, stopPropagation() { this.stopped = true; }, stopImmediatePropagation() { this.stopped = true; }, preventDefault() { this.defaultPrevented = true; } };
  for (const l of [...(L[type] || [])].filter((x) => x.capture)) l.fn(ev);
  for (let n = e; n && MK.has(n) && !ev.stopped; n = n.parent) { ev.currentTarget = n; for (const fn of [...((n.H || {})[type] || [])]) fn(ev); }
  if (!ev.stopped) for (const l of [...(L[type] || [])].filter((x) => !x.capture)) l.fn(ev);
  return ev;
};
const reg = (id, tag = "button") => { const e = mk(tag); e.id = id; byId.set(id, e); return e; };   // the parts the coach's card and Settings wire at import: stand-ins with listeners
for (const id of ["cardPaper", "cardHealthDel", "cardZoneStop", "cardMinor", "meZoneSw", "meHealthSw", "askYes", "askNo", "meShareSw", "cardSharePaper", "cardShareStop"]) reg(id);
for (const id of ["askTitle", "askText", "status", "cardHealthNote", "cardPaperLabel", "cardShareVal", "cardShareFoot"]) reg(id, "p");
for (const id of ["meShareRow", "cardShareList", "cardShareStopRow", "cardSharePaperRow"]) reg(id, "li");
reg("whenBg", "div").hidden = true;   // the day picker's dim: closed (a stand-in left open would hold every question back)
const askSheet = reg("askSheet", "div"), askBox = reg("askBox", "div"); reg("askInput", "input"); askSheet.appendChild(askBox); askSheet.firstElementChild = askBox; askSheet.hidden = true; body.appendChild(askSheet);
const app = (await import("../app/main.js")).internals();
const { fns, maps } = app;
const sheet = () => byClass(body, "hq-ask")[0] || null;
const answers = (s) => byTag(byClass(s, "hq-btns")[0] || s, "button");   // Don't Allow | Agree (the close cross sits apart, at the sheet's top)
const seen = () => { const s = sheet(); if (!s) return null; const ps = byClass(s, "hq-p").map((p) => p.textContent), btn = answers(s), a = byTag(s, "a")[0], inp = byTag(s, "input")[0], x = byClass(s, "hq-x")[0];
  return { title: byClass(s, "hq-title")[0].textContent, sub: (byClass(s, "hq-sub")[0] || {}).textContent || "", paras: ps, kinds: byTag(s, "li").map((li) => li.textContent), link: a ? [a.getAttribute("href") || a.href, a.textContent] : null,
    buttons: btn.map((b) => b.textContent), yesOff: btn[1] ? !!btn[1].disabled : null, x: x ? x.getAttribute("aria-label") : null, field: inp ? inp.placeholder : null, still: classesOf(s).has("hq-still"), role: byClass(s, "hq-sheet")[0].getAttribute("role"), pageInert: page.inert, focus: document.activeElement === byClass(s, "hq-sheet")[0] ? "sheet" : document.activeElement && document.activeElement.tagName }; };
const tap = (i) => fire(answers(sheet())[i], "click");

const alertEl = () => byClass(body, "pa-ask")[0] || null;
const alertSeen = () => { const a = alertEl(); if (!a) return null; return { title: byClass(a, "pa-title")[0].textContent, text: byClass(a, "pa-text").map((p) => p.textContent), buttons: byTag(byClass(a, "pa-btns")[0], "button").map((b) => b.textContent) }; };
const tapAlert = (i) => fire(byTag(byClass(alertEl(), "pa-btns")[0], "button")[i], "click");
const pend = (k) => { const m = maps.pendingChoices.get("c1"); const a = m && m.get(k); return a ? { answer: a.answer, parent: a.parent } : null; };
function seed(rec) {
  for (const s of [...byClass(body, "hq-ask"), ...byClass(body, "pa-ask")]) s.remove(); fire(body, "keydown", { key: "Escape" });
  app.reset(); fns.resetAsked(); maps.pendingChoices.clear(); maps.pendingProfile.clear();
  app.set({ signedIn: true, clientMode: true, myClientId: "c1", sessionEmail: "jane@x.com", view: { name: "client", id: "c1" } });
  maps.clients.set("c1", { id: "c1", name: "Jane Moreno", email: "jane@x.com", unit: "lb", ...rec }); page.inert = false;
  document.activeElement = body;   // a removed field holds no focus (in a browser the page's focus goes back to the body)
}
const AGREED = { state: "agreed", at: "2026-11-18T08:00:00.000Z", by: "client" };
const out = { year: Y };
{ seed({}); fns.askHealth(); await flush(); out.first = seen();   // the first question: the emergency sentence moved out
  await advance(400); tap(1); await flush();                         // Agree
  out.afterAgree = { sheet: !!sheet(), alert: alertSeen(), health: pend("health"), share: pend("share") };
  tapAlert(1); await flush(); out.early = pend("share");           // a double tap's second (within 350 ms) answers nothing
  await advance(400); tapAlert(1); await flush(); out.allowed = { alert: !!alertEl(), share: pend("share"), state: maps.clients.get("c1").choices.share.state, inert: page.inert };
}
{ seed({}); fns.askHealth(); await flush(); await advance(400); tap(1); await flush(); await advance(400); tapAlert(0); await flush();
  out.denied = { share: pend("share"), health: pend("health") };
}
{ seed({}); fns.askHealth(); await flush(); await advance(400); tap(1); await flush(); await advance(400); fire(body, "keydown", { key: "Escape" }); await flush();
  out.later = { alert: !!alertEl(), share: pend("share"), health: pend("health") };   // put off: nothing recorded, asked again at the next open
}
{ seed({ birthday: (Y - 15) + "-05-01" }); fns.askHealth(); await flush(); await advance(400); tap(1); await flush();   // a teen: Agree, then the parent's page
  out.parentPage = seen();
  const inp = byTag(sheet(), "input")[0]; inp.value = "Sam Rivera"; fire(inp, "input"); await advance(400); tap(1); await flush();
  out.teenAlert = alertSeen(); await advance(400); tapAlert(1); await flush();
  out.teen = { share: pend("share"), health: pend("health"), parent: (maps.clients.get("c1").choices.share.parent || {}).name || null };
}
const qs0 = document.querySelector; document.querySelector = () => null;   // no menu, framing or sheet up (env.js answers every selector with a stand-in, which reads as one held open)
{ // the next open: a client who agreed before it existed is asked it once (the time zone answered already)
  seed({ choices: { zone: { state: "deny", at: "2026-11-18T08:00:00.000Z", by: "client" }, health: AGREED } }); app.set({ sb: makeSupabase() });
  fns.maybeAsk(); await advance(1000); await flush(); out.nextOpen = alertSeen();
  await advance(400); tapAlert(1); await flush(); out.nextOpenAnswer = pend("share");
  fns.maybeAsk(); await advance(1000); await flush(); out.askedTwice = !!alertEl();   // once: not again in the same session
}
{ seed({ choices: { zone: { state: "deny", at: "2026-11-18T08:00:00.000Z", by: "client" }, health: AGREED, share: { state: "deny", at: "2026-12-10T08:00:00.000Z", by: "client" } } }); app.set({ sb: makeSupabase() });
  fns.maybeAsk(); await advance(1000); await flush(); out.answeredNotAsked = { alert: !!alertEl(), sheet: !!sheet() };
}
{ seed({ paused: true, choices: { zone: { state: "deny", at: "2026-11-18T08:00:00.000Z", by: "client" }, health: AGREED } }); app.set({ sb: makeSupabase() });
  fns.maybeAsk(); await advance(1000); await flush(); out.pausedNotAsked = { alert: !!alertEl(), sheet: !!sheet() };
}
{ seed({ sex: "female", choices: { zone: { state: "deny", at: "2026-11-18T08:00:00.000Z", by: "client" }, health: { state: "legacy", at: "2026-11-18T08:00:00.000Z" } } }); app.set({ sb: makeSupabase() });
  fns.maybeAsk(); await advance(1000); await flush(); out.legacyFirst = { alert: !!alertEl(), sheet: seen() && seen().title };   // details saved before v316: "Keep your health details?" comes first
}
{ // a teen who agreed with a parent before it existed: at the next open a parent or guardian answers, typing their name
  seed({ birthday: (Y - 15) + "-05-01", choices: { zone: { state: "deny", at: "2026-11-18T08:00:00.000Z", by: "client" }, health: { ...AGREED, parent: { name: "Sam Rivera", at: "2026-11-18T08:00:00.000Z" } } } }); app.set({ sb: makeSupabase() });
  fns.maybeAsk(); await advance(1000); await flush(); out.teenNext = seen(); out.teenNextAlert = alertSeen();
  const inp = sheet() && byTag(sheet(), "input")[0]; if (inp) { await advance(400); inp.value = "Ana Rivera"; fire(inp, "input"); tap(1); await flush(); }
  out.teenNextAnswer = { share: pend("share"), parent: ((maps.clients.get("c1").choices.share || {}).parent || {}).name || null };
}
document.querySelector = qs0;
{ // the Settings switch
  seed({ choices: { health: AGREED } }); fns.paintChoices(); out.swShown = { hidden: byId.get("meShareRow").hidden, on: byId.get("meShareSw").getAttribute("aria-checked") };
  await advance(1000); fire(byId.get("meShareSw"), "click"); await flush(); out.swOn = { share: pend("share"), on: byId.get("meShareSw").getAttribute("aria-checked") };
  await advance(1000); fire(byId.get("meShareSw"), "click"); await flush(); out.swOff = { share: pend("share"), on: byId.get("meShareSw").getAttribute("aria-checked") };
  seed({ choices: { health: { state: "declined", at: "2026-11-18T08:00:00.000Z", by: "client" } } }); fns.paintChoices(); out.swHiddenDeclined = byId.get("meShareRow").hidden;
  seed({ choices: { health: { state: "legacy", at: "2026-11-18T08:00:00.000Z" } }, sex: "female" }); fns.paintChoices(); out.swHiddenLegacy = byId.get("meShareRow").hidden;
}
{ // the coach's card: the answer, Stop sharing, the paper form's own switch
  app.reset(); const sb = makeSupabase(), calls = [];
  const app2 = { id: "c1", name: "Jane Moreno", email: "jane@x.com", unit: "lb", sex: "female", choices: { health: AGREED, share: { state: "allow", at: "2026-11-30T18:00:00.000Z", by: "client" } } };
  sb.seed("ft_clients", "c1", JSON.parse(JSON.stringify(app2)));
  sb.rpcs.coach_withdraw = async (a) => { calls.push("withdraw:" + a.p_kind); const d = sb.tables.ft_clients.get("c1").data; d.choices.share = { state: "deny", at: "2026-12-10T20:00:00.000Z", by: "coach" }; return JSON.parse(JSON.stringify({ choices: d.choices, minor: d.minor, minorUntil: d.minorUntil })); };
  sb.rpcs.coach_set_share = async (a) => { calls.push("share:" + a.p_on); const d = sb.tables.ft_clients.get("c1").data; d.choices.share = { state: a.p_on ? "allow" : "deny", at: "2026-12-10T20:00:00.000Z", by: "coach", paper: true }; return JSON.parse(JSON.stringify({ choices: d.choices, minor: d.minor, minorUntil: d.minorUntil })); };
  app.set({ sb, signedIn: true, clientMode: false, myClientId: null, sessionEmail: "coach@x.com", view: { name: "client", id: "c1" }, backend: fns.cloudBackend });
  maps.clients.set("c1", JSON.parse(JSON.stringify(app2)));
  fns.paintShare(maps.clients.get("c1"));
  out.cardApp = { list: !byId.get("cardShareList").hidden, val: byId.get("cardShareVal").textContent, stop: !byId.get("cardShareStopRow").hidden, foot: byId.get("cardShareFoot").textContent, paperRow: !byId.get("cardSharePaperRow").hidden };
  await advance(400); fire(byId.get("cardShareStop"), "click"); await flush(); out.askedStop = { title: byId.get("askTitle").textContent, yes: byId.get("askYes").textContent };
  await advance(400); fire(byId.get("askYes"), "click"); await flush(); await flush(); await advance(400);
  fns.paintShare(maps.clients.get("c1")); out.stopped = { calls: calls.slice(), val: byId.get("cardShareVal").textContent, foot: byId.get("cardShareFoot").textContent, stop: !byId.get("cardShareStopRow").hidden };
  const paper = { id: "c1", name: "Jane Moreno", email: "jane@x.com", unit: "lb", sex: "female", choices: { health: { state: "paper", at: "2026-12-02T18:00:00.000Z", by: "coach" } } };
  sb.seed("ft_clients", "c1", JSON.parse(JSON.stringify(paper))); maps.clients.set("c1", JSON.parse(JSON.stringify(paper)));
  fns.paintShare(maps.clients.get("c1"));
  out.cardPaper = { list: !byId.get("cardShareList").hidden, paperRow: !byId.get("cardSharePaperRow").hidden, on: byId.get("cardSharePaper").getAttribute("aria-checked"), note: byId.get("cardHealthNote").textContent };
  fire(byId.get("cardSharePaper"), "click"); await flush(); await flush(); await advance(400);
  fns.paintShare(maps.clients.get("c1")); out.paperOn = { calls: calls.slice(), on: byId.get("cardSharePaper").getAttribute("aria-checked"), state: maps.clients.get("c1").choices.share.state, stop: !byId.get("cardShareStopRow").hidden };
}
{ // (check round 1, B-1) a teen: the parent's Don't Allow is the parent's
  seed({ birthday: (Y - 15) + "-05-01" }); fns.askHealth(); await flush(); await advance(400); tap(1); await flush();
  const inp = byTag(sheet(), "input")[0]; inp.value = "Sam Rivera"; fire(inp, "input"); await advance(400); tap(1); await flush(); await advance(400); tapAlert(0); await flush();
  { const m = maps.pendingChoices.get("c1"), a = m && m.get("share"); out.parentNo = a ? { answer: a.answer, by: a.by } : null; }
}
{ // (check round 1, A-2) a paper client's own answer in the app shows on the card, never the form's switch
  app.reset(); fns.resetAsked(); app.set({ signedIn: true, clientMode: false, sessionEmail: "coach@x.com", view: { name: "client", id: "c1" } });
  maps.clients.set("c1", { id: "c1", name: "Jane Moreno", email: "jane@x.com", unit: "lb", choices: { health: { state: "paper", at: "2026-12-02T18:00:00.000Z", by: "coach" }, share: { state: "deny", at: "2026-12-05T18:00:00.000Z", by: "client" } } });
  fns.paintShare(maps.clients.get("c1"));
  out.paperOwn = { list: !byId.get("cardShareList").hidden, paperRow: !byId.get("cardSharePaperRow").hidden, val: byId.get("cardShareVal").textContent };
}
{ // (check round 1, A-8; check round 2, E-6) an Allow the server refused for a parent: the question comes back once a sync begun after the refusal has landed, the parent's
  seed({ choices: { zone: { state: "deny", at: "2026-11-18T08:00:00.000Z", by: "client" }, health: AGREED } }); const sb = makeSupabase();
  sb.rpcs.client_set_choice = async (x) => { if (x.p_kind === "share" && x.p_answer === "allow") { const e = new Error("parent needed"); e.code = "P0001"; throw e; } return "ok"; };   // as the server answers when it knows she is under 18
  const srv = JSON.parse(JSON.stringify(maps.clients.get("c1"))); srv.minor = true;   // the server knows she is under 18 (the coach's Under 18): the phone not yet
  sb.rpcs.client_my_data = () => new Promise((r) => setTimeout(() => r({ clients: [{ id: "c1", data: JSON.parse(JSON.stringify(srv)), updated_at: "2026-12-01T18:00:00Z" }], trainings: [] }), 4000));   // a slow read: 4 s
  app.set({ sb, backend: fns.clientBackend }); document.querySelector = () => null;
  fns.maybeAsk(); await advance(1000); await flush(); await advance(400); tapAlert(1); await flush();   // Allow (the phone did not know she is under 18)
  await advance(2500); await flush(); out.againEarly = alertSeen() || seen();   // while that read is out: nothing yet (the adult's question came back here, and its Allow was refused again)
  for (let k = 0; k < 8; k++) { await advance(1000); await flush(); }
  out.askedAgain = alertSeen() || seen(); document.querySelector = qs0;   // the parent's page first (she agreed alone): the health details, then sharing
}
out.rejected = rejected;
console.log(JSON.stringify(out));
process.exit(0);
