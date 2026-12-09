// v364's check round 11 on the real page in headless Chrome (v364-r11.test.js): R11-2, Starts' days follow her plan as it is now (his other device's
// Length merged while they were up: the line and Done agree); R11-3, at a root font of 28 (a computer
// browser's font set past 26; an iPhone's Text Size stops the root at 24) a day with its year is whole on Starts and Ends.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const T = "00000000-0000-4000-8000-0000000000f1", out = {};
  const lib = `const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id), A = [f.today(), new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date())].sort()[1];
    const day = (n) => { const d = new Date(A + "T12:00:00"); d.setDate(d.getDate() + n); return f.localIso(d); };
    const tpl = (pks) => i.maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", packages: pks });
    const plan = async (pl, pks) => { __seed({ view: "client", c: { plan: pl } }); tpl(pks); f.render(); await __wait(150); f.showClientCard(); await __wait(100); f.showSub("plan", "card"); await __wait(400); };`;
  // R11-2: a renewing 4-week package begun 3 days ago (her first stretch): Starts > Select Date; his iPad's Length (6 weeks) merges; a day tapped
  out.starts = await p.evalJs(`(async () => { ${lib} const PC = { id: "pc", name: "Concierge Month", kind: "monthly", size: 8, inPerson: true, whenDone: "renew" };
    await plan({ ...PC, startedOn: day(-3) }, [PC]);
    $("planStart").click(); await __wait(450); [...document.querySelectorAll("#whenPop .wopt")].pop().click(); await __wait(700);
    const c = i.maps.clients.get("c1"); c.plan = { ...c.plan, length: 6, unit: "weeks" }; tpl([{ ...PC, length: 6, unit: "weeks" }]); f.render(); await __wait(400);
    const b = document.querySelector('#dpGrid button[data-day="' + day(1) + '"]'); if (!b || $("datePick").hidden) return "no days"; b.click(); await __wait(250);
    const line = $("dpLine").textContent; $("dpCancel").click(); await __wait(300); return line.split(" · ")[0]; })()`);
  // R11-3: a root font of 28 (a computer browser's font set past 26), Ends a day of next year: its words whole
  out.year = await p.evalJs(`(async () => { ${lib} const PP = { id: "pp", name: "4-Week Program", kind: "monthly", size: 8, inPerson: true };
    const next = (Number(A.slice(0, 4)) + 1) + "-01-13"; document.documentElement.style.fontSize = "28px";
    await plan({ ...PP, startedOn: day(-3), until: next }, [PP]); await __wait(300);
    const v = $("planEndV"), r = { text: v.textContent, whole: v.scrollWidth <= v.clientWidth + 1 }; document.documentElement.style.fontSize = ""; return r; })()`);
  return out;
});
