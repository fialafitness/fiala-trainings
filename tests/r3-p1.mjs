// Round 3 check (4 Dec 2026): the waiting banner, run by r3-round3.test.js in its own process (stand-ins from r2-p1.mjs / coaching-probe.mjs). Originally: v335, the owner's picks (2 Dec 2026, after pictures): the Notes tab is called Coaching, with a switch at its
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
  "selBtn", "selFoot", "selWords", "selTrash", "vKept", "keptName", "keptSub", "keptText", "keptBy", "keptWhy", "keptDel", "vPost", "barThread", "btName", "btSub", "postCompose", "msgBanner", "msgDim", "mbAv", "mbName", "mbWhen", "mbWhere", "mbMsg", "mbFull", "mbVid", "mbGo", "mbClose", "mbSay", "vLogin", "mbT1", "mbT2", "mbText", "mbSend", "bnCrumb", "bnCrumbText"]) recorder(id);   // (v341: the message banner)   // (v339: the conversation, its name at the top)   // (v337 step 2: Select, and a note kept from a deleted workout)
const goalSheet = recorder("goalSheet", { hidden: true });
byId.get("coachSeg").append(byId.get("coachWith"), byId.get("coachOwn")); byId.get("coachWith").dataset.side = "with"; byId.get("coachOwn").dataset.side = "own";
goalSheet.append(...["goalX", "goalIntro", "goalMinus", "goalNum", "goalPlus", "goalUnit", "goalSet", "goalOff"].map((x) => byId.get(x)));
for (const x of ["goalMinus", "goalPlus", "coachWith", "coachOwn", "noteSave", "noteDel", "addBtn", "tileGoals", "tileNotes", "tileVideos", "unreadClear", "selBtn", "selTrash", "keptDel"]) byId.get(x).tagName = "BUTTON";
byId.get("cNotes").tagName = "TEXTAREA"; byId.get("goalsText").tagName = "TEXTAREA";
document.body.children = [main, header, whenBg, altSheet, askSheet, goalSheet];
for (const id of ["pcText", "pcSend"]) recorder(id); byId.get("pcText").tagName = "TEXTAREA"; byId.get("pcSend").tagName = "BUTTON"; byId.get("mbText").tagName = "TEXTAREA";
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
// ---- revB: banner walks
let SHEET = null; const qs0 = document.querySelector; document.querySelector = (sel) => (/sheet-bg/.test(String(sel)) ? SHEET : /crop-view/.test(String(sel)) ? null : qs0.call(document, sel));
const V = () => { const v = app.get().view; return [v.name, v.id, v.from || ""].join("/") + (v.back ? " <" + [v.back.name, v.back.id, v.back.from || "", v.back.tab || ""].join("/") : ""); };
const S1 = () => ({ v: V(), up: pageUp().join(","), key: fns.navState().key, tab: app.get().tab, back: $("back").hidden ? null : txt($("backLabel")), crumb: $("bnCrumb").hidden ? null : txt($("bnCrumbText")) });
const addPost = (tid, rid, id, text, extra = {}) => { const r = maps.trainings.get(tid).rows.find((x) => x.id === rid); r.posts = [...(r.posts || []), { id, at: new Date(Date.now() - 1000).toISOString(), by: "client", text, ...extra }]; };
async function back(log, label) { const want = fns.backKey(); await tap($("back")); await advance(100); const s = S1(); s.wanted = want; s.agree = want === s.key; log.push([label, s]); return s; }
const openBanner = async () => { fire($("msgBanner"), "pointerdown", { clientY: 800, pointerId: 9, button: 0 }); fire($("msgBanner"), "pointerup", { clientY: 800, pointerId: 9 }); await advance(50); };
function base() { seed(); $("vLogin").hidden = true; for (const id of ["msgBanner", "msgDim"]) $(id).hidden = true;
  maps.clients.set("c2", { id: "c2", name: "Jane Sample", email: "jane@example.com", unit: "kg", notes: NOTES() });
  maps.trainings.set("w2", { id: "w2", clientId: "c2", title: "Upper", date: today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [ROW({ id: "j1", name: "Calf raise" })] });
  const r = maps.trainings.get("w1").rows[0]; maps.trainings.get("w1").rows.push(ROW({ id: "r2", label: "2", name: "Lunge" }));
  app.set({ syncedOnce: true }); fns.render(); fns.bnNews(); }
let n = 0; const news = (tid, rid, text) => { addPost(tid, rid, "pb" + String(++n).padStart(9, "0"), text); fns.bnNews(); };
const O = {};
const news2 = (tid, rid, text) => { addPost(tid, rid, "pb" + String(++n).padStart(9, "0"), text); fns.render(); fns.bnNews(); };
const rowFor = (re) => findAll($("noteList"), ".co-row").find((b) => re.test(txt(b)));
// ---- round 3: the waiting banner
const typingBox = { tagName: "INPUT", type: "text", readOnly: false };
const seenHas = (cid, id) => (maps.clients.get(cid).seenNotes || []).some((m) => m.includes(id));
const st = () => ({ ...fns.bnState(), shown: $("msgBanner").hidden === false, msg: txt($("mbMsg")), full: txt($("mbFull")) });
const onW1 = () => { app.set({ view: { name: "training", id: "w1" }, renderedTraining: null }); fns.render(); };
// W1: read on another device while it waits (his iPad marks it read; the sync brings c2.seenNotes)
{ base(); onW1(); document.activeElement = typingBox; news("w2", "j1", "Waiting one"); const id = "post/w2/j1/pb" + String(n).padStart(9, "0");
  await advance(4000); const during = st();
  maps.clients.get("c2").seenNotes = [...(maps.clients.get("c2").seenNotes || []), id]; fns.bnNews();
  document.activeElement = document.body; await advance(3000); O.readElsewhere = { during, after: st() }; }
// W2: Clear All on Jane's Coaching tab while it waits (box focus kept: a Mac)
{ base(); onW1(); document.activeElement = typingBox; news("w2", "j1", "Clear me");
  await advance(3000); fns.clearUnread(maps.clients.get("c2")); document.activeElement = document.body; await advance(3000); O.clearAll = { after: st() }; }
// W3: two messages wait: the newer comes up, the older never
{ base(); onW1(); document.activeElement = typingBox; news("w2", "j1", "Older from Jane"); const older = "pb" + String(n).padStart(9, "0"); await advance(3000);
  news("w1", "r2", "Newer from Alex"); await advance(3000);
  document.activeElement = document.body; await advance(2000); const up = st(); await advance(6000); const gone = st(); await advance(20000); const later = st();
  O.twoWaiting = { up, gone, later, olderUnread: !seenHas("c2", older) }; }
// W4: her card note edited while the banner waits
{ base(); onW1(); document.activeElement = typingBox; const r = maps.trainings.get("w2").rows[0];
  r.clientNote = "Knee hurts"; r.clientNoteBy = "client"; r.clientNoteAt = new Date(Date.now() - 1000).toISOString(); fns.bnNews(); await advance(60000);
  r.clientNote = "Knee hurts, I stopped the set. Ice?"; r.clientNoteAt = new Date().toISOString(); fns.bnNews(); await advance(60000);
  document.activeElement = document.body; await advance(2000); const up = st(); await openBanner(); O.edited = { up, opened: st() }; fns.bnHide(true); await advance(400); }
// W5: a banner up, a box focused, a second message waits; the first is opened (Mac: its box has the focus), then closed
{ base(); onW1(); news("w2", "j1", "First"); const a = st(); document.activeElement = typingBox; news("w1", "r2", "Second waits"); await advance(1000);
  await openBanner(); const opened = st(); await advance(4000); const during = st(); await tap($("mbClose")); await advance(400); await advance(2000); const after = st();
  O.openedMac = { a: a.cur, opened: opened.cur, open: opened.open, during: during.cur, after: after.cur, afterShown: after.shown }; fns.bnHide(false); await advance(400); }
// W6: the same on an iPhone (no focus given on open)
{ const ua = navigator.userAgent; navigator.userAgent = "iPhone"; base(); onW1(); news("w2", "j1", "First"); document.activeElement = typingBox; news("w1", "r2", "Second waits"); await advance(1000);
  document.activeElement = document.body; await openBanner(); const opened = st(); await advance(4000); const during = st(); await tap($("mbClose")); await advance(400); await advance(2000); const after = st(); await advance(8000);
  O.openedPhone = { opened: opened.cur, open: opened.open, during: during.cur, after: after.cur, afterShown: after.shown }; navigator.userAgent = ua; }
// W7: sign-out while it waits; he signs in again at once
{ base(); onW1(); document.activeElement = typingBox; news("w2", "j1", "Before sign-out"); await advance(3000);
  let err = null; try { await fns.signOut(); } catch (e) { err = String(e && e.message || e); } await advance(500);
  app.set({ signedIn: true, clientMode: false }); $("vLogin").hidden = true; document.activeElement = document.body; await advance(4000); O.signOut = { err, after: st() }; }
// W8: a question up (S.asking), then a sheet up: it waits, and comes up once they are gone
{ base(); onW1(); app.set({ asking: true }); news("w2", "j1", "Behind a question"); await advance(8000); const q = st(); app.set({ asking: false }); await advance(2000); const q2 = st(); fns.bnHide(false); await advance(400);
  SHEET = { hidden: false }; news("w2", "j1", "Behind a sheet"); await advance(8000); const s1 = st(); SHEET = null; await advance(2000); const s2 = st(); fns.bnHide(false); await advance(400);
  O.heldWait = { q: q.shown, q2: q2.cur, s1: s1.shown, s2: s2.cur }; }
// W9: the same exercise's conversation opened while it waits (his Mac: its box has the focus); then Back
{ base(); onW1(); document.activeElement = typingBox; news("w1", "r2", "Lunge waits"); await advance(3000);
  fns.openPost("w1", "r2", null, null, false); document.activeElement = $("pcText"); await advance(5000); const inConv = st();
  await tap($("back")); await advance(100); document.activeElement = document.body; await advance(3000); O.convWhileWait = { inConv: inConv.shown, after: st(), read: seenHas("c1", "pb" + String(n).padStart(9, "0")) }; }
// W10: her app: her keyboard up, his answer waits; the box let go: it comes up, her box empty and read-only
{ seed({ client: true }); $("vLogin").hidden = true; for (const id of ["msgBanner", "msgDim"]) $(id).hidden = true;
  app.set({ syncedOnce: true, view: { name: "training", id: "w1" }, renderedTraining: null }); fns.render(); fns.bnNews();
  document.activeElement = typingBox; const r1 = maps.trainings.get("w1").rows[0]; r1.answers = [{ id: "answerW10001", at: new Date(Date.now() - 1000).toISOString(), text: "Go 5 lb lighter." }]; fns.bnNews();
  await advance(20000); const during = st(); document.activeElement = document.body; await advance(2000); const up = { ...st(), box: $("mbText").value, ro: !!$("mbText").readOnly };
  O.herWait = { during: during.shown, up }; fns.bnHide(false); await advance(400); }
// W11 (R5): on a template folder of his, Jane's banner > conversation icon > Back
{ base(); const T = "00000000-0000-4000-8000-0000000000f1"; maps.clients.set(T, { id: T, name: "Templates", kind: "templates", folders: [{ id: "F1", name: "Summer block", parent: null, kind: "folder", at: "2026-11-12T10:05:00.000Z" }] });
  app.set({ view: { name: "client", id: T, folder: "F1" }, renderedTraining: null }); fns.render(); const on = S1();
  news2("w2", "j1", "From a folder"); await openBanner(); await tap($("mbGo")); await advance(100); const go = S1();
  const log = [["on", on], ["go", go]]; for (let i = 1; i <= 2; i++) await back(log, "back" + i); O.tplFolder = log; }
// D1: Jane's banner opened, "Use 20 kg" typed, closed on the dim; then Alex's Lunge conversation, then Jane's Calf raise conversation
{ base(); fns.render(); await tap($("tileNotes")); news2("w2", "j1", "Which weight?"); await openBanner(); $("mbText").value = "Use 20 kg"; fire($("mbText"), "input"); await tap($("msgDim")); await advance(400);
  news2("w1", "r2", "Lunge q"); fns.bnHide(false); await advance(400); fns.openPost("w1", "r2", null, null, false); const alex = { pc: $("pcText").value };
  await tap($("back")); await advance(100); fns.openPost("w2", "j1", null, null, false); const jane = { pc: $("pcText").value, send: $("pcSend").disabled };
  O.draftWhere = { alex, jane }; await tap($("back")); await advance(100); }
// D2: Lunge's banner up (not opened); he opens Lunge's conversation from the list (box empty); taps the banner, types, closes it: the words in the conversation's box, its arrow?
{ base(); await tap($("tileNotes")); news2("w1", "r2", "Lunge hurts"); const rowB = rowFor(/Lunge hurts/); await tap(rowB); const conv = { pc: $("pcText").value, send: $("pcSend").disabled, up: pageUp() };
  await openBanner(); const ob = { open: fns.bnState().open, mb: $("mbText").value }; $("mbText").value = "Ice it tonight"; fire($("mbText"), "input"); await tap($("msgDim")); await advance(400);
  O.convUnder = { conv, ob, after: { pc: $("pcText").value, sendDisabled: $("pcSend").disabled, up: pageUp() } }; }
// W12: Jane's banner opened (no keyboard); Alex's message comes, then Alex's second: after Jane's is closed, the newest comes up, the older stays unread
{ base(); onW1(); news("w2", "j1", "Opened one"); await openBanner(); news("w1", "r2", "Older while open"); const older = "pb" + String(n).padStart(9, "0"); await advance(2000);
  news("w1", "r1", "Newer while open"); await advance(3000); const during = st(); await tap($("mbClose")); await advance(400); await advance(2000); const after = st();
  O.whileOpen = { during: { cur: during.cur, open: during.open }, after: after.cur, olderUnread: !seenHas("c1", older) }; fns.bnHide(false); await advance(400); }
console.log(JSON.stringify(O));
