// Run by look-v339.test.js in its own process. v339 (the owner's asks of 4 Dec 2026: "for both client and coach it always needs to open in message
// conversation ... every back button only takes you one step back"), its check round's F3: her tap on a note deleted under her finger (a sync took it
// while the Notes page was up) opens the workout properly, her Notes page gone, Back to her Notes. Played in headless Chrome (chrome-page.js: the
// real page, its CSS and app code, a made-up client) on a 402-point phone, in her own app.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 600) }; } };
  for (const gone of [false, true]) {
    await own(gone ? "gone" : "there", () => p.evalJs(`(async () => { const i = window.__i, f = i.fns, vis = (e) => !!e && !!e.getClientRects().length, ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();
      const shown = () => [...document.querySelectorAll("main > section")].filter((s) => !s.hidden).map((s) => s.id);
      __seed({ client: true, view: "client", rows: [{ id: "r1", label: "1", name: "Back squat", clientNote: "Keep your chest up on the way down", clientNoteBy: "coach", clientNoteAt: ago(2) }, { id: "r2", label: "2", name: "Leg curl" }] });
      i.set({ syncedOnce: true, tab: "notes", renderedTraining: null }); f.render(); await __wait(400);       /* her Coaching tab */
      const tn = document.getElementById("tileNotes"); if (!vis(tn)) return { notes: false }; tn.click(); await __wait(400);
      const row = [...document.querySelectorAll("#noteList .co-row")].find((x) => vis(x) && /chest up/.test(x.textContent)); if (!row) return { notes: true, row: false };
      const r = { onNotes: f.settingsPage().open };
      if (${gone}) { const r1 = i.maps.trainings.get("t1").rows[0]; delete r1.clientNote; delete r1.clientNoteBy; delete r1.clientNoteAt; }   /* her coach deleted it; a sync brought that while her finger was on the row */
      row.click(); await __wait(700);
      r.tapped = { page: f.settingsPage().open, view: i.get().view.name, shown: shown() };
      document.getElementById("back").click(); await __wait(800);
      r.back = { page: f.settingsPage().open, view: i.get().view.name, shown: shown() }; f.leaveSettings(); return r; })()`));
  }
  return out;
});
