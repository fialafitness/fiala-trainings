// Run by look-v351.test.js in its own process. v351 (the owner's asks and picks of 5 Dec 2026): Record your gym, pictures, several at once, the filter
// back in Coaching. In headless Chrome (chrome-page.js: the real page, its CSS and app code, a made-up client) on a 402-point phone: the gym button
// (both views); a phone's photo (4032 x 3024, a GPS position in its Exif) sent to her gym and drawn by the app; the Notes page's bar on his Only you
// side (check round 29 F1); the words for pictures (rounds 30 R30-4, R30-5 and 31 R31-2, a touch and hold as CDP's own touch); the template
// chooser's rows (round 33 R33-1); the ✕ of a picked video in the chat's box and in the sheet (round 33 R33-3).
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  await p.evalJs(`window.__at = (k) => new Date(Date.now() - (400 - k) * 60000).toISOString();
    window.__vis = (e) => !!e && !e.hidden && !!e.getClientRects().length;
    window.__vid = (name) => { const file = new File([new Uint8Array(64)], name, { type: "video/quicktime" }); return { file, meta: { secs: 9, w: 1080, h: 1920 }, url: URL.createObjectURL(file) }; };
    window.__gym = (seed) => { const f = __i.fns; if (!f.gymOf) return null; const g = f.gymOf("c1"); if (g && seed) seed(g); if (g && !__i.maps.trainings.has(g.id)) __i.maps.trainings.set(g.id, g); return g ? __i.maps.trainings.get(g.id) : null; };
    true`);
  // the button on the client's page, his view and hers (a client on a sessions package: the sessions card under it)
  for (const who of ["his", "her"]) await own("button_" + who, () => p.evalJs(`(async () => { const i = __i, f = i.fns; if (f.closePosts) f.closePosts(); const d = new Date(); d.setDate(d.getDate() - 20);
    __seed({ client: ${who === "her"}, view: "client", c: { plan: { id: "p1", name: "10 sessions", kind: "sessions", size: 10, startedOn: f.localIso(d) } } }); await __wait(300);
    const b = document.getElementById("gymBtn"); if (!__vis(b)) return { shown: false };
    const cs = getComputedStyle(b), s = b.querySelector("svg");
    return { shown: true, text: b.textContent.trim(), box: __box(b), bg: cs.backgroundColor, ink: cs.color, brand: __color("var(--brand)"), white: __color("#fff"), icon: s ? __box(s) : null,
      name: __box(document.getElementById("cName")), line: __vis(document.getElementById("cSub")) ? __box(document.getElementById("cSub")) : null, plan: __vis(document.getElementById("planCard")) ? __box(document.getElementById("planCard")) : null }; })()`));
  // a phone's photo sent to her gym: drawn by the app at most 2048 on its long side, as JPEG, its Exif (GPS) gone
  await own("picture", () => p.evalJs(`(async () => { const i = __i, f = i.fns; if (f.closePosts) f.closePosts();
    __seed({ client: true, view: "client" }); await __wait(200);
    const c = document.createElement("canvas"); c.width = 4032; c.height = 3024; const g2 = c.getContext("2d"), gr = g2.createLinearGradient(0, 0, 4032, 3024); gr.addColorStop(0, "#345"); gr.addColorStop(1, "#c96"); g2.fillStyle = gr; g2.fillRect(0, 0, 4032, 3024); g2.fillStyle = "#fff"; g2.font = "300px sans-serif"; g2.fillText("RACK", 1200, 1600);
    const jpg = new Uint8Array(await (await new Promise((r) => c.toBlob(r, "image/jpeg", 0.9))).arrayBuffer());
    const le16 = (v) => [v & 255, (v >> 8) & 255], le32 = (v) => [v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255];
    const tiff = [0x49, 0x49, 0x2a, 0x00, ...le32(8), ...le16(1), ...le16(0x8825), ...le16(4), ...le32(1), ...le32(26), ...le32(0), ...le16(2), ...le16(1), ...le16(2), ...le32(2), 0x4e, 0, 0, 0, ...le16(3), ...le16(2), ...le32(2), 0x57, 0, 0, 0, ...le32(0)];   /* IFD0: GPSInfo -> a GPS IFD: N, W */
    const exif = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff], len = exif.length + 2, app1 = [0xff, 0xe1, (len >> 8) & 255, len & 255, ...exif];
    const photo = new Uint8Array(jpg.length + app1.length); photo.set(jpg.slice(0, 2), 0); photo.set(app1, 2); photo.set(jpg.slice(2), 2 + app1.length);
    const hasExif = (u8) => { for (let k = 0; k + 6 < u8.length; k++) if (u8[k] === 0x45 && u8[k + 1] === 0x78 && u8[k + 2] === 0x69 && u8[k + 3] === 0x66 && u8[k + 4] === 0 && u8[k + 5] === 0) return true; return false; };
    const g = __gym(); if (!g) return { noGym: true };
    f.openPosts(g, { rows: g.rows }); await __wait(400);
    await f.pickedFiles([new File([photo], "IMG_0001.JPG", { type: "image/jpeg" })]); await __wait(300);
    const ok = document.getElementById("psOk"); ok.disabled = false; f.sendPost({ detail: 0 });
    let post = null; for (let k = 0; k < 100; k++) { await __wait(100); post = ((i.maps.trainings.get(g.id) || g).rows || []).flatMap((r) => r.posts || []).find((x) => x.video); if (post && post.q !== "prep") break; }
    if (!post) return { noPost: true };
    const vm = await import("/app/videos.js"), m = await vm.mediaOf("c1", post);
    const blob = m.src ? await (await fetch(m.src)).blob() : null, u8 = blob ? new Uint8Array(await blob.arrayBuffer()) : null, bm = blob ? await createImageBitmap(blob) : null;
    return { photo: { w: 4032, h: 3024, exif: hasExif(photo) }, post: { q: post.q, video: post.video }, drawn: blob ? { type: blob.type, jpeg: u8[0] === 0xff && u8[1] === 0xd8, exif: hasExif(u8), w: bm.width, h: bm.height } : null }; })()`));
  // the Notes page of his Coaching: Messages, the filter and Select in the bar, on With and on his Only you side (one of his own notes there)
  await own("bar", () => p.evalJs(`(async () => { const i = __i, f = i.fns; if (f.closePosts) f.closePosts();
    __seed({ view: "client", rows: [{ id: "a", label: "1", name: "Back squat", posts: [{ id: "herpost0001", at: __at(1), by: "client", text: "Felt my lower back round. Can you check?" }] }], c: { notes: { log: [{ id: "n1", at: __at(2), text: "Watch her left knee.", workout: { id: "t1", title: "Upper body", date: f.today() }, ex: { id: "a", name: "Back squat" } }] } } });
    i.set({ tab: "notes" }); f.render(); await __wait(300);
    const tile = document.getElementById("tileNotes"); if (!tile) return { noTile: true }; tile.click(); await __wait(400);
    const b = (id) => { const e = document.getElementById(id); return __vis(e) ? __box(e) : null; }, side = () => ({ msg: b("barMsg"), filter: b("coachFilter"), select: b("selBtn") });
    const withSide = side(), own = document.querySelector('#coachSeg [data-side="own"]'); if (!own) return { withSide, noOwn: true };
    own.click(); await __wait(400); return { withSide, ownSide: side(), on: own.getAttribute("aria-checked") }; })()`));
  // the words for pictures: her and his empty gym sheet, her full gym, a picture in the gym's chat (his and hers), a touch and hold on it
  for (const who of ["her", "his"]) await own("sheet_" + who, () => p.evalJs(`(async () => { const i = __i, f = i.fns; if (f.closePosts) f.closePosts(); await __wait(100);
    __seed({ client: ${who === "her"}, view: "client" }); await __wait(200); const g = __gym(); if (!g) return { noGym: true };
    f.openPosts(g, { rows: g.rows }); await __wait(400); const body = document.getElementById("psBody"), ta = body.querySelector("textarea.ps-text");
    return { title: document.getElementById("psTitle").textContent, hint: (body.querySelector(".gym-hint") || {}).textContent || null, placeholder: ta ? ta.placeholder : null, text: body.textContent }; })()`));
  await own("full", () => p.evalJs(`(async () => { const i = __i, f = i.fns; f.closePosts(); await __wait(100);
    __seed({ client: true, view: "client" }); await __wait(200);
    const g = __gym((x) => { x.rows[0].posts = Array.from({ length: 300 }, (_, k) => ({ id: "gympost" + String(k).padStart(5, "0"), at: __at(k), by: "client", text: "Rack " + (k + 1) })); }); if (!g) return { noGym: true };
    f.openPosts(g, { rows: g.rows }); await __wait(600); const full = document.querySelector("#psBody .ps-full"); return { full: full ? full.textContent : null }; })()`));
  const hold = async (box) => { const x = box.x + box.w / 2, y = box.y + box.h / 2; await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] }); await sleep(650);
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(300);   /* v363: the hold brings its menu (a picture: Delete); a finger's tap on Delete asks, as the hold itself did */
    const d = await p.evalJs(`__box([...document.querySelectorAll("#whenPop .wopt")].find((b) => b.textContent.trim() === "Delete" && !document.getElementById("whenBg").hidden))`);
    if (d) { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: d.x + d.w / 2, y: d.y + d.h / 2, id: 3 }] }); await sleep(60); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(500); }
    const q = await p.evalJs(`({ up: !document.getElementById("askSheet").hidden, title: document.getElementById("askTitle").textContent })`);
    await p.evalJs(`(async () => { if (!document.getElementById("askSheet").hidden) { await __wait(400); document.getElementById("askNo").click(); } await __wait(300); return true; })()`); return q; };
  for (const who of ["his", "her"]) await own("pic_" + who, async () => {
    const s = await p.evalJs(`(async () => { const i = __i, f = i.fns; f.closePosts(); await __wait(100);
      __seed({ client: ${who === "her"}, view: "client" }); await __wait(200);
      const g = __gym((x) => { x.rows[0].posts = [{ id: "gympic00001", at: new Date(Date.now() - 3600000).toISOString(), by: "client", video: { secs: 0, w: 2048, h: 1536, type: "jpg" } }]; }); if (!g) return { noGym: true };
      f.openPosts(g, { rows: g.rows }); await __wait(600);
      const th = document.querySelector("#psBody .vthumb"), cap = document.querySelector("#psBody .th-cap");
      return { thumb: th ? __box(th) : null, label: th ? th.getAttribute("aria-label") : null, caption: cap ? (cap.querySelector("span") || cap).textContent : null, save: (document.querySelector("#psBody .th-save span") || {}).textContent || null }; })()`);
    if (s.thumb) s.hold = await hold(s.thumb);
    return s;
  });
  // the template chooser (From template on an empty workout of his client): its rows, each a card and its Use
  await own("chooser", () => p.evalJs(`(async () => { const i = __i, f = i.fns; f.closePosts(); const TID = (await import("/app/model.js")).TEMPLATES_ID;
    __seed({ rows: [] }); await __wait(100);
    i.maps.clients.set(TID, { id: TID, name: "Templates", kind: "templates", templatesVersion: 3, builtinsAdopted: 1, folders: [] });
    for (const [id, title] of [["tp1", "Upper A"], ["tp2", "Lower B"], ["tp3", "Full body"]]) i.maps.trainings.set(id, { id, clientId: TID, title, date: "2026-01-01", createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, template: { program: "My templates", phase: 0, stage: 0, n: 0 }, rows: [{ id: "x", label: "1", name: "Bench press", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false }] });
    i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); f.render(); await __wait(300);
    const fill = document.getElementById("tplFill"); if (!__vis(fill)) return { noFill: true }; fill.click(); await __wait(500);
    const rows = [...document.querySelectorAll("li.pick-row")].filter((li) => li.getClientRects().length), list = rows[0] && rows[0].parentElement;
    return { list: list ? __box(list) : null, rows: rows.map((li) => { const cs = getComputedStyle(li); return { text: li.textContent.trim(), box: __box(li), card: __box(li.querySelector("button")), use: __box(li.querySelector(".tpl-use")), overflow: cs.overflowX + " " + cs.overflowY }; }) }; })()`));
  // the ✕ of a picked video: in the chat's box (the chat's +) and in the sheet's first-note box; where a finger 4 and 9 above it lands
  await own("xtap", () => p.evalJs(`(async () => { const i = __i, f = i.fns; f.closePosts();
    const hit = (x) => { if (!x) return null; const b = x.getBoundingClientRect(), cx = b.left + b.width / 2, at2 = (dy) => { const e = document.elementFromPoint(cx, b.top + dy); return e === x || x.contains(e) ? "the ✕" : e ? (e.id || String(e.className && e.className.baseVal != null ? e.className.baseVal : e.className) || e.tagName) : null; };
      return { box: __box(x), label: x.getAttribute("aria-label"), above4: at2(-4), above9: at2(-9) }; };
    __seed({ rows: [{ id: "a", label: "1", name: "Back squat", posts: [{ id: "herpost0001", at: __at(1), by: "client", text: "Felt my lower back round. Can you check?" }] }, { id: "b", label: "2", name: "Leg press" }] }); await __wait(200);
    if (!f.chatVids) return { noChatVideos: true };
    f.chatVids().set("t1/a", { ...__vid("IMG_1.MOV"), more: [] });
    let t = i.maps.trainings.get("t1"); f.openPosts(t, { rows: [t.rows[0]] }); await __wait(500);
    const chat = hit(document.querySelector("#psChip .pc-vx")); f.closePosts(); await __wait(200);
    f.keptMaps().postDrafts.set("t1/b", { text: "", ...__vid("IMG_2.MOV"), more: [__vid("IMG_3.MOV")] });
    t = i.maps.trainings.get("t1"); f.openPosts(t, { rows: [t.rows[1]] }); await __wait(500);
    const sheet = hit(document.querySelector("#psBody .vx")); f.closePosts(); return { chat, sheet }; })()`));
  // copper for the gym: his Unread, Notes and Videos (her note and picture on her gym), her Unread (his answer there), the banner (her gym note coming in)
  await own("copper", () => p.evalJs(`(async () => { const i = __i, f = i.fns; f.closePosts(); if (f.bnHide) { f.bnHide(false); await __wait(400); }
    __seed({ view: "client" }); await __wait(200);
    const g = __gym((x) => { x.rows[0].posts = [{ id: "gympost0001", at: new Date(Date.now() - 3600000).toISOString(), by: "client", text: "Two racks and a cable stack." }, { id: "gympic00002", at: new Date(Date.now() - 1800000).toISOString(), by: "client", video: { secs: 0, w: 2048, h: 1536, type: "jpg" } }]; }); if (!g) return { noGym: true };
    const icon = (e) => ({ bg: getComputedStyle(e).backgroundColor, ink: getComputedStyle(e).color, svg: !!e.querySelector("svg") });
    i.set({ tab: "notes" }); f.render(); await __wait(400);
    const hisUnread = [...document.querySelectorAll(".ur-ic.gym i")].filter((e) => e.getClientRects().length).map(icon);
    document.getElementById("tileNotes").click(); await __wait(400);
    const notes = [...document.querySelectorAll(".co-t.gym-t")].filter((e) => e.getClientRects().length).map((e) => ({ text: e.textContent.trim(), color: getComputedStyle(e).color, svg: !!e.querySelector("svg") }));
    f.goBackNow(); await __wait(400); document.getElementById("tileVideos").click(); await __wait(500);
    const videos = [...document.querySelectorAll(".vthumb .gym-mark")].filter((e) => e.getClientRects().length).map((e) => ({ ...icon(e), box: __box(e) }));
    f.goBackNow(); await __wait(300);
    /* her app: his answer on her gym, unread */
    __seed({ client: true, view: "client" }); await __wait(200);
    __gym((x) => { x.rows[0].posts = [{ id: "gympost0001", at: new Date(Date.now() - 3600000).toISOString(), by: "client", text: "Two racks and a cable stack." }]; x.rows[0].answers = [{ id: "gymans00001", text: "Perfect, we can work with that.", at: new Date(Date.now() - 600000).toISOString() }]; });
    i.set({ tab: "notes" }); f.render(); await __wait(400);
    const herUnread = [...document.querySelectorAll(".ur-ic.gym i")].filter((e) => e.getClientRects().length).map(icon);
    /* the banner: her gym note comes in while his app is open */
    __seed({ view: "client" }); i.set({ syncedOnce: true }); await __wait(100); f.bnNews();
    __gym((x) => { x.rows[0].posts = [{ id: "gympost0003", at: new Date().toISOString(), by: "client", text: "Found a squat rack too." }]; }); f.render(); await __wait(50); f.bnNews(); await __wait(600);
    const banner = { up: !document.getElementById("msgBanner").hidden, msg: document.getElementById("mbMsg").textContent }; f.bnExpand(); await __wait(400); banner.where = document.getElementById("mbT2").textContent; f.bnHide(false); await __wait(400);
    return { copper: __color("#9a5b34"), white: __color("#fff"), hisUnread, notes, videos, herUnread, banner }; })()`));
  return out;
});
