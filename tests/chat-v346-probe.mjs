// Run by chat-v346.test.js in its own process. v346 (the owner's plan of 5 Dec 2026: notes are a chat): the note sheet's chat in headless Chrome
// (chrome-page.js: the real page, its CSS and app code, made-up people) on a 402-point phone, fingers and keys as CDP's own touch and key events:
// the exercise's name in the head and the title it becomes once the chat scrolls past it (psCompact), the top-right button to the conversation's
// page (chatToPage), the send arrow (a tap sends with the keyboard kept; round 11 G1: a pull begun on it sends nothing), and the name's focus ring
// (the keyboard's only; round 12 H3: a Tab anywhere gives it back).
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  const finger = async (pts) => {
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pts[0][0], y: pts[0][1], id: 1 }] });
    for (const [x, y] of pts.slice(1)) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y, id: 1 }] }); await sleep(16); }
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(400);
  };
  const key = async (k, code, vk, mod = 0) => { await p.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: k, code, windowsVirtualKeyCode: vk, modifiers: mod }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk, modifiers: mod }); await sleep(120); };
  // a made-up client's workout: a superset, 1a holding her note and his answer (a chat), 1b nothing; the sheet opened on it (his app, or hers)
  await p.evalJs(`window.__chat = async ({ client = false, many = 1, long = false } = {}) => { const i = __i;
    if (i.fns.closePosts) i.fns.closePosts(); await __wait(50);
    const at = (k) => new Date(Date.now() - (90 - k) * 60000).toISOString();
    const posts = Array.from({ length: many }, (_, k) => ({ id: "herpost" + String(k).padStart(4, "0"), at: at(k), by: "client", text: k ? "Set " + (k + 1) + " felt heavy on the way up, should I drop the weight a little next time?" : "Felt my lower back round. Can you check?" }));
    const name = long ? "Single-Arm Dumbbell Romanian Deadlift to Overhead Press with a Pause" : "Back Squat";
    __seed({ client, rows: [{ id: "a", label: "1a", name, posts, answers: [{ id: "ans0000001", text: "Brace first.", at: at(80) }] }, { id: "b", label: "1b", name: "Plank" }] }); await __wait(150);
    const t = i.maps.trainings.get("t1"); i.fns.openPosts(t, { rows: t.rows }); await __wait(450); await __cardHome(); return !document.getElementById("postSheet").hidden; };
  window.__ps = () => { const s = __i.fns.postSheetNow ? __i.fns.postSheetNow() : null; return s ? { rid: s.rid, chat: !!s.chat } : null; };
  true`);
  // the head and the title (a long name, a chat long enough to scroll): opened at its newest, then scrolled back to the top
  await own("compact", async () => {
    await p.evalJs(`__chat({ many: 12, long: true })`);
    const LOOK = `(() => { const body = document.getElementById("psBody"), hd = document.querySelector("#postSheet .ps-head"), ct = document.getElementById("psCTitle"), h3 = document.getElementById("psTitle");
      if (!hd || !ct) return { noTitle: true };   /* (before v346: no title for the name) */
      const pick = body.querySelector(".ps-card .ps-pick"), cp = ct.querySelector(".ps-pick"), cn = cp && cp.querySelector(".ps-pname"), nm = pick && pick.querySelector(".ps-pname"), lh = nm ? parseFloat(getComputedStyle(nm).lineHeight) : 0;
      return { compact: hd.classList.contains("compact"), hidden: ct.getAttribute("aria-hidden"), inert: ct.inert, ctOpacity: getComputedStyle(ct).opacity, h3Opacity: getComputedStyle(h3).opacity,
        title: cn ? { text: cn.textContent, cut: cn.scrollWidth > cn.clientWidth + 1, overflow: getComputedStyle(cn).textOverflow, wrap: getComputedStyle(cn).whiteSpace, box: __box(cn), options: [...cp.querySelectorAll("option")].map((o) => o.textContent) } : null,
        head: pick ? { name: __box(nm), lines: Math.round(nm.getBoundingClientRect().height / lh), pick: __box(pick), select: __box(pick.querySelector("select")), options: [...pick.querySelectorAll("option")].map((o) => o.textContent) } : null,
        body: __box(body), scrolled: body.scrollTop, room: body.scrollHeight - body.clientHeight }; })()`;
    const atEnd = await p.evalJs(LOOK);
    await p.evalJs(`(async () => { const b = document.getElementById("psBody"); b.scrollTop = 0; await __wait(300); return true; })()`); const atTop = await p.evalJs(LOOK);
    await p.evalJs(`(async () => { const b = document.getElementById("psBody"); b.scrollTop = b.scrollHeight; await __wait(300); return true; })()`); const back = await p.evalJs(LOOK);
    // the title's switch: Plank picked there
    const switched = await p.evalJs(`(async () => { const s = document.querySelector("#psCTitle .ps-pick select"); if (!s) return null; s.value = "b"; s.dispatchEvent(new Event("change", { bubbles: true })); await __wait(300); return __ps(); })()`);
    return { atEnd, atTop, back, switched };
  });
  // the top-right button: the sheet closes and the exercise's conversation page comes up; Back comes back to the workout (both views)
  for (const who of ["his", "her"]) await own("page_" + who, () => p.evalJs(`(async () => { await __chat({ client: ${who === "her"} });
    const go = document.getElementById("psOk"), before = { label: go.getAttribute("aria-label"), box: __box(go) };
    go.click(); await __wait(500);
    const vis = (id) => { const e = document.getElementById(id); return !!e && !e.hidden && !!e.getClientRects().length; };
    const after = { sheet: vis("postSheet"), page: vis("vPost"), workout: vis("vTraining"), name: document.getElementById("btName").textContent, thread: document.getElementById("postThread").textContent };
    if (__i.fns.goBackNow) __i.fns.goBackNow(); await __wait(600);
    return { before, after, back: { page: vis("vPost"), workout: vis("vTraining"), view: __i.get().view } }; })()`));
  // the send arrow: a tap sends and the box keeps the focus (the keyboard stays up); a pull begun on it sends nothing, the words kept (both views)
  for (const who of ["his", "her"]) await own("send_" + who, async () => {
    await p.evalJs(`__chat({ client: ${who === "her"} })`);
    const type = (w) => p.evalJs(`(async () => { const ta = document.getElementById("psChatText"); ta.focus(); ta.value = ${JSON.stringify("@@")}; ta.dispatchEvent(new Event("input")); await __wait(80); return __box(document.getElementById("psChatSend")); })()`.replace(JSON.stringify("@@"), JSON.stringify(w)));
    const state = () => p.evalJs(`(() => { const r = __i.maps.trainings.get("t1").rows[0]; return { posts: (r.posts || []).map((x) => x.text), answers: (r.answers || []).map((x) => x.text), box: document.getElementById("psChatText").value, focus: document.activeElement && document.activeElement.id, sheet: !document.getElementById("postSheet").hidden, draft: __i.fns.chatDraft ? __i.fns.chatDraft("t1/a") : null }; })()`);
    if (!(await p.evalJs(`!!document.getElementById("psChatText") && !!document.getElementById("psChatSend")`))) return { noBar: true };   /* (before v346: no send bar) */
    const b = await type("Will do, thanks!"), x = b.x + b.w / 2, y = b.y + b.h / 2;
    await finger([[x, y], [x + 1, y + 2]]); const tap = await state();
    await type("Second thought");
    await finger([[x, y], [x, y + 10], [x, y + 20], [x, y + 30], [x, y + 40]]); const pull = await state();
    return { tap, pull };
  });
  // the exercise's name: a finger that lands on it and scrolls the chat (no focus) marks it; a Tab anywhere, then the keyboard's way back to it, shows its ring;
  // focused as WebKit focuses a tapped pop-up (focus-visible), it shows none
  await own("ring", async () => {
    await p.evalJs(`__chat()`);
    const RING = `(() => { const pk = document.querySelector("#psBody .ps-card .ps-pick"), s = pk && pk.querySelector("select"); return pk ? { tapped: pk.classList.contains("tapped"), focused: document.activeElement === s, visible: !!s && s.matches(":focus-visible"), outline: getComputedStyle(pk).outlineStyle, box: __box(pk) } : null; })()`;
    const r0 = await p.evalJs(RING); if (!r0) return { noPick: true };
    const x = r0.box.x + r0.box.w / 2, y = r0.box.y + r0.box.h / 2;
    await finger([[x, y], [x, y - 24], [x, y - 48], [x, y - 72], [x, y - 96]]); const touched = await p.evalJs(RING);
    let tabbed = null; for (let k = 0; k < 10; k++) { await key("Tab", "Tab", 9); const r = await p.evalJs(RING); if (r && r.focused) { tabbed = { ...r, tabs: k + 1 }; break; } }
    await p.evalJs(`(() => { if (document.activeElement) document.activeElement.blur(); return true; })()`);
    const r1 = await p.evalJs(RING), x1 = r1.box.x + r1.box.w / 2, y1 = r1.box.y + r1.box.h / 2;
    await finger([[x1, y1], [x1, y1 - 24], [x1, y1 - 48]]);
    const webkit = await p.evalJs(`(() => { const pk = document.querySelector("#psBody .ps-card .ps-pick"); pk.querySelector("select").focus({ focusVisible: true }); return true; })()`) && await p.evalJs(RING);
    return { touched, tabbed, webkit };
  });
  // the +: which file picker it opens (on an iPhone a picker for pictures and videos, several, with no camera forced, is iOS's own menu: Photo Library,
  // Take Photo or Video, Choose File); the picked video waits in the box as a chip (its picture, its length, its \u2715); the gym's + takes pictures too. The phone's reading
  // of a video (its length and size) is stood in for (videos.js's videoHooks.probe, 9 s); a picture is read for real.
  await own("plus", () => p.evalJs(`(async () => { const i = __i, f = i.fns, vm = await import("/app/videos.js");
    const lib = document.getElementById("chatLib"); if (!lib || !document.getElementById("psPlus")) return { noPlus: true };
    let opened = null; lib.click = () => { opened = { accept: lib.accept, multiple: lib.multiple, capture: lib.getAttribute("capture"), type: lib.type }; };   /* the picker itself is the phone's */
    const pick = async (files) => { const dt = new DataTransfer(); for (const fl of files) dt.items.add(fl); lib.files = dt.files; lib.dispatchEvent(new Event("change", { bubbles: true })); await __wait(700); };
    const chip = () => { const c = document.getElementById("psChip"); return { shown: !c.hidden, items: [...c.querySelectorAll(".pc-vid")].map((v) => { const m = v.querySelector("video, img"), x = v.querySelector(".pc-vx"); return { media: m ? m.tagName.toLowerCase() : null, src: m ? /^blob:/.test(m.getAttribute("src") || "") : false, len: (v.querySelector(".vlen") || {}).textContent || "", x: x ? x.getAttribute("aria-label") : null, box: __box(v) }; }) }; };
    const out = {};
    vm.videoHooks.probe = async () => ({ secs: 9, w: 1080, h: 1920 });
    try {
      await __chat(); const plus = document.getElementById("psPlus"); out.label = plus.getAttribute("aria-label"); plus.click(); await __wait(100); out.opened = opened;
      await pick([new File([new Uint8Array(64)], "IMG_1.MOV", { type: "video/quicktime" })]); out.video = chip();
      const x = document.querySelector("#psChip .pc-vx"); if (x) x.click(); await __wait(300); out.removed = { ...chip(), waiting: f.chatVids ? f.chatVids().has("t1/a") : null };
      /* her gym's chat (his answer there makes it a chat): the + for pictures too; a real picture */
      f.closePosts(); await __wait(100); __seed({ client: true, view: "client" }); await __wait(200);
      const g = f.gymOf ? f.gymOf("c1") : null;
      if (g) { g.rows[0].answers = [{ id: "gymans00001", text: "Show me the racks.", at: new Date(Date.now() - 600000).toISOString() }]; if (!i.maps.trainings.has(g.id)) i.maps.trainings.set(g.id, g);
        f.openPosts(i.maps.trainings.get(g.id), { rows: g.rows }); await __wait(500); await __cardHome(); opened = null;
        out.gymLabel = plus.getAttribute("aria-label"); plus.click(); await __wait(100); out.gymOpened = opened;
        const cv = document.createElement("canvas"); cv.width = 1200; cv.height = 900; cv.getContext("2d").fillRect(0, 0, 1200, 900);
        const png = await new Promise((r) => cv.toBlob(r, "image/png")); vm.videoHooks.probe = null;
        await pick([new File([png], "IMG_2.PNG", { type: "image/png" })]); out.picture = chip(); f.closePosts(); }
    } finally { vm.videoHooks.probe = null; delete lib.click; }
    return out; })()`));
  return out;
});
