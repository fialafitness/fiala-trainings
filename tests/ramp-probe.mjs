// Run by ramp.test.js in its own process: the exercise's sign. "Add weight each set" (his ask, 13 Nov, with the RP app's arrow as his example; his picks:
// arrow up and to the right, and "just the 3rd button" left of play, solid when on, an outline when off). The coach's round button turns it on
// and off; when on, the arrow follows the reps in the client's line under the name and in the preview (the coach's reps box shows none, his
// pick "button only"), and the client's tells what it means in a bubble, as Last and Best do. The stand-ins are alternatives-probe.mjs's, with the markup's parts walked as the element's own descendants.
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
const WIN = {}; globalThis.addEventListener = (t, fn) => { (WIN[t] ||= []).push(fn); }; globalThis.removeEventListener = (t, fn) => { const a = WIN[t] || []; const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); };
const VV = { height: 874, offsetTop: 0, H: {} }; VV.addEventListener = (t, fn) => { (VV.H[t] ||= []).push(fn); }; VV.removeEventListener = (t, fn) => { const a = VV.H[t] || []; const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); };
globalThis.visualViewport = VV; globalThis.innerHeight = 874; globalThis.innerWidth = 402; document.documentElement.clientWidth = 402;
globalThis.getComputedStyle = (n) => { const c = (n && n.cs) || {}; return { getPropertyValue: () => "", display: c.display || "block", paddingLeft: c.paddingLeft || "0px", paddingTop: c.paddingTop || "0px", paddingBottom: c.paddingBottom || "0px", color: "" }; };
if (typeof globalThis.CSS === "undefined") globalThis.CSS = { escape: (v) => String(v) };
// ---------- the stand-in elements: children with their parent, listeners, attributes, focus, the markup's parts looked up by selector ----------
const made = [], MK = new WeakSet();                                     // (the walks up stop at the stand-ins: any other look-up answers a new element, without end)
const classesOf = (n) => new Set([...String(n.className || "").split(/\s+/).filter(Boolean), ...(n.classes || [])]);
const matches = (n, sel) => {                                              // ".a.b", "tag", "tag.a", and ":not([hidden])" after either
  if (!n || typeof n !== "object") return false;
  let s = String(sel).trim(); if (/:not\(\[hidden\]\)$/.test(s)) { if (n.hidden) return false; s = s.replace(/:not\(\[hidden\]\)$/, ""); }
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
  e.focus = (o) => { document.activeElement = e; e.focusedWith = o || null; }; e.blur = () => { if (document.activeElement === e) document.activeElement = document.body; };
  e.insertAdjacentHTML = (pos, h) => { e.html = /^(afterbegin|beforebegin)$/.test(pos) ? h + e.html : e.html + h; const m = /^<(\w+)[^>]*\bclass="([^"]+)"/.exec(h); if (m) { const c = mk(m[1]); c.className = m[2]; if (/^(afterbegin)$/.test(pos)) e.prepend(c); else e.appendChild(c); } };   // the icon it holds, as an element of its own
  e.closest = (sel) => { if (sel === ".chip") { const c = mk("div"); c.innerHTML = "chip"; return c; } for (let n = e; n && MK.has(n); n = n.parent) if (anyOf(n, sel)) return n; return null; };
  e.querySelector = (sel) => {                                             // the markup the app wrote into it: each part by its selector, the same part each time
    const f = find(e, sel); if (f) return f; if (!e.innerHTML) return null;
    const nh = /:not\(\[hidden\]\)$/.test(sel), base = sel.replace(/:not\(\[hidden\]\)$/, "");
    let p = e.qs[base]; if (!p) { p = mk(PART_TAG(base)); p.className = base.split(/\s+/).pop().split(".").filter(Boolean).join(" "); p.parent = e; e.nodes.push(p); e.qs[base] = p; }   // (a part is one of its children, so what goes after it lands beside it)
    return nh && p.hidden ? null : p;
  };
  e.querySelectorAll = (sel) => { if (sel === ".specs .chip") { e.chips = e.chips || [0, 1].map((k) => { const c = mk("div"); c.className = "chip"; c.innerHTML = "chip"; c.parent = e; e.nodes.push(c); const none = !k && repsOf(e) === ""; c.querySelector(".val").textContent = k ? "60 sec" : none ? "10" : "4-6"; const x = c.querySelector(".suffix"); x.textContent = k ? "rest" : "reps"; x.hidden = false; return c; }); return e.chips; } return findAll(e, sel); };   // (the chips the row asked for, kept: its reps chip is looked at again)
  e.getBoundingClientRect = () => e.rect || { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 };
  MK.add(e); made.push(e); return e;
}
document.createElement = mk;
const repsOf = (e) => { try { const t = maps.trainings.get("t1"), row = t && (t.rows || []).find((x) => x.id === (e.dataset || {}).id); return row ? String(row.reps || "") : null; } catch (_) { return null; } };   // a row's reps box: its words, or the box's own grey 10 when the coach left it empty (wireChip writes the placeholder, REPS_DEFAULT)
const fire = (e, type, extra = {}) => {                                     // capture on the document, then the target and up through its parents, then the document's own
  const ev = { type, target: e, detail: 1, clientX: 0, clientY: 0, button: 0, isPrimary: true, ...extra, stopped: false, defaultPrevented: false, stopPropagation() { this.stopped = true; }, preventDefault() { this.defaultPrevented = true; }, composedPath() { const path = []; for (let n = e; n && MK.has(n); n = n.parent) path.push(n); return path; } };
  for (const l of [...(L[type] || [])].filter((x) => x.capture)) l.fn(ev);
  for (let n = e; n && MK.has(n) && !ev.stopped; n = n.parent) { ev.currentTarget = n; for (const fn of [...((n.H || {})[type] || [])]) fn(ev); }
  if (!ev.stopped) for (const l of [...(L[type] || [])].filter((x) => !x.capture)) l.fn(ev);
  return ev;
};
const QSA = []; { const was = document.querySelectorAll; document.querySelectorAll = (sel) => { QSA.push(sel); return was ? was.call(document, sel) : []; }; }
const recorder = (id, extra = {}) => { const e = mk("div"); e.id = id; Object.assign(e, extra); byId.set(id, e); return e; };
for (const id of ["whenPop", "ctxDim", "altTitle", "altLead", "altDone", "status", "dpTitle"]) recorder(id);
const whenBg = recorder("whenBg", { hidden: true }), rowsEl = recorder("rows");
const altSheet = recorder("altSheet", { hidden: true }), altBox = recorder("altBox"), altRows = recorder("altRows");
altSheet.appendChild(altBox); altBox.appendChild(byId.get("altTitle")); altBox.appendChild(byId.get("altLead")); altBox.appendChild(altRows); altBox.appendChild(byId.get("altDone"));
altSheet.firstElementChild = altBox;
whenBg.appendChild(byId.get("whenPop"));
rowsEl.querySelector = (sel) => { const m = /^\.row\[data-id="(.+)"\]$/.exec(sel); if (m) return made.filter((x) => x.className === "row" && x.dataset && x.dataset.id === m[1]).pop() || null; return find(rowsEl, sel); };
const main = recorder("mainEl"), header = recorder("headerEl");
document.body.children = [main, header, whenBg, altSheet];
const app = (await import("../app/main.js")).internals();
const { fns, maps } = app;

const R = (id, label, name, extra = {}) => ({ id, label, name, sets: 5, reps: "4-6", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], ...extra });
function seed({ client = false, preview = false, rows = null } = {}) {
  app.reset(); fns.setPreview(false); made.length = 0; rowsEl.replaceChildren();
  app.set({ signedIn: true, clientMode: client, myClientId: client ? "c1" : null, tab: "workouts" });
  maps.clients.set("c1", { id: "c1", name: "Jane", unit: "lb" });
  maps.trainings.set("t1", { id: "t1", clientId: "c1", title: "Arms", date: today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null,
    rows: rows || [R("a", "1", "Close-grip bench press", { ramp: true }), R("b", "2", "Curl"), R("c", "3", "Leg press", { reps: "12-4", pyramid: true }), R("d", "4", "Row", { ramp: true, pyramid: true })] });
  byId.get("whenPop").replaceChildren(); fns.setPreview(preview); app.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render();
  byId.get("whenPop").offsetWidth = 250; byId.get("whenPop").offsetHeight = 60; whenBg.hidden = true;
}
const rowOf = (id) => made.filter((x) => x.className === "row" && x.dataset && x.dataset.id === id).pop() || null;
const rowNow = (id) => maps.trainings.get("t1").rows.find((r) => r.id === id);
const kindOf = (h) => (/M4\.2 11\.8/.test(h) ? "ramp" : /M5\.85 3\.95/.test(h) ? "pyramid" : "?");   // which glyph: the arrow's path, or the pyramid's
const look = (id) => { const el = rowOf(id), rb = el.qs[".ramp-btn"], pb = el.qs[".pyr-btn"], sum = el.qs[".sum"];
  const tips = sum ? findAll(sum, ".ramp-tip") : [], tip = tips[0] || null, sign = tip ? findAll(tip, ".sign")[0] || null : null, row = rowNow(id);
  return { buttons: [rb.attrs["aria-pressed"], pb.attrs["aria-pressed"]], lit: [rb.classList.contains("on"), pb.classList.contains("on")], boxMark: findAll(el, ".ramp-mark").length,   // the coach's reps box (and anywhere on the card): no sign drawn, only the client's line
    tips: tips.length, sign: sign ? kindOf(sign.innerHTML) : null,
    phrase: tip ? { tag: [tip.tagName, tip.type || null], inReps: classesOf(tip.parent).has("sum-reps"), alone: tip.parent.nodes.length === 1, words: tip.textContent, signLast: ((end) => (!!end && end.nodes[end.nodes.length - 1] === sign ? end.nodes.slice(0, -1).map((x) => x.textContent).join("") : null))(tip.nodes[tip.nodes.length - 1]), label: tip.attrs["aria-label"] } : null,
    reps: sum ? (findAll(sum, ".sum-reps")[0] || {}).textContent : null, data: [!!row.ramp, !!row.pyramid], keys: ["ramp", "pyramid"].filter((k) => k in row) }; };
const out = {};
{ seed();   // the coach's two round buttons: each solid when its sign is on, an outline when off
  out.coachStart = { a: look("a"), b: look("b"), c: look("c"), d: look("d") };
  const tap = (id, cls) => { const b = rowOf(id).qs[cls], down = fire(b, "mousedown"), ev = fire(b, "click"); return { keptFocus: down.defaultPrevented, stopped: ev.stopped }; };
  maps.dirty.clear(); const t1 = tap("b", ".pyr-btn"); out.pyrOn = { ...look("b"), ...t1, saved: maps.dirty.has("trainings/t1") };
  maps.dirty.clear(); const t2 = tap("b", ".ramp-btn"); out.rampOverPyr = { ...look("b"), ...t2, saved: maps.dirty.has("trainings/t1") };   // the arrow on takes the pyramid off: one sign at a time
  maps.dirty.clear(); tap("b", ".pyr-btn"); out.pyrOverRamp = { ...look("b"), saved: maps.dirty.has("trainings/t1") };
  maps.dirty.clear(); tap("b", ".pyr-btn"); out.pyrOff = { ...look("b"), saved: maps.dirty.has("trainings/t1") };   // the one on, tapped again: none, and no trace on the exercise
  tap("b", ".ramp-btn"); maps.dirty.clear(); tap("b", ".ramp-btn"); out.rampOff = { ...look("b"), saved: maps.dirty.has("trainings/t1") };
  tap("d", ".ramp-btn"); out.bothArrow = look("d");   // both on (the arrow shown, the newer choice): tapping the arrow leaves none
}
{ seed(); const tapP = (id, cls) => fire(rowOf(id).qs[cls], "click"); tapP("d", ".pyr-btn"); out.bothPyr = look("d");   // both on, the pyramid tapped: the pyramid alone
}
{ seed({ rows: [R("e", "1", "Plank", { reps: "", pyramid: true })] }); out.noReps = look("e"); }   // no reps written: the box's grey 10 is the phrase, as the app draws it
{ seed({ client: true });   // the client: the sign after the reps' words, the whole phrase one button; a tap tells what it means
  out.clientStart = { a: look("a"), b: look("b"), c: look("c") };
  const words = (tip) => { const ev = fire(tip, "click"); const pop = byId.get("whenPop"); return { open: !whenBg.hidden, stopped: ev.stopped, words: pop.children.map((r) => r.children.map((c) => String(c.textContent || "")).filter(Boolean).join(" | ")) }; };
  out.clientRamp = words(findAll(rowOf("a").qs[".sum"], ".ramp-tip")[0]); whenBg.hidden = true;
  out.clientPyr = words(findAll(rowOf("c").qs[".sum"], ".ramp-tip")[0]); whenBg.hidden = true;
  maps.dirty.clear(); fire(rowOf("b").qs[".ramp-btn"], "click"); fire(rowOf("b").qs[".pyr-btn"], "click"); out.clientCannot = { data: look("b").data, saved: maps.dirty.has("trainings/t1") };
}
{ seed({ preview: true }); out.previewView = { a: look("a").sign, b: look("b").sign, c: look("c").sign };   // the coach's Client view: the client's look and limits
  maps.dirty.clear(); fire(rowOf("b").qs[".pyr-btn"], "click"); out.previewCannot = { data: look("b").data, saved: maps.dirty.has("trainings/t1") };
  const pt = findAll(rowOf("c").qs[".sum"], ".ramp-tip")[0], pev = fire(pt, "click"); out.previewTip = { open: !whenBg.hidden, stopped: pev.stopped, words: byId.get("whenPop").children.map((x) => x.children.map((c) => String(c.textContent || "")).filter(Boolean).join(" | ")) }; whenBg.hidden = true; }   // the coach, looking through the client's eyes, reads what the sign says
{ seed(); fns.openPreview("t1"); await advance(400);
  const sums = made.filter((x) => classesOf(x).has("pv-sum"));
  const holder = (s) => s.children.find((c) => findAll(c, ".ramp-mark").length > 0) || null;   // the words the sign sits in, and where among them
  out.preview = sums.map((s) => ({ words: s.children.map((c) => String(c.textContent || "")), marks: findAll(s, ".ramp-mark").map((m) => kindOf(m.innerHTML)), silent: findAll(s, ".ramp-mark").map((m) => m.attrs["aria-hidden"] || null), markIn: s.children.indexOf(holder(s)),
    markAfterWords: holder(s) ? (() => { const n = holder(s).nodes, i = n.findIndex((c) => classesOf(c).has("ramp-mark")); return i > 0 && n[i - 1].nodeType === 3; })() : null, said: findAll(s, ".vh").map((v) => v.textContent) }));
  fns.closePreview();
}
console.log(JSON.stringify(out));
