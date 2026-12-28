// Run by push-v398-r2.test.js in its own process: v398's check round 2 (24 Dec 2026, two reviewers) on the real page in headless Chrome,
// made-up people only; the browser's push parts and the server stand in through the app's own hooks (fns.pushHooks), as in
// push-v398-probe.mjs and push-v398-r1-probe.mjs. Prints one JSON line.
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

  // C1, D7: Off while a test's first save is on its way: nothing is sent (it went to every device), the late save is undone, nothing claims it saved
  await fresh();
  await ev(`window.__rpcErr = { push_save: { message: "Load failed" } }; return true;`);   // no signal: allowed, not saved
  await tap("#notifOn"); await sleep(500); out.unsaved = await page();
  await ev(`window.__rpcErr = {}; window.__rpcDelay = { push_save: 1500 }; return true;`);   // the signal back, the server slow
  await tap("#notifTest"); await sleep(150); out.saving = await page();
  await sleep(150); await tap("#notifOn"); await sleep(2600); out.offMidSave = await page(); await ev(`window.__rpcDelay = {}; return true;`);

  // C4, D1: a test on its way, then Off and On again: the new address's test goes, and the old test's answer never comes to its page
  await fresh(); await tap("#notifOn"); await sleep(500);
  await ev(`window.__invoke = { data: { devices: 1, here: false, sent: 0, gone: 0, failed: 0, refused: 0, busy: 0 }, error: null }; window.__invokeDelay = 3000; window.__log.splice(0); return true;`);   // the old test's answer: as the real function's after Off's drop
  await tap("#notifTest"); await sleep(150); out.d1Sending = await page();
  await tap("#notifOn"); await sleep(300); out.d1Off = await page();
  await tap("#notifOn"); await sleep(500); out.d1On = await page();
  await ev(`window.__invoke = { data: { devices: 1, here: true, sent: 1, gone: 0, failed: 0, refused: 0, busy: 0 }, error: null }; window.__invokeDelay = 0; return true;`);
  await tap("#notifTest"); await sleep(400); out.d1Test = await page();
  await sleep(2600); out.d1Later = await page();   // past the old test's 3 s: its "isn't saved" never comes

  // D3: turned on in the device's Settings while the page says off there: back on the page it says so, and one tap turns alerts on
  await fresh(); await ev(`window.__perm = "denied"; fns.paintNotif(); return true;`); out.denied = await page();
  await ev(`window.__perm = "granted"; document.dispatchEvent(new Event("visibilitychange")); await __wait(400); return true;`); out.backFromSettings = await page();
  await tap("#notifOn"); await sleep(500); out.oneTap = await page();

  // D4: alerts turned off in the device's settings, then Sign out: the address is still dropped and given up
  await ev(`window.__perm = "denied"; window.__log.splice(0); return true;`);
  await ev(`await fns.signOut(); await __wait(400); return true;`); out.deniedSignOut = await page();

  // D6: the push service silent, too busy or down: try again later (the address is fine), never "off and on"
  await fresh(); await tap("#notifOn"); await sleep(500);
  await ev(`window.__invoke = { data: { devices: 1, here: true, sent: 0, gone: 0, failed: 1, refused: 0, busy: 1 }, error: null }; return true;`);
  await tap("#notifTest"); await sleep(400); out.busy = await page();
  out.services = await ev(`return ["https://web.push.apple.com/x", "https://fcm.googleapis.com/fcm/send/x", "https://updates.push.services.mozilla.com/wpush/v2/x", "https://wns2-par02p.notify.windows.com/w/?token=x", "https://other.example.com/x"].map((u) => fns.serviceOf(u));`);

  // D8: opened fresh onto the page (a relaunch: the page's memory empty), the device holding its saved address, the server slow: on at once
  await seed(); await ev(`window.__perm = "granted"; window.__held = window.__mkSub(); localStorage.setItem(${JSON.stringify(MARK)}, JSON.stringify({ ep: window.__held.endpoint, who: "coach@example.com", saved: true })); window.__rpcDelay = { push_save: 3000 }; await fns.pushGone(); window.__held = window.__mkSub(); localStorage.setItem(${JSON.stringify(MARK)}, JSON.stringify({ ep: window.__held.endpoint, who: "coach@example.com", saved: true })); window.__log.splice(0); return true;`);
  await toNotif(); out.freshOpen = await page(); await sleep(3200); out.freshLater = await page(); await ev(`window.__rpcDelay = {}; return true;`);

  // D5: a Safari tab on an iPad (a Mac's user agent with touch): its own steps
  await setUA(UA.mac); await ev(`window.__here = false; fns.paintNotif(); return true;`); out.ipadTab = await page(); await ev(`window.__here = true; return true;`);

  // D2: a Mac's double click on the message banner's dim over Notifications: the second click lands on nothing (as over Units & Time)
  await p.send("Emulation.setTouchEmulationEnabled", { enabled: false, maxTouchPoints: 1 });
  await p.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  const click = async (pt, count) => { for (const type of ["mousePressed", "mouseReleased"]) await p.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", buttons: type === "mousePressed" ? 1 : 0, clickCount: count }); };
  const move = (pt) => p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y, button: "none", buttons: 0 });
  await ev(`__seed({ client: false, view: "clients", c: { trainerPhone: "+1 555 0101" } }); const t1 = maps.trainings.get("t1"); t1.rows[0].posts = [{ id: "p0", at: new Date(Date.now() - 3600000).toISOString(), by: "client", text: "Is this deep enough?" }];
    fns.forceSwipe(true); i.set({ syncedOnce: true, view: { name: "clients" }, sessionEmail: "coach@example.com" }); fns.render(); await __wait(250); fns.bnNews(); await __wait(100); document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(400);
    $("settingsBtn").click(); await __wait(500); window.__perm = "granted"; window.__held = window.__mkSub(); localStorage.setItem(${JSON.stringify(MARK)}, JSON.stringify({ ep: window.__held.endpoint, who: "coach@example.com", saved: true })); window.scrollTo(0, 0); return true;`);
  const row = await mid("#setNotif", false); await move(row); await click(row, 1); await sleep(2000);   // opened with a click; past its own second
  await ev(`const t1 = maps.trainings.get("t1"); t1.rows[0].posts.push({ id: "p" + Date.now(), at: new Date(Date.now() - 2000).toISOString(), by: "client", text: "And this one?" }); fns.bnNews(); await __wait(400); fns.bnExpand(); await __wait(500); window.__log.splice(0); return true;`);
  const at = await mid("#notifTest", false);
  out.dimUnder = await ev(`const el = document.elementFromPoint(${at.x}, ${at.y}); return el ? el.id || el.className : null;`);
  await move(at); await click(at, 1); await sleep(380); await click(at, 2); await sleep(700);   // a double click, its second 380 ms after the first (inside a Mac's double-click time)
  out.dimDouble = await ev(`return { banner: !$("msgBanner").hidden, log: window.__log.splice(0) };`);
  await sleep(1300); await click(at, 1); await sleep(500); out.dimLater = await ev(`return { log: window.__log.splice(0) };`);   // a click of its own later sends
  return out;
}, { width: 402, height: 812, scale: 2, dark: false, mobile: true, touch: true });
