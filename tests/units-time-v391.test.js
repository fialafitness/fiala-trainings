// v391 (the owner's ask of 22 Dec 2026: "Is there a way for me and a client to be able to switch between am/pm and 24 military time?", then
// "weights in, appearance and time should have its own tab just like Apple ... Or at least time and weights"; his pick A after the picture
// .claude/mockups/time-format/Units-and-Time.jpg: "Build A"). Settings' Units & Time, in both views: her Weights (Pounds | Kilograms, the
// Weights in that was on her Settings) and Time (12-Hour | 24-Hour), his Time alone (her weights are set on her card). The clock is kept on
// the device ("fiala.clock"), as Appearance is and as Apple's own 24-Hour Time switch is; none picked, the region decides, as before. Every
// time the app writes reads it (util.js hc()). What only a browser shows (the rows, the page, the ticks, Back, a reload) is in
// units-time-v391-probe.mjs.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import { clientLine } from "../app/model.js";
import { setClockPick, clockPickNow, clock12, regionClock12, hc } from "../app/util.js";
const app = await load();
const { fns } = app;

test("the device's clock: none picked, the region's (US English 12-hour); 12 or 24 picked, that one; anything else is no pick", () => {
  setClockPick(null); assert.strictEqual(clockPickNow(), null); assert.strictEqual(clock12(), regionClock12());
  assert.strictEqual(new Intl.DateTimeFormat("en-US", { hour: "numeric", ...hc() }).resolvedOptions().hourCycle, "h12", "en-US: 12-hour, as before v391");
  setClockPick("24"); assert.strictEqual(clock12(), false); assert.deepStrictEqual(hc(), { hourCycle: "h23" });
  setClockPick("12"); assert.strictEqual(clock12(), true); assert.deepStrictEqual(hc(), { hourCycle: "h12" });
  for (const bad of ["", "13", 24, true, undefined]) { setClockPick(bad); assert.strictEqual(clockPickNow(), null, JSON.stringify(bad)); }
  setClockPick(null);
});

test("every time the app writes follows it: a workout's time, a finish, the line under her name; the wheel's columns too", () => {
  setClockPick("24");
  assert.strictEqual(fns.fmtTime("17:30"), "17:30"); assert.strictEqual(fns.fmtTime("07:05"), "07:05"); assert.strictEqual(fns.fmtTime("00:00"), "00:00");
  assert.strictEqual(fns.H12(), false, "the wheel: 0 to 23, no AM/PM");
  const OK = { health: { state: "agreed", at: "2026-11-18T08:00:00.000Z" }, zone: { state: "allow", at: "2026-11-18T08:00:00.000Z" } }, NOW = Date.parse("2026-11-23T18:00:00.000Z");
  const tokyo = clientLine({ choices: OK, zone: { zone: "Asia/Tokyo", at: new Date(NOW - 1800e3).toISOString() } }, NOW, "America/Los_Angeles", "2026-11-23").parts.join(" · ");
  assert.ok(tokyo.endsWith("03:00"), tokyo);
  setClockPick("12");
  assert.ok(/^5:30\s?PM$/.test(fns.fmtTime("17:30").replace("\u202f", " ")), fns.fmtTime("17:30"));
  assert.strictEqual(fns.H12(), true);
  const tokyo12 = clientLine({ choices: OK, zone: { zone: "Asia/Tokyo", at: new Date(NOW - 1800e3).toISOString() } }, NOW, "America/Los_Angeles", "2026-11-23").parts.join(" · ");
  assert.ok(/3:00\s?AM$/.test(tokyo12.replace("\u202f", " ")), tokyo12);
  setClockPick(null);
});

test("the code: every time format spreads hc(), and nothing else writes an hour", async () => {
  const fs = await import("node:fs");
  for (const f of ["main.js", "model.js", "report.js"]) {
    const src = fs.readFileSync(new URL("../app/" + f, import.meta.url), "utf8");
    for (const m of src.matchAll(/toLocale(?:Time|)String\(undefined, \{[^}]*hour: "numeric"[^}]*\}/g)) assert.ok(m[0].includes("...hc()") || m[0].includes("hourCycle: cyc"), f + ": " + m[0]);   /* (paintClock writes each example in its own clock) */
  }
});

const probe = path.join(path.dirname(fileURLToPath(import.meta.url)), "units-time-v391-probe.mjs");
const r = JSON.parse(execFileSync(process.execPath, [probe], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());

test("her Settings: Units & Time in Weights in's place (after Goals, before Appearance); his under Appearance; Weights in gone from Settings", () => {
  assert.deepStrictEqual(r.herRows, ["Personal Details", "Health Details", "Health & Safety", "Goals", "Units & Time", "Appearance"], JSON.stringify(r.herRows));
  assert.deepStrictEqual(r.hisRows, ["My number", "Notifications", "Appearance", "Units & Time", "Open workouts in"], JSON.stringify(r.hisRows));   /* v398: his Notifications under My number and Email (his pick, 23 Dec 2026) */
  assert.strictEqual(r.herSettingsWeights, false, "no lb | kg left on her Settings");
});

test("her page: Weights (Pounds ticked, her unit) and Time (12-Hour ticked, the region's), examples in the device's words; no note", () => {
  assert.deepStrictEqual(r.herPage, { open: "unitstime", title: "Units & Time", weights: true, note: false, lb: "true", kg: "false", c12: "true", c24: "false", ex12: r.herPage.ex12, ex24: "17:30", back: "Settings", msg: true }, JSON.stringify(r.herPage));
  assert.ok(/^5:30\s?PM$/.test(r.herPage.ex12.replace("\u202f", " ")), r.herPage.ex12);
});

test("her ticks: Kilograms is her unit, queued for her rule; 24-Hour is kept on the device and her workout writes 17:30, the wheel 0 to 23", () => {
  assert.deepStrictEqual(r.herKg, { unit: "kg", queued: true, lb: "false", kg: "true" }, JSON.stringify(r.herKg));
  assert.deepStrictEqual(r.her24, { stored: "24", c12: "false", c24: "true" }, JSON.stringify(r.her24));
  assert.deepStrictEqual(r.herBack, { settings: true, open: "settings" }, JSON.stringify(r.herBack));
  assert.strictEqual(r.herWorkout.words, "17:30"); assert.strictEqual(r.herWorkout.ampm, false, "no AM/PM column"); assert.strictEqual(r.herWorkout.top, "23", "the hour wheel runs to 23");
});

test("his page: Time alone, the note under it; 12-Hour back, Back twice to his Clients page: 5:30 PM under the circle", () => {
  assert.deepStrictEqual(r.hisPage, { open: "unitstime", weights: false, note: true, c24: "true" }, JSON.stringify(r.hisPage));
  assert.deepStrictEqual(r.hisHome, { clients: true, open: null }, JSON.stringify(r.hisHome));
  assert.ok(/^5:30\s?PM$/.test(r.hisCircle.replace("\u202f", " ")), r.hisCircle);
});

test("a reload keeps the device's pick and lands back on the page", () => {
  assert.deepStrictEqual(r.reload, { words: "17:30", open: "unitstime", c24: "true" }, JSON.stringify(r.reload));
});

const r1 = JSON.parse(execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "units-time-v391-r1-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());

test("check round 1: his line says their card (U-1); a tap under Time keeps the swipe back's picture of her page, the row already ticked stores nothing (U-2)", async () => {
  const fs = await import("node:fs"); const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(html.includes("Each client&rsquo;s weights are set on their card.") && !html.includes("set on her card"), "U-1: \"their\", as every other line he reads about a client");
  assert.deepStrictEqual(r1.u2_12, { by: true, at: "training", stored: null, under: true }, JSON.stringify(r1.u2_12));
  assert.deepStrictEqual(r1.u2_24, { by: true, at: "training", stored: JSON.stringify("24"), under: true }, JSON.stringify(r1.u2_24));
});

test("check round 1: 20 points between her Weights and the Time heading (U-3); a double tap on her row changes nothing on the page that opens (U-4)", () => {
  assert.strictEqual(r1.u3, 20);
  for (const k of ["u4_358", "u4_225"]) assert.deepStrictEqual(r1[k], { open: "unitstime", stored: null, unit: "lb", queued: false }, k + " " + JSON.stringify(r1[k]));
});

test("check round 1: her coach's answer opened from Units & Time: Back to Units & Time, then Settings, one step each (U-5)", () => {
  assert.deepStrictEqual(r1.u5, { page: "unitstime [Units & Time]", backs: ["unitstime [Units & Time]", "settings [Settings]"] }, JSON.stringify(r1.u5));
});

const r2p = JSON.parse(execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "units-time-v391-r2-probe.mjs"), "phone"], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
const r2s = JSON.parse(execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "units-time-v391-r2-probe.mjs"), "stall"], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
const r2f = JSON.parse(execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "units-time-v391-r2-probe.mjs"), "stall", "raf"], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
const r2m = JSON.parse(execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "units-time-v391-r2-probe.mjs"), "mac"], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());

test("check round 2: a conversation opened before a switch writes its times in the new clock when opened again (V-1); the Time rows' ticks survive a main page's draw", () => {
  assert.ok(/^Today 12:30\s?AM$/.test(r2p.v1.first[0].replace("\u202f", " ")), JSON.stringify(r2p.v1));
  assert.deepStrictEqual(r2p.v1.again, ["Today 00:30"], JSON.stringify(r2p.v1));
  assert.deepStrictEqual(r2p.tripleTap.map((x) => x.unit), ["lb", "lb"], "(check round 6, Z-1) a triple tap on her row over Kilograms: " + JSON.stringify(r2p.tripleTap));
  assert.ok(r2p.tripleTap.every((x) => x.under === "kg"), "the row under her finger is Kilograms: " + JSON.stringify(r2p.tripleTap));
  assert.strictEqual(r2p.missTap, "kg", "(check round 8, AB-1) a tap in the gap after a pause, then Kilograms at once, ticks");
  assert.strictEqual(r2p.busy, "lb", "(check round 8, AB-3) a slow double tap's second, dispatched late by a busy page, ticks nothing");
  assert.deepStrictEqual(r2p.stall, { unit: "lb", open: "unitstime" }, "(check round 10, AD-1) taps made while a stuck page still showed Settings: " + JSON.stringify(r2p.stall));
  assert.deepStrictEqual(r2s.stall, { unit: "lb", open: "unitstime", focus: null }, "(check round 11, AE-1) the same, the first scene in a fresh page: " + JSON.stringify(r2s.stall));
  assert.deepStrictEqual(r2f.stall, { unit: "lb", open: "unitstime", focus: null }, "(check round 12, AF-1) the stall between the hold's frame callback and the paint: " + JSON.stringify(r2f.stall));
  assert.strictEqual(r2p.sloppy[0], "kg", "(check round 9, AC-1) after a sloppy tap with no click, the first deliberate tap ticks: " + JSON.stringify(r2p.sloppy));
  for (const a of r2p.aa) assert.deepStrictEqual([a.unit, a.clock], ["lb", null], "(check round 7, AA-1, AA-2) " + JSON.stringify(a));
  assert.ok(r2p.aa.every((a) => a.under), "a tick row lies under the finger: " + JSON.stringify(r2p.aa));
  assert.deepStrictEqual(r2p.radios, ["12=false", "24=true"], "syncRadios reads .on, which paintClock now keeps: " + JSON.stringify(r2p.radios));
});

test("check rounds 2 and 3: a Mac's double click on his Units & Time row, 250, 400 or 900 ms apart (a slower Double-click speed), changes nothing on the 24-Hour row under the pointer; a click of its own later does (V-2)", () => {
  assert.deepStrictEqual(r2m.v2, [250, 400, 900].map((gap) => ({ gap, under: "24", open: "unitstime", clock: null })), JSON.stringify(r2m.v2));
  assert.strictEqual(r2m.later, JSON.stringify("24"));
  assert.deepStrictEqual(r2m.quick, ["24", "12", "24"].map((v) => JSON.stringify(v)), "(check round 4) a quick switch back and forth, its clicks counted 1, 2, 3, ticks each: " + JSON.stringify(r2m.quick));
  assert.ok(r2m.far.apart > 45 && r2m.far.clock === JSON.stringify("24"), "(check round 5, Y-2) a deliberate first tick far from the row, counted 2: " + JSON.stringify(r2m.far));
  assert.deepStrictEqual(r2m.dim, [{ client: false, shown: true, clock: JSON.stringify("24"), unit: "lb" }, { client: true, shown: true, clock: JSON.stringify("24"), unit: "lb" }], "(check round 5, Y-1) an opened banner's dim double clicked over a tick row: " + JSON.stringify(r2m.dim));
  assert.deepStrictEqual(r2m.triple, [{ clock: null, unit: "lb" }, { clock: null, unit: "lb" }], "(check round 6, Z-1) a triple click on the row, his and hers: " + JSON.stringify(r2m.triple));
  assert.deepStrictEqual(r2m.stuck, { eaten: null, after: JSON.stringify("24"), title: JSON.stringify("12") }, "(check round 6, Z-2) after an eaten double click, later clicks counted 2 tick: " + JSON.stringify(r2m.stuck));
  assert.ok(r2m.beside.under && r2m.beside.clock === null, "(check round 7, AA-1) a press beside his row, then two on it: " + JSON.stringify(r2m.beside));
  assert.strictEqual(r2m.missClick, JSON.stringify("24"), "(check round 8, AB-1) a missed click below 24-Hour after a pause, then 24-Hour counted 2, ticks");
  assert.ok(r2m.space.focus !== "tick" && r2m.space.clock === null, "(check round 8, AB-2) after an eaten slow double click no tick row holds the keyboard's place, and Space ticks nothing: " + JSON.stringify(r2m.space));
  assert.ok(r2m.slid.focus !== "tick" && r2m.slid.clock === null, "(check round 9, AC-2) a slow double click's second press slid off its row leaves no keyboard place on it: " + JSON.stringify(r2m.slid));
  assert.strictEqual(r2m.miss, JSON.stringify("24"), "(check round 6, Z-3) a missed click on the heading, then the row at once");
  assert.deepStrictEqual(r2m.her, { under: "kg", unit: "lb", queued: false }, "(check round 3, W-1) her row over Kilograms, the second click 900 ms on: " + JSON.stringify(r2m.her));
});
