// v361: the package card's "…" and Time Away on the real page in headless Chrome (time-away.test.js): the disc and its 44-point target, the app's own
// menu from a real press, the sheet and its rows, the day picker over it (Escape closes the picker only), the check, the plane's pop and the line's
// turn to Steel blue (and none on a page opened anew, none with Reduce Motion), End Time Away, her app, dark, and a double press on the menu's row.
import { runScene } from "./chrome-page.js";
const TPL = "00000000-0000-4000-8000-0000000000f1";
const MODE = process.argv[2] || "";
await runScene(async (p) => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  if (MODE === "r1") {   /* v361's check round 1: the day pills (R1-4), the pop-ups' keyboard ring (R1-5), the pop on an "Active" 4-week card (R1-10) */
    const seedR1 = (plan, pk) => p.evalJs(`(() => { __seed({ view: "client", c: { plan: ${JSON.stringify(plan)} } }); const i = window.__i; i.maps.clients.set("${TPL}", { id: "${TPL}", name: "Templates", kind: "templates", packages: [${JSON.stringify(pk)}] }); i.fns.render(); return true; })()`);
    const P10 = { id: "pa", name: "In-home 10", kind: "sessions", size: 10, startedOn: "2026-01-01", adjust: 4 }, K10 = { id: "pa", name: "In-home 10", kind: "sessions", size: 10, inPerson: true };
    const measure = `(() => { const b = document.getElementById("awUntil"), r = b.getBoundingClientRect(), row = b.closest("li").getBoundingClientRect(), lab = document.getElementById("awUntilLabel").getBoundingClientRect();
      return { fits: b.scrollWidth <= b.clientWidth + 0.5, inRow: r.right <= row.right + 0.5 && r.left >= row.left - 0.5, apart: lab.right <= r.left - 4 || r.top >= lab.bottom - 1 }; })()`;
    await seedR1(P10, K10); await wait(600);
    const pill = await p.evalJs(`(async () => { const f = window.__i.fns; f.openAway("c1", { detail: 0 }); await __wait(450); document.getElementById("awEnds").value = "date"; f.awSet({ until: "2027-01-05" }); await __wait(60); const m = ${measure}; return { fits: m.fits, inRow: m.inRow }; })()`);
    await p.send("Emulation.setDeviceMetricsOverride", { width: 320, height: 640, deviceScaleFactor: 2, mobile: true });
    pill.big = await p.evalJs(`(async () => { document.documentElement.style.fontSize = "28px"; window.__i.fns.awSet({ until: "2026-12-18" }); await __wait(120); const m = ${measure}; document.documentElement.style.fontSize = ""; return m; })()`);
    await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 874, deviceScaleFactor: 2, mobile: true });
    const ring = await p.evalJs(`(async () => { const $ = (id) => document.getElementById(id), out = {};
      for (const [k, id] of [["ends", "awEnds"], ["uses", "awUses"]]) { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true })); $(id).focus(); await __wait(30); out[k] = $(id).tagName === "BUTTON" && document.activeElement === $(id) && $(id).matches(".pop-btn") && [...document.styleSheets].some((ss) => (() => { try { return [...ss.cssRules]; } catch (_) { return []; } })().some((r) => r.selectorText && r.selectorText.includes(".pop-btn:focus-visible") && /outline:[^;]*solid/.test(r.style.cssText))); $(id).blur(); }   /* (v362: the app's own pop-up button, its ring its :focus-visible) */
      window.__i.fns.closeAway(); return out; })()`);
    await seedR1({ id: "pm", name: "4-week plan", kind: "monthly", startedOn: "2026-11-01" }, { id: "pm", name: "4-week plan", kind: "monthly", size: 8, inPerson: true });
    const activePop = await p.evalJs(`(async () => { const f = window.__i.fns; f.go({ name: "training", id: "t1" }); await __wait(300); f.go({ name: "client", id: "c1" }); await __wait(600); f.awayQuick("c1", { detail: 0 }); await __wait(20); return document.getElementById("planAway").classList.contains("pop"); })()`);
    return { r1: { pill, ring, activePop } };
  }
  if (MODE === "r2") {   /* v361's check round 2: "Complete · On hold" beside the "…" (R2-7), the keyboard after End Time Away while on hold (R2-9) */
    const seedHeld = () => p.evalJs(`(() => { __seed({ view: "client", c: { plan: { id: "pa", name: "In-home 10", kind: "sessions", size: 10, startedOn: "2026-01-01", adjust: 10, whenDone: "pause", packs: 1, away: [{ from: window.__i.fns.today() }] } } }); const i = window.__i; i.maps.clients.set("${TPL}", { id: "${TPL}", name: "Templates", kind: "templates", packages: [{ id: "pa", name: "In-home 10", kind: "sessions", size: 10, inPerson: true, whenDone: "pause" }] }); i.fns.render(); return true; })()`);
    const oneLine = `(() => { const sm = document.getElementById("planSmall"), tn = [...sm.childNodes].find((n) => n.nodeType === 3 && /On/.test(n.textContent)); if (!tn) return null; const tx = tn.textContent, at = (i, n) => { const r = document.createRange(); r.setStart(tn, i); r.setEnd(tn, i + n); return r.getBoundingClientRect().top; };
      const i = tx.indexOf("On"), j = tx.indexOf("Hold"); return Math.abs(at(i, 2) - at(j, 4)) < 2; })()`;
    const hold = {};
    await p.send("Emulation.setDeviceMetricsOverride", { width: 320, height: 640, deviceScaleFactor: 2, mobile: true }); await seedHeld(); await wait(500); hold.w320 = await p.evalJs(oneLine);
    await p.send("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 2, mobile: true }); await p.evalJs(`(() => { document.documentElement.style.fontSize = "24px"; window.__i.fns.render(); return true; })()`); await wait(500); hold.w375 = await p.evalJs(oneLine);
    await p.evalJs(`(() => { document.documentElement.style.fontSize = ""; return true; })()`);
    await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 874, deviceScaleFactor: 2, mobile: true }); await seedHeld(); await wait(500);
    const key = async (k, code, vk) => { await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, text: "\r" }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk }); };   /* (Return with its text: a button's click) */
    await p.evalJs(`(() => { document.getElementById("planMore").focus(); return true; })()`); await key("Enter", "Enter", 13); await wait(400);
    await key("Enter", "Enter", 13); await wait(400);   /* the menu's one row: End Time Away */
    const focus = await p.evalJs(`({ more: !document.getElementById("planMore").hidden, on: (document.activeElement && document.activeElement.id) || document.activeElement.tagName })`);
    return { r2: { hold, focus } };
  }
  const press = async (x, y, n = 1) => { for (let k = 1; k <= n; k++) { await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: k }); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: k }); if (k < n) await wait(70); } };
  const centre = (sel) => p.evalJs(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  const LAB = `const lab = (b) => ((b.querySelector(".mtwo > span") || b.querySelector("span") || b).textContent);`;   /* a row's own name (a two-line row: the name above its line) */
  const rowAt = (label) => p.evalJs(`(() => { ${LAB} const b = [...document.querySelectorAll("#whenPop .wopt")].find((x) => lab(x) === ${JSON.stringify(label)}); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  const menuNow = `(() => { ${LAB} return [...document.querySelectorAll("#whenPop .wopt")].map(lab); })()`;
  const seed = (extra = "") => p.evalJs(`(() => { __seed({ view: "client", c: { plan: { id: "pa", name: "In-home 10", kind: "sessions", size: 10, startedOn: "2026-01-01", adjust: 4 } } }); const i = window.__i; i.maps.clients.set("${TPL}", { id: "${TPL}", name: "Templates", kind: "templates", packages: [{ id: "pa", name: "In-home 10", kind: "sessions", size: 10, inPerson: true }] }); i.maps.trainings.get("t1").inPerson = true; ${extra} i.fns.render(); return true; })()`);
  const after = `getComputedStyle(document.querySelector("#planBar i"), "::after").opacity`;
  await seed(); await wait(1100);
  const disc = await p.evalJs(`(() => { const b = document.getElementById("planMore"), r = b.getBoundingClientRect(), c = document.getElementById("planCard").getBoundingClientRect();
    const hits = (x, y) => { const e = document.elementFromPoint(x, y); return !!(e && e.closest("#planMore")); };
    const out = hits(r.left - 3, r.top + r.height / 2) && hits(r.right + 3, r.top + r.height / 2) && hits(r.left + r.width / 2, r.top - 3) && hits(r.left + r.width / 2, r.bottom + 3);
    return { w: Math.round(r.width), h: Math.round(r.height), hit: out ? 44 : 36, label: b.getAttribute("aria-label"), bg: getComputedStyle(b).backgroundColor, right: Math.abs(c.right - 16 - r.right) < 1 }; })()`);
  let [x, y] = await centre("#planMore"); await press(x, y); await wait(400);
  const menu = await p.evalJs(menuNow);
  [x, y] = await rowAt("Time Away"); await press(x, y); await wait(500);   /* one tap: no sheet, the plane */
  const quick = await p.evalJs(`({ sheet: !document.getElementById("awSheet").hidden, dot: !document.getElementById("planAway").hidden })`);
  [x, y] = await centre("#planMore"); await press(x, y); await wait(400); quick.menu = await p.evalJs(menuNow);
  [x, y] = await rowAt("End Time Away"); await press(x, y); await wait(500); quick.off = await p.evalJs(`!document.getElementById("planAway").hidden`);
  [x, y] = await centre("#planMore"); await press(x, y); await wait(400);
  [x, y] = await rowAt("Plan Time Away"); await press(x, y); await wait(500);
  const sheet = await p.evalJs(`(() => { const $ = (id) => document.getElementById(id), sel = (id) => $(id + "V").textContent;   /* (v362: the app's own pop-up, its words) */
    return { open: !$("awSheet").hidden, title: $("awTitle").textContent, who: $("awWho").textContent, starts: $("awFrom").textContent, ends: sel("awEnds"), uses: sel("awUses"), pill: getComputedStyle($("awFrom")).backgroundColor !== "rgba(0, 0, 0, 0)", focusX: document.activeElement === $("awX") }; })()`);
  [x, y] = await centre("#awFrom"); await press(x, y); await wait(500);
  const picker = await p.evalJs(`(async () => { const $ = (id) => document.getElementById(id), r = $("datePick").querySelector(".sheet").getBoundingClientRect(), top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    const out = { open: !$("datePick").hidden, onTop: !!(top && top.closest("#datePick")), sheetInert: $("awSheet").inert, before: ($("dpGrid").querySelectorAll("button.off").length > 0 || new Date().getDate() === 1) && !!$("dpGrid").querySelector("button.today:not(:disabled)") };
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await __wait(200); out.escKeepsSheet = $("datePick").hidden && !$("awSheet").hidden && !$("awSheet").inert; return out; })()`);
  [x, y] = await centre("#awOk"); await press(x, y); await wait(120);
  const saved = await p.evalJs(`(async () => { const d = document.getElementById("planAway"), mid = +${after}, pop = d.classList.contains("pop"); await __wait(700); const r = d.getBoundingClientRect();   /* (its size once the pop has played: the pop scales it) */
    return { closed: document.getElementById("awSheet").hidden, mid, end: +${after}, pop, dot: { w: Math.round(r.width), h: Math.round(r.height), bg: getComputedStyle(d).backgroundColor } }; })()`);
  const track = await p.evalJs(`getComputedStyle(document.getElementById("planBar")).backgroundColor`);
  const opened = await p.evalJs(`(async () => { const f = window.__i.fns; f.go({ name: "training", id: "t1" }); await __wait(300); f.go({ name: "client", id: "c1" }); await __wait(30); return { line: +${after}, pop: document.getElementById("planAway").classList.contains("pop") }; })()`);
  await wait(600);
  [x, y] = await centre("#planMore"); await press(x, y); await wait(400);
  [x, y] = await rowAt("End Time Away"); await press(x, y); await wait(800);
  const ended = await p.evalJs(`({ dot: !document.getElementById("planAway").hidden, end: +${after} })`);
  await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  const calm = await p.evalJs(`(async () => { const f = window.__i.fns; f.openAway("c1", { detail: 0 }); await __wait(400); f.awSave({ detail: 0 }); await __wait(20); return { line: +${after}, pop: document.getElementById("planAway").classList.contains("pop") }; })()`);
  await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  await p.evalJs(`(() => { __seed({ client: true, view: "client", c: { plan: { id: "pa", name: "In-home 10", clientName: "10 Sessions", kind: "sessions", size: 10, startedOn: "2026-01-01", adjust: 4, away: [{ from: window.__i.fns.today() }] } } }); return true; })()`); await wait(400);
  const client = await p.evalJs(`({ dot: !document.getElementById("planAway").hidden, more: !document.getElementById("planAdjust").hidden && !document.getElementById("planMore").hidden })`);
  await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] }); await wait(100);
  const dark = await p.evalJs(`({ dot: getComputedStyle(document.getElementById("planAway")).backgroundColor, track: getComputedStyle(document.getElementById("planBar")).backgroundColor })`);
  await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });
  await seed(); await wait(900);
  [x, y] = await centre("#planMore"); await press(x, y); await wait(400);
  [x, y] = await rowAt("Plan Time Away"); await press(x, y, 2); await wait(450);
  const double = await p.evalJs(`({ open: !document.getElementById("awSheet").hidden, steps: !document.getElementById("planSteps").hidden, ends: document.getElementById("awEnds").value, uses: document.getElementById("awUses").value })`);
  const voice = await p.evalJs(`(async () => { const f = window.__i.fns, $ = (id) => document.getElementById(id); f.awSave({ detail: 0 }); await __wait(50); const open = $("planAway").getAttribute("aria-label");
    f.awayEnd("c1", { detail: 0 }); f.openAway("c1", { detail: 0 }); await __wait(400); $("awEnds").value = "1"; f.awPaint(); f.awSave({ detail: 0 }); await __wait(50); return { open, until: $("planAway").getAttribute("aria-label") }; })()`);
  const pill = await p.evalJs(`(async () => { const i = window.__i, f = i.fns, read = () => document.getElementById("bxText").textContent;   /* (v366: the words of In Person's row in the top bar) */
    const c = i.maps.clients.get("c1"); c.plan = { ...c.plan, away: undefined, sessionType: "virtual" }; i.maps.trainings.get("t1").inPerson = true; f.go({ name: "training", id: "t1" }); await __wait(300); const virtual = read();
    f.go({ name: "client", id: "c1" }); await __wait(100); c.plan = { ...c.plan, sessionType: undefined }; f.go({ name: "training", id: "t1" }); await __wait(300); return { virtual, person: read() }; })()`);
  return { disc, menu, quick, sheet, picker, saved, track, opened, ended, calm, client, dark, double, voice, pill };
}, { width: 402, height: 874, scale: 2 });
