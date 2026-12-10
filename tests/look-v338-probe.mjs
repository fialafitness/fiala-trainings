// Run by look-v338.test.js in its own process. v338 (the owner's asks and picks of 4 Dec 2026: every sheet closes with a slide down; his answers and
// videos in each exercise's conversation; With <client> | Only you; "Yes I want it 7 days From opening") and its check rounds' fixes, played in
// headless Chrome (chrome-page.js: the real page, its CSS and app code, made-up people) on a 402-point phone: real clicks and keys, Chrome's
// accessibility tree. videos.js's own stand-in for the release day (videoHooks.playsFrom) and for making a video smaller (videoHooks.shrink) are used.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const KEYS = { Enter: { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: "\r" }, Delete: { key: "Delete", code: "Delete", windowsVirtualKeyCode: 46, nativeVirtualKeyCode: 46 } };
const press = async (p, name) => { const { text, ...k } = KEYS[name]; await p.send("Input.dispatchKeyEvent", { type: "keyDown", ...k, text, unmodifiedText: text }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", ...k }); await sleep(60); };
const click = async (p, pt) => { for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await p.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: type === "mouseMoved" ? 0 : 1 }); await sleep(60); };
const CENTER = (sel) => `(() => { const e = ${sel}; if (!e || !e.getClientRects().length) return null; e.scrollIntoView({ block: "center" }); const b = e.getBoundingClientRect(); return { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2) }; })()`;
const VID = `{ secs: 12, w: 720, h: 1280, type: "mp4" }`;
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 600) }; } };
  await p.send("DOM.enable"); await p.send("Accessibility.enable");
  const axText = async (sel) => {                                  // what a screen reader is handed for an element: its own name, else its words in order
    const doc = await p.send("DOM.getDocument", { depth: 0 }); const q = await p.send("DOM.querySelector", { nodeId: doc.result.root.nodeId, selector: sel }); const id = q.result && q.result.nodeId; if (!id) return null;
    const t = await p.send("Accessibility.getPartialAXTree", { nodeId: id, fetchRelatives: true }); const nodes = (t.result && t.result.nodes) || [];
    const me = nodes.find((n) => n.backendDOMNodeId && n.backendDOMNodeId === (nodes[0] && nodes[0].backendDOMNodeId)) || nodes[0];
    const kids = nodes.filter((n) => n.role && /StaticText/.test(n.role.value) && !n.ignored).map((n) => n.name && n.name.value).filter(Boolean);
    return { name: me && me.name ? me.name.value : "", texts: kids };
  };
  // how long each video stays, under it in the conversation (his pick of 4 Dec 2026, "7 days From opening"; round 6 R6-2: one sent before the release keeps 7 days from sending)
  await own("captions", () => p.evalJs(`(async () => { const i = window.__i, f = i.fns, vis = (e) => !!e && !!e.getClientRects().length;
    const V = await import("/app/videos.js"), now = Date.now(), ago = (h) => new Date(now - h * 3600e3).toISOString(), vid = ${VID};
    V.videoHooks.playsFrom = now - 24 * 3600e3;                     /* the release a day ago */
    const rows = [{ id: "r1", label: "1", name: "Back squat", posts: [{ id: "pold", at: ago(48), by: "client", text: "Before the release", video: vid }, { id: "pun", at: ago(1), by: "client", text: "Is this deep enough?", video: vid }, { id: "ppl", at: ago(1), by: "client", text: "And this one", video: vid }],
      answers: [{ id: "aun", at: ago(0.5), text: "Watch this", video: vid }], played: { ppl: ago(0.5) } }];
    const caps = (root) => [...root.querySelectorAll(".th-cap span")].filter(vis).map((e) => e.textContent.replace(/\\s+/g, " ").trim());
    __seed({ view: "client", rows }); i.set({ syncedOnce: true }); await __wait(300);
    f.showSub("cnotes", false); await __wait(200); f.openPost("t1", "r1", null, null, "cnotes"); await __wait(500);
    const r = { coach: caps(document.getElementById("vPost")), coachPage: f.settingsPage().open };
    f.leaveSettings(); __seed({ client: true, rows }); i.set({ syncedOnce: true }); await __wait(300);
    const t = i.maps.trainings.get("t1"); f.openPosts(t, { rows: t.rows }); await __wait(500); r.client = caps(document.getElementById("postSheet"));
    f.closePosts(); await __wait(300);
    /* gone: the release 60 days ago; one sent before it and never played (7 days from sending, round 6 R6-2), one sent after it never played (30 days), one played (7 days from the play) */
    V.videoHooks.playsFrom = now - 60 * 864e5;
    f.leaveSettings(); __seed({ view: "client", rows: [{ id: "r1", label: "1", name: "Back squat", posts: [{ id: "g7", at: ago(70 * 24), by: "client", text: "Old one", video: vid }, { id: "g30", at: ago(40 * 24), by: "client", text: "Unwatched one", video: vid }, { id: "gp", at: ago(20 * 24), by: "client", text: "Watched one", video: vid }], played: { gp: ago(15 * 24) } }] });
    i.set({ syncedOnce: true }); await __wait(300); f.showSub("cnotes", false); await __wait(200); f.openPost("t1", "r1", null, null, "cnotes"); await __wait(500);
    r.gone = [...document.querySelectorAll("#vPost .vgone")].filter(vis).map((e) => e.textContent.replace(/\\s+/g, " ").trim());
    f.leaveSettings(); V.videoHooks.playsFrom = null; return r; })()`));
  // VoiceOver hears who wrote each bubble (round 2, ALL-6): her words as "Jane: ...", his as "You: ..." in his conversation
  await own("who", async () => {
    await p.evalJs(`(async () => { const i = window.__i, f = i.fns, ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();
      __seed({ view: "client", rows: [{ id: "r1", label: "1", name: "Back squat", posts: [{ id: "p1", at: ago(2), by: "client", text: "Is this deep enough?" }], answers: [{ id: "a1", at: ago(1), text: "Go a little lower" }] }] }); i.set({ syncedOnce: true }); await __wait(300);
      f.showSub("cnotes", false); await __wait(200); f.openPost("t1", "r1", null, null, "cnotes"); await __wait(500); return true; })()`);
    const r = { her: await axText("#vPost .th-b.them"), his: await axText("#vPost .th-b.me") };
    await p.evalJs("window.__i.fns.leaveSettings(), true"); return r;
  });
  // the conversation's Answer box: his words there never survive a sign-out (round 2, ALL-7)
  await own("drafts", () => p.evalJs(`(async () => { const i = window.__i, f = i.fns, ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();
    const seed = () => __seed({ view: "client", rows: [{ id: "r1", label: "1", name: "Back squat", posts: [{ id: "p1", at: ago(2), by: "client", text: "Is this deep enough?" }] }] });
    seed(); i.set({ syncedOnce: true, sessionEmail: "coach@example.com" }); await __wait(300);
    f.showSub("cnotes", false); await __wait(200); f.openPost("t1", "r1", null, null, "cnotes"); await __wait(400);
    const box = document.getElementById("pcText"); box.focus(); box.value = "Her knee: tell her physio"; box.dispatchEvent(new Event("input", { bubbles: true })); await __wait(100); box.blur();
    const typed = box.value; i.maps.dirty.clear(); f.signOut(); await __wait(1500);   /* (her note marked read waits for a server this scene has not: nothing else to send) */
    const al = [...document.querySelectorAll(".pa-ask")].find((x) => x.getClientRects().length);
    const r = { typed, alert: al ? al.textContent.replace(/\\s+/g, " ").trim() : null, signedIn: i.get().signedIn, boxAfter: box.value, login: !document.getElementById("vLogin").hidden };
    if (al) { [...al.querySelectorAll("button")].pop().click(); await __wait(300); }
    seed(); i.set({ syncedOnce: true, signedIn: true }); await __wait(300); f.showSub("cnotes", false); await __wait(200); f.openPost("t1", "r1", null, null, "cnotes"); await __wait(400);
    r.reopened = { page: f.settingsPage().open, box: document.getElementById("pcText").value }; f.leaveSettings(); return r; })()`));
  // his Delete in his sheet's Only you side, from the keyboard: the keyboard's place stays in the sheet (round 2 ALL-8, round 3 R3-8); the Only you box is named "Private note" (R3-5)
  await own("ownDel", async () => {
    const r = {};
    r.open = await p.evalJs(`(async () => { const i = window.__i, f = i.fns, ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();
      __seed({ view: "client", rows: [{ id: "r1", label: "1", name: "Back squat" }], c: { notes: { log: [{ id: "n1", at: ago(3), text: "Left hip tight: check next week", workout: { id: "t1" }, ex: { id: "r1", name: "Back squat" } }] } } }); i.set({ syncedOnce: true }); await __wait(300);
      const t = i.maps.trainings.get("t1"); f.openPosts(t, { rows: t.rows }); await __wait(500);
      if (!(f.psState() || {}).own) { const ob = [...document.querySelectorAll("#psSeg button")].find((b) => /only you/i.test(b.textContent)); if (ob) { ob.click(); await __wait(400); } }   /* (the sheet opens on the side last used on this exercise) */
      const sh = document.getElementById("postSheet"), row = [...sh.querySelectorAll(".ps-rows .co-row")].find((d) => d.getClientRects().length && /Left hip/.test(d.textContent));   /* (v367: his notes are rows there, no Delete under each) */
      const st = f.psState(); return { up: !sh.hidden, own: !!(st && st.own), title: document.getElementById("psTitle").textContent, row: !!row }; })()`);
    r.box = await axText("#postSheet .ps-text");
    if (r.open.row) {
      await p.evalJs(`(() => { const d = [...document.querySelectorAll("#postSheet .ps-rows .co-row")].find((d) => d.getClientRects().length && /Left hip/.test(d.textContent)); d.focus(); return document.activeElement === d; })()`);
      await press(p, "Delete"); await sleep(450);   /* (v367: Delete on the focused row asks, as on a chat's message) */
      r.asked = await p.evalJs(`(() => { const y = document.getElementById("askYes"); if (document.getElementById("askSheet").hidden) return null; const t = document.getElementById("askTitle").textContent; y.focus(); return t; })()`);
      if (r.asked) { await press(p, "Enter"); await sleep(500); }
      r.after = await p.evalJs(`(() => { const a = document.activeElement, sh = document.getElementById("postSheet"); return { notes: (window.__i.maps.clients.get("c1").notes.log || []).map((n) => n.id), inSheet: !sh.hidden && sh.contains(a), active: a ? a.id || a.className : null }; })()`);
    }
    // the same sheet on her side (With Jane): its box named for her
    r.withBox = await p.evalJs(`(async () => { const b = document.querySelector('#psSeg [data-side="with"], #psSeg button:not(.on)'); if (b) { b.click(); await __wait(300); } const ta = document.querySelector("#postSheet .ps-text"); return ta ? ta.getAttribute("aria-label") : null; })()`);
    r.withAx = await axText("#postSheet .ps-text");
    await p.evalJs("(() => { try { window.__i.fns.closePosts(); } catch (_) {} return true; })()"); await sleep(300);
    return r;
  });
  // Save video in his conversation: offline (no server here) the button says why and comes back, ready for another try (round 3, R3-1: two "//" comments had swallowed the code that gave it back)
  await own("save", async () => {
    const r = {};
    r.ready = await p.evalJs(`(async () => { const i = window.__i, f = i.fns, ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();
      __seed({ view: "client", rows: [{ id: "r1", label: "1", name: "Back squat", posts: [{ id: "pv", at: ago(1), by: "client", text: "Is this deep enough?", video: ${VID} }] }] }); i.set({ syncedOnce: true }); await __wait(300);
      f.showSub("cnotes", false); await __wait(200); f.openPost("t1", "r1", null, null, "cnotes"); await __wait(500);
      const b = [...document.querySelectorAll("#vPost .th-save")].find((x) => x.getClientRects().length); return b ? { words: b.textContent.trim(), disabled: b.disabled } : null; })()`);
    for (const k of ["first", "second"]) {
      const pt = await p.evalJs(CENTER(`[...document.querySelectorAll("#vPost .th-save")].find((x) => x.getClientRects().length)`)); if (!pt) break;
      await click(p, pt); await sleep(900);
      r[k] = await p.evalJs(`(async () => { const al = [...document.querySelectorAll(".pa-ask")].find((x) => x.getClientRects().length), words = al ? al.textContent.replace(/\\s+/g, " ").trim() : null;
        if (al) { const ok = [...al.querySelectorAll("button")].pop(); ok.click(); await __wait(300); }
        const b = [...document.querySelectorAll("#vPost .th-save")].find((x) => x.getClientRects().length); return { alert: words, words: b ? b.textContent.trim() : null, disabled: b ? b.disabled : null }; })()`);
      await sleep(400);
    }
    await p.evalJs("window.__i.fns.leaveSettings(), true"); return r;
  });
  // his Only you notes: one on an exercise since taken out of the workout opens its own page (round 3, R3-7); since v367 one still on its exercise does too, never the conversation
  await own("exGone", () => p.evalJs(`(async () => { const i = window.__i, f = i.fns, ago = (h) => new Date(Date.now() - h * 3600e3).toISOString(), vis = (e) => !!e && !!e.getClientRects().length;
    __seed({ view: "client", rows: [{ id: "r1", label: "1", name: "Back squat" }], c: { notes: { log: [{ id: "nx", at: ago(5), text: "Calf raise hurt her Achilles: keep it out", workout: { id: "t1" }, ex: { id: "r9", name: "Calf raise" } }, { id: "nh", at: ago(4), text: "Squat depth is fine now", workout: { id: "t1" }, ex: { id: "r1", name: "Back squat" } }] } } }); i.set({ syncedOnce: true }); await __wait(300);
    const go = async (re) => { f.showSub("cnotes", false); await __wait(250); const seg = document.querySelector('#coachSeg button[data-side="own"]'); if (seg) seg.click(); await __wait(250);
      const row = [...document.querySelectorAll("#noteList .co-row")].find((x) => vis(x) && re.test(x.textContent)); if (!row) return { row: false }; row.click(); await __wait(500);
      const r = { row: true, page: f.settingsPage().open, words: f.settingsPage().open === "note" ? document.getElementById("cNotes").value : null }; f.leaveSettings(); await __wait(200); return r; };
    return { gone: await go(/Achilles/), here: await go(/depth/) }; })()`));
  // his Only you video whose workout is gone: from Videos it opens on its note page; its Delete calls it a video and takes its files off the server too (round 4, R4-4)
  await own("vidGone", () => p.evalJs(`(async () => { const i = window.__i, f = i.fns, ago = (h) => new Date(Date.now() - h * 3600e3).toISOString(), vis = (e) => !!e && !!e.getClientRects().length;
    __seed({ view: "client", rows: [{ id: "r1", label: "1", name: "Back squat" }], c: { notes: { log: [{ id: "nvid", at: ago(5), text: "", video: ${VID}, workout: { id: "wgone" }, ex: { id: "r7", name: "Front squat" } }] } } }); i.set({ syncedOnce: true }); await __wait(300);
    localStorage.removeItem("fiala.videos.v1");
    f.showSub("cvideos", false); await __wait(300); const seg = [...document.querySelectorAll("#vCoachVideos .seg button, #vCoachVideos [data-side]")].find((b) => /own|only you/i.test((b.dataset.side || "") + " " + b.textContent)); if (seg) seg.click(); await __wait(300);
    const row = [...document.querySelectorAll("#vCoachVideos .co-row")].find(vis); if (!row) return { row: false };
    row.click(); await __wait(500); const r = { row: true, page: f.settingsPage().open };
    const del = document.getElementById("noteDel"); if (vis(del)) { del.click(); await __wait(450); r.asked = document.getElementById("askSheet").hidden ? null : document.getElementById("askTitle").textContent; document.getElementById("askYes").click(); await __wait(600); }
    const q = JSON.parse(localStorage.getItem("fiala.videos.v1") || "{}"); r.notes = (i.maps.clients.get("c1").notes.log || []).map((n) => n.id); r.trash = (q.trash || []).filter((x) => /nvid/.test(x)).length;
    f.leaveSettings(); return r; })()`));
  // his video that couldn't go, in his conversation: its "Not sent" line red, with its own Delete (round 3 R3-9, round 4 R4-5)
  await own("lost", async () => {
    const r = {};
    r.ready = await p.evalJs(`(async () => { const i = window.__i, f = i.fns, V = await import("/app/videos.js"), ago = (h) => new Date(Date.now() - h * 3600e3).toISOString(), vis = (e) => !!e && !!e.getClientRects().length;
      __seed({ view: "client", rows: [{ id: "r1", label: "1", name: "Back squat", posts: [{ id: "p1", at: ago(2), by: "client", text: "Is this deep enough?" }] }] }); i.set({ syncedOnce: true }); await __wait(300);
      V.videoHooks.shrink = async () => { throw new Error("big"); };   /* the phone could not make it small enough */
      const file = new File([new Uint8Array(64)], "squat.mov", { type: "video/quicktime" }), id = V.addCoachVideo("t1", "r1", { text: "Like this", file, meta: { secs: 20, w: 720, h: 1280 }, own: false }); await __wait(300); V.videoHooks.shrink = null;
      f.showSub("cnotes", false); await __wait(200); f.openPost("t1", "r1", null, null, "cnotes"); await __wait(500);
      const line = [...document.querySelectorAll("#vPost .th-cap")].find((x) => vis(x) && /Not sent/.test(x.textContent));
      return { id, line: line ? line.firstChild.textContent.trim() : null, red: line ? getComputedStyle(line).color === __color("var(--danger)") : null, color: line ? getComputedStyle(line).color : null, grey: line ? __color("var(--text-secondary)") : null, del: !!(line && line.querySelector("button")) }; })()`);
    const pt = await p.evalJs(CENTER(`[...document.querySelectorAll("#vPost .th-cap button")].find((x) => x.getClientRects().length && /Delete/.test(x.textContent))`));
    if (pt) {
      await click(p, pt); await sleep(500);
      r.asked = await p.evalJs(`(() => document.getElementById("askSheet").hidden ? null : document.getElementById("askTitle").textContent)()`);
      if (r.asked) { const y = await p.evalJs(CENTER(`document.getElementById("askYes")`)); await click(p, y); await sleep(500); }
      r.after = await p.evalJs(`(async () => { const V = await import("/app/videos.js"); return { mine: V.coachVideosOn("t1", "r1").length, page: window.__i.fns.settingsPage().open, lines: [...document.querySelectorAll("#vPost .th-cap")].filter((x) => x.getClientRects().length && /Not sent/.test(x.textContent)).length }; })()`);
    }
    await p.evalJs("window.__i.fns.leaveSettings(), true"); return r;
  });
  // a tap on her video in his conversation: its 7 days start only once it really plays (round 5, R5-5), and the same video tapped again after it could not
  // load (no signal) is loaded afresh (round 6, R6-1). The server's address is stood in for: first one that answers nothing playable, then a real
  // little video recorded here (MediaRecorder, as the app's own shrink records); every tap a real click
  await own("play", async () => {
    const r = {};
    const at = await p.evalJs(`(async () => { const i = window.__i, f = i.fns, vis = (e) => !!e && !!e.getClientRects().length, ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();
      const c = document.createElement("canvas"); c.width = 64; c.height = 64; const g = c.getContext("2d"), rec = new MediaRecorder(c.captureStream(15), { mimeType: "video/webm" }), parts = [];
      rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); }; rec.start(100); let k = 0; const iv = setInterval(() => { g.fillStyle = k++ % 2 ? "#c33" : "#33c"; g.fillRect(0, 0, 64, 64); }, 40);
      await __wait(1500); rec.stop(); await new Promise((res) => { rec.onstop = res; }); clearInterval(iv); window.__good = URL.createObjectURL(new Blob(parts, { type: "video/webm" }));
      __seed({ view: "client", rows: [{ id: "r1", label: "1", name: "Back squat", posts: [{ id: "pv", at: ago(1), by: "client", text: "Is this deep enough?", video: { secs: 1, w: 64, h: 64, type: "webm" } }] }] }); i.set({ syncedOnce: true }); await __wait(300);
      f.showSub("cnotes", false); await __wait(200); f.openPost("t1", "r1", null, null, "cnotes"); await __wait(500);
      const v = document.getElementById("vPlayer"); window.__ev = []; for (const t of ["loadstart", "error", "playing"]) v.addEventListener(t, () => window.__ev.push(t));
      const th = [...document.querySelectorAll("#vPost .vthumb")].find(vis); if (!th) return null; th.dataset.src = "/no-such-video.webm"; th.scrollIntoView({ block: "center" }); await __wait(100);
      const b = th.getBoundingClientRect(); return { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2) }; })()`);
    if (!at) return { thumb: false };
    const state = `(() => { const v = document.getElementById("vPlayer"), t = window.__i.maps.trainings.get("t1"); return { ev: window.__ev.join(","), error: !!v.error, played: Object.keys((t.rows[0] && t.rows[0].played) || {}) }; })()`;
    await click(p, at); await sleep(1500); r.first = await p.evalJs(state);
    await click(p, at); await sleep(1500); r.again = await p.evalJs(state);
    await p.evalJs(`(() => { const th = [...document.querySelectorAll("#vPost .vthumb")].find((e) => e.getClientRects().length); th.dataset.src = window.__good; return true; })()`);
    await click(p, at); await sleep(2000); r.plays = await p.evalJs(state);
    await p.evalJs(`(() => { try { document.getElementById("vPlayer").pause(); } catch (_) {} window.__i.fns.leaveSettings(); return true; })()`);
    return r;
  });
  // a part of a sheet that scrolls: no bounce at its top until it has scrolled (overscroll-behavior-y none, then contain); the sheet keeps its layer (will-change)
  await own("overscroll", () => p.evalJs(`(async () => { const i = window.__i, f = i.fns, ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();
    __seed({ client: true, rows: [{ id: "r1", label: "1", name: "Back squat", posts: Array.from({ length: 14 }, (_, k) => ({ id: "q" + k, at: ago(20 - k), by: "client", text: "Note number " + k + ": the knee felt a bit sore on the way down today" })) }] }); i.set({ syncedOnce: true }); await __wait(300);
    const t = i.maps.trainings.get("t1"); f.openPosts(t, { rows: t.rows }); await __wait(700);
    const body = document.getElementById("psBody"), sheet = document.querySelector("#postSheet > .sheet"), ob = () => getComputedStyle(body).overscrollBehaviorY;
    body.scrollTop = 0; body.dispatchEvent(new Event("scroll")); await __wait(400);
    const r = { scrolls: body.scrollHeight > body.clientHeight + 10, top: ob(), sheetLayer: getComputedStyle(sheet).willChange };
    body.scrollTop = 120; body.dispatchEvent(new Event("scroll")); await __wait(100); r.scrolled = ob(); r.at = body.scrollTop;
    f.closePosts(); await __wait(300); return r; })()`));
  return out;
});
