// Run by push-v398-r21.test.js in its own process: v398's check round 21 (25 Dec 2026, two reviewers) on the real page in headless Chrome,
// made-up people only; the browser's push parts and the server stand in through the app's own hooks (fns.pushHooks), each
// getSubscription and subscribe handing over a new object, as a browser does (round 3, E1). JWT verification left on stands as the ask and
// every look coming back with no status while the sign-in's read answers; a dead line, as everything failing. Prints one JSON line.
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
  // one test: the Send tap (a script's click, past the Allow tap's double-tap guard), then hides and returns at set times from the tap, and
  // reads of the page at set times, all in the page (a tap through the browser takes 0.3 s, longer than these roads' first moments)
  const run = async ({ plan, ask = lost, askMs = 0, userDelay = 0, userErr = false, steps = [], readAt = [], prep = "", after = "" }) => {
    await ev(`window.__holdAsk = false; window.__lookPlan = ${plan}; window.__invoke = ${ask}; window.__invokeDelay = ${askMs}; window.__userDelay = ${userDelay}; window.__userErr = ${userErr ? `{ message: "Load failed" }` : "null"}; ${prep} return true;`);
    await sleep(1200);
    const reads = await ev(`window.__log.splice(0); window.__lookVis = []; window.__lookAt = [];
      const st = () => { const w = fns.notifWaitNow(); return { said: $("notifSaid").textContent, awaited: !!w && !w.done, sinceAsk: w && w.asked && w.base ? w.base - w.asked : null, looks: window.__log.filter((l) => l === "look").length, lookVis: window.__lookVis.slice() }; };
      const hide = (h) => { Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (h ? "hidden" : "visible") }); document.dispatchEvent(new Event("visibilitychange")); };
      const todo = [...${JSON.stringify(steps)}.map((s) => ({ ...s, k: "step" })), ...${JSON.stringify(readAt)}.map((at) => ({ at, k: "read" }))].sort((a, b) => a.at - b.at);
      const reads = {}; $("notifTest").click(); const t0 = Date.now();
      for (const e of todo) { const d = t0 + e.at - Date.now(); if (d > 0) await __wait(d); if (e.k === "read") reads["+" + e.at] = st(); else hide(e.hide); }
      return reads;`);
    await ev(`window.__lookPlan = null; window.__invokeDelay = 0; window.__userDelay = 0; window.__userErr = null; ${after} return true;`);
    return reads;
  };
  const unsaved = async () => { await reset(); await fresh(); await ev(`window.__rpcErr = { push_save: { message: "made-up failure" } }; return true;`); await tap("#notifOn"); await sleep(600);
    const s = await ev(`return fns.notifState().saved;`); await ev(`window.__rpcErr = {}; window.__invoke = ${queued}; return true;`); return { saved: s }; };
  const allLost = `[{ answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }]`;
  const allThere = `[{ answer: __ans.there() }, { answer: __ans.there() }, { answer: __ans.there() }]`;
  const glance = (n, from, gap, len) => { const s = []; for (let k = 0; k < n; k++) s.push({ at: from + k * gap, hide: true }, { at: from + k * gap + len, hide: false }); return s; };
  out.NONE = await ev(`return fns.TW.none;`); out.OFFLINE = await ev(`return fns.TW.offline;`); out.CHECKING = await ev(`return fns.TW.checking;`); out.NOTYET = await ev(`return fns.TW.notyet;`);

  // AQ1: JWT verification left on: the ask's and the look's refusals come back at once, read with the page in front; the sign-in's read
  // takes 0.4 s; he locks 0.15 s after the tap, while the read is out (the page still runs: iOS's grace), back 3 s later. Nothing was cut:
  // the setup named (once the hide has lasted 1.5 s: a lock), standing, no look owed
  await allow(queued); out.aq1 = await run({ plan: allLost, userDelay: 400, steps: [{ at: 150, hide: true }, { at: 3150, hide: false }], readAt: [2000, 3400, 8500] });
  // AQ1, a brief look away (0.4 s) during the read, no lock: the same
  await allow(queued); out.aq1d = await run({ plan: allLost, userDelay: 400, steps: [{ at: 150, hide: true }, { at: 550, hide: false }], readAt: [900, 6000] });
  // AQ1's guard (round 14, AC2): a dead line, the read failing too (0.4 s) while the lock begun 0.15 s after the tap is still under way:
  // the connection's words are the lock's, as before (once the hide has lasted 1.5 s)
  await allow(queued); out.aq1dead = await run({ plan: allLost, userDelay: 400, userErr: true, steps: [{ at: 150, hide: true }, { at: 3150, hide: false }], readAt: [2000, 6500] });

  // AQ4: no lock at all: four brief looks away (0.5 s each, 2 s in all) while the ask is out, its failure handed over 0.15 s after the last
  // return; JWT verification left on: every look unanswered, the read answers: no lock, the setup named, no look owed
  await allow(queued); out.aq4 = await run({ plan: allLost, askMs: 3450, steps: glance(4, 100, 900, 500), readAt: [3700, 7500] });
  // AQ4: a lock (2 s since the ask), then a brief look away (0.25 s), the ask's failure 0.15 s after that brief return; the look answers 400
  // (the function there): read as on screen (the last return not the lock's), the lost answer's order to lock, dated from now
  await allow(queued); out.aq4after = await run({ plan: allThere, askMs: 2750, steps: [{ at: 100, hide: true }, { at: 2100, hide: false }, { at: 2350, hide: true }, { at: 2600, hide: false }], readAt: [3000] });
  // AQ4's guard (round 12, Z2; round 13, AB2): a lock (2 s since the ask), the failure 0.15 s after its return: still read after a lock,
  // dated from the ask, the look owed (it answers 400, changing nothing)
  await allow(queued); out.aq4lock = await run({ plan: allThere, askMs: 2250, steps: [{ at: 100, hide: true }, { at: 2100, hide: false }], readAt: [2600] });
  // AR2: a dead line from the tap, he locks 0.3 s after it (3 s), the ask's failure read in the lock's first moment (the page still runs):
  // the lock's words once the hide has lasted 1.5 s, no look while locked; at the unlock the look owed and its one more lost, then the
  // sign-in's read fails too: the connection's words (round 20: "No alert yet… off and on")
  await allow(queued); out.ar2 = await run({ plan: allLost, askMs: 500, userErr: true, steps: [{ at: 300, hide: true }, { at: 3300, hide: false }], readAt: [2000, 7500] });
  // AR2's guard: the same with JWT verification left on (the read answers): the hedge's known end, as before
  await allow(queued); out.ar2jwt = await run({ plan: allLost, askMs: 500, steps: [{ at: 300, hide: true }, { at: 3300, hide: false }], readAt: [2000, 7500] });
  // AR3: a slow line, the ask's answer cut 6.6 s after the tap during a brief look away (0.7 s from 6.3 s); the look answers 400 (the
  // function there): judged at the return as on screen, the order to lock, dated from then (round 20: "Checking…" at once, the alert then
  // came with Fiala open)
  await allow(queued); out.ar3 = await run({ plan: allThere, askMs: 6600, steps: [{ at: 6300, hide: true }, { at: 7000, hide: false }], readAt: [7500] });
  // AR4: the ask's answer cut 0.5 s after the tap during a brief look away (0.7 s from 0.3 s), the look 400: "Lock your iPhone now…", never
  // "again" for a phone never locked
  await allow(queued); out.ar4 = await run({ plan: allThere, askMs: 500, steps: [{ at: 300, hide: true }, { at: 1000, hide: false }], readAt: [1300] });
  // AR4, never asked: Allow's save had failed, so the test saves first; that save fails 0.6 s on its way during a brief look away (0.6 s
  // from 0.3 s): the connection's words, never "No answer before your iPhone was locked…"
  out.ar4unsaved = await unsaved();
  out.ar4save = await run({ plan: allThere, steps: [{ at: 300, hide: true }, { at: 900, hide: false }], readAt: [1200], prep: `window.__rpcErr = { push_save: { message: "Load failed" } }; window.__rpcDelay = { push_save: 600 };`, after: `window.__rpcErr = {}; window.__rpcDelay = {};` });
  // AP1's trade-off for a brief look away: JWT verification left on, the ask's refusal read 0.5 s after the tap during a 0.6 s look away:
  // judged at the return as on screen, the setup named, no look owed (round 20: the lock's hedge, then "No alert yet… off and on")
  await allow(queued); out.arjwt = await run({ plan: allLost, askMs: 500, steps: [{ at: 300, hide: true }, { at: 900, hide: false }], readAt: [1500, 6000] });
  // a queued answer read during a brief look away (0.8 s from 0.3 s): as on screen, dated from its reading, the order to lock with no count of
  // seconds (the alert less than 5 s away by the return), never "again" (round 20: read as after a lock, "Lock your iPhone again…")
  await allow(queued); out.arq = await run({ plan: allThere, ask: queued, askMs: 500, steps: [{ at: 300, hide: true }, { at: 1100, hide: false }], readAt: [1400] });
  // the ask past its 20 s (shortened to 1.5 s here) during a brief look away (0.6 s from 1.3 s): the connection's words, as on screen
  await allow(queued); out.arslow = await run({ plan: allThere, askMs: 100000, steps: [{ at: 1300, hide: true }, { at: 1900, hide: false }], readAt: [2300], prep: `fns.pushWait.net = 1500;`, after: `fns.pushWait.net = 20000;` });
  return out;
}, { width: 402, height: 812, scale: 2, dark: false, mobile: true, touch: true });
