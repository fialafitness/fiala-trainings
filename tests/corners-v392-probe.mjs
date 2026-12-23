// v392 (the owner's report of 22 Dec 2026: buttons and tables "suddenly cjanged shakes from rounded to more squared after software update"). Run by
// corners-v392.test.js in its own process: the real page in headless Chrome (chrome-page.js, made-up people), which draws CSS's corner-shape (as Chrome
// does, and most likely his iPhone since its update; the iOS 27.2 simulator does not): every corner the October rule made a squircle, read as the page draws it.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`);
  const out = { supports: await ev(`return CSS.supports("corner-shape", "squircle");`) };
  const SEL = ["#ctxLift", ".list", ".group", ".paused-card", ".sheet", ".card-head", ".month > button", ".btn", ".pill", ".msg-pill", ".seg", "input", "textarea", ".datefield", ".numpick", ".sugg", ".list li.swipe-row > :not(.swipe-acts)"];
  const read = `const SEL = ${JSON.stringify(SEL)}, seen = {}; for (const sel of SEL) { for (const el of document.querySelectorAll(sel)) { const cs = getComputedStyle(el), v = ["corner-shape", "corner-top-left-shape", "corner-top-right-shape", "corner-bottom-right-shape", "corner-bottom-left-shape"].map((k) => cs.getPropertyValue(k) || "(none)").join(" "); (seen[sel] ||= {})[v] = ((seen[sel] || {})[v] || 0) + 1; } } return seen;`;
  await ev(`__seed({ view: "training", rows: [{ id: "a", label: "1", name: "Back squat", sets: 4 }, { id: "b", label: "2a", name: "Romanian deadlift", sets: 3 }, { id: "c", label: "2b", name: "Walking lunge", sets: 3 }] }); await __wait(600); return true;`);
  out.workout = await ev(read);
  await ev(`document.querySelector("#rows .add-note").click(); await __wait(500); return true;`);
  out.noteSheet = await ev(read);
  await ev(`fns.closePosts(); await __wait(400); __seed({ view: "client" }); await __wait(600); return true;`);
  out.client = await ev(read);
  return out;
}, { width: 402, height: 874, scale: 2 });
