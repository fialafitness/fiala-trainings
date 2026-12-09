// v359: the plan card in his style K, measured on the real page in headless Chrome (plan-k.test.js): one line or two, the line's length and colour, its slide
// as her page opens, the title, the card's height, a 4-week plan's Change, and the number's roll. (v361: Change is the "…" menu's Change Count; a 4-week plan's
// "…" has Plan & Access.)
import { runScene } from "./chrome-page.js";
const W = Number(process.argv[2] || 0);
const scene = async (p, width) => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const seed = (plan) => p.evalJs(`(() => { __seed({ view: "client", c: { plan: ${JSON.stringify(plan)} } }); return true; })()`);
  const read = `(() => { const bar = document.getElementById("planBar"), fill = bar.firstElementChild, big = document.getElementById("planBig"), sm = document.getElementById("planSmall"), card = document.getElementById("planCard");
    const bw = bar.getBoundingClientRect().width, fw = fill.getBoundingClientRect().width;
    return { linePct: Math.round(1000 * fw / bw) / 10, red: getComputedStyle(fill).backgroundColor !== "rgba(0, 0, 0, 0)" && getComputedStyle(fill).backgroundImage === "none", oneLine: sm.getBoundingClientRect().top < big.getBoundingClientRect().bottom, title: document.getElementById("planName").innerText, height: Math.round(card.getBoundingClientRect().height * 10) / 10 }; })()`;
  const iso = await p.evalJs(`(() => { const A = [window.__i.fns.today(), new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date())].sort()[1], f = (n) => { const d = new Date(A + "T12:00:00"); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }; return [f(19), f(-2)]; })()`);   /* (v365's round 8, R8-3: from the app's day, the later clock, as the card counts) */
  const ten = { id: "p10", name: "10 sessions", kind: "sessions", size: 10, startedOn: "2026-01-01", adjust: 4 };
  await seed(ten); const slideStart = await p.evalJs(`(() => { const bar = document.getElementById("planBar"); return Math.round(1000 * bar.firstElementChild.getBoundingClientRect().width / bar.getBoundingClientRect().width) / 10; })()`);
  await sleep(1200); const s = await p.evalJs(read);
  await p.evalJs(`(() => { const c = window.__i.maps.clients.get("c1"); c.plan = { ...c.plan, adjust: 5 }; window.__i.fns.render(); return true; })()`); await sleep(30);
  const roll = await p.evalJs(`document.querySelector("#planBig .pn").classList.contains("roll")`);
  await seed({ id: "pm", name: "4-week plan", kind: "monthly", until: iso[0] }); await sleep(1200); const m19 = await p.evalJs(read);
  const monthChange = await p.evalJs(`(async () => { document.getElementById("planMore").click(); await __wait(120); [...document.querySelectorAll("#whenPop .wopt")].find((b) => b.textContent.includes("Plan & Access")).click(); await __wait(300); return { page: window.__i.fns.settingsPage().open, view: window.__i.get().view.name }; })()`);
  await seed({ id: "pm", name: "4-week plan", kind: "monthly", until: iso[1] }); await sleep(1200); const ended = await p.evalJs(read);
  return { s, slide: { start: slideStart, end: s.linePct }, roll, m19, monthChange, ended };
};
await runScene(async (p) => {
  const a = await scene(p, 402);
  await p.send("Emulation.setDeviceMetricsOverride", { width: 320, height: 640, deviceScaleFactor: 2, mobile: true });
  const b = await (async () => { await p.evalJs(`(() => { __seed({ view: "client", c: { plan: { id: "p200", name: "200 sessions", kind: "sessions", size: 200, startedOn: "2026-01-01", adjust: 145 } } }); return true; })()`); await new Promise((r) => setTimeout(r, 1200));   /* (v361: beside the 36-point "…", "4 of 10 · 6 sessions left" fits a 320 screen; "145 of 200 · 55 sessions left" does not) */
    return p.evalJs(`(() => { const big = document.getElementById("planBig"), sm = document.getElementById("planSmall"); return { oneLine: sm.getBoundingClientRect().top < big.getBoundingClientRect().bottom }; })()`); })();
  // v359's check round 1: R1-1 her app's redraws (an ended plan: a new S.view each time), R1-2 Back to her page and the roll's class, R1-3 the largest
  // Text Size on a 320 screen, R1-4 a resize after drawing, R1-5 a Change left open while the package becomes a 4-week plan
  await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 874, deviceScaleFactor: 2, mobile: true }); await new Promise((r) => setTimeout(r, 300));
  const pct = `(() => { const bar = document.getElementById("planBar"); return Math.round(1000 * bar.firstElementChild.getBoundingClientRect().width / bar.getBoundingClientRect().width) / 10; })()`;
  const iso = await p.evalJs(`(() => { const d = new Date(Date.now() - 2 * 864e5); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); })()`);
  await p.evalJs(`(() => { __seed({ client: true, view: "client", c: { plan: { id: "pm", name: "4-week plan", kind: "monthly", until: "${iso}" } } }); return true; })()`); await new Promise((r) => setTimeout(r, 1200));
  const herBefore = await p.evalJs(pct); await p.evalJs(`(() => { window.__i.fns.render(); return true; })()`); const herAfter = await p.evalJs(pct);
  await p.evalJs(`(() => { __seed({ view: "client", c: { plan: { id: "p10", name: "10 sessions", kind: "sessions", size: 10, startedOn: "2026-01-01", adjust: 4 } } }); return true; })()`); await new Promise((r) => setTimeout(r, 1200));
  const backBefore = await p.evalJs(pct);
  const backAfter = await p.evalJs(`(async () => { const f = window.__i.fns; f.go({ name: "training", id: "t1" }); await __wait(300); await f.goBackNow(); await __wait(30); return ${pct}; })()`);
  const rollGone = await p.evalJs(`(async () => { const c = window.__i.maps.clients.get("c1"); c.plan = { ...c.plan, adjust: 5 }; window.__i.fns.render(); await __wait(30); const on = document.querySelector("#planBig .pn").classList.contains("roll"); await __wait(800); return { on, after: document.querySelector("#planBig .pn").classList.contains("roll") }; })()`);
  await p.evalJs(`(() => { const c = window.__i.maps.clients.get("c1"); c.plan = { ...c.plan, size: 200, adjust: 145 }; window.__i.fns.render(); return true; })()`); await new Promise((r) => setTimeout(r, 300));   /* (v361: words that go under beside the "…" on a 320) */
  await p.send("Emulation.setDeviceMetricsOverride", { width: 600, height: 874, deviceScaleFactor: 2, mobile: true }); await new Promise((r) => setTimeout(r, 400));
  const wideUnder = await p.evalJs(`document.getElementById("planSmall").classList.contains("under")`);
  await p.send("Emulation.setDeviceMetricsOverride", { width: 320, height: 874, deviceScaleFactor: 2, mobile: true }); await new Promise((r) => setTimeout(r, 400));
  const narrowUnder = await p.evalJs(`document.getElementById("planSmall").classList.contains("under")`);
  await p.evalJs(`(() => { document.documentElement.style.fontSize = "28px"; __seed({ view: "client", c: { plan: { id: "pm", name: "4-week plan", kind: "monthly", until: "${iso}" } } }); return true; })()`); await new Promise((r) => setTimeout(r, 900));   /* (v361: 28, not 24: beside the 36-point "…" "Ended Dec 4" fits at 24, so R2-2's wrap needs a larger size) */
  const bigText = await p.evalJs(`(() => { const parts = [...document.querySelectorAll("#planBig span")], ch = document.getElementById("planMore").getBoundingClientRect(); return { right: Math.round(Math.max(...parts.map((e) => e.getBoundingClientRect().right))), change: Math.round(ch.left) }; })()`);
  const flush = await p.evalJs(`(() => { const b = document.getElementById("planBig").getBoundingClientRect(), pn = document.querySelector("#planBig .pn").getBoundingClientRect(), po = document.querySelector("#planBig .po").getBoundingClientRect(); return { wrapped: po.top >= pn.bottom - 4, indent: Math.round(po.left - b.left) }; })()`);   /* (round 2, R2-2) wrapped, the second part starts flush */
  await p.evalJs(`(() => { document.documentElement.style.fontSize = ""; return true; })()`);
  await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 874, deviceScaleFactor: 2, mobile: true }); await new Promise((r) => setTimeout(r, 300));
  await p.evalJs(`(() => { __seed({ view: "client", c: { plan: { id: "p10", name: "10 sessions", kind: "sessions", size: 10, startedOn: "2026-01-01", adjust: 4 } } }); return true; })()`); await new Promise((r) => setTimeout(r, 600));
  const noPlanBack = await p.evalJs(`(async () => { const i = window.__i, f = i.fns;   /* (round 2, R2-1) a client with no plan drawn in between (a banner's trip), then her page drawn again without an opening: no slide */
    i.maps.clients.set("c2", { id: "c2", name: "Omar Sample", unit: "lb", notes: { log: [] } }); await __wait(900); const before = ${pct};
    i.set({ view: { name: "client", id: "c2" } }); f.render(); await __wait(100); i.set({ view: { name: "client", id: "c1" } }); f.render(); await __wait(30); return { before, after: ${pct} }; })()`);
  const editMonthly = await p.evalJs(`(async () => { document.getElementById("planMore").click(); await __wait(120); [...document.querySelectorAll("#whenPop .wopt")].find((b) => b.textContent.includes("Change Count")).click(); await __wait(200); const open = !document.getElementById("planSteps").hidden; const c = window.__i.maps.clients.get("c1"); c.plan = { ...c.plan, kind: "monthly", name: "4-week plan", size: null, until: "${iso}" }; window.__i.fns.render(); await __wait(200); return { open, steps: !document.getElementById("planSteps").hidden, actions: !document.getElementById("planActions").hidden }; })()`);
  return { s402: a.s, s320: b, slide: a.slide, roll: a.roll, m19: a.m19, monthChange: a.monthChange, ended: a.ended, r1: { herBefore, herAfter, backBefore, backAfter, rollGone, wideUnder, narrowUnder, bigText, editMonthly, flush, noPlanBack } };
}, { width: 402, height: 874, scale: 3 });
