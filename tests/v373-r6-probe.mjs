// Run by v373-r6.test.js: v373's check round 6 in the real page (headless Chrome): the coach's Under 18 switch marks the year kept as his own only
// when it turns off (off clears it); on changes no year, so a save's merge keeps a year the server kept. Made-up people only.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => p.evalJs(`(async () => {
  const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), o = {};
  const AG = { zone: { state: "deny", at: "2026-11-18T08:00:00.000Z", by: "client" }, health: { state: "agreed", at: "2026-11-30T18:00:00.000Z", by: "client" } };
  __seed({ view: "client", c: { choices: AG } }); await __wait(100); $("meDisc").click(); await __wait(250);
  const marks = () => [...(maps.profileTouched.get("c1") || [])].filter((k) => k === "minor" || k === "minorUntil").sort();
  $("cardMinor").click(); await __wait(200); o.on = { minor: maps.clients.get("c1").minor === true, marks: marks() };
  maps.profileTouched.delete("c1"); maps.clients.get("c1").minorUntil = new Date().getFullYear() + 2;   /* a year kept, read since */
  $("cardMinor").click(); await __wait(200); o.off = { minor: maps.clients.get("c1").minor === true, year: maps.clients.get("c1").minorUntil === undefined ? null : maps.clients.get("c1").minorUntil, marks: marks() };
  return o; })()`));
