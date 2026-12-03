// Run by coaching.test.js in its own process. v335, the owner's picks (2 Dec 2026, after pictures): the Notes tab is called Coaching, with a switch at its
// top, "With <first> | Only you"; Goals shared with the client (workouts a week and goals in words, one page from the card, Coaching and the client's Settings);
// the lists as Apple's Notes, a note of his own on a page of its own, Photos' filter in the bar; the client's card as Fitness's Account. The stand-ins are card-sets-probe.mjs's.
import { byId, el } from "./env.js";
import { today } from "../app/util.js";
let NOW = 10000, SEQ = 0; const Q = [];
globalThis.setTimeout = (fn, ms) => { const id = ++SEQ; Q.push({ id, at: NOW + Math.max(0, ms || 0), fn }); return id; };
globalThis.clearTimeout = (id) => { const i = Q.findIndex((q) => q.id === id); if (i >= 0) Q.splice(i, 1); };
try { performance.now = () => NOW; } catch (_) { Object.defineProperty(globalThis, "performance", { value: { now: () => NOW }, configurable: true }); }
{ const t0 = Date.now() - NOW; Date.now = () => t0 + NOW; }
const flush = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); };
async function advance(ms) { const end = NOW + ms; for (;;) { Q.sort((a, b) => a.at - b.at || a.id - b.id); const q = Q[0]; if (!q || q.at > end) break; Q.shift(); NOW = Math.max(NOW, q.at); q.fn(); await flush(); } NOW = end; await flush(); }
const L = {};                                                              // the document's listeners, with their phase
document.addEventListener = (t, fn, o) => { (L[t] ||= []).push({ fn, capture: o === true || !!(o && o.capture) }); };
document.removeEventListener = (t, fn) => { const a = L[t] || []; const i = a.findIndex((x) => x.fn === fn); if (i >= 0) a.splice(i, 1); };
const WIN = {}, capOf = (o) => o === true || !!(o && o.capture);   // the window's listeners with their phase: a page takes one off only for the same phase
globalThis.addEventListener = (t, fn, o) => { (WIN[t] ||= []).push({ fn, capture: capOf(o) }); }; globalThis.removeEventListener = (t, fn, o) => { const a = WIN[t] || []; const i = a.findIndex((x) => x.fn === fn && x.capture === capOf(o)); if (i >= 0) a.splice(i, 1); };
const rejected = []; process.on("unhandledRejection", (e) => { rejected.push(String((e && e.message) || e)); });   // a pick that throws after its question
const VV = { height: 874, offsetTop: 0, H: {} }; VV.addEventListener = (t, fn) => { (VV.H[t] ||= []).push(fn); }; VV.removeEventListener = (t, fn) => { const a = VV.H[t] || []; const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); };
globalThis.visualViewport = VV; globalThis.innerHeight = 874; globalThis.innerWidth = 402; document.documentElement.clientWidth = 402;
globalThis.getComputedStyle = (n) => { const c = (n && n.cs) || {}; return { getPropertyValue: () => "", display: c.display || "block", paddingLeft: c.paddingLeft || "0px", paddingTop: c.paddingTop || "0px", paddingBottom: c.paddingBottom || "0px", color: "" }; };
if (typeof globalThis.CSS === "undefined") globalThis.CSS = { escape: (v) => String(v) };
const made = [], MK = new WeakSet();                                     // (the walks up stop at the stand-ins: any other look-up answers a new element, without end)
const classesOf = (n) => new Set([...String(n.className || "").split(/\s+/).filter(Boolean), ...(n.classes || [])]);
const matches = (n, sel) => {                                              // ".a.b", "tag", "tag.a", and ":not([hidden])" or one [data-x="y"] after either
  if (!n || typeof n !== "object") return false;
  let s = String(sel).trim(); if (/^\[[\w-]+\]$/.test(s)) { const k = s.slice(1, -1); return !!(n[k] === true || (n.attrs && k in n.attrs)); }   // a bare [attr] (closest("[inert]")): the property, as a page reflects it
  if (/:not\(\[hidden\]\)$/.test(s)) { if (n.hidden) return false; s = s.replace(/:not\(\[hidden\]\)$/, ""); }
  const da = /\[data-([\w-]+)="([^"]*)"\]$/.exec(s); if (da) { const k = da[1].replace(/-(\w)/g, (_, c) => c.toUpperCase()); if (!n.dataset || String(n.dataset[k]) !== da[2]) return false; s = s.slice(0, da.index); }   // followRow finds a row by its id
  const m = /^([a-z]*)((?:\.[\w-]+)*)$/i.exec(s); if (!m || (!m[1] && !m[2])) return false;
  if (m[1] && String(n.tagName || "").toLowerCase() !== m[1].toLowerCase()) return false;
  const have = classesOf(n); return m[2].split(".").filter(Boolean).every((c) => have.has(c));
};
const anyOf = (n, sel) => String(sel).split(",").some((s) => matches(n, s));
const kidsOf = (n) => [...(n.children || []), ...Object.values((n && n.qs) || {})].filter((c, i, a) => a.indexOf(c) === i);
const find = (root, sel) => { for (const c of kidsOf(root)) { if (anyOf(c, sel)) return c; const d = c && typeof c === "object" ? find(c, sel) : null; if (d) return d; } return null; };
const findAll = (root, sel, out = []) => { for (const c of kidsOf(root)) { if (anyOf(c, sel)) out.push(c); if (c && typeof c === "object") findAll(c, sel, out); } return out; };
const PART_TAG = (sel) => (/(^|\s)\.(name|label|reps|rest|tempo|w|rp|vid-url|note-field)$/.test(sel) ? "input" : /(btn|-pop|addname|vid-edit|vid-save|vid-remove|vid-cancel|fold-btn)$/.test(sel) ? "button" : "div");
function mk(tag) {
  const e = el(tag);
  e.nodes = []; e.parent = null; e.H = {}; e.attrs = {}; e.qs = {}; e.html = ""; e.removed = false; e.inert = false; e.cs = null; e.rect = null; e.chips = null;   // (env.js answers any unset name with a stub)
  const isText = (c) => !!c && typeof c === "object" && c.nodeType === 3;   // a page keeps written text as a node among the children, in order: what comes before or after the words can be told
  Object.defineProperty(e, "children", { get: () => e.nodes.filter((c) => !isText(c)), set: (v) => { e.nodes = [...v]; }, configurable: true });   // the elements alone, as a page's children are
  Object.defineProperty(e, "lastElementChild", { get: () => { const k = e.children; return k[k.length - 1] || null; }, configurable: true });
  Object.defineProperty(e, "textContent", { get: () => e.nodes.map((c) => (c && typeof c === "object" ? String(c.textContent || "") : "")).join(""), set: (v) => { for (const c of e.nodes) if (c && typeof c === "object") c.parent = null; e.nodes = v === "" || v == null ? [] : [{ nodeType: 3, textContent: String(v), parent: e }]; }, configurable: true });
  const cl = { add: (...c) => { const k = classesOf(e); for (const x of c) k.add(x); e.className = [...k].join(" "); e.classes = new Set(); }, remove: (...c) => { const k = classesOf(e); for (const x of c) k.delete(x); e.className = [...k].join(" "); e.classes = new Set(); },
    toggle: (c, f) => { const on = f === undefined ? !classesOf(e).has(c) : !!f; (on ? cl.add : cl.remove)(c); return on; }, contains: (c) => classesOf(e).has(c) }; e.classList = cl;   // one list of classes, as a page has (its className and its classList the same)
  const st = {}; st.setProperty = (k, v) => { st[k] = v; }; st.removeProperty = (k) => { delete st[k]; }; st.getPropertyValue = (k) => st[k] || ""; e.style = st;
  const adopt = (c) => { if (c && typeof c === "object") { if (c.parent && c.parent !== e) c.parent.nodes = c.parent.nodes.filter((x) => x !== c); c.parent = e; } return c; };
  e.replaceChildren = (...k) => { for (const c of e.nodes) if (c && typeof c === "object") c.parent = null; e.nodes = []; for (const c of k) { adopt(c); e.nodes.push(c); } };
  e.appendChild = (c) => { if (c && c.parent === e) e.nodes = e.nodes.filter((x) => x !== c); adopt(c); e.nodes.push(c); return c; };
  e.append = (...k) => { for (const c of k) e.appendChild(c); };
  e.prepend = (...k) => { for (const c of [...k].reverse()) { if (c && c.parent === e) e.nodes = e.nodes.filter((x) => x !== c); adopt(c); e.nodes.unshift(c); } };
  e.after = (...k) => { const p = e.parent; if (!p) return; let i = p.nodes.indexOf(e); for (const c of k) { if (c && typeof c === "object") { if (c.parent) c.parent.nodes = c.parent.nodes.filter((x) => x !== c); c.parent = p; } i = p.nodes.indexOf(e) + (k.indexOf(c)) + 1; p.nodes.splice(i, 0, c); } };
  e.remove = () => { e.removed = true; if (e.parent) { e.parent.nodes = e.parent.nodes.filter((x) => x !== e); e.parent = null; } };
  e.contains = (x) => { for (let n = x; n && MK.has(n); n = n.parent) if (n === e) return true; return false; };
  e.setAttribute = (k, v) => { e.attrs[k] = String(v); }; e.getAttribute = (k) => (k in e.attrs ? e.attrs[k] : null); e.removeAttribute = (k) => { delete e.attrs[k]; }; e.hasAttribute = (k) => k in e.attrs;
  e.addEventListener = (t, fn) => { (e.H[t] ||= []).push(fn); }; e.removeEventListener = (t, fn) => { const a = e.H[t] || []; const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); };
  e.focus = (o) => { document.activeElement = e; e.focusedWith = o || null; }; e.blur = () => { if (document.activeElement === e) { document.activeElement = document.body; if ((e.H.blur || []).length) fire(e, "blur", { relatedTarget: null }); } };   // a page tells the field it let go
  e.insertAdjacentHTML = (pos, h) => { e.html = /^(afterbegin|beforebegin)$/.test(pos) ? h + e.html : e.html + h; const m = /^<(\w+)[^>]*\bclass="([^"]+)"/.exec(h); if (m) { const c = mk(m[1]); c.className = m[2]; if (/^(afterbegin)$/.test(pos)) e.prepend(c); else e.appendChild(c); } };   // the icon it holds, as an element of its own
  e.closest = (sel) => { if (sel === ".chip") { const c = mk("div"); c.innerHTML = "chip"; return c; } for (let n = e; n && MK.has(n); n = n.parent) if (anyOf(n, sel)) return n; return null; };
  e.querySelector = (sel) => {                                             // the markup the app wrote into it: each part by its selector, the same part each time
    const f = find(e, sel); if (f) return f; if (!e.innerHTML) return null;
    const nh = /:not\(\[hidden\]\)$/.test(sel), base = sel.replace(/:not\(\[hidden\]\)$/, "");
    let p = e.qs[base]; if (!p) { p = mk(PART_TAG(base)); p.className = base.split(/\s+/).pop().split(".").filter(Boolean).join(" "); p.parent = e; e.nodes.push(p); e.qs[base] = p; }   // (a part is one of its children, so what goes after it lands beside it)
    return nh && p.hidden ? null : p;
  };
  e.querySelectorAll = (sel) => { if (sel === ".specs .chip") { e.chips = e.chips || [0, 1].map(() => { const c = mk("div"); c.className = "chip"; c.innerHTML = "chip"; c.parent = e; e.nodes.push(c); return c; }); return e.chips; } return findAll(e, sel); };   // (the chips the row asked for, kept: its reps chip is looked at again)
  e.getBoundingClientRect = () => e.rect || { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 };
  Object.defineProperty(e, "offsetTop", { get: () => (e.parent ? 12 + e.parent.children.indexOf(e) * 42 : 0), configurable: true }); e.offsetHeight = 42; e.scrollTop = 0;   // a menu's rows laid out as Apple's: 42 a row under 12 of padding
  MK.add(e); made.push(e); return e;
}
document.createElement = mk;
const fire = (e, type, extra = {}) => {                                     // capture on the document, then the target and up through its parents, then the document's own
  const ev = { type, target: e, detail: 1, clientX: 0, clientY: 0, button: 0, isPrimary: true, ...extra, stopped: false, defaultPrevented: false, stopPropagation() { this.stopped = true; }, preventDefault() { this.defaultPrevented = true; }, composedPath() { const path = []; for (let n = e; n && MK.has(n); n = n.parent) path.push(n); return path; } };
  for (const l of [...(L[type] || [])].filter((x) => x.capture)) l.fn(ev);
  for (let n = e; n && MK.has(n) && !ev.stopped; n = n.parent) { ev.currentTarget = n; for (const fn of [...((n.H || {})[type] || [])]) fn(ev); }
  if (!ev.stopped) for (const l of [...(L[type] || [])].filter((x) => !x.capture)) l.fn(ev);
  return ev;
};
const QSA = []; { const was = document.querySelectorAll; document.querySelectorAll = (sel) => { QSA.push(sel); return was ? was.call(document, sel) : []; }; }
const recorder = (id, extra = {}) => { const e = mk("div"); e.id = id; Object.assign(e, extra); byId.set(id, e); return e; };
for (const id of ["whenPop", "ctxDim", "altTitle", "altLead", "altDone", "status", "dpTitle", "addExBtn"]) recorder(id);
const whenBg = recorder("whenBg", { hidden: true }), rowsEl = recorder("rows");
const altSheet = recorder("altSheet", { hidden: true }), altBox = recorder("altBox"), altRows = recorder("altRows");
altSheet.appendChild(altBox); altBox.appendChild(byId.get("altTitle")); altBox.appendChild(byId.get("altLead")); altBox.appendChild(altRows); altBox.appendChild(byId.get("altDone"));
altSheet.firstElementChild = altBox;
whenBg.appendChild(byId.get("whenPop"));
rowsEl.querySelector = (sel) => { const m = /^\.row\[data-id="([^"]+)"\](?:\s+(\S.*))?$/.exec(sel); if (m) { const row = made.filter((x) => classesOf(x).has("row") && x.dataset && x.dataset.id === m[1] && !x.removed).pop() || null; return row && m[2] ? row.querySelector(m[2]) : row; } return find(rowsEl, sel); };   // a row by its id, whatever else its classes say ("row fewer"), and a part of it
const main = recorder("mainEl"), header = recorder("headerEl");
document.body.children = [main, header, whenBg, altSheet];

document.contains = (x) => !!x && MK.has(x) && !x.removed;   // (the count the list hangs from is on the page: focus comes back to it)
const askSheet = recorder("askSheet", { hidden: true }), askBox = recorder("askBox");   // the question sheet, as the markup holds it
for (const id of ["askTitle", "askText", "askYes", "askNo", "askInput"]) recorder(id);
askSheet.appendChild(askBox); askBox.append(byId.get("askTitle"), byId.get("askText"), byId.get("askInput"), byId.get("askYes"), byId.get("askNo")); askSheet.firstElementChild = askBox;
document.body.children = [main, header, whenBg, altSheet, askSheet];


for (const id of ["coachSeg", "coachWith", "coachOwn", "coachWithText", "coachWithDot", "coachEmpty", "coachCount", "notesWrap", "noteList", "cNotes", "noteSave", "noteDel", "noteDelRow", "noteDate", "addBtn", "coachFilter", "back", "backLabel",
  "vClientCard", "vPersonal", "vUnits", "vPlanAccess", "vPrivacy", "vGoals", "vNote", "vSettings", "cardName", "cardEmailLine", "cardGoalsVal", "cardUnitsVal", "cardPlanVal", "cardHealthLine", "cardHealthNote", "privacyIntro", "accessFoot",
  "cardPersonal", "cardUnits", "cardPlanAccess", "cardPrivacy", "cardGoals", "meGoals", "meGoalsVal", "goalsIntro", "goalsWeek", "goalsWeekVal", "goalsText",
  "goalX", "goalIntro", "goalMinus", "goalPlus", "goalNum", "goalUnit", "goalSet", "goalOff", "pgWeekN", "pgWeekUnit", "pgAvg", "pgWeek", "notesBadge"]) recorder(id);
const goalSheet = recorder("goalSheet", { hidden: true });
byId.get("coachSeg").append(byId.get("coachWith"), byId.get("coachOwn")); byId.get("coachWith").dataset.side = "with"; byId.get("coachOwn").dataset.side = "own";
goalSheet.append(...["goalX", "goalIntro", "goalMinus", "goalNum", "goalPlus", "goalUnit", "goalSet", "goalOff"].map((x) => byId.get(x)));
for (const x of ["goalMinus", "goalPlus", "coachWith", "coachOwn", "coachFilter", "noteSave", "noteDel", "addBtn"]) byId.get(x).tagName = "BUTTON";
byId.get("cNotes").tagName = "TEXTAREA"; byId.get("goalsText").tagName = "TEXTAREA";
{ const on = mk("span"); on.className = "filter-on"; byId.get("coachFilter").appendChild(on); }
document.body.children = [main, header, whenBg, altSheet, askSheet, goalSheet];
const app = (await import("../app/main.js")).internals();
const { fns, maps } = app;
const NOTES = () => ({ log: [{ id: "n1", at: new Date(Date.now() - 3 * 86400000).toISOString(), text: "Knee feels better. Full depth on goblet squats, no pain." }, { id: "n2", at: new Date(Date.now() - 20 * 86400000).toISOString(), text: "Left knee sore on deep lunges" }] });
const ROW = (extra = {}) => ({ id: "r1", label: "1", name: "Back squat", sets: 4, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], unit: "lb", ...extra });
function seed({ client = false, tab = "notes", c = {}, done = 0 } = {}) {
  fire(document.body, "keydown", { key: "Escape" });
  app.reset(); fns.setPreview(false); made.length = 0;
  app.set({ signedIn: true, clientMode: client, myClientId: client ? "c1" : null, tab, templateDraft: null });
  maps.clients.set("c1", { id: "c1", name: "Alex Moreno", email: "alex@example.com", unit: "lb", notes: NOTES(), ...c });
  maps.trainings.set("w1", { id: "w1", clientId: "c1", title: "Legs", date: today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [ROW({ clientNote: "Felt my lower back round.", clientNoteBy: "client", clientNoteAt: new Date().toISOString() })] });
  for (let k = 0; k < done; k++) maps.trainings.set("d" + k, { id: "d" + k, clientId: "c1", title: "Done " + k, date: today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: new Date().toISOString(), skippedAt: null, rows: [ROW({ id: "x" + k, setsDone: 4, done: true })] });
  goalSheet.hidden = true; maps.dirty.clear(); document.activeElement = null; byId.get("cNotes").value = ""; byId.get("goalsText").value = "";
  app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render();
}
const tap = async (b, ev = {}) => { if (!b) return "no button"; NOW += 400; fire(b, "click", { detail: 1, ...ev }); await advance(50); return true; };
const $ = (x) => byId.get(x);
const txt = (n) => (n ? String(n.textContent || "") : null);
const heads = () => findAll($("noteList"), ".co-head").map((h) => h.children.length ? String(h.nodes.filter((x) => x && x.nodeType === 3).map((x) => x.textContent).join("")) : txt(h));
const rows = () => findAll($("noteList"), ".co-row").map((b) => [txt(find(b, ".co-t")), txt(find(b, ".co-l")), txt(find(b, ".co-by"))].filter((x) => x != null).join(" | "));
const goalsRows = () => findAll($("noteList"), ".co-goals").flatMap((ul) => ul.children.map((li) => li.children[0].children.map((x) => txt(x)).join(" = ")));
const pageUp = () => ["vClientCard", "vPersonal", "vUnits", "vPlanAccess", "vPrivacy", "vGoals", "vNote", "vSettings"].filter((x) => !$(x).hidden);
const askYes = async () => { await advance(400); fire($("askYes"), "click", { detail: 1 }); await advance(400); };
const out = {};
// 1. the client's side: Goals first, then the notes on the cards; his own side: his notes alone
{ seed({ c: { goalWeek: 3, goals: "Deadlift 2x bodyweight by summer\nRun a 5K" } });
  out.withSide = { side: $("notesWrap").dataset.side, heads: heads(), goals: goalsRows(), rows: rows(), filter: !$("coachFilter").hidden, count: $("coachCount").hidden, empty: $("coachEmpty").hidden };
  await tap($("coachOwn")); out.ownSide = { side: $("notesWrap").dataset.side, heads: heads(), rows: rows(), goals: goalsRows().length, filter: !$("coachFilter").hidden, plus: $("addBtn").attrs["aria-label"] };
}
// 2. the filter: Notes, Videos, All Items; forgotten once Coaching is left
{ seed(); await tap($("coachFilter")); const pop = $("whenPop"); out.menu = { title: txt(find(pop, ".mtitle")), rows: findAll(pop, ".wopt").map((b) => txt(b) + (b.attrs["aria-current"] === "true" ? " ✓" : "")) };
  await tap(findAll(pop, ".wopt")[1]); out.notesOnly = { on: classesOf($("coachFilter")).has("on"), label: $("coachFilter").attrs["aria-label"], count: $("coachCount").hidden ? null : txt($("coachCount")), goals: goalsRows().length, rows: rows().length };
  await tap($("coachFilter")); await tap(findAll($("whenPop"), ".wopt")[2]); out.videosOnly = { count: txt($("coachCount")), rows: rows().length, empty: $("coachEmpty").hidden };
  app.set({ tab: "workouts" }); fns.render(); app.set({ tab: "notes" }); fns.render(); out.forgotten = { on: classesOf($("coachFilter")).has("on"), goals: goalsRows().length > 0 };
}
// 3. Goals from Coaching's Edit: the page, the words saved as typed, the goal sheet; Back to Coaching
{ seed(); const edit = findAll($("noteList"), "button").find((b) => txt(b) === "Edit"); await tap(edit);
  out.goalsPage = { up: pageUp(), intro: txt($("goalsIntro")), week: txt($("goalsWeekVal")), back: txt($("backLabel")) };
  $("goalsText").value = "Squat 100 kg\nRun a 5K"; fire($("goalsText"), "input", { target: $("goalsText") }); await advance(50);
  out.goalsTyped = { goals: maps.clients.get("c1").goals, dirty: maps.dirty.has("clients/c1") };
  await tap($("goalsWeek")); out.goalOpen = { up: !goalSheet.hidden, num: txt($("goalNum")), unit: txt($("goalUnit")), off: !$("goalOff").hidden, intro: txt($("goalIntro")) };
  for (let k = 0; k < 5; k++) await tap($("goalPlus")); out.goalMax = { num: txt($("goalNum")), plusOff: $("goalPlus").disabled };
  for (let k = 0; k < 8; k++) await tap($("goalMinus")); out.goalMin = { num: txt($("goalNum")), unit: txt($("goalUnit")), minusOff: $("goalMinus").disabled };
  await tap($("goalPlus")); await tap($("goalPlus")); await tap($("goalSet")); out.goalSet = { up: !goalSheet.hidden, goalWeek: maps.clients.get("c1").goalWeek, week: txt($("goalsWeekVal")) };
  await tap($("goalsWeek")); await tap($("goalOff")); out.goalOff = { goalWeek: maps.clients.get("c1").goalWeek ?? null, week: txt($("goalsWeekVal")) };
  await tap($("back")); await advance(100); out.backToCoaching = { up: pageUp(), tab: app.get().tab, side: $("notesWrap").dataset.side, goals: goalsRows() };
}
// 4. the client's card: its rows' values and each row's own page
{ seed({ tab: "workouts", c: { goalWeek: 4, unit: "kg" } }); fns.showClientCard();
  out.card = { up: pageUp(), name: txt($("cardName")), email: $("cardEmailLine").hidden ? null : txt($("cardEmailLine")), goals: txt($("cardGoalsVal")), units: txt($("cardUnitsVal")), plan: txt($("cardPlanVal")), line: $("cardHealthLine").hidden ? null : txt($("cardHealthLine")) };
  const pages = {}; for (const [row, page] of [["cardPersonal", "vPersonal"], ["cardUnits", "vUnits"], ["cardPlanAccess", "vPlanAccess"], ["cardPrivacy", "vPrivacy"], ["cardGoals", "vGoals"]]) { await tap($(row)); pages[row] = { up: pageUp(), back: txt($("backLabel")) }; await tap($("back")); await advance(100); pages[row].after = pageUp(); }
  out.cardPages = pages; await tap($("cardPrivacy")); out.privacy = { intro: txt($("privacyIntro")), note: txt($("cardHealthNote")) }; await tap($("cardPlanAccess")); out.planPage = { foot: txt($("accessFoot")) };
  maps.clients.get("c1").paused = true; fns.showClientCard(); out.paused = txt($("cardPlanVal")); }
// 5. the client's own app: Goals in Settings, the same page, theirs to change (queued for client_set_goal)
{ seed({ client: true, tab: "workouts", c: { goalWeek: 3, notes: undefined } }); fns.showSettings(); out.meGoals = txt($("meGoalsVal"));
  await tap($("meGoals")); out.clientGoals = { up: pageUp(), intro: txt($("goalsIntro")), week: txt($("goalsWeekVal")), back: txt($("backLabel")) };
  $("goalsText").value = "Run a 5K"; fire($("goalsText"), "input", { target: $("goalsText") }); await advance(50);
  await tap($("goalsWeek")); out.clientSheet = txt($("goalIntro")); await tap($("goalPlus")); await tap($("goalSet"));
  out.clientQueued = { goals: maps.clients.get("c1").goals, goalWeek: maps.clients.get("c1").goalWeek, queue: [...(maps.pendingProfile.get("c1") || [])].sort() };
}
// 6. a note of his own: the + opens a page; Back keeps it; a note opened changes as he types; emptied it goes; Delete Note asks
{ seed(); await tap($("coachOwn")); await tap($("addBtn")); out.newNote = { up: pageUp(), focus: document.activeElement === $("cNotes"), done: !$("noteSave").hidden, del: !$("noteDelRow").hidden };
  $("cNotes").value = "Shoulder better.\nKeep pressing light."; fire($("cNotes"), "input", { target: $("cNotes") }); out.draft = { notes: maps.clients.get("c1").notes.log.length };
  await tap($("back")); await advance(100); const log = maps.clients.get("c1").notes.log; out.kept = { up: pageUp(), count: log.length, text: log[log.length - 1].text, rows: rows() };
  const first = findAll($("noteList"), ".co-row")[0]; await tap(first); out.opened = { up: pageUp(), box: $("cNotes").value, del: !$("noteDelRow").hidden, date: /at/.test(txt($("noteDate"))) };
  $("cNotes").value = "Shoulder fine now."; fire($("cNotes"), "input", { target: $("cNotes") }); out.edited = maps.clients.get("c1").notes.log.map((x) => x.text);
  $("cNotes").value = ""; fire($("cNotes"), "input", { target: $("cNotes") }); await tap($("back")); await advance(100); out.emptied = { count: maps.clients.get("c1").notes.log.length, deleted: [...maps.deletedNotes.keys()].length };
  await tap(findAll($("noteList"), ".co-row")[0]); await tap($("noteDel")); out.delAsk = { up: !$("askSheet").hidden, title: txt($("askTitle")) }; await askYes(); out.deleted = { count: maps.clients.get("c1").notes.log.length, up: pageUp() };
  await tap($("addBtn")); $("cNotes").value = "Done saves it"; fire($("cNotes"), "input", { target: $("cNotes") }); await tap($("noteSave")); out.doneKeeps = { count: maps.clients.get("c1").notes.log.length, up: pageUp(), del: !$("noteDelRow").hidden };
}
// 6b. the check round: the old single note (a string) edited (F2); a note deleted on the other device while its page is up (F5)
{ seed({ c: { notes: "Bad left knee" } }); await tap($("coachOwn")); await tap(findAll($("noteList"), ".co-row")[0]); out.legacyDate = txt($("noteDate")); $("cNotes").value = "Bad left knee,"; fire($("cNotes"), "input", { target: $("cNotes") });
  $("cNotes").value = "Bad left knee, no lunges"; fire($("cNotes"), "input", { target: $("cNotes") }); app.set({ renderedTraining: null }); fns.render();
  const log = maps.clients.get("c1").notes.log; out.legacy = { typed: log.map((x) => x.text), count: log.length, newId: !!log[0] && log[0].id !== "legacy" };
  await tap($("back")); await advance(100);
  seed(); await tap($("coachOwn")); await tap(findAll($("noteList"), ".co-row")[0]); $("cNotes").focus(); const c = maps.clients.get("c1"); c.notes = { log: c.notes.log.slice(1) }; fns.render(); await advance(50);
  out.goneElsewhere = { up: pageUp(), count: maps.clients.get("c1").notes.log.length };
  seed(); await tap($("coachOwn")); await tap(findAll($("noteList"), ".co-row")[0]); await tap($("noteDel")); maps.clients.set("c1", JSON.parse(JSON.stringify(maps.clients.get("c1")))); await askYes();   // a sync replaced the record under the question (check round 2)
  out.delAfterSync = { count: maps.clients.get("c1").notes.log.length, up: pageUp() };
  seed(); fns.keptMaps().noteDraft.set("c1", "Old draft from the box"); await tap($("coachOwn")); await tap(findAll($("noteList"), ".co-row")[0]); await tap($("noteDel")); await askYes();   // check round 3: a draft waiting elsewhere is never made a note by a Delete
  out.delKeepsDraft = { texts: maps.clients.get("c1").notes.log.map((x) => x.text), draft: fns.keptMaps().noteDraft.get("c1") || null };
  seed({ c: { notes: "Bad left knee" } }); await tap($("coachOwn")); await tap(findAll($("noteList"), ".co-row")[0]); document.activeElement = null;
  maps.clients.set("c1", { ...maps.clients.get("c1"), notes: { log: [{ id: "X1", at: null, text: "Bad left knee - no lunges" }] } }); fns.render(); await advance(50);   // the other device gave it an id of its own (check round 3)
  out.legacyFollowed = { up: pageUp(), box: $("cNotes").value };
  seed(); await tap($("coachOwn")); await tap(findAll($("noteList"), ".co-row")[0]); $("cNotes").value = ""; fire($("cNotes"), "input", { target: $("cNotes") }); await tap($("noteSave"));   // check round 4: emptied, Done, then new words
  $("cNotes").value = "Hip flexor tight today"; fire($("cNotes"), "input", { target: $("cNotes") }); await tap($("noteSave")); out.afterEmptied = maps.clients.get("c1").notes.log.map((x) => x.text).sort();
  seed(); await tap($("coachOwn")); await tap(findAll($("noteList"), ".co-row")[0]); $("cNotes").focus(); const c4 = JSON.parse(JSON.stringify(maps.clients.get("c1"))); c4.notes.log[0].text += " Add box jumps."; maps.clients.set("c1", c4); fns.render(); await advance(50);
  out.focusedTakesNewer = { box: $("cNotes").value }; $("cNotes").value += "!"; fire($("cNotes"), "input", { target: $("cNotes") }); out.focusedTakesNewer.stored = maps.clients.get("c1").notes.log[0].text; }
// 7. Progress counts toward the weekly goal (as built in v335's first step)
{ seed({ tab: "profile", c: { goalWeek: 3 }, done: 1 }); out.progress = { n: txt($("pgWeekN")), unit: txt($("pgWeekUnit")), foot: $("pgAvg").innerHTML, label: $("pgWeek").attrs["aria-label"] };
  seed({ tab: "profile", c: { goalWeek: 2 }, done: 2 }); out.reached = $("pgAvg").innerHTML;
  seed({ client: true, tab: "profile", c: { goalWeek: 3, notes: undefined }, done: 1 }); out.clientProgress = { n: txt($("pgWeekN")), foot: $("pgAvg").innerHTML };
  seed({ tab: "profile", done: 1 }); out.noGoal = { n: txt($("pgWeekN")) }; }
out.rejected = rejected;
console.log(JSON.stringify(out));
