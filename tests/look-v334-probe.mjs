// Run by look-v334.test.js in its own process: Finish early on a giant set (v334) laid out by headless Chrome (chrome-page.js: the real page, its
// CSS and app code, a made-up client two rounds in): the sheet's two buttons one size before and after a tick (nothing moves at the swap), its
// list of exercises, then the card going on with the two stopped exercises greyed.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => p.evalJs(`(async () => { const two = (w) => ({ weights: [w, w], repsDone: ["10", "10"], setsDone: 2 });
  __seed({ client: true, rows: [{ id: "sq", label: "1", name: "Back Squat", sets: 4, weights: ["135", "155", "155", "155"], repsDone: ["8", "8", "8", "8"], setsDone: 4, done: true },
    { id: "g1", label: "2a", name: "Romanian deadlift", sets: 3, ...two("95") }, { id: "g2", label: "2b", name: "Walking Lunge", sets: 3, ...two("30") }, { id: "g3", label: "2c", name: "Step-up", sets: 3, ...two("25") }, { id: "g4", label: "2d", name: "Plank", sets: 3, reps: "45 sec", weights: ["", ""], repsDone: ["45", "45"], setsDone: 2 }] }); await __wait(300);
  const card = () => document.querySelector('#rows .block[data-key="2"]'), fe = card() && [...card().querySelectorAll(".finish-early")].find((b) => !b.classList.contains("undo-set") && b.getClientRects().length);
  if (!fe) return { opened: false }; fe.click(); await __wait(500);
  const bg = document.getElementById("earlySheet"); if (bg.hidden) return { opened: false }; await __cardHome();
  const btns = () => [...bg.querySelectorAll(".btn, .pv-x")].filter((b) => b.getClientRects().length).map((b) => ({ id: b.id, text: b.textContent.trim(), box: __box(b) }));
  const before = btns(), list = [...bg.querySelectorAll(".es-list li")].map((li) => li.textContent.replace(/\\s+/g, " ").trim());
  const tick = (id) => { const b = bg.querySelector('.es-list button[data-id="' + id + '"]'); if (b) b.click(); return !!b; };
  await __wait(400); tick("g1"); await __wait(200); const after = btns(); tick("g2"); await __wait(200);
  const go = document.getElementById("esGo"); go.click(); await __wait(600);
  const rows = ["g1", "g2", "g3"].map((id) => { const r = document.querySelector('#rows .row[data-id="' + id + '"]'), kids = r ? [...r.children].filter((c) => !c.classList.contains("setlog-short") && c.getClientRects().length) : [];
    return { id, out: !!r && r.classList.contains("out-early"), opacity: kids.map((c) => getComputedStyle(c).opacity) }; });
  return { opened: true, before, after, list, rows }; })()`));
