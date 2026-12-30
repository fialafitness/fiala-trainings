// Run by names-shown.test.js in its own process, once for his view and once for the clients' app (the argument: coach or client): every page, card and menu of
// page-tour.js opened in the real page in headless Chrome (chrome-page.js, a 402-point phone, made-up people), and what shows on each. A page that did not come
// up on a busy Mac is opened again with longer waits before it counts as missing. The exercises' names, as the workouts keep them, are read again at the end;
// last, in his view, a name and the line under it are typed into an exercise's page with real keys, and each box is left.
import { runScene } from "./chrome-page.js"; import { SEED, PAGES, KEPT, OWN, open, LOOK } from "./page-tour.js";
const who = process.argv[2] === "client" ? "client" : "coach";
await runScene(async (p) => {
  await p.evalJs(`(async () => { ${SEED(who === "client")} return true; })()`);
  const has = (r, s) => [r.page, ...r.texts.map(([, t]) => t)].some((t) => t.toLowerCase().includes(s.toLowerCase())), pages = {};
  for (const pg of PAGES.filter((x) => x.who.includes(who))) for (const slow of [1, 2, 5]) {
    await p.evalJs(`window.__tour.slow = ${slow}; true`); let r = null, error = null; try { await p.evalJs(open(pg)); r = await p.evalJs(LOOK); } catch (e) { error = String((e && e.message) || e).replace(/.*Error: /, "").slice(0, 200); }
    const up = !!r && has(r, pg.shows); pages[pg.name] = r ? { up, texts: r.texts, controls: r.controls, page: r.page } : { up, error, texts: [], controls: [], page: "" }; if (up) break;
  }
  const kept = await p.evalJs(`[...new Set([...window.__i.maps.trainings.values()].flatMap((t) => (t.rows || []).flatMap((r) => [r.name, ...(r.alts || [])])))].filter(Boolean).sort()`);
  let typed = null; if (who === "coach") {
    await p.evalJs(`window.__tour.slow = 1; true`); await p.evalJs(open(PAGES.find((x) => x.name === "exercise-own")));
    for (const [id, words] of [["exName", "goblet squat to box"], ["exSub", "heels up"]]) { await p.evalJs(`{ const b = document.getElementById("${id}"); b.focus(); b.select(); } true`); await p.send("Input.insertText", { text: words }); }
    typed = await p.evalJs(`(async () => { const $ = (id) => document.getElementById(id), was = $("exSub").value; $("exSub").blur(); await __wait(120); return { name: $("exName").value, typing: was, sub: $("exSub").value, hint: $("exHint").textContent }; })()`);
  }
  // sent short: each word once with the first page it stood on, and what the test asks for
  const controls = new Map(), names = new Map(), low = [...KEPT, OWN].map((n) => [n, n.toLowerCase()]); let seen = 0;
  for (const [name, r] of Object.entries(pages)) { for (const [w, t] of r.controls) { seen++; if (!controls.has(t)) controls.set(t, name + " " + w); }
    for (const [w, t] of [...r.texts, ["the page", r.page]]) for (const [n, l] of low) { let i = -1; while ((i = t.toLowerCase().indexOf(l, i + 1)) >= 0) { const as = t.slice(i, i + n.length); if (!names.has(as)) names.set(as, []); const at = names.get(as), where = name + " " + w; if (at.length < 4 && !at.includes(where)) at.push(where); } } }
  return { who, missing: Object.entries(pages).filter(([, r]) => !r.up).map(([n, r]) => n + (r.error ? ": " + r.error : "")), opened: Object.keys(pages).length, seen, controls: [...controls], names: [...names], kept, typed };
}, { dark: true });
