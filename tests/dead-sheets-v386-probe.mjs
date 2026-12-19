// v386: two sheets that could come up over the whole page with no state behind them, so that nothing closed them (a screen that takes no touch).
// The real page in headless Chrome (chrome-page.js), run by dead-sheets-v386.test.js in a process of its own; made-up people only. argv[2]:
//   posts-coach | posts-client   a workout of two exercises on screen, the caret in a set's box of the first (so a sync's redraw of the cards
//                                waits, renderTraining's own rule); the workout arrives without its second exercise (deleted on another device)
//                                and the page's redraw runs, as every sync ends; the second exercise's card is still on screen; its note button
//                                is tapped. Then every way out of the note sheet, and a real tap on Back.
//   picker                       the day picker opened for something already gone (its `ok` says no at its first drawing): a client deleted on
//                                his other device while her row was still listed under Use for a client.
import { runScene } from "./chrome-page.js";
const SCENE = process.argv[2] || "posts-coach", sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`);
  const state = () => ev(`const up = [...document.querySelectorAll(".sheet-bg")].filter((el) => !el.hidden && el.getClientRects().length).map((el) => el.id), mid = document.elementFromPoint(200, 420);
    return { sheets: up, inert: [...document.body.children].filter((el) => el.inert).map((el) => el.id || el.tagName), held: fns.heldNow(), asking: i.get().asking, under: mid ? (mid.closest(".sheet-bg") || {}).id || "page" : null, marks: ["ib-up", "ps-up", "nc-up"].filter((c) => document.body.classList.contains(c)) };`);
  const out = { scene: SCENE };
  await p.evalJs(`(() => { window.__errs = []; window.addEventListener("error", (e) => window.__errs.push(String(e.message).slice(0, 160))); return true; })()`);
  if (SCENE === "picker") {
    await ev(`__seed({ view: "client" }); await __wait(300); return true;`);
    out.threw = await ev(`try { fns.openDatePicker({ clientId: "c1", title: "Reschedule", ok: () => false, onPick: () => {} }); return null; } catch (e) { return String(e.message); }`);
    await sleep(300); out.after = await state(); out.errors = await p.evalJs("window.__errs");
    out.opens = await ev(`fns.openDatePicker({ clientId: "c1", title: "Reschedule", ok: () => true, onPick: () => {} }); await __wait(400); const up = !$("datePick").hidden; $("dpCancel").click(); await __wait(450); return { up, closed: $("datePick").hidden };`);   // and one that may open still opens, and Cancel closes it
    return out;
  }
  const client = SCENE === "posts-client";
  await ev(`__seed({ client: ${client}, view: "training", rows: [{ id: "a", label: "1", name: "Bench press", sets: 3 }, { id: "b", label: "2", name: "Back squat", sets: 3 }] }); await __wait(400); return true;`);
  await ev(`for (const h of document.querySelectorAll("#rows .block")) { const b = h.querySelector(".add-note"); if (b && !b.getClientRects().length) { const head = h.querySelector(".bhead, .block-head, header, button"); if (head) head.click(); } } await __wait(300); return true;`);
  out.caret = await ev(`const inp = [...document.querySelectorAll("#rows input, #rows textarea")].find((x) => x.getClientRects().length && !x.readOnly); if (!inp) return false; inp.focus(); return document.activeElement === inp;`);
  out.stale = await ev(`const t = maps.trainings.get("t1"); maps.trainings.set("t1", { ...t, rows: t.rows.filter((r) => r.id !== "b") }); fns.render(); await __wait(200);
    return { rowsNow: maps.trainings.get("t1").rows.map((r) => r.id), noteButtons: document.querySelectorAll("#rows .add-note").length };`);
  out.tap = await ev(`const bs = [...document.querySelectorAll("#rows .add-note")], b = bs[bs.length - 1]; if (!b) return { none: true }; b.click(); await __wait(400); return { ps: fns.psState() };`);
  out.after = await state();
  const bk = await ev(`const r = $("back").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
  await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: bk.x, y: bk.y, id: 1 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(700);
  out.backTap = { view: await ev(`return i.get().view.name;`) };
  // the sheet still opens for an exercise that is there, and its cross closes it
  out.opens = await ev(`i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); const b = document.querySelector("#rows .add-note"); if (!b) return { none: true }; b.click(); await __wait(450); const up = !$("postSheet").hidden, mark = document.body.classList.contains("ps-up"); $("psX").click(); await __wait(450); return { up, mark, closed: $("postSheet").hidden, markAfter: document.body.classList.contains("ps-up") };`);
  out.errors = await p.evalJs("window.__errs");
  return out;
}, { width: 402, height: 874, scale: 2 });
