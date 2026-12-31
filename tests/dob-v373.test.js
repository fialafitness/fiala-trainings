// v373 (his ask of 10 Dec 2026: "In that case move date of birth into personal info", after the legal check found a date of birth on its own is no
// consumer health data; the pictures in .claude/mockups/clients-top/): the date of birth is the profile's, as the name and phone. Its row is in the coach's
// Personal Details, the client's Settings (under the photo) and New Client; it left Health details and the agreement's first line. The server stamps when a
// date was set (dobAt, client-consent.sql's guard): one set since is kept whatever the health answer; one set before v373 keeps the old promise and goes
// with the health details. A paused client stores nothing new; under 13 is still refused at the wheel.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { dropHealth, clientLine, applyChoice } from "../app/model.js";
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const sql = (f) => fs.readFileSync(new URL("../supabase/" + f, import.meta.url), "utf8");
const app = await load();
const { fns, maps } = app;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const Y = new Date().getFullYear(), TODAY = Y + "-12-10";

test("v373: a Don't Allow keeps a date of birth set since v373 (dobAt) and deletes one set before it (the old promise), leaving a teen's year", () => {
  const before = dropHealth({ birthday: (Y - 15) + "-03-01", sex: "male", height: { v: 70, u: "in" } }, TODAY);
  assert.deepStrictEqual(before, { minorUntil: Y + 3 }, "set before v373: it goes, the year the client turns 18 stays");
  const since = dropHealth({ birthday: (Y - 15) + "-03-01", dobAt: "2026-12-11T10:00:00.000Z", sex: "male" }, TODAY);
  assert.deepStrictEqual(since, { birthday: (Y - 15) + "-03-01", dobAt: "2026-12-11T10:00:00.000Z" }, "set since: the profile's, it stays");
  const r = applyChoice({ birthday: "1990-01-01", dobAt: "2026-12-11T10:00:00.000Z", sex: "female", health: { limits: "Knee" } }, "health", "decline", null, "2026-12-11T11:00:00.000Z", TODAY);
  assert.deepStrictEqual([r.birthday, r.sex, r.health], ["1990-01-01", undefined, undefined]);
});

test("v373: the line under a client's name shows the age from the date of birth whatever the health answer", () => {
  const line = clientLine({ birthday: "1990-03-14" }, Date.parse(TODAY + "T20:00:00Z"), "America/Los_Angeles", TODAY);
  assert.ok(JSON.stringify(line).includes((Y - 1990) + " years old"), JSON.stringify(line));
});

test("v373: the client's own date of birth goes through client_set_profile with no agreement on record (the profile's), never held for one", async () => {
  const sb = makeSupabase(), sent = [];
  sb.rpcs.client_set_profile = async (a) => { sent.push([a.p_key, a.p_value]); return null; };
  app.reset(); fns.leaveSettings();
  app.set({ sb, signedIn: true, clientMode: true, myClientId: "c1", backend: fns.clientBackend, sessionEmail: "jane@x.com", view: { name: "client", id: "c1" } });
  maps.clients.set("c1", { id: "c1", name: "Jane Doe", unit: "lb", email: "jane@x.com" });
  assert.strictEqual(fns.setProfile("c1", "birthday", "1992-02-02"), true, "no health answer: the date of birth still goes");
  assert.ok(maps.clients.get("c1").dobAt, "stamped on the phone too (the server stamps its own)");
  assert.strictEqual(fns.setProfile("c1", "sex", "female"), false, "a health detail still waits for the agreement");
  await settle();
  assert.deepStrictEqual(sent.map((s) => s[0]), ["birthday"]);
  maps.clients.get("c1").paused = true;
  assert.strictEqual(fns.setProfile("c1", "birthday", "1993-03-03"), false, "a paused client stores nothing new");
  app.reset();
});

test("v373: the markup: the date of birth after Phone in Personal Details, right under the photo in the client's Settings, after Email in New Client; the question's first line", () => {
  const pv = html.slice(html.indexOf('<section id="vPersonal"'), html.indexOf("</section>", html.indexOf('<section id="vPersonal"')));
  assert.ok(pv.indexOf('id="cPhone"') < pv.indexOf('id="cDobRow"') && pv.includes('<ul class="list settings-list hd-list">'), "after Phone, in the same group");
  assert.ok(/id="meHero">[\s\S]*?<\/div>\n    <ul class="list settings-list client-only">\n      <li><button type="button" id="mePersonal"><span>Personal Details<\/span>/.test(html) && !html.includes('id="meDobList"'), "v374 (his ask of 11 Dec 2026): her Personal Details first under the photo, no box of its own");
  { const mp = html.slice(html.indexOf('<section id="vMePersonal"'), html.indexOf("</section>", html.indexOf('<section id="vMePersonal"'))); assert.ok(mp.indexOf('id="mePdPhone"') < mp.indexOf('id="meDobRow"') && mp.indexOf('id="meDobRow"') > 0, "v374: after Phone in her own Personal Details"); }
  const nc = html.slice(html.indexOf('id="ncBody"'), html.indexOf('id="ncFoot"'));
  assert.ok(nc.indexOf('id="ncEmail"') < nc.indexOf('id="ncDobRow"'), "New Client: Phone, Email, Date of birth");
  const src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8");
  assert.ok(src.includes('const HQ_KINDS = ["Sex, height and weight", ') && src.includes('const HD_ROWS = [["sex", "Sex"], ["height", "Height"], ["weight", "Weight"]];'), "out of the question's first line and Health details");
});

test("v373: the server: the guard stamps a date when it is set (dobAt, the server's clock); ft_drop_health keeps one so stamped; client_set_profile takes a date with no agreement and never holds it for a parent; the release day's 'saved before' ignores a stamped date", () => {
  const c = sql("client-consent.sql"), p = sql("client-profile.sql");
  assert.ok(c.includes("  if coalesce(new.data ->> 'birthday', '') = '' then new.data := new.data - 'dobAt';") && c.includes("  else new.data := jsonb_set(new.data, '{dobAt}', to_jsonb(now()));"), "the guard stamps it, whoever writes");
  assert.ok(c.includes("  select (case when d ? 'dobAt' then d") && c.includes("    - 'sex' - 'height' - 'bodyWeight' - 'heightUnit' - 'bodyUnit' - 'health'"), "ft_drop_health keeps a stamped date");
  assert.ok(c.includes("h_keys text[] := array['sex', 'height', 'bodyWeight', 'heightUnit', 'bodyUnit', 'health'];") && !c.includes("if k = 'birthday' and"), "no longer read-only with the health details");
  assert.ok(c.includes("((coalesce(data ->> 'birthday', '') <> '' and not (data ? 'dobAt'))"), "the release day's part, run again, never takes a stamped date for a saved health detail");
  assert.ok(p.includes("if p_key not in ('unit', 'birthday') and coalesce(v_data #>> '{choices,health,state}', '') not in ('agreed', 'paper') then raise exception 'no agreement'; end if;") && p.includes("if p_key not in ('unit', 'birthday') and v_val is not null and to_regprocedure('public.ft_needs_parent(jsonb)') is not null then"));
  assert.ok(p.includes("if p_key <> 'unit' and v_val is not null and coalesce(v_data ->> 'paused', '') = 'true' then raise exception 'paused'; end if;"), "a paused client: nothing new, the date of birth too");
});

test("v373: in the real page (dob-v373-probe.mjs, headless Chrome)", () => {
  const r = JSON.parse(execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "dob-v373-probe.mjs")], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());
  assert.deepStrictEqual(r.errors, []);
  assert.deepStrictEqual(r.personalRows, ["First Name", "Last Name", "Sign-In Email", "Phone", "Date of Birth"]);
  assert.deepStrictEqual(r.coachRow, { value: "Not Set", off: false }, "the coach sets it with no health answer");
  assert.deepStrictEqual(r.coachWheel, { open: true, under: true, cols: 3 }, "Apple's date wheel right under the row");
  assert.ok(r.coachSet.birthday && r.coachSet.stamped && r.coachSet.touched.includes("birthday") && r.coachSet.value !== "Not Set", JSON.stringify(r.coachSet));
  assert.strictEqual(r.coachClosed, true);
  assert.deepStrictEqual(r.healthRows, ["Sex", "Height", "Weight"]);
  assert.strictEqual(r.meAfterHero, true);
  assert.ok(r.clientSet.birthday && r.clientSet.stamped && r.clientSet.queued && r.clientSet.health === null, JSON.stringify(r.clientSet));
  assert.deepStrictEqual(r.paused, { wheel: false, alert: "Access Is Paused" });
  assert.strictEqual(r.kinds[0], "Sex, height and weight");
  assert.deepStrictEqual(r.ncRows, ["Email", "Phone", "Date of Birth"]);   /* (v374, the match list: email before phone, as Personal Details) */ assert.strictEqual(r.ncWheel, true); assert.notStrictEqual(r.ncValue, "Not Set");
  assert.ok(r.ncSaved && r.ncSaved.birthday && r.ncSaved.stamped, JSON.stringify(r.ncSaved));
  assert.deepStrictEqual([r.young.alert, r.young.err, r.young.open, r.young.parent, r.young.phone, r.young.email], [null, null, true, true, false, false], "v374 (his ask of 11 Dec 2026, Child-adding.jpg): a date under 13 in New Client makes a child client: no alert and no red line (check round 1, A-10: the sheet keeps what was typed), Phone and Email go, Parent or guardian comes");
  assert.notStrictEqual(r.young.value, "Not Set", "v374: the child's date is kept in the sheet (it was refused in v373)");
});
