// v364's check round 6 on the real page in headless Chrome (v364-r6.test.js): R6-2, the name VoiceOver gives the day picker (Chrome's accessibility
// tree): Starts' and Ends' days are named by their title, a picker given no title still "Pick a day".
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const out = {};
  const lib = `const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id), A = [f.today(), new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date())].sort()[1];
    const day = (n) => { const d = new Date(A + "T12:00:00"); d.setDate(d.getDate() + n); return f.localIso(d); };
    const PK = { id: "pp", name: "4-Week Program", kind: "monthly", size: 8, inPerson: true };
    const plan = async (pl) => { __seed({ view: "client", c: { plan: pl } }); i.maps.clients.set("00000000-0000-4000-8000-0000000000f1", { id: "00000000-0000-4000-8000-0000000000f1", name: "Templates", kind: "templates", packages: [PK] }); f.render(); await __wait(150); f.showClientCard(); await __wait(100); f.showSub("plan", "card"); await __wait(400); };`;
  await p.send("Accessibility.enable");
  const dialogs = async () => { const r = await p.send("Accessibility.getFullAXTree"); return ((r.result && r.result.nodes) || r.nodes || []).filter((n) => !n.ignored && n.role && n.role.value === "dialog").map((n) => (n.name && n.name.value) || ""); };
  await p.evalJs(`(async () => { ${lib} await plan({ ...PK, startedOn: day(-3), until: day(24) }); $("planEnd").click(); await __wait(450); [...document.querySelectorAll("#whenPop .wopt")].pop().click(); await __wait(700); return true; })()`);
  out.ends = await dialogs();
  await p.evalJs(`(async () => { document.getElementById("dpCancel").click(); await __wait(350); document.getElementById("planStart").click(); await __wait(450); [...document.querySelectorAll("#whenPop .wopt")].pop().click(); await __wait(700); return true; })()`);
  out.starts = await dialogs();
  await p.evalJs(`(async () => { ${lib} $("dpCancel").click(); await __wait(350); f.openDatePicker({ clientId: "c1", selected: day(3), onPick() {} }); await __wait(700); return true; })()`);
  out.plain = await dialogs();
  await p.evalJs(`(async () => { document.getElementById("dpCancel").click(); await __wait(300); return true; })()`);
  return out;
});
