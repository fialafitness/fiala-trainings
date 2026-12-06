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
/* v350: a phone's keys up (336 points, the iOS 27.2 simulator's) and down again; frames 16 ms apart while they ride (the test page's own frames come at once,
   and the ride counts the time) */
const raf0 = globalThis.requestAnimationFrame;
const keysUp = async () => { globalThis.requestAnimationFrame = (f) => setTimeout(f, 16); const th = $("postThread"); th.scrollHeight = 2000; th.clientHeight = 300; VV.height = 874 - 336; for (const f of VV.H.resize || []) f(); await advance(700); return th.classList.contains("kb-own"); };
const keysDown = async () => { VV.height = 874; for (const f of VV.H.resize || []) f(); await advance(700); globalThis.requestAnimationFrame = raf0; };
const SC = []; const st0 = globalThis.scrollTo; globalThis.scrollTo = (x, y) => { SC.push({ y, page: fns.settingsPage().open, ae: document.activeElement === $("pcText") ? "box" : "other" }); };
document.documentElement.scrollHeight = 3000;
const openConv = async () => { seed(); $("vLogin").hidden = true; for (const id of ["msgBanner", "msgDim"]) $(id).hidden = true; app.set({ syncedOnce: true }); fns.render(); fns.bnNews(); news("Her first"); await tap($("tileNotes")); await tap(findAll($("noteList"), ".co-row")[0]); return pageUp(); };
/* A: Send, then Back before 450 ms */
{ R.A = { up: await openConv() }; const pt = $("pcText"); pt.focus(); pt.value = "See you Monday"; fire(pt, "input"); await tap($("pcSend")); await advance(globalThis.BK || 150); SC.length = 0; fire($("back"), "click", { detail: 1 }); await flush(); const afterBack = SC.slice(); R.A.pageAtBack = fns.settingsPage().open; SC.length = 0; await advance(600); R.A.page = fns.settingsPage().open; R.A.afterBack = afterBack; R.A.timer = SC.slice(); }
/* B: Send, then a tap on the box again before 450 ms (the keyboard coming back up) */
{ R.B = { up: await openConv() }; const pt = $("pcText"); pt.focus(); pt.value = "See you Monday"; fire(pt, "input"); await tap($("pcSend")); await advance(150); SC.length = 0; pt.focus(); await advance(600); R.B.timer = SC.slice(); }
/* C: her note arrives by a sync while he types, the keys up: since v347 the conversation scrolls on its own with the keys up, so it shows at once, read
   (as Messages), and the page never scrolls; then the keyboard goes without a Send (the app put away and back) */
{ R.C = { up: await openConv() }; const pt = $("pcText"); pt.focus(); R.C.own = await keysUp(); pt.value = "Half typ"; fire(pt, "input"); SC.length = 0; addPost("w1", "r1", "pz000000001", "Her new one"); R.C.unreadBefore = fns.clientNews(maps.clients.get("c1")).notes.map((x) => x.id); fns.render(); await advance(50);
  R.C.whileTyping = SC.slice(); R.C.atEnd = $("postThread").scrollTop === $("postThread").scrollHeight; R.C.unreadNow = fns.clientNews(maps.clients.get("c1")).notes.map((x) => x.id); await keysDown();
  document.visibilityState = "hidden"; for (const l of L.visibilitychange || []) l.fn({ type: "visibilitychange" }); await advance(100); document.visibilityState = "visible"; for (const l of L.visibilitychange || []) l.fn({ type: "visibilitychange" }); await advance(1000);
  R.C.focus = document.activeElement === pt ? "box" : "other"; R.C.afterKbGone = SC.slice(); R.C.draft = pt.value; R.C.unreadAfter = fns.clientNews(maps.clients.get("c1")).notes.map((x) => x.id); }
/* H: the keys up but not measured yet (the focus's own reads still to come): her note stays unread, the page unscrolled, until the keyboard goes (round 5 F2) */
{ R.H = { up: await openConv() }; const pt = $("pcText"); VV.height = 874 - 336; pt.focus(); pt.value = "Half"; fire(pt, "input"); SC.length = 0; addPost("w1", "r1", "pz000000003", "Third"); fns.render();
  R.H.whileTyping = SC.slice(); R.H.unreadNow = fns.clientNews(maps.clients.get("c1")).notes.map((x) => x.id); VV.height = 874; pt.blur(); await advance(1000);
  R.H.afterKbGone = SC.slice(); R.H.unreadAfter = fns.clientNews(maps.clients.get("c1")).notes.map((x) => x.id); }
/* E: her note arrives while he types (the keys up: shown and read at once); he goes Back without sending: no scroll of the page */
{ R.E = { up: await openConv() }; const pt = $("pcText"); pt.focus(); await keysUp(); pt.value = "Half"; fire(pt, "input"); addPost("w1", "r1", "pz000000002", "Another"); fns.render(); await advance(50); SC.length = 0;
  fire($("back"), "click", { detail: 1 }); await flush(); pt.blur(); await keysDown(); await advance(1000); R.E.page = fns.settingsPage().open; R.E.scrolls = SC.slice(); R.E.unread = fns.clientNews(maps.clients.get("c1")).notes.map((x) => x.id); }
/* G: a plain Send on a phone, the keys up (the owner's case; v350, his pick of 5 Dec 2026: "Keep the keyboard up"), and a second Send typed after it */
{ R.G = { up: await openConv() }; const pt = $("pcText"); pt.focus(); await keysUp(); pt.value = "One"; fire(pt, "input"); SC.length = 0; await tap($("pcSend")); const at0 = SC.length; await advance(600); R.G.first = { atOnce: at0, later: SC.slice(at0), focus: document.activeElement === pt ? "box" : "other" };
  pt.focus(); pt.value = "Two"; fire(pt, "input"); SC.length = 0; await tap($("pcSend")); await advance(600); R.G.second = { scrolls: SC.slice(), answers: ans(), focus: document.activeElement === pt ? "box" : "other" }; await keysDown(); }
/* I: v351 (his ask, 5 Dec 2026): a change that adds nothing (an older note's words edited by a sync) never pulls the page to the newest; a new note still does */
{ R.I = { up: await openConv() }; const r = maps.trainings.get("w1").rows.find((x) => x.id === "r1"), p0 = (r.posts || [])[0]; SC.length = 0; if (p0) p0.text = String(p0.text) + " (edited)"; fns.render(); await advance(50);
  R.I.had = !!p0; R.I.edited = SC.slice(); SC.length = 0; addPost("w1", "r1", "pz000000004", "A new one"); fns.render(); await advance(50); R.I.added = SC.slice(); }
/* J (check round 27): the keys up and iOS slid the page (no own scroll: pk stays null): her new note waits under the keyboard, unread; then a change that adds nothing (her older note edited by a sync): the waiting note must stay unread until the keyboard goes */
{ R.J = { up: await openConv() }; const pt = $("pcText"); VV.offsetTop = 10; VV.height = 874 - 336; pt.focus(); for (const f of VV.H.resize || []) f(); await advance(700); R.J.own = $("postThread").classList.contains("kb-own"); pt.value = "Half"; fire(pt, "input"); SC.length = 0;
  addPost("w1", "r1", "pz000000005", "Under the keys"); fns.render(); await advance(50); R.J.unreadNew = fns.clientNews(maps.clients.get("c1")).notes.map((x) => x.id);
  const r = maps.trainings.get("w1").rows.find((x) => x.id === "r1"), p0 = (r.posts || [])[0]; if (p0) p0.text = String(p0.text) + " (edited)"; fns.render(); await advance(50);
  R.J.unreadAfterEdit = fns.clientNews(maps.clients.get("c1")).notes.map((x) => x.id); R.J.whileTyping = SC.slice(); VV.offsetTop = 0; VV.height = 874; for (const f of VV.H.resize || []) f(); pt.blur(); await advance(1000);
  R.J.afterKbGone = SC.slice(); R.J.unreadAfter = fns.clientNews(maps.clients.get("c1")).notes.map((x) => x.id); }
/* D: an iPad with a keyboard (no trackpad, so no deskOn): Tab to the arrow, Space */
{ R.D = { up: await openConv() }; const pt = $("pcText"); pt.focus(); pt.value = "Keys only"; fire(pt, "input"); const sb = $("pcSend"); sb.tagName = "BUTTON"; sb.focus(); fire(sb, "keydown", { key: " " }); fire(sb, "click", { detail: 0 }); await advance(600);
  R.D.focus = document.activeElement === sb ? "arrow" : document.activeElement === pt ? "box" : "other"; R.D.arrowOff = sb.disabled; R.D.answers = ans(); }
console.log(JSON.stringify(R));
