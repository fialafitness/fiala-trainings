// Round 29, the merge lens: a matrix of the Mac's (stale) changes crossing her phone's and the iPad's, with invariants checked by machine:
// no superset nobody made, no superset split that one side made, her sets and finishes kept, her deleted-and-logged exercise back (revived),
// warm-ups kept, numbers 1..n with no gap, the Mac equal to the server after its save and after its next sync.
import * as H from "./r29m-h.js";
const { app, fns, maps, settle, W, C, coach, sync, done, AVA, legs, cards, onServer, other, page, makeSupabase, tidyLabels, cmpLabel, quiet } = H;
const relaunch = async (sb) => {
  const keep = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).map((k) => [k, localStorage.getItem(k)]);
  quiet(); app.reset(); for (const [k, v] of keep) if (v != null) localStorage.setItem(k, v);
  localStorage.setItem("fiala.trainings.role", JSON.stringify({ email: "coach@x.com", role: "trainer" }));
  const lib = globalThis.supabase; delete globalThis.supabase;
  try { await fns.boot(); } finally { if (lib !== undefined) globalThis.supabase = lib; }
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, tab: "workouts", offline: true, offlineEntry: null });
};
const ROUTES = (process.env.R29_ROUTES || "online,wait,sync,relaunch").split(",");
async function crossed(rows, theirs, mine) {
  const out = {};
  for (const route of ROUTES) {
    const sb = makeSupabase(); coach(sb); const log = {};
    sb.seed("ft_clients", C, AVA()); sb.seed("ft_trainings", W, legs(JSON.parse(JSON.stringify(rows))), { client_id: C });
    try {
      await sync(); page(); await settle();
      onServer(sb, theirs); log.theirsRows = JSON.parse(JSON.stringify(sb.tables.ft_trainings.get(W).data.rows));
      if (route !== "online") sb.setFail({ times: 1e6, message: "Failed to fetch" });
      await mine(); await settle();
      if (route === "relaunch") await relaunch(sb);
      if (route !== "online") { sb.setFail(null); app.set({ offline: false }); if (route === "sync" || route === "relaunch") await sync(); else { fns.flushOne("trainings", W); await settle(); } }
      page(); await settle();
      log.rows = JSON.parse(JSON.stringify(sb.tables.ft_trainings.get(W).data.rows));
      log.server = cards(log.rows); log.mac = cards(maps.trainings.get(W).rows);
      await sync(); log.after = cards(maps.trainings.get(W).rows);
    } catch (e) { log.error = String(e && e.stack || e); } finally { done(); }
    out[route] = log;
  }
  return out;
}
async function alone(rows, mine) {                       // the Mac's change with nothing crossing it
  const sb = makeSupabase(); coach(sb); sb.seed("ft_clients", C, AVA()); sb.seed("ft_trainings", W, legs(JSON.parse(JSON.stringify(rows))), { client_id: C });
  try { await sync(); page(); await settle(); await mine(); await settle(); page(); await settle(); return JSON.parse(JSON.stringify(sb.tables.ft_trainings.get(W).data.rows)); } finally { done(); }
}
const tidy = (rows) => { const ys = JSON.parse(JSON.stringify(rows || [])); tidyLabels(ys); ys.sort((a, b) => cmpLabel(a.label, b.label)); return ys; };
const groups = (rows) => fns.groupsOf(tidy(rows)).map((g) => g.rows.map((r) => r.id));
const pairs = (rows) => { const s = new Set(); for (const g of groups(rows)) for (const a of g) for (const b of g) if (a < b) s.add(a + "+" + b); return s; };
const isW = (rows, id) => { const r = (rows || []).find((x) => x.id === id); return !!r && /^w/i.test(String(r.label).trim()); };
function check(base, mineRows, out, extra) {
  const bad = [];
  const P0 = pairs(base), PM = pairs(mineRows), ids = (rows) => new Set(rows.map((x) => x.id));
  for (const [route, l] of Object.entries(out)) {
    if (l.error) { bad.push(route + ": threw " + l.error.split("\n")[0]); continue; }
    const PT = pairs(l.theirsRows), PR = pairs(l.rows), R = new Map(l.rows.map((x) => [x.id, x]));
    if (JSON.stringify(l.mac) !== JSON.stringify(l.server)) bad.push(route + ": the Mac shows " + JSON.stringify(l.mac) + " but the server holds " + JSON.stringify(l.server));
    if (JSON.stringify(l.after) !== JSON.stringify(l.server)) bad.push(route + ": after its next sync the Mac shows " + JSON.stringify(l.after));
    const PU = new Set([...PM, ...PT]), via = (a, b) => [...R.keys()].some((c) => c !== a && c !== b && PU.has([a, c].sort().join("+")) && PU.has([b, c].sort().join("+"))); for (const p of PR) if (!PM.has(p) && !PT.has(p) && !via(...p.split("+"))) bad.push(route + ": superset nobody made " + p);
    for (const p of PM) { const [a, b] = p.split("+"); if (R.has(a) && R.has(b) && !PR.has(p) && (PT.has(p) || !P0.has(p))) bad.push(route + ": his superset split " + p); }
    for (const p of PT) { const [a, b] = p.split("+"); if (R.has(a) && R.has(b) && !PR.has(p) && (PM.has(p) || !P0.has(p))) bad.push(route + ": their superset split " + p); }
    for (const t of l.theirsRows) { const r = R.get(t.id), sd = Number(t.setsDone) || 0; if ((sd || t.done) && !r) bad.push(route + ": her logged/finished " + t.name + " is gone"); else if (r && (Number(r.setsDone) || 0) < sd) bad.push(route + ": " + t.name + " lost sets " + sd + " -> " + r.setsDone); else if (r && sd && JSON.stringify((r.weights || []).slice(0, sd)) !== JSON.stringify((t.weights || []).slice(0, sd))) bad.push(route + ": " + t.name + " weights changed"); }
    for (const t of l.theirsRows) { const b = base.find((x) => x.id === t.id), m = mineRows.find((x) => x.id === t.id); if (!b || !R.has(t.id)) continue; if (isW(l.theirsRows, t.id) && !isW(base, t.id) && (!m || ![...PM].some((q) => !P0.has(q) && q.split("+").includes(t.id))) && !isW(l.rows, t.id)) bad.push(route + ": their warm-up lost on " + t.name); }
    for (const m of mineRows) { const b = base.find((x) => x.id === m.id); if (!b || !R.has(m.id)) continue; if (isW(mineRows, m.id) && !isW(base, m.id) && !isW(l.rows, m.id) && !(l.theirsRows.find((x) => x.id === m.id) && !isW(l.theirsRows, m.id) && String(l.theirsRows.find((x) => x.id === m.id).label) !== String(b.label))) bad.push(route + ": his warm-up lost on " + m.name); }
    const nums = [...new Set(tidy(l.rows).map((x) => (/^\s*(\d+)/.exec(String(x.label)) || [])[1]).filter(Boolean).map(Number))].sort((a, b) => a - b); if (!nums.every((v, i) => v === i + 1)) bad.push(route + ": numbers " + nums.join(","));
    for (const b of base) { const inM = ids(mineRows).has(b.id), t = l.theirsRows.find((x) => x.id === b.id); if (!inM && t && ((Number(t.setsDone) || 0) > (Number(b.setsDone) || 0) || (!!t.done && !b.done))) { const r = R.get(b.id); if (!r) bad.push(route + ": revived " + b.name + " missing"); else if (!r.done) bad.push(route + ": revived " + b.name + " not finished"); } if (!inM && t && !((Number(t.setsDone) || 0) > (Number(b.setsDone) || 0) || (!!t.done && !b.done)) && R.has(b.id)) bad.push(route + ": his Delete of " + b.name + " undone"); }
    if (extra) for (const e of extra(l, route)) bad.push(route + ": " + e);
  }
  return bad;
}
const show = (name, out, mineRows, bad) => { console.log("  -- " + name + "\n     mine alone " + JSON.stringify(cards(mineRows))); const seen = new Map(); for (const [r, l] of Object.entries(out)) { const k = JSON.stringify([l.theirsRows && cards(l.theirsRows), l.server]); if (!seen.has(k)) seen.set(k, []); seen.get(k).push(r); } for (const [k, rs] of seen) { const [t, s] = JSON.parse(k); console.log("     [" + rs.join(",") + "] theirs " + JSON.stringify(t) + "\n        -> " + JSON.stringify(s)); } for (const b of bad) console.log("     !! " + b); };
const M = { pick: H.macPick, del: H.macDel, seq: H.seq };
export async function run(name, rows, theirs, mine, extra) { const base = JSON.parse(JSON.stringify(rows)); const mineRows = await alone(rows, mine); const out = await crossed(rows, theirs, mine); const bad = check(base, mineRows, out, extra); show(name, out, mineRows, bad); return bad; }
export { M, crossed, alone, check };
