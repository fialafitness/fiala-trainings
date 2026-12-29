// Run by look-v340.test.js in its own process. v340 (the owner's picks of 4 Dec 2026, after the pictures Select-exercises.jpg and
// Select-words-then-button.jpg: "if no exercise is selected ... instead of the second button just text select exercises to skip / The moment exercise
// is selected button shows"): the Skip sheet of a superset not begun, laid out by headless Chrome (chrome-page.js: the real page, its CSS and app
// code, a made-up client, her look) on a 402-point phone: the words with nothing ticked, then the button once one is ticked.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => p.evalJs(`(async () => { const vis = (e) => !!e && !!e.getClientRects().length;
  __seed({ client: true, rows: [{ id: "a", label: "1a", name: "Walking lunge", sets: 3 }, { id: "b", label: "1b", name: "Step-up", sets: 3 }, { id: "c", label: "2", name: "Plank", sets: 3 }] }); await __wait(300);
  const blk = document.querySelector('#rows .block[data-key="1"]'), skip = blk && [...blk.querySelectorAll("button")].find((b) => vis(b) && /^Skip/.test(b.textContent.trim()));
  if (!skip) return { skip: null }; const out = { skip: skip.textContent.trim() }; skip.click(); await __wait(500);
  const sh = document.getElementById("earlySheet"); if (!sh || sh.hidden) return { ...out, sheet: false }; await __cardHome();
  const snap = () => [...sh.querySelectorAll("#esHint, .sheet > button, .ask-actions button")].filter(vis).map((e) => ({ id: e.id, text: e.textContent.trim(), box: __box(e), font: getComputedStyle(e).fontSize }));
  out.sheet = true; out.title = (document.getElementById("esTitle") || {}).textContent || null; out.none = snap();
  await __wait(400); const tick = sh.querySelector('#esList button[data-id="a"]'); if (tick) tick.click(); await __wait(300); out.one = snap();
  return out; })()`));
