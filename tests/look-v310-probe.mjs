// Run by look-v310.test.js in its own process: the Progress tab's tiles (v310, drawn as Apple Health's pinned card, measured on the iOS 27.2
// simulator) and Progress's words at a larger Text Size (v310's review, v311, v312), laid out by headless Chrome (chrome-page.js: the real page,
// its CSS and app code, a made-up client) on a 402-point phone. Text Size: the page's root size raised, as iOS's larger sizes raise the rem.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const seed = `(() => { const i = window.__i, { fns, maps } = i; __seed({ view: "client" }); maps.trainings.delete("t1");
    const day = (n) => { const x = new Date(fns.today() + "T12:00:00"); x.setDate(x.getDate() + n); const z = (v) => String(v).padStart(2, "0"); return x.getFullYear() + "-" + z(x.getMonth() + 1) + "-" + z(x.getDate()); };
    const W = (id, n, done, rows) => maps.trainings.set(id, { id, clientId: "c1", title: "Legs", date: day(n), createdAt: new Date(day(n - 1) + "T12:00:00").toISOString(), completedAt: done ? new Date(day(n) + "T12:00:00").toISOString() : null, skippedAt: null, rows: rows || [] });
    const lift = (w, r) => [{ id: "x" + w + r, label: "1", name: "Barbell back squat with a very long exercise name for the bars", sets: 3, reps: "8", weights: [w, w, w], repsDone: [r, r, r], setsDone: 3, done: true }];
    for (let k = 1; k <= 60; k += 3) W("w" + k, -k, true, lift(String(k > 50 ? 45 : 100 + k), "8"));   /* the first sessions light: the comparison's earlier bar short */
    W("today", 0, true, lift("185", "8"));
    const sk = (id, n, why) => { W(id, n, false); const t = maps.trainings.get(id); t.skippedAt = t.completedAt || new Date(day(n) + "T12:00:00").toISOString(); t.skipReason = why; };
    sk("s1", -2, "Short on time"); sk("s2", -5, "Discomfort"); sk("s3", -8, "Travelling"); sk("s4", -11, "Rest day"); sk("s5", -14, "Fatigue");   /* skips with their reasons: Attendance's words, the longest the sheet offers */
    i.set({ view: { name: "client", id: "c1" }, tab: "profile" }); fns.render(); return true; })()`;
  const MEASURE = `(() => { const tiles = [...document.querySelectorAll(".pg-tiles .pg-tile")];
    const vw = document.documentElement.clientWidth;
    return { vw, tiles: tiles.map((t) => { const cs = getComputedStyle(t), title = t.querySelector(".pg-title"), val = t.querySelector(".pg-val"), num = val && (val.querySelector("b") || val), unit = val && val.querySelector("small"), bars = [...t.querySelectorAll(".pg-mini .bars i")].filter((x) => x.getClientRects().length);
      return { id: t.id, box: __box(t), radius: cs.borderTopLeftRadius, title: title ? { text: title.textContent.trim(), size: getComputedStyle(title).fontSize, weight: getComputedStyle(title).fontWeight, color: getComputedStyle(title).color, icon: !!title.querySelector("svg"), box: __box(title) } : null,
        num: num ? { size: getComputedStyle(num).fontSize, box: __box(num) } : null, unit: unit ? { text: unit.textContent, size: getComputedStyle(unit).fontSize, color: getComputedStyle(unit).color, box: __box(unit) } : null,
        bars: bars.map((b) => ({ box: __box(b), bg: getComputedStyle(b).backgroundColor, now: b.classList.contains("now"), radius: getComputedStyle(b).borderTopLeftRadius })), days: t.querySelector(".pg-mini.days") ? true : false }; }),
      fern: __color("var(--done)"), grey: __color("var(--stat-grey)"), barGrey: __color("var(--chart-bar)"),
      words: [...document.querySelectorAll(".pg-bar > span, .pg-cmp .pg-val small")].filter((x) => x.getClientRects().length).map((x) => { const host = x.closest(".pg-bar") || x.closest(".pg-card"), hr = host.getBoundingClientRect(), r = x.getBoundingClientRect();
        return { text: x.textContent.trim().slice(0, 40), cut: x.scrollWidth > x.clientWidth + 1 || r.right > hr.right + 0.5, inside: r.left >= hr.left - 0.5 && r.right <= hr.right + 0.5 }; }),
      cards: [...document.querySelectorAll("#vClient .pg-card, .pg-card")].filter((c) => c.getClientRects().length).map((c) => ({ id: c.id || c.className, box: __box(c), over: [...c.querySelectorAll("*")].filter((x) => { if (!x.getClientRects().length || getComputedStyle(x).position === "absolute") return false; const r = x.getBoundingClientRect(), cr = c.getBoundingClientRect(); return r.right > cr.right + 0.5 || r.left < cr.left - 0.5; }).map((x) => x.className || x.tagName).slice(0, 4) })) }; })()`;
  const out = {};
  out.seeded = await p.evalJs(seed); await p.evalJs("__wait(300)");
  out.normal = await p.evalJs(MEASURE);
  await p.send("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 3, mobile: true });   /* the review's 375-point phone */
  for (const px of [23, 28]) {   // iOS's larger Text Sizes (the rem at 23 and 28 points against 17)
    await p.evalJs(`(() => { document.documentElement.style.fontSize = "${px}px"; window.__i.fns.render(); return true; })()`); await p.evalJs("__wait(300)");
    out["text" + px] = await p.evalJs(MEASURE);
  }
  return out;
});
