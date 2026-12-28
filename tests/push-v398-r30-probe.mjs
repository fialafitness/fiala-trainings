// Run by push-v398-r30.test.js in its own process: v398's check round 30 (27 Dec 2026, two reviewers) on the real page in headless Chrome,
// made-up people only; the browser's push parts and the server stand in through the app's own hooks (fns.pushHooks), each
// getSubscription and subscribe handing over a new object, as a browser does (round 3, E1). Round 29's probe's stand-ins and schedule
// included (round 26's `obey` and `alert` steps, round 28's read held for the unlock, round 29's resume's trouble), and a second trouble
// window, as after a later return. Prints one JSON line.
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
  out.CHECKING = await ev(`return fns.TW.checking;`); out.OFFLINE = await ev(`return fns.TW.offline;`); out.SECRET = await ev(`return fns.TW.secret;`);
  // the resume's trouble (round 29's probe), and a second window [__trouble2From, __trouble2Until): every look and sign-in's read sent in it fails
  await ev(`const f = fns.pushHooks.sb.functions, prevI = f.invoke; const inT = () => Date.now() < (window.__troubleUntil || 0) || (Date.now() >= (window.__trouble2From || Infinity) && Date.now() < (window.__trouble2Until || 0));
    f.invoke = (name, o) => { if (o && o.body && o.body.kind === "look" && inT()) { window.__log.push("look"); return new Promise((r) => setTimeout(() => r({ data: null, error: { message: "Load failed" } }), 5)); } return prevI(name, o); };
    const a = fns.pushHooks.sb.auth, prevU = a.getUser; a.getUser = () => { if (inT()) { window.__reads = (window.__reads || 0) + 1; return new Promise((r) => setTimeout(() => r({ data: null, error: { message: "Load failed" } }), window.__troubleReadMs || 5)); } return prevU(); }; return true;`);
  const clean2 = { after: `fns.pushWait.lead = 2000; fns.pushWait.room = 2000; window.__troubleUntil = 0; window.__troubleReadMs = 0; window.__trouble2From = Infinity; window.__trouble2Until = 0;` };
  const at = (ms) => `Date.now() + 1200 + ${ms}`;   // run() waits 1.2 s before the tap
  const allSecret = `[{ answer: __ans.secret() }, { answer: __ans.secret() }, { answer: __ans.secret() }, { answer: __ans.secret() }]`;
  // FA1: CB2's road (a 2 s lock just after the tap, the ask's failure read 0.4 s after the unlock), the resume's trouble ending just after the
  // read's one more went (its reads failing after 0.6 s), the public key pasted for the secret: both reads fail, the lock's hedge, and its look,
  // sent at once, is past the trouble: its 503 names the secret before he locks (round 29: the look waited 1.5 s, he locked as told, and at
  // his return the trouble again failed it, its one more and its read: "Couldn't send. Check the connection…" at the alert's time)
  await allow(queued); out.fa1 = await run({ plan: allSecret, askMs: 2500, steps: [{ at: 100, hide: true }, { at: 2100, hide: false }, { at: 5900, obey: 2000 }], readAt: [5700, 13000],
    prep: `fns.pushWait.lead = 6000; fns.pushWait.room = 4000; window.__troubleUntil = ${at(4900)}; window.__troubleReadMs = 600; window.__trouble2From = ${at(7900)}; window.__trouble2Until = ${at(11300)};`, ...clean2 });
  // FA2: CB2's road with the trouble 1.2 s after the unlock: the look and the read lost, the read's one more cut by his second lock during
  // "Sending…" (its failure while he is away): the lock's hedge said while he is away, and at his return the look goes at once and names the
  // secret (round 29: it waited 1.5 s more after that return, he locked again as the order still said, the secret named a lock later)
  await allow(queued); out.fa2 = await run({ plan: allSecret, askMs: 2500, readPlan: `[{ ms: 1500, err: true }]`, steps: [{ at: 100, hide: true }, { at: 2100, hide: false }, { at: 4300, hide: true }, { at: 7000, hide: false }, { at: 7700, obey: 2000 }], readAt: [6900, 7500, 10500],
    prep: `fns.pushWait.lead = 6000; fns.pushWait.room = 4000; window.__troubleUntil = ${at(3300)};`, ...clean2 });
  // FB1: CB2's road, the resume's trouble outlasting the hedge's look and its one more (6 s from the tap), over before his lock; a slow reader
  // locks 3 s after the hedge: at his return, clear of the trouble, the look owed once more goes and names the secret (before: nothing was
  // owed, "Checking…", then "Couldn't send. Check the connection…" at the alert's time on a working line)
  await allow(queued); out.fb1 = await run({ plan: allSecret, askMs: 2500, steps: [{ at: 100, hide: true }, { at: 2100, hide: false }, { at: 7000, obey: 2000 }], readAt: [8900, 9500, 13000],
    prep: `fns.pushWait.lead = 6000; fns.pushWait.room = 4000; window.__troubleUntil = ${at(6000)};`, ...clean2 });
  // the same on a dead line (the trouble never ends): the look owed once more and its read fail too, the connection's words at the alert's time
  await allow(queued); out.fb1dead = await run({ plan: allSecret, askMs: 2500, steps: [{ at: 100, hide: true }, { at: 2100, hide: false }, { at: 7000, obey: 2000 }], readAt: [13000],
    prep: `fns.pushWait.lead = 6000; fns.pushWait.room = 4000; window.__troubleUntil = ${at(600000)};`, ...clean2 });
  // FA3: the hedge's look lost in the trouble with the page in front, its one more waiting 1.5 s, and the test ended during that wait (a
  // sign-out's give-up): nothing goes after the wait, no sign-in's read either (before: the read went 1.5 s on)
  await allow(queued); out.fa3 = await run({ plan: allSecret, askMs: 2500, steps: [{ at: 100, hide: true }, { at: 2100, hide: false }, { at: 4600, gone: true }], readAt: [4900, 7500],
    prep: `fns.pushWait.lead = 6000; fns.pushWait.room = 4000; window.__troubleUntil = ${at(4400)};`, ...clean2 });
  return out;
}, { width: 402, height: 812, scale: 2, dark: false, mobile: true, touch: true });
