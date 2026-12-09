// v364 on the real page in headless Chrome (v364.test.js; his picks of 8 Dec 2026 after the pictures in .claude/mockups/packages/): Carry over right
// under When it's done; Plan & Access's Plan, Starts and Ends as the app's own menus; the day picker's coloured days, its line and Done; the day already
// set marked in every day picker; the monthly report's Month as the app's own long menu.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const T = "00000000-0000-4000-8000-0000000000f1", tap = "{ detail: 0, preventDefault() {}, stopPropagation() {} }", out = {};
  const lib = `const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id), A = [f.today(), new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date())].sort()[1];
    const day = (n) => { const d = new Date(A + "T12:00:00"); d.setDate(d.getDate() + n); return f.localIso(d); };
    const rows = () => [...document.querySelectorAll("#whenPop .wopt")].map((b) => ({ label: (b.querySelector(".mtwo span") || b.querySelector("span")).textContent, sub: (b.querySelector(".mtwo small") || {}).textContent || "", ticked: b.getAttribute("aria-current") === "true" }));
    const esc = async () => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await __wait(250); };
    const tpl = () => i.maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", packages: [{ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, inPerson: true, whenDone: "renew", carry: true }, { id: "pp", name: "4-Week Program", kind: "monthly", size: null, whenDone: "pause" }, { id: "pa", name: "In-home 10", kind: "sessions", size: 10, inPerson: true }] });
    const plan = async (pl) => { __seed({ view: "client", c: { plan: pl } }); tpl(); f.render(); await __wait(150); f.showClientCard(); await __wait(100); f.showSub("plan", "card"); await __wait(400); };
    const bandOf = (b) => { const cs = getComputedStyle(b, "::before"); return cs.content === "none" ? null : cs.backgroundColor; };`;
  // 1. the builder: Carry over right under When it's done, and only beside Renew
  out.carry = await p.evalJs(`(async () => { ${lib} __seed({ view: "client" }); tpl(); f.showPackages(); await __wait(100); f.openPk("pc", ${tap}); await __wait(450);
    const cards = () => [...$("pkForm").querySelectorAll(":scope > ul")].map((ul) => [...ul.children].map((li) => (li.querySelector(".srow > span") || li).textContent.trim()));
    const done = (cs) => cs.find((c) => c[0] === "When it\u2019s done") || null;
    const renew = cards(); $("pkDone").value = "pause"; $("pkDone").dispatchEvent(new Event("change")); await __wait(100); const pause = cards(); f.closePk(); return { renew: done(renew), pause: done(pause), sessions: renew.find((c) => c[0] === "Length") }; })()`);
  // 2. Plan & Access: the Plan pop-up's menu, Starts' and Ends' menus (a 4-week package that pauses, started on a Wednesday a week ago)
  out.menus = await p.evalJs(`(async () => { ${lib} const s0 = (() => { let d = day(-7); while (new Date(d + "T12:00:00").getDay() !== 3) d = (() => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() - 1); return f.localIso(x); })(); return d; })();
    await plan({ id: "pp", name: "4-Week Program", kind: "monthly", size: null, startedOn: s0, until: (() => { const x = new Date(s0 + "T12:00:00"); x.setDate(x.getDate() + 27); return f.localIso(x); })(), whenDone: "pause" });
    const kind = { plan: $("planSel").tagName, starts: $("planStart").tagName, ends: $("planEnd").tagName };
    $("planSel").click(); await __wait(400); const planRows = rows(); const long = $("whenPop").classList.contains("long"); await esc();
    $("planStart").click(); await __wait(400); const startRows = rows(); await esc();
    $("planEnd").click(); await __wait(400); const endRows = rows(); await esc();
    return { s0, kind, planRows, long, startRows, endRows, values: [$("planStartV").textContent, $("planEndV").textContent], foot: $("planDatesFoot").hidden }; })()`);
  // 3. Ends' Select Date: the days coloured from Starts, the days added darker, the end in the purple circle; a day tapped; Cancel changes nothing; Done saves
  out.ends = await p.evalJs(`(async () => { ${lib} const c = i.maps.clients.get("c1"), was = JSON.stringify(c.plan);
    $("planEnd").click(); await __wait(400); [...document.querySelectorAll("#whenPop .wopt")].pop().click(); await __wait(700);
    const open = { title: $("dpTitle").textContent, foot: !$("dpFoot").hidden, line: $("dpLine").textContent, sel: document.querySelectorAll("#dpGrid button.sel").length };
    const add2 = (() => { const x = new Date(c.plan.until + "T12:00:00"); x.setDate(x.getDate() + 2); return f.localIso(x); })();
    document.querySelector('#dpGrid button[data-day="' + add2 + '"]').click(); await __wait(200);
    const all = [...document.querySelectorAll("#dpGrid button.rg")], end = document.querySelector("#dpGrid button.re"), start = document.querySelector("#dpGrid button.rs");
    const look = { days: all.length, more: document.querySelectorAll("#dpGrid button.rg.more").length, end: end && end.dataset.day, start: start && start.dataset.day, light: bandOf(all.find((b) => !b.classList.contains("more"))), dark: bandOf(all.find((b) => b.classList.contains("more"))), circle: getComputedStyle(end.querySelector(".dn")).backgroundColor, number: getComputedStyle(end.querySelector(".dn")).color, line: $("dpLine").textContent, still: JSON.stringify(c.plan) === was };
    $("dpCancel").click(); await __wait(300); const cancelled = { closed: $("datePick").hidden, same: JSON.stringify(i.maps.clients.get("c1").plan) === was };
    $("planEnd").click(); await __wait(400); [...document.querySelectorAll("#whenPop .wopt")].pop().click(); await __wait(700); document.querySelector('#dpGrid button[data-day="' + add2 + '"]').click(); await __wait(150); $("dpDone").click(); await __wait(400);
    const done = { closed: $("datePick").hidden, until: i.maps.clients.get("c1").plan.until === add2, end: $("planEndV").textContent, foot: $("planDatesFoot").textContent };
    $("planEnd").click(); await __wait(400); const after = rows(); await esc();
    return { open, look, cancelled, done, after }; })()`);
  // 4. Starts' Select Date on a renewing package: its 4 weeks coloured from the day tapped; Done asks first (it is running), Start Over saves
  out.starts = await p.evalJs(`(async () => { ${lib} await plan({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, inPerson: true, startedOn: day(-3), whenDone: "renew", carry: true, carryFrom: { start: day(-3), n: 0 } });
    $("planStart").click(); await __wait(400); [...document.querySelectorAll("#whenPop .wopt")].pop().click(); await __wait(700);
    const to = day(4); document.querySelector('#dpGrid button[data-day="' + to + '"]').click(); await __wait(200);
    const look = { days: document.querySelectorAll("#dpGrid button.rg").length, more: document.querySelectorAll("#dpGrid button.rg.more").length, start: (document.querySelector("#dpGrid button.rs") || {}).dataset.day === to, line: $("dpLine").textContent };
    $("dpDone").click(); await __wait(450); const ask = !$("askSheet").hidden ? { title: $("askTitle").textContent, yes: $("askYes").textContent } : null;
    $("askYes").click(); await __wait(450); const pl = i.maps.clients.get("c1").plan;
    return { look, ask, saved: { startedOn: pl.startedOn === to, carryFrom: !!pl.carryFrom && pl.carryFrom.start === to, values: [$("planStartV").textContent, $("planEndV").textContent], foot: $("planDatesFoot").textContent } }; })()`);
  // 5. the day already set, in a day picker that has one (Reschedule): the purple at a breath behind its number in purple; today keeps its black
  out.mark = await p.evalJs(`(async () => { ${lib} __seed({ view: "client" }); f.render(); await __wait(150);
    f.openDatePicker({ clientId: "c1", title: "Reschedule", selected: day(3), onPick() {} }); await __wait(600);
    const b = document.querySelector('#dpGrid button[data-day="' + day(3) + '"]'), t = document.querySelector("#dpGrid button.today"), cs = getComputedStyle(b.querySelector(".dn"));
    const r = { sel: b.classList.contains("sel"), bg: cs.backgroundColor, color: cs.color, weight: cs.fontWeight, today: getComputedStyle(t.querySelector(".dn")).backgroundColor, foot: $("dpFoot").hidden };
    $("dpCancel").click(); await __wait(300); return r; })()`);
  // 6. the monthly report's Month: the app's own menu over the sheet, this month ticked, twelve rows then it scrolls; a pick; Escape closes the menu alone
  out.month = await p.evalJs(`(async () => { ${lib} __seed({ view: "client" }); f.render(); await __wait(150); $("reportBtn").click(); await __wait(500);
    const btn = $("repMonth"), kind = btn.tagName, first = $("repMonthV").textContent; btn.click(); await __wait(450);
    const pop = $("whenPop"), rs = rows(), row = [...pop.querySelectorAll(".wopt")][1].getBoundingClientRect(), hit = document.elementFromPoint(row.left + 20, row.top + row.height / 2);
    const menu = { rows: rs.length, ticked: rs.findIndex((x) => x.ticked), first: rs[0].label, long: pop.classList.contains("long"), scrolls: pop.scrollHeight > pop.clientHeight + 4, inView: Math.round(pop.clientHeight / row.height), onTop: !!hit && !!hit.closest && !!hit.closest("#whenPop") };
    [...pop.querySelectorAll(".wopt")][1].click(); await __wait(250); const picked = { value: btn.value, words: $("repMonthV").textContent, sheet: !$("repSheet").hidden };
    btn.click(); await __wait(450); await esc(); const escaped = { menu: !$("whenBg").hidden, sheet: !$("repSheet").hidden };
    $("repNo").click(); await __wait(200);
    return { kind, first, menu, picked, escaped, second: rs[1].label }; })()`);
  return out;
});
