// Run by push-v398-r18.test.js in its own process: v398's check round 18 (25 Dec 2026, two reviewers) on the real page in headless Chrome,
// made-up people only; the browser's push parts and the server stand in through the app's own hooks (fns.pushHooks), each
// getSubscription and subscribe handing over a new object, as a browser does (round 3, E1). Prints one JSON line.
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
  // AK1, AL1: the ask's answer cut and read while the phone is still locked; a look sent then is cut by the same lock: none goes until the
  // unlock, whose look's 503 says the secret is missing or wrong
  await allow(queued); await start(`[{ answer: __ans.secret() }]`, `window.__cutHidden = true;`);
  await lockedTap(2000); await ev(`window.__release(); await __wait(400); return true;`); await setHidden(false); await sleep(500);
  out.stillCut = await state(); await clear();
  // AK1, AL1: back before the alert is due, "Lock your iPhone again…" with its look out; he locks again as told and that lock cuts the look, or
  // holds it past its 6 s: owed, and sent again at the next unlock
  await allow(queued); await start(`["hold", { answer: __ans.secret() }]`);
  await lockedTap(2000); await unlockWith(`window.__release()`, 300); out.relockSaid = (await state()).said;
  await setHidden(true); await sleep(300); await ev(`window.__releaseLook(); return true;`); await sleep(2500); await setHidden(false); await sleep(500);
  out.relockCut = await state(); await clear();
  await allow(queued); await start(`["hold", { answer: __ans.secret() }]`);
  await lockedTap(2000); await unlockWith(`window.__release()`, 300);
  await setHidden(true); await sleep(7000); await setHidden(false); await sleep(500);
  out.relockHeld = await state(); await clear();
  // AK2: back after the alert's time, the look's answer 0.8 s on its way: "Checking…" until it comes, never "No alert yet… turn Allow
  // Notifications off and on" first; its 503 the secret's words, its 400 (the function there) "No alert yet"
  for (const [k, ans] of [["flash", "secret"], ["flashThere", "there"]]) {
    await allow(queued); await start(`[{ answer: __ans.${ans}(), ms: 800 }]`);
    await lockedTap(5500); await unlockWith(`window.__release()`, 300); out[k] = { early: await state() }; await sleep(1100); out[k].late = await state(); await clear();
  }
  // AL2: a lock of more than five minutes (the test's tap and ask moved six minutes back while locked): its look's 503 still says so; with the
  // function there the test is settled and forgotten as before (round 9, T1)
  for (const [k, ans] of [["long", "secret"], ["longThere", "there"]]) {
    await allow(queued); await start(`[{ answer: __ans.${ans}() }]`);
    await lockedTap(2000); await ev(`const w = fns.notifWaitNow(); if (w) { w.tapAt -= 360000; if (w.asked) w.asked -= 360000; } return true;`); await unlockWith(`window.__release()`, 600);
    out[k] = await state(); out[k].waiting = await waiting(); await clear();
  }
  // controls: the alert rang on the locked phone (its note there at the unlock): "The alert came." at once, never held for the look; a look
  // with no answer while the page stays in front is not sent again
  await allow(queued); await start(`[{ answer: __ans.there(), ms: 800 }]`);
  await lockedTap(5500); { const t = await waitNow(); await noteFor(t && t.id); } await unlockWith(`window.__release()`, 300);
  out.rang = await state(); await clear();
  await allow(queued); await start(`[{ answer: __ans.lost() }]`);
  await lockedTap(2000); await unlockWith(`window.__release()`, 300); await sleep(2500); await setHidden(true); await sleep(300); await setHidden(false); await sleep(400);
  out.lostOnScreen = await state(); await clear();
  return out;
}, { width: 402, height: 812, scale: 2, dark: false, mobile: true, touch: true });
