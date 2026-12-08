// Run by bars-v363.test.js in its own process. v363 (the owner's asks of 7 Dec 2026, with screenshots): (1) "if I scroll all the way down the name and
// the whole top line disappear": the top bar was sticky, and iOS carried it off the top with the page while a finger pulled past the page's end (the
// rubber band; measured on the iOS 27.2 simulator, every page); it is pinned to the screen now (fixed), the page starting where it did (body's padding).
// Chrome has no rubber band, so this measures the pin and the page's place. (2) "in the view from workout the top line is not transparent like in every
// other card like that": the note sheet's bar and its With | Only you switch lie over the chat as the preview's bar does (.ps-top: absolute, a veil
// from nothing at rest to whole by 10 points of scroll), the chat starting where it did under them.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  await own("bar", async () => p.evalJs(`(async () => {
    __seed({ view: "client" }); await __wait(200);
    const h = document.querySelector("header"), m = document.querySelector("main"); window.scrollTo(0, 0); await __wait(50);
    const at0 = { pos: getComputedStyle(h).position, top: Math.round(h.getBoundingClientRect().top), bottom: Math.round(h.getBoundingClientRect().bottom), main: Math.round(m.getBoundingClientRect().top) };
    document.querySelector("main").style.minHeight = "3000px"; window.scrollTo(0, 1e6); await __wait(50);
    const end = { y: Math.round(scrollY), top: Math.round(h.getBoundingClientRect().top) }; document.querySelector("main").style.minHeight = ""; window.scrollTo(0, 0);
    __seed({ view: "clients" }); await __wait(200); const se = document.scrollingElement;
    return { at0, end, short: { scroll: se.scrollHeight - innerHeight } };
  })()`));
  await p.evalJs(`window.__chat = async ({ client = false, many = 12 } = {}) => { const i = __i;
    if (i.fns.closePosts) i.fns.closePosts(); await __wait(50);
    const at = (k) => new Date(Date.now() - (90 - k) * 60000).toISOString();
    const posts = Array.from({ length: many }, (_, k) => ({ id: "herpost" + String(k).padStart(4, "0"), at: at(k), by: "client", text: "Set " + (k + 1) + " felt heavy on the way up, should I drop the weight a little next time?" }));
    __seed({ client, rows: [{ id: "a", label: "1a", name: "Back squat", posts, answers: [{ id: "ans0000001", text: "Brace first.", at: at(80) }] }, { id: "b", label: "1b", name: "Plank" }] }); await __wait(150);
    const t = i.maps.trainings.get("t1"); i.fns.openPosts(t, { rows: t.rows }); await __wait(500); return !document.getElementById("postSheet").hidden; };
  window.__look = () => { const sh = document.querySelector("#postSheet .sheet"), top = document.getElementById("psTop"), body = document.getElementById("psBody"), card = body.querySelector(".ps-card"), s = sh.getBoundingClientRect();
    return { top: top ? { pos: getComputedStyle(top).position, y: Math.round(top.getBoundingClientRect().top - s.top), h: Math.round(top.getBoundingClientRect().height), on: top.style.getPropertyValue("--ps-on"), veil: getComputedStyle(top, "::before").opacity, blur: getComputedStyle(top, "::before").backdropFilter || getComputedStyle(top, "::before").webkitBackdropFilter } : null,
      bodyY: Math.round(body.getBoundingClientRect().top - s.top), card: card ? Math.round(card.getBoundingClientRect().top - s.top + body.scrollTop) : null, seg: !document.getElementById("psSeg").hidden, glass: getComputedStyle(document.getElementById("psX")).backgroundColor }; };
  true`);
  const scrollTo = (y) => p.evalJs(`(async () => { const b = document.getElementById("psBody"); b.scrollTop = ${y}; b.dispatchEvent(new Event("scroll")); await __wait(80); return __look(); })()`);
  await own("coach", async () => { await p.evalJs(`__chat()`); const opened = await p.evalJs(`__look()`); return { opened, s0: await scrollTo(0), s5: await scrollTo(5), s20: await scrollTo(20) }; });
  await own("her", async () => { await p.evalJs(`__chat({ client: true })`); return { s0: await scrollTo(0), s20: await scrollTo(20) }; });
  await own("pv", async () => p.evalJs(`(() => { const b = getComputedStyle(document.querySelector(".sheet.pv-sheet")).getPropertyValue("--disc-fill").trim(), s = getComputedStyle(document.querySelector(".sheet.post-sheet")).getPropertyValue("--disc-fill").trim(); return { pv: b, ps: s }; })()`));
  return out;
}, { width: 402, height: 874, scale: 2, dark: true });
