// v374, his "Ok new words" of 12 Dec 2026 after the picture .claude/mockups/clients-top/Child-words.jpg: three lines written for clients who
// use the app read, for a child (who never does): the Monthly report's "Off: safe to send to Jane, Mia’s parent.", the line under Access
// "Mia doesn’t use the app, so Paused changes nothing." (with no word on whether the child is a girl or a boy), and a package starting later
// "Mia’s package starts Tue, Dec 15." (Start over's question without "Until then, Mia sees no workouts."). Every other client keeps today's
// words. All fail on the code before. Made-up people only.
import fs from "node:fs";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
const app = await load();
const { fns, maps } = app;
const Y = new Date().getFullYear();
const $ = (id) => document.getElementById(id);
const setup = (plan) => {
  app.reset(); fns.leaveSettings(); app.set({ signedIn: true, clientMode: false, sessionEmail: "coach@example.com", backend: fns.cloudBackend });
  maps.clients.set("wp", { id: "wp", name: "Jane Smith", first: "Jane", last: "Smith", email: "jane@example.com", unit: "lb" });
  maps.clients.set("wk", { id: "wk", name: "Mia Smith", first: "Mia", last: "Smith", unit: "lb", birthday: (Y - 9) + "-04-02", dobAt: "2026-11-30T10:00:00.000Z", parent: { id: "wp" }, ...(plan ? { plan } : {}), choices: { child: { state: "agreed", at: "2026-12-02T10:00:00.000Z", by: "parent", name: "Jane Smith", via: "app" }, log: [] } });
  maps.clients.set("wa", { id: "wa", name: "Sam Rivera", first: "Sam", last: "Rivera", email: "sam@example.com", unit: "lb", ...(plan ? { plan } : {}) });
};

test("v374 (his \"Ok new words\", 12 Dec 2026): a child's Monthly report is safe to send to the parent; anyone else's as before", () => {
  try {
    setup();
    assert.strictEqual(fns.repFoot(false, maps.clients.get("wk")), "Off: safe to send to Jane, Mia’s parent. Your private notes stay in the app.");
    assert.strictEqual(fns.repFoot(false, maps.clients.get("wa")), "Off: safe to send to Sam. Your private notes stay in the app.", "anyone else: today's words");
  } finally { app.reset(); }
});

test("v374 (his \"Ok new words\", 12 Dec 2026): Plan & Access for a child: Paused changes nothing for a child; a package starting later says when it starts; anyone else's as before", () => {
  try {
    const later = fns.localIso(new Date(Date.now() + 3 * 864e5));
    setup({ id: "pk1", kind: "monthly", name: "4-week plan", length: 4, unit: "weeks", startedOn: later });
    app.set({ view: { name: "client", id: "wk" } }); fns.showClientCard();
    assert.deepStrictEqual([$("accessFoot").textContent, /^Mia’s package starts \S/.test($("planDatesFoot").textContent) && !/sees no workouts/.test($("planDatesFoot").textContent)], ["Mia doesn’t use the app, so Paused changes nothing.", true], "a child: " + $("planDatesFoot").textContent);
    fns.leaveSettings(); app.set({ view: { name: "client", id: "wa" } }); fns.showClientCard();
    assert.deepStrictEqual([$("accessFoot").textContent, /^Sam sees no workouts until /.test($("planDatesFoot").textContent)], ["Paused: Sam sees no workouts until you switch it back.", true], "anyone else: today's words");
    const src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8");
    assert.ok(src.includes('(day > appDay() && !childOf(c) ? " Until then, " + first + " sees no workouts." : "")'), "Start over's question: not for a child");
  } finally { fns.leaveSettings(); app.reset(); }
});
