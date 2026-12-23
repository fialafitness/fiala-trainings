// Run by foot-wait-v369.test.js in its own process. v369 (the owner's iPhone, 10 Dec 2026, a screenshot of Exercise 3 opened for a look in his Client
// view, under it "Finish Exercise 2 first" and Start this exercise: "Can we remove the line finish exercise 1 first ... I think we don't need it and it
// will make the card shorter and cleaner", then "Get rid of it in all views"): a card still to come, opened for a look in the client's look, has no
// line saying which to finish first. Start this exercise stands alone under its boxes; with the warmup unfinished, where nothing is offered, the card
// has no foot and ends under its boxes; a superset's last panel keeps 10 points to the card's edge, as at its sides (check round 1, R1-1). In headless Chrome (chrome-page.js: the real page, its CSS and app code, made-up people) on a 402-point phone,
// dark, his Client view, the card opened by a touch on its name as he opens it.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  const look = async (kind) => { const warm = kind !== "his", ss = kind === "superset", key = ss ? "2" : "3";
    await p.evalJs(`(async () => { __seed({ view: "training", rows: [
        ...(${warm} ? [{ id: "w", label: "W", name: "Bike", sets: 1, reps: "5 min" }] : []),
        { id: "a", label: "1", name: "Goblet squat", sets: 3, reps: "10", rest: "60 sec", ...(${warm} ? {} : { setsDone: 3, done: true, weights: ["35", "35", "35"], repsDone: ["10", "10", "10"] }) },
        ...(${ss} ? [{ id: "c", label: "2a", name: "Dumbbell Romanian deadlift", sets: 3, reps: "10", rest: "60 sec transition" }, { id: "e", label: "2b", name: "Lying leg curl", sets: 3, reps: "10", rest: "60 sec" }]
          : [{ id: "b", label: "2", name: "Dumbbell bench press", sets: 3, reps: "10", rest: "60 sec" }, { id: "c", label: "3", name: "Dumbbell Romanian deadlift", sets: 3, reps: "10", rest: "60 sec", weights: ["25"] }]),
        { id: "d", label: ${ss} ? "3" : "4", name: "Bent-over reverse fly", sets: 3, reps: "10", rest: "60 sec" }] });
      await __wait(200); __i.fns.setPreview(true); __i.set({ renderedTraining: null }); __i.fns.render(); await __wait(400);
      const b = document.querySelector('#rows .block[data-key="${key}"]'); b.scrollIntoView({ block: "center" }); await __wait(200); return true; })()`);
    const folded = await p.evalJs(`(() => { const b = document.querySelector('#rows .block[data-key="${key}"]'); const r = b.querySelector(".row .top").getBoundingClientRect(); return { ahead: b.classList.contains("ahead"), x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: folded.x, y: folded.y, id: 1 }] }); await sleep(60);
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(700);
    const r = await p.evalJs(`(() => { const b = document.querySelector('#rows .block[data-key="${key}"]'); if (!b) return null;
      const seen = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden";
      const group = b.querySelector(".group"), log = b.querySelector(".row .setlog"), foot = b.querySelector(".card-foot");
      return { client: __i.fns.previewOn(), peek: b.classList.contains("peek"), text: b.innerText, lines: b.querySelectorAll(".foot-wait").length,
        starts: [...b.querySelectorAll(".start-now")].filter(seen).map((x) => x.textContent), foot: seen(foot), footShows: foot ? [...foot.children].filter(seen).map((x) => x.className) : null,
        under: group && log ? Math.round((group.getBoundingClientRect().bottom - log.getBoundingClientRect().bottom) * 10) / 10 : null,
        height: group ? Math.round(group.getBoundingClientRect().height * 10) / 10 : null,
        panel: (() => { const rows = [...b.querySelectorAll(".row")], last = rows[rows.length - 1]; if (!group || !last) return null; const g = group.getBoundingClientRect(), cs = getComputedStyle(group), q = last.getBoundingClientRect();
          const qs = getComputedStyle(last); return { n: rows.length, below: Math.round((g.bottom - parseFloat(cs.borderBottomWidth) - q.bottom + parseFloat(qs.paddingBottom)) * 10) / 10, side: Math.round((q.left - g.left - parseFloat(cs.borderLeftWidth) + parseFloat(qs.paddingLeft)) * 10) / 10 }; })() }; })()`);   /* v393: the exercise's own room counts (no panel any more) */
    return { folded: folded.ahead, ...r };
  };
  await own("his", () => look("his"));                       // his screenshot: Exercise 1 done, Exercise 2 under way, Exercise 3 opened for a look
  await own("warm", () => look("warm"));                     // the warmup not done yet: nothing to offer on Exercise 3
  await own("superset", () => look("superset"));             // the same with a superset: Exercise 2, 2a and 2b, each on its own panel
  return out;
}, { width: 402, height: 874, scale: 2, dark: true });
