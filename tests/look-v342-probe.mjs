// Run by look-v342.test.js in its own process. v342 (the detail check of 4 Dec 2026, on the iOS 27.2 simulator: the opened banner's answer box kept
// 24 px as it opened, "Answer Jane" cut off at its foot until a key was typed): the box sized as it opens, laid out by headless Chrome
// (chrome-page.js: the real page, its CSS and app code, made-up people) on a 402-point phone. The banner is opened by a real tap.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 600) }; } };
  const open = async (draft) => {
    await p.evalJs(`(async () => { const i = window.__i, f = i.fns; __seed({ view: "clients", rows: [{ id: "r1", label: "1", name: "Back squat" }] }); i.set({ syncedOnce: true }); f.render(); await __wait(300);
      f.bnNews(); const r = i.maps.trainings.get("t1").rows[0]; r.posts = [{ id: "pz" + Date.now(), at: new Date(Date.now() - 2000).toISOString(), by: "client", text: "Is this deep enough?" }];
      ${draft ? `if (f.chatKeep) f.chatKeep("t1/r1", ${JSON.stringify(draft)});` : ""} f.bnNews(); await __wait(900); return true; })()`);
    const pt = await p.evalJs(`(() => { const b = document.getElementById("msgBanner"); if (b.hidden) return null; const r = b.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + 24) }; })()`);
    if (!pt) return { banner: false };
    for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await p.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: type === "mouseMoved" ? 0 : 1 }); await sleep(450);
    return p.evalJs(`(() => { const ta = document.getElementById("mbText"), st = window.__i.fns.bnState(); return { open: st.open, placeholder: ta.placeholder, value: ta.value, h: ta.clientHeight, need: ta.scrollHeight, lines: Math.round(ta.scrollHeight / (parseFloat(getComputedStyle(ta).lineHeight) || 20)) }; })()`);
  };
  await own("empty", () => open(""));
  await p.evalJs(`(async () => { document.getElementById("mbClose").click(); await __wait(500); return true; })()`);
  await own("draft", () => open("Keep your chest up\nand go a little lower"));
  return out;
});
