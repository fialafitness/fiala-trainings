// Run by look-v337.test.js in its own process. v337 (the owner's asks and picks of 2-4 Dec 2026: notes and form videos from a client, Coaching's
// tiles and Unread, Select as in Photos, the Messages circle always first in the bar) and its check rounds' fixes, played in headless Chrome
// (chrome-page.js: the real page, its CSS and app code, made-up people) on a 402-point phone: real clicks, real keys (Enter, Tab), the
// accessibility tree as Chrome hands it to a screen reader, and a real browser Back.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const KEYS = { Enter: { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: "\r" }, Tab: { key: "Tab", code: "Tab", windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 } };
const press = async (p, name) => { const { text, ...k } = KEYS[name]; await p.send("Input.dispatchKeyEvent", { type: text ? "keyDown" : "rawKeyDown", ...k, ...(text ? { text, unmodifiedText: text } : {}) }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", ...k }); await sleep(60); };
const click = async (p, pt) => { for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await p.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: type === "mouseMoved" ? 0 : 1 }); await sleep(60); };
const BAR = `(() => [...document.querySelectorAll("header .bar > *")].filter((b) => b.getClientRects().length && b.id !== "status").map((b) => { const r = b.getBoundingClientRect(); return { id: b.id || b.tagName, x: +r.left.toFixed(1), r: +r.right.toFixed(1), w: +r.width.toFixed(1) }; }))()`;
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 600) }; } };
  // the Messages circle first in the bar, left of every other circle, the bar's 12 between them; gone while Select is on (his asks of 3 Dec 2026)
  await own("bar", () => p.evalJs(`(async () => { const i = window.__i, f = i.fns; const AT = new Date(Date.now() - 3600e3).toISOString();
    __seed({ view: "client", rows: [{ id: "r1", label: "1", name: "Back squat", posts: [{ id: "p1", at: AT, by: "client", text: "Is this deep enough?" }] }], c: { notes: { log: [{ id: "n1", at: AT, text: "Call her physio" }] } } });
    i.set({ syncedOnce: true }); await __wait(300); const r = { herPage: ${BAR} };
    f.showSub("cnotes", false); await __wait(300); r.notes = ${BAR};
    const own = document.querySelector('#coachSeg button[data-side="own"]'); if (own) { own.click(); await __wait(300); } r.notesOwn = ${BAR};
    const sel = document.getElementById("selBtn"); if (sel && sel.getClientRects().length) { sel.click(); await __wait(300); } r.select = ${BAR};
    if (sel && sel.getClientRects().length) { sel.click(); await __wait(200); } f.leaveSettings(); await __wait(200);
    __seed({ view: "training" }); await __wait(300); r.workout = ${BAR}; return r; })()`));
  // her Delete of a note or video that couldn't go, in her sheet (Note to your coach, now its conversation): the question comes over the sheet and takes the tap (round 1, S5)
  await own("s5", async () => {
    const r = {};
    r.open = await p.evalJs(`(async () => { const i = window.__i, f = i.fns; const AT = new Date(Date.now() - 3600e3).toISOString();
      __seed({ client: true, rows: [{ id: "r1", label: "1", name: "Back squat", posts: [{ id: "pa", at: AT, by: "client", text: "Knee hurts on the way down", video: { secs: 150, w: 720, h: 1280, type: "mp4" }, q: "lost", why: "big" },
        { id: "pb", at: AT, by: "client", text: "And this one", video: { secs: 150, w: 720, h: 1280, type: "mp4" }, q: "lost", why: "big" }] }] });
      i.set({ syncedOnce: true }); await __wait(300);
      const t = i.maps.trainings.get("t1"); f.openPosts(t, { rows: t.rows }); await __wait(500);
      const sh = document.getElementById("postSheet"), del = [...sh.querySelectorAll(".ps-del")].filter((d) => d.getClientRects().length && /Knee hurts/.test(d.parentElement.textContent))[0];
      if (!del) return { up: !sh.hidden, del: null }; del.scrollIntoView({ block: "center" }); await __wait(100); const b = del.getBoundingClientRect();
      return { up: !sh.hidden, del: { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2) }, notSent: (del.parentElement.querySelector(".ps-meta") || {}).textContent || null }; })()`);
    if (!r.open.del) return r;
    await click(p, r.open.del); await sleep(500);
    r.asked = await p.evalJs(`(() => { const a = document.getElementById("askSheet"), y = document.getElementById("askYes"), b = y.getBoundingClientRect(), pt = { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2) }, hit = document.elementFromPoint(pt.x, pt.y);
      const kids = [...document.body.children], z = (e) => Number(getComputedStyle(e).zIndex) || 0, ps = document.getElementById("postSheet");
      return { up: !a.hidden, title: document.getElementById("askTitle").textContent, yes: pt, onTop: !!hit && (hit === y || y.contains(hit)), hit: hit ? hit.id || hit.className : null, inert: !!a.closest("[inert]"), layers: { ask: z(a), post: z(ps), askLater: kids.indexOf(a) > kids.indexOf(ps) } }; })()`);
    if (r.asked.up) { await click(p, r.asked.yes); await sleep(500); }
    r.after = await p.evalJs(`(() => { const t = window.__i.maps.trainings.get("t1"); return { asked: !document.getElementById("askSheet").hidden, sheet: !document.getElementById("postSheet").hidden, posts: (t.rows[0].posts || []).map((x) => x.id) }; })()`);
    // the keyboard's place after her Delete (Enter on it, then Enter on the question's Delete): still in her sheet, never the page's top (round 1, S8)
    r.keyReady = await p.evalJs(`(() => { const sh = document.getElementById("postSheet"), del = [...sh.querySelectorAll(".ps-del")].filter((d) => d.getClientRects().length && /And this one/.test(d.parentElement.textContent))[0]; if (!del) return false; del.focus(); return document.activeElement === del; })()`);
    if (r.keyReady) {
      await press(p, "Enter"); await sleep(450);
      r.keyAsked = await p.evalJs(`(() => { const y = document.getElementById("askYes"); if (document.getElementById("askSheet").hidden) return false; y.focus(); return document.activeElement === y; })()`);
      if (r.keyAsked) { await press(p, "Enter"); await sleep(500); }
      r.keyAfter = await p.evalJs(`(() => { const a = document.activeElement, sh = document.getElementById("postSheet"), t = window.__i.maps.trainings.get("t1");
        return { posts: (t.rows[0].posts || []).map((x) => x.id), inSheet: !sh.hidden && sh.contains(a), active: a ? a.id || a.className : null }; })()`);
    }
    await p.evalJs(`(() => { try { window.__i.fns.closePosts(); } catch (_) {} return true; })()`); await sleep(300);
    return r;
  });
  // Select's count beside the trash: centred while it fits; on a 320-point phone at twice the text size it steps left of the trash, 8 apart, cut with an ellipsis, never under it (round 1, S1)
  await own("s1", async () => {
    const pick = (fs) => `(async () => { const i = window.__i, f = i.fns; document.documentElement.style.fontSize = ${JSON.stringify(fs)}; const AT = (h) => new Date(Date.now() - h * 3600e3).toISOString();
      __seed({ view: "client", rows: Array.from({ length: 12 }, (_, k) => ({ id: "r" + k, label: String(k + 1), name: "Exercise " + (k + 1), posts: [{ id: "p" + k, at: AT(30 - k), by: "client", text: "Note " + k }] })) }); i.set({ syncedOnce: true }); await __wait(300);
      f.showSub("cnotes", false); await __wait(300); const sel = document.getElementById("selBtn"); if (sel) sel.click(); await __wait(300);
      for (const row of [...document.querySelectorAll("#noteList .co-row")].filter((x) => x.getClientRects().length)) { row.click(); await __wait(20); } await __wait(250);
      const cnt = document.querySelector("#selFoot .sel-count"), sp = document.getElementById("selWords"), tr = document.getElementById("selTrash");
      const r = { words: sp ? sp.textContent : null, count: __box(cnt), trash: __box(tr), cut: !!sp && sp.scrollWidth > sp.clientWidth + 0.5, vw: innerWidth };
      if (sel) sel.click(); await __wait(200); f.leaveSettings(); document.documentElement.style.fontSize = ""; return r; })()`;
    const r = { phone: await p.evalJs(pick("")) };
    await p.send("Emulation.setDeviceMetricsOverride", { width: 320, height: 568, deviceScaleFactor: 2, mobile: true }); await sleep(300);
    r.small = await p.evalJs(pick("200%"));
    await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 874, deviceScaleFactor: 3, mobile: true }); await sleep(300);
    return r;
  });
  // dark mode: the green check's ink is the done ink (dark) on the pale green, in his Unread (round 1, S4; its other place, her card link's sent check, went with v346's See note)
  await own("s4", async () => {
    await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] }); await sleep(200);
    const r = await p.evalJs(`(async () => { const i = window.__i, f = i.fns, y = new Date(Date.now() - 864e5);
      __seed({ view: "client", rows: [{ id: "r1", label: "1", name: "Back squat" }] }); i.set({ syncedOnce: true });
      i.maps.trainings.set("f1", { id: "f1", clientId: "c1", title: "Legs", date: f.localIso(y), createdAt: "2026-11-01T10:00:00.000Z", completedAt: new Date(y.getTime() + 3600e3).toISOString(), completedBy: "client", skippedAt: null, rows: [{ id: "f1r", label: "1", name: "Back squat", sets: 3, reps: "8", setsDone: 3, done: true, weights: ["135", "135", "135"], repsDone: ["8", "8", "8"] }] });
      i.set({ tab: "notes", renderedTraining: null }); f.render(); await __wait(400);   /* her page's Coaching tab: Unread, her finish yesterday */
      const ur = document.getElementById("unreadList"), row = ur ? [...ur.querySelectorAll(".co-row")].find((x) => x.getClientRects().length && x.querySelector(".ur-ic.done")) : null, ic = row ? row.querySelector(".ur-ic.done i") : null;
      const path = ic ? ic.querySelector("svg path, svg polyline") : null, st = path ? getComputedStyle(path) : null;
      const r = { row: row ? row.textContent.replace(/\\s+/g, " ").trim().slice(0, 40) : null, bg: ic ? getComputedStyle(ic).backgroundColor : null, ink: st ? (st.stroke && st.stroke !== "none" ? st.stroke : st.fill) : null, want: { done: __color("var(--done)"), ink: __color("var(--done-ink)") } };
      i.set({ tab: "workouts" }); return r; })()`);
    await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] }); await sleep(200);
    return r;
  });
  // what VoiceOver hears for her card's note button: its own words first, whatever the state (round 1, S6; since v346 "See note")
  await own("s6", async () => {
    await p.send("DOM.enable"); await p.send("Accessibility.enable");
    const ax = async () => { const doc = await p.send("DOM.getDocument", { depth: 0 }); const q = await p.send("DOM.querySelector", { nodeId: doc.result.root.nodeId, selector: '#rows .block[data-key="1"] .add-note' }); const id = q.result && q.result.nodeId; if (!id) return null;
      const t = await p.send("Accessibility.getPartialAXTree", { nodeId: id, fetchRelatives: false }); const n = ((t.result && t.result.nodes) || [])[0]; return n && n.name ? n.name.value : null; };
    const r = {};
    for (const [k, rows] of [["oldNote", `[{ id: "r1", label: "1", name: "Back squat", clientNote: "Left knee a bit sore", clientNoteBy: "client", clientNoteAt: new Date(Date.now() - 3 * 864e5).toISOString() }]`],
      ["none", `[{ id: "r1", label: "1", name: "Back squat" }]`],
      ["fromCoach", `[{ id: "r1", label: "1", name: "Back squat", answers: [{ id: "a1", at: new Date(Date.now() - 600e3).toISOString(), text: "Keep your chest up" }] }]`]]) {
      const words = await p.evalJs(`(async () => { __seed({ client: true, rows: ${rows} }); window.__i.set({ syncedOnce: true }); await __wait(300); const b = document.querySelector('#rows .block[data-key="1"] .add-note'); return b && b.getClientRects().length ? b.textContent.replace(/\\s+/g, " ").trim() : null; })()`);
      r[k] = { words, name: await ax() };
    }
    return r;
  });
  // the question's Tab stops: a question has its two buttons only (no stop on its box); Select's pop question takes the focus on its box, and Return deletes nothing (round 2, R2S-2)
  await own("tabs", async () => {
    const r = {};
    r.ready = await p.evalJs(`(async () => { __seed({ view: "client" }); await __wait(300); window.__q = window.__i.fns.askFirst({ title: "Delete this note?", text: "It can't be brought back.", yes: "Delete" }); await __wait(450); const a = document.activeElement; return { up: !document.getElementById("askSheet").hidden, active: a ? a.id || a.className : null }; })()`);
    r.stops = [];
    for (let k = 0; k < 4; k++) { await press(p, "Tab"); r.stops.push(await p.evalJs(`(() => { const a = document.activeElement, bg = document.getElementById("askSheet"); return !a || a === document.body ? "body" : a === bg.firstElementChild ? "box" : bg.contains(a) ? a.id || a.className : "behind:" + (a.id || a.className); })()`)); }
    await p.evalJs(`(async () => { document.getElementById("askNo").click(); await window.__q; return true; })()`); await sleep(200);
    r.pop = await p.evalJs(`(async () => { const i = window.__i, f = i.fns; const AT = new Date(Date.now() - 3600e3).toISOString();
      __seed({ view: "client", rows: [{ id: "r1", label: "1", name: "Back squat", posts: [{ id: "p1", at: AT, by: "client", text: "Is this deep enough?" }] }] }); i.set({ syncedOnce: true }); await __wait(300);
      f.showSub("cnotes", false); await __wait(300); const sel = document.getElementById("selBtn"); if (!sel || !sel.getClientRects().length) return { select: false };
      sel.click(); await __wait(300); const row = [...document.querySelectorAll("#noteList .co-row")].find((x) => x.getClientRects().length); if (row) row.click(); await __wait(200);
      const tr = document.getElementById("selTrash"); tr.focus(); return { select: true, trashOn: !tr.classList.contains("off"), focused: document.activeElement === tr }; })()`);
    if (r.pop.focused) {
      await press(p, "Enter"); await sleep(450);
      r.popOpen = await p.evalJs(`(() => { const a = document.activeElement, bg = document.getElementById("askSheet"); return { up: !bg.hidden, pop: bg.classList.contains("pop"), onBox: a === bg.firstElementChild, title: document.getElementById("askTitle").textContent }; })()`);
      await press(p, "Enter"); await sleep(450);
      r.popAfter = await p.evalJs(`(() => { const t = window.__i.maps.trainings.get("t1"); return { up: !document.getElementById("askSheet").hidden, posts: (t.rows[0].posts || []).map((x) => x.id) }; })()`);
      await p.evalJs(`(() => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); return true; })()`); await sleep(300);
    }
    return r;
  });
  // Sign out with only a deleted video's file still to be removed from the server: the alert says so (round 3, R3-6), the coach's and a client's
  await own("signout", async () => {
    const r = {};
    for (const who of ["coach", "client"]) {
      r[who] = await p.evalJs(`(async () => { const i = window.__i, f = i.fns; __seed({ client: ${who === "client"}, view: "${who === "client" ? "client" : "clients"}" }); await __wait(300);
        localStorage.setItem("fiala.videos.v1", JSON.stringify({ owner: "${who === "client" ? "jane@example.com" : "coach@example.com"}", trash: ["c1/p9.mp4", "c1/p9.jpg"], purge: [], sweptAt: Date.now() }));   /* her post deleted, its files still on the server */
        i.set({ sessionEmail: "${who === "client" ? "jane@example.com" : "coach@example.com"}" }); i.maps.dirty.clear();
        f.signOut(); await __wait(1200);
        const al = [...document.querySelectorAll(".pa-ask")].find((x) => x.getClientRects().length), words = al ? al.textContent.replace(/\\s+/g, " ").trim() : null;
        if (al) { const ok = [...al.querySelectorAll("button")].pop(); if (ok) ok.click(); await __wait(300); }
        return { alert: words, signedIn: i.get().signedIn }; })()`);
    }
    return r;
  });
  // (last: a browser Back that left the app would take every later part with it) Select keeps the app's steps in the browser's history: the browser's Back ends Select and stays in the app (round 1, S2)
  await own("s2", async () => {
    const r = {};
    r.before = await p.evalJs(`(async () => { const i = window.__i, f = i.fns; const AT = new Date(Date.now() - 3600e3).toISOString();
      __seed({ view: "client", rows: [{ id: "r1", label: "1", name: "Back squat", posts: [{ id: "p1", at: AT, by: "client", text: "Is this deep enough?" }] }] }); i.set({ syncedOnce: true }); await __wait(300);
      f.showSub("cnotes", false); await __wait(300); const n0 = f.navState(); const sel = document.getElementById("selBtn"); if (sel) sel.click(); await __wait(300);
      return { notes: n0, select: f.navState(), selecting: !!document.getElementById("selFoot") && !document.getElementById("selFoot").hidden }; })()`);
    await p.evalJs("history.back(), true"); await sleep(1000);
    r.after = await p.evalJs(`(() => { const ok = !!(window.__i && window.__i.fns); if (!ok) return { inApp: false, href: location.href };
      const f = window.__i.fns; return { inApp: true, nav: f.navState(), page: f.settingsPage(), shown: [...document.querySelectorAll("main > section")].filter((s) => !s.hidden).map((s) => s.id), selecting: !document.getElementById("selFoot").hidden }; })()`);
    return r;
  });
  return out;
});
