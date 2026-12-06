// Run by look-v344.test.js in its own process. v344 (the owner's asks of 4 Dec 2026): the message banner at the top, and its check rounds 6 and 7,
// in headless Chrome (chrome-page.js: the real page, its CSS and app code, made-up people) on a 402-point phone, its fingers real touches (CDP):
// where the banner sits (with and without the clock strip's safe area), the opened message's words taking a swipe up unless they really
// scroll (bnFit, fitted again as their size changes), and a client's answer from her banner on an exercise already holding 20.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  const inset = (top, bottom) => p.send("Emulation.setSafeAreaInsetsOverride", { insets: { top, topMax: top, bottom, bottomMax: bottom, left: 0, right: 0 } });
  // a finger: down at the first point, moved through the others (a frame apart), lifted
  const finger = async (pts) => {
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pts[0][0], y: pts[0][1], id: 1 }] });
    for (const [x, y] of pts.slice(1)) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y, id: 1 }] }); await sleep(16); }
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(500);
  };
  const up = (b) => { const x = b.x + b.w / 2, y = b.y + Math.min(b.h / 2, 12); return [[x, y], [x, y - 10], [x, y - 25], [x, y - 45], [x, y - 70], [x, y - 90]]; };
  // the coach's page of a made-up client; her note on the exercise comes in while the app is open: the banner
  const SHOW = (text) => `(async () => { const i = __i;
    if (i.fns.bnHide) i.fns.bnHide(false); await __wait(400);   /* the last scene's banner away (it outlives a reset) */
    __seed({ view: "client" }); i.set({ syncedOnce: true }); await __wait(100); if (i.fns.bnNews) i.fns.bnNews();
    const t = i.maps.trainings.get("t1"); t.rows[0].posts = [{ id: "post" + Math.random().toString(36).slice(2, 9), at: new Date().toISOString(), by: "client", text: ${JSON.stringify("@@")} }];
    i.fns.render(); await __wait(50); if (i.fns.bnNews) i.fns.bnNews(); await __wait(600);
    const b = document.getElementById("msgBanner"); return { cur: i.fns.bnState ? i.fns.bnState().cur : null, shown: !b.hidden, box: __box(b) }; })()`.replace(JSON.stringify("@@"), JSON.stringify(text));
  const OPEN = `(async () => { if (__i.fns.bnExpand) __i.fns.bnExpand(); await __wait(400); return true; })()`;
  const WORDS = `(() => { const f = document.getElementById("mbFull"), cs = getComputedStyle(f); return { box: __box(f), touch: cs.touchAction, overflow: cs.overflowY, scrolls: f.scrollHeight > f.clientHeight + 1, top: f.scrollTop }; })()`;
  const STATE = `(() => { const s = __i.fns.bnState ? __i.fns.bnState() : {}; return { cur: s.cur || null, open: !!s.open, hidden: document.getElementById("msgBanner").hidden }; })()`;
  // where it sits: an iPhone's home-screen app has the clock strip's safe area (62 points on a 402-point phone), a computer's window none
  await own("place", async () => {
    await inset(62, 34); const strip = await p.evalJs(SHOW("Felt my lower back round. Can you check?"));
    const away = await p.evalJs(`(async () => { const b = document.getElementById("msgBanner"); b.style.transition = "none"; b.classList.remove("in"); await __wait(50); const r = __box(b); b.classList.add("in"); await __wait(50); b.style.transition = ""; return r; })()`);
    await inset(0, 0); await sleep(100); const none = await p.evalJs(SHOW("Felt my lower back round. Can you check?"));
    return { strip, away, none };
  });
  // a short message, opened: its words take the swipe up, which closes it
  await own("short", async () => {
    await p.evalJs(SHOW("Felt my lower back round. Can you check?")); await p.evalJs(OPEN);
    const words = await p.evalJs(WORDS), before = await p.evalJs(STATE);
    await finger(up(words.box)); return { words, before, after: await p.evalJs(STATE) };
  });
  // a long one: its words scroll, so a swipe over them scrolls them and the message stays open
  await own("long", async () => {
    await p.evalJs(SHOW(Array.from({ length: 40 }, (_, k) => "Line " + (k + 1) + " of a long message about the bar path.").join("\n"))); await p.evalJs(OPEN);
    const words = await p.evalJs(WORDS);
    await finger(up(words.box)); return { words, after: await p.evalJs(STATE), wordsAfter: await p.evalJs(WORDS) };
  });
  // the keyboard up (body.typing: the words get 22% of the height) and gone again: a message of ten lines scrolls, then fits and takes the swipe
  await own("refit", async () => {
    await p.evalJs(SHOW(Array.from({ length: 10 }, (_, k) => "Line " + (k + 1) + " about the bar path.").join("\n"))); await p.evalJs(OPEN);
    const open = await p.evalJs(WORDS);
    await p.evalJs(`(async () => { document.body.classList.add("typing"); await __wait(200); return true; })()`); const typing = await p.evalJs(WORDS);
    await p.evalJs(`(async () => { document.body.classList.remove("typing"); await __wait(200); return true; })()`); const gone = await p.evalJs(WORDS);
    await finger(up(gone.box)); return { open, typing, gone, after: await p.evalJs(STATE) };
  });
  // her answer from her banner (his answer came in) on an exercise already holding 20 of her notes: kept as her draft, her sheet opens at its foot
  await own("full", () => p.evalJs(`(async () => { const i = __i;
    const at = (k) => new Date(Date.now() - (60 - k) * 60000).toISOString();
    const posts = Array.from({ length: 20 }, (_, k) => ({ id: "herpost" + String(k).padStart(4, "0"), at: at(k), by: "client", text: "Set " + (k + 1) + " felt heavy on the way up, should I drop the weight a little next time?" }));
    if (i.fns.bnHide) i.fns.bnHide(false); await __wait(400);
    __seed({ client: true, view: "client", rows: [{ id: "a", label: "1", name: "Barbell bench press", posts }] }); i.set({ syncedOnce: true, tab: "workouts" }); await __wait(100); i.fns.bnNews();
    const t = i.maps.trainings.get("t1"); t.rows[0].answers = [{ id: "ans0000001", text: "Drop 10 lb and keep the bar path straight.", at: new Date().toISOString() }];
    i.fns.render(); await __wait(50); i.fns.bnNews(); await __wait(600);
    const o = { cur: i.fns.bnState().cur }; i.fns.bnExpand(); await __wait(400);
    const ta = document.getElementById("mbText"); o.placeholder = ta.placeholder; ta.value = "Will do, thanks!"; ta.dispatchEvent(new Event("input"));
    i.fns.bnAnswer(); await __wait(500);
    const sh = document.getElementById("postSheet"), pb = document.getElementById("psBody"), why = pb.querySelector(".ps-full");
    const draft = (() => { try { return i.fns.chatDraft ? i.fns.chatDraft("t1/a") : null; } catch (_) { return null; } })();
    return { ...o, sheet: !sh.hidden, scrollTop: pb.scrollTop, scrollHeight: pb.scrollHeight, clientHeight: pb.clientHeight, body: __box(pb), why: why ? why.textContent : null, whyBox: __box(why), draft, posts: t.rows[0].posts.length }; })()`));
  return out;
});
