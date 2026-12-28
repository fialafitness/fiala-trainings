// Run by push-v398-r20.test.js in its own process: v398's check round 20 (25 Dec 2026, two reviewers) on the real page in headless Chrome,
// made-up people only; the browser's push parts and the server stand in through the app's own hooks (fns.pushHooks), each
// getSubscription and subscribe handing over a new object, as a browser does (round 3, E1). A look the stand-ins answer with no status just
// after an unlock stands for the first requests after a resume failing (round 19's AN1, AN2), which is not measured on his iPhone. Prints one JSON line.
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

  const waiting = () => ev(`return !!fns.notifWaitNow();`);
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
  const state = () => ev(`const w = fns.notifWaitNow(); return { said: $("notifSaid").textContent, awaited: !!w && !w.done, done: !!w && w.done, sinceAsk: w && w.asked ? w.base - w.asked : null, looks: window.__log.filter((l) => l === "look").length, lookVis: (window.__lookVis || []).slice(), testing: fns.notifState().testing };`);
  const unlockWith = (fn, ms) => ev(`Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" }); document.dispatchEvent(new Event("visibilitychange")); ${fn}; await __wait(${ms}); return true;`);   // the unlock and an answer in one go: read within a moment of it
  const clear = () => ev(`window.__holdAsk = false; window.__lookPlan = null; window.__cutHidden = false; return true;`);
  const lockRoad = async ({ plan, still = false }) => {   // he taps and locks at once (before the page says so); the ask's answer lost, read at the unlock or while still locked; the looks by plan
    await allow(queued); await ev(`window.__holdAsk = true; window.__lookPlan = ${plan}; window.__log.splice(0); return true;`);
    await tapTest(); await sleep(100); await setHidden(true); await sleep(2000);
    if (still) { await ev(`window.__release(); await __wait(400); return true;`); await setHidden(false); await sleep(300); }
    else await unlockWith(`window.__release()`, 600);
    const s = await state(); await clear(); return s;
  };
  const cutLookRoad = async (second) => {   // AJ1: the ask's answer lost on screen, its look held, he locks while it is out, the look cut at the unlock; then the second look
    await allow(lost); await ev(`window.__lookPlan = ["hold", { answer: __ans.${second}() }]; window.__log.splice(0); return true;`);
    await tapTest(); await sleep(300); await setHidden(true); await sleep(2000); await unlockWith(`window.__releaseLook()`, 800);
    const s = await state(); await clear(); return s;
  };

  const start = (plan, extra = "") => ev(`window.__holdAsk = true; window.__lookPlan = ${plan}; window.__lookVis = []; window.__log.splice(0); ${extra} return true;`);
  const lockedTap = async (ms) => { await tapTest(); await sleep(100); await setHidden(true); await sleep(ms); };   // he taps and locks at once, before the page says so; the ask's answer held
  await ev(`const f = fns.pushHooks.sb.functions, prev = f.invoke; window.__lookAt = []; f.invoke = (name, o) => { if (o && o.body && o.body.kind === "look") window.__lookAt.push(Date.now()); return prev(name, o); }; return true;`);   // when each look went (round 19: the one more, 1.5 s on)
  const gaps = () => ev(`const a = window.__lookAt; return a.slice(1).map((t, i) => t - a[i]);`), begin = (plan) => start(plan, `window.__lookAt = [];`);

  // the test's own first save held until released (Allow's save failed before, so the test saves first); the page's own save at the
  // return (notifLook's) answers as the head's stand-in does
  await ev(`const sb = fns.pushHooks.sb; if (!window.__rpc0) window.__rpc0 = sb.rpc;
    sb.rpc = (name, args) => { if (name === "push_save" && window.__holdSave) { window.__holdSave = false; window.__log.push("held save"); return new Promise((r) => { window.__releaseSave = () => r({ data: null, error: null }); }); } return window.__rpc0(name, args); };
    return true;`);
  const unsaved = async () => { await reset(); await fresh(); await ev(`window.__rpcErr = { push_save: { message: "made-up failure" } }; return true;`); await tap("#notifOn"); await sleep(600);
    const s = await page(); await ev(`window.__rpcErr = {}; window.__invoke = ${queued}; return true;`); return { saved: s.saved, foot: s.foot }; };
  const words = async () => { const s = await state(); return { said: s.said, looks: s.looks, lookVis: s.lookVis, awaited: s.awaited }; };

  // AO1: he taps and locks (2.5 s), unlocks; 2.5 s later a brief look away (0.4 s); the ask's failure handed over 0.5 s after that brief
  // return, so 3 s and more after the lock ended; JWT verification left on: every look comes back with no status, the sign-in's read
  // answers. A brief look away is no lock: read as on screen, the setup named, no look owed
  await allow(queued); await begin(`[{ answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }]`);
  await lockedTap(2500); await setHidden(false); await sleep(2500); await setHidden(true); await sleep(400);
  await unlockWith(`await __wait(500); window.__release()`, 600); out.ao1brief = await words(); await sleep(3500); out.ao1briefLater = await words(); await clear();
  // AO1, no lock at all: four brief looks away (0.5 s each, 2 s in all) while "Sending…", the failure handed over 0.5 s after the last return
  await allow(queued); await begin(`[{ answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }]`);
  await tapTest(); await sleep(100);
  for (let k = 0; k < 3; k++) { await setHidden(true); await sleep(350); await setHidden(false); await sleep(300); }
  await setHidden(true); await sleep(350); await unlockWith(`await __wait(500); window.__release()`, 600); out.ao1three = await words(); await sleep(3500); out.ao1threeLater = await words(); await clear();
  // AO1's guard: a lock (2.5 s) that ended a moment before, a brief look away just after it (0.25 s), the failure handed over 0.4 s after
  // that brief return (past the 0.3 s that still counts as the lock) and within 1.5 s of the lock's end: the look it awaits, unanswered, is
  // still the lock's (round 19's AN2), and the look owed then answers the 503 at once (no one more needed: the gap between the two looks)
  await allow(queued); await begin(`[{ answer: __ans.lost() }, { answer: __ans.secret() }]`);
  await lockedTap(2500); await setHidden(false); await setHidden(true); await sleep(100);
  await unlockWith(`await __wait(400); window.__release()`, 600); out.ao1near = await words(); out.ao1nearGaps = await gaps(); await clear();

  // AO2: Allow's save had failed, so the test saves first; he locks during "Sending…" (2.5 s); the save is answered 0.1 s after the unlock,
  // the ask goes then and comes back with no status 0.3 s later, the look it awaits too (the resume), the sign-in's read answers; the next
  // look answers 503 why: secret (0.8 s on its way): the lock's order, then the secret named
  out.ao2unsaved = await unsaved(); await begin(`[{ answer: __ans.lost() }, { answer: __ans.secret(), ms: 800 }]`); await ev(`window.__holdSave = true; return true;`);
  await lockedTap(2500); await unlockWith(`await __wait(100); window.__releaseSave(); await __wait(300); window.__release()`, 300);
  out.ao2 = await words(); await sleep(1500); out.ao2Later = await words(); await clear();
  // AO2, all set up: the next look answers 400 (the function there): the lock's order, then "No alert yet" once the alert's time has passed
  // (the ask itself was lost: the hedge's known end), never "Couldn't reach the push function…"
  await unsaved(); await begin(`[{ answer: __ans.lost() }, { answer: __ans.there(), ms: 800 }]`); await ev(`window.__holdSave = true; return true;`);
  await lockedTap(2500); await unlockWith(`await __wait(100); window.__releaseSave(); await __wait(300); window.__release()`, 300);
  out.ao2set = await words(); await sleep(5500); out.ao2setLater = await words(); await clear();
  // AO2's bound: the save answered 2 s after the unlock: the look is sent more than 1.5 s after the lock ended, read as on screen, as before
  await unsaved(); await begin(`[{ answer: __ans.lost() }, { answer: __ans.secret() }]`); await ev(`window.__holdSave = true; return true;`);
  await lockedTap(2500); await unlockWith(`await __wait(2000); window.__releaseSave(); await __wait(300); window.__release()`, 600);
  out.ao2late = await words(); await sleep(1500); out.ao2lateLater = await words(); await clear();

  // AP1: he taps and locks at once; the ask's answer lost and read while the page still runs hidden, less than 1.5 s after the lock (iOS's
  // grace); whatever cut it cuts a look sent while still locked (__cutHidden); the sign-in's read answers; the next look (once the page is
  // in front) answers 503 why: secret: the lock's words while away (since round 21 once the hide has lasted 1.5 s), the secret named at
  // the unlock, no look sent while locked
  await allow(queued); await begin(`[{ answer: __ans.secret() }]`); await ev(`window.__cutHidden = true; return true;`);
  await tapTest(); await sleep(100); await setHidden(true); await ev(`window.__release(); await __wait(1700); return true;`);
  out.ap1hidden = await words(); await sleep(2500); await setHidden(false); await sleep(1200); out.ap1 = await words(); await clear();
  // AP1, the right secret and an early look: the look at the return answers 400; the order to lock again, he locks, the alert rings locked
  // (a lock of 2 s: since round 21 one under 1.5 s is a brief look away, judged at its return)
  await allow(queued); await begin(`[{ answer: __ans.there() }]`); await ev(`window.__cutHidden = true; return true;`);
  await tapTest(); await sleep(100); await setHidden(true); await ev(`window.__release(); await __wait(400); return true;`);
  await sleep(1600); await setHidden(false); await sleep(600); out.ap1rightSaid = (await state()).said;
  { const t = await waitNow(); await setHidden(true); await sleep(1500); await noteFor(t && t.id); await setHidden(false); await sleep(400); } out.ap1right = await state(); await clear();
  // AP1's second road: the ask's answer lost on screen at once, the awaited look sent on screen and held; he locks; the look cut 0.2 s into
  // the lock: the lock's (since round 21 once the hide has lasted 1.5 s), so the look owed at the unlock answers the 503
  await allow(lost); await begin(`["hold", { answer: __ans.secret() }]`); await ev(`window.__holdAsk = false; return true;`);
  await tapTest(); await sleep(150); await setHidden(true); await sleep(200); await ev(`window.__releaseLook(); await __wait(1500); return true;`);
  out.ap1bHidden = await words(); await sleep(2500); await setHidden(false); await sleep(1200); out.ap1b = await words(); await clear();
  // AP1's trade-off: a brief look away (0.5 s) with the ask's failure read during it, the function truly unreachable (every look unanswered):
  // round 20 read it as the lock (its length unknown then); since round 21 (AR3, AR4) it is judged at its return as on screen: the look
  // sent then, unanswered, the sign-in's read answers: the setup named, never a look while hidden
  await allow(queued); await begin(`[{ answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }]`);
  await tapTest(); await sleep(100); await setHidden(true); await ev(`window.__release(); await __wait(200); return true;`); await sleep(300); await setHidden(false); await sleep(3500);
  out.ap1brief = await words(); await clear();
  return out;
}, { width: 402, height: 812, scale: 2, dark: false, mobile: true, touch: true });
