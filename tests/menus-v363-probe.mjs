// Run by menus-v363.test.js in its own process. v363 (the owner's asks of 7 Dec 2026, "Build" after the pictures in .claude/mockups/note-menus/): a chat's
// message held brings its menu (the app's own touch and hold): Copy, Delete (one's own; his side hers too), and for words holding a link Open Link and Copy
// Link; a link in a message is a link (underlined), a tap on it gives its address, Open Link and Copy Link. In headless Chrome (chrome-page.js: the real
// page, its CSS and app code, made-up people) on a 402-point phone, fingers as CDP's own touches; the clipboard and window.open are stood in for.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  await p.evalJs(`(() => { window.__copied = []; window.__opened = [];
    try { Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: (s) => { __copied.push(String(s)); return Promise.resolve(); } } }); } catch (e) {}
    window.open = (u, t, f) => { __opened.push([String(u), String(t), String(f)]); return null; };
    window.__chat = async ({ client = false, sheet = false } = {}) => { const i = __i, f = i.fns; if (f.closePosts) f.closePosts(); await __wait(80);
      const at = (k) => new Date(Date.now() - (100 - k) * 60000).toISOString();
      __seed({ client, view: sheet ? "training" : "client", rows: [{ id: "a", label: "1", name: "Back squat", posts: [{ id: "herpost0001", at: at(1), by: "client", text: "Felt my lower back round. Can you check?" }, { id: "herpost0002", at: at(3), by: "client", text: "Is my form close to this one? https://youtu.be/Fr2pTqYk3cM" }], answers: [{ id: "ans0000001", text: "Brace first.", at: at(2) }] }] }); await __wait(200);
      if (sheet) { const t = i.maps.trainings.get("t1"); f.openPosts(t, { rows: t.rows }); } else f.openPost("t1", "a", null, null, false);
      await __wait(500); await __cardHome(); return true; };
    window.__bubbles = () => [...document.querySelectorAll(document.getElementById("postSheet").hidden ? "#postThread .th-b" : "#psBody .ps-chat .th-b")].map((e) => ({ text: e.textContent.trim(), box: __box(e), hold: e.classList.contains("th-hold"), links: [...e.querySelectorAll("a.th-link")].map((a) => [a.textContent, a.getAttribute("href")]), desc: e.getAttribute("aria-description") }));
    window.__menu = () => ({ up: !document.getElementById("whenBg").hidden, title: (document.querySelector("#whenPop .mtitle") || {}).textContent || "", rows: [...document.querySelectorAll("#whenPop .wopt")].map((b) => b.textContent.trim()), box: __box(document.getElementById("whenPop")) });
    return true; })()`);
  const touch = async (x, y, ms, id = 1) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id }] }); await sleep(ms); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
  const hold = async (b) => { await touch(b.box.x + Math.min(30, b.box.w / 2), b.box.y + b.box.h / 2, 700); await sleep(450); return p.evalJs(`__menu()`); };
  const tapRow = async (label) => { const r = await p.evalJs(`__box([...document.querySelectorAll("#whenPop .wopt")].find((x) => x.textContent.trim() === ${JSON.stringify(label)}))`); if (!r) return false; await touch(r.x + r.w / 2, r.y + r.h / 2, 60, 3); await sleep(500); return true; };
  const closeMenu = async () => { if (await p.evalJs(`!document.getElementById("whenBg").hidden`)) { await touch(390, 100, 60, 2); await sleep(500); } };
  const find = (bs, re) => bs.find((b) => re.test(b.text));
  // his conversation page
  await own("page", async () => {
    await p.evalJs(`__chat()`); const bs = await p.evalJs(`__bubbles()`), plain = find(bs, /Felt my/), link = find(bs, /youtu/), mine = find(bs, /Brace/);
    const r = { bubbles: bs.map((b) => [b.text.slice(0, 22), b.hold, b.links, b.desc]) };
    r.plain = await hold(plain); await tapRow("Copy"); r.copied = await p.evalJs(`__copied.slice()`);
    r.link = await hold(link); await tapRow("Copy Link"); r.copiedLink = await p.evalJs(`__copied.slice(-1)`);
    await hold(link); await tapRow("Open Link"); r.opened = await p.evalJs(`__opened.slice()`);
    r.mine = await hold(mine); await closeMenu();
    const a = await p.evalJs(`__box(document.querySelector("#postThread a.th-link"))`); await touch(a.x + 20, a.y + a.h / 2, 60, 4); await sleep(450);
    r.tap = await p.evalJs(`__menu()`); r.tapLink = await p.evalJs(`!!(__box(document.querySelector("#postThread a.th-link")) && __menu().box && __menu().box.y > __box(document.querySelector("#postThread a.th-link")).y)`); await tapRow("Copy Link"); r.tapCopied = await p.evalJs(`__copied.slice(-1)`);
    return r; });
  // her app: his message to copy only, hers to copy and delete
  await own("her", async () => {
    await p.evalJs(`__chat({ client: true })`); const bs = await p.evalJs(`__bubbles()`), his = find(bs, /Brace/), hers = find(bs, /Felt my/);
    const r = { his: await hold(his) }; await closeMenu(); r.hers = await hold(hers); await closeMenu(); return r; });
  // his note sheet from the workout: held in its chat, the menu over the sheet; the tap that closes it reaches nothing under the dim (round 0: it flipped the With | Only you switch)
  await own("sheet", async () => {
    await p.evalJs(`__chat({ sheet: true })`); const bs = await p.evalJs(`__bubbles()`), plain = find(bs, /Felt my/);
    const m = await hold(plain);
    const top = await p.evalJs(`(() => { const b = [...document.querySelectorAll("#whenPop .wopt")][0], r = b.getBoundingClientRect(), el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { rowOnTop: !!el && b.contains(el), dimOver: document.elementFromPoint(390, 120) === document.getElementById("ctxDim") }; })()`);
    const seg = await p.evalJs(`__box(document.getElementById("psOwn"))`); await touch(seg.x + seg.w / 2, seg.y + seg.h / 2, 60, 2); await sleep(500);
    return { menu: m, ...top, after: await p.evalJs(`({ menu: !document.getElementById("whenBg").hidden, own: __i.fns.psState().own })`) }; });
  // the keyboard up in his chat (a phone's: the visual viewport 336 points shorter): a message held lifts, its menu above the keys
  await own("keys", async () => {
    await p.evalJs(`__chat()`);
    await p.evalJs(`(async () => { if (!window.__kb) { window.__kb = 336; const d = Object.getOwnPropertyDescriptor(VisualViewport.prototype, "height"); Object.defineProperty(VisualViewport.prototype, "height", { configurable: true, get() { return d.get.call(this) - (window.__kbOn ? window.__kb : 0); } }); }
      document.getElementById("pcText").focus(); window.__kbOn = true; visualViewport.dispatchEvent(new Event("resize")); await __wait(900); return true; })()`);
    const bs = await p.evalJs(`__bubbles()`), plain = find(bs, /Felt my/); const m = await hold(plain);
    const vb = await p.evalJs(`visualViewport.offsetTop + visualViewport.height`);
    await closeMenu(); await p.evalJs(`(() => { window.__kbOn = false; visualViewport.dispatchEvent(new Event("resize")); document.activeElement.blur(); return true; })()`); await sleep(300);
    return { up: m.up, rows: m.rows, menuFoot: m.box ? Math.round(m.box.y + m.box.h) : null, keysTop: Math.round(vb) }; });
  // a Mac: a right-click on a message opens the same menu at the pointer; Delete on a focused message of one's own asks
  await own("mac", async () => {
    await p.evalJs(`__chat()`); const bs = await p.evalJs(`__bubbles()`), plain = find(bs, /Felt my/); const x = plain.box.x + 20, y = plain.box.y + plain.box.h / 2;
    for (const type of ["mousePressed", "mouseReleased"]) await p.send("Input.dispatchMouseEvent", { type, x, y, button: "right", buttons: type === "mousePressed" ? 2 : 0, clickCount: 1 });
    await sleep(400); const m = await p.evalJs(`__menu()`); await p.evalJs(`(async () => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await __wait(300); return true; })()`);
    const asked = await p.evalJs(`(async () => { const b = [...document.querySelectorAll("#postThread .th-b")].find((e) => /Felt my/.test(e.textContent)); b.focus(); b.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true })); await __wait(500); const up = !document.getElementById("askSheet").hidden, t = document.getElementById("askTitle").textContent; if (up) { document.getElementById("askNo").click(); await __wait(400); } return { up, title: t }; })()`);
    return { right: { up: m.up, rows: m.rows }, asked }; });
  // check round 1: R1-1 the words of a video post held: Delete names the video (the post goes whole); R1-2 his Only you note's lifted copy on an opaque ground;
  // R1-3 printed, the bar once; R1-4 Escape over the note sheet closes the menu alone; R1-6 a hold's slide in the sheet never pulls the sheet; R1-7 a Mac's
  // click-and-hold; R1-8 a link tapped with the keyboard up keeps the keys, its menu above them
  const r1 = {};
  await own("r1a", async () => {
    const r = r1;
    await p.evalJs(`(async () => { const i = __i, f = i.fns; if (f.closePosts) f.closePosts(); await __wait(80);
      const at = (k) => new Date(Date.now() - (100 - k) * 60000).toISOString();
      __seed({ view: "client", rows: [{ id: "a", label: "1", name: "Back squat", posts: [{ id: "herpost0009", at: at(1), by: "client", text: "Is my depth ok on this one?", video: { secs: 12, w: 406, h: 720, type: "mp4" } }] }] });
      const c = i.maps.clients.get("c1"); c.notes = { log: [{ id: "own00000001", at: at(5), text: "Only for me", workout: { id: "t1", title: "Upper body", date: f.today() }, ex: { id: "a", name: "Back squat" } }] }; await __wait(150);
      f.openPost("t1", "a", null, null, false); await __wait(500); return true; })()`);
    const bs = await p.evalJs(`__bubbles()`), words = find(bs, /depth ok/), mine = find(bs, /Only for me/);
    await hold(words); await tapRow("Delete"); r.vidAsk = await p.evalJs(`(async () => { const t = document.getElementById("askTitle").textContent, up = !document.getElementById("askSheet").hidden; if (up) { document.getElementById("askNo").click(); await __wait(400); } return { up, title: t }; })()`);
    r.ownInChat = !!mine;   /* v367 (his picks of 8 Dec 2026): his notes only he sees are never in a conversation; R1-2 is now his row's, held on the sheet's Only you side */
    await p.evalJs(`(async () => { const i = __i, f = i.fns; const at = (k) => new Date(Date.now() - (100 - k) * 60000).toISOString(); if (f.leaveSettings) f.leaveSettings(); await __wait(150);
      __seed({ view: "training", rows: [{ id: "a", label: "1", name: "Back squat" }] });
      i.maps.clients.get("c1").notes = { log: [{ id: "own00000001", at: at(5), text: "Only for me", workout: { id: "t1", title: "Upper body", date: f.today() }, ex: { id: "a", name: "Back squat" } }] }; await __wait(150);
      const t = i.maps.trainings.get("t1"); f.openPosts(t, { rows: [t.rows[0]] }); await __wait(400); const b = document.querySelector('#psSeg button[data-side="own"]'); if (b) b.click(); await __wait(400); return true; })()`);
    const ownRow = await p.evalJs(`__box([...document.querySelectorAll("#psBody .ps-rows li")].find((li) => /Only for me/.test(li.textContent)))`);
    if (ownRow) { await hold({ box: ownRow }); r.ownGround = await p.evalJs(`(() => { const c = document.getElementById("ctxLift"); return !c || c.hidden ? null : getComputedStyle(c).backgroundColor; })()`); await closeMenu(); }
    await p.evalJs(`(async () => { __i.fns.closePosts(); await __wait(300); return true; })()`);
    await p.send("Emulation.setEmulatedMedia", { media: "print" }); r.print = await p.evalJs(`getComputedStyle(document.querySelector("header")).position`); await p.send("Emulation.setEmulatedMedia", { media: "" });
    return true; });
  // R1-4 and R1-6 in his note sheet
  await own("r1b", async () => { const r = r1;
    await p.evalJs(`__chat({ sheet: true })`); const sb = await p.evalJs(`__bubbles()`);
    await hold(find(sb, /Felt my/)); await p.evalJs(`(async () => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await __wait(400); return true; })()`);
    r.escape = await p.evalJs(`({ menu: !document.getElementById("whenBg").hidden, sheet: !document.getElementById("postSheet").hidden })`); await closeMenu(); return true; });
  await own("r1c", async () => { const r = r1;
    await p.evalJs(`__chat({ sheet: true })`); const sb = await p.evalJs(`__bubbles()`); const fb = find(sb, /Felt my/), x = fb.box.x + 30, y = fb.box.y + fb.box.h / 2;
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] }); await sleep(700);
    for (let k = 1; k <= 12; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y + k * 30, id: 1 }] }); await sleep(16); }
    r.slideMid = await p.evalJs(`({ menu: !document.getElementById("whenBg").hidden, moved: (document.querySelector("#postSheet .sheet").style.transform || "") })`);
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(700);
    r.slideEnd = await p.evalJs(`({ sheet: !document.getElementById("postSheet").hidden, menu: !document.getElementById("whenBg").hidden, moved: (document.querySelector("#postSheet .sheet").style.transform || "") })`);
    await closeMenu(); return true; });
  // R1-7 a Mac's click-and-hold on his conversation page, on the link itself
  await own("r1d", async () => { const r = r1;
    await p.evalJs(`__chat()`); const lb = await p.evalJs(`__box(document.querySelector("#postThread a.th-link"))`);
    await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: lb.x + 20, y: lb.y + lb.h / 2 }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: lb.x + 20, y: lb.y + lb.h / 2, button: "left", buttons: 1, clickCount: 1 }); await sleep(700);
    const during = await p.evalJs(`__menu()`); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: lb.x + 20, y: lb.y + lb.h / 2, button: "left", buttons: 0, clickCount: 1 }); await sleep(400);
    r.macHold = { during: { up: during.up, rows: during.rows }, after: (await p.evalJs(`__menu()`)).rows };
    await p.evalJs(`(async () => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await __wait(300); return true; })()`); return true; });
  // R1-8 the keyboard up, a finger's tap on the link
  await own("r1e", async () => { const r = r1; await p.evalJs(`__chat()`);
    await p.evalJs(`(async () => { if (!window.__kb) { window.__kb = 336; const d = Object.getOwnPropertyDescriptor(VisualViewport.prototype, "height"); Object.defineProperty(VisualViewport.prototype, "height", { configurable: true, get() { return d.get.call(this) - (window.__kbOn ? window.__kb : 0); } }); }
      document.getElementById("pcText").focus(); window.__kbOn = true; visualViewport.dispatchEvent(new Event("resize")); await __wait(900); return true; })()`);
    const kl = await p.evalJs(`__box(document.querySelector("#postThread a.th-link"))`);
    if (kl) { await touch(kl.x + 20, kl.y + kl.h / 2, 60, 4); await sleep(500); }
    const km = await p.evalJs(`__menu()`), kt = await p.evalJs(`visualViewport.offsetTop + visualViewport.height`);
    r.keysTap = { up: km.up, rows: km.rows, focus: await p.evalJs(`document.activeElement && document.activeElement.id`), foot: km.box ? Math.round(km.box.y + km.box.h) : null, keysTop: Math.round(kt), linkTop: kl ? Math.round(kl.y) : null };
    await closeMenu(); await p.evalJs(`(() => { window.__kbOn = false; visualViewport.dispatchEvent(new Event("resize")); if (document.activeElement) document.activeElement.blur(); return true; })()`);
    return true; });
  out.r1 = r1;
  // check round 2: R2-2 a Mac's press-slide-let-go onto a row picks it, and the next click on the message's link is its own; R2-3 a link's menu
  // goes as the note sheet is pulled away; and (round 2's note, measured on the simulator) a tap on a message while answering keeps the keys
  const r2 = {};
  await own("r2a", async () => {
    await p.evalJs(`__chat()`); const bs = await p.evalJs(`__bubbles()`), link = find(bs, /youtu/), x = link.box.x + 12, y = link.box.y + 10;
    await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1 }); await sleep(700);
    const row = await p.evalJs(`__box([...document.querySelectorAll("#whenPop .wopt")].find((b) => b.textContent.trim() === "Copy"))`);
    if (row) { for (let k = 1; k <= 5; k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: x + (row.x + 30 - x) * k / 5, y: y + (row.y + row.h / 2 - y) * k / 5, buttons: 1 }); await sleep(30); }
      await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: row.x + 30, y: row.y + row.h / 2, button: "left", buttons: 0, clickCount: 1 }); await sleep(500); }
    r2.slidePick = { copied: await p.evalJs(`__copied.slice(-1)`), menu: await p.evalJs(`!document.getElementById("whenBg").hidden`) };
    const a = await p.evalJs(`__box(document.querySelector("#postThread a.th-link"))`); await sleep(500);
    for (const type of ["mousePressed", "mouseReleased"]) await p.send("Input.dispatchMouseEvent", { type, x: a.x + 20, y: a.y + a.h / 2, button: "left", buttons: type === "mousePressed" ? 1 : 0, clickCount: 1 });
    await sleep(400); r2.nextLinkClick = await p.evalJs(`({ up: __menu().up, title: __menu().title })`); await closeMenu(); return true; });
  await own("r2b", async () => {
    await p.evalJs(`__chat({ sheet: true })`); const a = await p.evalJs(`__box(document.querySelector("#psBody a.th-link"))`); await touch(a.x + 20, a.y + a.h / 2, 60, 4); await sleep(450);
    const up = await p.evalJs(`__menu().up`); const bar = await p.evalJs(`__box(document.getElementById("psTop"))`), x = 200, y = bar.y + 30;
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 5 }] }); for (let k = 1; k <= 12; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y + k * 30, id: 5 }] }); await sleep(16); }
    const mid = await p.evalJs(`__menu().up`); for (let k = 13; k <= 17; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y + k * 30, id: 5 }] }); await sleep(16); }   /* (round 3: a moving finger at the lift: the read above was a rest, and a slow let-go springs back by the app's own rule; v404: well past the card's half, so a busy Mac's slow steps close it too) */
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(800);
    r2.pull = { before: up, during: mid, after: await p.evalJs(`({ menu: !document.getElementById("whenBg").hidden, sheet: !document.getElementById("postSheet").hidden })`) }; return true; });
  await own("r2c", async () => {
    await p.evalJs(`__chat({ client: true })`);
    await p.evalJs(`(async () => { if (!window.__kb) { window.__kb = 336; const d = Object.getOwnPropertyDescriptor(VisualViewport.prototype, "height"); Object.defineProperty(VisualViewport.prototype, "height", { configurable: true, get() { return d.get.call(this) - (window.__kbOn ? window.__kb : 0); } }); }
      document.getElementById("pcText").focus(); window.__kbOn = true; visualViewport.dispatchEvent(new Event("resize")); await __wait(900); return true; })()`);
    const bs = await p.evalJs(`__bubbles()`), his = find(bs, /Brace/), hers = find(bs, /Felt my/);
    await touch(his.box.x + 20, his.box.y + his.box.h / 2, 80, 6); await sleep(400); const a1 = await p.evalJs(`document.activeElement && document.activeElement.id`);
    await touch(hers.box.x + hers.box.w - 20, hers.box.y + hers.box.h / 2, 80, 6); await sleep(400); const a2 = await p.evalJs(`document.activeElement && document.activeElement.id`);
    r2.tapKeys = { his: a1, hers: a2, menu: await p.evalJs(`!document.getElementById("whenBg").hidden`) };
    await p.evalJs(`(() => { window.__kbOn = false; visualViewport.dispatchEvent(new Event("resize")); if (document.activeElement) document.activeElement.blur(); return true; })()`); return true; });
  out.r2 = r2;
  // check round 3: R3-1 a hold's menu closed by a tap on the dim while answering keeps the answer box's focus (the keys); R3-2 a link's menu in the note
  // sheet goes when a sync draws the chat anew
  const r3 = {};
  await own("r3a", async () => {
    await p.evalJs(`__chat()`);
    await p.evalJs(`(async () => { if (!window.__kb) { window.__kb = 336; const d = Object.getOwnPropertyDescriptor(VisualViewport.prototype, "height"); Object.defineProperty(VisualViewport.prototype, "height", { configurable: true, get() { return d.get.call(this) - (window.__kbOn ? window.__kb : 0); } }); }
      document.getElementById("pcText").focus(); window.__kbOn = true; visualViewport.dispatchEvent(new Event("resize")); await __wait(900); return true; })()`);
    const bs = await p.evalJs(`__bubbles()`), plain = find(bs, /Felt my/); const m = await hold(plain);
    await touch(390, 100, 60, 2); await sleep(500);
    r3.dimTap = { opened: m.up, menu: await p.evalJs(`!document.getElementById("whenBg").hidden`), focus: await p.evalJs(`document.activeElement && document.activeElement.id`) };
    await p.evalJs(`(() => { window.__kbOn = false; visualViewport.dispatchEvent(new Event("resize")); if (document.activeElement) document.activeElement.blur(); return true; })()`); return true; });
  await own("r3b", async () => {
    await p.evalJs(`__chat({ sheet: true })`); const a = await p.evalJs(`__box(document.querySelector("#psBody a.th-link"))`); await touch(a.x + 20, a.y + a.h / 2, 60, 4); await sleep(450);
    const up = await p.evalJs(`__menu().up`);
    await p.evalJs(`(async () => { const i = __i, t = JSON.parse(JSON.stringify(i.maps.trainings.get("t1"))); t.rows[0].posts.push({ id: "herpost0003", at: new Date().toISOString(), by: "client", text: "And one more thing" }); i.maps.trainings.set("t1", t); i.fns.render(); await __wait(300); return true; })()`);
    r3.sync = { before: up, shown: await p.evalJs(`document.getElementById("psBody").textContent.includes("And one more thing")`), menu: await p.evalJs(`!document.getElementById("whenBg").hidden`) }; await closeMenu(); return true; });
  out.r3 = r3;
  // check round 4: R4-2 his Only you note held lifts with its whole dashed outline (its top was made a clear hairline, as a list row's), and a lifted
  // message's box has round corners, as the message (the cards' squircle left a sliver of page with no shadow at each corner)
  const r4 = {};
  await own("r4a", async () => {
    await p.evalJs(`(async () => { const i = __i, f = i.fns; if (f.closePosts) f.closePosts(); await __wait(80);
      const at = (k) => new Date(Date.now() - (100 - k) * 60000).toISOString();
      __seed({ view: "client", rows: [{ id: "a", label: "1", name: "Back squat", posts: [{ id: "herpost0019", at: at(1), by: "client", text: "Felt my lower back round." }] }] });
      const c = i.maps.clients.get("c1"); c.notes = { log: [{ id: "own00000019", at: at(5), text: "Only for me", workout: { id: "t1", title: "Upper body", date: f.today() }, ex: { id: "a", name: "Back squat" } }] }; await __wait(150);
      f.openPost("t1", "a", null, null, false); await __wait(500); return true; })()`);
    const bs = await p.evalJs(`__bubbles()`), mine = find(bs, /Only for me/), hers = find(bs, /Felt my/); const m = await hold(hers);   /* (v367: his note only he sees is never in the conversation, so its dashed outline went with it: R4-2's corners on a message held) */
    r4.own = await p.evalJs(`(() => { const c = document.querySelector("#ctxLift > .th-b");
      return c ? { up: !document.getElementById("whenBg").hidden, corner: getComputedStyle(document.getElementById("ctxLift")).getPropertyValue("corner-shape") } : null; })()`);
    r4.mineInChat = !!mine; r4.opened = m.up; await closeMenu(); return true; });
  out.r4 = r4;
  // check round 5: R5-1 while answering (the keys up, stood in as iOS: they go when the answer box loses the focus), the newest message of a long
  // conversation held and the finger slid onto its menu's last row, which lies over the answer bar: the keys and the menu stay, and the row is
  // picked (kbDragAway took the hold's slide for a drag down into the answer bar, put the keys away, the chat re-flowed and the menu closed)
  const r5 = {};
  const slide = async (sheet) => {
    await p.evalJs(`(async () => { const i = __i, f = i.fns; if (f.closePosts) f.closePosts(); await __wait(80);
      const at = (k) => new Date(Date.now() - (100 - k) * 60000).toISOString(), posts = [], answers = [];
      for (let k = 0; k < 14; k++) posts.push({ id: "longpost" + String(k).padStart(4, "0"), at: at(2 * k), by: "client", text: "Set " + (k + 1) + " felt fine, the bar moved well." });
      for (let k = 0; k < 4; k++) answers.push({ id: "longans" + String(k).padStart(5, "0"), at: at(2 * k + 1), text: "Good, keep the brace." });
      posts.push({ id: "longpost0099", at: at(40), by: "client", text: "See you then." });
      __seed({ view: ${sheet ? '"training"' : '"client"'}, rows: [{ id: "a", label: "1", name: "Back squat", posts, answers }] }); await __wait(200);
      if (${sheet}) { const t = i.maps.trainings.get("t1"); f.openPosts(t, { rows: t.rows }); } else f.openPost("t1", "a", null, null, false); await __wait(500);
      if (!window.__kb) { window.__kb = 336; const d = Object.getOwnPropertyDescriptor(VisualViewport.prototype, "height"); Object.defineProperty(VisualViewport.prototype, "height", { configurable: true, get() { return d.get.call(this) - (window.__kbOn ? window.__kb : 0); } }); }
      const box = document.getElementById(${sheet ? '"psChatText"' : '"pcText"'}); window.__blurs = 0;
      box.addEventListener("focusout", () => { window.__blurs++; window.__kbOn = false; visualViewport.dispatchEvent(new Event("resize")); });
      box.focus(); window.__kbOn = true; visualViewport.dispatchEvent(new Event("resize")); await __wait(900); return true; })()`);
    const bs = await p.evalJs(`__bubbles()`), last = bs[bs.length - 1]; const x = last.box.x + Math.min(30, last.box.w / 2), y = last.box.y + last.box.h / 2;
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 7 }] }); await sleep(700);
    const g = await p.evalJs(`({ up: !document.getElementById("whenBg").hidden, rows: [...document.querySelectorAll("#whenPop .wopt")].map((b) => b.textContent.trim()), del: __box([...document.querySelectorAll("#whenPop .wopt")].find((b) => b.textContent.trim() === "Delete")), bar: __box(document.getElementById(${JSON.stringify(sheet ? "psChatBar" : "postCompose")})) })`);
    if (!g.del) { await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(400); return { up: g.up, rows: g.rows, newest: last.text, error: "no Delete row" }; }
    const tx = g.del.x + g.del.w / 2, ty = Math.max(g.del.y + 8, g.bar.y + 6);
    for (let k = 1; k <= 10; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + (tx - x) * k / 10, y: y + (ty - y) * k / 10, id: 7 }] }); await sleep(35); }
    await sleep(200); const mid = await p.evalJs(`({ menu: !document.getElementById("whenBg").hidden, focus: document.activeElement && document.activeElement.id, blurs: window.__blurs })`);
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(600);
    const end = await p.evalJs(`(async () => { const up = !document.getElementById("askSheet").hidden, t = document.getElementById("askTitle").textContent; if (up) { document.getElementById("askNo").click(); await __wait(400); } const r = { asked: up ? t : "", menu: !document.getElementById("whenBg").hidden, blurs: window.__blurs };
      window.__kbOn = false; visualViewport.dispatchEvent(new Event("resize")); if (document.activeElement) document.activeElement.blur(); await __wait(300); return r; })()`);
    return { newest: last.text, up: g.up, rows: g.rows, crossed: ty >= g.bar.y && ty <= g.del.y + g.del.h - 2, mid, end };
  };
  await own("r5a", async () => { r5.page = await slide(false); r5.sheet = await slide(true); return true; });
  out.r5 = r5;
  // found on the iOS 27.2 simulator after round 5: while a field has the focus (the keyboard up), iOS keeps a held finger's lift from the page until
  // the next touch, then sends it in the same event as the new finger's start (that finger in e.touches); a preventDefault on it took the new tap's
  // click, so the first tap on Copy or Delete did nothing. Here two fingers stand in (the held one lifted while a new one is down): the held finger's
  // late lift is not prevented, the hold's own lift alone still is, and so is a late lift after the menu went (Escape) while the finger was down
  const s6 = {};
  await own("s6a", async () => {
    await p.evalJs(`__chat()`);
    await p.evalJs(`(() => { window.__ends = []; if (!window.__endsOn) { window.__endsOn = true; window.addEventListener("touchend", (e) => { __ends.push({ n: e.touches.length, prevented: e.defaultPrevented }); }); } return true; })()`);
    const bs = await p.evalJs(`__bubbles()`), plain = find(bs, /Felt my/); const ax = plain.box.x + 30, ay = plain.box.y + plain.box.h / 2;
    const A = { x: ax, y: ay, id: 11 };
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [A] }); await sleep(700);
    const up = await p.evalJs(`__menu().up`), row = await p.evalJs(`__box([...document.querySelectorAll("#whenPop .wopt")].find((b) => b.textContent.trim() === "Copy"))`);
    const B = { x: row.x + row.w / 2, y: row.y + row.h / 2, id: 12 };
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [A, B] }); await sleep(40);
    await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [B] }); await sleep(40);   // A alone released, B still down (Chrome sends one event per changed point)
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(500);
    s6.late = { up, ends: await p.evalJs(`__ends`) }; await closeMenu();
    await p.evalJs(`(() => { window.__ends = []; return true; })()`);
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [A] }); await sleep(700);
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(300);
    s6.own = { up: await p.evalJs(`__menu().up`), ends: await p.evalJs(`__ends`) }; await closeMenu();
    await p.evalJs(`(() => { window.__ends = []; return true; })()`);
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [A] }); await sleep(700);
    await p.evalJs(`(async () => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await __wait(300); return true; })()`);
    const gone = !(await p.evalJs(`__menu().up`));
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [A, { x: 200, y: 300, id: 13 }] }); await sleep(40);
    await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 200, y: 300, id: 13 }] }); await sleep(40);
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(400);
    s6.gone = { closed: gone, ends: await p.evalJs(`__ends`) }; await closeMenu(); return true; });
  out.s6 = s6;
  // check round 6: R6-1 a phone turned sideways (874 x 402) with the keys up (200 points): her note with a link held on his page, a 4-row menu with
  // less room above the keys than it needs stays in what shows (it scrolls there) instead of running above the screen, Open Link out of reach
  const r6 = {};
  await own("r6a", async () => {
    await p.send("Emulation.setDeviceMetricsOverride", { width: 874, height: 402, deviceScaleFactor: 2, mobile: true }); await sleep(500);
    await p.evalJs(`__chat()`);
    await p.evalJs(`(async () => { if (!window.__kb) { window.__kb = 336; const d = Object.getOwnPropertyDescriptor(VisualViewport.prototype, "height"); Object.defineProperty(VisualViewport.prototype, "height", { configurable: true, get() { return d.get.call(this) - (window.__kbOn ? window.__kb : 0); } }); }
      window.__kb = 200; document.getElementById("pcText").focus(); window.__kbOn = true; visualViewport.dispatchEvent(new Event("resize")); await __wait(900); return true; })()`);
    const bs = await p.evalJs(`__bubbles()`), link = find(bs, /youtu/); const m = await hold(link);
    r6.side = await p.evalJs(`(() => { const pop = document.getElementById("whenPop"), pb = pop.getBoundingClientRect(), keysTop = Math.round(visualViewport.offsetTop + visualViewport.height);
      return { up: !document.getElementById("whenBg").hidden, keysTop, long: pop.classList.contains("long"), pop: [Math.round(pb.top), Math.round(pb.bottom)], focus: document.activeElement && document.activeElement.id,
        rows: [...pop.querySelectorAll(".wopt")].map((b) => { const r = b.getBoundingClientRect(), el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return [b.textContent.trim(), Math.round(r.top), Math.round(r.bottom), !!(el && el.closest && el.closest(".wopt") === b)]; }) }; })()`);
    r6.opened = m.up; await closeMenu();
    await p.evalJs(`(async () => { window.__kbOn = false; window.__kb = 336; if (document.activeElement) document.activeElement.blur(); visualViewport.dispatchEvent(new Event("resize")); await __wait(300); return true; })()`);
    await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 874, deviceScaleFactor: 2, mobile: true }); await sleep(400); return true; });
  out.r6 = r6;
  // check round 7: R7-2 with the keys up (stood in), the hold's menu gone while its finger is still down (Escape here; a turn of the phone or the note
  // sheet's sync redraw on an iPhone), then that finger's late lift with a new finger down (as iOS sends it): neither the message's own tap rule nor the
  // link's takes it for a tap (not prevented, no link menu); R7-1 sideways with the keys up, the capped menu scrolls under a finger to Delete and the
  // next capped menu opens at its top
  const r7 = {};
  await own("r7b", async () => {
    await p.send("Emulation.setDeviceMetricsOverride", { width: 874, height: 402, deviceScaleFactor: 2, mobile: true }); await sleep(500);
    await p.evalJs(`__chat()`);
    await p.evalJs(`(async () => { window.__kb = 200; document.getElementById("pcText").focus(); window.__kbOn = true; visualViewport.dispatchEvent(new Event("resize")); await __wait(900); return true; })()`);
    const open = async () => { const bs = await p.evalJs(`__bubbles()`), link = find(bs, /youtu/); await hold(link); return p.evalJs(`(() => { const pop = document.getElementById("whenPop"); return { up: !document.getElementById("whenBg").hidden, long: pop.classList.contains("long"), scroll: Math.round(pop.scrollTop), room: Math.round(pop.clientHeight), all: Math.round(pop.scrollHeight), pan: getComputedStyle(pop).touchAction }; })()`); };
    const first = await open();
    const pb = await p.evalJs(`__box(document.getElementById("whenPop"))`), x = pb.x + pb.w / 2, y0 = pb.y + pb.h - 20;
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: y0, id: 31 }] });
    for (let k = 1; k <= 12; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y0 - k * 10, id: 31 }] }); await sleep(30); }
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(500);
    const scrolled = await p.evalJs(`(() => { const pop = document.getElementById("whenPop"), d = [...pop.querySelectorAll(".wopt")].find((b) => b.textContent.trim() === "Delete"), r = d.getBoundingClientRect(), el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { up: !document.getElementById("whenBg").hidden, scroll: Math.round(pop.scrollTop), del: !!(el && el.closest && el.closest(".wopt") === d) }; })()`);
    await closeMenu(); const again = await open(); await closeMenu();
    r7.side = { first, scrolled, again };
    await p.evalJs(`(async () => { window.__kbOn = false; window.__kb = 336; if (document.activeElement) document.activeElement.blur(); visualViewport.dispatchEvent(new Event("resize")); await __wait(300); return true; })()`);
    await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 874, deviceScaleFactor: 2, mobile: true }); await sleep(400); return true; });
  await own("r7a", async () => {
    await p.evalJs(`__chat()`);
    await p.evalJs(`(async () => { if (!window.__kb) { window.__kb = 336; const d = Object.getOwnPropertyDescriptor(VisualViewport.prototype, "height"); Object.defineProperty(VisualViewport.prototype, "height", { configurable: true, get() { return d.get.call(this) - (window.__kbOn ? window.__kb : 0); } }); }
      window.__kb = 336; document.getElementById("pcText").focus(); window.__kbOn = true; visualViewport.dispatchEvent(new Event("resize")); await __wait(900);
      if (!window.__endsOn) { window.__endsOn = true; window.addEventListener("touchend", (e) => { __ends.push({ n: e.touches.length, prevented: e.defaultPrevented }); }); } return true; })()`);
    const late = async (pick) => {
      await p.evalJs(`(() => { window.__ends = []; return true; })()`);
      const bs = await p.evalJs(`__bubbles()`), b = find(bs, /youtu/); const ax = pick === "link" ? await p.evalJs(`(() => { const a = [...document.querySelectorAll("#postThread a.th-link")][0], r = a.getBoundingClientRect(); return [r.left + 20, r.top + r.height / 2]; })()`) : [b.box.x + 24, b.box.y + 14];
      const A = { x: ax[0], y: ax[1], id: 21 }, B = { x: 390, y: 160, id: 22 };
      await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [A] }); await sleep(700);
      const up = await p.evalJs(`__menu().up`);
      await p.evalJs(`(async () => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await __wait(300); return true; })()`);
      const gone = !(await p.evalJs(`__menu().up`));
      await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [A, B] }); await sleep(40);
      await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(400);   // A lifts first, with B still in e.touches (as iOS sends a held finger's late lift), then B
      const after = { ends: await p.evalJs(`__ends.slice()`), menu: await p.evalJs(`__menu()`) }; await closeMenu();
      return { up, gone, first: after.ends[0] || null, menu: after.menu.up, title: after.menu.title, focus: await p.evalJs(`document.activeElement && document.activeElement.id`) };
    };
    r7.words = await late("words"); r7.link = await late("link");
    await p.evalJs(`(async () => { window.__kbOn = false; if (document.activeElement) document.activeElement.blur(); visualViewport.dispatchEvent(new Event("resize")); await __wait(300); return true; })()`); return true; });
  out.r7 = r7;
  return out;
}, { width: 402, height: 874, scale: 2 });
