// Run by alerts-words.test.js in its own process: the words under Allow Notifications on the real page (index.html, its CSS, the real app code) in
// headless Chrome, in Fiala as an app of its own on a Mac and everywhere else. Made-up people only; the browser's push parts, its question and the
// server stand in through the app's own hooks (fns.pushHooks), so nothing leaves the computer. Whether Fiala is an app of its own is asked of
// matchMedia, the one question answered here (Chrome's own controls cannot play it). Arguments: a device ("each": one after another, the question
// up and then answered no), then "coach" or "client". Prints one JSON line. SHOTS=<folder> also saves pictures; DARK=1 takes them in the dark look.
import { runScene } from "./chrome-page.js";
import { writeFileSync, mkdirSync } from "node:fs";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SHOTS = process.env.SHOTS || "", [, , WHERE = "dock", WHO = "coach"] = process.argv;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/", SAFARI = MAC + "605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15", CHROME = MAC + "537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36";
const DEVICES = {                                                  // [the browser's name for itself, an app of its own, a touch screen]
  dock: [SAFARI, true, false], "chrome app": [CHROME, true, false],
  "safari tab": [SAFARI, false, false], "chrome tab": [CHROME, false, false],
  "windows app": ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36", true, false],
  "android app": ["Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36", true, true],
  "android tab": ["Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36", false, true],
  "android firefox": ["Mozilla/5.0 (Android 15; Mobile; rv:146.0) Gecko/146.0 Firefox/146.0", true, true],
  iphone: ["Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148", true, true],
  ipad: [SAFARI, true, true],                                      // an iPad says it is a Mac, with a touch screen
};
const [ua, own, touch] = DEVICES[WHERE === "each" ? "safari tab" : WHERE], desk = !touch, client = WHO === "client";
await runScene(async (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`), out = {};
  const shot = async (name) => { if (!SHOTS) return; await sleep(250); const r = await p.send("Page.captureScreenshot", { format: "png" }); writeFileSync(SHOTS + "/" + name + ".png", Buffer.from(r.result.data, "base64")); };
  await p.send("Emulation.setUserAgentOverride", { userAgent: ua });
  // the question: up until answer() says how it was answered; the address held back until give() (as on a slow line to the push service)
  await ev(`window.__own = ${own}; const real = window.matchMedia.bind(window); window.matchMedia = (q) => (q === "(display-mode: standalone)" ? { matches: window.__own, media: q, addEventListener() {}, removeEventListener() {} } : real(q));
    window.__perm = "default"; window.__held = null; window.__asks = 0; window.__n0 = 0; window.__open = null;
    window.Notification = class { static get permission() { return window.__perm; } static requestPermission() { return Promise.resolve(window.__perm); } };
    const address = () => { const ep = "https://web.push.apple.com/made-up-" + ++window.__n0; return { endpoint: ep, toJSON: () => ({ endpoint: ep, keys: { p256dh: "B" + "x".repeat(86), auth: "a".repeat(22) } }), unsubscribe: () => { window.__held = null; return Promise.resolve(true); } }; };
    window.__address = address; window.__server = new Set(); window.__saves = []; window.__hold = false; window.__looks = []; window.__holdLook = false;   /* the addresses the server holds; a save, or a look at the device, whose answer is kept back */
    window.__reg = { pushManager: { getSubscription: () => { const v = window.__held; return window.__holdLook ? new Promise((r) => window.__looks.push(() => r(v))) : Promise.resolve(v); }, subscribe: () => new Promise((ok, no) => { if (window.__perm === "default") window.__asks++; window.__open = { ok, no }; }) } };
    window.__answer = (a) => { window.__perm = a; }; window.__give = () => { const o = window.__open; window.__open = null; if (!o) return; if (window.__perm === "granted") { window.__held = address(); o.ok(window.__held); } else o.no(Object.assign(new Error("denied"), { name: "NotAllowedError" })); };
    const set = { soon: true, lead: 60, left: true, new: true, say: true, pack: true };
    fns.pushHooks.here = () => true; fns.pushHooks.reg = () => window.__reg; fns.pushHooks.open = () => Promise.resolve(null);
    fns.pushHooks.sb = { auth: { getUser: () => Promise.resolve({ data: { user: { id: "u1" } }, error: null }) }, functions: { invoke: () => Promise.resolve({ data: null, error: null }) }, rpc: (name, a) => { const v = { data: name === "client_alerts" ? { ...set } : null, error: null }; if (name === "push_save") window.__server.add(a.p_endpoint); if (name === "push_drop") window.__server.delete(a.p_endpoint);
      return window.__hold && name === "push_save" ? new Promise((r) => window.__saves.push(() => r(v))) : Promise.resolve(v); } };
    __seed({ client: ${client}, view: "client", c: { trainerPhone: "+1 555 0101" } });
    i.set({ sessionEmail: ${client} ? "jane@example.com" : "coach@example.com", view: ${client} ? { name: "client", id: "c1" } : { name: "clients" }, renderedTraining: null }); fns.render(); if (${client}) await fns.herSay();
    $("settingsBtn").click(); await __wait(600); $("setNotif").click(); await __wait(700);
    window.__feet = []; new MutationObserver(() => window.__feet.push($("notifFoot").textContent)).observe($("notifFoot"), { childList: true, characterData: true, subtree: true }); return true;`);
  const settled = () => sleep(500);                                // the switch's own guard against a double click's second
  const page = () => ev(`const sw = $("notifOn"); return { foot: $("notifFoot").textContent, on: sw.getAttribute("aria-checked") === "true", shut: sw.getAttribute("aria-disabled") === "true", busy: sw.getAttribute("aria-busy") === "true", more: !$("notifMore").hidden };`);
  const feet = () => ev(`return window.__feet.splice(0);`);        // every words the page has shown since the last look, in their order
  const press = async () => { const pt = await ev(`const r = $("notifOn").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await p.send("Input.dispatchMouseEvent", { type, ...pt, ...(type === "mouseMoved" ? {} : { button: "left", clickCount: 1 }) }); await sleep(150); };
  out.view = await ev(`return { shown: $("vNotif").getClientRects().length > 0, client: document.body.classList.contains("client") };`);
  if (WHERE === "each") {
    out.each = {};
    for (const [name, [agent, alone, finger]] of Object.entries(DEVICES)) {
      await p.send("Emulation.setUserAgentOverride", { userAgent: agent }); await p.send("Emulation.setTouchEmulationEnabled", { enabled: finger, ...(finger ? { maxTouchPoints: 5 } : {}) });
      await ev(`window.__own = ${alone}; __answer("default"); document.dispatchEvent(new Event("visibilitychange")); return true;`); await settled(); const start = (await page()).foot;
      await press(); const asking = (await page()).foot; await ev(`__answer("denied"); __give(); return true;`); await sleep(150); out.each[name] = { start, asking, refused: (await page()).foot };
    }
    return out;
  }
  out.start = await page(); await shot("1-before");
  // the question up, then Allow, its address still on the way, then there
  await press(); out.asking = await page(); await shot("2-asking"); await sleep(700); out.stillAsking = await page(); out.asks = await ev(`return window.__asks;`);
  await ev(`__answer("granted"); return true;`); await sleep(420); out.allowed = await page(); await ev(`__give(); return true;`); await sleep(150); out.on = await page(); out.feetAllowed = await feet(); await shot("3-on");
  // off, and on again: allowed already, so nothing is asked
  await settled(); await press(); await feet(); await settled(); await press(); await sleep(400); out.again = await page(); await ev(`__give(); return true;`); await sleep(150); out.feetAgain = await feet();
  // off, the question once more (as on another device), answered no: said at once, the push service's own refusal still to come
  await settled(); await press(); await ev(`__answer("default"); return true;`); await settled(); await press(); out.askedAgain = (await page()).foot; await ev(`__answer("denied"); return true;`); await sleep(420); out.refused = await page(); await ev(`__give(); return true;`); await sleep(150); out.shut = await page(); await shot("4-refused");
  await settled(); await press(); out.pressed = [await page(), await ev(`return !!window.__open;`)];   // shut: a press asks nothing
  // turned on in the device's own settings, and back
  await ev(`__answer("granted"); document.dispatchEvent(new Event("visibilitychange")); await __wait(100); return true;`); out.mended = await page();
  // the device slow to give the address (30 Dec 2026: a Mac's line to Apple's push service dead, 45 s until it had a new one). The wait's clock is this
  // script's own here: __step(ms) lets that much go by, a quarter of a second at a time; __away(ms) as with Fiala put away, the page standing still
  await ev(`const si = window.setInterval.bind(window), ci = window.clearInterval.bind(window), dn = Date.now; let at = dn(); const waits = [], tick = () => { for (const f of [...waits]) if (f) f(); };
    Date.now = () => at; window.setInterval = (f, ms, ...a) => (ms === 250 ? "w" + waits.push(f) : si(f, ms, ...a)); window.clearInterval = (id) => { if (/^w\\d+$/.test(String(id))) waits[String(id).slice(1) - 1] = null; else ci(id); };
    window.__step = (ms) => { for (let left = ms; left > 0; left -= 250) { at += 250; tick(); } }; window.__away = (ms) => { at += ms; tick(); }; window.__clocks = () => { Date.now = dn; window.setInterval = si; window.clearInterval = ci; };
    window.__reach = () => { window.__late = window.__held = window.__address(); }; window.__hand = () => { const o = window.__open; window.__open = null; o.ok(window.__late); }; return true;`);
  const slow = (out.slow = {}), step = async (ms) => { await ev(`__step(${ms}); return true;`); return { ...(await page()), awaiting: await ev(`return fns.pushAwaiting ? fns.pushAwaiting() : null;`) }; }, give = async () => { await ev(`__give(); return true;`); await sleep(150); return page(); };
  await settled(); await feet(); await press(); slow.at1 = await step(1500); slow.at2 = await step(1000); await shot("5-slow"); slow.at45 = await step(43000); slow.on = await give(); slow.after = await ev(`return fns.pushAwaiting ? fns.pushAwaiting() : null;`); slow.feet = await feet();
  // off and on again, and Fiala put away for ten minutes meanwhile
  await settled(); await press(); await settled(); await press(); slow.before = await step(3000); await ev(`__away(600000); return true;`); slow.back = await page(); slow.backOn = await give();
  // never given: the wait ends, and the address that comes after it changes nothing here; pressed again it is on
  await settled(); await press(); await settled(); await press(); slow.at89 = await step(89000); slow.ended = await step(2000); slow.tooLate = await give(); await settled(); await press(); slow.again = await give();
  // another page up as the wait ends: Notifications says so when it is next opened, once
  const away = async () => { await ev(`$("back").click(); await __wait(500); return true;`); }, back = async () => { await ev(`$("setNotif").click(); await __wait(700); return true;`); return page(); };
  await settled(); await press(); await settled(); await press(); await step(3000); await away(); await step(90000); slow.left = await back(); await away(); slow.leftOnce = await back(); await press(); await give();
  // a sign-out that does not go through while the new address's save is still out: the server has dropped the address, and hears it again
  await settled(); await press(); await settled(); await press(); await ev(`window.__hold = true; return true;`); await give();
  slow.stay = await ev(`await fns.pushLeaving(); window.__hold = false; const gone = !window.__server.has(window.__held.endpoint); fns.pushStay(); await __wait(300); for (const f of window.__saves.splice(0)) f(); await __wait(300); return { gone, held: window.__server.has(window.__held.endpoint), saved: fns.notifState().saved };`); slow.stayOn = await page();
  // back on screen just as the address is there and not yet handed over: the page's look leaves it to the switch
  await settled(); await press(); await settled(); await press(); await step(3000); await ev(`__reach(); document.dispatchEvent(new Event("visibilitychange")); await __wait(150); __hand(); await __wait(150); return true;`); slow.look = { ...(await page()), held: await ev(`return !!window.__held && window.__held === window.__late;`) };
  // a look begun before the address was there, its "none" handed over just after the switch has it: the switch keeps it
  await settled(); await press(); await settled(); await press(); await ev(`window.__holdLook = true; document.dispatchEvent(new Event("visibilitychange")); await __wait(100); window.__holdLook = false; window.__hold = true; return true;`); await give();
  slow.looks = await ev(`const n = window.__looks.length; for (const f of window.__looks.splice(0)) f(); await __wait(100); window.__hold = false; for (const f of window.__saves.splice(0)) f(); await __wait(200); return n;`); slow.lateLook = await page();
  // a sign-out during the wait, and the next sign-in's own: the old one's clock says nothing under it
  await settled(); await press(); await settled(); await press(); await step(1000); await ev(`await fns.pushGone(); fns.paintNotif(); return true;`); await settled(); await press(); slow.next1 = await step(1500); slow.next2 = await step(1000); slow.nextOn = await give();
  // and one with the words already up: the next sign-in's wait begins without them
  await settled(); await press(); await settled(); await press(); await step(3000); await ev(`await fns.pushGone(); fns.paintNotif(); return true;`); await settled(); await press(); slow.next3 = await step(1500); await give(); await ev(`__clocks(); return true;`);
  await settled(); await press();
  // a question nobody answers: the wait ends, and so do its words
  await ev(`__answer("default"); fns.pushWait.max = 900; return true;`); await settled(); await press(); out.unanswered = [(await page()).foot]; await sleep(1300); out.unanswered.push(await page());
  return out;
}, { width: desk ? 1100 : 402, height: desk ? 700 : 812, scale: 2, mobile: !desk, touch: !desk, dark: !!process.env.DARK });
