// Run by push-v398-r26.test.js in its own process: v398's check round 26 (26 Dec 2026, two reviewers) on the real page in headless Chrome,
// made-up people only; the browser's push parts and the server stand in through the app's own hooks (fns.pushHooks), each
// getSubscription and subscribe handing over a new object, as a browser does (round 3, E1). Round 25's probe's stand-ins and schedule, with
// two more kinds of step: `obey` (a person who does as the words say: locks, for that many ms, only if the words say to lock: any "lock your") and `alert`
// (the test's own alert arrives: the worker's note if the page is away, the phone locked; its message if the page is in front). Prints one JSON line.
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
      for (const e of todo) { const d = t0 + e.at - Date.now(); if (d > 0) await __wait(d); if (e.k === "read") reads["+" + e.at] = st(); else if (e.note) window.__arrived = { id: tid, at: Date.now() - 5 }; else if (e.msg) navigator.serviceWorker.dispatchEvent(new MessageEvent("message", { data: { type: "push-test", id: tid, at: Date.now() - 5 } })); else if (e.nav) { $("back").click(); await __wait(400); $("setNotif").click(); } else if (e.obey) { if (/lock your /i.test($("notifSaid").textContent)) { window.__obeyed.push(e.at); hide(true); setTimeout(() => hide(false), e.obey); } } else if (e.alert) { if (document.visibilityState === "hidden") window.__arrived = { id: tid, at: Date.now() - 5 }; else navigator.serviceWorker.dispatchEvent(new MessageEvent("message", { data: { type: "push-test", id: tid, at: Date.now() - 5 } })); } else if (e.msgPrev) { const w2 = fns.notifWaitNow(); navigator.serviceWorker.dispatchEvent(new MessageEvent("message", { data: { type: "push-test", id: w2 && w2.ids[1], at: Date.now() - 5 } })); } else hide(e.hide); }
      return reads;`);
    await ev(`window.__lookPlan = null; window.__readPlan = null; window.__invokeDelay = 0; window.__userDelay = 0; window.__userErr = null; ${after} return true;`);
    return reads;
  };
  const allLost = `[{ answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }]`;
  const allThere = `[{ answer: __ans.there() }, { answer: __ans.there() }, { answer: __ans.there() }]`;
  const lead4 = { prep: `fns.pushWait.lead = 4000; fns.pushWait.room = 4000;`, after: `fns.pushWait.lead = 2000; fns.pushWait.room = 2000;` };
  out.NONE = await ev(`return fns.TW.none;`); out.SECRET = await ev(`return fns.TW.secret;`); out.CHECKING = await ev(`return fns.TW.checking;`); out.NOTYET = await ev(`return fns.TW.notyet;`); out.CAME = await ev(`return fns.TW.came;`);
  out.OPEN = await ev(`return "The alert came while Fiala was open. Try again, and keep your " + (fns.devWord ? fns.devWord() : "iPhone") + " locked until the alert comes.";`);
  // BA1: the lock's road (he locks just after the tap, 2.5 s, the ask's answer lost in the lock), each look sent at an unlock lost (the resume's
  // trouble, round 19's AN1 premise); then a person who does as the words say: reads 0.7 s, locks briefly (1.1 s, read as a brief look away)
  // whenever the words say to lock. Back once the alert is due with "Lock your iPhone again…" up and a look owed, the first time: the order
  // kept, the look sent; the next time "Checking…" (round 25: "Checking…" the first time, so he stayed, and an alert later than due came with
  // Fiala open)
  const lockRoad = [{ at: 300, hide: true }, { at: 2800, hide: false }, { at: 3500, obey: 1100 }, { at: 5300, obey: 1100 }, { at: 7000, obey: 1100 }];
  await allow(queued); out.ba1r = await run({ plan: allLost, askMs: 700, steps: [...lockRoad, { at: 5800, alert: true }], readAt: [4800, 6700, 7600] });
  // BA1, JWT verification left on (every look unread, the sign-in's read answering): the order kept once, then "Checking…" at the next brief
  // return once due, then "No alert yet…" (round 25's AZ2 verdict, one short lock later; round 24: the order for as long as he obeys)
  await allow(queued); out.ba1j = await run({ plan: allLost, askMs: 700, steps: lockRoad, readAt: [4800, 6700, 8800] });
  // BA1: a brief return before the alert is due uses up nothing: the lock just after the tap (1.7 s), a short lock as told (0.5 s) back before
  // the alert is due, then another (1.1 s) back once it is due, a look still owed or out each time: the order kept there, the look going
  await allow(queued); out.ba1early = await run({ plan: allLost, askMs: 700, steps: [{ at: 300, hide: true }, { at: 2000, hide: false }, { at: 2300, obey: 500 }, { at: 3600, obey: 1100 }], readAt: [2900, 4900] });
  // BB1: round 19's AN2 road (a 2 s lock just after the tap, the ask's failure read 0.4 s after the unlock, its look cut by a brief look
  // away), so round 24's AW1 order at the return and the look sent at once (2.8 s on its way); he locks as told (0.7 s on, 2 s) and that
  // look fails only after he is back: that return answered at once, "Checking…" once due, before then the order again (round 25: the wait
  // began after it and never saw it, so the order he had just obeyed stood, and he locked again for nothing)
  const an2 = [{ at: 100, hide: true }, { at: 2100, hide: false }, { at: 2700, hide: true }, { at: 3200, hide: false }];
  const bb1 = [...an2, { at: 3900, obey: 2000 }, { at: 6700, obey: 2000 }];
  const slowQuick = `[{ ms: 500, answer: __ans.lost() }, { ms: 2800, answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }]`;
  await allow(queued); out.bb1j = await run({ plan: slowQuick, askMs: 2500, steps: bb1, readAt: [6300, 8000] });
  await allow(queued); out.bb1s = await run({ plan: `[{ ms: 500, answer: __ans.lost() }, { ms: 2800, answer: __ans.lost() }, { answer: __ans.secret() }]`, askMs: 2500, steps: bb1, readAt: [6300, 8000] });
  const lead6 = { prep: `fns.pushWait.lead = 6000; fns.pushWait.room = 6000;`, after: `fns.pushWait.lead = 2000; fns.pushWait.room = 2000;` };
  await allow(queued); out.bb1early = await run({ plan: slowQuick, askMs: 2500, steps: bb1, readAt: [6300, 9000], ...lead6 });
  // BB1's control: a brief look away (0.4 s) cutting that look, its failure after the return: no lock, so the order stands and the look goes
  // again 1.5 s in front, as before
  await allow(queued); out.bb1brief = await run({ plan: `[{ ms: 500, answer: __ans.lost() }, { ms: 1000, answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }]`, askMs: 2500, steps: [...an2, { at: 3700, hide: true }, { at: 4100, hide: false }], readAt: [4400, 6300] });
  // BA2, BB3: round 19's AN2 road after a long lock (6 s, longer than the alert's time: the function's 4 s and its way 4 s here): the ask's
  // failure read 0.4 s after the unlock, its look cut by a brief look away, the lost answer's order and the look sent at once, unread with the
  // page in front; he locks as told (0.7 s on, 1.6 s). Since round 28 (DA2, DB1) no holding lock's clock: back before the alert's time counted
  // from the failure's reading, "Lock your iPhone again…", one lock more (the price for a setup that sends nothing), then the setup named
  const longLock = [{ at: 100, hide: true }, { at: 6100, hide: false }, { at: 6700, hide: true }, { at: 7200, hide: false }, { at: 7900, obey: 1600 }, { at: 10600, obey: 2000 }];   // since round 27 (CA1, CB1) the lock longer than the alert's whole time: the function's 3.5 s and its way 2.5 s here
  await allow(queued); out.ba2j = await run({ plan: `[{ ms: 500, answer: __ans.lost() }, { ms: 300, answer: __ans.lost() }, { answer: __ans.lost() }, { answer: __ans.lost() }]`, askMs: 6500, steps: longLock, readAt: [10200, 12500, 14500], prep: `fns.pushWait.lead = 3500; fns.pushWait.room = 2500;`, after: `fns.pushWait.lead = 2000; fns.pushWait.room = 2000;` });
  // BA2's clock only on AN2's road: a lock during "Sending…" (2 s just after the tap), then the ask's failure on a slow way up 1.9 s after
  // that unlock, during a brief look away (AS1's road, not AN2's): the alert's time from that failure's reading, as round 25 (the function's
  // 5 s and the alert's way 6 s each here); he locks as told (3 s), back before then: the order again
  await allow(queued); out.ba2road = await run({ plan: allLost, askMs: 4000, steps: [{ at: 100, hide: true }, { at: 2100, hide: false }, { at: 3700, hide: true }, { at: 4300, hide: false }, { at: 5000, obey: 3000 }], readAt: [8300], ...lead6 });
  // BB4: AS1's road (a brief look away over the ask's cut answer: the order at the return, its look lost), a slow line (the looks 1.3 s on
  // their way); he does as the words say, reading 0.7 s and locking 1 s: the wait's first brief return once due keeps the order and sends the
  // look at once, his next short lock cuts it, the return after says "Checking…", and the look's 400 then keeps "Checking…" (round 25: the
  // order to lock again, AZ1's flip one lock later), "No alert yet…" dated from that reading
  const bb4 = [{ at: 400, hide: true }, { at: 1000, hide: false }, { at: 1700, obey: 1000 }, { at: 3400, obey: 1000 }, { at: 5100, obey: 1000 }, { at: 6800, obey: 1000 }, { at: 8500, obey: 1000 }, { at: 11300, obey: 1000 }];
  await allow(queued); out.bb4 = await run({ plan: `[{ answer: __ans.lost() }, { ms: 1300, answer: __ans.lost() }, { ms: 1300, answer: __ans.there() }]`, askMs: 700, steps: bb4, readAt: [9000, 11000, 15500] });
  return out;
}, { width: 402, height: 812, scale: 2, dark: false, mobile: true, touch: true });
