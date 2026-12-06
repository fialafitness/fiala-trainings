// Run by look-v341.test.js in its own process. v341 (the owner's asks of 4 Dec 2026: "I need something like notification ... a little bubble ...
// glass effect same size of apple banner ... if I click on it it enlarges to see the full message ... option to close or see it in messages") and its
// check round's fixes, played in headless Chrome (chrome-page.js: the real page, its CSS and app code, made-up people) on a 402-point phone.
// A message comes in as a sync brings it: a post added to the workout, then the app's own check for news (bnNews).
import { runScene } from "./chrome-page.js";
const NEWS = (tid, rid, pid, text) => `(async () => { const i = window.__i, f = i.fns; f.bnNews(); const r = i.maps.trainings.get(${JSON.stringify(tid)}).rows.find((x) => x.id === ${JSON.stringify(rid)});
  r.posts = [...(r.posts || []), { id: ${JSON.stringify(pid)}, at: new Date(Date.now() - 2000).toISOString(), by: "client", text: ${JSON.stringify(text)} }]; f.bnNews(); await __wait(900); return f.bnState(); })()`;
const VO = `(async () => { document.getElementById("msgBanner").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 })); await __wait(450); return window.__i.fns.bnState(); })()`;   // VoiceOver's activate: a click with no pointer before it
const SHOWN = `[...document.querySelectorAll("main > section")].filter((s) => !s.hidden).map((s) => s.id)`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tap = async (p) => {                                         // a real tap on the banner (pointer down and up where it is): it opens
  const pt = await p.evalJs(`(() => { const b = document.getElementById("msgBanner"); if (b.hidden) return null; const r = b.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + 24) }; })()`);
  if (!pt) return null; for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await p.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: type === "mouseMoved" ? 0 : 1 }); await sleep(450);
  return p.evalJs("window.__i.fns.bnState()");
};
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 600) }; } };
  // the banner's look (Apple's, measured on the iOS 27.2 simulator: 386 wide, 8 from each side, 25 round, the tab bar's glass); opened: more solid, the page dimmed
  await own("look", async () => {
    await p.evalJs(`(async () => { __seed({ view: "clients", rows: [{ id: "r1", label: "1", name: "Back squat" }] }); window.__i.set({ syncedOnce: true }); window.__i.fns.render(); await __wait(300); return true; })()`);
    const r = { news: await p.evalJs(NEWS("t1", "r1", "pz00000001", "Is this deep enough? My knee felt a little off on the last two reps today")) };
    const LOOK = `(() => { const b = document.getElementById("msgBanner"), tb = document.getElementById("tabbar"), d = document.getElementById("msgDim"), pe = (e, w) => getComputedStyle(e, w);
      return { shown: !b.hidden && !!b.getClientRects().length, box: __box(b), radius: getComputedStyle(b).borderTopLeftRadius, role: b.getAttribute("role"),
        frost: pe(b, "::before").backdropFilter, frostOn: pe(b, "::before").opacity, tone: pe(b, "::after").backgroundColor, toneOn: pe(b, "::after").opacity,
        bar: { frost: pe(tb, "::before").backdropFilter, frostOn: pe(tb, "::before").opacity, tone: pe(tb, "::after").backgroundColor, toneOn: pe(tb, "::after").opacity },
        dim: { shown: !d.hidden && !!d.getClientRects().length, bg: getComputedStyle(d).backgroundColor } }; })()`;
    r.closed = await p.evalJs(LOOK);
    r.opened = await tap(p);
    r.open = await p.evalJs(LOOK);
    await p.evalJs(`(async () => { document.getElementById("mbClose").click(); await __wait(500); return true; })()`);
    return r;
  });
  // VoiceOver's activate on the banner (a click with no pointer events before it) opens it (check round F10)
  await own("vo", async () => {
    await p.evalJs(`(async () => { __seed({ view: "clients", rows: [{ id: "r1", label: "1", name: "Back squat" }] }); window.__i.set({ syncedOnce: true }); window.__i.fns.render(); await __wait(300); return true; })()`);
    const r = { news: await p.evalJs(NEWS("t1", "r1", "pz00000005", "Is this deep enough?")) };
    r.opened = await p.evalJs(VO); r.role = await p.evalJs(`document.getElementById("msgBanner").getAttribute("role")`);
    await p.evalJs(`(async () => { document.getElementById("mbClose").click(); await __wait(500); return true; })()`);
    return r;
  });
  // the conversation icon while a template has unsaved changes: the template's page stays drawn and its bar nudges (check round F2: a blank screen)
  await own("draft", async () => {
    const r = {};
    r.ready = await p.evalJs(`(async () => { const i = window.__i, f = i.fns, TPL = "00000000-0000-4000-8000-0000000000f1";
      __seed({ view: "clients" }); i.set({ syncedOnce: true });
      i.maps.clients.set(TPL, { id: TPL, name: "Templates", unit: "lb" }); i.maps.clients.set("c2", { id: "c2", name: "Alex Moreno", unit: "lb", notes: { log: [] } });
      i.maps.trainings.set("tp1", { id: "tp1", clientId: TPL, title: "Leg day template", date: "", createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "x1", label: "1", name: "Back squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "" }] });
      i.maps.trainings.set("w2", { id: "w2", clientId: "c2", title: "Upper", date: f.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "y1", label: "1", name: "Bench press", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "" }] });
      f.go({ name: "training", id: "tp1" }); await __wait(400);
      const reps = document.querySelector('#rows .row[data-id="x1"] input.reps'); if (!reps) return { reps: false };
      reps.focus(); reps.value = "10"; reps.dispatchEvent(new Event("input", { bubbles: true })); reps.dispatchEvent(new Event("change", { bubbles: true })); reps.blur(); await __wait(300);   /* a change typed on the template */
      const d = i.get().templateDraft; return { reps: true, dirty: !!(d && d.dirty), bar: !document.getElementById("draftBar").hidden }; })()`);
    r.news = await p.evalJs(NEWS("w2", "y1", "pz00000002", "Shoulder clicks on the way down"));
    r.opened = await tap(p);
    r.after = await p.evalJs(`(async () => { document.getElementById("mbGo").click(); await __wait(700); const i = window.__i, db = document.getElementById("draftBar");
      return { view: i.get().view.name + "/" + i.get().view.id, shown: ${SHOWN}, held: !!i.get().pendingGo, nudge: db.classList.contains("nudge"), bar: !db.hidden }; })()`);
    await p.evalJs(`(() => { const i = window.__i; i.set({ templateDraft: null, pendingGo: null }); return true; })()`);
    return r;
  });
  // the conversation icon from an exercise page with unsaved changes asks first, as Back does (check round F5)
  await own("exercise", async () => {
    const r = {};
    r.ready = await p.evalJs(`(async () => { const i = window.__i, f = i.fns; __seed({ view: "clients", rows: [{ id: "r1", label: "1", name: "Back squat" }] }); i.set({ syncedOnce: true }); f.render(); await __wait(300);
      f.showExercise("Back squat", "backsquat"); await __wait(400); const n = document.getElementById("exName"); if (!n || !n.getClientRects().length) return { page: f.settingsPage().open };
      n.value = "Back squat (high bar)"; n.dispatchEvent(new Event("input", { bubbles: true })); await __wait(100); return { page: f.settingsPage().open, name: n.value }; })()`);
    r.news = await p.evalJs(NEWS("t1", "r1", "pz00000003", "Is this deep enough?"));
    r.opened = await tap(p);
    r.asked = await p.evalJs(`(async () => { document.getElementById("mbGo").click(); await __wait(500); return document.getElementById("askSheet").hidden ? null : document.getElementById("askTitle").textContent; })()`);
    r.cancel = await p.evalJs(`(async () => { if (!document.getElementById("askSheet").hidden) { document.getElementById("askNo").click(); await __wait(500); } return { page: window.__i.fns.settingsPage().open, name: document.getElementById("exName").value, shown: ${SHOWN} }; })()`);
    await p.evalJs(`(() => { window.__i.fns.leaveSettings(); return true; })()`);
    return r;
  });
  // his answer typed in the opened banner stays, the banner up, when its workout went meanwhile (check round F9: it vanished without a word)
  await own("gone", async () => {
    const r = {};
    await p.evalJs(`(async () => { __seed({ view: "clients", rows: [{ id: "r1", label: "1", name: "Back squat" }] }); window.__i.set({ syncedOnce: true }); window.__i.fns.render(); await __wait(300); return true; })()`);
    r.news = await p.evalJs(NEWS("t1", "r1", "pz00000004", "Is this deep enough?"));
    r.opened = await tap(p);
    r.after = await p.evalJs(`(async () => { const i = window.__i, f = i.fns, ta = document.getElementById("mbText"); ta.value = "Go a little lower next time"; ta.dispatchEvent(new Event("input", { bubbles: true }));
      i.maps.trainings.delete("t1"); f.render(); await __wait(200);           /* a sync: her coach's other device deleted the workout */
      document.getElementById("mbSend").click(); await __wait(500); return { open: f.bnState().open, shown: !document.getElementById("msgBanner").hidden, box: ta.value }; })()`);
    return r;
  });
  return out;
});
