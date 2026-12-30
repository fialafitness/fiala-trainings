// Run by look-v355.test.js in its own process (argument "dark" for the dark look). v355 (the owner's asks and picks of 5 Dec 2026): Late cancel in his
// workout's "…", and the calendar keeping skipped and missed workouts, each state in its own colour with a mark before its name. In headless Chrome
// (chrome-page.js: the real page, its CSS and app code, a made-up client on a 10-session package) on a 402-point phone: the "…" menu's rows; the chips
// of five workouts (finished and skipped today, missed yesterday, still to do tomorrow, a Late cancel the day after) in the week strip, the month and
// the day picker's months; what VoiceOver is given for each day (Chrome's accessibility tree); a planned chip lifted by a finger (CDP touch).
import { runScene } from "./chrome-page.js";
const dark = process.argv[2] === "dark";
// the page's own clock starts on a Wednesday in the middle of a month, 16 December 2026 at 10 in the morning, whatever the day: run on a month's last two days, the Late
// cancel of the day after tomorrow stood in the next month's panel, off screen, with nothing for VoiceOver to say (red all day on 30 Dec 2026, the app right)
const CLOCK = "(() => { const D = Date, at = D.now(), T = new D('2026-12-16T10:00:00').getTime(); class FD extends D { constructor(...a) { super(...(a.length ? a : [T + (D.now() - at)])); } static now() { return T + (D.now() - at); } } window.Date = FD; })();";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const out = { dark };
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  await p.send("DOM.enable"); await p.send("Accessibility.enable");
  const axName = async (sel) => { const doc = await p.send("DOM.getDocument", { depth: 0 }); const q = await p.send("DOM.querySelector", { nodeId: doc.result.root.nodeId, selector: sel }); const nodeId = q.result && q.result.nodeId; if (!nodeId) return null;
    const t = await p.send("Accessibility.getPartialAXTree", { nodeId, fetchRelatives: false }); const n = ((t.result && t.result.nodes) || [])[0]; return n && n.name ? n.name.value : null; };
  // five workouts of the client's, and her page (view: "client") or a workout's ("training", tid)
  await p.evalJs(`window.__five = async (view) => { const i = __i, f = i.fns;
    const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return f.localIso(d); };
    __seed({ view: "client", c: { plan: { id: "p1", name: "10 sessions", kind: "sessions", size: 10, startedOn: day(-20) } }, t: { title: "Planned", date: day(1) } }); await __wait(100);
    const W = (id, title, extra) => i.maps.trainings.set(id, { id, clientId: "c1", title, createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "a", label: "1", name: "Back squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false }], ...extra });
    const now = new Date().toISOString();
    W("tDone", "Finished", { date: day(0), completedAt: now }); W("tSkip", "Skipped", { date: day(0), skippedAt: now, skipReason: "Sick" }); W("tLate", "Late", { date: day(2), skippedAt: now, lateCancel: now }); W("tMiss", "Missed", { date: day(-1) });
    i.set({ view: view === "client" ? { name: "client", id: "c1" } : { name: "training", id: view }, renderedTraining: null }); f.render(); await __wait(300); return true; };
  window.__chips = (root) => [...(root || document).querySelectorAll(".day-ev")].map((c) => { const t = c.querySelector(".day-ev-t"), b = getComputedStyle(t, "::before"), cs = getComputedStyle(c);
    return { tid: c.dataset.tid, bg: __color(cs.backgroundColor), ink: __color(cs.color), mark: b.content, markW: b.width, masked: /url\\(/.test(b.webkitMaskImage || b.maskImage || ""), crossed: getComputedStyle(t).textDecorationLine !== "none" || cs.textDecorationLine !== "none" }; });
  true`);
  // his workout's "…" (a planned workout of a client on a package)
  await own("menu", async () => { await p.evalJs(`__five("t1")`);
    return p.evalJs(`(async () => { const m = document.getElementById("tMore"); if (!m) return { noMenu: true }; m.click(); await __wait(500);
      const rows = [...document.querySelectorAll("#whenPop .wopt")].filter((e) => e.getClientRects().length).map((e) => ({ text: e.textContent.trim(), color: __color(getComputedStyle(e).color), box: __box(e) }));
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(300);
      return { rows, purple: __color("var(--brand-text)"), red: __color("var(--danger)") }; })()`); });
  // the chips: the week strip and the month (its three panels: last month, this one, the next), and what each day says to VoiceOver
  await own("cal", async () => { await p.evalJs(`__five("client")`);
    const week = await p.evalJs(`__chips(document.getElementById("week"))`);
    await p.evalJs(`(async () => { document.getElementById("calToggle").click(); await __wait(600); return true; })()`);
    const month = await p.evalJs(`__chips(document.getElementById("calTrack"))`);
    const want = await p.evalJs(`({ brand: __color("var(--brand)"), purple25: __color("color-mix(in srgb, var(--brand) 25%, var(--surface))"), page: __color("var(--surface)") })`);
    const said = {};
    for (const tid of ["tDone", "tSkip", "tMiss", "t1", "tLate"]) { const sel = await p.evalJs(`(() => { const c = [...document.querySelectorAll("#calTrack .day-ev")].find((x) => x.dataset.tid === ${JSON.stringify(tid)}); const b = c && c.closest("button"); if (!b) return null; b.setAttribute("data-say", ${JSON.stringify(tid)}); return '[data-say="${tid}"]'; })()`); said[tid] = sel ? await axName(sel) : null; }
    return { week, month, want, said }; });
  // the day picker's months (Reschedule from the planned workout's "…")
  await own("picker", async () => { await p.evalJs(`__five("t1")`);
    return p.evalJs(`(async () => { document.getElementById("tMore").click(); await __wait(500); const re = [...document.querySelectorAll("#whenPop .wopt")].find((e) => /Reschedule/.test(e.textContent)); if (!re) return { noReschedule: true }; re.click(); await __wait(700);
      const sheet = [...document.querySelectorAll(".sheet-bg:not([hidden])")][0]; const chips = sheet ? __chips(sheet).map((c) => c.tid) : [];
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(400); return { sheet: sheet ? sheet.id : null, chips }; })()`); });
  // a finger lifting the planned workout's chip in the month
  await own("lift", async () => { await p.evalJs(`__five("client")`);
    const b = await p.evalJs(`(async () => { document.getElementById("calToggle").click(); await __wait(600); const c = [...document.querySelectorAll("#calTrack .day-ev")].find((x) => x.dataset.tid === "t1" && x.getBoundingClientRect().left >= 0 && x.getBoundingClientRect().right <= innerWidth); if (!c) return null; c.scrollIntoView({ block: "center" }); await __wait(300); return __box(c); })()`);
    if (!b) return { noChip: true };
    const x = b.x + b.w / 2, y = b.y + b.h / 2;
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] }); await sleep(700);
    await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + 20, y: y + 10, id: 1 }] }); await sleep(200);
    const lifted = await p.evalJs(`(() => { const d = document.getElementById("calDrag"), s = __i.fns.calDragState ? __i.fns.calDragState() : {}; return d && !d.hidden && d.getClientRects().length ? { lifted: !!s.lifted, tid: s.tid, bg: __color(getComputedStyle(d).backgroundColor), brand: __color("var(--brand)") } : { lifted: !!s.lifted, none: true }; })()`);
    await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y, id: 1 }] }); await sleep(100); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(500);
    return lifted; });
  return out;
}, { dark, init: CLOCK });
