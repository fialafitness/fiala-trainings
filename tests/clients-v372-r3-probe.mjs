// v372, check round 3 (the Clients page redesign): the real page in headless Chrome on a phone. Today's row stays fitted through a search (C-2);
// the fresh picture of the home keeps the row's scroll and fit (C-4, C-6); "No Results" stays above the field with the keys up at every Text Size (C-5).
import { runScene } from "./chrome-page.js";
const metrics = (p, w, h) => p.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: true });
await runScene(async (p) => {
  await p.evalJs(`(() => { window.__mk = (n) => { const i = window.__i, { fns, maps } = i; __seed({ view: "clients" }); maps.clients.clear(); maps.trainings.clear();
    for (let k = 0; k < n; k++) { const id = "c" + k; maps.clients.set(id, { id, name: "Client" + k + " Name", unit: "lb", sort: k, notes: { log: [] } });
      maps.trainings.set("t" + k, { id: "t" + k, clientId: id, title: "Legs", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r" + k, label: "1", name: "Back squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] }); }
    i.set({ view: { name: "clients" }, renderedTraining: null }); fns.render(); return true; };
    window.__peek = () => { const box = document.getElementById("clPins"), br = box.getBoundingClientRect(), right = Math.min(br.right, innerWidth), cs = [...box.children].map((b) => b.querySelector(".cl-ring").getBoundingClientRect()), part = cs.find((c) => c.left < right - 0.5 && c.right > right + 0.5); return { gap: getComputedStyle(box).columnGap, peek: part ? Math.round(right - part.left) : 0 }; };
    return true; })()`);
  const out = {};
  await metrics(p, 402, 874);
  Object.assign(out, await p.evalJs(`(async () => { const i = window.__i, { fns } = i, $ = (id) => document.getElementById(id), o = {};
    __mk(6); await __wait(150); o.fitted = __peek();
    /* C-2: a letter typed and taken out, a redraw and a resize while searching, then the search ends */
    $("cSearchIn").focus(); await __wait(80); $("cSearchIn").value = "a"; $("cSearchIn").dispatchEvent(new Event("input", { bubbles: true })); await __wait(60); $("cSearchIn").value = ""; $("cSearchIn").dispatchEvent(new Event("input", { bubbles: true })); await __wait(60);
    fns.render(); window.dispatchEvent(new Event("resize")); await __wait(60); fns.csEnd(); await __wait(120); o.afterSearch = __peek();
    /* C-4, C-6: the fresh picture of the home keeps where the row was scrolled, fitted */
    __mk(12); await __wait(150); $("clPins").scrollLeft = 200; await __wait(80); o.liveX = $("clPins").scrollLeft; o.liveGap = getComputedStyle($("clPins")).columnGap;
    [...$("clientList").children][1].querySelector("button").click(); await __wait(250); o.onClient = i.get().view.name;
    { const pic = fns.freshHomeShot(); const lay = document.createElement("div"); lay.style.cssText = "position:fixed;inset:0;z-index:-1"; lay.appendChild(pic); document.documentElement.appendChild(lay); if (pic._land) pic._land(); fns.shotPlace(pic); await __wait(40);
      const pc = pic.querySelector("#clPins"); o.fresh = { x: pc.scrollLeft, gap: getComputedStyle(pc).columnGap, mark: pic.dataset.pinsX }; lay.remove(); }
    await fns.goBackNow(); await __wait(300); o.landed = { x: $("clPins").scrollLeft, gap: getComputedStyle($("clPins")).columnGap };
    /* (check round 4, D-1) a row that emptied, then filled again, starts at its first circle; and so does the next account's after a sign-out */
    $("clPins").scrollLeft = 200; await __wait(80); for (const t of [...i.maps.trainings.values()]) t.date = "2099-01-01"; fns.render(); await __wait(120);
    __mk(12); await __wait(150); o.refilled = $("clPins").scrollLeft;
    $("clPins").scrollLeft = 200; await __wait(80); fns.showLogin(""); await __wait(120); __mk(12); await __wait(150); o.nextAccount = $("clPins").scrollLeft;
    /* (check round 5) the place is kept only for the row it was taken on (F-3), where the search gives the row back (F-2), and no picture outlives a sign-in page (F-1) */
    const mkD = (pre) => { for (let k = 0; k < 12; k++) { const id = pre + k; i.maps.clients.set(id, { id, name: pre.toUpperCase() + k + " Name", unit: "lb", sort: 20 + k, notes: { log: [] } }); i.maps.trainings.set("t" + id, { id: "t" + id, clientId: id, title: "Legs", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r" + id, label: "1", name: "Back squat", sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], unit: "lb" }] }); } };
    const away = () => { for (const t of [...i.maps.trainings.values()]) t.date = "2099-01-01"; };
    const at200 = async () => { __mk(12); await __wait(150); $("clPins").scrollLeft = 200; await __wait(80); };
    await at200(); away(); mkD("d"); fns.render(); await __wait(150); o.f3swap = $("clPins").scrollLeft;                    /* every circle changed in one drawing */
    await at200(); i.maps.trainings.delete("t0"); mkD("e"); for (const [k, t] of [...i.maps.trainings]) if (k.startsWith("te") && k !== "te0") i.maps.trainings.delete(k); fns.render(); await __wait(150); o.f3keep = $("clPins").scrollLeft;   /* one gone, one new: the same row */
    await at200(); { const RD = window.Date, shift = 86400e3; class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + shift); } static now() { return RD.now() + shift; } }
      const d1 = new RD(RD.now() + shift), next = d1.getFullYear() + "-" + String(d1.getMonth() + 1).padStart(2, "0") + "-" + String(d1.getDate()).padStart(2, "0");
      for (const t of [...i.maps.trainings.values()]) t.date = next;
      window.Date = FD; try { fns.render(); await __wait(150); o.f3day = $("clPins").scrollLeft; } finally { window.Date = RD; } }   /* the app left open overnight: the same clients the next day */
    const reorder = async () => { fns.clientsMenuItems().find((x) => x.label === "Reorder").onPick(); await __wait(150); };
    await at200(); await reorder(); away(); fns.render(); await __wait(100); mkD("f"); fns.render(); await __wait(100); fns.clientsOrderDone(); await __wait(150); o.f3order = $("clPins").scrollLeft;
    await at200(); await reorder(); fns.clientsOrderDone(); await __wait(150); o.f3orderKeep = $("clPins").scrollLeft;
    await at200(); $("cSearchIn").focus(); await __wait(120); away(); fns.render(); await __wait(100); mkD("g"); fns.render(); await __wait(100);
    fns.csEnd(); await __wait(150); o.f2end = $("clPins").scrollLeft; fns.render(); await __wait(150); o.f2next = $("clPins").scrollLeft;
    await at200(); $("cSearchIn").focus(); await __wait(120); fns.csEnd(); await __wait(150); o.f2keep = $("clPins").scrollLeft; fns.render(); await __wait(150); o.f2keepNext = $("clPins").scrollLeft;
    await at200(); fns.forceSwipe(true); [...$("clPins").children][5].click(); await __wait(300);
    fns.showLogin("Signed out. Sign in again to keep syncing."); await __wait(150); i.set({ signedIn: true, clientMode: false }); fns.render(); await __wait(200); o.f1view = i.get().view.name;
    { const st = fns.shotOf(fns.viewKey({ name: "clients" }) + "||"); o.f1stored = st ? st.dataset.pinsX : null; const fr = fns.freshHomeShot(); o.f1fresh = fr ? fr.dataset.pinsX : null; }
    await fns.goBackNow(); await __wait(300); o.f1landed = $("clPins").scrollLeft; fns.forceSwipe(false);
    return o; })()`));
  /* C-5: "No Results" with the keys up (a stand-in visual viewport 260 shorter, as an SE's keys), Text Size 16, 21 and 24 */
  await metrics(p, 375, 667); out.nores = {};
  for (const root of [16, 21, 24]) out.nores[root] = await p.evalJs(`(async () => { const i = window.__i, { fns } = i, $ = (id) => document.getElementById(id);
    const pr = $("typeProbe"); pr.style.fontSize = ${root} !== 16 ? (${root} * 17 / 16) + "px" : ""; window.dispatchEvent(new Event("resize")); await __wait(150);
    __mk(6); await __wait(150);
    const H = innerHeight, kb = 260, fake = new EventTarget(); Object.assign(fake, { height: H - kb, offsetTop: 0, offsetLeft: 0, width: innerWidth, pageTop: 0, scale: 1 });
    Object.defineProperty(window, "visualViewport", { configurable: true, get: () => fake });
    const inp = $("cSearchIn"); inp.focus(); await __wait(450); inp.value = "Zachary Montgomery-Williamson"; inp.dispatchEvent(new Event("input", { bubbles: true })); await __wait(450);
    const n = $("csNone"), sp = n.querySelector("span").getBoundingClientRect(), f = document.querySelector("#cSearch .cs-field").getBoundingClientRect(), t = $("csNoneT").getBoundingClientRect();
    const o = { root: parseFloat(getComputedStyle(document.documentElement).fontSize), shown: !n.hidden, lineEnd: Math.round(sp.bottom), titleTop: Math.round(t.top), fieldTop: Math.round(f.top), kb: document.documentElement.classList.contains("cs-kb") };
    fns.csEnd(); await __wait(100); delete window.visualViewport; return o; })()`);
  out.errors = await p.evalJs(`window.__errs || []`);
  return out;
});
