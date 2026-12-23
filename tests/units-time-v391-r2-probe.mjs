// Run by units-time-v391.test.js in its own process: check round 2's findings on the real page in headless Chrome, made-up people only.
// V-1: a conversation opened before a switch of the clock, opened again after it, writes its times in the new clock (phone, 402 x 812).
// V-2: a double click on his Units & Time row in a Mac window (1024 x 768, Settings scrolled to its foot), the second click 250 or 400 ms on,
// lands on the 24-Hour row the page puts under the pointer and changes nothing; a click of its own on it, later, does. Prints one JSON line.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const WHICH = process.argv[2] || "phone";
await runScene(async (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`);
  const out = {};
  if (WHICH === "stall") {   /* (check round 11, AE-1) the stall scene alone, the first in a fresh page: nothing left by earlier scenes */
    const r = await ev(`localStorage.removeItem("fiala.clock"); (await import("/app/util.js")).setClockPick(null); __seed({ client: true, view: "client", t: { time: "17:30" } }); await __wait(400);
      fns.showUnitsTime(); await __wait(300); window.scrollTo(0, 0); const tr = document.querySelector('#meUnitSeg [data-unit="kg"]').getBoundingClientRect(), ty = tr.top + tr.height / 2;
      fns.showSettings(); await __wait(300); window.scrollTo(0, 0); await __wait(50); const rr = $("meUnits").getBoundingClientRect(); window.scrollTo(0, Math.max(0, rr.top + rr.height / 2 - ty)); await __wait(200);
      const r = $("meUnits").getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };`);
    const where = process.argv[3] === "raf" ? `requestAnimationFrame(() => { const t = performance.now(); while (performance.now() - t < 1500) {} });` : `const t = performance.now(); while (performance.now() - t < 1500) {}`;   /* raf: (check round 12, AF-1) the stall between the hold's frame callback and that frame's paint */
    await ev(`const once = () => { $("meUnits").removeEventListener("click", once); ${where} }; $("meUnits").addEventListener("click", once); return true;`);
    for (let k = 0; k < 5; k++) { const pt = { x: r.x + (k % 2 ? 3 : -2), y: r.y }; p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id: 20 + k }] }); setTimeout(() => p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }), 60); await sleep(350); }
    await sleep(3000); out.stall = await ev(`const a = document.activeElement; return { unit: maps.clients.get("c1").unit, open: fns.settingsPage().open, focus: a && a.closest && a.closest("[data-unit],[data-clock]") ? "tick" : null };`);
  } else if (WHICH === "phone") {
    const tap = async (sel) => { const pt = await ev(`const el = document.querySelector(${JSON.stringify(sel)}); if (!el || !el.getClientRects().length) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); if (!pt) return false;
      await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id: 1 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(450); return true; };
    const at = `(() => { const d = new Date(); d.setHours(0, 30, 0, 0); return d.toISOString(); })()`;   // half past midnight today: "12:30 AM" | "00:30"
    await ev(`localStorage.removeItem("fiala.clock"); (await import("/app/util.js")).setClockPick(null); __seed({ client: false, view: "clients" }); const t1 = maps.trainings.get("t1"); t1.rows[0].posts = [{ id: "p0", at: ${at}, by: "client", text: "Is this deep enough?" }]; t1.rows[0].answers = [{ id: "a0", at: ${at}, text: "Yes." }]; fns.render(); await __wait(500); return true;`);
    const open = () => ev(`fns.go({ name: "client", id: "c1" }); await __wait(700); fns.openPost("t1", "a", null, null, false); await __wait(700); return true;`);
    const times = () => ev(`return [...$("postThread").querySelectorAll(".th-time")].map((x) => x.textContent);`);
    await open(); const first = await times();
    await tap("#back"); await sleep(400); await tap("#back"); await sleep(500);
    await ev(`$("settingsBtn").click(); await __wait(700); return true;`); await tap("#setUnits"); await sleep(400); await tap('#clockSeg [data-clock="24"]'); await tap("#back"); await sleep(300); await tap("#back"); await sleep(500);
    await open(); out.v1 = { first, again: await times(), fmt: await ev(`return fns.fmtTime("00:30");`) };
    await ev(`i.set({ view: { name: "clients" } }); fns.render(); await __wait(400); return true;`);   /* a main page's draw runs syncRadios over every radiogroup, the page's hidden ones too */
    out.radios = await ev(`return [...$("clockSeg").querySelectorAll("[data-clock]")].map((b) => b.dataset.clock + "=" + b.getAttribute("aria-checked"));`);
    /* (check round 6, Z-1) a triple tap on her row, Settings scrolled so Kilograms comes under the finger: nothing */
    out.tripleTap = [];
    for (const [y, gaps] of [[358, [150, 200]], [358, [120, 120]]]) {
      await ev(`localStorage.removeItem("fiala.clock"); (await import("/app/util.js")).setClockPick(null); __seed({ client: true, view: "client", t: { time: "17:30" } }); await __wait(500); $("meDisc").click(); await __wait(700); window.scrollTo(0, ${y}); await __wait(300); return true;`);
      const pt = await ev(`const r = $("meUnits").getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };`);
      for (let k = 0; k < 3; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id: k + 1 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); if (k < 2) await sleep(gaps[k]); }
      await sleep(600);
      out.tripleTap.push(await ev(`const el = document.elementFromPoint(${pt.x}, ${pt.y}), u = el && el.closest("[data-unit]"); return { under: u ? u.dataset.unit : null, unit: maps.clients.get("c1").unit };`));
    }
    /* (check round 7) AA-1: a tap in the margin beside her row, then two on the row (150, 360 ms); AA-2: four quick taps on the row (360, 150, 150 ms): nothing */
    const taps = async (pts, gaps) => { for (let k = 0; k < pts.length; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pts[k].x, y: pts[k].y, id: k + 1 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); if (k < pts.length - 1) await sleep(gaps[k]); } await sleep(600); };
    out.aa = [];
    const aim = (client, sel) => ev(`localStorage.removeItem("fiala.clock"); (await import("/app/util.js")).setClockPick(null); __seed({ client: ${client}, view: ${client ? '"client"' : '"clients"'}, t: { time: "17:30" } }); await __wait(400);
      fns.showUnitsTime(); await __wait(300); window.scrollTo(0, 0); const tr = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(), ty = tr.top + tr.height / 2;
      fns.showSettings(); await __wait(300); window.scrollTo(0, 0); await __wait(50); const rr = $(${client ? '"meUnits"' : '"setUnits"'}).getBoundingClientRect(); window.scrollTo(0, Math.max(0, rr.top + rr.height / 2 - ty)); await __wait(200);
      const r = $(${client ? '"meUnits"' : '"setUnits"'}).getBoundingClientRect(); return { l: Math.round(r.left), x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), sy: scrollY };`);   /* Settings scrolled so the row lies over that tick row of the page it opens */
    for (const name of ["margin", "four"]) {
      const r = await aim(true, '#meUnitSeg [data-unit="kg"]');
      if (name === "margin") await taps([{ x: 3, y: r.y }, { x: r.l + 5, y: r.y }, { x: r.l + 5, y: r.y }], [150, 360]);
      else await taps([r, r, r, r], [360, 150, 150]);
      const q = name === "margin" ? { x: r.l + 5, y: r.y } : { x: r.x, y: r.y };
      out.aa.push({ name, ...(await ev(`const el = document.elementFromPoint(${q.x}, ${q.y}), u = el && el.closest("[data-unit],[data-clock]"); return { under: u ? (u.dataset.unit || u.dataset.clock) : null, unit: maps.clients.get("c1").unit, clock: localStorage.getItem("fiala.clock") };`)) });
    }
    /* (check round 8, AB-1) a tap in the gap above Time after a pause, then Kilograms 300 ms on: ticks */
    { const r = await aim(true, '#meUnitSeg [data-unit="kg"]'); await taps([r], []); await sleep(800);
      const gap = await ev(`const h = $("utClockHead").getBoundingClientRect(); return { x: Math.round(h.left + 60), y: Math.round(h.top - 10) };`);
      const kg = await ev(`const r = $("meUnitSeg").querySelector('[data-unit="kg"]').getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };`);
      await taps([gap, kg], [300]); out.missTap = await ev(`return maps.clients.get("c1").unit;`); }
    /* (check round 9, AC-1) the row tapped, 3 s of reading, a sloppy tap that moves 20 px (no click), then three taps on Kilograms 0.5 s apart: the first ticks */
    { const r = await aim(true, '#meUnitSeg [data-unit="kg"]'); await taps([r], []); await sleep(3000);
      await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: r.x, y: r.y, id: 9 }] }); for (let k = 1; k <= 4; k++) { await sleep(20); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: r.x, y: r.y + k * 5, id: 9 }] }); } await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(300);
      const units = []; for (let k = 0; k < 3; k++) { await taps([r], []); units.push(await ev(`return maps.clients.get("c1").unit;`)); await sleep(-140 + 500); }
      out.sloppy = units; }
    /* (check round 10, AD-1) the page stuck 1.5 s right after the opening tap: five taps on the row 350 ms apart, made while Settings still showed, handled after the stall: nothing */
    { const r = await aim(true, '#meUnitSeg [data-unit="kg"]');
      await ev(`const once = () => { $("meUnits").removeEventListener("click", once); const t = performance.now(); while (performance.now() - t < 1500) {} }; $("meUnits").addEventListener("click", once); return true;`);
      for (let k = 0; k < 5; k++) { const pt = { x: r.x + (k % 2 ? 3 : -2), y: r.y }; p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id: 20 + k }] }); setTimeout(() => p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }), 60); await sleep(350); }
      await sleep(3000); out.stall = await ev(`return { unit: maps.clients.get("c1").unit, open: fns.settingsPage().open };`); }
    /* (check round 8, AB-3) a long task begun as the page opens: the second tap of a slow double tap (410 ms) dispatched late still ticks nothing */
    { const r = await aim(true, '#meUnitSeg [data-unit="kg"]');
      await ev(`const once = () => { document.removeEventListener("click", once, true); setTimeout(() => { const t = performance.now(); while (performance.now() - t < 650) {} }, 0); }; document.addEventListener("click", once, true); return true;`);
      await taps([r, r], [410]); await sleep(900); out.busy = await ev(`return maps.clients.get("c1").unit;`); }
  } else {
    const click = async (pt, n = 1) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: n }); await sleep(40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: n }); };
    out.v2 = [];
    for (const gap of [250, 400, 900]) {   /* 900: a Mac set to a slower Double-click speed (check round 3, W-1) */
      const pt = await ev(`localStorage.removeItem("fiala.clock"); (await import("/app/util.js")).setClockPick(null); __seed({ client: false, view: "clients" }); await __wait(400); fns.showSettings(); await __wait(300); window.scrollTo(0, 1e5); await __wait(200); const r = $("setUnits").getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };`);
      await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y });
      await click(pt, 1); await sleep(gap); await click(pt, 2); await sleep(500);
      const under = await ev(`const r = ${JSON.stringify(pt)}, el = document.elementFromPoint(r.x, r.y); return el && el.closest("[data-clock]") ? el.closest("[data-clock]").dataset.clock : null;`);
      out.v2.push({ gap, under, open: await ev(`return fns.settingsPage().open;`), clock: await ev(`return localStorage.getItem("fiala.clock");`) });
    }
    await sleep(700); { const r = await ev(`const r = $("clockSeg").querySelector('[data-clock="24"]').getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };`); await click(r, 1); await sleep(400); }
    out.later = await ev(`return localStorage.getItem("fiala.clock");`);
    /* (check round 4's question) a deliberate 12-Hour then 24-Hour, the second counted as a double click (a Mac that counts by time alone): each ticks */
    await ev(`localStorage.removeItem("fiala.clock"); (await import("/app/util.js")).setClockPick(null); __seed({ client: false, view: "clients" }); await __wait(400); fns.showSettings(); await __wait(300); window.scrollTo(0, 0); await __wait(200); return true;`);
    { const row = await ev(`const r = $("setUnits").getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };`); await click(row, 1); await sleep(800);
      const at = (n) => ev(`const r = $("clockSeg").querySelector('[data-clock="${n}"]').getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };`);
      const seq = []; for (const [n, c] of [["24", 1], ["12", 2], ["24", 3]]) { await click(await at(n), c); await sleep(250); seq.push(await ev(`return localStorage.getItem("fiala.clock");`)); }
      out.quick = seq; }
    /* (check round 5, Y-2) the row clicked, then 24-Hour far from it, counted 2 (a Mac counting by time alone), 500 ms on: it ticks */
    { await ev(`localStorage.removeItem("fiala.clock"); (await import("/app/util.js")).setClockPick(null); __seed({ client: false, view: "clients" }); await __wait(400); fns.showSettings(); await __wait(300); window.scrollTo(0, 0); await __wait(200); return true;`);
      const row = await ev(`const r = $("setUnits").getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };`); await click(row, 1); await sleep(500);
      const t = await ev(`const r = $("clockSeg").querySelector('[data-clock="24"]').getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };`); await click(t, 2); await sleep(400);
      out.far = { apart: Math.round(Math.hypot(row.x - t.x, row.y - t.y)), clock: await ev(`return localStorage.getItem("fiala.clock");`) }; }
    /* (check round 5, Y-1) a tick made, a message banner opened over the page, its dim double clicked over the other row (and over Kilograms in her app): nothing */
    const AG = { zone: { state: "deny", at: "2026-11-18T08:00:00.000Z", by: "client" }, health: { state: "agreed", at: "2026-11-30T18:00:00.000Z", by: "client" }, share: { state: "allow", at: "2026-11-30T18:01:00.000Z", by: "client" } };
    out.dim = [];
    for (const [client, sel] of [[false, '#clockSeg [data-clock="12"]'], [true, '#meUnitSeg [data-unit="kg"]']]) {
      await ev(`try { fns.bnHide(false); } catch (_) {} await __wait(450); localStorage.removeItem("fiala.clock"); (await import("/app/util.js")).setClockPick(null); __seed({ client: ${client}, view: ${client ? '"client"' : '"clients"'}, c: { choices: ${JSON.stringify(AG)} } }); const t1 = maps.trainings.get("t1"); t1.rows[0].posts = [{ id: "p0", at: new Date(Date.now() - 3600000).toISOString(), by: "client", text: "Is this deep enough?" }]; t1.rows[0].answers = [{ id: "a0", at: new Date(Date.now() - 3500000).toISOString(), text: "Yes." }];
        i.set({ syncedOnce: true }); fns.render(); await __wait(250); fns.bnNews(); await __wait(100); fns.showSettings(); await __wait(300); window.scrollTo(0, 0); await __wait(100); return true;`);
      const row = await ev(`const r = $(${client ? '"meUnits"' : '"setUnits"'}).getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };`); await click(row, 1); await sleep(700);
      const t24 = await ev(`const r = $("clockSeg").querySelector('[data-clock="24"]').getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };`); await click(t24, 1); await sleep(400);
      await ev(`const t1 = maps.trainings.get("t1"); if (${client}) t1.rows[0].answers = [...t1.rows[0].answers, { id: "a" + Date.now(), at: new Date(Date.now() - 2000).toISOString(), text: "Go a little deeper next set please." }]; else t1.rows[0].posts = [...t1.rows[0].posts, { id: "p" + Date.now(), at: new Date(Date.now() - 2000).toISOString(), by: "client", text: "And this one?" }]; fns.bnNews(); await __wait(500); fns.bnExpand(); await __wait(500); return true;`);
      const tg = await ev(`const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };`);
      const shown = await ev(`return !!fns.bnState().open;`);
      await click(tg, 1); await sleep(400); await click(tg, 2); await sleep(500);
      out.dim.push({ client, shown, clock: await ev(`return localStorage.getItem("fiala.clock");`), unit: await ev(`return maps.clients.get("c1").unit;`) });
    }
    /* (check round 6, Z-1) a triple click on the row, 200 then 250 ms apart: his over 24-Hour, hers over Kilograms: nothing */
    const CLR = `localStorage.removeItem("fiala.clock"); (await import("/app/util.js")).setClockPick(null);`;
    const ptOf = (sel) => ev(`const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };`);
    out.triple = [];
    for (const [client, y] of [[false, 1e5], [true, 370]]) {
      await ev(`${CLR} __seed({ client: ${client}, view: ${client ? '"client"' : '"clients"'} }); await __wait(400); fns.showSettings(); await __wait(300); window.scrollTo(0, ${y}); await __wait(200); return true;`);
      const row = await ptOf(client ? "#meUnits" : "#setUnits"); await click(row, 1); await sleep(200); await click(row, 2); await sleep(250); await click(row, 3); await sleep(500);
      out.triple.push(await ev(`return { clock: localStorage.getItem("fiala.clock"), unit: maps.clients.get("c1").unit };`));
    }
    /* (check round 6, Z-2) after an eaten double click: Back, the row once, then 24-Hour far from it counted 2: ticks; and a click on the page's title, then 24-Hour counted 2: ticks */
    await ev(`${CLR} __seed({ client: false, view: "clients" }); await __wait(400); fns.showSettings(); await __wait(300); window.scrollTo(0, 1e5); await __wait(200); return true;`);
    { const row = await ptOf("#setUnits"); await click(row, 1); await sleep(300); await click(row, 2); await sleep(500);
      const eaten = await ev(`return localStorage.getItem("fiala.clock");`);
      await click(await ptOf("#back"), 1); await sleep(700); await ev(`window.scrollTo(0, 0); await __wait(200); return true;`);
      const row2 = await ptOf("#setUnits"); await click(row2, 1); await sleep(500); await click(await ptOf('#clockSeg [data-clock="24"]'), 2); await sleep(400);
      const after = await ev(`return localStorage.getItem("fiala.clock");`);
      await click(await ptOf("#vUnitsTime h1"), 1); await sleep(300); await click(await ptOf('#clockSeg [data-clock="12"]'), 2); await sleep(400);
      out.stuck = { eaten, after, title: await ev(`return localStorage.getItem("fiala.clock");`) }; }
    /* (check round 6, Z-3) a missed click on the Time heading, then 24-Hour at once, counted 2: ticks */
    await ev(`${CLR} __seed({ client: false, view: "clients" }); await __wait(400); fns.showSettings(); await __wait(300); window.scrollTo(0, 0); await __wait(200); return true;`);
    { await click(await ptOf("#setUnits"), 1); await sleep(700); await click(await ptOf("#utClockHead"), 1); await sleep(300); await click(await ptOf('#clockSeg [data-clock="24"]'), 2); await sleep(400);
      out.miss = await ev(`return localStorage.getItem("fiala.clock");`); }
    /* (check round 7, AA-1) a press 12 points beside his row, then two near its left edge (counted 1, 2, 3): nothing. v392: 12 points in from the edge, not 2: the 24-Hour row under it is its list's last, and with round corners 2 points in, 8 above its foot, lies in the list's corner, outside the row (the squircle corners of v391 and before covered it) */
    const aim = (client, sel) => ev(`localStorage.removeItem("fiala.clock"); (await import("/app/util.js")).setClockPick(null); __seed({ client: ${client}, view: ${client ? '"client"' : '"clients"'}, t: { time: "17:30" } }); await __wait(400);
      fns.showUnitsTime(); await __wait(300); window.scrollTo(0, 0); const tr = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(), ty = tr.top + tr.height / 2;
      fns.showSettings(); await __wait(300); window.scrollTo(0, 0); await __wait(50); const rr = $(${client ? '"meUnits"' : '"setUnits"'}).getBoundingClientRect(); window.scrollTo(0, Math.max(0, rr.top + rr.height / 2 - ty)); await __wait(200);
      const r = $(${client ? '"meUnits"' : '"setUnits"'}).getBoundingClientRect(); return { l: Math.round(r.left), x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), sy: scrollY };`);   /* Settings scrolled so the row lies over that tick row of the page it opens */
    { const r = await aim(false, '#clockSeg [data-clock="24"]');
      await click({ x: r.l - 12, y: r.y }, 1); await sleep(150); await click({ x: r.l + 12, y: r.y }, 2); await sleep(250); await click({ x: r.l + 12, y: r.y }, 3); await sleep(500);
      out.beside = await ev(`const el = document.elementFromPoint(${r.l + 12}, ${r.y}), u = el && el.closest("[data-unit],[data-clock]"); return { under: u ? (u.dataset.unit || u.dataset.clock) : null, clock: localStorage.getItem("fiala.clock") };`); }
    /* (check round 8, AB-1) a missed click just below 24-Hour after a 1.2 s pause, then 24-Hour counted 2: ticks */
    { const r = await aim(false, '#clockSeg [data-clock="24"]'); await click(r, 1); await sleep(1200);
      const t = await ev(`const r = $("clockSeg").querySelector('[data-clock="24"]').getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), b: Math.round(r.bottom) };`);
      await click({ x: t.x, y: t.b + 8 }, 1); await sleep(150); await click(t, 2); await sleep(400);
      out.missClick = await ev(`return localStorage.getItem("fiala.clock");`); }
    /* (check round 8, AB-2) a slow double click on the row (400 ms), then Space 1.5 s on: nothing ticked, no tick row holds the keyboard's place */
    { const r = await aim(false, '#clockSeg [data-clock="24"]'); await click(r, 1); await sleep(400); await click(r, 2); await sleep(1500);
      const focus = await ev(`const a = document.activeElement; return a && a.closest && a.closest("[data-clock],[data-unit]") ? "tick" : (a && a.id) || (a && a.tagName) || null;`);
      await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: " ", code: "Space", windowsVirtualKeyCode: 32, nativeVirtualKeyCode: 32, text: " " }); await sleep(30); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: " ", code: "Space", windowsVirtualKeyCode: 32, nativeVirtualKeyCode: 32 }); await sleep(400);
      out.space = { focus, clock: await ev(`return localStorage.getItem("fiala.clock");`) }; }
    /* (check round 9, AC-2) a slow double click on the row whose second press slides 9 points off before its release, then Space 1.5 s on: nothing ticked */
    { const r = await aim(false, '#clockSeg [data-clock="24"]'); await click(r, 1); await sleep(420);
      await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: r.x, y: r.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: r.x, y: r.y, button: "left", clickCount: 2 }); await sleep(40);
      const t = await ev(`const r = $("clockSeg").querySelector('[data-clock="24"]').getBoundingClientRect(); return { x: ${r.x}, y: Math.round(r.bottom + 9) };`);
      await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: t.x, y: t.y, button: "left" }); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: t.x, y: t.y, button: "left", clickCount: 2 }); await sleep(1500);
      const focus = await ev(`const a = document.activeElement; return a && a.closest && a.closest("[data-clock],[data-unit]") ? "tick" : (a && a.id) || (a && a.tagName) || null;`);
      await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: " ", code: "Space", windowsVirtualKeyCode: 32, nativeVirtualKeyCode: 32, text: " " }); await sleep(30); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: " ", code: "Space", windowsVirtualKeyCode: 32, nativeVirtualKeyCode: 32 }); await sleep(400);
      out.slid = { focus, clock: await ev(`return localStorage.getItem("fiala.clock");`) }; }
    /* her Settings in a Mac window, scrolled so her row lies over Kilograms: a slow double click switches nothing (W-1) */
    const hp = await ev(`localStorage.removeItem("fiala.clock"); (await import("/app/util.js")).setClockPick(null); __seed({ client: true, view: "client" }); await __wait(400); fns.showSettings(); await __wait(300); window.scrollTo(0, 370); await __wait(200); const r = $("meUnits").getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };`);
    await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: hp.x, y: hp.y }); await click(hp, 1); await sleep(900); await click(hp, 2); await sleep(500);
    out.her = await ev(`const el = document.elementFromPoint(${hp.x}, ${hp.y}), u = el && el.closest("[data-unit]"); return { under: u ? u.dataset.unit : null, unit: maps.clients.get("c1").unit, queued: !!(maps.pendingProfile.get("c1") && maps.pendingProfile.get("c1").has("unit")) };`);
  }
  return out;
}, WHICH !== "mac" ? { width: 402, height: 812, scale: 1, mobile: true, touch: true } : { width: 1024, height: 768, scale: 1, mobile: false, touch: false });
