// Run by look-v353.test.js in its own process. v353 (the owner's asks of 5 Dec 2026): "Ok show in both ... also in the chat, let me delete individual
// notes"; the note sheet's buttons "almost cut of ... Add slightly more padding so the buttons look centered". In headless Chrome (chrome-page.js: the
// real page, its CSS and app code, made-up people) on a 402-point phone, fingers as CDP's own touches: the note sheet's top (her sheet, his gym's,
// his exercise's with the With | Only you switch) and a touch and hold on a chat's bubbles (v346: one's own; v353: on his side, hers too).
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  const OPEN = (client, gym) => `(async () => { const i = __i, f = i.fns; if (f.closePosts) f.closePosts(); await __wait(100);
    __seed({ client: ${client}, view: ${gym ? '"client"' : '"training"'}, rows: [{ id: "a", label: "1", name: "Back squat", posts: [{ id: "herpost0001", at: new Date(Date.now() - 7200000).toISOString(), by: "client", text: "Felt my lower back round. Can you check?" }], answers: [{ id: "ans0000001", text: "Brace first.", at: new Date(Date.now() - 3600000).toISOString() }] }] }); await __wait(200);
    let t = i.maps.trainings.get("t1"); if (${gym}) { t = f.gymOf ? f.gymOf("c1") : null; if (!t) return { noGym: true }; if (!i.maps.trainings.has(t.id)) i.maps.trainings.set(t.id, t); }
    f.openPosts(t, { rows: t.rows }); await __wait(500); return true; })()`;
  const TOP = `(() => { const seg = document.getElementById("psSeg"), body = document.getElementById("psBody"), card = body.querySelector(".ps-card");
    return { x: __box(document.getElementById("psX")), go: __box(document.getElementById("psOk")), seg: seg && !seg.hidden ? __box(seg) : null, body: __box(body), card: __box(card) }; })()`;
  for (const [k, client, gym] of [["her", true, false], ["hisGym", false, true], ["his", false, false]]) await own("top_" + k, async () => { const o = await p.evalJs(OPEN(client, gym)); if (o && o.noGym) return o; return p.evalJs(TOP); });
  // a touch and hold on a bubble: the question after it (if any) at 300 ms and at 650 ms; or a finger that moves 20 points while it holds
  const BUBBLES = `[...document.querySelectorAll("#psBody .ps-chat .th-b")].map((e) => ({ text: e.textContent.trim(), box: __box(e), hold: e.classList.contains("th-hold") }))`;
  const ASK = `({ up: !document.getElementById("askSheet").hidden, title: document.getElementById("askTitle").textContent, text: document.getElementById("askText").textContent })`;
  const hold = async (b, moveBy = 0) => { const x = b.x + b.w / 2, y = b.y + b.h / 2;
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] });
    if (moveBy) { await sleep(100); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y + moveBy, id: 1 }] }); }
    await sleep(moveBy ? 200 : 300); const at300 = await p.evalJs(ASK); await sleep(350); const at650 = await p.evalJs(ASK);
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(300); return { at300: at300.up, at650 }; };
  const cancel = () => p.evalJs(`(async () => { if (!document.getElementById("askSheet").hidden) { await __wait(400); document.getElementById("askNo").click(); } await __wait(300); return true; })()`);
  await own("holds_his", async () => { await p.evalJs(OPEN(false, false)); const bs = await p.evalJs(BUBBLES); const hers = bs.find((b) => /^Jane:/.test(b.text)), mine = bs.find((b) => /^You:/.test(b.text));
    const r = { bubbles: bs.map((b) => b.text.slice(0, 20) + (b.hold ? " (hold)" : "")) };
    if (hers) { r.hers = await hold(hers.box); await cancel(); r.hersMoved = await hold(hers.box, 20); await cancel(); }
    if (mine) { r.mine = await hold(mine.box); await cancel(); }
    if (hers) { await hold(hers.box); r.del = await p.evalJs(`(async () => { await __wait(400); document.getElementById("askYes").click(); await __wait(600); return { posts: (__i.maps.trainings.get("t1").rows[0].posts || []).map((x) => x.id), chat: [...document.querySelectorAll("#psBody .ps-chat .th-b")].map((e) => e.textContent.trim().slice(0, 20)) }; })()`); }
    return r; });
  await own("holds_her", async () => { await p.evalJs(OPEN(true, false)); const bs = await p.evalJs(BUBBLES); const mine = bs.find((b) => /^You:/.test(b.text)), his = bs.find((b) => /^Michal:/.test(b.text));
    const r = { bubbles: bs.map((b) => b.text.slice(0, 20) + (b.hold ? " (hold)" : "")) };
    if (mine) { r.mine = await hold(mine.box); await cancel(); }
    if (his) { r.his = await hold(his.box); await cancel(); }
    return r; });
  await p.evalJs(`(() => { if (__i.fns.closePosts) __i.fns.closePosts(); return true; })()`);
  return out;
});
