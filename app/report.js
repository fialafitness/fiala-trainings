// The monthly client report: overview, progress, sessions, notes, laid out on US Letter.
import { today, localIso, fmtDay, clamp, hc, titled } from "./util.js";
import { effDate, isEmptyWorkout, openState, measurePlan, topSet as modelTop, setCounts, setsOf, toTimeUnit, weightIn, betterSet, sameSet, kgOf, repsWords, reasonText } from "./model.js";
import { noteEntries } from "./notes.js";
import { pdfDoc } from "./pdf.js";

export function reportRange(kind) {                                      // "month" = this month; "2026-09" = that month
  const base = new Date(today() + "T12:00:00");
  const first = /^\d{4}-\d{2}$/.test(kind) ? new Date(Number(kind.slice(0, 4)), Number(kind.slice(5, 7)) - 1, 1, 12) : new Date(base.getFullYear(), base.getMonth(), 1, 12);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0, 12);
  return { from: localIso(first), to: localIso(last), title: first.toLocaleDateString(undefined, { month: "long", year: "numeric" }) };
}
export function buildReport(kind, fonts, c, allTrainings, opts) {                     // the client's month on paper: overview, progress, sessions, and his notes only when opts.notes is true (v307, the audit's #6: they are private, and the report is one tap from Mail)
  const r = reportRange(kind), doc = pdfDoc(fonts), t = today(), made = new Date(), M = doc.M, R = doc.W - doc.M;
  const grey = "0.45 0.45 0.47", soft = "0.25 0.25 0.27", brand = "0.435 0.42 0.6", fern = "0.235 0.478 0.306", warn = "0.65 0.23 0.27", part = "0.604 0.353 0.09";
  const inRange = (day) => day >= r.from && day <= r.to, unit = c.unit || "lb";
  const sessions = allTrainings.filter((x) => inRange(effDate(x)) && !(isEmptyWorkout(x) && effDate(x) < t)).sort((a, b) => effDate(a).localeCompare(effDate(b)));   // v316 (the nineteenth check round): never an empty workout whose day has gone (nothing in it to miss: it read "Workout, Not done" and cut Attendance, as the app shows it nowhere)
  const notes = opts && opts.notes === true ? noteEntries(c).filter((n) => n.at && inRange(localIso(new Date(n.at)))).sort((a, b) => a.at.localeCompare(b.at)) : null;
  const status = (x) => x.completedAt ? "Finished" : x.skippedAt ? (x.missed === true ? "Missed" : "Skipped") : { miss: "Not Done", part: "Unfinished" }[openState(x, t)] || (effDate(x) < t ? "Unfinished" : "Planned");   // v397: one begun whose day has gone is unfinished until it is finished or missed: counted in neither
  const totals = { finished: 0, missed: 0, skipped: 0, planned: 0, unfinished: 0 };
  for (const x of sessions) { const st = status(x); totals[st === "Finished" ? "finished" : st === "Skipped" ? "skipped" : st === "Planned" ? "planned" : st === "Unfinished" ? "unfinished" : "missed"]++; }
  const when = (d) => d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  // the header
  doc.text("FIALA TRAININGS", { size: 9, bold: true, color: brand, gap: 10 });
  doc.text(c.name || "Client", { size: 26, bold: true, gap: 5 });
  doc.row([{ x: M, text: r.title + "  ·  Monthly Report", color: grey }, { right: R, text: "Made " + when(made), size: 9, color: grey }], { size: 12, gap: 8 });
  // overview: the month in three figures
  doc.section("Overview");
  const held = totals.finished + totals.missed + totals.skipped;
  const tiles = [[String(totals.finished), "Finished"], [String(totals.missed), "Missed"], [String(totals.skipped), "Skipped"], [held ? Math.round(100 * totals.finished / held) + "%" : "–", "Attendance"]];
  doc.space(6);
  doc.row(tiles.map((tl, i) => ({ x: M + i * 126, text: tl[0], size: 24, bold: true })), { size: 24, gap: 3 });
  doc.row(tiles.map((tl, i) => ({ x: M + i * 126, text: tl[1].toUpperCase(), size: 8, color: grey })), { size: 8, gap: 8 });
  if (totals.planned) doc.text(totals.planned + (totals.planned === 1 ? " session" : " sessions") + " still planned this month.", { size: 10, color: grey });
  // progress: per exercise, the top set at the first and the last session of the month, and the best
  const better = betterSet, same = sameSet;   // v301: the card's own ranking, in kilograms (one set logged in lb, another in kg)
  const topSet = (row) => modelTop(row, !!measurePlan(row.reps));   // the same rule as the card and the overview: a completed set, or one with its reps logged
  const wOf = (st) => weightIn(String(st.w), st.u || unit, unit) + " " + unit;   // v301: every weight in the client's unit at one decimal, as the screens show it (135 lb reads 61.2 kg)
  const fmtSet = (st, tm) => tm ? (st.w != null ? wOf(st) + " × " : "") + (st.rp != null ? st.rp + " " + tm.unit : "–")   // "30 sec", "50 lb × 30 sec"
    : (st.w == null && st.rp == null ? "–" : repsWords(st.w != null ? wOf(st) : "", st, unit));   // "50 lb × 8", "BW × 12", "12 reps": the card's own words (repsWords)
  const prog = new Map(), kindOf = (tm) => (!tm ? "reps" : tm.unit === "m" ? "m" : "time");   // a result is reps, a hold or a carry, as the Progress tab sorts them (model.js liftsOf)
  for (const x of sessions) if (x.completedAt) for (const row of x.rows || []) {
    let top = topSet(row); const name = titled(row.name).trim(); if (!top || !name) continue;
    let tm = measurePlan(row.reps); top.u = row.unit || unit; if (tm && tm.unit === "min") { top = toTimeUnit(top, "min", "sec"); tm = { ...tm, unit: "sec" }; }   // one unit per column: the client's weight unit, holds in seconds
    const nk = name.toLowerCase(), k = nk + "\n" + kindOf(tm);   // v322 (the outside audit of 20 Nov 2026, its #9): a line for each kind of result an exercise has that month. One line, labelled by its newest plan, printed a carry of 40 m planned in seconds since as "40 sec", and 10 reps before a 45-second hold as "10 sec"; a start in metres was compared with an end in seconds
    if (!prog.has(k)) prog.set(k, { name, nk, first: top, last: top, best: top, day: effDate(x), n: 0, tm });
    const e = prog.get(k); e.n++; e.last = top; e.name = name; e.tm = tm; if (better(top, e.best, !!tm) || (same(top, e.best) && (kgOf(top) > kgOf(e.best) || (kgOf(top) === kgOf(e.best) && effDate(x) > e.day)))) { e.best = top; e.day = effDate(x); }   // the same weight in two units: the heavier is the best; of two equal ones the later day's, on one day the first here (the newest workout's first row): the very set the app's Best is, whose words can differ ("12 reps", then "BW × 12")
  }
  doc.section("Progress");
  if (!prog.size) doc.text("No sets logged this month.", { size: 10.5, color: grey });
  else {
    const col = { name: M, n: M + 186, start: M + 235, end: M + 326, best: M + 417 };   // v301: the set cells 87 wide, for one decimal ("20.4 kg × 120 sec" bold), the name 180
    doc.row([{ x: col.name, text: "EXERCISE" }, { x: col.n, text: "SESSIONS" }, { x: col.start, text: "START" }, { x: col.end, text: "END" }, { x: col.best, text: "BEST" }].map((h) => ({ ...h, size: 8, color: grey })), { size: 8, gap: 2 });
    doc.rule();
    const progLines = [...prog.values()], doneOf = (e) => progLines.reduce((n, o) => n + (o.nk === e.nk ? o.n : 0), 0);   // v322: an exercise's lines stay together, placed by all its sessions that month (one kind: the order as before)
    for (const e of progLines.sort((a, b) => doneOf(b) - doneOf(a) || a.nk.localeCompare(b.nk) || b.n - a.n)) {
      const up = e.n > 1 && !same(e.first, e.last) && better(e.last, e.first, !!e.tm);
      doc.row([{ x: col.name, text: e.name, bold: true, maxW: 180 }, { x: col.n, text: String(e.n), color: soft }, { x: col.start, text: fmtSet(e.first, e.tm), color: soft, maxW: 87, fit: true }, { x: col.end, text: e.n > 1 ? fmtSet(e.last, e.tm) : "–", color: up ? fern : soft, bold: up, maxW: 87, fit: true }, { x: col.best, text: fmtSet(e.best, e.tm), color: soft, maxW: 87, fit: true }], { size: 10, gap: 7 });
    }
  }
  // sessions: one line each, logged sets underneath
  doc.section("Sessions");
  if (!sessions.length) doc.text("No sessions this month.", { size: 10.5, color: grey });
  for (const x of sessions) {
    const st = status(x); doc.keep(42);                                      // a session's line stays with its first logged sets
    doc.row([{ x: M, text: fmtDay(effDate(x)), bold: true }, { x: M + 92, text: x.title || "Workout", bold: true, maxW: 290 }, { right: R, text: st, color: st === "Finished" ? fern : st === "Missed" || st === "Not Done" ? warn : st === "Unfinished" ? part : grey }], { size: 10.5, gap: 3 });
    if (x.completedAt) for (const row of x.rows || []) {
      const sets = [], tm = measurePlan(row.reps);
      for (let i = 0; i < setsOf(row); i++) { if (!setCounts(row, i)) continue; const w = String((row.weights || [])[i] || "").trim(), rp = String((row.repsDone || [])[i] || "").trim(); const shown = weightIn(w, row.unit || unit, unit), wt = w ? (/^\d+(?:[.,]\d+)?$/.test(shown) ? shown + " " + unit : shown) : ""; sets.push(tm ? (wt ? wt + " × " : "") + (rp ? rp + " " + tm.unit : "–") : (wt ? wt + (rp ? " × " + rp : "") : (rp ? rp + " reps" : "–"))); }
      const lines = doc.wrap((sets.length ? sets.join(", ") : row.done === true ? "skipped" : "not started") + (row.earlyReason ? "  ·  " + (sets.length ? "finished early: " : "") + reasonText(row.earlyReason) : "") + (row.clientNote ? "  ·  note from " + (row.clientNoteBy === "coach" ? "coach" : (String(c.name || "").trim().split(/\s+/)[0] || "client")) + ": " + row.clientNote : ""), 9.5, false, R - (M + 252));
      doc.row([{ x: M + 92, text: titled(row.name) || "Exercise", color: soft, maxW: 150 }, { x: M + 252, text: lines[0], color: soft }], { size: 9.5, gap: 2 });
      for (const ln of lines.slice(1)) doc.text(ln, { size: 9.5, indent: 198, gap: 2, color: soft });
    }
    doc.space(5);
  }
  // notes, each with its time and the session it came with: in the copy for him alone (v307)
  if (notes) {
    doc.section("Notes");
    if (!notes.length) doc.text("No notes this month.", { size: 10.5, color: grey });
    notes.forEach((n, i) => {
      const d = new Date(n.at); doc.keep(44);                                // a note's heading stays with its first lines
      doc.row([{ x: M, text: d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) + ", " + d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", ...hc() }), bold: true, color: grey }, ...(n.workout ? [{ x: M + 150, text: n.workout.title || "Workout", color: grey, maxW: 300 }] : [])], { size: 9, gap: 3 });
      doc.text(n.text, { size: 10.5, gap: 4 });
      if (i < notes.length - 1) { doc.space(2); doc.rule(); }
    });
  }
  doc.footer((c.name || "Client") + "  ·  " + r.title);
  return { bytes: doc.bytes(), name: ((c.name || "Client") + " " + r.title).replace(/[^\p{L}\p{N}\- ]+/gu, " ").replace(/\s+/g, " ").trim() + ".pdf" };
}
