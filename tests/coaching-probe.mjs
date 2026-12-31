// Run by coaching.test.js in its own process. v335, the owner's picks (2 Dec 2026, after pictures): the Notes tab is called Coaching, with a switch at its
// top, "With <first> | Only you"; Goals shared with the client (workouts a week and goals in words, one page from the card, Coaching and the client's Settings);
// the lists as Apple's Notes, a note of his own on a page of its own, Photos' filter in the bar; the client's card as Fitness's Account. The stand-ins are card-sets-probe.mjs's.
import { byId, el } from "./env.js";
import { today, daysLater } from "../app/util.js";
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


for (const id of ["coachSeg", "coachWith", "coachOwn", "coachWithText", "coachWithDot", "coachEmpty", "notesWrap", "noteList", "cNotes", "noteSave", "noteDel", "noteDelRow", "noteDate", "addBtn", "dock", "back", "backLabel",
  "coachTiles", "tileGoals", "tileNotes", "tileVideos", "tileGoalsN", "tileNotesN", "tileVideosN", "unreadHead", "unreadClear", "unreadList", "unreadEmpty", "vCoachNotes", "vCoachVideos", "videoList", "videoEmpty",
  "vClientCard", "vPersonal", "vPlanAccess", "vPrivacy", "vGoals", "vNote", "vSettings", "cardName", "cardEmailLine", "cardGoalsVal", "cardPlanVal", "cardHealthLine", "cardHealthNote", "privacyIntro", "accessFoot",
  "cardPersonal", "cardPlanAccess", "cardPrivacy", "cardGoals", "meGoals", "meGoalsVal", "goalsIntro", "goalsWeek", "goalsWeekVal", "goalsText",
  "goalX", "goalIntro", "goalMinus", "goalPlus", "goalNum", "goalUnit", "goalSet", "goalOff", "pgWeekN", "pgWeekUnit", "pgAvg", "pgWeek", "notesBadge",
  "selBtn", "selFoot", "selWords", "selTrash", "vKept", "keptName", "keptSub", "keptText", "keptBy", "keptWhy", "keptDel", "vPost", "postThread", "barThread", "btName", "btSub", "postCompose", "msgBanner", "msgDim", "mbAv", "mbName", "mbWhen", "mbWhere", "mbMsg", "mbFull", "mbVid", "mbGo", "mbClose", "mbSay", "vLogin", "mbT1", "mbT2", "mbText", "mbSend", "bnCrumb", "bnCrumbText", "psBody", "psOk", "psChatBar", "psChatText", "psChatSend"]) recorder(id);   // (v346: the sheet's chat: its top right, its send bar)   // (v341: the message banner)   // (v339: the conversation, its name at the top)   // (v337 step 2: Select, and a note kept from a deleted workout)
const goalSheet = recorder("goalSheet", { hidden: true });
byId.get("coachSeg").append(byId.get("coachWith"), byId.get("coachOwn")); byId.get("coachWith").dataset.side = "with"; byId.get("coachOwn").dataset.side = "own";
goalSheet.append(...["goalX", "goalIntro", "goalMinus", "goalNum", "goalPlus", "goalUnit", "goalSet", "goalOff"].map((x) => byId.get(x)));
for (const x of ["goalMinus", "goalPlus", "coachWith", "coachOwn", "noteSave", "noteDel", "addBtn", "tileGoals", "tileNotes", "tileVideos", "unreadClear", "selBtn", "selTrash", "keptDel"]) byId.get(x).tagName = "BUTTON";
byId.get("cNotes").tagName = "TEXTAREA"; byId.get("goalsText").tagName = "TEXTAREA";
document.body.children = [main, header, whenBg, altSheet, askSheet, goalSheet];
const winH = {}; { const add0 = window.addEventListener; window.addEventListener = function (t, f, o) { if (t === "touchend") (winH[t] = winH[t] || []).push(f); return add0.call(this, t, f, o); }; }   /* v344: the banner's lift fallback, fired by hand */
const docH = {}; { const add0 = document.addEventListener; document.addEventListener = function (t, f, o) { if (t === "visibilitychange") (docH[t] = docH[t] || []).push(f); return add0.call(this, t, f, o); }; }   // (the detail check: the page put away, fired by hand)
const app = (await import("../app/main.js")).internals();
const { fns, maps } = app;
const NOTES = () => ({ log: [{ id: "n1", at: new Date(Date.now() - 3 * 86400000).toISOString(), text: "Knee feels better. Full depth on goblet squats, no pain." }, { id: "n2", at: new Date(Date.now() - 20 * 86400000).toISOString(), text: "Left knee sore on deep lunges" }] });
const ROW = (extra = {}) => ({ id: "r1", label: "1", name: "Back Squat", sets: 4, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], unit: "lb", ...extra });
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
const pageUp = () => ["vClientCard", "vPersonal", "vPlanAccess", "vPrivacy", "vGoals", "vAbout", "vNote", "vPost", "vSettings", "vCoachNotes", "vCoachVideos"].filter((x) => !$(x).hidden);   // (v339: the conversation too)
const urRows = () => findAll($("unreadList"), ".co-row").map((b) => { const ic = find(b, ".ur-ic"); return [ic ? String(ic.className).replace("ur-ic ", "") : "vid", txt(find(b, ".co-t")), txt(find(b, ".co-l"))].join(" | "); });
const tiles = () => ({ goals: txt($("tileGoalsN")), notes: txt($("tileNotesN")), videos: txt($("tileVideosN")), labels: ["tileGoals", "tileNotes", "tileVideos"].map((x) => $(x).attrs["aria-label"]) });
const NEWS = () => {                                                       // what she did since he last looked: finished yesterday, skipped an hour ago (Sick), missed the day before yesterday; and what is no news
  const td = today(), y1 = daysLater(td, -1), y2 = daysLater(td, -2), T = (id, title, extra) => maps.trainings.set(id, { id, clientId: "c1", title, date: td, createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [ROW({ id: id + "r" })], ...extra });
  T("f1", "Done yesterday", { date: y1, completedAt: new Date(y1 + "T18:00:00").toISOString(), completedBy: "client", rows: [ROW({ id: "f1r", setsDone: 4, done: true }), ROW({ id: "f1r2", label: "2", name: "Lunge" }), ROW({ id: "f1r3", label: "3", name: "Row", setsDone: 0, done: true, earlyReason: "Discomfort", weights: ["95"] })] });   // (detail check A, 4 Dec 2026: skipped before its first set with a weight typed: not one finished)
  T("s1", "Upper body", { skippedAt: new Date(Date.now() - 3600000).toISOString(), skipReason: "Sick" });
  T("m1", "Pull", { date: y2 });
  T("m0", "Old miss", { date: "2026-11-20" }); T("s0", "Old skip", { date: "2026-11-25", skippedAt: "2026-11-25T18:00:00.000Z" }); T("m2", "Logged later", { date: y1, createdAt: new Date().toISOString() });   // before the release, or planned after its day: no news
  T("p1", "Next week", { date: daysLater(td, 5) });
  app.set({ renderedTraining: null }); fns.render(); return { y2 };
};
const askYes = async () => { await advance(400); fire($("askYes"), "click", { detail: 1 }); await advance(400); };
const out = {};
// 1. Coaching: Goals, Notes and Videos as three tiles (Goals with no number), then Unread: her new notes and videos and the workouts she finished, skipped or missed, newest first
{ seed({ tab: "workouts", c: { goalWeek: 3, goals: "Run a 5K" } }); const { y2 } = NEWS();
  out.badge = { hidden: $("notesBadge").hidden, n: txt($("notesBadge")) }; const c = maps.clients.get("c1"), n = fns.clientNews(c);
  out.news = { done: n.done, notes: n.notes.length, others: n.others.map((o) => o.k + "/" + o.t.id), words: fns.newsWords(n) };
  app.set({ tab: "notes" }); fns.render(); out.badgeOnTab = $("notesBadge").hidden;
  out.tiles = tiles(); out.unread = { rows: urRows(), clear: !$("unreadClear").hidden, empty: !$("unreadEmpty").hidden, missDay: y2 };
  await tap(findAll($("unreadList"), ".co-row")[1]); out.tapSkip = { view: app.get().view.name + "/" + app.get().view.id, read: (c.seenOther || []).filter((m) => m.startsWith("skip/s1@")).length, dirty: maps.dirty.has("clients/c1") };
  app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render(); out.afterSkip = urRows().map((x) => x.split(" | ")[0]);
  await tap(findAll($("unreadList"), ".co-row")[1]); out.tapDone = { view: app.get().view.name + "/" + app.get().view.id, read: (c.seenFinished || []).includes("f1") };
  app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render();
  fns.go({ name: "training", id: "m1" }); app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render(); out.openedElsewhere = { rows: urRows().map((x) => x.split(" | ")[0]), read: (c.seenOther || []).some((m) => m.startsWith("miss/m1@")) };
  { const row = findAll($("unreadList"), ".co-row")[0], first = txt(row).slice(0, 40); await tap(row); const v = app.get().view;   // v339 (his ask, 4 Dec 2026): her note on the card, from Unread: its conversation; its name the workout; Back one step at a time, to their Notes page, then Coaching (the owner's rule of 30 Dec 2026)
    out.urNote = { first, view: v.name + "/" + v.id, up: pageUp(), read: (c.seenNotes || []).some((m) => m.startsWith("row/w1/r1@")) };
    await tap($("barThread")); await advance(100); { const w = app.get().view; out.urNoteName = { view: w.name + "/" + w.id + "/" + w.from, back: txt($("backLabel")) }; }
    await tap($("back")); await advance(100); out.urNoteBack = { view: app.get().view.name, up: pageUp() };
    await tap($("back")); await advance(100); out.urNoteBack1 = { view: app.get().view.name, up: pageUp() };
    await tap($("back")); await advance(100); out.urNoteBack2 = { view: app.get().view.name, up: pageUp(), tab: app.get().tab, tiles: !$("coachTiles").hidden };
    app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render(); }
  const trainingsBefore = maps.trainings.size; await tap($("unreadClear"));
  out.cleared = { rows: urRows().length, clear: !$("unreadClear").hidden, empty: !$("unreadEmpty").hidden, text: txt($("unreadEmpty")), news: fns.newsWords(fns.clientNews(c)), kept: maps.trainings.size === trainingsBefore && maps.trainings.get("w1").rows[0].clientNote === "Felt my lower back round.", tiles: tiles().notes };
  maps.trainings.get("s1").skippedAt = new Date().toISOString(); app.set({ renderedTraining: null }); fns.render(); out.skippedAgain = urRows().map((x) => x.split(" | ")[0]);
  fns.setSkipped(true, "Travel", "p1"); app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render(); out.hisOwnSkip = { rows: urRows().map((x) => x.split(" | ").slice(0, 2).join(" ")), skipped: !!maps.trainings.get("p1").skippedAt };
  const seen = [...c.seenOther]; fns.markOthersSeen(c, []); out.marksKept = c.seenOther.length === seen.length;
  maps.trainings.delete("s1"); fns.markOthersSeen(c, []); out.goneKept = c.seenOther.some((m) => m.startsWith("skip/s1@")); c.seenOther.push(...Array.from({ length: 100 }, (_, k) => "miss/gone" + k + "@2026-11-01")); fns.markOthersSeen(c, []); out.goneLetGo = c.seenOther.some((m) => m.startsWith("skip/s1@"));
}
// 2. the Notes page (the switch With Alex | Only you there alone) and the Videos page; a workout opened from the Notes page goes Back to it, and it Back to Coaching
{ seed(); await tap($("tileNotes")); const on = () => (classesOf($("coachWith")).has("on") ? "with" : classesOf($("coachOwn")).has("on") ? "own" : "?");
  out.notesPage = { up: pageUp(), side: on(), withText: txt($("coachWithText")), heads: heads(), rows: rows(), plus: !$("addBtn").hidden };
  await tap($("coachOwn")); out.notesOwn = { side: on(), heads: heads(), rows: rows().length, plus: !$("addBtn").hidden, label: $("addBtn").attrs["aria-label"] };
  await tap($("coachWith")); await tap(findAll($("noteList"), ".co-row")[0]); const v = app.get().view;
  out.fromNotes = { view: v.name + "/" + v.id, up: pageUp(), name: txt($("btName")), read: (maps.clients.get("c1").seenNotes || []).some((m) => m.startsWith("row/w1/r1@")) };   // v339 (his ask, 4 Dec 2026): her note on the card opens its conversation, as in her app
  await tap($("barThread")); await advance(100); { const w = app.get().view; out.nameToWorkout = { view: w.name + "/" + w.id + "/" + w.from, rid: w.rid, up: pageUp(), back: txt($("backLabel")), noteOpen: fns.exNotesOpen().some((k) => k.startsWith("w1/")) }; }   // the exercise's name at the top: its workout
  { const sh = findAll($("rows"), ".client-note").find((x) => !x.hidden), nb = find($("rows"), ".add-note"), h = String((nb && nb.innerHTML) || ""); out.cardNote = { shown: !!sh, button: (/<span>([^<]*)<\/span>$/.exec(h) || [])[1] || "", dot: (/<i class="(badge[^"]*)"/.exec(h) || [])[1] || "" };   // v346 (his plan of 5 Dec 2026): no note on the card, a dot on See note (read: purple); See note opens the sheet's chat, its top right the conversation's page; Back: the workout
    await tap(nb); await advance(100); out.sheetChat = !!(fns.postSheetNow() && fns.postSheetNow().chat); await tap($("psOk")); await advance(100); out.noteToThread = { view: app.get().view.name + "/" + app.get().view.id, up: pageUp(), name: txt($("btName")) };
    await tap($("back")); await advance(100); { const w = app.get().view; out.threadBackToWorkout = { view: w.name + "/" + w.id + "/" + w.from, up: pageUp() }; } }
  await tap($("back")); await advance(100); out.backToThread = { view: app.get().view.name, up: pageUp(), name: txt($("btName")) };   // one step: the conversation again
  await tap($("back")); await advance(100); out.backToNotes = { view: app.get().view.name, up: pageUp(), side: on() };
  await tap($("back")); await advance(100); out.backToTiles = { view: app.get().view.name, up: pageUp(), tab: app.get().tab, tiles: !$("coachTiles").hidden };
  await tap($("tileVideos")); out.videosPage = { up: pageUp(), empty: !$("videoEmpty").hidden, text: txt($("videoEmpty")), plus: !$("addBtn").hidden }; await tap($("back")); await advance(100); out.videosBack = pageUp();
}
// 2b. v339's check round (F1, F2): the workout opened from a conversation by its name, then the conversation emptied (her note deleted) or the
// workout deleted by him: Back (or his Delete) lands on the Notes page it was opened from, one step, never Coaching under it
{ seed(); await tap($("tileNotes")); await tap(findAll($("noteList"), ".co-row")[0]); await tap($("barThread")); await advance(100);
  const r1 = maps.trainings.get("w1").rows.find((x) => x.id === "r1"); delete r1.clientNote; delete r1.clientNoteBy; delete r1.clientNoteAt;
  await tap($("back")); await advance(100); out.emptiedBack = { view: app.get().view.name, up: pageUp() };
  seed(); await tap($("tileNotes")); await tap(findAll($("noteList"), ".co-row")[0]); await tap($("barThread")); await advance(100);
  fns.deleteTraining("w1"); await advance(100); out.deletedBack = { view: app.get().view.name, up: pageUp(), gone: !maps.trainings.has("w1") };
}
// 3. v377: the first tile opens About (the goals and Health & Safety on one page), Back to Coaching; the Goals page, from the card: the words saved as typed, the goal sheet
{ seed(); await tap($("tileGoals"));
  out.aboutPage = { up: pageUp(), title: txt($("aboutTitle")), intro: txt($("aboutIntro")), back: txt($("backLabel")) };
  await tap($("back")); await advance(100); out.aboutBack = { up: pageUp(), tab: app.get().tab, tiles: !$("coachTiles").hidden };
  seed(); fns.showClientCard(); await tap($("cardGoals"));
  out.goalsPage = { up: pageUp(), intro: txt($("goalsIntro")), week: txt($("goalsWeekVal")), back: txt($("backLabel")) };
  $("goalsText").value = "Squat 100 kg\nRun a 5K"; fire($("goalsText"), "input", { target: $("goalsText") }); await advance(50);
  out.goalsTyped = { goals: maps.clients.get("c1").goals, dirty: maps.dirty.has("clients/c1") };
  await tap($("goalsWeek")); out.goalOpen = { up: !goalSheet.hidden, num: txt($("goalNum")), unit: txt($("goalUnit")), off: !$("goalOff").hidden, intro: txt($("goalIntro")) };
  for (let k = 0; k < 5; k++) await tap($("goalPlus")); out.goalMax = { num: txt($("goalNum")), plusOff: $("goalPlus").disabled };
  for (let k = 0; k < 8; k++) await tap($("goalMinus")); out.goalMin = { num: txt($("goalNum")), unit: txt($("goalUnit")), minusOff: $("goalMinus").disabled };
  await tap($("goalPlus")); await tap($("goalPlus")); await tap($("goalSet")); out.goalSet = { up: !goalSheet.hidden, goalWeek: maps.clients.get("c1").goalWeek, week: txt($("goalsWeekVal")) };
  await tap($("goalsWeek")); await tap($("goalOff")); out.goalOff = { goalWeek: maps.clients.get("c1").goalWeek ?? null, week: txt($("goalsWeekVal")) };
  await tap($("back")); await advance(100); out.backToCoaching = { up: pageUp(), tab: app.get().tab, tiles: !$("coachTiles").hidden };   /* (v377: Back from the card's Goals page goes to the card) */
}
// 4. the client's card: its rows' values and each row's own page
{ seed({ tab: "workouts", c: { goalWeek: 4, unit: "kg" } }); fns.showClientCard();
  out.card = { up: pageUp(), name: txt($("cardName")), email: $("cardEmailLine").hidden ? null : txt($("cardEmailLine")), goals: txt($("cardGoalsVal")), plan: txt($("cardPlanVal")), line: $("cardHealthLine").hidden ? null : txt($("cardHealthLine")) };
  const pages = {}; for (const [row, page] of [["cardPersonal", "vPersonal"], ["cardPlanAccess", "vPlanAccess"], ["cardPrivacy", "vPrivacy"], ["cardGoals", "vGoals"]]) { await tap($(row)); pages[row] = { up: pageUp(), back: txt($("backLabel")) }; await tap($("back")); await advance(100); pages[row].after = pageUp(); }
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
{ seed(); await tap($("tileNotes")); await tap($("coachOwn")); await tap($("addBtn")); out.newNote = { up: pageUp(), focus: document.activeElement === $("cNotes"), done: !$("noteSave").hidden, del: !$("noteDelRow").hidden };
  $("cNotes").value = "Shoulder better.\nKeep pressing light."; fire($("cNotes"), "input", { target: $("cNotes") }); out.draft = { notes: maps.clients.get("c1").notes.log.length };
  await tap($("back")); await advance(100); const log = maps.clients.get("c1").notes.log; out.kept = { up: pageUp(), count: log.length, text: log[log.length - 1].text, rows: rows() };
  const first = findAll($("noteList"), ".co-row")[0]; await tap(first); out.opened = { up: pageUp(), box: $("cNotes").value, del: !$("noteDelRow").hidden, date: /at/.test(txt($("noteDate"))) };
  $("cNotes").value = "Shoulder fine now."; fire($("cNotes"), "input", { target: $("cNotes") }); out.edited = maps.clients.get("c1").notes.log.map((x) => x.text);
  $("cNotes").value = ""; fire($("cNotes"), "input", { target: $("cNotes") }); await tap($("back")); await advance(100); out.emptied = { count: maps.clients.get("c1").notes.log.length, deleted: [...maps.deletedNotes.keys()].length };
  await tap(findAll($("noteList"), ".co-row")[0]); await tap($("noteDel")); out.delAsk = { up: !$("askSheet").hidden, title: txt($("askTitle")) }; await askYes(); out.deleted = { count: maps.clients.get("c1").notes.log.length, up: pageUp() };
  await tap($("addBtn")); $("cNotes").value = "Done saves it"; fire($("cNotes"), "input", { target: $("cNotes") }); await tap($("noteSave")); out.doneKeeps = { count: maps.clients.get("c1").notes.log.length, up: pageUp(), del: !$("noteDelRow").hidden };
}
// 6b. the check round: the old single note (a string) edited (F2); a note deleted on the other device while its page is up (F5)
{ seed({ c: { notes: "Bad left knee" } }); await tap($("tileNotes")); await tap($("coachOwn")); await tap(findAll($("noteList"), ".co-row")[0]); out.legacyDate = txt($("noteDate")); $("cNotes").value = "Bad left knee,"; fire($("cNotes"), "input", { target: $("cNotes") });
  $("cNotes").value = "Bad left knee, no lunges"; fire($("cNotes"), "input", { target: $("cNotes") }); app.set({ renderedTraining: null }); fns.render();
  const log = maps.clients.get("c1").notes.log; out.legacy = { typed: log.map((x) => x.text), count: log.length, newId: !!log[0] && log[0].id !== "legacy" };
  await tap($("back")); await advance(100);
  seed(); await tap($("tileNotes")); await tap($("coachOwn")); await tap(findAll($("noteList"), ".co-row")[0]); $("cNotes").focus(); const c = maps.clients.get("c1"); c.notes = { log: c.notes.log.slice(1) }; fns.render(); await advance(50);
  out.goneElsewhere = { up: pageUp(), count: maps.clients.get("c1").notes.log.length };
  seed(); await tap($("tileNotes")); await tap($("coachOwn")); await tap(findAll($("noteList"), ".co-row")[0]); await tap($("noteDel")); maps.clients.set("c1", JSON.parse(JSON.stringify(maps.clients.get("c1")))); await askYes();   // a sync replaced the record under the question (check round 2)
  out.delAfterSync = { count: maps.clients.get("c1").notes.log.length, up: pageUp() };
  seed(); fns.keptMaps().noteDraft.set("c1", "Old draft from the box"); await tap($("tileNotes")); await tap($("coachOwn")); await tap(findAll($("noteList"), ".co-row")[0]); await tap($("noteDel")); await askYes();   // check round 3: a draft waiting elsewhere is never made a note by a Delete
  out.delKeepsDraft = { texts: maps.clients.get("c1").notes.log.map((x) => x.text), draft: fns.keptMaps().noteDraft.get("c1") || null };
  seed({ c: { notes: "Bad left knee" } }); await tap($("tileNotes")); await tap($("coachOwn")); await tap(findAll($("noteList"), ".co-row")[0]); document.activeElement = null;
  maps.clients.set("c1", { ...maps.clients.get("c1"), notes: { log: [{ id: "X1", at: null, text: "Bad left knee - no lunges" }] } }); fns.render(); await advance(50);   // the other device gave it an id of its own (check round 3)
  out.legacyFollowed = { up: pageUp(), box: $("cNotes").value };
  seed(); await tap($("tileNotes")); await tap($("coachOwn")); await tap(findAll($("noteList"), ".co-row")[0]); $("cNotes").value = ""; fire($("cNotes"), "input", { target: $("cNotes") }); await tap($("noteSave"));   // check round 4: emptied, Done, then new words
  $("cNotes").value = "Hip flexor tight today"; fire($("cNotes"), "input", { target: $("cNotes") }); await tap($("noteSave")); out.afterEmptied = maps.clients.get("c1").notes.log.map((x) => x.text).sort();
  seed(); await tap($("tileNotes")); await tap($("coachOwn")); await tap(findAll($("noteList"), ".co-row")[0]); $("cNotes").focus(); const c4 = JSON.parse(JSON.stringify(maps.clients.get("c1"))); c4.notes.log[0].text += " Add box jumps."; maps.clients.set("c1", c4); fns.render(); await advance(50);
  out.focusedTakesNewer = { box: $("cNotes").value }; $("cNotes").value += "!"; fire($("cNotes"), "input", { target: $("cNotes") }); out.focusedTakesNewer.stored = maps.clients.get("c1").notes.log[0].text; }
// 7. Progress counts toward the weekly goal (as built in v335's first step)
{ seed({ tab: "profile", c: { goalWeek: 3 }, done: 1 }); out.progress = { n: txt($("pgWeekN")), unit: txt($("pgWeekUnit")), foot: $("pgAvg").innerHTML, label: $("pgWeek").attrs["aria-label"] };
  seed({ tab: "profile", c: { goalWeek: 2 }, done: 2 }); out.reached = $("pgAvg").innerHTML;
  seed({ client: true, tab: "profile", c: { goalWeek: 3, notes: undefined }, done: 1 }); out.clientProgress = { n: txt($("pgWeekN")), foot: $("pgAvg").innerHTML };
  seed({ tab: "profile", done: 1 }); out.noGoal = { n: txt($("pgWeekN")) }; }
// 8. v337 step 2 (the owner's picks of 3 Dec 2026, after the picture Delete-notes-Select.png): Select, as Photos; deleted for both; notes kept when his Delete takes their workout
{ const T = (id, title, date, row, extra = {}) => maps.trainings.set(id, { id, clientId: "c1", title, date, createdAt: "2026-11-01T10:00:00.000Z", completedAt: new Date(date + "T18:00:00").toISOString(), completedBy: "client", skippedAt: null, rows: [row], ...extra });
  const ago = (d) => daysLater(today(), -d), at = (d) => new Date(ago(d) + "T18:05:00").toISOString();
  const more = () => {                                                  // two card notes 15 and 16 days ago (Previous 30 Days), her note and her video sent on Seated row (Previous 7 Days)
    T("o1", "Lower body", ago(15), ROW({ id: "o1r", name: "Romanian deadlift", clientNote: "Hamstrings sore after.", clientNoteBy: "client", clientNoteAt: at(15) }));
    T("o2", "Legs B", ago(16), ROW({ id: "o2r", name: "Walking Lunge", clientNote: "Left knee clicked.", clientNoteBy: "coach", clientNoteAt: at(16) }));
    T("o3", "Pull", ago(3), ROW({ id: "o3r", name: "Seated Row", posts: [{ id: "avpost00009", at: at(3), by: "client", text: "Is my back straight?", video: { secs: 9, w: 406, h: 720, type: "mp4" } }, { id: "avpost00010", at: new Date(Date.now() - 2 * 86400000).toISOString(), by: "client", text: "Grip slipped on set 3." }] }));
    fns.render(); };
  const grp = (word) => { const kids = $("noteList").children; for (let j = 0; j < kids.length; j++) if (kids[j].classList.contains("co-head") && kids[j + 1] && txt(kids[j + 1]).includes(word)) return kids[j]; return null; };
  const rowOf = (word) => findAll($("noteList"), ".co-row").find((b) => txt(b).includes(word)) || findAll($("videoList"), ".co-row").find((b) => txt(b).includes(word));
  const look = () => ({ sel: $("selBtn").hidden ? "hidden" : $("selBtn").classList.contains("x") ? "x" : "Select", back: !$("back").hidden, foot: $("selFoot").hidden ? null : txt($("selWords")), trashOff: $("selTrash").classList.contains("off"), circles: findAll($("noteList"), ".sel-c").length + findAll($("videoList"), ".sel-c").length, on: findAll($("noteList"), ".sel-c.on").length + findAll($("videoList"), ".sel-c.on").length, picking: document.body.classList.contains("picking"), msg: !$("barMsg").hidden });
  seed({ c: { phone: "555 555 0100" } }); more(); await tap($("tileNotes")); out.sel = { plain: look() };   // a number, so the Messages circle is up
  await tap($("selBtn")); out.sel.on = { ...look(), heads: findAll($("noteList"), ".sel-head").map(txt), add: !$("addBtn").hidden };
  await tap(rowOf("Grip slipped")); out.sel.one = { ...look(), view: pageUp(), pressed: rowOf("Grip slipped").attrs["aria-pressed"] };
  await tap(find(grp("Hamstrings"), ".sel-head")); out.sel.month = { ...look(), head: txt(find(grp("Hamstrings"), ".sel-head")) };
  await tap(find(grp("Hamstrings"), ".sel-head")); out.sel.unmonth = { ...look(), head: txt(find(grp("Hamstrings"), ".sel-head")) }; await tap(find(grp("Hamstrings"), ".sel-head"));
  await tap($("selTrash")); out.sel.ask = { up: !$("askSheet").hidden, mid: $("askSheet").classList.contains("mid"), title: txt($("askTitle")), text: txt($("askText")), yes: txt($("askYes")), no: !$("askNo").hidden };
  await askYes(); const o3 = maps.trainings.get("o3").rows[0];
  out.sel.gone = { o1: maps.trainings.get("o1").rows[0].clientNote || null, o2: maps.trainings.get("o2").rows[0].clientNote || null, posts: (o3.posts || []).map((p) => p.id), postsGone: o3.postsGone || [], noted: ["o1", "o2"].map((id) => !!(maps.trainerNoted.get(id) && maps.trainerNoted.get(id).has(id + "r"))), dirty: ["o1", "o2", "o3"].map((id) => maps.dirty.has("trainings/" + id)), today: maps.trainings.get("w1").rows[0].clientNote, after: look(), askAsked: !$("askSheet").hidden };
  more(); await tap($("back")); await advance(100); await tap($("tileVideos")); await tap($("selBtn")); await tap(rowOf("Is my back straight"));   /* (v353: the chats deleted above put back first: a chat goes whole) */ out.sel.vid = look(); await tap($("selTrash")); out.sel.vidAsk = { text: txt($("askText")), yes: txt($("askYes")) };
  await askYes(); out.sel.vidGone = { posts: (maps.trainings.get("o3").rows[0].posts || []).map((p) => p.id), postsGone: maps.trainings.get("o3").rows[0].postsGone, trash: ((JSON.parse(localStorage.getItem("fiala.videos.v1") || "{}") || {}).trash || []).sort(), after: look() };
  await tap($("back")); await advance(100); await tap($("tileNotes")); await tap($("selBtn")); await tap(rowOf("Felt my lower back")); await tap($("coachOwn")); out.sel.own = { ...look(), add: !$("addBtn").hidden };
  await tap(rowOf("Knee feels better")); await tap($("selTrash")); out.sel.ownAsk = { text: txt($("askText")), yes: txt($("askYes")) }; await askYes();
  out.sel.ownGone = { log: maps.clients.get("c1").notes.log.map((x) => x.id), deleted: maps.deletedNotes.has("n1") };
  await tap($("selBtn")); out.sel.esc = look(); fire(document.body, "keydown", { key: "Escape" }); await advance(50); out.sel.escaped = look();
  await tap($("selBtn")); await tap(rowOf("Left knee sore")); await tap($("selTrash")); fire(document.body, "keydown", { key: "Escape" }); await advance(400); out.sel.cancelled = { ...look(), log: maps.clients.get("c1").notes.log.length };
  seed({ c: { phone: "555 555 0100", notes: { log: [] } } }); await tap($("tileNotes")); await tap($("coachOwn")); out.sel.empty = look(); }
{ // kept: his Delete of a workout keeps its notes, his and hers (her words sent with a note or video too); the tidying never; hidden while the workout is back
  seed(); maps.trainings.set("k1", { id: "k1", clientId: "c1", title: "Lower body", date: daysLater(today(), -40), createdAt: "2026-10-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [ROW({ id: "kr1", name: "Back Squat", clientNote: "Belt on from 225 up.", clientNoteBy: "coach", clientNoteAt: new Date(daysLater(today(), -40) + "T10:05:00").toISOString() }), ROW({ id: "kr2", label: "2", name: "Leg Press", posts: [{ id: "avpost00020", at: new Date(daysLater(today(), -40) + "T18:00:00").toISOString(), by: "client", text: "Feet higher?", video: { secs: 9, w: 406, h: 720, type: "mp4" } }, { id: "avpost00021", at: new Date(daysLater(today(), -40) + "T18:01:00").toISOString(), by: "client", video: { secs: 5, w: 406, h: 720, type: "mp4" } }] })] });
  maps.trainings.set("k2", { id: "k2", clientId: "c1", title: "Empty", date: today(), createdAt: "2026-10-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [ROW({ id: "kr9", clientNote: "Tidied away", clientNoteBy: "coach" })] });
  const was = JSON.parse(JSON.stringify(maps.trainings.get("k1")));
  fns.deleteRec("trainings", "k1", "asked"); fns.deleteRec("trainings", "k2"); fns.render();
  const kept = maps.clients.get("c1").notes.kept || [];
  out.keptNotes = { list: kept.map((k) => [k.id, k.by, k.exercise, k.workout.title, k.text].join(" | ")), log: maps.clients.get("c1").notes.log.length, dirty: maps.dirty.has("clients/c1"), tiles: tiles().notes };
  await tap($("tileNotes")); out.keptNotes.rows = findAll($("noteList"), ".co-row").filter((b) => txt(b).includes("Workout Deleted")).map((b) => txt(find(b, ".co-t")));
  await tap(findAll($("noteList"), ".co-row").find((b) => txt(b).includes("Belt on"))); out.keptNotes.page = { up: !$("vKept").hidden, name: txt($("keptName")), sub: txt($("keptSub")), text: txt($("keptText")), by: txt($("keptBy")), why: txt($("keptWhy")), back: txt($("backLabel")) };
  await tap($("keptDel")); out.keptNotes.ask = { title: txt($("askTitle")), mid: $("askSheet").classList.contains("mid") }; await askYes(); await advance(400);
  out.keptNotes.deleted = { ids: (maps.clients.get("c1").notes.kept || []).map((k) => k.id), gone: maps.deletedNotes.has("row/k1/kr1"), up: !$("vKept").hidden, notes: !$("vCoachNotes").hidden };
  maps.trainings.set("k1", was); fns.render(); out.keptNotes.backHidden = findAll($("noteList"), ".co-row").filter((b) => txt(b).includes("Workout Deleted")).length;   // the workout back (her work kept it): the note shows on its card, not twice
  await tap($("back")); await advance(100); await tap($("tileVideos")); await tap($("selBtn")); await tap(findAll($("videoList"), ".co-row").find((b) => txt(find(b, ".co-t")) === "Leg Press")); await tap($("selTrash")); await askYes();   // its live twin's chat deleted (her videos on the Videos page, v353: one row): the kept copy goes with it
  out.keptNotes.twin = { kept: (maps.clients.get("c1").notes.kept || []).map((k) => k.id), posts: (maps.trainings.get("k1").rows[1].posts || []).map((p) => p.id) }; }
{ // check round 3 (lens r3): after a Restore of an older backup, her card note on the restored workout has older words than its kept copy (R2D-5 shows both); Select on the kept one
  seed(); const d10 = daysLater(today(), -10);
  maps.trainings.set("k3", { id: "k3", clientId: "c1", title: "Legs", date: d10, createdAt: "2026-10-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [ROW({ id: "kr1", name: "Back Squat", clientNote: "Knee hurts on the way down.", clientNoteBy: "client", clientNoteAt: new Date(d10 + "T10:00:00").toISOString() })] });
  const c = maps.clients.get("c1"); c.notes = { ...c.notes, kept: [{ id: "row/k3/kr1", at: new Date(daysLater(today(), -9) + "T10:00:00").toISOString(), text: "Knee hurts on the way down, worse on the left.", by: "client", exercise: "Back Squat", workout: { id: "k3", title: "Legs", date: d10 } }] };
  fns.render(); await tap($("tileNotes"));
  const knee = () => findAll($("noteList"), ".co-row").filter((b) => txt(b).includes("Knee hurts"));
  out.r3 = { rows: knee().map((b) => txt(find(b, ".co-t")) + (txt(b).includes("Workout Deleted") ? " [Workout Deleted]" : "")) };
  await tap($("selBtn")); await tap(knee().find((b) => txt(b).includes("Workout Deleted")));
  out.r3.ticked = { foot: txt($("selWords")), rowsTicked: knee().filter((b) => find(b, ".sel-c.on")).map((b) => txt(find(b, ".co-t"))) };
  await tap($("selTrash")); out.r3.ask = { title: txt($("askTitle")), text: txt($("askText")), yes: txt($("askYes")) };
  await askYes();
  out.r3.after = { herCardNote: maps.trainings.get("k3").rows[0].clientNote || null, kept: (maps.clients.get("c1").notes.kept || []).map((k) => k.text), cardSaved: maps.dirty.has("trainings/k3") };
}
{ // the same, Select on the live card note (her older words): the kept copy with her newer words stays
  seed(); const d10 = daysLater(today(), -10);
  maps.trainings.set("k3", { id: "k3", clientId: "c1", title: "Legs", date: d10, createdAt: "2026-10-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [ROW({ id: "kr1", name: "Back Squat", clientNote: "Knee hurts on the way down.", clientNoteBy: "client", clientNoteAt: new Date(d10 + "T10:00:00").toISOString() })] });
  const c = maps.clients.get("c1"); c.notes = { ...c.notes, kept: [{ id: "row/k3/kr1", at: new Date(daysLater(today(), -9) + "T10:00:00").toISOString(), text: "Knee hurts on the way down, worse on the left.", by: "client", exercise: "Back Squat", workout: { id: "k3", title: "Legs", date: d10 } }] };
  fns.render(); await tap($("tileNotes"));
  const knee = () => findAll($("noteList"), ".co-row").filter((b) => txt(b).includes("Knee hurts"));
  await tap($("selBtn")); await tap(knee().find((b) => !txt(b).includes("Workout Deleted")));
  out.r3live = { foot: txt($("selWords")), rowsTicked: knee().filter((b) => find(b, ".sel-c.on")).length };
  await tap($("selTrash")); out.r3live.ask = txt($("askTitle")); await askYes();
  out.r3live.after = { herCardNote: maps.trainings.get("k3").rows[0].clientNote || null, kept: (maps.clients.get("c1").notes.kept || []).map((k) => k.text) };
}
// 10. v341 (his ask and "Build it", 4 Dec 2026): a message that comes in while the app is open slides up as a banner from the foot; a swipe down or 5 seconds
// take it away, unread; a tap opens it, and then it is read; Show Conversation opens the exercise's conversation (another client's on her page, Back to the page left)
{ const qs0 = document.querySelector; document.querySelector = (sel) => (/crop-view|sheet-bg/.test(String(sel)) ? null : qs0.call(document, sel));   // (the stand-in answers every look-up with an element: no sheet or photo framing is up here)
  seed(); $("vLogin").hidden = true; for (const id of ["msgBanner", "msgDim"]) $(id).hidden = true;
  maps.clients.set("c2", { id: "c2", name: "Jane Sample", email: "jane@example.com", unit: "kg", notes: NOTES() });
  maps.trainings.set("w2", { id: "w2", clientId: "c2", title: "Upper", date: today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [ROW({ id: "j1", name: "Calf raise" })] });
  app.set({ syncedOnce: true }); fns.bnNews(); const known0 = fns.bnState();   // the first sync: what was unread already is no news
  const post = (tid, rid, id, text) => { const r = maps.trainings.get(tid).rows.find((x) => x.id === rid); r.posts = [...(r.posts || []), { id, at: new Date(Date.now() - 1000).toISOString(), by: "client", text }]; };
  const st = () => ({ ...fns.bnState(), shown: $("msgBanner").hidden === false, name: txt($("mbName")), msg: txt($("mbMsg")) });
  const seenHas = (cid, id) => (maps.clients.get(cid).seenNotes || []).some((m) => m.includes(id));
  fns.bnNews(); const quiet = fns.bnState().cur;   // no news: no banner
  post("w2", "j1", "pjane0000001", "My left knee hurts on the last set. Should I stop?"); fns.bnNews(); const first = st();
  await advance(5600); const timedOut = { ...st(), unread: !seenHas("c2", "pjane0000001") };   // 5 seconds: away, unread
  post("w1", "r1", "palex0000001", "Felt it in my lower back on set 2."); fns.bnNews(); const second = st();
  fire($("msgBanner"), "pointerdown", { clientY: 800, pointerId: 1, button: 0 }); fire($("msgBanner"), "pointermove", { clientY: 720, pointerId: 1 }); fire($("msgBanner"), "pointerup", { clientY: 720, pointerId: 1 }); await advance(400);
  const swiped = { ...st(), unread: !seenHas("c1", "palex0000001") };   // pulled down: away, unread
  post("w1", "r1", "palex0000002", "Done with the squats."); fns.bnNews();
  fire($("msgBanner"), "pointerdown", { clientY: 800, pointerId: 2, button: 0 }); fire($("msgBanner"), "pointerup", { clientY: 800, pointerId: 2 }); await advance(50);
  const opened = { ...st(), dim: $("msgDim").hidden === false, where: txt($("mbWhere")), full: txt($("mbFull")) };
  await tap($("mbClose")); await advance(400); const closed = { ...st(), read: seenHas("c1", "palex0000002") };   // opened, then closed: read
  app.set({ view: { name: "training", id: "w1" }, renderedTraining: null }); fns.render();
  post("w2", "j1", "pjane0000002", "Can I swap calf raises for jump rope?"); fns.bnNews();
  fire($("msgBanner"), "pointerdown", { clientY: 800, pointerId: 3, button: 0 }); fire($("msgBanner"), "pointerup", { clientY: 800, pointerId: 3 }); await advance(50);
  await tap($("mbGo")); await advance(100); const v = app.get().view;
  const goneTo = { view: v.name + "/" + v.id + "/" + v.from, back: v.back && v.back.name + "/" + v.back.id, up: pageUp(), name: txt($("btName")), read: seenHas("c2", "pjane0000002"), crumb: $("bnCrumb").hidden ? null : txt($("bnCrumbText")) };
  await tap($("back")); await advance(100); const back0 = { view: app.get().view.name + "/" + app.get().view.id, up: pageUp() };
  await tap($("back")); await advance(100); const back1 = { view: app.get().view.name + "/" + app.get().view.id, up: pageUp(), tab: app.get().tab };
  await tap($("back")); await advance(100); const back2 = { view: app.get().view.name + "/" + app.get().view.id };
  // his layout (pick A): the title between the cross and the conversation; his answer typed in the opened message goes on the exercise; the "‹ Alex · Legs" link goes straight back
  post("w2", "j1", "pjane0000003", "Thanks!"); fns.bnNews(); fire($("msgBanner"), "pointerdown", { clientY: 800, pointerId: 5, button: 0 }); fire($("msgBanner"), "pointerup", { clientY: 800, pointerId: 5 }); await advance(50);
  const head = { t1: txt($("mbT1")), t2: txt($("mbT2")), place: $("mbText").placeholder, send: $("mbSend").disabled };
  $("mbText").value = "Great, see you Monday."; fire($("mbText"), "input"); const sendOn = !$("mbSend").disabled; await tap($("mbSend")); await advance(400);
  const answered = { sendOn, answers: (maps.trainings.get("w2").rows.find((x) => x.id === "j1").answers || []).map((a) => a.text), shown: $("msgBanner").hidden === false, read: seenHas("c2", "pjane0000003"), dirty: maps.dirty.has("trainings/w2") };
  app.set({ tab: "workouts" }); post("w2", "j1", "pjane0000004", "One more question."); fns.bnNews(); fire($("msgBanner"), "pointerdown", { clientY: 800, pointerId: 6, button: 0 }); fire($("msgBanner"), "pointerup", { clientY: 800, pointerId: 6 }); await advance(50);
  await tap($("mbGo")); await advance(100); await tap($("bnCrumb")); await advance(100); const crumbed = { view: app.get().view.name + "/" + app.get().view.id, up: pageUp(), tab: app.get().tab };   // (the v341 check, F1: the tab he was on comes back with the page)
  // the detail check (his "I never see the bubble", 4 Dec 2026): a message that comes while a box has the keyboard waits, unread, as long as it takes, and comes up once the keyboard is gone; put away meanwhile, never
  app.set({ view: { name: "training", id: "w1" }, renderedTraining: null }); fns.render(); const typingBox = { tagName: "INPUT", type: "text", readOnly: false };
  document.activeElement = typingBox; post("w2", "j1", "pjane0000005", "While you type: 100 next?"); fns.bnNews(); await advance(30000);
  const typingWait = { shown: $("msgBanner").hidden === false, cur: fns.bnState().cur, unread: !seenHas("c2", "pjane0000005") };
  document.activeElement = document.body; await advance(2000); const afterTyping = { shown: $("msgBanner").hidden === false, cur: fns.bnState().cur }; await advance(5600);
  document.activeElement = typingBox; post("w2", "j1", "pjane0000006", "Put away meanwhile."); fns.bnNews(); await advance(3000);
  document.visibilityState = "hidden"; for (const f of docH.visibilitychange || []) f(); await advance(60000); document.visibilityState = "visible"; for (const f of docH.visibilitychange || []) f();
  document.activeElement = document.body; await advance(3000); const putAway = { shown: $("msgBanner").hidden === false, cur: fns.bnState().cur, unread: !seenHas("c2", "pjane0000006") };
  // the owner's iPhone, 4 Dec 2026: put away with the keyboard up, the page came back with its bottom bars in the middle; the box is let go as the app is put away, its words kept
  const box = { tagName: "TEXTAREA", type: "", readOnly: false, value: "Keep the elbows in", blurred: 0, blur() { this.blurred++; if (document.activeElement === this) document.activeElement = document.body; } };
  document.activeElement = box; document.visibilityState = "hidden"; for (const f of docH.visibilitychange || []) f();
  const letGo = { blurred: box.blurred, away: document.activeElement === document.body, words: box.value }; document.visibilityState = "visible"; for (const f of docH.visibilitychange || []) f(); await advance(600);
  post("w2", "j1", "pjane0000008", "Pull test."); fns.bnNews(); fire($("msgBanner"), "pointerdown", { clientY: 100, pointerId: 9, button: 0 }); fire($("msgBanner"), "pointermove", { clientY: 160, pointerId: 9 }); fire($("msgBanner"), "pointerup", { clientY: 160, pointerId: 9 }); await advance(50);
  const pulled = { open: fns.bnState().open }; await tap($("mbClose")); await advance(400);   /* v344 (his ask): a pull down opens it, as a tap does */
  post("w2", "j1", "pjane0000009", "Lost lift test."); fns.bnNews(); fire($("msgBanner"), "pointerdown", { clientY: 100, pointerId: 10, button: 0 }); fire($("msgBanner"), "pointermove", { clientY: 20, pointerId: 10 }); for (const f of winH.touchend || []) f({ touches: [] }); await advance(400);
  const lostLift = { ...st(), unread: !seenHas("c2", "pjane0000009"), style: $("msgBanner").style.transform || "" };   /* v344, the simulator: a swipe up whose lift never reached the banner left it held off the top; the finger's lift ends it (away, unread) */
  out.banner = { known0: known0.known, quiet, first, timedOut, second, swiped, opened, closed, goneTo, back0, back1, back2, head, answered, crumbed, typingWait, afterTyping, putAway, letGo, pulled, lostLift };
  // her app: his answer comes in
  seed({ client: true }); $("vLogin").hidden = true; for (const id of ["msgBanner", "msgDim"]) $(id).hidden = true;
  app.set({ syncedOnce: true, view: { name: "training", id: "w1" }, renderedTraining: null }); fns.render(); fns.bnNews();
  const r1 = maps.trainings.get("w1").rows[0]; r1.answers = [{ id: "answer0000001", at: new Date(Date.now() - 1000).toISOString(), text: "Keep your back flat on the last two reps." }]; fns.bnNews(); const her = st();
  fire($("msgBanner"), "pointerdown", { clientY: 800, pointerId: 4, button: 0 }); fire($("msgBanner"), "pointerup", { clientY: 800, pointerId: 4 }); await advance(50);
  await tap($("mbClose")); await advance(400); out.bannerHer = { ...her, read: fns.herSeenNow ? fns.herSeenNow().includes("ans/w1/r1/answer0000001") : null };
  r1.answers.push({ id: "answer0000002", at: new Date(Date.now() - 500).toISOString(), text: "And breathe out on the way up." }); fns.bnNews(); fire($("msgBanner"), "pointerdown", { clientY: 800, pointerId: 7, button: 0 }); fire($("msgBanner"), "pointerup", { clientY: 800, pointerId: 7 }); await advance(50);
  const herBox = { place: $("mbText").placeholder, readOnly: !!$("mbText").readOnly, sendHidden: !!$("mbSend").hidden };
  $("mbText").value = "Thanks, will do"; fire($("mbText"), "input"); await tap($("mbSend")); await advance(400);   /* v344 (his ask): she answers in it as he does: a note on that exercise */
  out.bannerHerNote = { ...herBox, posts: (r1.posts || []).filter((p) => p.by === "client").map((p) => p.text), shown: $("msgBanner").hidden === false, read: fns.herSeenNow().includes("ans/w1/r1/answer0000002") };
  { // round 6 (F1): her exercise already holds 20 notes and videos (the most): her words typed in the banner are not lost (the server would refuse a 21st and the phone drop it unsaid); her sheet says why, her words kept as its draft
    r1.posts = Array.from({ length: 20 }, (_, k) => ({ id: "pfull" + String(k).padStart(7, "0"), at: new Date(Date.now() - 60000 + k).toISOString(), by: "client", text: "note " + k }));
    r1.answers.push({ id: "answer0000003", at: new Date(Date.now() - 100).toISOString(), text: "Send me one more." }); fns.bnNews(); fire($("msgBanner"), "pointerdown", { clientY: 100, pointerId: 11, button: 0 }); fire($("msgBanner"), "pointerup", { clientY: 100, pointerId: 11 }); await advance(50);
    $("mbText").value = "Here it is"; fire($("mbText"), "input"); await tap($("mbSend")); await advance(400);
    const sh = fns.postSheetNow(); out.bannerHerFull = { posts: r1.posts.length, shown: $("msgBanner").hidden === false, sheet: !!sh, why: findAll($("psBody"), ".ps-meta").map((n) => txt(n)).find((w) => /holds 20/.test(w)) || null };
    if (sh) fns.closePosts(); r1.posts.shift(); fns.openPosts(maps.trainings.get("w1"), { rows: [r1] }); const sh2 = fns.postSheetNow(); out.bannerHerFull.kept = sh2 && sh2.chat && !$("psChatBar").hidden ? $("psChatText").value : null; fns.closePosts();   // one deleted: her words are back in her chat's send bar (v346: the chat's one draft)
  }
  { // round 6 (F2): the keyboard up (the visual viewport 300 shorter than the page): an opened message that fits stays 4 under the top; one taller than the room above the keyboard sits with its foot on it (as v343), so the box and Send stay in sight
    r1.answers.push({ id: "answer0000004", at: new Date(Date.now() - 50).toISOString(), text: "A long one." }); fns.bnNews(); fire($("msgBanner"), "pointerdown", { clientY: 100, pointerId: 12, button: 0 }); fire($("msgBanner"), "pointerup", { clientY: 100, pointerId: 12 }); await advance(50);
    const b = $("msgBanner"), ta = $("mbText"), at = (h, vh, off) => { b.offsetHeight = h; VV.height = vh; VV.offsetTop = off; for (const f of VV.H.resize || []) f(); return b.style.top || ""; };
    document.activeElement = ta;
    out.bannerLift = { fits: at(160, 574, 0), fitsPanned: at(160, 574, 50), tall: at(400, 300, 0), tallPanned: at(400, 300, 50) };
    document.activeElement = document.body; b.offsetHeight = 42; VV.height = 874; VV.offsetTop = 0; for (const f of VV.H.resize || []) f(); await tap($("mbClose")); await advance(400);
  }
  { // round 6 (F3): a finger's tap opens it, and that tap's own click (Chrome on a phone aims it at what is under the finger now: Close at the top left, Show Conversation at the top right) is eaten; a press after it closes as before
    r1.answers.push({ id: "answer0000005", at: new Date(Date.now() - 50).toISOString(), text: "Tap test." }); fns.bnNews();
    fire($("msgBanner"), "pointerdown", { clientY: 30, pointerId: 13, button: 0, pointerType: "touch" }); fire($("msgBanner"), "pointerup", { clientY: 30, pointerId: 13, pointerType: "touch" });
    fire($("mbClose"), "click", { isTrusted: true, detail: 1, stopImmediatePropagation() { this.stopped = true; } }); const sameTap = { ...fns.bnState(), shown: $("msgBanner").hidden === false };
    await advance(400); fire($("mbClose"), "click", { isTrusted: true, detail: 1, stopImmediatePropagation() { this.stopped = true; } }); await advance(400); out.bannerTap = { sameTap, later: { ...fns.bnState(), shown: $("msgBanner").hidden === false } };
  }
  document.querySelector = qs0;
}
out.rejected = rejected;
{ // v353 (his asks of 5 Dec 2026: "keep them in the same chat and not as individual ones"; "organized by the specific exercise in the specific workout"; "Ok show in both ... also in the chat, let me delete individual notes")
  seed(); const w = maps.trainings.get("w1"), nowMs = Date.now(), step = Math.max(1, Math.min(6e4, Math.floor((nowMs - new Date(nowMs).setHours(0, 0, 0, 0)) / 60))), iso = (m) => new Date(nowMs - m * step).toISOString();   /* m minutes ago, or less in the first hour after midnight so every one stays today (the list heads them "Today": a full run at 12:30 am, 15 Dec 2026, read "Yesterday") */
  w.rows = [ROW({ id: "s1", label: "1a", name: "Romanian deadlift", posts: [{ id: "avpost00030", at: iso(50), by: "client", text: "Lower back tight." }, { id: "avpost00031", at: iso(40), by: "client", text: "Is this deep enough?", video: { secs: 12, w: 406, h: 720, type: "mp4" } }], answers: [{ id: "ans0000030", at: iso(30), text: "Yes, stop there." }] }),
    ROW({ id: "s2", label: "1b", name: "Walking Lunge", posts: [{ id: "avpost00032", at: iso(20), by: "client", text: "Knee clicked." }] })];
  fns.render(); await tap($("tileNotes"));
  const rows = (list) => findAll($(list), ".co-row").map((b) => [txt(find(b, ".co-t")), txt(find(b, ".co-l")), txt(find(b, ".co-chat"))].join(" | "));
  out.v353 = { notes: rows("noteList"), heads: findAll($("noteList"), ".co-head").map(txt) };
  { const t0 = tiles(), own = maps.clients.get("c1").notes.log.length; out.v353.tiles = { notes: t0.notes, videos: t0.videos, own }; }   /* v353 (his pick: "Just count chats"): the tiles count chats (and his own notes one by one) */
  await tap($("back")); await advance(100); await tap($("tileVideos")); out.v353.videos = rows("videoList");
  await tap($("back")); await advance(100); await tap($("tileNotes"));
  await tap(findAll($("noteList"), ".co-row").find((b) => txt(find(b, ".co-t")) === "Romanian Deadlift")); out.v353.opened = pageUp();
  const hers = findAll($("postThread"), ".th-b").find((b) => b.classList.contains("them"));   // her first words, "Lower back tight." (the stand-in keeps only the "Alex: " part's text)
  out.v353.holdable = !!hers && hers.classList.contains("th-hold");
  if (hers) { const items = typeof hers._ctx === "function" ? hers._ctx() : []; out.v353.menu = items.map((x) => x.label); const del = items.find((x) => x.label === "Delete"); if (del) del.onPick(); await advance(100); out.v353.ask = { up: !$("askSheet").hidden, title: txt($("askTitle")), text: txt($("askText")) }; await askYes(); }   /* v363: a hold (or a right-click) brings its menu, and its Delete asks */
  const r1 = maps.trainings.get("w1").rows[0]; out.v353.gone = { posts: (r1.posts || []).map((p) => p.id), postsGone: r1.postsGone || [], answers: (r1.answers || []).map((a) => a.id), dirty: maps.dirty.has("trainings/w1") };
}
{ // check round 41: Delete Chat and what its question counted; the words of a chat's row
  const iso = (m) => new Date(Date.now() - m * 6e4).toISOString(), VID = { secs: 12, w: 406, h: 720, type: "mp4" };
  const lines = (list) => findAll($(list), ".co-row").map((b) => [txt(find(b, ".co-l")), txt(find(b, ".co-chat"))].join(" | "));
  out.r41 = {};
  seed(); maps.trainings.get("w1").rows = [ROW({ id: "s1", name: "Back Squat", posts: [{ id: "avpost00070", at: iso(60), by: "client", text: "First." }] })];
  fns.render(); await tap($("tileNotes")); await tap($("selBtn")); await tap(findAll($("noteList"), ".co-row")[0]); await tap($("selTrash")); const ask1 = txt($("askText"));
  maps.trainings.set("w1", JSON.parse(JSON.stringify(maps.trainings.get("w1")))); maps.trainings.get("w1").rows[0].posts.push({ id: "avpost00071", at: iso(1), by: "client", text: "Sent while he was asked." });   // a sync under the question
  await askYes(); out.r41.sync = { ask: ask1, posts: (maps.trainings.get("w1").rows[0].posts || []).map((p) => p.id), gone: maps.trainings.get("w1").rows[0].postsGone };
  seed(); maps.trainings.get("w1").rows = [ROW({ id: "s1", name: "Back Squat", posts: [{ id: "avpost00072", at: iso(60), by: "client", text: "First." }] })];
  fns.render(); await tap($("tileNotes")); { const li = findAll($("noteList"), "li").find((x) => x._ctx); li._ctx().find((m) => m.label === "Delete").onPick(); await advance(100); const ask2 = txt($("askText"));
    maps.trainings.get("w1").rows[0].posts.push({ id: "avpost00073", at: iso(1), by: "client", text: "Sent while he was asked." }); await askYes(); out.r41.swipe = { ask: ask2, posts: (maps.trainings.get("w1").rows[0].posts || []).map((p) => p.id), gone: maps.trainings.get("w1").rows[0].postsGone }; }
  seed(); maps.trainings.get("w1").rows = [ROW({ id: "s1", name: "Back Squat", clientNote: "Belt on from 225.", clientNoteBy: "coach", clientNoteAt: iso(5) })];
  fns.render(); await tap($("tileNotes")); const hisRow = lines("noteList")[0]; await tap($("selBtn")); await tap(findAll($("noteList"), ".co-row")[0]); await tap($("selTrash")); out.r41.his = { row: hisRow, ask: txt($("askText")) }; fire(document.body, "keydown", { key: "Escape" }); await advance(400);
  seed(); { const c = maps.clients.get("c1"), d = daysLater(today(), -12), at = new Date(Date.now() - 12 * 864e5).toISOString(); delete maps.trainings.get("w1").rows[0].clientNote;
    c.notes = { ...c.notes, kept: [{ id: "row/kx/kr1", at, text: "Belt on from 225 up.", by: "coach", exercise: "Back Squat", workout: { id: "kx", title: "Lower", date: d } }, { id: "post/kx/kr1/avpost00050", at: new Date(Date.parse(at) + 6e4).toISOString(), text: "Is the belt needed?", by: "client", exercise: "Back Squat", workout: { id: "kx", title: "Lower", date: d } }] }; }
  fns.render(); await tap($("tileNotes")); out.r41.kept = lines("noteList"); await tap($("back")); await advance(100);
  { const old = daysLater(today(), -45), oat = (h) => new Date(Date.now() - 45 * 864e5 + h * 36e5).toISOString();
    maps.trainings.get("w1").rows = [ROW({ id: "s1", name: "Back Squat", posts: [{ id: "avpost00110", at: iso(30), by: "client", text: "Form?" }], answers: [{ id: "ans0000110", at: iso(20), text: "Watch this.", video: VID }] })];
    maps.trainings.set("o9", { id: "o9", clientId: "c1", title: "Lower", date: old, createdAt: "2026-10-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [ROW({ id: "g1", name: "Goblet Squat", posts: [{ id: "avpost00060", at: oat(0), by: "client", text: "", video: VID }, { id: "avpost00061", at: oat(1), by: "client", text: "", video: VID }] })] }); }
  fns.render(); await tap($("tileVideos")); out.r41.vids = lines("videoList"); await tap($("back")); await advance(100);
  seed(); maps.trainings.get("w1").rows = [ROW({ id: "s1", name: "Back Squat", posts: [{ id: "avpost00140", at: iso(3), by: "client", text: "Is this deep enough?", video: VID }] })];   // R41-6: her new video with words, his Only you side up
  fns.render(); await tap($("tileNotes")); await tap($("coachOwn")); out.r41.withDot = !$("coachWithDot").hidden;
}
{ // check round 42: the With switch's dot whatever the filter (hidden on his Only you side); a gone video with words says so to VoiceOver on Videos
  out.r42 = {}; seed(); const c = maps.clients.get("c1"); fns.render(); await tap($("tileNotes")); fns.gymFilterSet("gym", "c1"); fns.render(); await tap($("coachOwn")); out.r42.withDot = { gym: !$("coachWithDot").hidden, news: fns.clientNews(c).notes.length };
  seed(); { const old = daysLater(today(), -45), oat = new Date(Date.now() - 45 * 864e5).toISOString(); delete maps.trainings.get("w1").rows[0].clientNote;
    maps.trainings.set("o9", { id: "o9", clientId: "c1", title: "Lower", date: old, createdAt: "2026-10-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [ROW({ id: "g1", name: "Goblet Squat", posts: [{ id: "avpost00230", at: oat, by: "client", text: "Depth ok?", video: { secs: 12, w: 406, h: 720, type: "mp4" } }] })] }); }
  fns.render(); await tap($("tileVideos")); out.r42.gone = findAll($("videoList"), ".co-row").map((b) => String(b.attrs["aria-label"]).split(", ").slice(2).join(", "));
}
console.log(JSON.stringify(out));
