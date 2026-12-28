// Run by push-v398-r23.test.js in its own process: v398's check round 23 (25 Dec 2026, two reviewers) on the real page in headless Chrome,
// made-up people only; the browser's push parts and the server stand in through the app's own hooks (fns.pushHooks), each
// getSubscription and subscribe handing over a new object, as a browser does (round 3, E1). Round 22's probe's stand-ins and schedule;
// a step may also send the worker's message (an alert shown, heard by the page; `msgPrev`: the earlier test's), or go Back and to
// Notifications again; the sign-in's reads may go by plan. Prints one JSON line.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = {
  iphone: { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1", platform: "iPhone" },
  mac: { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15", platform: "MacIntel" },
};
await runScene(async (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`);
  const tapAt = async (pt) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id: 1 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(300); };
  const mid = (sel, scroll = true) => ev(`const el = document.querySelector(${JSON.stringify(sel)}); if (!el || !el.getClientRects().length) return null; ${scroll ? `el.scrollIntoView({ block: "center" });` : ""} const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
  const tap = async (sel) => { const pt = await mid(sel); if (pt) await tapAt(pt); return !!pt; };
  const setUA = (u) => p.send("Emulation.setUserAgentOverride", { userAgent: u.userAgent, platform: u.platform });
  await setUA(UA.iphone);
  const out = {};
  // the stand-ins (as push-v398-r1-probe.mjs), and per rule a delay (__rpcDelay = { push_save: ms }) and an error (__rpcErr = { push_save: {...} })
  await ev(`window.__perm = "default"; window.__answer = "granted"; window.__log = []; window.__subs = 0; window.__held = null; window.__hang = {}; window.__invokeDelay = 0; window.__rpcDelay = {}; window.__rpcErr = {};
    window.Notification = class { static get permission() { return window.__perm; } static requestPermission() { window.__log.push("ask"); window.__perm = window.__answer; return Promise.resolve(window.__perm); } };
    window.__wrap = (h) => (h ? { endpoint: h.endpoint, toJSON: () => h.toJSON(), unsubscribe: () => h.unsubscribe() } : null);   /* a new object each time, as a browser hands over (check round 3, E1) */
    window.__mkSub = () => { const n = ++window.__subs; return { endpoint: "https://web.push.apple.com/made-up-" + n, toJSON() { return { endpoint: this.endpoint, keys: { p256dh: "B" + "x".repeat(86), auth: "a".repeat(22) } }; }, unsubscribe() { window.__log.push("unsubscribe " + this.endpoint); if (window.__held === this) window.__held = null; return Promise.resolve(true); } }; };
    window.__reg = { pushManager: { getSubscription: () => Promise.resolve(window.__wrap(window.__held)), subscribe: () => { window.__log.push("subscribe"); if (window.__perm === "default") { window.__log.push("ask"); window.__perm = window.__answer; } if (window.__perm !== "granted") return Promise.reject(Object.assign(new Error("denied"), { name: "NotAllowedError" })); window.__held = window.__held || window.__mkSub(); return Promise.resolve(window.__wrap(window.__held)); } } };
    window.__here = true; window.__invoke = { data: { devices: 1, here: true, sent: 1, gone: 0, failed: 0, refused: 0, busy: 0 }, error: null };
    fns.pushHooks.here = () => window.__here; fns.pushHooks.reg = () => (window.__here ? window.__reg : null);
    fns.pushHooks.sb = { auth: { getUser: () => Promise.resolve(window.__userErr ? { data: null, error: window.__userErr } : { data: { user: { id: "u1" } }, error: null }) }, rpc: (name, args) => { const a = { data: null, error: window.__rpcErr[name] || null }, ms = window.__rpcDelay[name] || 0; return new Promise((r) => setTimeout(() => { window.__log.push("answered " + name + " " + JSON.stringify(args)); r(a); }, ms)); },
      functions: { invoke: (name, o) => { if (o && o.body && o.body.kind === "look") { window.__log.push("look"); return Promise.resolve(window.__look || { data: null, error: { message: "unknown", context: { status: 400 } } }); } window.__log.push("invoke " + name + " " + JSON.stringify(o)); const a0 = window.__invoke, a = a0 && a0.data && a0.data.queued && a0.data.id === undefined && !window.__noEcho ? { ...a0, data: { ...a0.data, id: o && o.body && o.body.id } } : a0; return window.__invokeDelay ? new Promise((r) => setTimeout(() => r(a), window.__invokeDelay)) : Promise.resolve(a); } } };
    return true;`);
  const MARK = await ev(`return fns.PUSH_MARK || "fiala.push.saved";`);
  const seed = (email = "coach@example.com") => ev(`__seed({ client: false, view: "clients", c: { trainerPhone: "+1 555 0101" } }); i.set({ view: { name: "clients" }, renderedTraining: null, sessionEmail: ${JSON.stringify(email)} }); fns.render(); await __wait(500); return true;`);
  const toNotif = async () => { await ev(`$("settingsBtn").click(); await __wait(600); window.scrollTo(0, 0); return true;`); await tap("#setNotif"); await sleep(450); };
  const page = () => ev(`const sw = $("notifOn"), s = fns.notifState(); return { checked: sw.getAttribute("aria-checked"), disabled: sw.getAttribute("aria-disabled"), busy: sw.getAttribute("aria-busy"), foot: $("notifFoot").textContent, more: !$("notifMore").hidden, said: $("notifSaid").textContent,
    held: window.__held ? window.__held.endpoint : null, mark: JSON.parse(localStorage.getItem(${JSON.stringify(MARK)}) || "null"), sub: s.sub ? s.sub.endpoint : null, saved: s.saved, testing: s.testing, log: window.__log.splice(0) };`);
  const fresh = async (email) => { await seed(email); await ev(`window.__perm = "default"; window.__answer = "granted"; window.__held = null; window.__rpcDelay = {}; window.__rpcErr = {}; window.__invokeDelay = 0; window.__log.splice(0); return true;`); await toNotif(); };

  const setHidden = (h) => ev(`Object.defineProperty(document, "visibilityState", { configurable: true, get: () => ${h ? '"hidden"' : '"visible"'} }); document.dispatchEvent(new Event("visibilitychange")); await __wait(150); return true;`);
  const messageFor = (id) => ev(`navigator.serviceWorker.dispatchEvent(new MessageEvent("message", { data: { type: "push-test", id: ${JSON.stringify(id)}, at: Date.now() - 5 } })); await __wait(200); return true;`);   // the worker: an alert shown, the page in front
  const noteFor = (id) => ev(`window.__arrived = { id: ${JSON.stringify(id)}, at: Date.now() - 5 }; return true;`);   // the worker's note: an alert shown while the page was away
  await ev(`window.__arrived = null; fns.pushHooks.arrived = () => window.__arrived; fns.pushWait.lead = 2000; fns.pushWait.room = 2000; return true;`);   // the function's 5 s and the alert's 5 s of way, shortened to 2 s each
  const tapTest = async () => { await sleep(1100); await tap("#notifTest"); };
  const said = async () => (await page()).said;
  const waitNow = () => ev(`const w = fns.notifWaitNow(); return w ? { id: w.id, ids: w.ids.slice(), done: w.done } : null;`);
  const reset = () => ev(`fns.pushGone(); window.__arrived = null; await __wait(150); return true;`);
  const asMac = async (on) => { await setUA(on ? UA.mac : UA.iphone); await p.send("Emulation.setTouchEmulationEnabled", on ? { enabled: false, maxTouchPoints: 1 } : { enabled: true, maxTouchPoints: 5 }); };
  const queued = `{ data: { devices: 1, here: true, sent: 0, gone: 0, failed: 0, refused: 0, busy: 0, queued: 1 }, error: null }`;
  const soon = `{ data: null, error: { message: "too soon", context: { status: 429 } } }`;
  const lost = `{ data: null, error: { message: "Load failed" } }`;
  const allow = async (invoke) => { await reset(); await fresh(); await tap("#notifOn"); await sleep(500); await ev(`window.__invoke = ${invoke}; return true;`); };
  // the ask held (its answer lost: no status) until released; each look by plan: "hold" (fails with no status at its release) or an answer
  // after ms; with no plan left, the head's stand-ins
  await ev(`const f = fns.pushHooks.sb.functions; if (!window.__inv0) window.__inv0 = f.invoke;
    f.invoke = (name, o) => { const look = o && o.body && o.body.kind === "look"; if (look) window.__lookVis.push(document.visibilityState);
      if (look && window.__cutHidden && document.visibilityState === "hidden") { window.__log.push("look"); return Promise.resolve({ data: null, error: { message: "Load failed" } }); }
      if (look && window.__lookPlan && window.__lookPlan.length) { window.__log.push("look"); const step = window.__lookPlan.shift();
        if (step === "hold") return new Promise((r) => { window.__releaseLook = () => r({ data: null, error: { message: "Load failed" } }); });
        return new Promise((r) => setTimeout(() => r(step.answer), step.ms || 0)); }
      if (!look && window.__holdAsk) { window.__log.push("held ask"); return new Promise((r) => { window.__release = () => r({ data: null, error: { message: "Load failed" } }); }); }
      return window.__inv0(name, o); };
    window.__ans = { secret: () => ({ data: null, error: { message: "not set up", context: { status: 503, clone() { return this; }, json: async () => ({ error: "not set up", why: "secret" }) } } }),
      there: () => ({ data: null, error: { message: "unknown", context: { status: 400 } } }), lost: () => ({ data: null, error: { message: "Load failed" } }) };
    return true;`);
  await ev(`const f = fns.pushHooks.sb.functions, prev = f.invoke; window.__lookAt = []; f.invoke = (name, o) => { if (o && o.body && o.body.kind === "look") window.__lookAt.push(Date.now()); return prev(name, o); }; return true;`);   // when each look went (round 19: the one more, 1.5 s on)
  // the sign-in's read with a delay (__userDelay): JWT verification left on refuses the ask and the look at once, then the read answers
  await ev(`const a = fns.pushHooks.sb.auth; if (!window.__gu0) window.__gu0 = a.getUser; a.getUser = () => new Promise((r) => setTimeout(() => r(window.__gu0()), window.__userDelay || 0)); return true;`);
  await ev(`const a = fns.pushHooks.sb.auth, prev = a.getUser; a.getUser = () => { window.__reads = (window.__reads || 0) + 1; const step = window.__readPlan && window.__readPlan.shift(); if (!step) return prev(); return new Promise((r) => setTimeout(() => r(step.err ? { data: null, error: { message: "Load failed" } } : { data: { user: { id: "u1" } }, error: null }), step.ms || 0)); }; return true;`);   // round 23: each read by plan, else as above
  // one test: the Send tap (a script's click, past the Allow tap's double-tap guard), then hides and returns at set times from the tap, and
  // reads of the page at set times, all in the page (a tap through the browser takes 0.3 s, longer than these roads' first moments)
  const run = async ({ plan, ask = lost, askMs = 0, userDelay = 0, userErr = false, readPlan = "null", steps = [], readAt = [], prep = "", after = "" }) => {
    await ev(`window.__holdAsk = false; window.__readPlan = ${readPlan}; window.__reads = 0; window.__lookPlan = ${plan}; window.__invoke = ${ask}; window.__invokeDelay = ${askMs}; window.__userDelay = ${userDelay}; window.__userErr = ${userErr ? `{ message: "Load failed" }` : "null"}; ${prep} return true;`);
    await sleep(1200);
    const reads = await ev(`window.__log.splice(0); window.__lookVis = []; window.__lookAt = [];
      const st = () => { const w = fns.notifWaitNow(); return { said: $("notifSaid").textContent, testing: fns.notifState().testing, awaited: !!w && !w.done, sinceAsk: w && w.asked && w.base ? w.base - w.asked : null, looks: window.__log.filter((l) => l === "look").length, lookVis: window.__lookVis.slice(), reads: window.__reads || 0 }; };
      const hide = (h) => { Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (h ? "hidden" : "visible") }); document.dispatchEvent(new Event("visibilitychange")); };
      const todo = [...${JSON.stringify(steps)}.map((s) => ({ ...s, k: "step" })), ...${JSON.stringify(readAt)}.map((at) => ({ at, k: "read" }))].sort((a, b) => a.at - b.at);
      const reads = {}; $("notifTest").click(); const t0 = Date.now(), tid = fns.notifWaitNow() && fns.notifWaitNow().id;
      for (const e of todo) { const d = t0 + e.at - Date.now(); if (d > 0) await __wait(d); if (e.k === "read") reads["+" + e.at] = st(); else if (e.note) window.__arrived = { id: tid, at: Date.now() - 5 }; else if (e.msg) navigator.serviceWorker.dispatchEvent(new MessageEvent("message", { data: { type: "push-test", id: tid, at: Date.now() - 5 } })); else if (e.nav) { $("back").click(); await __wait(400); $("setNotif").click(); } else if (e.msgPrev) { const w2 = fns.notifWaitNow(); navigator.serviceWorker.dispatchEvent(new MessageEvent("message", { data: { type: "push-test", id: w2 && w2.ids[1], at: Date.now() - 5 } })); } else hide(e.hide); }
      return reads;`);
    await ev(`window.__lookPlan = null; window.__readPlan = null; window.__invokeDelay = 0; window.__userDelay = 0; window.__userErr = null; ${after} return true;`);
    return reads;
  };
  const allLost = `[{ answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }]`;
  const allThere = `[{ answer: __ans.there() }, { answer: __ans.there() }, { answer: __ans.there() }]`;
  const lead4 = { prep: `fns.pushWait.lead = 4000; fns.pushWait.room = 4000;`, after: `fns.pushWait.lead = 2000; fns.pushWait.room = 2000;` };
  out.NONE = await ev(`return fns.TW.none;`); out.OFFLINE = await ev(`return fns.TW.offline;`); out.CHECKING = await ev(`return fns.TW.checking;`); out.NOTYET = await ev(`return fns.TW.notyet;`); out.SECRET = await ev(`return fns.TW.secret;`); out.CAME = await ev(`return fns.TW.came;`);

  // AU1: the alert heard during "Sending…" (the worker's message at 2.6 s, the page in front), then the slow answer cut during a brief
  // look away (1 s from 3 s): "The alert came while Fiala was open…" stands (round 22: the lost answer's order at the return, standing)
  await allow(queued); out.au1 = await run({ plan: allThere, askMs: 3200, steps: [{ at: 2600, msg: true }, { at: 3000, hide: true }, { at: 4000, hide: false }], readAt: [2800, 4300, 6500] });
  // AU1, the alert heard during the look away itself: "The alert came." stands
  await allow(queued); out.au1b = await run({ plan: allThere, askMs: 3200, steps: [{ at: 3000, hide: true }, { at: 3300, msg: true }, { at: 4000, hide: false }], readAt: [4300, 6500] });
  // AU6: the ask's answer cut on screen (1 s); its look 0.6 s on its way, cut by a brief look away (0.6 s from 1.3 s): sent once more 1.5 s
  // after the return, its 400 keeping the lost answer's order (round 22: "Couldn't reach the push function…" at the return); its 503 naming
  // the secret; the page in front throughout: one look, its silence read as on screen, as before
  await allow(queued); out.au6 = await run({ plan: `[{ ms: 600, answer: __ans.lost() }, { answer: __ans.there() }, { answer: __ans.there() }]`, askMs: 1000, steps: [{ at: 1300, hide: true }, { at: 1900, hide: false }], readAt: [2500, 4000] });
  await allow(queued); out.au6s = await run({ plan: `[{ ms: 600, answer: __ans.lost() }, { answer: __ans.secret() }]`, askMs: 1000, steps: [{ at: 1300, hide: true }, { at: 1900, hide: false }], readAt: [4000] });
  await allow(queued); out.au6c = await run({ plan: `[{ ms: 600, answer: __ans.lost() }, { answer: __ans.there() }]`, askMs: 1000, readAt: [2500] });
  // AU6, the one sent again cut too (a second brief look away, 0.5 s from 3.6 s): sent again once more, its 400 then
  await allow(queued); out.au6twice = await run({ plan: `[{ ms: 600, answer: __ans.lost() }, { ms: 600, answer: __ans.lost() }, { answer: __ans.there() }]`, askMs: 1000, steps: [{ at: 1300, hide: true }, { at: 1900, hide: false }, { at: 3600, hide: true }, { at: 4100, hide: false }], readAt: [4600, 6200] });
  // AU2, AV2: AT3's road (a 1.2 s lock just after the tap, the answer cut in iOS's grace, the look at the return lost), then a second short
  // hide (1 s from 2.3 s) across the end of the 1.5 s: "Sending…" (the order) through it, the one more at its return, the alert due by then
  // (round 25, AY1; round 24: "Checking…" there, the one more 1.5 s after it): the public
  // key named (round 22: no one more, "Couldn't reach the push function…" standing), the right secret's order kept
  await allow(queued); out.au2 = await run({ plan: `[{ answer: __ans.lost() }, { answer: __ans.secret() }]`, askMs: 300, steps: [{ at: 100, hide: true }, { at: 1300, hide: false }, { at: 2300, hide: true }, { at: 3300, hide: false }], readAt: [2000, 4000, 5500] });
  await allow(queued); out.au2r = await run({ plan: `[{ answer: __ans.lost() }, { answer: __ans.there() }, { answer: __ans.there() }]`, askMs: 300, steps: [{ at: 100, hide: true }, { at: 1300, hide: false }, { at: 2300, hide: true }, { at: 3300, hide: false }], readAt: [5500] });
  // AU3, AV1: JWT verification left on; a brief look away just after the tap (0.4 s), the refusal read on screen, its look sent within a moment
  // of the return refused; he locks during the 1.5 s (4 s from 1.2 s): "Sending…" through the lock, the one more 1.5 s after the unlock, the
  // setup named (round 22: the lock read as the look's cut, its hedge, then "No alert yet… off and on"); no lock: named 1.5 s on, as before
  await allow(queued); out.au3 = await run({ plan: allLost, askMs: 700, steps: [{ at: 100, hide: true }, { at: 500, hide: false }, { at: 1200, hide: true }, { at: 5200, hide: false }], readAt: [3000, 8000] });
  await allow(queued); out.au3c = await run({ plan: allLost, askMs: 700, steps: [{ at: 100, hide: true }, { at: 500, hide: false }], readAt: [3000] });
  // AV1: JWT verification left on, a short lock (1.2 s) just after the tap, the refusal read in iOS's grace: the lost answer's order at the
  // return (AS1), its look refused; he locks as the order says (4 s from 2 s), during the one more's 1.5 s: the order through the lock, the
  // one more 1.5 s after the unlock, the setup named (round 22: the lock read as the look's cut, its hedge, then "No alert yet… off and on")
  await allow(queued); out.av1 = await run({ plan: allLost, askMs: 300, steps: [{ at: 100, hide: true }, { at: 1300, hide: false }, { at: 2000, hide: true }, { at: 6000, hide: false }], readAt: [3000, 8500] });
  // AU4: the queued answer's order read on screen (the alert's time 4 s here); once it is due, a brief look away (0.5 s), or Back and
  // Notifications again: the order said again with no count of seconds (round 22: "Checking…" for a phone never locked); a lock (1.8 s) then:
  // "Checking…", as before (round 9, S2)
  await allow(queued); out.au4 = await run({ plan: allThere, ask: queued, steps: [{ at: 4600, hide: true }, { at: 5100, hide: false }], readAt: [400, 5400], ...lead4 });
  await allow(queued); out.au4n = await run({ plan: allThere, ask: queued, steps: [{ at: 4600, nav: true }], readAt: [5400], ...lead4 });
  await allow(queued); out.au4l = await run({ plan: allThere, ask: queued, steps: [{ at: 4600, hide: true }, { at: 6400, hide: false }], readAt: [6600], ...lead4 });
  // the read sent again (as AU6): JWT verification left on, the refusal and its look read on screen, the sign-in's read 1 s on its way cut by
  // a brief look away (0.6 s from 0.8 s): sent again 1.5 s after the return, the setup named (round 22: "Couldn't send…", standing)
  await allow(queued); out.read2 = await run({ plan: allLost, askMs: 300, readPlan: `[{ ms: 1000, err: true }, { ms: 0 }]`, steps: [{ at: 800, hide: true }, { at: 1400, hide: false }], readAt: [2200, 3500] });
  // the AN2 rule (round 19) only for a look not sent again: a lock (2 s) just after the tap, the answer read on screen 0.4 s after the unlock,
  // its look cut by a brief look away (0.5 s from 2.7 s), sent again (since round 24, AW1: at once, the order said, then once more 1.5 s in
  // front), JWT verification left on: the setup named, never
  // the lock's hedge
  await allow(queued); out.an2more = await run({ plan: `[{ ms: 500, answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }]`, askMs: 2500, steps: [{ at: 100, hide: true }, { at: 2100, hide: false }, { at: 2700, hide: true }, { at: 3200, hide: false }], readAt: [5500] });
  // AV3: his first test queued, its alert not in time ("No alert yet…"); his second, its ask lost as he locks (2.3 s), its look, the one
  // more and the sign-in's read failing at the unlock (the page's line dead, Apple's not): "Couldn't send…" at the alert's time; then the
  // first test's alert with Fiala in front: "The alert came while Fiala was open…" (round 22: set aside under "Couldn't send…", never said)
  const lost6 = `[{ answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }]`;
  await allow(queued); out.av3first = await run({ plan: allThere, ask: queued, readAt: [400, 4600] });
  out.av3 = await run({ plan: lost6, askMs: 500, userErr: true, steps: [{ at: 300, hide: true }, { at: 2600, hide: false }, { at: 6000, msgPrev: true }], readAt: [5600, 6300] });
  return out;
}, { width: 402, height: 812, scale: 2, dark: false, mobile: true, touch: true });
