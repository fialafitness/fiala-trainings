// Run by push-v398-r19.test.js in its own process: v398's check round 19 (25 Dec 2026, two reviewers) on the real page in headless Chrome,
// made-up people only; the browser's push parts and the server stand in through the app's own hooks (fns.pushHooks), each
// getSubscription and subscribe handing over a new object, as a browser does (round 3, E1). A look the stand-ins answer with no status at
// the unlock stands for the first requests after a resume failing (AN1, AN2, AM's note), which is not measured on his iPhone. Prints one JSON line.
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

  // AN1: the ask's answer lost and read at the unlock (the lock's words, a look owed and sent at once); that first look after the return comes
  // back with no status (the resume), the one more 1.5 s on answers 503 why: secret
  await allow(queued); await begin(`[{ answer: __ans.lost() }, { answer: __ans.secret() }]`);
  await lockedTap(2000); await unlockWith(`window.__release()`, 300); out.an1early = await state(); await sleep(3500);
  out.an1 = await state(); out.an1gaps = await gaps(); await clear();
  // AN1, the relock: "Lock your iPhone again…" at an early unlock, its look unanswered; he locks again as told within the 1.5 s, so the one
  // more is not sent while locked: owed, and sent at the next unlock, whose 503 says the secret
  await allow(queued); await begin(`[{ answer: __ans.lost() }, { answer: __ans.secret() }]`);
  await lockedTap(2000); await unlockWith(`window.__release()`, 300); out.an1relockSaid = (await state()).said;
  await setHidden(true); await sleep(3000); await setHidden(false); await sleep(600); out.an1relock = await state(); await clear();
  // AN1's bound: every look unanswered (JWT verification left on: the platform's 401 the page cannot read): one more at that return and no
  // more, "No alert yet" once the alert's time has passed, as before; a later return owes nothing
  await allow(queued); await begin(`[{ answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }]`);
  await lockedTap(2000); await unlockWith(`window.__release()`, 300); await sleep(4000); out.an1jwt = await state(); out.an1jwtGaps = await gaps();
  await setHidden(true); await sleep(300); await setHidden(false); await sleep(2500); out.an1jwtLater = await state(); await clear();
  // AN1's limit: a look sent more than a moment after the page's return (owed again at its own end, the page away during it and back 2 s
  // before) that comes back unread with the page in front is not sent again: the line's or the JWT check's doing, not the resume's
  await allow(queued); await begin(`["hold", { answer: __ans.lost() }, { answer: __ans.secret() }]`);
  await lockedTap(2000); await unlockWith(`window.__release()`, 300);
  await setHidden(true); await sleep(300); await setHidden(false); await sleep(2000); await ev(`window.__releaseLook(); return true;`); await sleep(3000);
  out.lateLost = await state(); await clear();
  // AN2: the ask's answer lost, handed over 0.5 s after the unlock (past the 0.3 s that still counts as the lock): the look it awaits, sent
  // then, unanswered (the resume), the sign-in's read answered: the lock's words, never "Couldn't reach the push function…"; their look and
  // its one more read the 503
  await allow(queued); await begin(`[{ answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.secret() }]`);
  await lockedTap(4000); await unlockWith(`await __wait(500); window.__release()`, 400); out.an2early = await state();
  await sleep(3500); out.an2 = await state(); await clear();
  // AN2, the right secret: he looks early (1.6 s after the lock): the order to lock again, never "Couldn't reach the push function…"; he locks
  // as told and the alert rings on the locked phone: "The alert came."
  await allow(queued); await begin(`[{ answer: __ans.lost() }, { answer: __ans.there() }]`);
  await lockedTap(1600); await unlockWith(`await __wait(500); window.__release()`, 400); out.an2rightSaid = (await state()).said;
  { const t = await waitNow(); await setHidden(true); await sleep(1500); await noteFor(t && t.id); await setHidden(false); await sleep(400); } out.an2right = await state(); await clear();
  // AN2's limits: handed over 2 s after the unlock, or on his Mac (a hidden tab keeps its requests going), the unanswered look is read as on
  // screen, as before
  // and a brief look away (half a second, no lock) just before the awaited look: its silence read as on screen, as before; during it: the
  // look sent once more 1.5 s after the return, so its 503 is read (round 23, AU6: a brief look away cuts what is answered meanwhile)
  await allow(queued); await begin(`[{ answer: __ans.lost(), ms: 1500 }, { answer: __ans.secret() }]`);
  await tapTest(); await sleep(300); await ev(`window.__release(); return true;`); await sleep(200); await setHidden(true); await sleep(500); await setHidden(false); await sleep(3500);
  out.an2brief = await state(); await clear();
  await allow(queued); await begin(`[{ answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.secret() }]`);   // since round 22 (AT3) the look, sent within a moment of the return, goes once more 1.5 s on: both lost here
  await tapTest(); await sleep(100); await setHidden(true); await sleep(500); await unlockWith(`await __wait(300); window.__release()`, 2600);
  out.an2briefBefore = await state(); await clear();
  await allow(queued); await begin(`[{ answer: __ans.lost() }, { answer: __ans.secret() }]`);
  await lockedTap(4000); await unlockWith(`await __wait(2000); window.__release()`, 400); out.an2late = await state(); await clear();
  await asMac(true); await allow(queued); await begin(`[{ answer: __ans.lost() }, { answer: __ans.secret() }]`);
  await lockedTap(4000); await unlockWith(`await __wait(500); window.__release()`, 400); out.an2mac = await state(); await sleep(2500); out.an2macLater = await state(); await clear(); await asMac(false);
  return out;
}, { width: 402, height: 812, scale: 2, dark: false, mobile: true, touch: true });
