// v365 on the real page in headless Chrome (v365.test.js; his rule of 8 Dec 2026 after Starts-later-rule.jpg: "the profile should stay paused until
// friday ... countdown starts on the day of the start of that package"): a 40-day package that pauses, set to start three days on. Her app: the paused
// page with its own card, no workouts, no Record your gym; on its first day her workouts and 40 days left. His view: the line over her name, her card,
// Plan & Access's grey line, the Clients list, and Start over's question when a running package is moved to a later day. Made-up people only.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const T = "00000000-0000-4000-8000-0000000000f1";
  const lib = `const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id), M = await import("/app/model.js");
    const A = [f.today(), new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date())].sort()[1];
    const day = (n) => { const d = new Date(A + "T12:00:00"); d.setDate(d.getDate() + n); return f.localIso(d); };
    const P40 = { id: "p40", name: "40 days", kind: "monthly", length: 40, unit: "days", size: null };
    const tpl = () => i.maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", packages: [P40, { id: "r4", name: "Concierge Month", kind: "monthly", size: 8, whenDone: "renew" }] });
    const vis = (e) => !!e && !e.hidden && !!e.getClientRects().length && getComputedStyle(e).visibility !== "hidden";
    const txt = (e) => (e ? e.textContent.replace(/\\s+/g, " ").trim() : null);
    const card = () => [txt($("planName")), txt($("planBig")), txt($("planSmall")), $("planBar").querySelector("i").style.width];
    const seed = async (pl, o = {}) => { __seed({ ...o, c: { plan: pl } }); tpl(); f.render(); await __wait(500); window.scrollTo(0, 0); await __wait(150); };`;
  const run = (b) => p.evalJs(`(async () => { ${lib} ${b} })()`);
  const out = {};
  out.days = await run(`return { A, start: day(3), la: new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date()) };`);
  // her app, three days before it starts
  out.herBefore = await run(`await seed(M.startPlan({ ...P40 }, day(3)), { client: true, view: "client" });
    return { paused: document.body.classList.contains("paused"), cardShown: vis($("pausedCard")), title: txt($("pausedCard").firstElementChild), text: txt($("pausedText")), rows: [...document.querySelectorAll("li[data-tid]")].filter(vis).length, gym: vis($("gymBtn")), plan: card() };`);
  // her app on its first day
  out.herFirst = await run(`await seed(M.startPlan({ ...P40 }, new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date())), { client: true, view: "client" });   /* (begun on Los Angeles's today, as a start made today is) */
    return { paused: document.body.classList.contains("paused"), cardShown: vis($("pausedCard")), rows: [...document.querySelectorAll("li[data-tid]")].filter(vis).length, gym: vis($("gymBtn")), plan: card() };`);
  // his view of her page, and Plan & Access, three days before it starts
  out.his = await run(`await seed(M.startPlan({ ...P40 }, day(3)), { view: "client" });
    const r = { kicker: vis($("pausedKicker")) ? txt($("pausedKicker")) : null, plan: card(), list: f.packWords(i.maps.clients.get("c1")) };
    f.showClientCard(); await __wait(100); f.showSub("plan", "card"); await __wait(500);
    return { ...r, starts: txt($("planStartV")), ends: txt($("planEndV")), foot: vis($("planDatesFoot")) ? txt($("planDatesFoot")) : null };`);
  // the Clients list: tomorrow, three days on, eight days on
  out.list = await run(`const w = []; for (const n of [1, 3, 8]) { await seed(M.startPlan({ ...P40 }, day(n)), { view: "client" }); w.push(f.packWords(i.maps.clients.get("c1"))); } return w;`);
  // Start over: a renewing package running since three days ago, moved to four days on (asked first: she sees no workouts until then); and to today
  const ask = async (to) => run(`await seed({ id: "r4", name: "Concierge Month", kind: "monthly", size: 8, whenDone: "renew", startedOn: day(-3) }, { view: "client" });
    f.showClientCard(); await __wait(100); f.showSub("plan", "card"); await __wait(400);
    f.startsTo("c1", "r4", ${to}); await __wait(450); const r = { shown: !$("askSheet").hidden, title: txt($("askTitle")), text: txt($("askText")) };
    $("askNo").click(); await __wait(300); return r;`);
  out.askLater = await ask("day(4)");
  out.askToday = await ask("A");
  return out;
});
