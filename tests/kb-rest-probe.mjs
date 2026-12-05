// Run by kb-drag.test.js in its own process (check round 23): a finger resting on the conversation past the keys' rise keeps the newest at its lift;
// the keys going (or another height) after he scrolled up to read leave the words where he reads them (pin only when at the newest then).
// The stand-ins are kb-tap-probe.mjs's: the conversation's height shrinking as the keys come up, the scroll clamped as a page clamps it.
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
  "vClientCard", "vPersonal", "vUnits", "vPlanAccess", "vPrivacy", "vGoals", "vNote", "vSettings", "cardName", "cardEmailLine", "cardGoalsVal", "cardUnitsVal", "cardPlanVal", "cardHealthLine", "cardHealthNote", "privacyIntro", "accessFoot",
  "cardPersonal", "cardUnits", "cardPlanAccess", "cardPrivacy", "cardGoals", "meGoals", "meGoalsVal", "goalsIntro", "goalsWeek", "goalsWeekVal", "goalsText",
  "goalX", "goalIntro", "goalMinus", "goalPlus", "goalNum", "goalUnit", "goalSet", "goalOff", "pgWeekN", "pgWeekUnit", "pgAvg", "pgWeek", "notesBadge",
  "selBtn", "selFoot", "selWords", "selTrash", "vKept", "keptName", "keptSub", "keptText", "keptBy", "keptWhy", "keptDel", "vPost", "postThread", "barThread", "btName", "btSub", "postCompose", "pcText", "pcSend", "msgBanner", "msgDim", "mbAv", "mbName", "mbWhen", "mbWhere", "mbMsg", "mbFull", "mbVid", "mbGo", "mbClose", "mbSay", "vLogin", "mbT1", "mbT2", "mbText", "mbSend", "bnCrumb", "bnCrumbText"]) recorder(id);   // (v341: the message banner)   // (v339: the conversation, its name at the top)   // (v337 step 2: Select, and a note kept from a deleted workout)
const goalSheet = recorder("goalSheet", { hidden: true });
byId.get("coachSeg").append(byId.get("coachWith"), byId.get("coachOwn")); byId.get("coachWith").dataset.side = "with"; byId.get("coachOwn").dataset.side = "own";
goalSheet.append(...["goalX", "goalIntro", "goalMinus", "goalNum", "goalPlus", "goalUnit", "goalSet", "goalOff"].map((x) => byId.get(x)));
for (const x of ["goalMinus", "goalPlus", "coachWith", "coachOwn", "noteSave", "noteDel", "addBtn", "tileGoals", "tileNotes", "tileVideos", "unreadClear", "selBtn", "selTrash", "keptDel"]) byId.get(x).tagName = "BUTTON";
byId.get("cNotes").tagName = "TEXTAREA"; byId.get("goalsText").tagName = "TEXTAREA"; byId.get("pcText").tagName = "TEXTAREA";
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
const pageUp = () => ["vClientCard", "vPersonal", "vUnits", "vPlanAccess", "vPrivacy", "vGoals", "vNote", "vPost", "vSettings", "vCoachNotes", "vCoachVideos"].filter((x) => !$(x).hidden);   // (v339: the conversation too)
const urRows = () => findAll($("unreadList"), ".co-row").map((b) => { const ic = find(b, ".ur-ic"); return [ic ? String(ic.className).replace("ur-ic ", "") : "vid", txt(find(b, ".co-t")), txt(find(b, ".co-l"))].join(" | "); });
const tiles = () => ({ goals: txt($("tileGoalsN")), notes: txt($("tileNotesN")), videos: txt($("tileVideosN")), labels: ["tileGoals", "tileNotes", "tileVideos"].map((x) => $(x).attrs["aria-label"]) });
const NEWS = () => {                                                       // what she did since he last looked: finished yesterday, skipped an hour ago (Sick), missed the day before yesterday; and what is no news
  const td = today(), y1 = daysLater(td, -1), y2 = daysLater(td, -2), T = (id, title, extra) => maps.trainings.set(id, { id, clientId: "c1", title, date: td, createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [ROW({ id: id + "r" })], ...extra });
  T("f1", "Done yesterday", { date: y1, completedAt: new Date(y1 + "T18:00:00").toISOString(), completedBy: "client", rows: [ROW({ id: "f1r", setsDone: 4, done: true }), ROW({ id: "f1r2", label: "2", name: "Lunge" })] });
  T("s1", "Upper body", { skippedAt: new Date(Date.now() - 3600000).toISOString(), skipReason: "Sick" });
  T("m1", "Pull", { date: y2 });
  T("m0", "Old miss", { date: "2026-11-20" }); T("s0", "Old skip", { date: "2026-11-25", skippedAt: "2026-11-25T18:00:00.000Z" }); T("m2", "Logged later", { date: y1, createdAt: new Date().toISOString() });   // before the release, or planned after its day: no news
  T("p1", "Next week", { date: daysLater(td, 5) });
  app.set({ renderedTraining: null }); fns.render(); return { y2 };
};
const askYes = async () => { await advance(400); fire($("askYes"), "click", { detail: 1 }); await advance(400); };
const out = {};
const qs0 = document.querySelector; document.querySelector = (sel) => (/crop-view|sheet-bg/.test(String(sel)) ? null : qs0.call(document, sel));
const addPost = (tid, rid, id, text) => { const r = maps.trainings.get(tid).rows.find((x) => x.id === rid); r.posts = [...(r.posts || []), { id, at: new Date(Date.now() - 1000).toISOString(), by: "client", text }]; };
const openBanner = async () => { fire($("msgBanner"), "pointerdown", { clientY: 800, pointerId: 9, button: 0 }); fire($("msgBanner"), "pointerup", { clientY: 800, pointerId: 9 }); await advance(50); };
let n = 0; const news = (text) => { addPost("w1", "r1", "py" + String(++n).padStart(9, "0"), text); fns.bnNews(); };
const ans = () => (maps.trainings.get("w1").rows[0].answers || []).map((a) => a.text);
const R = {};
const raf0 = globalThis.requestAnimationFrame; globalThis.requestAnimationFrame = (f) => setTimeout(f, 16);
const openConv = async () => { seed(); $("vLogin").hidden = true; for (const id of ["msgBanner", "msgDim"]) $(id).hidden = true; app.set({ syncedOnce: true }); fns.render(); fns.bnNews(); news("Her first"); await tap($("tileNotes")); await tap(findAll($("noteList"), ".co-row")[0]); return pageUp(); };
const T1 = (y) => ({ touches: [{ clientX: 200, clientY: y }], changedTouches: [{ clientX: 200, clientY: y }], cancelable: true });
const UP = { touches: [], changedTouches: [{ clientX: 200, clientY: 480 }], cancelable: true };
const th = $("postThread"), pc = $("postCompose"), pt = $("pcText");
{ let st = 0; Object.defineProperty(th, "scrollTop", { get: () => st, set: (v) => { st = Math.max(0, Math.min(Number(v) || 0, (th.scrollHeight || 0) - (th.clientHeight || 0))); }, configurable: true }); }   // a page clamps a scroll to what there is
// round 22: a touch on the conversation that scrolls nothing (a tap) while the keys come up at the newest: does the newest end just above the box?
{ const cs = th.style; Object.defineProperty(th, "clientHeight", { get: () => 800 - (parseFloat(cs.bottom) || 0), configurable: true }); Object.defineProperty(th, "scrollHeight", { get: () => 2000 + (parseFloat(cs.paddingBottom) || 0), configurable: true }); }
const userScroll = (v) => { th.scrollTop = v; fire(th, "scroll"); };   // his own scroll (iOS tells the page)
const keysUp = async () => { await openConv(); pc.rect = { top: 470, bottom: 538, left: 0, right: 402, width: 402, height: 68 }; pt.focus(); VV.height = 874 - 336; for (const f of VV.H.resize || []) f(); };
const rec = () => { const fr = []; const r1 = globalThis.requestAnimationFrame; globalThis.requestAnimationFrame = (f) => setTimeout(() => { f(); fr.push(th.scrollTop); }, 16); return { fr, done: () => { globalThis.requestAnimationFrame = r1; } }; };
// 1. keys up at the newest (pin); a finger rests on the conversation from 60 ms and lifts at liftAt (ms after the resize), never scrolling
async function rest(liftAt) {
  await keysUp(); await advance(60); fire(th, "touchstart", T1(300)); await advance(liftAt - 60); fire(th, "touchend", UP); await advance(900);
  return { own: th.classList.contains("kb-own"), top: th.scrollTop, max: th.scrollHeight - th.clientHeight };
}
// 2. keys up at the newest; he scrolls up to the oldest and reads; the keys go with no finger (the accessory bar's Done)
async function readUpThenDone() {
  await keysUp(); await advance(900); const atNewest = th.scrollTop; NOW += 500; userScroll(0); NOW += 2000; await advance(0);
  const R = rec(); const sc = []; const st0 = globalThis.scrollTo; globalThis.scrollTo = (...a) => sc.push(a[1]);
  VV.height = 874; for (const f of VV.H.resize || []) f(); await advance(1500); globalThis.scrollTo = st0; R.done();
  return { atNewest, frames: R.fr.filter((v, i, a) => i === 0 || v !== a[i - 1]), pageScroll: sc };
}
// 3. the same, the keys put away by a drag from the conversation's top (a bounce: nothing scrolls), the finger lifted 100 ms into the ride
async function dragAtTop() {
  await keysUp(); await advance(900); NOW += 500; userScroll(0); NOW += 2000; await advance(0);
  fire(th, "touchstart", T1(200)); for (let y = 200; y < 480; y += 20) { await advance(16); fire(th, "touchmove", T1(y + 20)); }
  const blurred = document.activeElement !== pt; const R = rec();
  await advance(40); VV.height = 874; for (const f of VV.H.resize || []) f(); await advance(100); fire(th, "touchend", UP); await advance(1500); R.done();
  return { blurred, frames: R.fr.filter((v, i, a) => i === 0 || v !== a[i - 1]) };
}
// 4. (check round 24) a finger resting through the rise (the newest owed); the keyboard changes height (emoji, the predictive bar) at chAt with the finger still on; lift at liftAt
async function heightChange(chAt, liftAt) {
  await keysUp(); await advance(60); fire(th, "touchstart", T1(300)); await advance(chAt - 60);
  VV.height = 874 - 380; for (const f of VV.H.resize || []) f(); await advance(liftAt - chAt); fire(th, "touchend", UP); await advance(1200);
  return { own: th.classList.contains("kb-own"), top: th.scrollTop, max: th.scrollHeight - th.clientHeight };
}
// 5. (check round 24) keys up at the newest; Done; during the fall a finger scrolls up to the top and rests; the keys come back with it still resting; lift 1 s into the rise
async function reRise() {
  await keysUp(); await advance(900); VV.height = 874; for (const f of VV.H.resize || []) f(); await advance(100);
  fire(th, "touchstart", T1(300)); fire(th, "touchmove", T1(320)); userScroll(0); await advance(16); fire(th, "touchmove", T1(340)); await advance(900);
  const R = rec(); VV.height = 874 - 336; for (const f of VV.H.resize || []) f(); await advance(1000); fire(th, "touchend", UP); await advance(1200); R.done();
  return { frames: R.fr.filter((v, i, a) => i === 0 || v !== a[i - 1]), top: th.scrollTop };
}
// 6. (check round 25) the keys come up away from the newest (he had read back: no pin); he sends (the conversation to the newest) and Done, with no
// scroll of his since the rise: the newest stays just above the box as the keys go, under the home bar's room too (34 + 8 under the field, as a Face ID iPhone)
async function sendThenDone() {
  document.documentElement.scrollHeight = 5000; globalThis.scrollY = 0; pc.cs = { paddingBottom: "42px" }; const oh = pc.offsetHeight; pc.offsetHeight = 86;
  await keysUp(); await advance(900); const before = th.scrollTop; NOW += 2000;
  pt.value = "Nice work today"; fire(pt, "input"); fire($("pcSend"), "touchstart", T1(500)); fire($("pcSend"), "touchend", { ...T1(500), touches: [] }); await advance(50);
  const sent = (maps.trainings.get("w1").rows[0].answers || []).length, kept = document.activeElement === pt; NOW += 1500; await advance(0); pt.blur();
  const gaps = []; const r1 = globalThis.requestAnimationFrame; globalThis.requestAnimationFrame = (f) => setTimeout(() => { f(); if (th.classList.contains("kb-own")) gaps.push(Math.round(th.scrollHeight - th.clientHeight - th.scrollTop)); }, 16);
  VV.height = 874; for (const f of VV.H.resize || []) f(); await advance(1500); globalThis.requestAnimationFrame = r1;
  document.documentElement.scrollHeight = 0; pc.cs = null; pc.offsetHeight = oh;
  return { before, sent, kept, gaps: gaps.filter((v, i, a) => i === 0 || v !== a[i - 1]) };
}
const out3 = { lift300: await rest(300), lift560: await rest(560), lift700: await rest(700), lift1200: await rest(1200), readUpThenDone: await readUpThenDone(), dragAtTop: await dragAtTop(), ch300lift700: await heightChange(300, 700), ch700lift900: await heightChange(700, 900), ch700lift1500: await heightChange(700, 1500), reRise: await reRise(), sendThenDone: await sendThenDone() };
globalThis.requestAnimationFrame = raf0;
console.log(JSON.stringify(out3));
process.exit(0);
