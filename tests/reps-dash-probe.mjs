// Run by reps-dash.test.js: the dash key of the row over the number pad, by real taps on the real page (headless Chrome); what the box holds, where its
// cursor stands, what the workout keeps. The number pad itself is not here (another program on an iPhone): its keys are typed in by insertText, and a
// number the pad hands over late is one the page itself types 60 ms after the tap on the dash (by the page's own clock, so a busy Mac changes nothing).
// Made-up people only.
import { runScene } from "./chrome-page.js";
const width = Number(process.argv[2]) || 402;
await runScene(async (p) => {
  const o = {}, DASH = "\u2013", BOX = `document.querySelector('#rows .row[data-id="b"] input.reps')`;
  await p.evalJs(`__seed({ t: { title: "Lower body" }, rows: [{ id: "a", label: "1", name: "Goblet squat", reps: "10" }, { id: "b", label: "2", name: "Front foot elevated lunge", sets: 4, reps: "", rest: "60 sec", tempo: "3010", weights: ["BW"], repsDone: ["10"], setsDone: 1 }] })`);
  const wait = (ms) => p.evalJs(`__wait(${ms})`), type = async (s) => { for (const c of s) await p.send("Input.insertText", { text: c }); };
  const key = async (n) => {
    const b = await p.evalJs(`(() => { const k = [...document.querySelectorAll("#kbbar .kb-chips button")].find((x) => x.textContent === ${JSON.stringify(n)}); return k ? __box(k) : null; })()`); if (!b) throw new Error("no key " + n);
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: b.x + b.w / 2, y: b.y + b.h / 2 }] }); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await wait(40);
  };
  const start = async (v) => { await p.evalJs(`(() => { const i = ${BOX}; i.focus(); i.value = ${JSON.stringify(v)}; i.dispatchEvent(new Event("input", { bubbles: true })); i.setSelectionRange(i.value.length, i.value.length); })()`); await wait(20); };
  const state = () => p.evalJs(`(() => { const i = ${BOX}; return [i.value, i.selectionStart, window.__i.maps.trainings.get("t1").rows[1].reps, document.activeElement === i]; })()`);
  const late = (c, ms = 60) => p.evalJs(`(() => { document.addEventListener("click", () => setTimeout(() => document.execCommand("insertText", false, ${JSON.stringify(c)}), ${ms}), { once: true, capture: true }); })()`);
  const run = async (from, ...steps) => { await start(from); for (const s of steps) await (s.key ? key(s.key) : s.wait ? wait(s.wait) : s.late ? late(s.late, s.ms) : type(s)); return state(); }, D = { key: DASH }, IN = { wait: 90 };
  await start(""); await wait(150);
  o.row = await p.evalJs(`(() => { const k = document.getElementById("kbbar"), c = k.querySelector(".kb-chips"), all = [k.querySelector(".kb-mode"), ...c.children, k.querySelector(".kb-next"), k.querySelector(".kb-done")].filter((b) => !b.hidden), B = all.map((b) => b.getBoundingClientRect());
    return { keys: [...c.children].map((b) => b.textContent), name: c.children[0].getAttribute("aria-label"), w: [B[0].width, B[1].width], h: [B[0].height, B[1].height], over: c.scrollWidth - c.clientWidth, out: B.filter((r) => r.left < 0 || r.right > innerWidth).length, touch: B.some((r, i) => i && r.left < B[i - 1].right) }; })()`);
  o.range = await run("", "8", D, "10"); o.two = await run("", "12", D, "15");
  o.side = await run("", "8", { key: "/ side" }, D, "10"); o.sideAfter = await run("", "8", D, "10", { key: "/ side" });
  o.sec = await run("", "30", { key: "sec" }, D, "45"); o.secAfter = await run("", "30", D, "45", { key: "sec" });
  o.twice = await run("", "8", D, D, "10"); o.typed = await run("8-10", D); o.words = await run("8 reps", D, "10"); o.amrap = await run("AMRAP", D);
  await start("810"); await p.evalJs(`${BOX}.setSelectionRange(1, 1)`); await key(DASH); o.between = await state();
  const at = async (v, a, z, then = "") => { await start(v); await p.evalJs(`${BOX}.setSelectionRange(${a}, ${z})`); await key(DASH); await type(then); return state(); };
  o.beside = await at("8\u201310", 1, 1); o.besideTyped = await at("8 - 10", 1, 1); o.over = await at("8-10", 1, 2);   // the cursor right before a dash; the dash itself selected
  o.gap = [await at("30 sec", 3, 3, "45"), await at("40 m", 3, 3, "60"), await at("8 / side", 2, 2, "10")];   // the cursor between the space and what follows it
  o.picked = [await at("810\u201312", 1, 3), await at("8 / side\u201310", 1, 8)]; o.dot = [await run("", "8.", D, "10"), await run("", "8,", D, "10"), await at("30. sec", 3, 3, "45"), await run("2.5", D, "3"), await at("8.\u201310", 2, 2), await at("8.5\u20139.5", 2, 3), await at("8. ", 3, 3)];   // digits selected right before a dash already there; a point typed by mistake after the number, never one inside it: with nothing after it, before a dash already there, with a digit selected between the two, a space typed after it
  o.none = await run("", D, { wait: 350 });
  o.late = await run("", { late: "8" }, D, IN, "10");                                // the pad's 8 handed over after the tap on the dash
  await start("12"); await p.evalJs(`${BOX}.select()`); await late("8"); await key(DASH); await wait(90); await type("10"); o.lateOver = await state();   // typed over what was there, all of it selected
  o.lateTwice = await run("", D, { late: "8" }, D, IN, "10"); o.afterwards = await run("", D, { wait: 350 }, "8", "10");   // a number a third of a second later is a new one
  o.late200 = await run("", { late: "8", ms: 200 }, D, { wait: 230 }, "10");
  await start("8"); await p.evalJs(`(() => { ${BOX}.setSelectionRange(0, 0); const k = (n) => [...document.querySelectorAll("#kbbar .kb-chips button")].find((x) => x.textContent === n); k(${JSON.stringify(DASH)}).click(); k("/ side").click(); })()`); await wait(300); o.ownKey = await state();   // the dash waiting for a number, then the row's own "/ side" at once
  o.others = {};
  for (const [n, sel] of [["weight", ".setlog input.w"], ["reps", ".setlog input.rp"], ["rest", "input.rest"], ["tempo", "input.tempo"]]) { await p.evalJs(`(() => { const i = document.querySelector('#rows .row[data-id="b"] ${sel}'); if (i) i.focus(); })()`); await wait(60); o.others[n] = await p.evalJs(`[!!document.activeElement.closest('.row[data-id="b"]'), document.querySelectorAll("#kbbar .kb-dash").length]`); }
  // the row at the phone's own Text Size and at the largest: how far each key's words stand from its edges, at the least, and how much of the row does not fit (it slides sideways)
  o.sizes = {};
  for (const w of [320, 375, 402]) for (const rem of [16, 24]) {
    await p.send("Emulation.setDeviceMetricsOverride", { width: w, height: 800, deviceScaleFactor: 3, mobile: true }); await wait(120);
    o.sizes[w + "/" + rem] = await p.evalJs(`(async () => { ${BOX}.blur(); await __wait(120); ${BOX}.focus(); await __wait(40); document.documentElement.style.fontSize = "${rem}px"; await __wait(30); const c = document.querySelector("#kbbar .kb-chips");
      const keys = [...c.children].map((b) => { const r = b.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(b); const t = g.getBoundingClientRect(); return [Math.round(r.width), Math.min(t.left - r.left, r.right - t.right)]; }); return { widths: keys.map((k) => k[0]), air: Math.round(Math.min(...keys.map((k) => k[1])) * 10) / 10, slides: c.scrollWidth - c.clientWidth }; })()`);
  }
  return o;
}, { width });
