// v386: the ten :has() rules that made WebKit walk the whole document at every change of a hidden attribute now say the same with a class, a
// sibling rule or no condition. Run by has-rules-v386.test.js in a process of its own, on the real page in headless Chrome (chrome-page.js):
// each state those rules style is made with the app's own functions, and what the browser computes is printed. Made-up people only.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), cs = (el) => getComputedStyle(el), z = (id) => cs($(id)).zIndex, marks = () => ["ib-up", "ps-up", "nc-up"].filter((c) => document.body.classList.contains(c)); ${s} })()`);
  const out = {};
  // his app: the Clients page with a notification waiting
  await ev(`__seed({ view: "clients", rows: [{ id: "a", label: "1", name: "Bench Press", sets: 3, clientNote: "Felt heavy", clientNoteBy: "client", clientNoteAt: new Date().toISOString() }] }); await __wait(300); return true;`);
  out.base = await ev(`return { z: [z("ctxDim"), z("ctxLift"), z("whenBg"), z("pickSheet")], marks: marks() };`);
  out.inbox = await ev(`fns.openInbox(); await __wait(450); const up = !$("inboxSheet").hidden, a = { up, z: [z("ctxDim"), z("ctxLift"), z("whenBg")], lift: cs($("ctxLift")).backgroundColor, card: __color("var(--pv-card)"), marks: marks() }; fns.closeInbox(); await __wait(450); return { ...a, after: { z: [z("ctxDim"), z("ctxLift"), z("whenBg")], marks: marks(), lift: cs($("ctxLift")).backgroundColor, plain: __color("var(--card)") } };`);
  out.newClient = await ev(`fns.ncOpen(); await __wait(450); const up = !$("ncSheet").hidden, a = { up, pick: z("pickSheet"), marks: marks() }; fns.ncClose(); await __wait(450); return { ...a, after: { pick: z("pickSheet"), marks: marks() } };`);
  out.banner = await ev(`const b = $("msgBanner"), was = [b.hidden, b.className]; const closed = z("whenBg"); b.hidden = false; const shut = z("whenBg"); b.classList.add("open"); const open = z("whenBg"); b.hidden = true; const hid = z("whenBg"); b.hidden = was[0]; b.className = was[1]; return { closed, shut, open, hid };`);
  // the note sheet: his (the With | Only you switch shown), then hers (no switch)
  const sheet = async (client) => {
    await ev(`__seed({ client: ${client}, view: "training", rows: [{ id: "a", label: "1", name: "Bench Press", sets: 3, posts: [{ id: "herpost0001", at: new Date(Date.now() - 3600000).toISOString(), by: "client", text: "Felt good." }] }] }); await __wait(400); return true;`);   /* (v421: a note in it, so the sheet is the chat, whose first card the rules place; a first note's sheet: last-note.test.js) */
    return ev(`const b = document.querySelector("#rows .add-note"); if (!b) return { none: true }; b.click(); await __wait(500);
      const own = document.createElement("div"); own.className = "th-b own"; $("ctxLift").appendChild(own); const card = document.querySelector("#psBody > .ps-card");
      const a = { up: !$("postSheet").hidden, seg: !$("psSeg").hidden, noseg: $("psTop").classList.contains("noseg"), pad: cs($("psBody")).paddingTop, scrollPad: cs($("psBody")).scrollPaddingTop, firstCard: card ? cs(card).marginTop : null, z: [z("ctxDim"), z("ctxLift"), z("whenBg")], own: cs(own).backgroundColor, pv: __color("var(--pv-bg)"), marks: marks() };
      $("psX").click(); await __wait(500); const after = { z: [z("ctxDim"), z("ctxLift"), z("whenBg")], own: cs(own).backgroundColor, surface: __color("var(--surface)"), marks: marks() }; own.remove(); return { ...a, after };`);
  };
  out.noteHis = await sheet(false); out.noteHers = await sheet(true);
  // a video waiting in the answer box (the chip shown): the box beside it (both bars out of the page, as they start: the note sheet's chat, just closed, leaves its own shown)
  out.chip = await ev(`$("psChatBar").hidden = true; const o = {}; for (const [chip, ta] of [["pcChip", "pcText"], ["psChip", "psChatText"]]) { const c = $(chip), t = $(ta), was = c.hidden, read = () => [cs(t).flexGrow, cs(t).flexShrink, cs(t).flexBasis, cs(t).width, cs(t.parentElement).flexWrap].join(" "); c.hidden = true; const off = read(); c.hidden = false; const on = read(); c.hidden = was; o[chip] = { off, on }; } return o;`);
  // the bar's pill (a conversation's title): its words' place, with the rule's "grid-column: 2" and with it taken off again by hand
  out.pill = await ev(`const th = $("barThread"), kids = [...th.children], show = (id, on) => { $(id).hidden = !on; }, was = ["barThread", "barHome", "noteSave", "barMsg", "back"].map((id) => [id, $(id).hidden]);
    $("btName").textContent = "Bench Press"; $("btSub").textContent = "Jane Smith"; show("barThread", true); show("back", true);
    const box = () => kids.map((k) => { const r = k.getBoundingClientRect(); return [Math.round(r.left * 10) / 10, Math.round(r.width * 10) / 10]; }), read = () => { const disp = cs(th).display, col = kids.map((k) => cs(k).gridColumnStart), asIs = box(); for (const k of kids) k.style.gridColumn = "auto"; const off = box(); for (const k of kids) k.style.gridColumn = ""; return { disp, col, same: JSON.stringify(asIs) === JSON.stringify(off) }; };
    const o = {}; show("barHome", false); show("noteSave", false); show("barMsg", false); o.alone = read(); show("barHome", true); o.home = read(); show("barHome", false); show("noteSave", true); show("barMsg", true); o.note = read(); show("barHome", true); o.noteHome = read();
    for (const [id, h] of was) $(id).hidden = h; return o;`);
  return out;
}, { width: 402, height: 874, scale: 2, dark: process.argv[2] === "dark" });
