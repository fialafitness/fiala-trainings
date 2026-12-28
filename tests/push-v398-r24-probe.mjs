// Run by push-v398-r24.test.js in its own process: v398's check round 24 (26 Dec 2026, two reviewers) on the real page in headless Chrome,
// made-up people only; the browser's push parts and the server stand in through the app's own hooks (fns.pushHooks), each
// getSubscription and subscribe handing over a new object, as a browser does (round 3, E1). Round 23's probe's stand-ins and schedule
// (a step may send the worker's message, `msgPrev` the earlier test's, or go Back and to Notifications again; the sign-in's reads may go by
// plan). Prints one JSON line.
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
  // round 19's AN2 road: a lock (2 s) just after the tap, the ask's answer read on screen 0.4 s after the unlock, its look (0.5 s on its way)
  // cut by a brief look away (0.5 s from 2.7 s)
  const an2 = { askMs: 2500, steps: [{ at: 100, hide: true }, { at: 2100, hide: false }, { at: 2700, hide: true }, { at: 3200, hide: false }] };
  // AW1: the right secret: the lost answer's order at the return, the look again at once, its 400 keeping the order (round 23: "Sending…" until
  // the look sent again 1.5 s on came back); the public key: named at once; the one sent at once unread too: the one more 1.5 s in front
  await allow(queued); out.an2r = await run({ plan: `[{ ms: 500, answer: __ans.lost() }, { answer: __ans.there() }]`, ...an2, readAt: [3600, 5500] });
  await allow(queued); out.an2s = await run({ plan: `[{ ms: 500, answer: __ans.lost() }, { answer: __ans.secret() }]`, ...an2, readAt: [3600] });
  await allow(queued); out.an2twice = await run({ plan: `[{ ms: 500, answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.there() }]`, ...an2, readAt: [4000, 5500] });
  // AW1, JWT verification left on: the order at the return, the look at once and its one more 1.5 s on, the setup named; locking as told
  // (0.7 s after the order, 4 s), the one more 1.5 s after the unlock, "Checking…" meanwhile (the alert due), the setup named
  const cutLost = `[{ ms: 500, answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }]`;   // the first look cut by the look away
  await allow(queued); out.an2j = await run({ plan: cutLost, ...an2, readAt: [4000, 5500] });
  await allow(queued); out.an2jl = await run({ plan: cutLost, askMs: 2500, steps: [...an2.steps, { at: 3900, hide: true }, { at: 7900, hide: false }], readAt: [8200, 10000] });
  // AX1: JWT verification left on, a brief look away over the ask's refusal (0.6 s from 0.4 s): the lost answer's order at the return (round 22,
  // AS1), its look refused; he locks as the order says (0.7 s on, 4 s): back once the alert is due, "Checking…", the look 1.5 s on, the setup
  // named (round 23: the order standing, each return starting the 1.5 s again, no verdict while he obeys)
  const as1 = [{ at: 400, hide: true }, { at: 1000, hide: false }];
  await allow(queued); out.ax1 = await run({ plan: allLost, askMs: 700, steps: [...as1, { at: 1700, hide: true }, { at: 5700, hide: false }], readAt: [1400, 6000, 7600] });
  // AX1, back from a lock before the alert is due (its time 4 s here): the order again, so he locks again; back once due: "Checking…", named
  await allow(queued); out.ax1e = await run({ plan: allLost, askMs: 700, steps: [...as1, { at: 1700, hide: true }, { at: 3700, hide: false }, { at: 4400, hide: true }, { at: 6400, hide: false }], readAt: [4000, 6700, 8300], ...lead4 });
  // AX1, short locks (under 1.5 s, read as brief looks away) as the order says: before the alert is due the order stands; once due,
  // the order kept and the look sent at the return (round 25, AY1; round 24: "Checking…" there), its one more 1.5 s on, named
  await allow(queued); out.ax1s = await run({ plan: allLost, askMs: 700, steps: [...as1, { at: 1600, hide: true }, { at: 2400, hide: false }, { at: 3100, hide: true }, { at: 4100, hide: false }], readAt: [2700, 4400, 6400] });
  // AX2: the right secret, its alert never coming (the address gone at Apple's): the order, he locks 4 s as told; back once due, "Checking…",
  // the look's 400 1.5 s on read as after a lock, dated from the ask: "Checking…", then "No alert yet…" (round 23: the order said again)
  await allow(queued); out.ax2 = await run({ plan: `[{ answer: __ans.lost() }, { answer: __ans.there() }]`, askMs: 700, steps: [...as1, { at: 1700, hide: true }, { at: 5700, hide: false }], readAt: [6000, 8600] });
  // AW2: his first test queued, its alert not in time ("No alert yet…"); his second, its ask lost as he locks (2.3 s), its look, the one more
  // and the sign-in's read failing at the unlock: "Couldn't send…" at the alert's time; then Back and Notifications again: the words kept,
  // and the first test's alert with Fiala in front: "The alert came while Fiala was open…" (round 23: the page's plain words, the alert unsaid)
  const lost6 = `[{ answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }]`;
  await allow(queued); out.aw2first = await run({ plan: allThere, ask: queued, readAt: [400, 4600] });
  out.aw2 = await run({ plan: lost6, askMs: 500, userErr: true, steps: [{ at: 300, hide: true }, { at: 2600, hide: false }, { at: 6000, nav: true }, { at: 7200, msgPrev: true }], readAt: [5600, 6900, 7600] });
  return out;
}, { width: 402, height: 812, scale: 2, dark: false, mobile: true, touch: true });
