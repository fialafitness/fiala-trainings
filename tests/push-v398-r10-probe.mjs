// Run by push-v398-r10.test.js in its own process: v398's check round 10 (24 Dec 2026, two reviewers) on the real page in headless Chrome,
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

  // U1, V2: a test made done by an earlier test's late alert still has its own coming; the next test, a 429 within the pace, listens for it
  for (const mac of [false, true]) {
    await asMac(mac); await allow(queued);
    await tapTest(); await sleep(200); const t1 = await waitNow();
    await sleep(4400); const first = await said();                    // its time passed, no alert yet (a slow push service)
    await tapTest(); await sleep(200); const t2 = await waitNow();    // he tries again
    await messageFor(t1.id); const late = await said();               // the first test's late alert, Fiala in front: on his iPhone it ends nothing, the second's own alert still coming (round 14, AD2); on his Mac it counts
    await ev(`window.__invoke = ${soon}; return true;`); await tapTest(); await sleep(200); const t3 = await waitNow(); const third = await said();   // he tries again within the pace
    let back;
    if (mac) { await messageFor(t2.id); back = await said(); }        // the second test's own alert, the page in front
    else { await setHidden(true); await sleep(400); await noteFor(t2.id); await sleep(2000); await setHidden(false); await sleep(250); back = await said(); }   // locked as told, the second test's own alert while locked, back once it is due
    await sleep(4000); const last = await said();                     // past the third test's own time
    out[mac ? "u1mac" : "u1phone"] = { first, secondHas1: t2.ids.includes(t1.id), late, third, thirdHas2: t3.ids.includes(t2.id), back, last };
  }
  await asMac(false);

  // V2: after a 429 any test alert since its ask counts, even one whose number was heard (the browser's resend of the first ask queued a second alert)
  await allow(queued); await tapTest(); await sleep(200); const v1 = await waitNow(); await messageFor(v1.id); out.v2First = await said();
  await ev(`window.__invoke = ${soon}; return true;`); await tapTest(); await sleep(200); out.v2Soon = await said();
  await setHidden(true); await sleep(400); await noteFor(v1.id); await sleep(2000); await setHidden(false); await sleep(250); out.v2Back = await said();
  await sleep(2600); out.v2Last = await said();

  // U4, V1: locked as told and back before the alert is due: the order to lock stands; locked again, the alert while locked: "The alert came."
  await ev(`fns.pushWait.lead = 4000; fns.pushWait.room = 4000; return true;`);   // the lock below is more than a moment (1.75 s: round 22, AS4), so the alert's time is 4 s here
  await allow(queued); await tapTest(); await sleep(200); out.u4Order = await said(); const t4 = await waitNow();
  await setHidden(true); await sleep(1600); await setHidden(false); await sleep(100); out.u4Before = await said();
  await setHidden(true); await sleep(800); await noteFor(t4.id); await sleep(800); await setHidden(false); await sleep(250); out.u4Came = await said();
  await ev(`fns.pushWait.lead = 2000; fns.pushWait.room = 2000; return true;`);

  // V3: an answer lost with the function there (its look answered): on a phone the order to lock, the alert while locked heard; a computer's words without
  await allow(lost); await tapTest(); await sleep(300); out.v3Phone = await said(); const t5 = await waitNow();
  await setHidden(true); await sleep(400); await noteFor(t5.id); await sleep(2000); await setHidden(false); await sleep(250); out.v3Came = await said();
  await asMac(true); await allow(lost); await tapTest(); await sleep(300); out.v3Mac = await said(); await asMac(false);

  // V4: a 429 just after an ask that sent nothing ("isn't saved"; then Off and On, as those words say): wait, no order to lock, nothing awaited
  await allow(`{ data: { devices: 1, here: false, sent: 0, gone: 0, failed: 0, refused: 0, busy: 0 }, error: null }`);
  await tapTest(); await sleep(200); out.v4None = await said();
  await tap("#notifOn"); await sleep(500); await tap("#notifOn"); await sleep(700);
  await ev(`window.__invoke = ${soon}; return true;`); await tapTest(); await sleep(200); out.v4Soon = await said(); out.v4Wait = await waitNow();

  // U3: a sign-out marks the record as being given up; a later look with the address still here and no give-up on its way (as at the next load,
  // the give-up not answered) gives it up again, never takes it back as his
  await allow(queued); await sleep(100); out.u3Before = await page();
  await ev(`const h = window.__held; h.unsubscribe = function () { window.__log.push("unsubscribe slow"); return new Promise((r) => setTimeout(() => r(false), 1500)); }; return true;`);
  out.u3Mark = await ev(`await fns.pushLeaving(); fns.pushGone(); await __wait(200); return JSON.parse(localStorage.getItem(${JSON.stringify(MARK)}) || "null");`);
  await sleep(1700); await ev(`window.__log.splice(0); return true;`);
  await seed(); await ev(`await fns.notifLook(); return true;`); await toNotif(); await sleep(300); out.u3After = await page();
  return out;
}, { width: 402, height: 812, scale: 2, dark: false, mobile: true, touch: true });
