// Run by push-v398-r31.test.js in its own process: v398's check round 31 (27 Dec 2026, two reviewers) on the real page in headless Chrome,
// made-up people only; the browser's push parts and the server stand in through the app's own hooks (fns.pushHooks), each
// getSubscription and subscribe handing over a new object, as a browser does (round 3, E1). Round 30's probe's stand-ins and schedule
// included (round 26's `obey` and `alert` steps, round 28's read held for the unlock, round 29's and 30's resume's trouble, round 30's
// `gone` step). Prints one JSON line.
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
    const reads = await ev(`window.__log.splice(0); window.__lookVis = []; window.__lookAt = []; window.__obeyed = [];
      const st = () => { const w = fns.notifWaitNow(); return { said: $("notifSaid").textContent, testing: fns.notifState().testing, awaited: !!w && !w.done, sinceAsk: w && w.asked && w.base ? w.base - w.asked : null, looks: window.__log.filter((l) => l === "look").length, lookVis: window.__lookVis.slice(), reads: window.__reads || 0, locks: window.__obeyed.slice() }; };
      const hide = (h) => { Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (h ? "hidden" : "visible") }); document.dispatchEvent(new Event("visibilitychange")); };
      const todo = [...${JSON.stringify(steps)}.map((s) => ({ ...s, k: "step" })), ...${JSON.stringify(readAt)}.map((at) => ({ at, k: "read" }))].sort((a, b) => a.at - b.at);
      const reads = {}; $("notifTest").click(); const t0 = Date.now(), tid = fns.notifWaitNow() && fns.notifWaitNow().id;
      for (const e of todo) { const d = t0 + e.at - Date.now(); if (d > 0) await __wait(d); if (e.k === "read") reads["+" + e.at] = st(); else if (e.note) window.__arrived = { id: tid, at: Date.now() - 5 }; else if (e.msg) navigator.serviceWorker.dispatchEvent(new MessageEvent("message", { data: { type: "push-test", id: tid, at: Date.now() - 5 } })); else if (e.nav) { $("back").click(); await __wait(400); $("setNotif").click(); } else if (e.obey) { if (/lock your /i.test($("notifSaid").textContent)) { window.__obeyed.push(e.at); hide(true); setTimeout(() => hide(false), e.obey); } } else if (e.alert) { if (document.visibilityState === "hidden") window.__arrived = { id: tid, at: Date.now() - 5 }; else navigator.serviceWorker.dispatchEvent(new MessageEvent("message", { data: { type: "push-test", id: tid, at: Date.now() - 5 } })); } else if (e.gone) { fns.pushGone(); } else if (e.msgPrev) { const w2 = fns.notifWaitNow(); navigator.serviceWorker.dispatchEvent(new MessageEvent("message", { data: { type: "push-test", id: w2 && w2.ids[1], at: Date.now() - 5 } })); } else hide(e.hide); }
      return reads;`);
    await ev(`window.__lookPlan = null; window.__readPlan = null; window.__invokeDelay = 0; window.__userDelay = 0; window.__userErr = null; ${after} return true;`);
    return reads;
  };
  const allLost = `[{ answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }]`;
  const allThere = `[{ answer: __ans.there() }, { answer: __ans.there() }, { answer: __ans.there() }]`;
  const lead4 = { prep: `fns.pushWait.lead = 4000; fns.pushWait.room = 4000;`, after: `fns.pushWait.lead = 2000; fns.pushWait.room = 2000;` };
  out.OFFLINE = await ev(`return fns.TW.offline;`); out.NOTYET = await ev(`return fns.TW.notyet;`); out.SECRET = await ev(`return fns.TW.secret;`);
  // the resume's trouble windows (round 30's probe)
  await ev(`const f = fns.pushHooks.sb.functions, prevI = f.invoke; if (!window.__showHook) { window.__showHook = true; document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") window.__lastShow = Date.now(); }); } const inT = () => Date.now() < (window.__troubleUntil || 0) || (Date.now() >= (window.__trouble2From || Infinity) && Date.now() < (window.__trouble2Until || 0)) || (Date.now() - (window.__lastShow || -Infinity) < (window.__troubleAfterShow || 0));
    f.invoke = (name, o) => { if (o && o.body && o.body.kind === "look" && inT()) { window.__log.push("look"); return new Promise((r) => setTimeout(() => r({ data: null, error: { message: "Load failed" } }), 5)); } return prevI(name, o); };
    const a = fns.pushHooks.sb.auth, prevU = a.getUser; a.getUser = () => { if (inT()) { window.__reads = (window.__reads || 0) + 1; return new Promise((r) => setTimeout(() => r({ data: null, error: { message: "Load failed" } }), window.__troubleReadMs || 5)); } return prevU(); }; return true;`);
  const clean2 = { after: `fns.pushWait.lead = 2000; fns.pushWait.room = 2000; window.__troubleUntil = 0; window.__troubleReadMs = 0; window.__trouble2From = Infinity; window.__trouble2Until = 0; window.__troubleAfterShow = 0;` };
  const at = (ms) => `Date.now() + 1200 + ${ms}`;   // run() waits 1.2 s before the tap
  const there4 = `[{ answer: __ans.there() }, { answer: __ans.there() }, { answer: __ans.there() }, { answer: __ans.there() }]`;
  // GA1: CB2's road with the resume's trouble outlasting the hedge's look and its read (6 s from the tap), over before his lock; a slow reader
  // locks 3 s after the hedge, as it says, and stays locked past the alert's time (7 s): the look owed for his return holds the verdict while he
  // is away, and at his return its 400 (the function there, no alert: a gone address) gives "No alert yet…" (round 30: "Couldn't send. Check
  // the connection…" was said in his lock at the alert's time, and the look's 400 at his return could not take it back)
  await allow(queued); out.ga1 = await run({ plan: there4, askMs: 2500, steps: [{ at: 100, hide: true }, { at: 2100, hide: false }, { at: 7000, obey: 7000 }], readAt: [13500, 15500],
    prep: `fns.pushWait.lead = 6000; fns.pushWait.room = 4000; window.__troubleUntil = ${at(6000)};`, ...clean2 });
  // the same with a short lock, back before the alert's time (round 30's FB1 scene): "No alert yet…" at the alert's time, as before
  await allow(queued); out.ga1short = await run({ plan: there4, askMs: 2500, steps: [{ at: 100, hide: true }, { at: 2100, hide: false }, { at: 7000, obey: 2000 }], readAt: [13500],
    prep: `fns.pushWait.lead = 6000; fns.pushWait.room = 4000; window.__troubleUntil = ${at(6000)};`, ...clean2 });
  // a person who never locks: nothing held in front, the verdict at the alert's time (the connection's words: the look and its read failed)
  await allow(queued); out.ga1stay = await run({ plan: there4, askMs: 2500, steps: [{ at: 100, hide: true }, { at: 2100, hide: false }], readAt: [13500],
    prep: `fns.pushWait.lead = 6000; fns.pushWait.room = 4000; window.__troubleUntil = ${at(6000)};`, ...clean2 });
  // GA2, GB1: the same road, he never locks at the hedge: the connection's words at the alert's time with the page in front; then he leaves
  // 3 s (to check his Wi-Fi, as the words say) and comes back, the line clear: those words give way to "Checking…", the look owed for that
  // return goes, its 400, "No alert yet…", kept through Back and Notifications again (round 30: that return reset their flag under the
  // connection's words, which stood on a working line, and Back and Notifications again wiped them to the plain words)
  await allow(queued); out.ga2 = await run({ plan: there4, askMs: 2500, steps: [{ at: 100, hide: true }, { at: 2100, hide: false }, { at: 15000, hide: true }, { at: 18000, hide: false }, { at: 19000, nav: true }], readAt: [13000, 18500, 20500],
    prep: `fns.pushWait.lead = 6000; fns.pushWait.room = 4000; window.__troubleUntil = ${at(6000)};`, ...clean2 });
  // GA3: CB2's road, the hedge's look's one more out 1.5 s (past the trouble) when the test ends (a sign-out's give-up), then back with no
  // status: nothing is sent after it, the sign-in's read neither (round 30: the guard reached only a look the wait let go; this one sent the read)
  await allow(queued); out.ga3 = await run({ plan: `[{ ms: 1500, answer: __ans.lost() }, { answer: __ans.lost() }]`, askMs: 2500, steps: [{ at: 100, hide: true }, { at: 2100, hide: false }, { at: 6000, gone: true }], readAt: [6500, 8500],
    prep: `fns.pushWait.lead = 6000; fns.pushWait.room = 4000; window.__troubleUntil = ${at(4100)};`, ...clean2 });
  // GB2: the lock's road (the ask's answer cut by a 1.7 s lock just after the tap), the resume's trouble 2.6 s after EVERY return (AN1's
  // premise), the right secret, its alert slow (at +9.8 s): the hedge's look, its one more and its read fail in the trouble (the look owed
  // for his next return); he locks as told, back before the alert is due: no look then, the order standing; his short locks as told after
  // it keep the order (no look owed for round 26's BA1 clause to read), and his next lock catches the ring (round 30: the look went at that
  // early return, failed in the trouble again, stayed owed through his short locks, and "Checking…" at the second brief return let the
  // alert come with Fiala open)
  const gb2steps = [{ at: 100, hide: true }, { at: 1800, hide: false }, { at: 3500, obey: 1600 }, { at: 5600, obey: 800 }, { at: 6900, obey: 800 }, { at: 8200, obey: 800 }, { at: 9500, obey: 2000 }, { at: 9800, alert: true }];
  await allow(queued); out.gb2 = await run({ plan: there4, askMs: 1000, steps: gb2steps, readAt: [9700, 12500],
    prep: `fns.pushWait.lead = 6000; fns.pushWait.room = 4000; window.__troubleAfterShow = 2600;`, ...clean2 });
  return out;
}, { width: 402, height: 812, scale: 2, dark: false, mobile: true, touch: true });
