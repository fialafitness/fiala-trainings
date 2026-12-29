// Run by chat-v346-rounds.test.js in its own process. v346's check rounds 10-12 on the note sheet's chat, in headless Chrome (chrome-page.js:
// the real page, its CSS and app code, made-up people) on a 402-point phone: the card's dot after a chat read and switched away from (round 10
// F1), her "Not sent" video deleted (F3), See note on a superset whose only note is his private one on the second exercise (F4), words and a
// video waiting in the first-note box when the other person writes, and back when the chat empties (F5, round 11 G2, round 12 H1), and a sent
// video's picked-file address let go (G3). A video picked on the phone is seeded as the app keeps one (its file, its length, its address).
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  await p.evalJs(`window.__at = (k) => new Date(Date.now() - (90 - k) * 60000).toISOString();
    window.__fresh = async (o) => { const f = __i.fns; if (f.closePosts) f.closePosts(); await __wait(50); __seed(o); await __wait(200); return true; };
    window.__dot = () => { const b = [...document.querySelectorAll("#rows .block button")].find((x) => /See note|Add note|Note or video/.test(x.textContent)); const d = b && b.querySelector("i.badge"); return b ? { text: b.textContent.trim(), dot: d ? (d.classList.contains("read") ? "purple" : "red") : null, ink: d ? getComputedStyle(d).backgroundColor : null } : null; };
    window.__ps = () => { const s = __i.fns.postSheetNow ? __i.fns.postSheetNow() : null; return s ? { rid: s.rid, chat: !!s.chat, own: !!s.own } : null; };
    window.__vid = (name) => { const file = new File([new Uint8Array(64)], name, { type: "video/quicktime" }); return { file, meta: { secs: 9, w: 1080, h: 1920 }, url: URL.createObjectURL(file), more: [] }; };
    true`);
  // round 10 F1: a superset, 1a holding something new (her note for him, his answer for her); See note opens 1a's chat, the name switched to 1b, X
  for (const who of ["his", "her"]) await own("f1_" + who, () => p.evalJs(`(async () => { const i = __i, client = ${who === "her"};
    await __fresh({ client, rows: [{ id: "a", label: "1a", name: "Back squat", posts: [{ id: "herpost0001", at: __at(1), by: "client", text: "Felt my lower back round. Can you check?" }], answers: client ? [{ id: "ans0000001", text: "Brace first.", at: __at(2) }] : [] }, { id: "b", label: "1b", name: "Leg curl" }] });
    const before = __dot(), btn = [...document.querySelectorAll("#rows .block button")].find((x) => /See note/.test(x.textContent));
    if (btn) btn.click(); await __wait(450); const opened = __ps();
    const sel = document.querySelector("#psBody .ps-card .ps-pick select"); if (sel) { sel.value = "b"; sel.dispatchEvent(new Event("change", { bubbles: true })); } await __wait(300); const switched = __ps();
    document.getElementById("psX").click(); await __wait(500);
    return { before, opened, switched, after: __dot(), red: __color("var(--danger)"), purple: __color("var(--brand)") }; })()`));
  // round 10 F3: her chat with one of her videos that could not go ("Not sent"); she deletes it
  await own("f3", () => p.evalJs(`(async () => { const i = __i;
    await __fresh({ client: true, rows: [{ id: "a", label: "1", name: "Back squat", posts: [{ id: "herpost0001", at: __at(1), by: "client", text: "Felt my lower back round. Can you check?" }, { id: "herlost0002", at: __at(5), by: "client", text: "", video: { secs: 9, w: 1080, h: 1920, type: "mp4" }, q: "lost", why: "prep" }], answers: [{ id: "ans0000001", text: "Brace first.", at: __at(10) }] }] });
    const t = i.maps.trainings.get("t1"); i.fns.openPosts(t, { rows: t.rows }); await __wait(450);
    const body = document.getElementById("psBody"), look = () => ({ notSent: [...body.querySelectorAll(".ps-meta.bad")].map((x) => x.textContent), deletes: body.querySelectorAll("button.ps-del").length, posts: (i.maps.trainings.get("t1").rows[0].posts || []).map((x) => x.id) });
    const before = look(), del = body.querySelector("button.ps-del"); if (del) del.click(); await __wait(450);
    const ask = !document.getElementById("askSheet").hidden ? document.getElementById("askTitle").textContent : null;
    document.getElementById("askYes").click(); await __wait(600);
    return { before, ask, after: look(), sheet: !document.getElementById("postSheet").hidden }; })()`));
  // round 10 F4: his superset, nothing on 1a, his own private note on 1b; See note on the card
  await own("f4", () => p.evalJs(`(async () => { const i = __i;
    await __fresh({ rows: [{ id: "a", label: "1a", name: "Back squat" }, { id: "b", label: "1b", name: "Leg curl" }], c: { notes: { log: [{ id: "n1", at: __at(1), text: "Watch her left knee.", workout: { id: "t1", title: "Upper body", date: i.fns.today() }, ex: { id: "b", name: "Leg curl" } }] } } });
    const card = __dot(), btn = [...document.querySelectorAll("#rows .block button")].find((x) => /See note/.test(x.textContent)); if (btn) btn.click(); await __wait(500);
    const seg = document.getElementById("psSeg"), pick = document.querySelector("#psBody .ps-pick select");
    return { card, ps: __ps(), title: document.getElementById("psTitle").textContent, body: document.getElementById("psBody").textContent, side: seg && !seg.hidden ? [...seg.querySelectorAll("button")].filter((b) => b.getAttribute("aria-checked") === "true").map((b) => b.dataset.side) : null, pick: pick ? pick.value : null }; })()`));
  // round 10 F5, round 11 G2, round 12 H1: words and a picked video left in the first-note box; the other one writes on that exercise; then the chat empties
  for (const who of ["his", "her"]) await own("f5_" + who, () => p.evalJs(`(async () => { const i = __i, f = i.fns, client = ${who === "her"};
    await __fresh({ client, rows: [{ id: "a", label: "1", name: "Back squat" }] });
    const t = () => i.maps.trainings.get("t1"), r = () => t().rows[0];
    f.openPosts(t(), { rows: [r()] }); await __wait(400); const s0 = f.postSheetNow(); const first = { chat: !!s0.chat, box: !!s0.ta };
    s0.ta.value = "Knee felt fine on these."; s0.ta.dispatchEvent(new Event("input"));
    f.keptMaps().postDrafts.set("t1/a", { text: s0.ta.value, ...__vid("IMG_1.MOV") });   /* a video picked in the box, as a pick keeps it */
    document.getElementById("psX").click(); await __wait(400);
    if (client) r().answers = [{ id: "ans0000001", text: "Looks good. Keep the bar close.", at: __at(30) }]; else r().posts = [{ id: "herpost0001", at: __at(30), by: "client", text: "Is this weight right?" }];
    f.render(); await __wait(200);
    f.openPosts(t(), { rows: [r()] }); await __wait(450);
    const chip = document.getElementById("psChip"), cta = document.getElementById("psChatText");
    const inChat = !cta || !chip ? { chat: !!(f.postSheetNow() || {}).chat, noChatBox: true } : { chat: !!(f.postSheetNow() || {}).chat, box: cta.value, chip: !chip.hidden, videos: chip.querySelectorAll(".pc-vid").length, len: (chip.querySelector(".vlen") || {}).textContent || null };   /* (before v346: no chat box) */
    document.getElementById("psX").click(); await __wait(400);
    if (client) r().answers = []; else r().posts = [];
    f.render(); await __wait(200);
    f.openPosts(t(), { rows: [r()] }); await __wait(450);
    const s2 = f.postSheetNow(), body = document.getElementById("psBody");
    const emptied = { chat: !!s2.chat, box: s2.ta ? s2.ta.value : null, thumb: !!body.querySelector(".vthumb"), remove: (body.querySelector("button.vx") || { getAttribute: () => null }).getAttribute("aria-label") };
    document.getElementById("psX").click(); await __wait(300);
    return { first, inChat, emptied }; })()`));
  // round 11 G3: a video picked with the chat's + and sent with the arrow: its picked-file address is let go
  for (const who of ["his", "her"]) await own("g3_" + who, async () => {
    const s = await p.evalJs(`(async () => { const i = __i, f = i.fns;
      await __fresh({ client: ${who === "her"}, rows: [{ id: "a", label: "1", name: "Back squat", posts: [{ id: "herpost0001", at: __at(1), by: "client", text: "Felt my lower back round. Can you check?" }], answers: [{ id: "ans0000001", text: "Brace first.", at: __at(2) }] }] });
      if (!f.chatVids) return { noChatVideos: true };
      const v = __vid("IMG_2.MOV"); window.__u = v.url; f.chatVids().set("t1/a", v);
      const t = i.maps.trainings.get("t1"); f.openPosts(t, { rows: t.rows }); await __wait(450); await __cardHome();
      document.getElementById("psChatText").focus();
      return { alive: await fetch(window.__u).then(() => true, () => false), chip: !document.getElementById("psChip").hidden, send: __box(document.getElementById("psChatSend")) }; })()`);
    if (s.noChatVideos || !s.send) return s;
    const x = s.send.x + s.send.w / 2, y = s.send.y + s.send.h / 2;
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] }); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(600);
    const after = await p.evalJs(`(async () => { await __cardHome(); /* (v404: what was sent stays on the card until it is out of sight) */ const r = __i.maps.trainings.get("t1").rows[0]; return { alive: await fetch(window.__u).then(() => true, () => false), chip: !document.getElementById("psChip").hidden, waiting: __i.fns.chatVids().has("t1/a"), posts: (r.posts || []).length }; })()`);
    return { before: s, after };
  });
  return out;
});
