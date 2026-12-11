// v372, check round 2 (the Clients page redesign): the real page in headless Chrome on a phone, made-up clients. Today's row shows part of the next
// circle whenever it scrolls (B-1); the swipe's pictures: the search field keeps its look (B-2a), Today's row keeps its scroll (B-2b), the home drawn
// fresh while words are typed lands where it shows (A-4), an empty search ends before a row is left (B-7), the new client's row is in the picture (B-4);
// only paused clients: "No workouts today" (B-2d).
import { runScene } from "./chrome-page.js";
const metrics = (p, w) => p.send("Emulation.setDeviceMetricsOverride", { width: w, height: 874, deviceScaleFactor: 2, mobile: true });
await runScene(async (p) => {
  const out = { pins: {} };
  await p.evalJs(`(() => { window.__mk = (n, extra) => { const i = window.__i, { fns, maps } = i; __seed({ view: "clients" }); maps.clients.clear(); maps.trainings.clear();
    for (let k = 0; k < n; k++) { const id = "c" + k; maps.clients.set(id, { id, name: ["Alex Moreno", "Jordan Lee", "Sam Rivera", "Taylor Brooks", "Maya Chen", "Chris Walker", "Emma Davis", "Noah Patel", "Olivia Grant", "Ethan Brooks", "Ava Johnson", "Liam Smith"][k % 12], unit: "lb", sort: k, notes: { log: [] }, ...(extra || {}) });
      if (!(extra && extra.paused)) maps.trainings.set("t" + k, { id: "t" + k, clientId: id, title: "Legs", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r" + k, label: "1", name: "Back squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] }); }
    maps.clients.set("00000000-0000-4000-8000-0000000000f1", { id: "00000000-0000-4000-8000-0000000000f1", name: "Templates", kind: "templates", sort: -1 });
    i.set({ view: { name: "clients" }, renderedTraining: null }); fns.render(); return true; }; return true; })()`);
  for (const w of [320, 375, 390, 393, 402, 430, 440]) {
    await metrics(p, w); out.pins[w] = await p.evalJs(`(async () => { const r = {}, $ = (id) => document.getElementById(id);
      for (const n of [5, 6, 12]) { __mk(n); await __wait(120); const box = $("clPins"), br = box.getBoundingClientRect(), right = Math.min(br.right, innerWidth), cs = [...box.children].map((b) => b.querySelector(".cl-ring").getBoundingClientRect());
        const part = cs.find((c) => c.left < right - 0.5 && c.right > right + 0.5);
        r[n] = { scrolls: box.scrollWidth > box.clientWidth + 0.5, peek: part ? Math.round(right - part.left) : 0, whole: cs.filter((c) => c.right <= right + 0.5).length, gap: getComputedStyle(box).columnGap }; }
      return r; })()`);
  }
  await metrics(p, 402);
  Object.assign(out, await p.evalJs(`(async () => {
    const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), o = {}, T = (el) => (el ? el.textContent.replace(/\\s+/g, " ").trim() : null);
    const typeIn = async (t) => { $("cSearchIn").focus(); $("cSearchIn").value = t; $("cSearchIn").dispatchEvent(new Event("input", { bubbles: true })); await __wait(80); };
    /* B-2a: the search's copy in a picture keeps the field's look */
    __mk(12); await __wait(120); await typeIn("jo");
    { const pic = fns.captureScreen(); document.documentElement.appendChild(pic); await __wait(30); const live = getComputedStyle($("cSearchIn")), cp = pic.querySelector(".shot-search input"), cc = cp ? getComputedStyle(cp) : null;
      o.fieldCopy = cc ? { size: cc.fontSize === live.fontSize, bg: cc.backgroundColor === live.backgroundColor, border: cc.borderTopWidth === live.borderTopWidth, ml: cc.marginLeft === live.marginLeft, value: cp.value } : null; pic.remove(); }
    fns.csEnd(); await __wait(80);
    /* B-2b: Today's row keeps its scroll in the picture */
    $("clPins").scrollLeft = 200; await __wait(40);
    { const pic = fns.captureScreen(); document.documentElement.appendChild(pic); fns.shotPlace(pic); await __wait(30); o.pinsCopy = { live: $("clPins").scrollLeft, copy: pic.querySelector("#clPins").scrollLeft }; pic.remove(); }
    /* A-4: the home drawn fresh while words are typed: no top, the rows where Back lands them */
    $("clPins").scrollLeft = 0; await typeIn("jo"); const first = () => [...$("clientList").children].find((li) => !li.hidden);
    first().querySelector("button").click(); await __wait(250); o.onClient = i.get().view.name;
    { const pic = fns.freshHomeShot(); const lay = document.createElement("div"); lay.style.cssText = "position:fixed;inset:0;z-index:-1"; lay.appendChild(pic); document.documentElement.appendChild(lay); if (pic._land) pic._land(); fns.shotPlace(pic); await __wait(40);
      const row = [...pic.querySelectorAll("#clientList > li")].find((li) => !li.hidden), top = pic.querySelector("#clTop"); o.fresh = { y: row ? Math.round(row.getBoundingClientRect().top) : null, top: top ? getComputedStyle(top).display : null }; lay.remove(); }
    await fns.goBackNow(); await __wait(300); { const row = first(); o.landed = { y: row ? Math.round(row.getBoundingClientRect().top) : null, searching: fns.csState().on }; }
    fns.csEnd(); await __wait(80);
    /* B-7: an empty search ends before a row is left */
    $("cSearchIn").focus(); await __wait(60); o.emptyOn = fns.csState().on; first().querySelector("button").click(); await __wait(200); o.emptyLeft = { view: i.get().view.name, on: fns.csState().on };
    await fns.goBackNow(); await __wait(300);
    /* B-4: the new client's row is in the picture of the page left */
    fns.forceSwipe(true); document.dispatchEvent(new TouchEvent("touchstart", { touches: [], bubbles: true })); window.dispatchEvent(new TouchEvent("touchstart", { bubbles: true }));
    $("clientList").dispatchEvent(new TouchEvent("touchstart", { bubbles: true, touches: [new Touch({ identifier: 1, target: $("clientList"), clientX: 200, clientY: 400 })] }));
    fns.ncOpen(); await __wait(450); const ty = (id, t) => { $(id).value = t; $(id).dispatchEvent(new Event("input", { bubbles: true })); }; ty("ncFirst", "Jamie"); ty("ncLast", "Santos"); await __wait(60); $("ncOk").click(); await __wait(300);
    { const pic = fns.shotOf(fns.viewKey({ name: "clients" }) + "||"); o.ncShot = pic ? [...pic.querySelectorAll("#clientList .nm")].map(T).includes("Jamie Santos") : "no picture"; }
    fns.forceSwipe(false); await fns.goBackNow(); await __wait(300);
    /* B-2d: only paused clients */
    __mk(3, { paused: true }); await __wait(120); o.onlyPaused = { none: !$("clNone").hidden, words: T($("clNone")), inactive: !$("inactiveList").hidden };
    o.errors = window.__errs || []; return o;
  })()`));
  return out;
});
