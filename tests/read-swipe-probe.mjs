// v376: a notification read with a swipe, on the real page in headless Chrome (chrome-page.js), run by read-swipe.test.js in a process of its own.
// Args: the scene ("finger", "keep", "mac", "hold" or "calm") and, for "finger", "light" or "dark". Made-up people only. Prints one JSON line.
import { runScene, PAGE_HELPERS } from "./chrome-page.js";
const SCENE = process.argv[2] || "finger", DARK = process.argv[3] === "dark", MAC = SCENE === "mac";
const SEED = `(() => { const i = window.__i, { fns, maps } = i;
  __seed({ view: "clients" }); maps.clients.clear(); maps.trainings.clear();
  const ago = (m) => new Date(Date.now() - m * 60e3).toISOString();
  for (const [id, name] of [["c1", "Jordan Lee"], ["c2", "Sam Rivera"], ["c3", "Ava Chen"]]) maps.clients.set(id, { id, name, unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [], notes: { log: [] } });
  const R = (id, name, posts) => ({ id, label: "1", name, sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts });
  maps.trainings.set("t1", { id: "t1", clientId: "c1", title: "Back", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: ago(20), completedBy: "client", skippedAt: null, rows: [R("r1", "Lat pulldown", [])] });
  maps.trainings.set("t2", { id: "t2", clientId: "c2", title: "Push", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [R("r2", "Bench press", [{ id: "p1", at: ago(40), by: "client", text: "Felt a pinch in my left shoulder" }])] });
  maps.trainings.set("t3", { id: "t3", clientId: "c3", title: "Legs", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: ago(60), skipReason: "Sick", rows: [R("r3", "Squat", [])] });
  i.set({ view: { name: "clients" }, renderedTraining: null, tab: "workouts" }); fns.render(); fns.openInbox(); return true; })()`;
await runScene(async (p) => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const box = (sel, n = 0) => p.evalJs(`__box(document.querySelectorAll(${JSON.stringify(sel)})[${n}])`);
  const swipe = async (b, dx, id = 1, step = 9, wait = 16) => {   // a finger from near the row's end, leftwards
    const y = b.y + b.h / 2, x0 = b.x + b.w - 24, n = Math.ceil(dx / step);
    const T = (type, x) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id }] });
    await T("touchStart", x0); for (let k = 1; k <= n; k++) { await T("touchMove", x0 - k * step); await sleep(wait); } if (wait > 12) await sleep(120); await T("touchEnd");
  };
  const tap = async (b, id = 9) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: b.x + b.w / 2, y: b.y + b.h / 2, id }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
  const click = async (x, y, button = "left") => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button, clickCount: 1 }); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button, clickCount: 1 }); };
  const esc = async () => { await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); };
  const xOf = (sel, n = 0) => p.evalJs(`(() => { const li = document.querySelectorAll(${JSON.stringify(sel)})[${n}]; if (!li) return null; const m = /matrix\\(([^)]*)\\)/.exec(getComputedStyle(li.querySelector("button")).transform); return { swiped: li.classList.contains("swiped"), x: m ? +(+m[1].split(",")[4]).toFixed(2) : 0 }; })()`);
  const tally = () => p.evalJs(`({ rows: document.querySelectorAll("#inboxList > li").length, tray: document.getElementById("barInboxN").hidden ? "" : document.getElementById("barInboxN").textContent, sheet: !document.getElementById("inboxSheet").hidden })`);
  if (SCENE === "calm") await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }, { name: "prefers-color-scheme", value: "light" }] });
  await p.evalJs(SEED); await sleep(700);
  if (SCENE === "finger") {
    const rows = await p.evalJs(`[...document.querySelectorAll("#inboxList > li")].map((li) => ({ cls: li.className, acts: [...li.querySelectorAll(".swipe-act")].map((a) => a.textContent.trim()) }))`);
    await swipe(await box("#inboxList > li .ib-row"), 108); await sleep(600);
    const o = await xOf("#inboxList > li");
    const open = { ...o, ...(await p.evalJs(`(() => { const li = document.querySelector("#inboxList > li"), cap = li.querySelector(".sa-cap"), c = __box(cap), r = __box(li);
      return { cap: c, capEnd: +(r.r - c.r).toFixed(2), capBg: getComputedStyle(cap).backgroundColor, actsBg: getComputedStyle(li.querySelector(".swipe-acts")).backgroundColor, rowBg: getComputedStyle(li.querySelector(".ib-row")).backgroundColor }; })()`)) };
    const cap = open.cap;
    const slide = await p.evalJs(`(async () => { const li = document.querySelector("#inboxList > li"), out = [], t0 = performance.now(); li.querySelector(".sa-read").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
      for (let k = 0; k < 11; k++) { await __wait(40); const m = li.isConnected ? /matrix\\(([^)]*)\\)/.exec(getComputedStyle(li.querySelector(".ib-row")).transform) : null; out.push({ ms: Math.round(performance.now() - t0), there: li.isConnected, x: m ? Math.round(+m[1].split(",")[4]) : null, h: li.isConnected ? Math.round(li.getBoundingClientRect().height) : null }); }
      return out; })()`);
    void cap; await sleep(200);
    const after = { ...(await tally()), kept: await p.evalJs(`!!window.__i.maps.trainings.get("t1").completedAt`) };
    await swipe(await box("#inboxList > li .ib-row"), 336, 3, 21, 12); await sleep(100);
    const going = await p.evalJs(`!!(document.querySelector("#inboxList > li") || {})._going`); await sleep(700);
    const t = await tally();
    return { rows, open, slide, after: { rows: after.rows, tray: after.tray, sheet: after.sheet, kept: after.kept }, full: { going, rows: t.rows, tray: t.tray } };
  }
  if (SCENE === "keep") {
    await swipe(await box("#inboxList > li .ib-row", 1), 108); await sleep(600);
    await p.evalJs(`(() => { const i = window.__i, { maps, fns } = i; maps.trainings.get("t2").rows[0].posts.push({ id: "p9", at: new Date().toISOString(), by: "client", text: "And now my elbow" }); fns.render(); return true; })()`); await sleep(200);
    const rk = await p.evalJs(`document.querySelector("#inboxList > li.swiped") ? document.querySelector("#inboxList > li.swiped").dataset.rk : null`);
    const inbox = { ...(await p.evalJs(`(() => { const li = document.querySelector("#inboxList > li.swiped"); if (!li) return { swiped: false }; const m = /matrix\\(([^)]*)\\)/.exec(getComputedStyle(li.querySelector(".ib-row")).transform); return { swiped: true, x: m ? +(+m[1].split(",")[4]).toFixed(2) : 0 }; })()`)), rows: (await tally()).rows };
    void rk;
    const clr = await box("#inboxClear"); await tap(clr); await sleep(500);
    const cl = await tally();
    await p.evalJs(`(() => { const i = window.__i, { fns, maps } = i; fns.closeInbox(); const ago = (m) => new Date(Date.now() - m * 60e3).toISOString(); const c = maps.clients.get("c2"); c.seenNotes = []; maps.trainings.get("t2").rows[0].posts.push({ id: "p8", at: ago(2), by: "client", text: "One more" });
      i.set({ view: { name: "client", id: "c2" }, tab: "notes" }); fns.render(); window.scrollTo(0, 0); return true; })()`); await sleep(500);
    await swipe(await box("#unreadList li button.co-row"), 108); await sleep(600);
    await p.evalJs(`(() => { window.__i.fns.render(); return true; })()`); await sleep(150);
    const unread = await xOf("#unreadList li");
    return { inbox, unread, clear: { rows: cl.rows, tray: cl.tray === "" } };
  }
  if (SCENE === "mac") {
    const wheel = async (b) => { for (let k = 0; k < 12; k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: b.x + b.w / 2, y: b.y + b.h / 2, deltaX: 12, deltaY: 0 }); await sleep(16); } await sleep(400); };
    await wheel(await box("#inboxList > li .ib-row")); const w = await xOf("#inboxList > li");
    await esc(); await sleep(500);
    const escape1 = await p.evalJs(`({ sheet: !document.getElementById("inboxSheet").hidden, swiped: document.querySelectorAll("#inboxList > li.swiped").length })`);
    await wheel(await box("#inboxList > li .ib-row")); const cap = await box("#inboxList > li .sa-cap"); await click(cap.x + cap.w / 2, cap.y + cap.h / 2); await sleep(700);
    const t1 = await tally();
    const b = await box("#inboxList > li .ib-row"); await click(b.x + 80, b.y + b.h / 2, "right"); await sleep(500);
    const menu = await p.evalJs(`(() => { const pop = document.getElementById("whenPop"), bg = document.getElementById("whenBg"), r = pop ? pop.querySelector(".wopt") : null, rr = r ? r.getBoundingClientRect() : null, e = rr ? document.elementFromPoint(rr.left + rr.width / 2, rr.top + rr.height / 2) : null;
      return { shown: !bg.hidden, rows: r ? [...pop.querySelectorAll(".wopt")].map((x) => x.textContent.trim()) : [], onTop: e ? (e.closest("#whenPop") ? "menu" : e.className) : null, ring: document.querySelectorAll("#inboxList > li.ctx-on").length }; })()`);
    const m = await box("#whenPop .wopt"); if (m) await click(m.x + m.w / 2, m.y + m.h / 2); await sleep(800);
    const t2 = await tally(), menuOn = await p.evalJs(`!document.getElementById("whenBg").hidden`);
    await esc(); await sleep(400);
    return { wheel: w, escape1, clickRead: { rows: t1.rows, tray: t1.tray }, menu, menuRead: { rows: t2.rows, tray: t2.tray, menu: menuOn, sheet: t2.sheet }, escape2: { sheet: (await tally()).sheet } };
  }
  if (SCENE === "hold") {
    const b = await box("#inboxList > li .ib-row", 1);
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: b.x + 120, y: b.y + b.h / 2, id: 1 }] }); await sleep(750);
    const held = await p.evalJs(`(() => { const lift = document.getElementById("ctxLift"), pop = document.getElementById("whenPop"), r = pop ? pop.querySelector(".wopt") : null, rr = r ? r.getBoundingClientRect() : null, e = rr ? document.elementFromPoint(rr.left + rr.width / 2, rr.top + rr.height / 2) : null;
      return { lift: !lift.hidden, liftBg: getComputedStyle(lift).backgroundColor, rows: r ? [...pop.querySelectorAll(".wopt")].map((x) => x.textContent.trim()) : [], onTop: e ? (e.closest("#whenPop") ? "menu" : e.className) : null }; })()`);
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(300);
    await tap(await box("#whenPop .wopt")); await sleep(900);
    const ah = await tally();
    await p.evalJs(`(() => { const i = window.__i, { fns } = i; fns.closeInbox(); i.set({ view: { name: "client", id: "c1" }, tab: "notes" }); fns.render(); window.scrollTo(0, 0); return true; })()`); await sleep(500);
    await swipe(await box("#unreadList li button.co-row"), 108); await sleep(600);
    const hisOpen = (await xOf("#unreadList li")).swiped;
    await tap(await box("#unreadList li .sa-cap")); await sleep(700);
    const his = { open: hisOpen, left: await p.evalJs(`document.querySelectorAll("#unreadList li").length`), badge: await p.evalJs(`document.getElementById("notesBadge").textContent`), seen: await p.evalJs(`window.__i.maps.clients.get("c1").seenFinished`) };
    await p.evalJs(`(() => { const i = window.__i, { fns, maps } = i; localStorage.removeItem("fiala.seen.coach.v1"); i.set({ clientMode: true, myClientId: "c1" }); document.body.classList.add("client");
      const t = maps.trainings.get("t1"); t.rows[0].clientNote = "Keep your elbows in"; t.rows[0].clientNoteBy = "coach"; t.rows[0].clientNoteAt = new Date(Date.now() - 5 * 60e3).toISOString();
      i.set({ view: { name: "client", id: "c1" }, tab: "notes" }); fns.render(); window.scrollTo(0, 0); return true; })()`); await sleep(500);
    await swipe(await box("#unreadList li button.co-row"), 108); await sleep(600);
    const herOpen = (await xOf("#unreadList li")).swiped;
    await tap(await box("#unreadList li .sa-cap")); await sleep(700);
    const her = { open: herOpen, left: await p.evalJs(`document.querySelectorAll("#unreadList li").length`), saw: await p.evalJs(`(JSON.parse(localStorage.getItem("fiala.seen.coach.v1") || "[]")).length === 1`) };
    return { held, afterHold: { rows: ah.rows, tray: ah.tray, sheet: ah.sheet }, his, her };
  }
  if (SCENE === "race") {                                              // check round 1, R1-1: a finger already on the next row while the one read is still going
    await p.evalJs(`(() => { const { maps, fns } = window.__i, ago = (m) => new Date(Date.now() - m * 60e3).toISOString(); maps.clients.set("c4", { id: "c4", name: "Kim Park", unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [], notes: { log: [] } });
      maps.trainings.set("t4", { id: "t4", clientId: "c4", title: "Arms", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: ago(80), completedBy: "client", skippedAt: null, rows: [{ id: "r4", label: "1", name: "Curl", sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [] }] }); fns.render(); return true; })()`); await sleep(400);
    const readFirst = () => p.evalJs(`(() => { const li = document.querySelector("#inboxList > li"), cid = { "Jordan Lee": "c1", "Sam Rivera": "c2", "Ava Chen": "c3", "Kim Park": "c4" }[li.querySelector(".ib-name").textContent]; window.__i.fns.readGo(li, () => window.__i.fns.readItem(cid, li.dataset.rk)); return true; })()`);
    const b = await box("#inboxList > li .ib-row", 1);
    await p.evalJs(`(() => { window.__clicks = []; document.addEventListener("click", (e) => { const li = e.target.closest && e.target.closest("#inboxList > li"); if (li) window.__clicks.push(li.querySelector(".ib-name").textContent); }, true); return true; })()`);
    await readFirst(); await sleep(60);
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: b.x + 120, y: b.y + b.h / 2, id: 1 }] }); await sleep(700);
    const held = await p.evalJs(`({ menu: !document.getElementById("whenBg").hidden, items: [...document.querySelectorAll("#whenPop .wopt")].map((x) => x.textContent.trim()) })`);
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(600);
    const afterHold = await p.evalJs(`({ sheet: !document.getElementById("inboxSheet").hidden, view: window.__i.get().view.name, clicks: window.__clicks, rows: [...document.querySelectorAll("#inboxList > li .ib-name")].map((x) => x.textContent) })`);
    await esc(); await sleep(500);
    const b2 = await box("#inboxList > li .ib-row", 1);
    await readFirst(); await sleep(60);
    const y = b2.y + b2.h / 2, x0 = b2.x + b2.w - 24, T = (type, x) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 2 }] });
    await T("touchStart", x0); for (let k = 1; k <= 20; k++) { await T("touchMove", x0 - k * 6); await sleep(30); } await T("touchEnd"); await sleep(900);
    const drag = await p.evalJs(`({ rows: [...document.querySelectorAll("#inboxList > li .ib-name")].map((x) => x.textContent), open: [...document.querySelectorAll("#inboxList > li.swiped .ib-name")].map((x) => x.textContent) })`);
    return { held, afterHold, drag };
  }
  if (SCENE === "focus") {                                             // check round 1, R1-2: the keyboard's place when Unread's last one is read
    await p.evalJs(`(() => { const i = window.__i, { fns } = i; fns.closeInbox(); i.set({ view: { name: "client", id: "c1" }, tab: "notes" }); fns.render(); window.scrollTo(0, 0); return true; })()`); await sleep(500);
    await p.evalJs(`(() => { const b = document.querySelector("#unreadList li button.co-row"); b.focus(); b.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })); return true; })()`); await sleep(300);
    const menu = await p.evalJs(`({ shown: !document.getElementById("whenBg").hidden, focus: document.activeElement && document.activeElement.textContent.trim() })`);
    await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await p.send("Input.dispatchKeyEvent", { type: "char", text: "\r" }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
    await sleep(800);
    const after = await p.evalJs(`({ rows: document.querySelectorAll("#unreadList li").length, active: document.activeElement === document.body ? "BODY" : document.activeElement.id || document.activeElement.className })`);
    return { menu, after };
  }
  if (SCENE === "lifttap") {                                           // check round 1, R1-3: a held notification's lifted copy, tapped, in a phone's browser tab
    const coarse = await p.evalJs(`matchMedia("(pointer: coarse)").matches`);
    const b = await box("#inboxList > li .ib-row", 1);
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: b.x + 120, y: b.y + b.h / 2, id: 1 }] }); await sleep(750); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(400);
    const lb = await box("#ctxLift");
    await tap({ x: lb.x + 30, y: lb.y + lb.h / 2 - 10, w: 20, h: 20 }); await sleep(900);
    const after = await p.evalJs(`({ sheet: !document.getElementById("inboxSheet").hidden, view: window.__i.get().view, post: !!window.__i.fns.postNow(), menu: !document.getElementById("whenBg").hidden })`);
    return { coarse, after };
  }
  if (SCENE === "taprace") {                                           // check round 2, R2-1: a quick tap on the next row while the one read closes up
    await p.evalJs(`(() => { const { maps, fns } = window.__i, ago = (m) => new Date(Date.now() - m * 60e3).toISOString(); maps.clients.set("c4", { id: "c4", name: "Kim Park", unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [], notes: { log: [] } });
      maps.trainings.set("t4", { id: "t4", clientId: "c4", title: "Arms", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: ago(80), completedBy: "client", skippedAt: null, rows: [{ id: "r4", label: "1", name: "Curl", sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [] }] }); fns.render(); return true; })()`); await sleep(400);
    const b = await box("#inboxList > li .ib-row", 1), x = b.x + 120, y = b.y + b.h * 0.75;
    await p.evalJs(`(() => { window.__clicks = []; document.addEventListener("click", (e) => { const li = e.target.closest && e.target.closest("#inboxList > li"); if (li) window.__clicks.push(li.querySelector(".ib-name").textContent); }, true); const li = document.querySelector("#inboxList > li"); window.__i.fns.readGo(li, () => window.__i.fns.readItem("c1", li.dataset.rk)); return true; })()`);
    await sleep(100);
    const under = (n) => p.evalJs(`(() => { const e = document.elementFromPoint(${x}, ${y}), li = e && e.closest("#inboxList > li"); return li ? li.querySelector(".ib-name").textContent : null; })()`);
    const atDown = await under();
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] }); await sleep(80);
    const atUp = await under();
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(800);
    const after = await p.evalJs(`({ sheet: !document.getElementById("inboxSheet").hidden, view: window.__i.get().view.name, clicks: window.__clicks, rows: [...document.querySelectorAll("#inboxList > li .ib-name")].map((x) => x.textContent) })`);
    return { atDown, atUp, after };
  }
  if (SCENE === "noteesc") {                                           // check round 2, R2-2: Escape on the note sheet with one of his notes swiped open (two fingers on a Mac)
    await p.evalJs(`(async () => { const i = __i, f = i.fns; f.closeInbox(); const d = f.today(), W = { id: "t1", title: "Upper body", date: d }, EX = { id: "a", name: "Back squat" }, at = (k) => new Date(Date.now() - (100 - k) * 60000).toISOString();
      __seed({ view: "training", c: { notes: { log: [{ id: "noten00001", at: at(1), text: "Lower back rounds after rep 6. Drop to 95 lb next time.", workout: W, ex: EX }, { id: "noten00002", at: at(2), text: "Second private note", workout: W, ex: EX }] } }, rows: [{ id: "a", label: "1", name: "Back squat" }] });
      await __wait(250); const t = i.maps.trainings.get("t1"); f.openPosts(t, { rows: [t.rows[0]] }); await __wait(400); const b = document.querySelector('#psSeg button[data-side="own"]'); if (b) b.click(); await __wait(400); return true; })()`);
    const b = await box("#psBody .ps-rows li"); if (!b) return { error: "no private rows" };
    for (let k = 0; k < 12; k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: b.x + b.w / 2, y: b.y + b.h / 2, deltaX: 12, deltaY: 0 }); await sleep(16); } await sleep(500);
    const st = () => p.evalJs(`({ swiped: document.querySelectorAll("#psBody .ps-rows li.swiped").length, sheet: !document.getElementById("postSheet").hidden })`);
    const open = await st(); await esc(); await sleep(500); const esc1 = await st(); await esc(); await sleep(500); const esc2 = await st();
    return { open, esc1, esc2 };
  }
  if (SCENE === "dbltap") {                                            // check round 3, R3-1: a double tap on Read, the next row sliding up under its second press
    const out = [];
    for (const gap of [180, 220]) {
      await p.evalJs(SEED); await sleep(600);
      await swipe(await box("#inboxList > li .ib-row"), 108, 20 + gap); await sleep(700);
      const cap = await box("#inboxList > li.swiped .sa-cap"); if (!cap) { out.push({ gap, error: "no open row" }); continue; }
      await tap(cap, 40 + gap); await sleep(gap);
      const cx = cap.x + cap.w / 2, cy = cap.y + cap.h / 2;
      const under = await p.evalJs(`(() => { const e = document.elementFromPoint(${cx}, ${cy}), li = e && e.closest("#inboxList > li"); return li ? li.querySelector(".ib-name").textContent : null; })()`);
      await tap(cap, 60 + gap); await sleep(900);
      out.push({ gap, under, ...(await p.evalJs(`({ sheet: !document.getElementById("inboxSheet").hidden, view: window.__i.get().view.name, stillNew: window.__i.fns.inboxItems().map((x) => x.c.name) })`)) });
    }
    return { out };
  }
  if (SCENE === "regrab") {                                            // check round 4, R4-1: a swipe begun where the row just read still lies
    const b = await box("#inboxList > li .ib-row");
    await swipe(b, 336, 3, 21, 12); await sleep(60);
    const going = await p.evalJs(`(() => { window.__mx = []; const li = document.querySelector("#inboxList > li"), tick = () => { if (!li.isConnected) return; const m = /matrix\\(([^)]*)\\)/.exec(getComputedStyle(li.querySelector(".ib-row")).transform); window.__mx.push(m ? Math.round(+m[1].split(",")[4]) : 0); requestAnimationFrame(tick); }; requestAnimationFrame(tick); return li._going === true; })()`);
    await swipe(b, 108, 4); await sleep(800);
    return { going, ...(await p.evalJs(`({ back: Math.max(...window.__mx), frames: window.__mx.length, rows: [...document.querySelectorAll("#inboxList > li .ib-name")].map((x) => x.textContent), stillNew: window.__i.fns.inboxItems().map((x) => x.c.name) })`)) };
  }
  if (SCENE === "pressgap") {                                          // check round 5, R5-1: a quick tap where the row just read still lies (it takes no press: R4-1), the next row sliding up under it
    const b = await box("#inboxList > li .ib-row");
    const x = b.x + b.w / 2, y = b.y + b.h / 2, under = () => p.evalJs(`(() => { const e = document.elementFromPoint(${x}, ${y}), li = e && e.closest("#inboxList > li"); return li ? li.querySelector(".ib-name").textContent : e ? e.id || e.className : null; })()`);
    await swipe(b, 336, 3, 21, 12); await sleep(100);
    const atDown = await under();
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 5 }] }); await sleep(90);
    const atUp = await under();
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(800);
    return { atDown, atUp, ...(await p.evalJs(`({ sheet: !document.getElementById("inboxSheet").hidden, view: window.__i.get().view.name, stillNew: window.__i.fns.inboxItems().map((x) => x.c.name) })`)) };
  }
  if (SCENE === "clamp") {                                             // check round 6, R6-1: at the foot of a page scrolled to its end, the next row swiped while the read one's place closes up
    await p.evalJs(`(() => { const i = window.__i, { fns, maps } = i; fns.closeInbox(); maps.trainings.clear(); const ago = (m) => new Date(Date.now() - m * 60e3).toISOString(), rows = [];
      for (let k = 0; k < 10; k++) rows.push({ id: "q" + k, label: String(k + 1), name: "Exercise " + (k + 1), sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [{ id: "n" + k, at: ago(10 + k), by: "client", text: "Note number " + (k + 1) }] });
      maps.trainings.set("t9", { id: "t9", clientId: "c1", title: "Push", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows });
      i.set({ view: { name: "client", id: "c1" }, renderedTraining: null, tab: "notes" }); fns.render(); window.scrollTo(0, document.documentElement.scrollHeight); return true; })()`); await sleep(600);
    const n = await p.evalJs(`document.querySelectorAll("#unreadList li").length`), sy0 = await p.evalJs(`Math.round(scrollY)`);
    const ra = await box("#unreadList li button.co-row", n - 1), rb = await box("#unreadList li button.co-row", n - 2);
    await swipe(ra, 336, 3, 21, 12); await sleep(150); await swipe(rb, 336, 4, 21, 12); await sleep(1200);
    return { n, scrolled: sy0 > 0, sy1: await p.evalJs(`Math.round(scrollY)`), sy0, rows: await p.evalJs(`[...document.querySelectorAll("#unreadList li .co-t")].map((x) => x.textContent)`) };
  }
  const notesPage = (n) => p.evalJs(`(() => { const i = window.__i, { fns, maps } = i; fns.closeInbox(); try { fns.closePosts(); } catch (_) {} maps.trainings.clear(); localStorage.removeItem("fiala.seen.coach.v1"); const c1 = maps.clients.get("c1"); if (c1) Object.assign(c1, { seenNotes: [], seenFinished: [], seenOther: [] }); const ago = (m) => new Date(Date.now() - m * 60e3).toISOString(), rows = [];
      for (let k = 0; k < ${n}; k++) rows.push({ id: "q" + k, label: String(k + 1), name: "Exercise " + (k + 1), sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [{ id: "n" + k, at: ago(10 + k), by: "client", text: "Note number " + (k + 1) }] });
      maps.trainings.set("t9", { id: "t9", clientId: "c1", title: "Push", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows });
      i.set({ view: { name: "client", id: "c1" }, renderedTraining: null, tab: "notes" }); fns.render(); window.scrollTo(0, document.documentElement.scrollHeight); return true; })()`);
  const fullSwipe = async (b, id) => { const y = b.y + b.h / 2, x0 = b.x + b.w - 24; const T = (type, x) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id }] }); await T("touchStart", x0); for (let k = 1; k <= 16; k++) { await T("touchMove", x0 - k * 21); await sleep(12); } await T("touchEnd"); };
  if (SCENE === "holdclamp") {                                         // check round 7, R7-1: a touch and hold right after a Read at the foot of a page scrolled to its end
    await notesPage(10); await sleep(600);
    const n = await p.evalJs(`document.querySelectorAll("#unreadList li").length`);
    const ra = await box("#unreadList li button.co-row", n - 1), rb = await box("#unreadList li button.co-row", n - 3);
    await fullSwipe(ra, 1); await sleep(60);
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: rb.x + 120, y: rb.y + rb.h / 2, id: 2 }] }); await sleep(700);
    const atLift = await p.evalJs(`({ menu: !document.getElementById("whenBg").hidden, items: [...document.querySelectorAll("#whenPop .wopt")].map((x) => x.textContent.trim()) })`);
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(900);
    return { atLift, after: await p.evalJs(`({ menu: !document.getElementById("whenBg").hidden, post: !!window.__i.fns.postNow(), seen: window.__i.maps.clients.get("c1").seenNotes.length })`) };
  }
  if (SCENE === "menuclamp") {                                         // check round 7, R7-2: his Mac: a right-click right after a Read at the foot of a page scrolled to its end
    await notesPage(14); await sleep(600);
    const n = await p.evalJs(`document.querySelectorAll("#unreadList li").length`);
    const ra = await box("#unreadList li button.co-row", n - 1), rb = await box("#unreadList li button.co-row", n - 4);
    { const y = ra.y + ra.h / 2, x0 = ra.x + ra.w - 30, step = Math.ceil((ra.w - 40) / 14); await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: x0, y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: x0, y, button: "left", buttons: 1, clickCount: 1 });
      for (let k = 1; k <= 14; k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: x0 - k * step, y, button: "left", buttons: 1 }); await sleep(12); } await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: x0 - 14 * step, y, button: "left", clickCount: 1 }); }   // the full swipe by a mouse drag, the row's whole width
    await sleep(100);
    await click(rb.x + 120, rb.y + rb.h / 2, "right"); await sleep(700);
    return { menu: await p.evalJs(`({ shown: !document.getElementById("whenBg").hidden, items: [...document.querySelectorAll("#whenPop .wopt")].map((x) => x.textContent.trim()) })`), seen: await p.evalJs(`window.__i.maps.clients.get("c1").seenNotes.length`) };
  }
  if (SCENE === "pullclamp") {                                         // check round 7, R7-3: Notifications scrolled to their end, pulled down by the bar right after a Read
    await p.evalJs(`(() => { const i = window.__i, { fns, maps } = i; fns.closeInbox(); maps.clients.clear(); maps.trainings.clear(); const ago = (m) => new Date(Date.now() - m * 60e3).toISOString();
      for (let k = 0; k < 12; k++) { const id = "k" + k; maps.clients.set(id, { id, name: "Client " + (k + 1), unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [], notes: { log: [] } });
        maps.trainings.set("w" + k, { id: "w" + k, clientId: id, title: "Back", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: ago(10 + k), completedBy: "client", skippedAt: null, rows: [{ id: "x" + k, label: "1", name: "Row", sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [] }] }); }
      i.set({ view: { name: "clients" }, renderedTraining: null, tab: "workouts" }); fns.render(); fns.openInbox(); return true; })()`); await sleep(800);
    await p.evalJs(`(() => { const b = document.getElementById("inboxBody"); b.scrollTop = b.scrollHeight; return true; })()`); await sleep(1500);
    const st0 = await p.evalJs(`Math.round(document.getElementById("inboxBody").scrollTop)`), n = await p.evalJs(`document.querySelectorAll("#inboxList > li").length`), head = await box("#inboxTitle");
    await fullSwipe(await box("#inboxList > li .ib-row", n - 1), 1); await sleep(60);
    { const x = head.x + head.w / 2, y0 = head.y + head.h / 2; await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: y0, id: 2 }] }); for (let k = 1; k <= 15; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y0 + 40 * k, id: 2 }] }); await sleep(16); } await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
    await sleep(1200);
    return { scrolled: st0 > 0, n, sheet: !(await p.evalJs(`document.getElementById("inboxSheet").hidden`)) };
  }
  if (SCENE === "swbackclamp") {                                       // check round 7: the swipe back as the iPhone's home-screen app runs it, right after a Read at the foot of a page scrolled to its end
    await p.send("Page.addScriptToEvaluateOnNewDocument", { source: "Object.defineProperty(Navigator.prototype, 'standalone', { get() { return true; }, configurable: true });" });
    await p.send("Page.reload", { ignoreCache: true });
    let ok = false; for (let i = 0; i < 200 && !ok; i++) { await sleep(100); try { ok = await p.evalJs("document.readyState === 'complete' && navigator.standalone === true"); } catch (_) {} }
    await p.evalJs("(async () => { const m = await import('/app/main.js?v=" + p.release + "'); window.__i = m.internals(); return true; })()");
    for (let i = 0; i < 100; i++) { await sleep(50); if (await p.evalJs("!!(window.__i && window.__i.get().backend)")) break; }
    await sleep(200); await p.evalJs(PAGE_HELPERS); await p.evalJs(SEED); await sleep(300);
    await p.evalJs(`(() => { window.__i.fns.closeInbox(); return true; })()`); await sleep(200);
    const row = await p.evalJs(`__box([...document.querySelectorAll("#vClients button, #clientsList button, .client-row")].find((b) => /Jordan Lee/.test(b.textContent) && b.getClientRects().length))`);
    if (row) { await tap(row, 7); await sleep(700); }
    await notesPage(10); await sleep(600);
    const st = await p.evalJs(`({ view: window.__i.get().view.name, back: !document.getElementById("back").hidden, sy: Math.round(scrollY) })`);
    const n = await p.evalJs(`document.querySelectorAll("#unreadList li").length`);
    await fullSwipe(await box("#unreadList li button.co-row", n - 1), 1); await sleep(30);
    { const y = 437; let x = 10; await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 2 }] }); for (let k = 1; k <= 15; k++) { x += 20; await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y, id: 2 }] }); await sleep(16); } await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
    await sleep(1500);
    return { st, view: await p.evalJs(`window.__i.get().view.name`) };
  }
  if (SCENE === "liftfollow") {                                        // check round 8, R8-1: a row held right after a Read above it, its list drawn back at its end: the lifted copy on the row
    await notesPage(10); await sleep(600);
    const n = await p.evalJs(`document.querySelectorAll("#unreadList li").length`);
    const ra = await box("#unreadList li button.co-row", n - 1), rb = await box("#unreadList li button.co-row", n - 3);
    await p.evalJs(`(() => { window.__held = document.querySelectorAll("#unreadList li")[${n - 3}]; return true; })()`);
    await fullSwipe(ra, 1);
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: rb.x + 120, y: rb.y + rb.h / 2, id: 2 }] }); await sleep(700);
    const at = await p.evalJs(`(() => { const r = window.__held.getBoundingClientRect(), l = document.getElementById("ctxLift").getBoundingClientRect(); return { menu: !document.getElementById("whenBg").hidden, rowCy: Math.round(r.top + r.height / 2), liftCy: Math.round(l.top + l.height / 2), moved: Math.round(r.top - ${rb.y}) }; })()`);
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(600);
    return at;
  }
  if (SCENE === "menuwheel") {                                         // check round 8, R8-2: his Mac: a right-click's menu right after a Read, then his own wheel
    await notesPage(14); await p.evalJs("window.scrollTo(0, 0), true"); await sleep(600);
    const ra = await box("#unreadList li button.co-row", 0), rb = await box("#unreadList li button.co-row", 3);
    { const y = ra.y + ra.h / 2, x0 = ra.x + ra.w - 30, step = Math.ceil((ra.w - 40) / 14); await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: x0, y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: x0, y, button: "left", buttons: 1, clickCount: 1 });
      for (let k = 1; k <= 14; k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: x0 - k * step, y, button: "left", buttons: 1 }); await sleep(12); } await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: x0 - 14 * step, y, button: "left", clickCount: 1 }); }
    await sleep(100); await click(rb.x + 120, rb.y + rb.h / 2, "right"); await sleep(80);
    const before = await p.evalJs(`!document.getElementById("whenBg").hidden`);
    await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 640, y: 400, deltaX: 0, deltaY: 200 }); await sleep(60);
    return { before, after: await p.evalJs(`!document.getElementById("whenBg").hidden`), sy: await p.evalJs(`Math.round(scrollY)`) };
  }
  if (SCENE === "menuover") {                                          // check round 9, R9-1 and R9-2: his Mac: a right-click's menu right after a Read, then his own wheel over the menu, or PageDown
    const out = {};
    for (const how of ["wheel", "key"]) {
      await notesPage(14); await p.evalJs("window.scrollTo(0, 0), true"); await sleep(600);
      const ra = await box("#unreadList li button.co-row", 0), rb = await box("#unreadList li button.co-row", 3);
      { const y = ra.y + ra.h / 2, x0 = ra.x + ra.w - 30, step = Math.ceil((ra.w - 40) / 14); await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: x0, y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: x0, y, button: "left", buttons: 1, clickCount: 1 });
        for (let k = 1; k <= 14; k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: x0 - k * step, y, button: "left", buttons: 1 }); await sleep(12); } await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: x0 - 14 * step, y, button: "left", clickCount: 1 }); }
      await sleep(100); await click(rb.x + 120, rb.y + rb.h / 2, "right"); await sleep(80);
      const before = await p.evalJs(`!document.getElementById("whenBg").hidden`), m = await box("#whenPop");
      if (how === "wheel") { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: m.x + m.w / 2, y: m.y + m.h / 2 }); await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: m.x + m.w / 2, y: m.y + m.h / 2, deltaX: 0, deltaY: 200 }); }
      else { await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "PageDown", code: "PageDown", windowsVirtualKeyCode: 34 }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "PageDown", code: "PageDown", windowsVirtualKeyCode: 34 }); }
      await sleep(250);
      out[how] = { before, after: await p.evalJs(`!document.getElementById("whenBg").hidden`), scrolled: await p.evalJs(`scrollY > 50`) };
      await esc(); await sleep(300);
    }
    return out;
  }
  if (SCENE === "ringbar") {                                            // check round 9, R9-3: his Mac: a right-clicked notification half under the sheet's see-through bar: its ring goes under the bar
    await p.evalJs(`(() => { const i = window.__i, { fns, maps } = i; fns.closeInbox(); maps.clients.clear(); maps.trainings.clear(); const ago = (m) => new Date(Date.now() - m * 60e3).toISOString();
      for (let k = 0; k < 16; k++) { const id = "k" + k; maps.clients.set(id, { id, name: "Client " + (k + 1), unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [], notes: { log: [] } });
        maps.trainings.set("w" + k, { id: "w" + k, clientId: id, title: "Back", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: ago(10 + k), completedBy: "client", skippedAt: null, rows: [{ id: "x" + k, label: "1", name: "Row", sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [] }] }); }
      i.set({ view: { name: "clients" }, renderedTraining: null, tab: "workouts" }); fns.render(); fns.openInbox(); return true; })()`); await sleep(800);
    await p.evalJs(`(() => { const b = document.getElementById("inboxBody"), li = document.querySelectorAll("#inboxList > li")[3], h = document.querySelector("#inboxSheet .ib-head").getBoundingClientRect(); b.scrollTop += li.getBoundingClientRect().top - h.bottom + li.getBoundingClientRect().height / 2; return true; })()`); await sleep(500);
    const head = await box("#inboxSheet .ib-head"), row = await box("#inboxList > li", 3);
    await click(row.x + 200, Math.max(row.y, head.b) + 10, "right"); await sleep(400);
    return await p.evalJs(`(() => { const li = document.querySelector("#inboxList > li.ctx-on"), h = document.querySelector("#inboxSheet .ib-head"); return { ring: !!li, half: !!li && li.getBoundingClientRect().top < h.getBoundingClientRect().bottom, under: !!li && +getComputedStyle(li, "::after").zIndex < +getComputedStyle(h).zIndex }; })()`);
  }
  if (SCENE === "band") {                                              // check round 10, R10-1: the page 30 points short of its end (the browser draws it back as it grows shorter there too)
    const out = {};
    for (const how of ["swipe", "hold"]) {                             // (the swipe first: a hold that went wrong opens a conversation)
      await notesPage(10); await sleep(400);
      await p.evalJs(`(() => { const se = document.scrollingElement; window.scrollTo(0, se.scrollHeight - innerHeight - 30); return true; })()`); await sleep(400);
      const n = await p.evalJs(`document.querySelectorAll("#unreadList li").length`), gap = await p.evalJs(`Math.round(document.scrollingElement.scrollHeight - innerHeight - scrollY)`);
      const ra = await box("#unreadList li button.co-row", how === "hold" ? n - 4 : n - 1), rb = await box("#unreadList li button.co-row", n - 2);
      await fullSwipe(ra, 1); await sleep(how === "hold" ? 120 : 150);
      if (how === "hold") {
        await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: rb.x + 120, y: rb.y + rb.h / 2, id: 2 }] }); await sleep(700);
        const menu = await p.evalJs(`!document.getElementById("whenBg").hidden`);
        await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(800);
        out.hold = { gap, menu, post: !!(await p.evalJs(`window.__i.fns.postNow()`)), seen: await p.evalJs(`window.__i.maps.clients.get("c1").seenNotes.length`) };
        await esc(); await sleep(300);
      } else {
        await fullSwipe(rb, 2); await sleep(1200);
        out.swipe = { gap, seen: await p.evalJs(`window.__i.maps.clients.get("c1").seenNotes.length`) };
      }
    }
    return out;
  }
  if (SCENE === "double") {                                            // check round 11, R11-1: two quick Reads 150 points short of the end (neither alone near enough, the two together are), then a hold
    await notesPage(12); await sleep(400);
    await p.evalJs(`(() => { window.scrollTo(0, document.scrollingElement.scrollHeight - innerHeight - 150); return true; })()`); await sleep(400);
    const n = await p.evalJs(`document.querySelectorAll("#unreadList li").length`);
    const A = await box("#unreadList li button.co-row", n - 1), B = await box("#unreadList li button.co-row", n - 2), C = await box("#unreadList li button.co-row", n - 3);
    const plan = []; let t = 0;                                         // at a finger's speed: sent on this clock, never waiting for each answer
    const SW = (b, id) => { const y = b.y + b.h / 2, x0 = b.x + b.w - 20, dx = (b.w + 40) / 6; plan.push([t, "touchStart", x0, y, id]); t += 12; plan.push([t, "touchMove", x0 - 20, y, id]); for (let k = 1; k <= 6; k++) { t += 12; plan.push([t, "touchMove", x0 - 20 - k * dx, y, id]); } t += 12; plan.push([t, "touchEnd", 0, 0, id]); t += 70; };   // (check round 12, R12-1: its first move past Chrome's touch slop, and well past the full swipe's line: a merged move under load left the row open)
    SW(A, 1); SW(B, 2); plan.push([t, "touchStart", C.x + 120, C.y + C.h / 2, 3]);
    const t0 = Date.now(), sent = [];
    for (const [at, type, x, y, id] of plan) { const wait = at - (Date.now() - t0); if (wait > 0) await sleep(wait); sent.push(p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id }] })); }
    await Promise.all(sent); await sleep(700);
    const menu = await p.evalJs(`!document.getElementById("whenBg").hidden`);
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(900);
    return { menu, post: !!(await p.evalJs(`window.__i.fns.postNow()`)), seen: await p.evalJs(`window.__i.maps.clients.get("c1").seenNotes.length`) };
  }
  if (SCENE === "calm") {
    await swipe(await box("#inboxList > li .ib-row"), 108); await sleep(600);
    const t = await p.evalJs(`(async () => { document.querySelector("#inboxList > li .sa-read").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 })); return { rows: document.querySelectorAll("#inboxList > li").length, tray: document.getElementById("barInboxN").textContent }; })()`);
    return t;
  }
  return { error: "no scene " + SCENE };
}, MAC || ["noteesc", "menuclamp", "menuwheel", "menuover", "ringbar"].includes(SCENE) ? { width: 1280, height: 800, scale: 1, mobile: false, touch: false } : { width: 402, height: 874, scale: 2, dark: DARK });
