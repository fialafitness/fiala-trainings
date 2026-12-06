// Run by look-v313.test.js in its own process: v313's Sets in an exercise's "…" (the coach's own look; Reminders' Sort By, measured on iOS 27.2),
// its list on a phone turned sideways, the page's place after a pick redraws the cards, and the client's Done tick with "3 sets", laid out by
// headless Chrome (chrome-page.js: the real page, its CSS and app code, made-up people).
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 400) }; } };
  const SS = `[{ id: "a", label: "1a", name: "Bench press", sets: 4 }, { id: "b", label: "1b", name: "Seated row", sets: 4 }, { id: "c", label: "2", name: "Plank", sets: 3 }]`;
  // the menu: the Sets row with its choice under its name, then its list over the menu, the menu dimmed by half
  await own("menu", () => p.evalJs(`(async () => { __seed({ rows: ${SS} }); await __wait(200);
    const more = document.querySelector('#rows .row[data-id="b"] .more-btn'); if (!more) return { error: "no …" }; more.click(); await __wait(400);
    const pop = document.getElementById("whenPop"), sets = [...pop.querySelectorAll(".wopt")].find((x) => !x.closest(".msub") && /^Sets/.test(x.textContent.trim()));
    if (!sets) return { rows: [...pop.querySelectorAll(".wopt")].map((x) => x.textContent.trim()) };
    const parts = [...sets.querySelectorAll("span, small, b")].filter((x) => x.getClientRects().length && x.children.length === 0).map((x) => ({ text: x.textContent.trim(), box: __box(x), color: getComputedStyle(x).color }));
    const row = { box: __box(sets), parts, chev: [...sets.querySelectorAll("svg")].map((s) => __box(s)).filter(Boolean).filter((b) => b.x > sets.getBoundingClientRect().left + sets.getBoundingClientRect().width / 2), grey: __color("var(--text-secondary)"), expanded: sets.getAttribute("aria-expanded") };
    sets.click(); await __wait(400);
    const sub = pop.querySelector(".msub"), others = [...pop.children].filter((x) => !x.classList.contains("msub") && x.getClientRects().length);
    const kids = sub ? [...sub.querySelectorAll(".wopt")].map((x) => ({ text: x.textContent.trim(), head: x.classList.contains("mhead"), pad: getComputedStyle(x).paddingLeft, current: x.getAttribute("aria-current"), tick: [...x.querySelectorAll("svg")].some((s) => s.getClientRects().length && getComputedStyle(s).visibility !== "hidden") })) : null;
    return { row, open: { sub: !!sub, subBox: __box(sub), popBox: __box(pop), subopen: pop.classList.contains("subopen"), dim: others.map((x) => getComputedStyle(x).opacity), expanded: sets.getAttribute("aria-expanded"), kids } }; })()`));
  // the phone turned sideways: the list fits what shows, scrolls inside, its head in sight
  await own("sideways", async () => { await p.send("Emulation.setDeviceMetricsOverride", { width: 874, height: 402, deviceScaleFactor: 3, mobile: true });
    const r = await p.evalJs(`(async () => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(200);
      __seed({ rows: [...Array.from({ length: 6 }, (_, k) => ({ id: "s" + k, label: String(k + 1), name: "Squat " + (k + 1), sets: 3 })), { id: "x", label: "7a", name: "Lunge", sets: 12 }, { id: "y", label: "7b", name: "Step-up", sets: 12 }] }); await __wait(200);
      const row = document.querySelector('#rows .row[data-id="y"]'); row.scrollIntoView({ block: "center" }); await __wait(200);
      row.querySelector(".more-btn").click(); await __wait(400); const pop = document.getElementById("whenPop"), sets = [...pop.querySelectorAll(".wopt")].find((x) => !x.closest(".msub") && /^Sets/.test(x.textContent.trim()));
      if (!sets) return { error: "no Sets row" }; sets.click(); await __wait(500);
      const sub = pop.querySelector(".msub"); if (!sub) return { error: "no list" }; const head = sub.querySelector(".wopt"), r = sub.getBoundingClientRect(), hr = head.getBoundingClientRect();
      return { vh: innerHeight, list: __box(sub), scrolls: sub.scrollHeight > sub.clientHeight + 1, count: sub.querySelectorAll(".wopt").length, headIn: hr.top >= r.top - 0.5 && hr.bottom <= r.bottom + 0.5 }; })()`);
    await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 874, deviceScaleFactor: 3, mobile: true }); return r; });
  // the page's place: a number typed on a lower exercise moves it, the page glides to it, and a redraw of the cards meanwhile (a pick) never sends the page to the top
  await own("glide", () => p.evalJs(`(async () => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(200);
    __seed({ rows: Array.from({ length: 12 }, (_, k) => ({ id: "g" + k, label: String(k + 1), name: "Exercise " + (k + 1), sets: 3 })) }); await __wait(200);
    const row = document.querySelector('#rows .row[data-id="g9"]'); row.scrollIntoView({ block: "center" }); await __wait(200); const y0 = scrollY;
    const lab = row.querySelector(".label"); lab.focus(); lab.value = "11"; lab.dispatchEvent(new Event("input", { bubbles: true })); lab.dispatchEvent(new Event("change", { bubbles: true })); lab.blur(); await __wait(40);
    window.__i.set({ renderedTraining: null }); window.__i.fns.render(); await __wait(1200);   /* a pick draws the cards again while the page glides */
    const moved = document.querySelector('#rows .row[data-id="g9"]'), mr = moved && moved.getBoundingClientRect();
    return { y0, y1: scrollY, label: window.__i.maps.trainings.get("t1").rows.find((r) => r.id === "g9").label, rowTop: mr ? Math.round(mr.top) : null, vh: innerHeight }; })()`));
  // the client's look: a superset on set 4, its shorter exercise (3 sets) done: the Done tick in fern and "3 sets", in the open card only
  await own("client", () => p.evalJs(`(async () => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(200);
    const L = (n) => ({ weights: Array(n).fill("100"), repsDone: Array(n).fill("8"), setsDone: n });
    __seed({ client: true, rows: [{ id: "a", label: "1a", name: "Bench press", sets: 4, ...L(3) }, { id: "b", label: "1b", name: "Seated row", sets: 3, ...L(3), done: true }, { id: "c", label: "2", name: "Plank", sets: 3 }] }); await __wait(300);
    const rb = document.querySelector('#rows .row[data-id="b"]'), done = rb && rb.querySelector(".short-done"), svg = done && done.querySelector("svg"), sets = rb && rb.querySelector(".sum .sum-sets");
    const open = rb && rb.closest(".block"), sa = document.querySelector('#rows .row[data-id="a"] .sum .sum-sets'); const r1 = { other: sa ? !!sa.getClientRects().length : null, sep: (() => { const n = sets && sets.nextElementSibling; return n ? getComputedStyle(n, "::before").content : null; })(), tick: svg ? { shown: !!svg.getClientRects().length, color: getComputedStyle(svg).color } : null, doneText: done ? done.textContent.trim() : null, sets: sets ? { shown: !!sets.getClientRects().length, text: sets.textContent.trim() } : null, blockOpen: open ? open.className : null, fern: __color("var(--done)") };
    __seed({ client: true, rows: [{ id: "c", label: "1", name: "Plank", sets: 3 }, { id: "a", label: "2a", name: "Bench press", sets: 4 }, { id: "b", label: "2b", name: "Seated row", sets: 3 }] }); await __wait(300);   /* the superset still to come */
    const ra = document.querySelector('#rows .row[data-id="b"]'), s2 = ra && ra.querySelector(".sum .sum-sets"); r1.ahead = { block: ra ? ra.closest(".block").className : null, sets: s2 ? !!s2.getClientRects().length : null };
    return r1; })()`));
  return out;
});
