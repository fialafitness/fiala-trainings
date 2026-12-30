// v373, check round 2: the second reviewer's findings, fixed. A date of birth under 18 deleted keeps the year the client turns 18, on the phone and
// on the server (E-2); "Delete Date of Birth" sits under its wheel (E-1); the server's share rule over a paper box never takes a Don't Allow taken back,
// nor one older than another answer of the person's (E-3); the client's own Stop storing names a date of birth saved before v373 (E-4); New Client's red
// line in sight on a small phone (E-5); the question asked again after a refusal waits for a sync begun after it (E-6, in emergency-v373.test.js); the
// policies' and the owner's duties' words (E-7); the date's row keeps its height as its wheel turns (E-8); a stop recorded on request stands above a
// form's box (E-9); the restore's words name dates of birth (E-10, in restore.test.js and consent.test.js).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import { keepTeenYear } from "../app/model.js";
const here = path.dirname(fileURLToPath(import.meta.url)), read = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
const src = read("app/main.js"), sync = read("app/sync.js"), cons = read("supabase/client-consent.sql"), pp = read("policies/privacy.md"), doc = read("CLAUDE.md");
const app = await load();
const { fns, maps } = app;
const Y = new Date().getFullYear(), DAYS = [`${Y}-06-15`];
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "v373-r2-probe.mjs")], { encoding: "utf8", timeout: 180000 }).trim().split("\n").pop());

test("v373 (check round 2, E-2): a date of birth under 18 deleted keeps the year the client turns 18: the model's rule, the coach's Delete, the client's, every merge that lays it", () => {
  const r = { birthday: null }; keepTeenYear(r, `${Y - 15}-03-01`, DAYS); assert.strictEqual(r.minorUntil, Y + 3, "15: the year kept");
  const a = { birthday: null }; keepTeenYear(a, "1985-01-01", DAYS); assert.strictEqual(a.minorUntil, undefined, "an adult: none");
  const k = { birthday: null, minorUntil: Y + 9 }; keepTeenYear(k, `${Y - 15}-03-01`, DAYS); assert.strictEqual(k.minorUntil, Y + 9, "a later year already kept stays");
  const s = { birthday: "1990-01-01" }; keepTeenYear(s, `${Y - 15}-03-01`, DAYS); assert.strictEqual(s.minorUntil, undefined, "a date set (a correction): no year");
  app.reset();
  try {
    app.set({ signedIn: true, clientMode: false, view: { name: "client", id: "c1" } });
    maps.clients.set("c1", { id: "c1", name: "Tom Lee", unit: "lb", birthday: `${Y - 15}-03-01`, dobAt: "2026-12-10T10:00:00.000Z", choices: { health: { state: "agreed", at: "2026-12-01T10:00:00.000Z", by: "client", parent: { name: "Pat", at: "2026-12-01T10:00:00.000Z" } } } });
    assert.strictEqual(fns.setProfile("c1", "birthday", null), true);
    const c = maps.clients.get("c1"); assert.deepStrictEqual([c.birthday || null, c.minorUntil], [null, Y + 3], "the coach's Delete: the year kept");
    maps.clients.set("c2", { id: "c2", name: "Ada Fox", unit: "lb", birthday: "1985-01-01", dobAt: "2026-12-10T10:00:00.000Z", choices: { health: { state: "agreed", at: "2026-12-01T10:00:00.000Z", by: "client" } } });
    fns.setProfile("c2", "birthday", null); assert.strictEqual(maps.clients.get("c2").minorUntil, undefined, "an adult's Delete: none");
    app.reset(); app.set({ signedIn: true, clientMode: true, myClientId: "c3", view: { name: "client", id: "c3" } });
    maps.clients.set("c3", { id: "c3", name: "Tia Ray", unit: "lb", email: "tia@x.com", birthday: `${Y - 16}-03-01`, dobAt: "2026-12-10T10:00:00.000Z", choices: { health: { state: "agreed", at: "2026-12-01T10:00:00.000Z", by: "client" } } });
    assert.strictEqual(fns.setProfile("c3", "birthday", null), true); assert.strictEqual(maps.clients.get("c3").minorUntil, Y + 2, "a teen's own Delete: the phone still reads under 18 (her parent still asked)");
  } finally { app.reset(); }
  assert.ok(src.includes('const yr = c.minorUntil; if (k === "birthday") keepTeenYear(c, was, DAYS());') && src.includes('if (c.minorUntil !== yr) profileTouched.get(cid).add("minorUntil");'), "setProfile keeps it, and the coach's save carries it");
  assert.strictEqual((sync.match(/keepTeenYear\((mine|d|rec), was, \[today\(\), laToday\(\)\]\)/g) || []).length, 3, "the three merges that lay a waiting date keep it too");
  assert.ok(cons.includes("if tg_op = 'UPDATE' and coalesce(new.data ->> 'birthday', '') = '' and coalesce(ft_age(old.data) < 18, false) then") && cons.includes("new.data := jsonb_set(new.data, '{minorUntil}', to_jsonb(greatest(extract(year from ft_date(old.data ->> 'birthday'))::int + 18,"), "and the server's guard, whoever deletes it (checked on PGlite)");
});

test("v373 (check round 2, E-3, E-9): the server: the share rule over a paper box skips a Don't Allow taken back or older than another answer; a stop on request stands above a form's box", () => {
  assert.ok(cons.includes("if p_kind = 'share' and p_answer = 'deny' and not coalesce(p_taken_back, false) and coalesce(v_cur ->> 'paper', '') = 'true'") && cons.includes("where e ->> 'kind' = 'share' and e ->> 'by' in ('client', 'parent') and ft_time(e ->> 'at') > v_at + interval '2 seconds') then"));
  assert.ok(cons.includes("if coalesce(v_data #>> '{choices,share,by}', '') = 'coach' and coalesce(v_data #>> '{choices,share,paper}', '') <> 'true' then raise exception 'stopped on request'; end if;"));
  assert.ok(src.includes('own = sh0.by === "client" || sh0.by === "parent" || (sh0.by === "coach" && sh0.paper !== true)') && src.includes('/stopped on request/.test(m) ? who + " asked to stop sharing in an emergency, so it stays stopped. " + who + " can allow it again in the app." : '));
});

test("v373 (check round 2, E-1, E-4, E-5, E-8, E-9): in the real page", () => {
  for (const k of ["coachOpen", "meOpen", "ncReopen"]) assert.deepStrictEqual(P[k], { kids: ["hd-wheel", "btn danger hd-del"], under: true }, "E-1: " + k + ": Delete Date of Birth under its wheel");
  assert.deepStrictEqual([P.stop_old, P.stop_since], ["Your health details are deleted, with the date of birth saved with them, and your coach won’t see them.", "Your health details are deleted, and your coach won’t see them."], "E-4");
  assert.deepStrictEqual(P.nc, { err: null, inSight: false, row: P.nc.row, parent: true }, "E-5 (superseded in v374, his ask of 11 Dec 2026): a date under 13 on a 375 x 667 phone shows no red line: the sheet asks for the parent or guardian");
  assert.deepStrictEqual([P.turn.heights, P.turn.tops, P.turn.dates > 20, P.closedMin], [1, 1, true, ""], "E-8: the row's height and the wheel's place stay as 35 dates turn by (21.65 px); none kept once closed");
  assert.deepStrictEqual([P.stopped, P.boxOff], [{ paperRow: false, list: "Not Allowed", foot: "Stopped on request · " + new Date("2026-12-02T18:00:00.000Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) }, { paperRow: true, list: false }], "E-9: her request's words stay; the form's own box off keeps the switch");
});

test("v373 (his pick B and his question of 11 Dec 2026): Delete Date of Birth asks first on a saved record; a date under 13 puts back the date the wheel opened on", () => {
  assert.deepStrictEqual(P.askCoach, { shown: true, title: "Delete Date of Birth?", text: "Jane\u2019s date of birth is deleted. You can enter it again at any time.", yes: "Delete" }, "the coach is asked first");
  assert.deepStrictEqual([P.afterCancel, P.afterDelete], ["1990-03-14", null], "Cancel keeps it; Delete deletes it");
  assert.deepStrictEqual([P.askClient, P.clientAfter], ["Your date of birth is deleted. You can enter it again at any time.", null], "the client is asked too");
  assert.deepStrictEqual(P.coachYoung, { asked: "Jane is under 13", birthday: "1990-03-14", row: P.coachYoung.row, wheel: false }, "Personal Details: the wheel turned year by year to a child's year keeps the date it opened on, never a date it rested on along the way (v374: the question first; its Cancel closes the wheel)");
  assert.ok(/^Mar 14, 1990/.test(P.coachYoung.row), P.coachYoung.row);
  assert.deepStrictEqual([P.ncYoung.row !== "Not Set" && / \((\d|1[0-2])\)$/.test(P.ncYoung.row), P.ncYoung.del, P.ncYoung.err, P.ncYoung.parent], [true, true, null, true], "New Client (v374): a child's date kept, under 13 (never an in-between 13), Delete Date of Birth under it, no red line, the parent or guardian asked for");
});

test("v373 (check round 2, E-7, E-10): the words: how to withdraw and delete, the owner's duty for an emergency, and what a restore keeps", () => {
  assert.ok(pp.includes("- **Withdraw your consent.** Turn off Store Health Details, Share in an Emergency or Share Time Zone with Coach in Settings → Privacy, or remove your photo."));
  assert.ok(pp.includes("- **Delete it.** In Settings → Personal Details, delete your date of birth (Delete Date of Birth, under its wheel). In Settings, clear any Health & Safety entry or set Sex back to") && pp.includes("a date of birth saved before then is still deleted with your health details (for example, when you turn off Store Health Details)."));
  assert.ok(doc.includes("except in an emergency during training when the client allowed it (Share in an emergency in the app, or the paper form's box; for a client under 18, with a parent or guardian) or when the law requires it,"));
  assert.ok(src.includes('const KEPT_WORDS = "Dates of birth, health details, Health & Safety, goals, photos,'));
});
