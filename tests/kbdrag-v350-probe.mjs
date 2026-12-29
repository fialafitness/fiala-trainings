// Run by kbdrag-v350.test.js in its own process. v350 (the owner's pick of 5 Dec 2026: "Keep the keyboard up .. swiping down on the keyboard hides it
// just like apples"): a finger dragged down the chat into the answer bar puts the keyboard away, in the note sheet's chat too; v404: a pull of the sheet
// itself, begun on the answer box or on the conversation, as Messages' own card. In headless Chrome (chrome-page.js: the real page, its CSS and app code, a made-up client) on a 402-point phone, fingers as
// CDP's own touches. A phone's keyboard is stood in for as the app reads one: the visual viewport 336 points shorter than the window (its resize
// sent), as on an iPhone; the keyboard "goes" when the box lets go of the focus.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  const finger = async (pts, gap = 30) => {
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pts[0][0], y: pts[0][1], id: 1 }] }); const seen = [];
    for (const [x, y] of pts.slice(1)) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y, id: 1 }] }); await sleep(gap); seen.push(await p.evalJs(`({ focus: !!document.activeElement && document.activeElement.id === "psChatText", pulled: (document.querySelector("#postSheet .sheet").style.transform || "").replace(/translate3d\\(0px, (-?[\\d.]+)px, 0px\\)/, "$1") })`)); }
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(700); return seen;
  };
  // the note sheet's chat (many: how many of her notes), the box focused with the keyboard up
  const open = (many) => p.evalJs(`(async () => { const i = __i, f = i.fns; if (f.closePosts) f.closePosts(); await __wait(100);
    const at = (k) => new Date(Date.now() - (90 - k) * 60000).toISOString();
    const posts = Array.from({ length: ${many} }, (_, k) => ({ id: "herpost" + String(k).padStart(4, "0"), at: at(k), by: "client", text: "Set " + (k + 1) + " felt heavy on the way up, should I drop the weight a little next time?" }));
    __seed({ rows: [{ id: "a", label: "1", name: "Back squat", posts }] }); await __wait(200);
    if (!window.__kb) { window.__kb = 336; const d = Object.getOwnPropertyDescriptor(VisualViewport.prototype, "height"); Object.defineProperty(VisualViewport.prototype, "height", { configurable: true, get() { return d.get.call(this) - (window.__kbOn ? window.__kb : 0); } }); }
    window.__kbOn = false; visualViewport.dispatchEvent(new Event("resize")); await __wait(100);
    const t = i.maps.trainings.get("t1"); f.openPosts(t, { rows: t.rows }); await __wait(500);
    const ta = document.getElementById("psChatText"), body = document.getElementById("psBody"); if (!ta) return { noBar: true };
    ta.focus(); window.__kbOn = true; visualViewport.dispatchEvent(new Event("resize")); await __wait(800);
    const bb = __box(body); if (bb) bb.y += parseFloat(getComputedStyle(body).paddingTop) || 0;   /* v363: the chat runs on under the see-through bar (#psTop): where its words start, the body's own padding (0 before v363) */
    return { focus: document.activeElement === ta, bar: __box(document.getElementById("psChatBar")), body: bb, box: __box(ta), room: body.scrollHeight - body.clientHeight }; })()`);
  const state = () => p.evalJs(`({ focus: !!document.activeElement && document.activeElement.id === "psChatText", sheet: !document.getElementById("postSheet").hidden, pulled: document.querySelector("#postSheet .sheet").style.transform || "" })`);
  // a long chat at its newest: a finger dragged down the chat into the bar
  await own("into", async () => { const s = await open(12); if (s.noBar) return s; const x = 200, y0 = s.body.y + 80, y1 = s.bar.y + 20;
    const seen = await finger(Array.from({ length: 12 }, (_, k) => [x, y0 + (y1 - y0) * k / 11])); return { open: s, seen, after: await state() }; });
  // the same drag stopped above the bar
  await own("above", async () => { const s = await open(12); if (s.noBar) return s; const x = 200, y0 = s.body.y + 80, y1 = s.bar.y - 60;
    const seen = await finger(Array.from({ length: 8 }, (_, k) => [x, y0 + (y1 - y0) * k / 7])); return { open: s, seen, after: await state() }; });
  // a short chat: a finger on the box dragged down pulls the sheet itself (its bar moving with it), then lets go before it would close
  await own("pull", async () => { const s = await open(1); if (s.noBar) return s; const x = s.box.x + 20, y = s.box.y + s.box.h / 2;
    const seen = await finger(Array.from({ length: 9 }, (_, k) => [x, y + k * 12])); return { open: s, seen, after: await state() }; });
  // the same, brought back to where it began before the lift
  await own("home", async () => { const s = await open(1); if (s.noBar) return s; const x = s.box.x + 20, y = s.box.y + s.box.h / 2;
    const seen = await finger([0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1, 0].map((k) => [x, y + k * 12])); return { open: s, seen, after: await state() }; });
  // the same with no keyboard up
  await own("none", async () => { const s = await open(1); if (s.noBar) return s; const at = await p.evalJs(`(async () => { document.getElementById("psChatText").blur(); window.__kbOn = false; visualViewport.dispatchEvent(new Event("resize")); await __wait(800); const b = __box(document.getElementById("psChatText")); return { x: b.x + 20, y: b.y + b.h / 2 }; })()`);
    const seen = await finger(Array.from({ length: 6 }, (_, k) => [at.x, at.y + k * 8])); return { open: s, seen, after: await state() }; });
  // and one begun on the conversation, the keyboard up
  await own("words", async () => { const s = await open(1); if (s.noBar) return s; const x = 200, y = s.body.y + 60;
    const seen = await finger(Array.from({ length: 9 }, (_, k) => [x, y + k * 12])); return { open: s, seen, after: await state() }; });
  await p.evalJs(`(() => { window.__kbOn = false; visualViewport.dispatchEvent(new Event("resize")); if (__i.fns.closePosts) __i.fns.closePosts(); return true; })()`);
  return out;
});
