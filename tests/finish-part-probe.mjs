// Run by finish-part.test.js in its own process. v334, the owner's ask (2 Dec 2026): "a client has a giant set but after first round 2 of the exercises
// hurt so he can chose to skip just those 2 and continue with the remaining 2 .. and obviously he/ she can skip the whole giant set"; his picks after the
// pictures: the exercises listed with Apple's selection circles, Select All, a second button "Skip <superset>" (no "whole"); nothing ticked, Skip is purple
// and Finish selected grey; a tick swaps the colours. The stand-ins and the clock are card-sets-probe.mjs's.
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

for (const id of ["esTitle", "esLead", "esFine", "esGo", "esKeep", "esSkipAll", "esAll", "esPick", "esList", "esReasons"]) recorder(id);
const earlySheet = recorder("earlySheet", { hidden: true });
for (const reason of ["Short on time", "Fatigue", "Discomfort", "Other"]) { const b = mk("button"); b.dataset.reason = reason; b.textContent = reason; byId.get("esReasons").appendChild(b); }
earlySheet.append(...["esTitle", "esLead", "esFine", "esPick", "esReasons", "esGo", "esSkipAll", "esKeep"].map((x) => byId.get(x))); byId.get("esPick").append(byId.get("esAll"), byId.get("esList"));
document.body.children = [main, header, whenBg, altSheet, askSheet, earlySheet];
const app = (await import("../app/main.js")).internals();
const { fns, maps } = app;
const R = (id, label, name, extra = {}) => ({ id, label, name, sets: 3, reps: "10", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], unit: "lb", ...extra });
const two = (w) => ({ weights: [w, w], repsDone: ["10", "10"], setsDone: 2 });   // rounds 1 and 2 logged
const GIANT = () => [R("sq", "1", "Back Squat", { sets: 4, weights: ["135", "155", "155", "155"], repsDone: ["8", "8", "8", "8"], setsDone: 4, done: true }),
  R("g1", "2a", "Romanian deadlift", two("95")), R("g2", "2b", "Walking Lunge", two("30")), R("g3", "2c", "Step-up", two("25")), R("g4", "2d", "Plank", { reps: "45 sec", weights: ["", ""], repsDone: ["45", "45"], setsDone: 2 })];
let TID = "t0", SCENE = 0;   // each scene its own workout: a card's set looked at (setSel) outlives app.reset()
function seed({ client = false, preview = false, rows = GIANT() } = {}) {
  TID = "t" + (++SCENE);
  fire(document.body, "keydown", { key: "Escape" });
  app.reset(); fns.setPreview(false); made.length = 0; rowsEl.replaceChildren();
  app.set({ signedIn: true, clientMode: client, myClientId: client ? "c1" : null, tab: "workouts", templateDraft: null });
  maps.clients.set("c1", { id: "c1", name: "Alex", unit: "lb" });
  maps.trainings.set(TID, { id: TID, clientId: "c1", title: "Legs", date: today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows });
  fns.setPreview(preview); app.set({ view: { name: "training", id: TID }, renderedTraining: null }); fns.render();
  earlySheet.hidden = true; maps.dirty.clear(); document.activeElement = null;
  for (const n of [main, header, whenBg, altSheet]) n.inert = false;
}
const blockOf = (key) => made.filter((x) => classesOf(x).has("block") && x.parent === rowsEl && x.dataset && x.dataset.key === key).pop() || null;
const rowEl = (id) => made.filter((x) => String(x.className).split(" ").includes("row") && x.dataset && x.dataset.id === id && !x.removed).pop() || null;
const look = (id) => { const e = rowEl(id); if (!e) return null; const sh = e.querySelector(".setlog-short"), st = e.querySelector(".short-text"); return { boxes: !e.querySelector(".setlog").hidden, short: sh.hidden ? null : classesOf(st).has("short-done") ? "Done" : st.textContent.replace(/\u00a0/g, " "), grey: classesOf(e).has("out-early") }; };
const early = (key = "2") => findAll(blockOf(key), ".finish-early").find((b) => !classesOf(b).has("undo-set")) || null;
const tap = async (b, ev = {}) => { if (!b) return "no button"; NOW += 400; fire(b, "click", { detail: 1, ...ev }); await advance(50); return b.textContent; };
const sheet = () => { const $ = (x) => byId.get(x); return { up: !earlySheet.hidden, title: $("esTitle").textContent, fine: $("esFine").hidden ? null : $("esFine").textContent, list: $("esPick").hidden ? null : $("esList").children.map((li) => { const b = li.children[0]; return b.dataset.id + ":" + b.attrs["aria-checked"]; }), all: $("esPick").hidden ? null : $("esAll").textContent,
  go: $("esGo").hidden ? "words: " + $("esHint").textContent : $("esGo").textContent + " [" + $("esGo").className + ($("esGo").attrs["aria-disabled"] === "true" ? " disabled" : "") + "]", skip: $("esSkipAll").hidden ? null : $("esSkipAll").textContent + " [" + $("esSkipAll").className + "]" }; };
const tick = async (id) => { const li = byId.get("esList").children.find((x) => x.children[0].dataset.id === id); return tap(li ? li.children[0] : null); };
const state = () => maps.trainings.get(TID).rows.map((r) => r.id + ":" + r.setsDone + ":" + (r.done ? "done" : "open") + (r.earlyReason ? ":" + r.earlyReason : "") + ":" + (r.repsDone || []).filter((v) => String(v || "").trim()).length);
const cur = (key = "2") => { const c = findAll(blockOf(key), ".cur")[0]; return c ? c.textContent : null; };
const out = {};
{ seed({ client: true }); await tap(early()); out.opened = sheet();
  await tap(byId.get("esGo")); out.nothingTicked = { sheet: sheet().up, rows: state() };
  await tick("g2"); out.oneTicked = sheet(); await tick("g3"); out.twoTicked = sheet();
  await tap(byId.get("esReasons").children.find((b) => b.dataset.reason === "Discomfort"));
  await tap(byId.get("esGo")); out.afterTwo = { up: sheet().up, rows: state(), queued: [...(maps.pendingEarlyRows.get(TID) || [])].sort(), cur: cur(), open: !!blockOf("2") && !classesOf(blockOf("2")).has("done"), look: ["g1", "g2", "g3", "g4"].map(look) };
  await tap(findAll(blockOf("2"), ".complete")[0]); out.afterComplete = { rows: state(), done: classesOf(blockOf("2")).has("done") };
}
{ seed({ client: true }); await tap(early()); await tap(byId.get("esSkipAll")); out.skipWhole = { up: sheet().up, rows: state() }; }
{ seed({ client: true }); await tap(early()); await tap(byId.get("esAll")); out.selectAll = sheet(); await tap(byId.get("esAll")); out.deselectAll = sheet(); await tap(byId.get("esAll")); await tap(byId.get("esGo")); out.allTicked = state(); }
{ seed({ client: true, rows: [R("a", "1a", "Romanian deadlift", { weights: ["95"], repsDone: ["10"], setsDone: 1 }), R("b", "1b", "Walking Lunge", { weights: ["30"], repsDone: ["12"], setsDone: 1 })] });
  await tap(early("1")); out.superset = sheet(); await tick("b"); out.supersetOne = sheet(); await tap(byId.get("esGo")); out.supersetAfter = { rows: state(), cur: cur("1"), b: look("b") }; }
{ seed({ client: true, rows: [R("a", "1", "Back Squat", { weights: ["135"], repsDone: ["8"], setsDone: 1 })] }); await tap(early("1")); out.single = sheet(); }
{ seed({ client: true, rows: [R("a", "1a", "Romanian deadlift"), R("b", "1b", "Walking Lunge")] }); await tap(early("1")); out.skipMode = sheet();
  await tick("b"); out.skipOne = sheet(); await tap(byId.get("esGo")); out.skipAfter = { rows: state(), cur: cur("1"), b: look("b") }; }   // v340 (his ask, 4 Dec 2026): one exercise skipped before the first set; the other goes on
{ seed({ preview: true }); await tap(early()); out.previewOpened = sheet(); seed({}); await tap(early()); out.coachOpened = sheet(); await tick("g2"); await tap(byId.get("esGo")); out.coachAfter = { rows: state(), touched: [...(maps.trainerTouched.get(TID) || [])].sort() }; }
{ const TRI = () => [R("a", "1a", "Squat", { sets: 4, ...two("135") }), R("b", "1b", "Lunge", { sets: 4, ...two("30") }), R("c", "1c", "Row", { sets: 4, ...two("60") })];   // a tri-set of 4, two rounds done
  seed({ client: true, rows: TRI() }); await tap(early("1")); await tick("b"); await tap(byId.get("esGo"));   // Lunge stops after round 2
  await tap(findAll(blockOf("1"), ".complete")[0]); const afterRound3 = state();                              // round 3 for Squat and Row
  const chip3 = findAll(blockOf("1"), ".tr-chips")[0].children[2]; await tap(chip3);                          // looked back at set 3
  const mark = findAll(blockOf("1"), "button").find((b) => b.textContent === "Mark Not Done" && !b.hidden); await tap(mark); const asked = { up: !askSheet.hidden, title: byId.get("askTitle").textContent };
  await advance(400); fire(byId.get("askYes"), "click", { detail: 1 }); await advance(400); out.markBack = { afterRound3, asked, after: state(), cur: cur("1"), lunge: look("b") };
}
// the check round's findings (v334): F1 an exercise done before keeps its own reason; F5 an exercise added mid-way joins at the card's set; F3 past its own sets it still says Finished early
const reason = async (why) => tap(byId.get("esReasons").children.find((b) => b.dataset.reason === why));
{ seed({ client: true }); await tap(early()); await tick("g2"); await tick("g3"); await reason("Discomfort"); await tap(byId.get("esGo"));
  await tap(early()); const again = sheet(); await tap(byId.get("esSkipAll")); out.f1skip = { again: again.list, rows: state(), queued: [...(maps.pendingEarlyRows.get(TID) || [])].sort() }; }
{ seed({ client: true }); await tap(early()); for (const id of ["g1", "g2", "g3"]) await tick(id); await reason("Discomfort"); await tap(byId.get("esGo"));
  await tap(early()); const last = sheet(); await reason("Fatigue"); await tap(byId.get("esGo")); out.f1last = { last: { title: last.title, list: last.list, skip: last.skip }, rows: state() }; }
{ const three = (w) => ({ sets: 4, weights: [w, w, w], repsDone: ["10", "10", "10"], setsDone: 3 });
  seed({ rows: [R("a", "1a", "Squat", three("135")), R("b", "1b", "Lunge", three("30")), R("c", "1c", "Row", { sets: 4, weights: ["60", "60"], repsDone: ["10", "10"], setsDone: 2, done: true, earlyReason: "Discomfort" }), R("d", "1d", "Plank", three("0")), R("e", "1e", "Curl", { sets: 4 })] });
  out.f5 = { rows: state(), cur: cur("1") }; }
{ const one = (w) => ({ weights: [w], repsDone: ["10"], setsDone: 1 });
  seed({ client: true, rows: [R("a", "1a", "Squat", one("135")), R("b", "1b", "Lunge", { sets: 2, ...one("30") }), R("c", "1c", "Row", one("60"))] });
  await tap(early("1")); await tick("b"); await reason("Discomfort"); await tap(byId.get("esGo")); const set2 = look("b");
  await tap(findAll(blockOf("1"), ".complete")[0]); out.f3 = { set2, set3: look("b"), cur: cur("1"), rows: state() }; }
// the second check round (v334): a finished card's added exercise starts at set 1; Finish selected with nothing ticked eats no press; the folded card names every reason
{ const three = (w) => ({ sets: 3, weights: [w, w, w], repsDone: ["10", "10", "10"], setsDone: 3, done: true });
  seed({ rows: [R("a", "1a", "Squat", three("135")), R("b", "1b", "Lunge", three("30")), R("c", "1c", "Row", { weights: ["60"], repsDone: ["10"], setsDone: 1, done: true, earlyReason: "Discomfort" }), R("e", "1e", "Curl")] });
  out.r2join = { rows: state(), cur: cur("1") }; }
{ seed({ client: true }); await tap(early()); NOW += 400; fire(byId.get("esGo"), "click", { detail: 1 }); await advance(10);
  NOW += 150; const li = byId.get("esList").children.find((x) => x.children[0].dataset.id === "g2"); fire(li.children[0], "click", { detail: 1 }); await advance(50); out.r2tick = sheet().list; }
{ seed({ client: true }); await tap(early()); await tick("g2"); await tick("g3"); await reason("Discomfort"); await tap(byId.get("esGo"));
  await tap(early()); await reason("Short on time"); await tap(byId.get("esSkipAll"));
  out.r2sum = { rows: state(), sum: findAll(blockOf("2"), ".row-st").map((d) => d.children.map((c) => c.textContent).join(" / ").replace(/\u00a0/g, " ")) }; }   // v395: a superset's exercises each say their own line under their name
// v336 (the owner's pick, 3 Dec 2026, after the picture Finish-early-leftovers): Resume on one stopped exercise, the set counter, the folded card's words
{ seed({ client: true }); await tap(early()); await tick("g2"); await tick("g3"); await reason("Discomfort"); await tap(byId.get("esGo"));
  const rb = (id) => { const e = rowEl(id); return e ? e.querySelector(".short-resume") : null; };
  out.resumeShown = ["g1", "g2", "g3", "g4"].map((id) => { const b = rb(id); return b && !b.hidden ? b.attrs["aria-label"] : null; });
  maps.pendingWeightRows.clear(); await tap(rb("g2"));
  out.resumed = { rows: state(), cur: cur(), g2: look("g2"), queued: [...(maps.pendingWeightRows.get(TID) || [])], early: [...(maps.pendingEarlyRows.get(TID) || [])].includes("g2") };
  await tap(findAll(blockOf("2"), ".complete")[0]); out.resumedComplete = state(); }
{ const sup = () => [R("a", "2a", "Romanian deadlift", two("95")), R("b", "2b", "Walking Lunge", { sets: 4, ...two("30"), done: true, earlyReason: "Discomfort" })];
  seed({ client: true, rows: sup() }); const chips = () => (findAll(blockOf("2"), ".tr-chips")[0] || { children: [] }).children.length;
  out.counter = { cur: cur(), chips: chips() };
  await tap(rowEl("b").querySelector(".short-resume")); out.counterResumed = { cur: cur(), chips: chips() };
  seed({ client: true, rows: sup() }); await tap(findAll(blockOf("2"), ".complete")[0]); out.counterDone = { rows: state(), done: classesOf(blockOf("2")).has("done") }; }
{ const one = (w) => ({ weights: [w], repsDone: ["10"], setsDone: 1 });   // check round 1: stopped after set 1 while the others did set 2: Resume joins at set 3, the card never goes back
  seed({ client: true, rows: [R("sq", "1", "Back Squat", { sets: 4, setsDone: 4, done: true }), R("g1", "2a", "Romanian deadlift", two("95")), R("g2", "2b", "Walking Lunge", { ...one("30"), done: true, earlyReason: "Discomfort" }), R("g3", "2c", "Step-up", two("25"))] });
  out.joinBefore = cur(); await tap(rowEl("g2").querySelector(".short-resume")); out.joinAfter = { cur: cur(), rows: state() };
  seed({ client: true, rows: [R("sq", "1", "Back Squat", { sets: 4, setsDone: 4, done: true }), R("g1", "2a", "Romanian deadlift", { sets: 4, ...two("95") }), R("g2", "2b", "Walking Lunge", { sets: 2, ...one("30"), done: true, earlyReason: "Discomfort" })] });
  const b = rowEl("g2").querySelector(".short-resume"); out.noSetLeft = { cur: cur(), resume: !!b && !b.hidden };
  seed({ rows: [R("sq", "1", "Back Squat", { sets: 4, setsDone: 4, done: true }), R("a", "2a", "Romanian deadlift", two("95")), R("b", "2b", "Walking Lunge", { sets: 4, ...two("30"), done: true, earlyReason: "Discomfort" })] });   // the coach's own view: the sets menu counts the card's most as it shows it
  await tap(findAll(blockOf("2"), ".tr-count")[0]); const pick = findAll(byId.get("whenPop"), ".wopt").find((x) => x.textContent === "5 sets"); await tap(pick);
  out.setMenu = maps.trainings.get(TID).rows.map((r) => r.id + ":" + r.sets);
  seed({ client: true, rows: [R("sq", "1", "Back Squat", { sets: 4, setsDone: 4, done: true }), R("g1", "2a", "Romanian deadlift", two("95")), R("g2", "2b", "Walking Lunge", { weights: ["30", "45"], repsDone: ["12"], setsDone: 1, done: true, earlyReason: "Discomfort" }), R("g3", "2c", "Step-up", two("25"))] });   // check round 2: 45 typed on set 2, no reps, then stopped
  await tap(rowEl("g2").querySelector(".short-resume")); const g2 = maps.trainings.get(TID).rows.find((r) => r.id === "g2"); out.typedCleared = { weights: g2.weights, setsDone: g2.setsDone };
  seed({ rows: [R("sq", "2a", "Back Squat", { sets: 6, weights: ["135", "135", "135", "135", "135"], repsDone: ["8", "8", "8", "8", "8"], setsDone: 5, done: true, earlyReason: "Fatigue" }), R("lu", "2b", "Walking Lunge", { sets: 3, weights: ["30", "30", "30"], repsDone: ["12", "12", "12"], setsDone: 3, done: true }), R("st", "2c", "Step-up", { sets: 3 })] });   // check round 2: the coach's sets menu asks before a stopped exercise's logged sets go
  await tap(findAll(blockOf("2"), ".tr-count")[0]); await tap(findAll(byId.get("whenPop"), ".wopt").find((x) => x.textContent === "4 sets"));
  out.dropAsked = { up: !byId.get("askSheet").hidden, title: byId.get("askTitle").textContent }; }
{ const lt = (l) => l.map((x, i) => (i ? (x.sep ? " \u00b7 " : " ") : "") + x.t).join("").replace(/\u00a0/g, " "), gs = (rows) => { const st = fns.groupSummary({ rows }); return st.per ? st.per.map((ls) => ls.map(lt).join(" / ")) : st.lines.map((x) => x.replace(/\u00a0/g, " ")); };   // v395: a superset says each exercise's own lines (st.per), one string each
  const g = gs;
  const F = (id, name, sets, d, extra = {}) => R(id, "2" + id, name, { sets, setsDone: d, done: true, ...extra });
  out.sum = { mixed: g([F("a", "Romanian deadlift", 3, 3), F("b", "Walking Lunge", 3, 2, { earlyReason: "Discomfort" }), F("c", "Step-up", 3, 2, { earlyReason: "Discomfort" }), F("d", "Plank", 3, 3)]),
    differ: g([F("a", "Romanian deadlift", 3, 3), F("b", "Walking Lunge", 3, 2, { earlyReason: "Discomfort" }), F("c", "Step-up", 3, 1, { earlyReason: "Fatigue" })]),
    none: g([F("a", "Romanian deadlift", 3, 3), F("b", "Walking Lunge", 3, 0, { earlyReason: "Discomfort" })]),
    allStopped: g([F("a", "Romanian deadlift", 3, 2, { earlyReason: "Short on time" }), F("b", "Walking Lunge", 3, 2, { earlyReason: "Short on time" })]),
    allFull: g([F("a", "Romanian deadlift", 3, 3), F("b", "Walking Lunge", 3, 3)]),
    skipped: g([F("a", "Romanian deadlift", 3, 0, { earlyReason: "Injury" }), F("b", "Walking Lunge", 3, 0, { earlyReason: "Injury" })]) }; }
// the v340 check round: a card with sets logged and an exercise skipped before its first set is not "Skipped" (F1); the mixed line says "skipped" (F2); the coach's own look never makes a skipped exercise join at the card's set (F5)
{ const lt = (l) => l.map((x, i) => (i ? (x.sep ? " \u00b7 " : " ") : "") + x.t).join("").replace(/\u00a0/g, " "), gs = (rows) => { const st = fns.groupSummary({ rows }); return st.per ? st.per.map((ls) => ls.map(lt).join(" / ")) : st.lines.map((x) => x.replace(/\u00a0/g, " ")); };   // v395: a superset says each exercise's own lines (st.per), one string each
  const g = gs, F = (id, name, sets, d, extra = {}) => R(id, "2" + id, name, { sets, setsDone: d, done: true, ...extra });
  out.v340sum = { stoppedAndSkipped: g([F("a", "Romanian deadlift", 3, 1, { earlyReason: "Fatigue" }), F("b", "Walking Lunge", 3, 0, { earlyReason: "Discomfort" })]),
    mixedSkip: g([F("a", "Squat", 3, 1, { earlyReason: "Fatigue" }), F("b", "Lunge", 3, 3), F("c", "Row", 3, 0, { earlyReason: "Discomfort" })]) };
  seed({ rows: [R("a", "1a", "Romanian deadlift", { weights: ["95"], repsDone: ["10"], setsDone: 1 }), R("b", "1b", "Walking Lunge", { done: true, setsDone: 0, earlyReason: "Discomfort" })] }); out.v340coachOpens = { rows: state(), b: look("b") };
  seed({ rows: [R("a", "1a", "Romanian deadlift"), R("b", "1b", "Walking Lunge")] }); await tap(early("1")); await tick("b"); await tap(byId.get("esGo")); await tap(findAll(blockOf("1"), ".complete")[0]); out.v340coachInPerson = { rows: state(), b: look("b") }; }
// detail check A (4 Dec 2026): Mark set N as not done on the very set where an exercise stopped, while another goes on: it stays finished early, its sets cut, its reason kept;
// a v341 banner up when the sheet opens goes, unread
for (const client of [true, false]) { seed({ client, rows: [R("a", "1a", "Squat", two("95")), R("b", "1b", "Lunge", { ...two("30"), done: true, earlyReason: "Discomfort" })] });
  await tap(findAll(blockOf("1"), ".tr-chips")[0].children[1]); await tap(findAll(blockOf("1"), "button").find((b) => b.textContent === "Mark Not Done" && !b.hidden));
  await advance(400); fire(byId.get("askYes"), "click", { detail: 1 }); await advance(400); const after = { rows: state(), cur: cur("1"), b: look("b") };
  await tap(findAll(blockOf("1"), ".complete")[0]); out[client ? "markStopClient" : "markStopCoach"] = { after, next: state() }; }
{ seed({ client: true, rows: [R("a", "1a", "Squat", two("95")), R("b", "1b", "Lunge", { ...two("30"), done: true, earlyReason: "Discomfort" }), R("c", "1c", "Row", { ...two("60"), done: true, earlyReason: "Fatigue" })] });   // all stopped but one: Mark set 1 as not done
  await tap(findAll(blockOf("1"), ".tr-chips")[0].children[0]); await tap(findAll(blockOf("1"), "button").find((b) => b.textContent === "Mark Not Done" && !b.hidden));
  await advance(400); fire(byId.get("askYes"), "click", { detail: 1 }); await advance(400); out.markStopOne = { rows: state(), cur: cur("1"), btn: early("1") && early("1").textContent, b: look("b") }; }
{ const qs0 = document.querySelector; document.querySelector = (sel) => (/crop-view|sheet-bg/.test(String(sel)) ? null : qs0.call(document, sel));   // (no sheet or photo framing is up)
  seed({ rows: [R("a", "1a", "Squat"), R("b", "1b", "Lunge")] }); byId.get("vLogin").hidden = true; for (const id of ["msgBanner", "msgDim"]) byId.get(id).hidden = true;
  app.set({ syncedOnce: true }); fns.bnNews(); maps.trainings.get(TID).rows[0].posts = [{ id: "pa1", at: new Date(Date.now() - 1000).toISOString(), by: "client", text: "Knee hurts" }]; fns.bnNews();
  const up = { cur: fns.bnState().cur, shown: byId.get("msgBanner").hidden === false }; await tap(early("1")); await advance(400);
  out.bannerSheet = { up, after: { cur: fns.bnState().cur, shown: byId.get("msgBanner").hidden === false, sheet: !earlySheet.hidden, read: (maps.clients.get("c1").seenNotes || []).some((m) => String(m).includes("pa1")) } };
  document.querySelector = qs0; }
console.log(JSON.stringify(out));
