// Run by v370.test.js in its own process. v370 (his "Yes fix both", 10 Dec 2026, after the pictures in .claude/mockups/foot-wait-v369/):
// 1. v368's check round 2, R2-1: a larger Text Size chosen while a long note is open (iOS: Settings or Control Center; back in the app, fitText reads
//    the hidden probe on visibilitychange and sets the root size) grows the note's box too; it kept its height and hid the note's last lines inside it.
//    The probe's size is set as Dynamic Type would (17 -> 21 px), then visibilitychange, as the reviewer's scene did; then back to 17.
// 2. A template's superset (his Coach view; a template has no Client view, so the second look, set by setPreview, only draws its cards as the
//    client sees cards) keeps 10 points under its last panel, as at its sides; it sat on the card's edge (a template has no card foot).
// In headless Chrome (chrome-page.js: the real page, its CSS and app code, made-up people) on a 402-point phone.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LONG = Array.from({ length: 26 }, (_, k) => "Row " + (k + 1) + " of the plan: keep the bar close to the shins and brace hard before each pull from the floor.").join("\n");
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  const BOX = `(() => { const b = document.getElementById("cNotes"); return { page: __i.fns.settingsPage().open || "", h: b.clientHeight, full: b.scrollHeight, y: Math.round(scrollY), root: document.documentElement.style.fontSize || "", focused: document.activeElement === b }; })()`;
  const SIZE = (px) => `(async () => { document.getElementById("typeProbe").style.fontSize = "${px}"; document.dispatchEvent(new Event("visibilitychange")); await __wait(500); return true; })()`;

  // a long note of his own (Coaching, Only you), read in the middle with no keyboard, then a larger Text Size, then back
  await own("textSize", async () => {
    await p.evalJs(`(async () => { const i = __i, f = i.fns; const at = new Date(Date.now() - 60000).toISOString();
      __seed({ view: "client", c: { notes: { log: [{ id: "notelong01", at, text: ${JSON.stringify(LONG)} }] } }, t: { title: "Back & Bicep" }, rows: [{ id: "a", label: "1", name: "Neutral-grip pull-up" }] });
      i.set({ tab: "notes" }); f.render(); await __wait(250); document.getElementById("tileNotes").click(); await __wait(300); document.querySelector('#coachSeg button[data-side="own"]').click(); await __wait(300);
      [...document.querySelectorAll("#noteList button.co-row")].find((x) => /Row 1 of the plan/.test(x.textContent)).click(); await __wait(700);
      window.scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) * 0.6)); await __wait(300); return true; })()`);
    const start = await p.evalJs(BOX);
    await p.evalJs(SIZE("21px")); const bigger = await p.evalJs(BOX);
    await p.evalJs(SIZE("17px")); const back = await p.evalJs(BOX);
    return { start, bigger, back };
  });

  // a template's superset: where its last panel ends, against its sides, in his Coach view, and drawn as the client sees cards (set by script)
  await own("template", async () => {
    const TID = await p.evalJs(`(async () => { const m = await import("/app/model.js"); return m.TEMPLATES_ID; })()`);
    const base = { sets: 3, reps: "10", rest: "60 sec" }, res = {};
    for (const preview of [false, true]) {
      await p.evalJs(`(async () => { __seed({ rows: ${JSON.stringify([{ id: "a", label: "1", name: "Goblet squat", ...base }, { id: "c", label: "2a", name: "Dumbbell Romanian deadlift", ...base }, { id: "e", label: "2b", name: "Lying leg curl", ...base }, { id: "f", label: "3", name: "Bent-over reverse fly", ...base }])} });
        const t = __i.maps.trainings.get("t1"); t.clientId = ${JSON.stringify(TID)}; __i.maps.clients.set(${JSON.stringify(TID)}, { id: ${JSON.stringify(TID)}, name: "Templates" }); await __wait(100);
        ${preview ? "__i.fns.setPreview(true);" : ""} __i.set({ renderedTraining: null }); __i.fns.render(); await __wait(500); return true; })()`);
      res[preview ? "clientLook" : "coach"] = await p.evalJs(`(() => { const row = document.querySelector('#rows .row[data-id="e"]'); if (!row) return null; const b = row.closest(".block"), g = b.querySelector(".group"), cs = getComputedStyle(g), bw = parseFloat(cs.borderBottomWidth), gr = g.getBoundingClientRect(), rr = row.getBoundingClientRect(), f = (v) => Math.round(v * 10) / 10;
        const one = document.querySelector('#rows .block[data-key="3"] .group'), oneRow = one && one.querySelector(".row");
        return { tpl: document.getElementById("vTraining").classList.contains("tpl"), multi: g.classList.contains("multi"), below: f(gr.bottom - bw - rr.bottom + parseFloat(getComputedStyle(row).paddingBottom)), side: f(rr.left - gr.left - bw + parseFloat(getComputedStyle(row).paddingLeft)),   /* v393: the exercise's own room counts (no panel any more: its words and boxes, not a panel's edge) */
          single: one && oneRow ? f(one.getBoundingClientRect().bottom - parseFloat(getComputedStyle(one).borderBottomWidth) - oneRow.getBoundingClientRect().bottom) : null }; })()`);
    }
    return res;
  });
  return out;
}, { width: 402, height: 874, scale: 2, dark: true });
