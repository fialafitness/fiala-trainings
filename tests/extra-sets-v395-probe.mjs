// v395 (the owner's add-set build): what only a browser shows, on the real page in headless Chrome (tests/chrome-page.js), her app with a made-up client.
// The +'s place and its glass card, both ways a label of the haptic switch; the question for typed numbers; the one bottom button; the locked Skipped page;
// Resume and the 7 days; Finished on; the Extra swipe; a superset's lines; the two colours. Prints one JSON line (extra-sets-v395.test.js reads it).
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dn = (n, w, r) => `weights: [${Array(n).fill('"' + w + '"').join(",")}], repsDone: [${Array(n).fill('"' + r + '"').join(",")}]`;
const row = (id, label, sets, sd, w, extra = "") => `{ id: "${id}", label: "${label}", name: "Squat ${id}", sets: ${sets}, reps: "8", setsDone: ${sd}, done: ${sd >= sets}${sd ? ", " + dn(sd, w, 8) : ""}${extra} }`;
await runScene(async (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i; ${s} })()`);
  const seed = (rows, t = "{}", client = true) => ev(`__seed({ client: ${client}, rows: ${rows}, t: ${t} }); i.set({ setsReady: true, renderedTraining: null }); fns.render(); await __wait(700); window.scrollTo(0, 0); return true;`);
  const out = {};
  // the +'s place: his last planned set (3 of 3), not before
  out.plusAt = {};
  for (const [k, sd] of [["set1", 0], ["set2", 1], ["set3", 2]]) { await seed(`[${row("a", "1", 3, sd, 45)}, ${row("b", "2", 3, 0, 0)}]`); out.plusAt[k] = await ev(`return !!document.querySelector('#rows .block[data-key="1"] .sc-plus');`); }
  const st = () => ev(`const b = document.querySelector('#rows .block[data-key="1"]'), r = [...maps.trainings.values()][0].rows[0], pop = document.getElementById("whenPop"), open = !document.getElementById("whenBg").hidden, chips = [...b.querySelectorAll(".tr-chips button")];
    return { open, text: open ? [...pop.children].filter((c) => !c.classList.contains("vh")).map((c) => c.innerText).join(" ").replace(/\\s+/g, " ").trim() : null, chips: chips.map((x) => x.textContent).join(","), pill: (b.querySelector(".complete") || {}).textContent, grow: !!chips.length && chips[chips.length - 1].classList.contains("grow"), sets: r.sets, extra: r.extra || 0, setsDone: r.setsDone, w: (r.weights || []).join("|") };`);
  await ev(`document.querySelector('#rows .block[data-key="1"] .sc-plus').click(); await __wait(400); return true;`);
  out.card = await ev(`const pop = document.getElementById("whenPop"); return { open: !document.getElementById("whenBg").hidden, glass: pop.classList.contains("menu") && !pop.classList.contains("tpick"), hung: pop.classList.contains("hung"), text: pop.innerText.replace(/\\s+/g, " ").trim(), minusDim: pop.querySelector(".sc-minus").classList.contains("dim"), labels: [...pop.querySelectorAll(".sc-b")].map((b) => b.htmlFor) };`);
  await ev(`document.querySelector('#whenPop .sc-add').click(); await __wait(500); return true;`);
  { const s = await st(); out.added = { open: s.open, text: s.text, chips: s.chips, pill: s.pill, grow: s.grow, sets: s.sets, extra: s.extra, setsDone: s.setsDone }; }
  await ev(`document.querySelector('#whenPop .sc-minus').click(); await __wait(500); return true;`);
  { const s = await st(); out.removedBack = { sets: s.sets, extra: s.extra, setsDone: s.setsDone, chips: s.chips, pill: s.pill }; }
  // a set 4 of hers with a weight typed: − asks; Remove Set takes it, back on set 3 with its numbers
  await ev(`document.querySelector('#whenPop .sc-add').click(); await __wait(500); document.getElementById("whenBg").click(); await __wait(300); document.querySelector('#rows .block[data-key="1"] .complete').click(); await __wait(700);
    const w = document.querySelector('#rows .block[data-key="1"] .setlog .w'); w.value = "50"; w.dispatchEvent(new Event("input", { bubbles: true })); await __wait(200);
    document.querySelector('#rows .block[data-key="1"] .sc-plus').click(); await __wait(400); document.querySelector('#whenPop .sc-minus').click(); await __wait(600); return true;`);
  out.asked = await ev(`return { title: document.getElementById("askTitle").textContent, text: document.getElementById("askText").textContent, yes: document.getElementById("askYes").textContent };`);
  await ev(`document.getElementById("askYes").click(); await __wait(800); return true;`);
  { const s = await st(); out.afterYes = { sets: s.sets, extra: s.extra, setsDone: s.setsDone, w: s.w, pill: s.pill }; }
  // the one bottom button
  const bottom = () => ev(`return [...document.querySelectorAll("#finishWrap #finishBtn, #finishWrap #skipBtn")].filter((b) => b.getClientRects().length && !b.closest("[hidden]") && !b.hidden).map((b) => b.textContent.trim());`);
  out.bottom = {};
  await seed(`[${row("a", "1", 3, 0, 0)}, ${row("b", "2", 3, 0, 0)}]`); out.bottom.none = await bottom();
  await seed(`[${row("a", "1", 3, 1, 45)}, ${row("b", "2", 3, 0, 0)}]`); out.bottom.one = await bottom();
  await seed(`[${row("a", "1", 3, 3, 45)}, ${row("b", "2", 3, 3, 60)}]`); out.bottom.all = await bottom();
  // a skipped workout: locked, folded
  await seed(`[${row("a", "1", 3, 0, 0)}, ${row("b", "2", 3, 0, 0)}]`, `{ skippedAt: new Date(Date.now() - 60000).toISOString(), skipReason: "Sick" }`);
  out.skipped = await ev(`const bs = [...document.querySelectorAll("#rows .block")]; return { cards: bs.map((b) => b.className), open: bs.filter((b) => [...b.querySelectorAll(".complete, .setlog")].some((c) => c.getClientRects().length > 0)).length, button: document.getElementById("unskipBtn").textContent };`);
  // the finished pages
  const page = () => ev(`const vis = (id) => { const e = document.getElementById(id); return !!e && !e.hidden && e.getClientRects().length > 0; }; return { resume: vis("unfinishBtn"), help: vis("finHelp"), readOnly: [...document.querySelectorAll(".sum-w")].every((x) => x.readOnly) };`);
  out.finished = {};
  await seed(`[${row("a", "1", 3, 3, 45)}, ${row("b", "2", 3, 3, 60)}]`, `{ completedAt: new Date(Date.now() - 60000).toISOString(), completedBy: "client" }`); { const s = await page(); out.finished.full = { resume: s.resume, help: s.help }; }
  await seed(`[${row("a", "1", 3, 3, 45)}, ${row("b", "2", 3, 0, 0)}]`, `{ completedAt: new Date(Date.now() - 60000).toISOString(), completedBy: "client" }`); { const s = await page(); out.finished.early = { resume: s.resume, help: s.help }; }
  await seed(`[${row("a", "1", 3, 3, 45)}, ${row("b", "2", 3, 3, 60)}]`, `{ completedAt: new Date(Date.now() - 8 * 864e5).toISOString(), completedBy: "client" }`); out.finished.old = await page();
  // Finished on: the last 7 days
  await seed(`[${row("a", "1", 3, 3, 45)}]`, `(() => { const d = new Date(Date.now() - 864e5); d.setHours(18, 30, 0, 0); return { date: window.__i.fns.localIso(d), completedAt: d.toISOString(), completedBy: "client" }; })()`);
  await ev(`document.getElementById("tDate").click(); await __wait(700); return true;`);
  out.finishedOn = await ev(`const on = [...document.querySelectorAll("#dpGrid button[data-day]")].filter((b) => !b.disabled && b.getClientRects().length); const r = { title: document.getElementById("dpTitle").textContent, pickable: on.length, lastIsToday: on.length > 0 && on[on.length - 1].dataset.day === fns.today() };
    const t = [...maps.trainings.values()][0], was = t.completedAt; on[0].click(); await __wait(700); const d = new Date(t.completedAt); r.moved = t.completedAt !== was && fns.localIso(d) === on[0].dataset.day; r.clock = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); return r;`);
  // the Extra swipe on a finished card
  await seed(`[${row("a", "1", 4, 4, 45)}, ${row("c", "2", 5, 4, 70, ", extra: 2")}]`, `{ completedAt: new Date(Date.now() - 60000).toISOString(), completedBy: "client" }`);
  await ev(`document.querySelector('#rows .block[data-key="2"] .card-chev').click(); await __wait(500); return true;`);
  out.swipe = { extra: await ev(`return [...document.querySelectorAll('#rows .block[data-key="2"] .sum-extra')].map((x) => x.textContent);`) };
  const box = JSON.parse(await ev(`const w = [...document.querySelectorAll('#rows .block[data-key="2"] .sum-wrap')].pop(); const r = w.getBoundingClientRect(); return JSON.stringify({ x: r.left + r.width * 0.7, y: r.top + r.height / 2 });`));
  const touch = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
  await touch("touchStart", box.x, box.y); for (let k = 1; k <= 8; k++) { await touch("touchMove", box.x - k * 14, box.y); await sleep(16); } await touch("touchEnd"); await sleep(400);
  out.swipe.open = await ev(`return [...document.querySelectorAll('#rows .block[data-key="2"] .sum-wrap')].pop().querySelector(".sum-set").style.transform;`);
  await ev(`[...document.querySelectorAll('#rows .block[data-key="2"] .sum-del')].pop().click(); await __wait(600); return true;`);
  out.swipe.after = await ev(`const r = [...maps.trainings.values()][0].rows[1]; return { sets: r.sets, extra: r.extra || 0 };`);
  // a superset's lines
  await seed(`[${row("a", "2a", 3, 3, 45)}, ${row("b", "2b", 3, 2, 80, ', earlyReason: "Short on time"')}]`.replace('done: false, weights: ["80","80"]', 'done: true, weights: ["80","80"]'), `{ completedAt: new Date(Date.now() - 60000).toISOString(), completedBy: "client" }`);
  out.superset = await ev(`const b = document.querySelector("#rows .block"); const txt = (el) => { const c = el.cloneNode(true); for (const v of c.querySelectorAll(".vh")) v.remove(); return c.textContent.replace(/\\u00a0/g, " ").trim(); };
    return { lines: [...b.querySelectorAll(".row-st")].map((d) => [...d.querySelectorAll(".st-line")].map(txt)), cardSum: getComputedStyle(b.querySelector(".card-sum")).display };`);
  out.colours = await ev(`const probe = (v) => { const e = document.createElement("span"); e.style.color = v; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c; };
    const ok = document.querySelector("#rows .st-ok"), part = document.querySelector("#rows .st-part"); return { ok: ok ? getComputedStyle(ok).color : null, part: part ? getComputedStyle(part).color : null, done: probe("var(--done)"), partVar: probe("var(--part)") };`);
  return out;
}, { width: 402, height: 874, scale: 2, dark: true });
