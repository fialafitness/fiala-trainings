// v364's check round 1 on the real page in headless Chrome (v364-r1.test.js): R1a-6 (Start over says a Pause package's new last day) and R1b-1 to R1b-10
// (Plan & Access's pop-ups, the Ends menu after her plan changed, the day picker's band, hover and redraw, the builder's Carry over words).
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const T = "00000000-0000-4000-8000-0000000000f1", tap = "{ detail: 0, preventDefault() {}, stopPropagation() {} }", out = {};
  const lib = `const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id), A = [f.today(), new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date())].sort()[1];
    const day = (n) => { const d = new Date(A + "T12:00:00"); d.setDate(d.getDate() + n); return f.localIso(d); };
    const esc = async () => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await __wait(250); };
    const PK = [{ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, inPerson: true, whenDone: "renew", carry: true }, { id: "pp", name: "4-Week Program", kind: "monthly", size: 8, inPerson: true, whenDone: "pause" }, { id: "pa", name: "In-home 10", kind: "sessions", size: 10, inPerson: true }];
    const tpl = (more) => i.maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", packages: [...PK, ...(more || [])] });
    const plan = async (pl, more) => { __seed({ view: "client", c: { plan: pl } }); tpl(more); f.render(); await __wait(150); f.showClientCard(); await __wait(100); f.showSub("plan", "card"); await __wait(400); };
    const dow = (iso) => new Date(iso + "T12:00:00").getDay();`;
  // R1a-6: Start over on a running package that pauses says its new last day
  out.r6 = await p.evalJs(`(async () => { ${lib} await plan({ id: "pp", name: "4-Week Program", kind: "monthly", size: 8, startedOn: day(-5), until: day(22), whenDone: "pause" });
    f.startsTo(i.maps.clients.get("c1").id, "pp", day(2)); await __wait(400); const text = $("askText").textContent; $("askNo").click(); await __wait(300); return { text }; })()`);
  // R1b-1: a long package name stays in its button, clear of "Plan"
  out.b1 = await p.evalJs(`(async () => { ${lib} const long = { id: "pl", name: "Twelve Week Transformation Program for Busy Professionals", kind: "monthly", whenDone: "renew" };
    await plan({ ...long, startedOn: day(-3) }, [long]);
    const b = $("planSel").getBoundingClientRect(), row = $("planSel").closest(".srow").getBoundingClientRect(), lab = $("planSelLabel").getBoundingClientRect(), v = $("planSelV");
    return { inside: b.left >= row.left - 0.5 && b.right <= row.right + 0.5, clear: b.left >= lab.right - 0.5, cut: v.scrollWidth > v.clientWidth + 1 }; })()`);
  // R1b-2: fifteen packages: the Plan menu is the long one
  out.b2 = await p.evalJs(`(async () => { ${lib} const more = Array.from({ length: 13 }, (_, k) => ({ id: "x" + k, name: "Package " + (k + 1), kind: "sessions", size: 10 }));
    await plan({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-3), whenDone: "renew" }, more);
    $("planSel").click(); await __wait(450); const pop = $("whenPop"), r = { long: pop.classList.contains("long"), scrolls: pop.scrollHeight > pop.clientHeight + 4 }; await esc(); return r; })()`);
  // R1b-3: the row's height beside Ends' value takes the tap
  out.b3 = await p.evalJs(`(async () => { ${lib} await plan({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-3), whenDone: "renew" });
    const b = $("planEnd").getBoundingClientRect(), cy = b.top + b.height / 2, hit = (x, y) => { const h = document.elementFromPoint(x, y); return !!h && !!h.closest && !!h.closest("#planEnd"); };
    return { above: hit(b.left + b.width / 2, b.top - 9), beside: hit(b.right + 10, cy) }; })()`);
  // R1b-4: the builder: Carry over's words under its switch
  out.b4 = await p.evalJs(`(async () => { ${lib} __seed({ view: "client" }); tpl(); f.showPackages(); await __wait(100); f.openPk("pc", ${tap}); await __wait(450);
    f.pkSw("pkCarry", true); f.pkWords(); const r = { size: /unused/i.test($("pkFootSize").textContent), done: /Unused sessions move into it/.test($("pkFootDone").textContent) }; f.closePk(); await __wait(200); return r; })()`);
  // R1b-5: Ends' menu up, her plan changes under it (a merge from his other device): the menu goes
  out.b5 = await p.evalJs(`(async () => { ${lib} await plan({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-3), whenDone: "renew" });
    $("planEnd").click(); await __wait(450); const c = i.maps.clients.get("c1"); c.plan = { id: "pa", name: "In-home 10", kind: "sessions", size: 10, startedOn: day(0), adjust: 0 }; f.render(); await __wait(300);
    const r = { closed: $("whenBg").hidden }; if (!r.closed) await esc(); return r; })()`);
  // R1b-6: Starts on a Sunday, Ends on a Monday: no lone half band
  out.b6 = await p.evalJs(`(async () => { ${lib} let s = day(1); while (dow(s) !== 0 || new Date(new Date(s + "T12:00:00").getTime() + 864e5).getDate() === 1) s = (() => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + 1); return f.localIso(d); })();
    await plan({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-3), whenDone: "renew" });
    $("planStart").click(); await __wait(450); [...document.querySelectorAll("#whenPop .wopt")].pop().click(); await __wait(700);
    document.querySelector('#dpGrid button[data-day="' + s + '"]').click(); await __wait(200); const sunday = getComputedStyle(document.querySelector("#dpGrid button.rs"), "::before").display; $("dpCancel").click(); await __wait(300);
    let m = day(10); while (dow(m) !== 1 || m.endsWith("-01")) m = (() => { const d = new Date(m + "T12:00:00"); d.setDate(d.getDate() + 1); return f.localIso(d); })();
    $("planEnd").click(); await __wait(450); [...document.querySelectorAll("#whenPop .wopt")].pop().click(); await __wait(700);
    document.querySelector('#dpGrid button[data-day="' + m + '"]').click(); await __wait(200); const monday = getComputedStyle(document.querySelector("#dpGrid button.re"), "::before").display; $("dpCancel").click(); await __wait(300);
    return { sunday, monday }; })()`);
  // R1b-7: no Starts yet: Ends greys
  out.b7 = await p.evalJs(`(async () => { ${lib} await plan({ id: "pp", name: "4-Week Program", kind: "monthly", whenDone: "pause" }); return { disabled: $("planEnd").disabled }; })()`);
  // R1b-10: a sync's redraw: the keyboard's place stays on its day; her stretch gone: the days close
  out.b10 = await p.evalJs(`(async () => { ${lib} await plan({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-3), whenDone: "renew" });
    $("planEnd").click(); await __wait(450); [...document.querySelectorAll("#whenPop .wopt")].pop().click(); await __wait(700);
    const shown = document.querySelector("#dpGrid .dp-track > .cal:not([inert])"), b = [...shown.querySelectorAll("button[data-day]")].find((x) => !x.disabled && !x.classList.contains("out")), want = b.dataset.day; b.focus(); f.render(); await __wait(200);   /* (a day of the month shown: the others take no focus) */
    const kept = !!document.activeElement && document.activeElement.dataset && document.activeElement.dataset.day === want;
    const c = i.maps.clients.get("c1"); c.plan = { ...c.plan, startedOn: day(2) }; f.render(); await __wait(300);
    const r = { closed: $("datePick").hidden, kept }; if (!r.closed) $("dpCancel").click(); return r; })()`);
  // R1b-8: 320 wide, a larger Text Size: the three values stay at the right
  await p.send("Emulation.setDeviceMetricsOverride", { width: 320, height: 700, deviceScaleFactor: 2, mobile: true });
  out.b8 = await p.evalJs(`(async () => { ${lib} document.documentElement.style.fontSize = "24px"; await plan({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-3), whenDone: "renew" }); await __wait(200);
    const rs = ["planSel", "planStart", "planEnd"].map((id) => $(id).closest(".pop-sel").getBoundingClientRect().right); document.documentElement.style.fontSize = "";
    return { rights: rs.map((x) => Math.round(x)), spread: Math.round(Math.max(...rs) - Math.min(...rs)) }; })()`);
  // R1b-9: a computer: the mouse's hover on a day in Ends' days
  await p.send("Emulation.setTouchEmulationEnabled", { enabled: false }); await p.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  const at = await p.evalJs(`(async () => { ${lib} await plan({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-3), whenDone: "renew" });
    $("planEnd").click(); await __wait(450); [...document.querySelectorAll("#whenPop .wopt")].pop().click(); await __wait(700);
    const r = [...document.querySelector("#dpGrid .dp-track > .cal:not([inert])").querySelectorAll("button[data-day]:not(:disabled)")].pop().getBoundingClientRect();   /* (R14: a day of the month shown; day(30) was on the next month's page whenever it fell in its first six days) */ return { x: r.left + r.width / 2, y: r.top + 4, hover: matchMedia("(hover: hover)").matches }; })()`);
  await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: at.x, y: at.y }); await new Promise((r) => setTimeout(r, 200));
  out.b9 = await p.evalJs(`(() => { const b = document.querySelector('#dpGrid button[data-day="' + (${JSON.stringify(at)}).x + '"]'); const h = document.querySelector("#dpGrid button:hover"); return { hover: !!h && getComputedStyle(h).backgroundColor !== "rgba(0, 0, 0, 0)" }; })()`);
  return out;
});
