// v409: the real page in headless Chrome, made-up people: the four pages that end with Done in the bar, and a private note's own tick beside them.
// SHOTS=<folder> also keeps a picture of each.
import fs from "node:fs";
import { runScene } from "./chrome-page.js";
const width = Number(process.argv[2] || 402), dark = process.argv[3] === "dark", dir = process.env.SHOTS;
await runScene(async (p) => {
  const out = {}, snap = async (n) => { if (!dir) return; const r = await p.send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(`${dir}/${n}-${width}${dark ? "-dark" : ""}.png`, Buffer.from(r.result.data, "base64")); };
  await p.evalJs(`window.__look = (id) => { const b = document.getElementById(id), s = getComputedStyle(b), v = b.querySelector("svg"), r = b.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), st = document.getElementById("status").getBoundingClientRect(), bk = document.getElementById("back").getBoundingClientRect();
    return { box: __box(b), right: +(innerWidth - r.right).toFixed(1), round: s.borderRadius, purple: s.backgroundColor === __color("var(--brand-fill)"), ink: s.color, words: b.textContent.trim(), name: b.getAttribute("aria-label"), tick: !!v && v.getBoundingClientRect().width, onTop: b.contains(t), clear: (!st.width || st.right <= r.left) && (!bk.width || bk.right <= r.left), wide: document.documentElement.scrollWidth <= innerWidth }; };
    window.__menu = async (id, word) => { document.getElementById(id).click(); await __wait(300); [...document.querySelectorAll("#whenPop .wopt")].find((b) => b.textContent.trim() === word).click(); await __wait(400); };
    window.__done = async () => { const b = document.getElementById("navDone"), r = b.getBoundingClientRect(); document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 })); await __wait(400); return b.hidden; }; 1`);
  const step = async (n, setup) => { await p.evalJs(`(async () => { ${setup}; return 1; })()`); out[n] = await p.evalJs(`__look("navDone")`); await snap(n); out[n].ends = await p.evalJs("__done()"); };
  const rows = JSON.stringify([["a", "1", "Back squat"], ["b", "2a", "Romanian deadlift"], ["c", "2b", "Walking lunge"], ["d", "3", "Leg press"]].map(([id, label, name]) => ({ id, label, name, sets: 4 })));
  const T = "00000000-0000-4000-8000-0000000000f1";
  await step("workout", `__seed({ rows: ${rows}, c: { name: "Alex Moreno" }, t: { title: "Legs" } }); await __wait(200); await __menu("tMore", "Reorder")`);
  await step("client-view", `__seed({ rows: ${rows}, c: { name: "Alex Moreno" }, t: { title: "Legs" } }); __i.fns.setPreview(true); __i.fns.render(); await __wait(200); await __menu("tMore", "Reorder")`);
  await step("clients", `__seed({ view: "clients" }); ["Alex Moreno", "Jordan Lee", "Sam Rivera"].forEach((name, k) => __i.maps.clients.set("c" + (k + 1), { id: "c" + (k + 1), name, unit: "lb", sort: k, createdAt: "2026-11-01T10:00:00.000Z", notes: { log: [] } })); __i.fns.render(); await __wait(200); await __menu("barMore", "Reorder")`);
  await step("templates", `__seed({ view: "clients" }); __i.maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", sort: -1, folders: ["Rehab", "Summer block"].map((name, k) => ({ id: "f" + k, name, parent: null, kind: "folder", sort: k })) }); __i.fns.go({ name: "client", id: "${T}" }); await __wait(400); await __menu("tMore", "Reorder")`);
  await step("exercise", `__seed({ view: "clients" }); __i.fns.showExercise("Back squat", "backsquat"); await __wait(400)`);
  await p.evalJs(`(async () => { __seed({ view: "client", c: { name: "Alex Moreno" } }); await __wait(200); document.querySelector("#tabbar [data-tab=notes]").click(); await __wait(300); for (const id of ["tileNotes", "coachOwn", "addBtn"]) { document.getElementById(id).click(); await __wait(400); } return 1; })()`);
  out.note = await p.evalJs(`__look("noteSave")`); await snap("note");
  return out;
}, { width, dark });
