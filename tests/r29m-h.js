// Round 29, the merge lens: shared helpers for the probes (made-up people only; the stand-in server only).
import fs from "node:fs";
import { tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { tidyLabels, cmpLabel } from "../app/model.js";
const app = await load();
const { fns, maps } = app;
const src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8");
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const C = "6f5e4d3c-1111-4a2b-8c3d-4e5f6a7b8c9d", W = "6f5e4d3c-2222-4a2b-8c3d-4e5f6a7b8c9d";
let n = 0; const bump = (s) => { s.updated_at = "2026-12-01T22:" + String(10 + Math.floor(n / 50) % 50).padStart(2, "0") + ":" + String(10 + (n++ % 50)).padStart(2, "0") + ".000Z"; };
const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };
const coach = (sb) => { app.reset(); fns.leaveSettings(); app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, tab: "workouts", templateDraft: null, offline: false, offlineEntry: null }); };
const sync = async () => { await fns.syncDownNow(); await settle(); };
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const done = () => { quiet(); app.set({ templateDraft: null, view: { name: "clients" }, tab: "workouts" }); app.reset(); localStorage.clear(); };
const AVA = () => ({ id: C, name: "Ava Example", unit: "lb", email: "ava@example.com", phone: "3105550111", notes: { log: [] } });
const legs = (rows) => ({ id: W, clientId: C, title: "Legs", date: day(0), createdAt: "2026-11-20T16:00:00.000Z", rows, completedAt: null, skippedAt: null });
const ex = (id, label, name) => ({ id, label, name, sets: 3, reps: "10", tempo: "", rest: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "" });
const FIVE = () => [ex("bs", "1", "Back squat"), ex("lp", "2", "Leg press"), ex("lc", "3", "Leg curl"), ex("cr", "4", "Calf raise"), ex("pk", "5", "Plank")];
const FOUR = () => [ex("bs", "1", "Back squat"), ex("lp", "2", "Leg press"), ex("lc", "3", "Leg curl"), ex("cr", "4", "Calf raise")];
const cards = (rows) => { const ys = JSON.parse(JSON.stringify(rows || [])); tidyLabels(ys); ys.sort((a, b) => cmpLabel(a.label, b.label)); return fns.groupsOf(ys).map((g) => g.rows.map((r) => { const ws = (r.weights || []).filter((w) => String(w == null ? "" : w).trim()), sd = Number(r.setsDone) || 0; return r.label + " " + r.name + (sd || r.done ? " " + sd + "/" + r.sets + (r.done ? " done" : "") : "") + (ws.length ? " [" + ws.join(",") + "]" : "") + (r.clientNote ? " {" + r.clientNote + "}" : ""); }).join(" + ")); };
const raw = (rows) => (rows || []).map((r) => r.label + ":" + r.id).sort();
const together = (cs) => cs.map((c) => c.split(" + ").map((x) => x.replace(/^\S+ /, "").replace(/ \d+\/\d+.*$/, "").replace(/ \[.*$/, "").replace(/ \{.*$/, "")).sort().join(" + ")).sort();
const onServer = (sb, fn) => { const s = sb.tables.ft_trainings.get(W); fn(s.data); bump(s); };
const other = {
  none: () => () => {},
  pick: (rid, to, close = false) => (d) => { d.rows.find((x) => x.id === rid).label = String(to); if (close) fns.renumber(d, null, false); tidyLabels(d.rows, rid); },
  word: (rid, w) => (d) => { d.rows.find((x) => x.id === rid).label = w; },
  del: (rid) => (d) => { const g = d.rows.find((x) => x.id === rid); d.rows = d.rows.filter((x) => x.id !== rid); fns.renumber(d, g, false); },
  start: (rid) => (d) => {
    const t = { ...JSON.parse(JSON.stringify(d)), id: "phone-" + W }, key = String(t.rows.find((x) => x.id === rid).label).match(/^\d+/)[0];
    app.set({ clientMode: true }); let res; try { res = fns.startExerciseNow(t, key); } finally { app.set({ clientMode: false }); maps.pendingOrder.delete(t.id); const k = "trainings/" + t.id; clearTimeout(maps.timers.get(k)); maps.timers.delete(k); maps.dirty.delete(k); }
    if (!res || !res.changed) throw new Error("(the setup) her Start this exercise changed nothing");
    const lab = new Map(t.rows.map((x) => [x.id, x.label])); for (const x of d.rows) if (lab.has(x.id)) x.label = lab.get(x.id);
  },
  set: (rid, w = "30") => (d) => { const r = d.rows.find((x) => x.id === rid); const k = (Number(r.setsDone) || 0); r.weights = [...(r.weights || [])]; r.repsDone = [...(r.repsDone || [])]; r.weights[k] = w; r.repsDone[k] = "10"; r.setsDone = k + 1; r.unit = "lb"; r.logSeq = (r.logSeq || 0) + 1; },
  finish: (rid) => (d) => { const r = d.rows.find((x) => x.id === rid); r.done = true; },
  note: (rid, text) => (d) => { const r = d.rows.find((x) => x.id === rid); r.clientNote = text; r.clientNoteBy = "client"; r.clientNoteAt = "2026-12-01T20:00:00.000Z"; },
  all: (...fs) => (d) => { for (const f of fs) f(d); },
};
const page = () => { app.set({ view: { name: "training", id: W }, renderedTraining: null }); try { fns.render(); } catch (_) {} app.set({ view: { name: "clients" }, renderedTraining: null }); };
const macPick = (...picks) => () => { const t = maps.trainings.get(W); for (const [rid, to] of picks) { const r = t.rows.find((x) => x.id === rid), prev = r.label; r.label = String(to); if (fns.closeNumbers) fns.closeNumbers(t, r, prev); tidyLabels(t.rows, rid); t.rows.sort((a, b) => cmpLabel(a.label, b.label)); } fns.scheduleSave("trainings", W); page(); };
const DEL = /t\.rows = t\.rows\.filter\(\(x\) => x\.id !== r\.id\); renumber\(t, r\); (?:if \(!tpl\) touchState\(t\.id, "(\w+)"\); )?save\(\);/.exec(src);
const CLAIM = DEL ? DEL[1] || null : undefined;
const macDel = (rid) => () => { const t = maps.trainings.get(W), r = t.rows.find((x) => x.id === rid); t.rows = t.rows.filter((x) => x.id !== r.id); fns.renumber(t, r); if (CLAIM) fns.touchState(W, CLAIM); fns.scheduleSave("trainings", W); page(); };
const macReps = (rid, v) => () => { const t = maps.trainings.get(W); t.rows.find((x) => x.id === rid).reps = String(v); fns.scheduleSave("trainings", W); };
const seq = (...fs) => async () => { for (const f of fs) await f(); };
const hold = () => { const k = "trainings/" + W; clearTimeout(maps.timers.get(k)); maps.timers.delete(k); };
// a save of the workout that lands on the server but whose answer never comes back (withTimeout's "network timeout"; v325 cancels, but a request
// already on its way still lands: the known limit). count: how many applied writes lose their answer.
const loseAnswers = (sb, count = 1) => { const of = sb.from; let left = count; sb.from = (table) => { const b = of(table); if (table !== "ft_trainings") return b; let op = "select"; for (const o of ["update", "upsert"]) { const f = b[o]; b[o] = (...a) => { op = o; return f(...a); }; } const th = b.then; b.then = (res, rej) => th.call(b, (out) => { if (op !== "select" && left > 0 && out && !out.error && Array.isArray(out.data) && out.data.length) { left--; return res({ data: null, error: { message: "network timeout" } }); } return res(out); }, rej); return b; }; return () => { sb.from = of; }; };
export { app, fns, maps, settle, C, W, bump, coach, sync, quiet, done, AVA, legs, ex, FIVE, FOUR, cards, raw, together, onServer, other, page, macPick, macDel, macReps, seq, hold, loseAnswers, makeSupabase, tidyLabels, cmpLabel, CLAIM };
