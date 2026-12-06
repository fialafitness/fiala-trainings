// Run by edge.test.js in its own process: the strip under the clock read again (v347's edgeAgain, v352's beat), counted on the real app code.
// A read is #edgeNudge shown or hidden (iOS reads the strip at any pinned change); each counts one here. Made-up page: two of the page's own
// children stand in for a sheet and the message banner; a stand-in MutationObserver hands the app what the browser would report.
import { byId, el } from "./env.js";
let NOW = 10000, SEQ = 0; const Q = [], BEATS = [];
globalThis.setTimeout = (fn, ms) => { const id = ++SEQ; Q.push({ id, at: NOW + Math.max(0, ms || 0), fn }); return id; };
globalThis.clearTimeout = (id) => { const i = Q.findIndex((q) => q.id === id); if (i >= 0) Q.splice(i, 1); };
globalThis.setInterval = (fn, ms) => { BEATS.push({ fn, ms }); return { unref() {} }; };   // run by hand (beat), so each case stands alone
globalThis.clearInterval = () => {};
globalThis.requestAnimationFrame = (fn) => setTimeout(fn, 16);
try { performance.now = () => NOW; } catch (_) {}
const flush = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); };
async function advance(ms) { const end = NOW + ms; for (;;) { Q.sort((a, b) => a.at - b.at || a.id - b.id); const q = Q[0]; if (!q || q.at > end) break; Q.shift(); NOW = Math.max(NOW, q.at); try { q.fn(); } catch (_) {} await flush(); } NOW = end; await flush(); }
const D = {}, W = {};
document.addEventListener = (t, fn, o) => { (D[t] ||= []).push(fn); };
globalThis.addEventListener = (t, fn) => { (W[t] ||= []).push(fn); };
const fire = (map, t) => { for (const fn of map[t] || []) fn({ type: t }); };
const MOS = []; globalThis.MutationObserver = class { constructor(cb) { this.cb = cb; this.on = []; MOS.push(this); } observe(t, o) { this.on.push([t, o]); } disconnect() {} };
const report = (records) => { for (const m of MOS) m.cb(records); };
// the nudge: counts each show or hide
const TOG = [];   // round 38: when each show or hide came (two in one frame cancel: iOS looks once a frame)
const nudge = { id: "edgeNudge", h: false, n: 0, get hidden() { return this.h; }, set hidden(v) { if (!!v !== this.h) { this.n++; TOG.push(NOW); } this.h = !!v; } };
byId.set("edgeNudge", nudge);
const sheet = el("div"); sheet.id = "postSheet"; sheet.className = "sheet-bg"; sheet.hidden = true;
const banner = el("div"); banner.id = "msgBanner"; banner.hidden = true; byId.set("msgBanner", banner);
const topEdge = el("div"); topEdge.id = "topEdge";
document.body.children = [topEdge, nudge, sheet, banner];
const OVER = [sheet, banner];   // what the app's EDGE_OVER finds when shown
const realQ = document.querySelector;
document.querySelector = (sel) => (String(sel).includes(".sheet-bg:not([hidden])") ? OVER.find((x) => !x.hidden) || null : realQ(sel));
const VV = { height: 874, offsetTop: 0, addEventListener() {}, removeEventListener() {} };
globalThis.visualViewport = VV; globalThis.innerHeight = 874;
document.visibilityState = "visible";
await import("../app/main.js");
const out = {};
const count = async (fn, ms = 700) => { const was = nudge.n, h0 = nudge.h; await fn(); await advance(ms); return { reads: nudge.n - was, endsAsItWas: nudge.h === h0 }; };
const frames = async (fn, ms = 700) => { const from = TOG.length, h0 = nudge.h; await fn(); await advance(ms); const per = new Map(); for (const t of TOG.slice(from)) { const f = Math.floor(t / 16); per.set(f, (per.get(f) || 0) + 1); } return { changes: [...per.values()].filter((n) => n % 2).length, endsAsItWas: nudge.h === h0 }; };   // round 38: frames whose end shows a change (an odd count of shows and hides in them)
const beat = async () => { for (const b of BEATS) if (b.ms < 60000) b.fn(); await advance(100); };   // the strip's beat (not the minute's sync)
out.launch = await count(async () => {}, 3000);                                   // at launch: right away and 1.5 s later
out.observed = MOS.some((m) => m.on.some(([t, o]) => t === sheet && o && o.attributes && (o.attributeFilter || []).includes("hidden")))
  && MOS.some((m) => m.on.some(([t, o]) => t === document.body && o && o.childList));
out.beatEvery = BEATS.map((b) => b.ms);
out.beatCalm = await count(beat, 0);                                              // nothing over the strip: one read (shown, hidden)
sheet.hidden = false; out.beatSheet = await count(beat, 0); out.touchSheet = await count(() => fire(D, "touchend")); // a sheet up: none
sheet.hidden = true; out.sheetGone = await count(() => report([{ type: "attributes", target: sheet, attributeName: "hidden" }]));   // its going: read 60 ms and 500 ms after
out.childAdded = await count(() => report([{ type: "childList", target: document.body }]));
banner.hidden = false; out.bannerBeat = await count(beat, 0); out.bannerReport = await count(() => report([{ type: "attributes", target: sheet, attributeName: "class" }]));
banner.hidden = true;
VV.height = 500; out.keysBeat = await count(beat, 0); out.keysTouch = await count(() => fire(D, "touchend")); VV.height = 874;
out.touchThenKeys = await count(async () => { fire(D, "touchend"); await advance(30); VV.height = 500; }); VV.height = 874;   // a tap into a box: the keys come up after the touch (round 37 F1)
document.visibilityState = "hidden"; out.hiddenBeat = await count(beat, 0); document.visibilityState = "visible";
out.back = await count(() => fire(D, "visibilitychange"));
out.pageshow = await count(() => fire(W, "pageshow"));
out.fullscreen = await count(() => fire(D, "webkitendfullscreen"));
out.touch = await count(() => fire(D, "touchend"));
out.tapRender = await frames(async () => { fire(D, "touchend"); report([{ type: "attributes", target: sheet, attributeName: "hidden" }]); });   // round 38: a tap whose own handling repaints a child of the page in the same frame (render() sets #draftBar.hidden each time): one read at 60 ms and one at 500 ms, never two that cancel
console.log(JSON.stringify(out));
process.exit(0);
