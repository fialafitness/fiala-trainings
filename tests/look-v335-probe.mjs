// Run by look-v335.test.js in its own process. v335 (the owner's picks of 2 Dec 2026, after pictures: the client's card laid out as Fitness's Account,
// goals shared with the client, Coaching's notes as Apple Notes) and its check rounds' fixes, played in headless Chrome (chrome-page.js: the real page,
// its CSS and app code, a made-up client) on a 402-point phone: real clicks, a real Enter key, a real finger from the screen's edge, a real reload.
import { runScene, PAGE_HELPERS } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const enter = async (p) => {                                       // a keyboard's Enter on what has the focus (a button takes it as a click with no count)
  const k = { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 };
  await p.send("Input.dispatchKeyEvent", { type: "keyDown", ...k, text: "\r", unmodifiedText: "\r" }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", ...k }); await sleep(50);
};
const SHOWN = `(() => [...document.querySelectorAll("main > section")].filter((s) => !s.hidden).map((s) => s.id))()`;
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 600) }; } };
  // the plan card on the client's page ("Tap to change the date"): a tap opens Plan & Access at once, over her card
  await own("plan", () => p.evalJs(`(async () => { const f = window.__i.fns;
    __seed({ view: "client", c: { plan: { id: "pm", name: "4-week plan", kind: "monthly", startedOn: f.today(), until: f.today() } } }); await __wait(300);
    const pc = document.getElementById("planCard"), before = { shown: ${SHOWN}, card: !!pc && !!pc.getClientRects().length };
    pc.click(); await __wait(400);
    const sel = document.getElementById("planSel");
    return { before, page: f.settingsPage(), shown: ${SHOWN}, title: (document.querySelector("#vPlanAccess .pagetitle") || {}).textContent || null,
      plan: sel && sel.getClientRects().length ? document.getElementById("planSelV").textContent : null,   /* (v364: the app's own pop-up button, its words beside the chevrons) */ back: document.getElementById("back").hidden ? null : document.getElementById("backLabel").textContent }; })()`));
  // the words he sees: the tab bar's Coaching, the card's rows as Fitness's Account, Delete Client a button of its own at the foot
  await own("words", () => p.evalJs(`(async () => { const f = window.__i.fns; __seed({ view: "client" }); await __wait(300);
    const tab = document.querySelector('#tabbar button[data-tab="notes"]'), tabWords = tab ? [...tab.querySelectorAll("span")].filter((s) => s.getClientRects().length).map((s) => s.textContent.trim()).join(" ") : null;
    f.showClientCard(); await __wait(300);
    const rows = [...document.querySelectorAll("#vClientCard li > button")].filter((b) => b.getClientRects().length).map((b) => { const s = b.querySelector("span") || b; return { id: b.id, text: s.textContent.trim(), color: getComputedStyle(s).color, box: __box(b) }; });
    const d = document.getElementById("delClient"); return { tabWords, shown: ${SHOWN}, rows, del: { text: d.textContent.trim(), color: getComputedStyle(d).color, bg: getComputedStyle(d).backgroundColor, box: __box(d) }, red: [__color("var(--danger-ink)"), __color("var(--danger-soft)")], danger: __color("var(--danger)"), ink: getComputedStyle(document.body).color }; })()`));
  // the goals in words: cut at 500 code points as the server's rule counts them, never through an emoji
  await own("goals", () => p.evalJs(`(async () => { const i = window.__i, f = i.fns; __seed({ view: "client" }); await __wait(200);
    f.showClientCard(); await __wait(200); const g = document.getElementById("cardGoals"); if (g) g.click(); await __wait(300);
    const box = document.getElementById("goalsText"); if (!box || !box.getClientRects().length) return { page: f.settingsPage(), box: false };
    const put = async (v) => { box.focus(); box.value = v; box.dispatchEvent(new Event("input", { bubbles: true })); await __wait(80);
      const s = box.value, cps = Array.from(s), saved = i.maps.clients.get("c1").goals;
      return { units: s.length, cps: cps.length, last: cps.length ? cps[cps.length - 1].codePointAt(0).toString(16) : "", lone: /[\\uD800-\\uDBFF](?![\\uDC00-\\uDFFF])|(^|[^\\uD800-\\uDBFF])[\\uDC00-\\uDFFF]/.test(s), saved: saved === s, savedCps: Array.from(String(saved || "")).length }; };
    const over = await put("a".repeat(499) + "\\u{1F44D}\\u{1F3FD}" + "b");     /* 502 code points: a thumbs-up, its skin tone and a letter past the rule's 500 */
    const exact = await put("a".repeat(498) + "\\u{1F600}\\u{1F600}");          /* 500 code points, 502 of the browser's units: kept whole */
    box.blur(); return { page: f.settingsPage(), box: true, over, exact }; })()`));
  // the health question asks itself on the client's two health pages only (her Goals page asks nothing)
  await own("ask", () => p.evalJs(`(async () => { const f = window.__i.fns; __seed({ client: true, view: "client" }); await __wait(300);
    const up = () => [...document.querySelectorAll(".hq-ask, .pa-ask, .sheet-bg")].filter((s) => !s.hidden && s.getClientRects().length).map((s) => (s.id || s.className) + ": " + ((s.querySelector("[id^=paT], h2, h1") || {}).textContent || "").trim().slice(0, 60));   /* the health question is Apple's tall sheet (.hq-ask), made by script */
    const r = {}; r.goalsOpened = f.showSub("goals", "settings"); await __wait(600); r.onGoals = { page: f.settingsPage(), sheets: up() };
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); f.leaveSettings(); await __wait(300);
    r.healthOpened = f.showSub("health", "settings"); await __wait(600); r.onHealth = { page: f.settingsPage(), sheets: up() };
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(300); return r; })()`));
  // his note's Delete Note: one step back to his notes, as Back, with no step added to the browser's history
  await own("del", () => p.evalJs(`(async () => { const i = window.__i, f = i.fns;
    __seed({ view: "client", c: { notes: { log: [{ id: "n1", at: "2026-12-01T10:00:00.000Z", text: "Call her physio on Monday" }, { id: "n2", at: "2026-12-02T10:00:00.000Z", text: "Ask about the new shoes" }] } } }); await __wait(300);
    const r = { client: f.navState() }; f.showSub("cnotes", false); await __wait(300);
    const seg = document.querySelector('#coachSeg button[data-side="own"]'); if (seg) seg.click(); await __wait(300); r.list = f.navState();
    const row = [...document.querySelectorAll("#noteList .co-row")].find((x) => /physio/.test(x.textContent)); if (row) row.click(); await __wait(400);
    r.note = { nav: f.navState(), page: f.settingsPage(), words: document.getElementById("cNotes").value };
    const del = document.getElementById("noteDel"); if (del && del.getClientRects().length) del.click(); await __wait(450);
    r.asked = !document.getElementById("askSheet").hidden; document.getElementById("askYes").click(); await __wait(900);
    r.after = { nav: f.navState(), page: f.settingsPage(), shown: ${SHOWN}, own: !!document.querySelector('#coachSeg button[data-side="own"].on'), rows: [...document.querySelectorAll("#noteList .co-row")].filter((x) => x.getClientRects().length).map((x) => x.textContent.replace(/\\s+/g, " ").trim().slice(0, 30)), notes: (i.maps.clients.get("c1").notes.log || []).map((n) => n.id) };
    history.back(); await __wait(900); r.browserBack = { nav: f.navState(), page: f.settingsPage(), shown: ${SHOWN} }; return r; })()`));
  // the home-screen app's swipe back: from the screen's edge it starts on a note's page too, whose words fill the page; inside the words it does not
  await own("swipe", async () => {
    const r = {};
    const open = `(async () => { const f = window.__i.fns; __seed({ view: "client", c: { notes: { log: [{ id: "n1", at: "2026-12-01T10:00:00.000Z", text: "Call her physio on Monday" }] } } }); await __wait(300);
      f.forceSwipe(true); f.showSub("cnotes", false); await __wait(250); const seg = document.querySelector('#coachSeg button[data-side="own"]'); if (seg) seg.click(); await __wait(250);
      const row = document.querySelector("#noteList .co-row"); if (row) row.click(); await __wait(450);
      const b = document.getElementById("cNotes"), rc = b.getBoundingClientRect(); return { page: f.settingsPage(), box: __box(b), edge: { x: Math.round(rc.left + 4), y: Math.round(rc.top + 30) }, mid: { x: Math.round(rc.left + rc.width / 2), y: Math.round(rc.top + 30) } }; })()`;
    const drag = async (pt) => {
      const hit = await p.evalJs(`(() => { const e = document.elementFromPoint(${pt.x}, ${pt.y}); return e ? e.id || e.tagName : null; })()`);
      await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y }] }); await sleep(30);
      for (const dx of [20, 40, 70, 110, 160, 220, 280]) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: Math.min(400, pt.x + dx), y: pt.y + 2 }] }); await sleep(16); }
      const moving = await p.evalJs("window.__i.fns.swipeState()");
      await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(1000);
      return { hit, moving: moving ? { on: moving.on } : null, page: await p.evalJs("window.__i.fns.settingsPage()"), shown: await p.evalJs(SHOWN) };
    };
    r.at = await p.evalJs(open); r.edge = await drag(r.at.edge);
    r.at2 = await p.evalJs(open); r.mid = await drag(r.at2.mid);
    await p.evalJs("window.__i.fns.forceSwipe(false), true");
    return r;
  });
  // the Privacy page from the keyboard: after Stop sharing time zone or Delete health details (a row that goes), the keyboard's place lands on the page's next control
  await own("privacy", async () => {
    const r = {};
    const setup = (c, answer) => `(async () => { const i = window.__i, f = i.fns; const AT = "2026-11-20T10:00:00.000Z";
      __seed({ view: "client", c: ${c} }); await __wait(200);
      const never = new Promise(() => {}); const chain = new Proxy(function () {}, { get: (t, k) => (k === "then" ? (res, rej) => never.then(res, rej) : chain), apply: () => chain });   /* the server's rule answers; every other request waits */
      window.__calls = []; i.set({ sb: { rpc: async (name, args) => { window.__calls.push(name + ":" + (args && args.p_kind)); return { data: ${answer}, error: null }; }, from: () => chain, storage: { from: () => chain }, channel: () => chain, auth: { getSession: () => never, onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) } } });
      f.showClientCard(); await __wait(200); const pv = document.getElementById("cardPrivacy"); if (pv) pv.click(); await __wait(300);
      const vis = (id) => { const e = document.getElementById(id); return !!e && !!e.getClientRects().length && !e.disabled; };
      return { page: f.settingsPage(), ready: ["cardZoneStop", "cardHealthDel", "cardMinor", "cardPaper"].filter(vis) }; })()`;
    const press = async (id) => {
      const ok = await p.evalJs(`(() => { const b = document.getElementById(${JSON.stringify(id)}); if (!b || !b.getClientRects().length) return false; b.focus(); return document.activeElement === b; })()`);
      if (!ok) return { focused: false };
      await enter(p); await sleep(400);
      const q = await p.evalJs(`(() => ({ asked: !document.getElementById("askSheet").hidden, title: document.getElementById("askTitle").textContent }))()`);
      await p.evalJs(`document.getElementById("askYes").click(), true`); await sleep(900);
      return { focused: true, ...q, after: await p.evalJs(`(() => { const vis = (id) => { const e = document.getElementById(id); return !!e && !!e.getClientRects().length && !e.disabled; }, a = document.activeElement;
        return { calls: window.__calls, active: a ? a.id || a.tagName : null, activeShown: !!a && a !== document.body && !!a.getClientRects().length, page: window.__i.fns.settingsPage(), ready: ["cardZoneStop", "cardHealthDel", "cardMinor", "cardPaper"].filter(vis) }; })()`) };
    };
    // an adult who shares her time zone: Stop sharing time zone (its row goes)
    r.zoneSetup = await p.evalJs(setup(`{ choices: { health: { state: "agreed", at: AT, by: "client" }, zone: { state: "allow", at: AT } }, zone: { zone: "Asia/Tokyo", at: AT }, health: { allergies: "Latex" } }`,
      `{ choices: { health: { state: "agreed", at: AT, by: "client" }, zone: { state: "deny", at: AT, by: "coach" } } }`));
    r.zone = await press("cardZoneStop");
    // a client under 18 by her date of birth (Under 18 is then a switch nobody can move): Delete health details (its row goes)
    r.teenSetup = await p.evalJs(setup(`{ birthday: (new Date().getFullYear() - 15) + "-03-01", choices: { health: { state: "agreed", at: AT, by: "client", parent: true } }, health: { allergies: "Latex" } }`,
      `{ choices: { health: { state: "declined", at: AT, by: "coach" } } }`));
    r.teen = await press("cardHealthDel");
    await p.evalJs("window.__i.set({ sb: null }), true");
    return r;
  });
  // a restore from a backup file keeps the client's goals as they are in the app (she changes them too): never the file's
  await own("restore", () => p.evalJs(`(async () => { const i = window.__i, f = i.fns; __seed({ view: "clients" }); await __wait(200);
    const C = "1b4e28ba-2fa1-41d2-883f-0016d3cca427", N = "9b2f6c1e-5a4d-4c3b-8e7f-1a2b3c4d5e6f";
    i.maps.clients.set(C, { id: C, name: "Alex Moreno", unit: "lb", goalWeek: 4, goals: "Run a 10k in March" });
    i.maps.clients.set(N, { id: N, name: "Sam Lee", unit: "lb" });
    const file = { app: "fiala-trainings", format: 1, clients: { [C]: { id: C, name: "Alex R. Moreno", unit: "lb", goalWeek: 2, goals: "Lose 5 lb" }, [N]: { id: N, name: "Sam J. Lee", unit: "lb", goalWeek: 3, goals: "Touch my toes" } }, trainings: {} };
    const plan = f.planRestore(JSON.parse(JSON.stringify(file))); f.applyRestore(plan); await __wait(300);
    const a = i.maps.clients.get(C), b = i.maps.clients.get(N);
    return { a: { name: a.name, goalWeek: a.goalWeek, goals: a.goals }, b: { name: b.name, goalWeek: b.goalWeek === undefined ? "none" : b.goalWeek, goals: b.goals === undefined ? "none" : b.goals } }; })()`));
  // a new note of his, Done, then the page reloaded (a phone's app taken out of memory): the same note comes back, not a blank one; Back then goes to his own notes
  await own("reload", async () => {
    const r = {};
    r.before = await p.evalJs(`(async () => { const f = window.__i.fns; __seed({ view: "client" }); await __wait(300);
      f.showSub("cnotes", false); await __wait(250); const seg = document.querySelector('#coachSeg button[data-side="own"]'); if (seg) seg.click(); await __wait(250);
      f.newWorkoutHere({ isTrusted: false, detail: 0 }); await __wait(350);                 /* his + on his own side: a new note */
      const box = document.getElementById("cNotes"); box.focus(); box.value = "Bring the band next week"; box.dispatchEvent(new Event("input", { bubbles: true })); await __wait(100);
      document.getElementById("noteSave").click(); await __wait(300);                     /* Done */
      localStorage.setItem("fiala.trainings.view", JSON.stringify({ name: "client", id: "c1" }));                          /* (as go() writes it on the way to her page; the seed sets the page without it) */
      localStorage.setItem("fiala.trainings.role", JSON.stringify({ email: "coach@example.com", role: "trainer" }));       /* the coach's own device: it reopens as him */
      await __wait(900); return { page: f.settingsPage(), words: box.value, notes: (window.__i.maps.clients.get("c1").notes.log || []).map((n) => n.text) }; })()`);
    await p.send("Page.reload", {}); await sleep(400);
    for (let k = 0; k < 100; k++) { await sleep(100); try { if (await p.evalJs("document.readyState === 'complete'")) break; } catch (_) {} }
    await p.evalJs("(async () => { const m = await import('/app/main.js?v=" + p.release + "'); window.__i = m.internals(); return true; })()");
    for (let k = 0; k < 60; k++) { await sleep(100); if (await p.evalJs("!!(window.__i && window.__i.get().signedIn)")) break; }
    await sleep(600); await p.evalJs(PAGE_HELPERS);
    r.after = await p.evalJs(`(async () => { const f = window.__i.fns; await __wait(200);
      const r = { page: f.settingsPage(), shown: ${SHOWN}, words: document.getElementById("cNotes").value, back: document.getElementById("back").hidden ? null : document.getElementById("backLabel").textContent };
      document.getElementById("back").click(); await __wait(800);
      r.back1 = { page: f.settingsPage(), shown: ${SHOWN}, own: !!document.querySelector('#coachSeg button[data-side="own"].on'), rows: [...document.querySelectorAll("#noteList .co-row")].filter((x) => x.getClientRects().length).map((x) => x.textContent.replace(/\\s+/g, " ").trim().slice(0, 24)) };
      return r; })()`);
    return r;
  });
  return out;
});
