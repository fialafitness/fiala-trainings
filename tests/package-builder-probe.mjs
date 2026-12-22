// v360: the package builder on the real page in headless Chrome (package-builder.test.js): New Package's two steps, which rows sit in which card for a
// Sessions and a Time package (and with sessions inside), Save and the row it leaves on the page, a package opened again to change it, Delete there,
// a number typed with the keyboard kept (its row not drawn again under it), and a tap on the dim.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  await p.evalJs(`(() => { __seed({ view: "client" }); const i = window.__i; i.maps.clients.set("00000000-0000-4000-8000-0000000000f1", { id: "00000000-0000-4000-8000-0000000000f1", name: "Templates", kind: "templates", packages: [] }); i.fns.showPackages(); return true; })()`);
  await wait(200);
  const cards = `(() => [...document.querySelectorAll("#pkForm > ul")].map((ul) => [...ul.querySelectorAll(":scope > li")].map((li) => { const s = li.querySelector(".srow > span:first-child, button > span:first-child"); return s ? s.textContent.trim() : ""; })))()`;
  const step1 = await p.evalJs(`(async () => { document.getElementById("tAdd").click(); await __wait(450); const sh = document.getElementById("pkSheet");
    return { open: !sh.hidden && getComputedStyle(sh).display !== "none", title: document.getElementById("pkTitle").textContent, cards: [...document.querySelectorAll("#pkStep1 .pk-type b")].map((b) => b.textContent), ok: !document.getElementById("pkOk").hidden }; })()`);
  const sessions = await p.evalJs(`(async () => { document.querySelector('#pkStep1 .pk-type[data-kind="sessions"]').click(); await __wait(50);
    return { big: document.getElementById("pkBig").textContent, back: document.getElementById("pkX").classList.contains("back"), ok: !document.getElementById("pkOk").hidden, cards: ${cards} }; })()`);
  const time = await p.evalJs(`(async () => { document.getElementById("pkX").click(); await __wait(50); document.querySelector('#pkStep1 .pk-type[data-kind="monthly"]').click(); await __wait(50);
    const a = ${cards}; document.getElementById("pkInc").click(); await __wait(50); const b = ${cards}; return { cards: a, inc: b }; })()`);
  const typedKeepsFocus = await p.evalJs(`(async () => { const s = document.getElementById("pkPrice"); s.focus(); s.value = "800"; s.dispatchEvent(new Event("input", { bubbles: true })); await __wait(50); return document.activeElement === s; })()`);
  const saved = await p.evalJs(`(async () => { document.getElementById("pkX").click(); await __wait(50); document.querySelector('#pkStep1 .pk-type[data-kind="sessions"]').click(); await __wait(50);
    const set = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === "SELECT" || e.classList.contains("pop-btn") ? "change" : "input", { bubbles: true })); };
    set("pkName", "In-home 10"); set("pkSize", "10"); set("pkPrice", "1500"); set("pkDone", "pause");
    document.getElementById("pkOk").click(); await __wait(80);
    return { closed: document.getElementById("pkSheet").hidden, rows: [...document.querySelectorAll("#packList .pk-row")].map((b) => [b.querySelector(".pk-rn").textContent, b.querySelector(".pk-rs").textContent]) }; })()`);
  const edit = await p.evalJs(`(async () => { document.querySelector("#packList .pk-row").click(); await __wait(450);
    return { open: !document.getElementById("pkSheet").hidden, big: document.getElementById("pkBig").textContent, back: document.getElementById("pkX").classList.contains("back"), del: !!document.querySelector("#pkForm #pkDel"), size: document.getElementById("pkSize").value }; })()`);
  const pull = await p.evalJs(`(async () => { const st = () => window.__i.fns.pkState(); const before = st().holds; const n = document.getElementById("pkName"); n.value = "In-home 12"; n.dispatchEvent(new Event("input", { bubbles: true })); const after = st().holds;
    const dim = document.getElementById("pkSheet"); dim.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); dim.click(); await __wait(50);
    const q = document.querySelector("#whenPop .mtitle.mq"), asked = !document.getElementById("pkSheet").hidden && !!q ? q.textContent : null;   /* v389 (the owner's pick, "Yes ask if Apple asks"): with a change, the dim asks first */
    await __wait(400); const row = [...document.querySelectorAll("#whenPop .wopt")].find((x) => x.textContent.trim() === "Discard Changes"); if (row) row.click(); await __wait(100);
    return { registered: before === false && asked === "Discard your changes?" && document.getElementById("pkSheet").hidden, holdsWhenTyped: after }; })()`);
  const r1 = await p.evalJs(`(async () => {   /* v360's check round 1 */
    const f = window.__i.fns, $ = (id) => document.getElementById(id), sh = $("pkSheet"), out = {};
    f.showPackages(); await __wait(50); $("packList").querySelector(".pk-row").click(); await __wait(450);
    $("pkName").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); sh.click(); await __wait(30); out.pressFromBox = !sh.hidden;   /* R1-2 */
    out.wheelRule = getComputedStyle(document.querySelector("#pkForm .settings-list li")).overscrollBehaviorY;   /* R1-3 */
    out.bodyRule = getComputedStyle($("pkBody")).overscrollBehaviorY;
    out.bigCase = getComputedStyle($("pkBig")).textTransform;   /* R1-9 */
    out.switchGrows = getComputedStyle(document.querySelector("#pkForm .sw-row > span:first-child")).flexGrow;   /* R1-10 */
    const n = $("pkName"); n.value = "In-home 11"; n.dispatchEvent(new Event("input", { bubbles: true }));
    $("pkDel").click(); await __wait(450); $("askNo").click(); await __wait(80); out.cancelKeeps = $("pkName").value;   /* R1-11 */
    f.closePk(); await __wait(30); $("tAdd").click(); await __wait(450); document.querySelector('#pkStep1 .pk-type[data-kind="monthly"]').click(); await __wait(50);
    $("pkInc").focus(); $("pkInc").click(); await __wait(30); out.incFocus = document.activeElement === $("pkInc");   /* R1-14 */
    f.closePk(); await __wait(30); const r0 = $("packList").querySelector(".pk-row"); r0.focus(); r0.click(); await __wait(450); $("pkOk").click(); await __wait(80);   /* the keyboard on the row, as on the Mac: Save draws the rows again */
    const a = document.activeElement; out.savedFocus = a && a.classList && a.classList.contains("pk-row") ? a.querySelector(".pk-rn").textContent : String(a && a.id);   /* R1-8 */
    return out; })()`);
  const r2 = await p.evalJs(`(async () => {   /* v360's check round 2 */
    const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id), out = {};
    f.closePk(); await __wait(30); $("packList").querySelector(".pk-row").click(); await __wait(450);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true })); out.ring = $("pkType").tagName === "BUTTON" && [...document.styleSheets].some((ss) => (() => { try { return [...ss.cssRules]; } catch (_) { return []; } })().some((r) => r.selectorText && r.selectorText.includes(".pop-btn:focus-visible") && /outline:[^;]*solid/.test(r.style.cssText)));   /* R2-1 (v362: the app's own pop-up button: the keyboard's ring is its :focus-visible) */
    out.wraps = ["pkTypeRow", "pkDoneRow"].map((id) => $(id).firstElementChild.classList.contains("wrap"));   /* R2-4 */
    document.body.focus(); $("pkDel").click(); await __wait(450); $("askYes").click(); await __wait(80); const a = document.activeElement; out.delFocus = !!a && a !== document.body && (a.id === "tAdd" || a.classList.contains("pk-row"));   /* R2-2 */
    __seed({ view: "client", c: { plan: { id: "s", name: "In-home 10", kind: "sessions", size: 10, startedOn: "2026-01-01", adjust: 10, whenDone: "pause", packs: 1 } } }); await __wait(400);
    return out; })()`);
  const pt = await p.evalJs(`(() => { const b = document.getElementById("planRenew").getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  for (const n of [1, 2]) { await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: n }); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: n }); await wait(70); }   /* R2-5: a real double tap (a person's: its second click carries detail 2) */
  await wait(250); r2.renewTwice = await p.evalJs(`(() => { const i = window.__i; return { packs: i.maps.clients.get("c1").plan.packs, steps: !document.getElementById("planSteps").hidden, view: i.get().view.name, page: !!(i.fns.settingsPage() && i.fns.settingsPage().open) }; })()`);
  await p.send("Emulation.setDeviceMetricsOverride", { width: 320, height: 640, deviceScaleFactor: 2, mobile: true });
  const r3 = await p.evalJs(`(async () => {   /* v360's check round 3, R3-1 */
    const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id); document.documentElement.style.fontSize = "24px";
    __seed({ view: "client" }); i.maps.clients.set("00000000-0000-4000-8000-0000000000f1", { id: "00000000-0000-4000-8000-0000000000f1", name: "Templates", kind: "templates", packages: [{ id: "t", name: "Concierge Month", kind: "monthly", size: 8, inPerson: true, carry: true, whenDone: "renew", length: 1, unit: "months" }] });
    f.showPackages(); await __wait(100); f.openPk("t", { detail: 0, preventDefault() {}, stopPropagation() {} }); await __wait(200);
    const row = $("pkTypeRow").firstElementChild.getBoundingClientRect(), v = $("pkTypeRow").querySelector(".pop-sel").getBoundingClientRect(), lab = $("pkTypeRow").querySelector(".srow > span").getBoundingClientRect();
    const out = { carryRight: Math.round(row.right - v.right), wrapped: v.top >= lab.bottom - 1 }; document.documentElement.style.fontSize = ""; return out; })()`);
  await p.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });   /* a Mac window: there the second press of a double press landed on Access's Paused (check round 7); before r4, which hands Fiala to another window */
  const r6 = await p.evalJs(`(async () => {   /* v360's check round 6, R6-1 (v364: Starts' Today, where + was): a client whose plan had ended, on a package that renews now */
    const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id), T = "00000000-0000-4000-8000-0000000000f1";
    __seed({ view: "client", c: { plan: { id: "m", name: "4-week plan", kind: "monthly", startedOn: "2026-01-05", until: "2026-02-01" } } });
    i.maps.clients.set(T, { id: T, name: "Templates", kind: "templates", packages: [{ id: "m", name: "4-week plan", kind: "monthly", whenDone: "renew" }] });
    f.render(); f.showClientCard(); await __wait(100); f.showSub("plan", "card"); await __wait(450);
    const b = $("planStart").getBoundingClientRect();
    return { before: { row: !$("planStartRow").hidden, ends: /^Sun, Feb 1(,|$)/.test($("planEndV").textContent) }, x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  const press2 = async (x, y) => { for (const n of [1, 2]) { await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: n }); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: n }); await wait(70); } };   /* (check round 7, R7-1) a person's double press */
  await press2(r6.x, r6.y); await wait(400);
  const t6 = await p.evalJs(`(() => { const rs = [...document.querySelectorAll("#whenPop .wopt")], r = rs.find((b) => /^Today/.test(b.textContent.trim())); if (!r) return null; const q = r.getBoundingClientRect(); return { rows: rs.map((b) => (b.querySelector(".mtwo span") || b.querySelector("span")).textContent), x: q.left + q.width / 2, y: q.top + q.height / 2 }; })()`);
  r6.menu = t6 ? t6.rows : null; if (t6) await press2(t6.x, t6.y);
  await wait(250); r6.after = await p.evalJs(`(() => { const i = window.__i, f = i.fns, c = i.maps.clients.get("c1"), pl = c.plan;
    return { whenDone: pl.whenDone, noEnd: pl.until === undefined, startsToday: pl.startedOn === new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date()),   /* (v365's round 8, R8-3: Starts > Today is Los Angeles's day since v365's R1-1) */   /* (R15: Starts' Today is the app's day, appDay(): Los Angeles' when this device is a day behind it) */ row: !document.getElementById("planStartRow").hidden, paused: !!c.paused, menu: !document.getElementById("whenBg").hidden }; })()`); delete r6.x; delete r6.y;
  const v362 = await p.evalJs(`(async () => {   /* v362 (his rule of 7 Dec 2026, "you are not applying my Apple rules and design"): the app's own pop-ups, the pills with their wheel, the + in the bar (a Mac window) */
    const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id), out = {}, T = "00000000-0000-4000-8000-0000000000f1";
    f.closePk(); i.maps.clients.set(T, { id: T, name: "Templates", kind: "templates", packages: [{ id: "c", name: "Concierge Month", kind: "monthly", size: 8, inPerson: true, whenDone: "renew", price: 1200 }] });
    f.showPackages(); await __wait(100);
    out.plus = { shown: !$("tAdd").hidden, label: $("tAdd").getAttribute("aria-label"), row: !!$("packNew") };
    $("tAdd").click(); await __wait(450); out.plusOpens = f.pkState() ? $("pkTitle").textContent : "";
    document.querySelector('#pkStep1 .pk-type[data-kind="sessions"]').click(); await __wait(60);
    out.selects = document.querySelectorAll("#pkSheet select, #awSheet select").length; out.size = $("pkSizeBtn").textContent;
    $("pkType").click(); await __wait(400); const pop = $("whenPop"), r = pop.getBoundingClientRect(), top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    out.menu = { rows: [...pop.querySelectorAll(".wopt")].map((b) => b.textContent + (b.getAttribute("aria-current") === "true" ? " (ticked)" : "")), onTop: !!top && pop.contains(top) };
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await __wait(60); out.escape = { menu: !$("whenBg").hidden, sheet: !$("pkSheet").hidden };
    $("pkType").click(); await __wait(400); [...pop.querySelectorAll(".wopt")].find((b) => b.textContent === "Virtual").click(); await __wait(60);
    out.picked = [$("pkType").value, $("pkTypeV").textContent, $("pkDefLabel").textContent];
    $("pkSizeBtn").click(); await __wait(60); const col = document.querySelector("#pkForm .hd-wheel .hd-col");
    out.wheel = { open: !!col, under: !!col && col.closest("li").previousElementSibling === $("pkSizeRow"), expanded: $("pkSizeBtn").getAttribute("aria-expanded") };
    if (col) { col.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); col.scrollTop += 30.47 * 2; await __wait(450); }
    out.turned = [$("pkSizeBtn").textContent, $("pkSize").value];
    f.closePk(); await __wait(30); f.openPk("c", { detail: 0, preventDefault() {}, stopPropagation() {} }); await __wait(450);
    out.price = $("pkPrice").value; $("pkLenBtn").click(); await __wait(60);
    out.len = { pill: $("pkLenBtn").textContent, cols: document.querySelectorAll("#pkForm .hd-wheel .hd-col").length };
    f.closePk(); return out; })()`);
  const v362w = await p.evalJs(`(async () => {   /* v362: a Virtual package's words in her app (the agreed picture: "Virtual session 5 of 10") and on Progress's Attendance */
    const i = window.__i, $ = (id) => document.getElementById(id), out = {}, plan = { id: "pv", name: "Virtual 10", kind: "sessions", size: 10, startedOn: "2026-01-01", adjust: 4, sessionType: "virtual" };
    __seed({ client: true, view: "training", c: { plan }, t: { inPerson: true } }); await __wait(300); out.hers = $("bx").hidden ? null : $("bxText").textContent;
    __seed({ client: true, view: "training", c: { plan: { ...plan, sessionType: undefined, name: "In-home 10" } }, t: { inPerson: true } }); await __wait(300); out.inPerson = $("bx").hidden ? null : $("bxText").textContent;
    const done = (n) => { const d = new Date(Date.now() - n * 864e5); d.setHours(12, 0, 0, 0); return { inPerson: true, date: i.fns.localIso(d), completedAt: d.toISOString(), completedBy: "trainer" }; };
    __seed({ view: "client", c: { plan }, t: done(9) }); i.set({ tab: "profile" }); i.fns.render(); await __wait(300); const at = $("pgAttend"); out.progress = at && !at.hidden ? (at.textContent.match(/(Virtual|In person)[^0-9a-z]?[0-9]+/) || [""])[0].replace(/[^ -~]/g, " ") : null;
    i.set({ tab: "workouts" }); return out; })()`);
  const v362a = await p.evalJs(`(async () => {   /* v362, his pick A: Change Count on a Time package with sessions inside, by the real taps */
    const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id), d = new Date(Date.now() - 864e5); d.setHours(12, 0, 0, 0); const s0 = new Date(Date.now() - 30 * 864e5); s0.setHours(12, 0, 0, 0);
    __seed({ view: "client", c: { plan: { id: "c", name: "Concierge Month", kind: "monthly", size: 8, startedOn: f.localIso(s0), whenDone: "renew" } }, t: { inPerson: true, date: f.localIso(d), completedAt: d.toISOString(), completedBy: "trainer" } }); await __wait(300);
    const c = i.maps.clients.get("c1"), out = { menu: f.planMenuItems(c).map((x) => x.label).slice(0, 2) };
    f.countOpen("c1", { detail: 0, preventDefault() {}, stopPropagation() {} }); await __wait(100); out.steps = !$("planSteps").hidden;
    $("planPlus").click(); $("planPlus").click(); await __wait(50); $("planSave").click(); await __wait(100);
    out.card = $("planBig").textContent; out.adjust = [c.plan.adjust, !!c.plan.adjustFor];
    return out; })()`);
  const v362bar = await p.evalJs(`(async () => {   /* v362 (his rule of 7 Dec 2026, his iPhone's screenshots: "the top bar should be transparent.. see how it's built in workout preview"): the sheets' bar as the preview's */
    const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id), out = {}, T = "00000000-0000-4000-8000-0000000000f1";
    out.over = ["inboxSheet", "pkSheet", "awSheet"].map((id) => { const h = document.querySelector("#" + id + " .ib-head"), b = document.querySelector("#" + id + " .ib-body"), cs = getComputedStyle(h); return cs.position === "absolute" && cs.backgroundColor === "rgba(0, 0, 0, 0)" && getComputedStyle(b).paddingTop === "74px"; });
    i.maps.clients.set(T, { id: T, name: "Templates", kind: "templates", packages: [{ id: "c", name: "Concierge Month", kind: "monthly", size: 8, inPerson: true, whenDone: "renew", price: 1200 }] });
    f.showPackages(); await __wait(100); f.openPk("c", { detail: 0, preventDefault() {}, stopPropagation() {} }); await __wait(450);
    const h = document.querySelector("#pkSheet .ib-head"), veil = () => getComputedStyle(h, "::before").opacity, title = () => getComputedStyle($("pkTitle")).opacity;
    out.rest = [veil(), title(), $("pkTitle").textContent];
    $("pkBody").scrollTop = 140; await __wait(300); out.scrolled = [veil(), title()];
    $("pkBody").scrollTop = 0; await __wait(300); out.back = [veil(), title()];
    f.closePk(); return out; })()`);
  const r4 = await p.evalJs(`(async () => {   /* v360's check round 4, R4-1, as round 5 wrote it (R5-1): Fiala leaves this window while Delete's question is up; Cancel must open nothing over the other-window page */
    const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id); document.documentElement.style.fontSize = "";
    __seed({ view: "client" }); i.maps.clients.set("00000000-0000-4000-8000-0000000000f1", { id: "00000000-0000-4000-8000-0000000000f1", name: "Templates", kind: "templates", packages: [{ id: "a", name: "In-home 10", kind: "sessions", size: 10, inPerson: true }] });
    f.showPackages(); await __wait(100); f.openPk("a", { detail: 0, preventDefault() {}, stopPropagation() {} }); await __wait(450); $("pkDel").click(); await __wait(450);
    localStorage.setItem("fiala.window", JSON.stringify({ tab: "anotherwindow", at: Date.now(), vis: "visible" })); (await import("/app/win.js")).winLost(); await __wait(150);
    return { inert: !!$("oneWin").inert, open: !!f.pkState() }; })()`);
  return { step1, sessions, time, typedKeepsFocus, saved, edit, pull, r1, r2, r3, r4, r6, v362, v362w, v362bar, v362a };
});
