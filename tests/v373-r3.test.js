// v373, check round 3: the date of birth's wheel saves when it closes, never a date it only rested on (Q-1, Q-4); a date entered again replaces a
// year kept for a teen, on the phone and the server (Q-2); the policy says so (Q-3); Delete Date of Birth reads the record again after its
// question (Q-6); the form's box turned off never over a person's own answer or a stop recorded on request (Q-7).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import { keepTeenYear } from "../app/model.js";
const here = path.dirname(fileURLToPath(import.meta.url)), read = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
const src = read("app/main.js"), cons = read("supabase/client-consent.sql"), pp = read("policies/privacy.md");
const app = await load();
const { fns, maps } = app;
const Y = new Date().getFullYear();
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "v373-r3-probe.mjs")], { encoding: "utf8", timeout: 180000 }).trim().split("\n").pop());

test("v373 (check round 3, Q-1, Q-4, Q-6): the date of birth's wheel in the real page", () => {
  assert.deepStrictEqual(P.q1, { birthday: null, minorUntil: null, minor: false }, "Q-1: a child's year reached through teen years: no date, no year kept (an adult never made a child)");
  assert.strictEqual(P.q4.birthday, P.q4.want12, "Q-4 (v374): a client whose stored date says under 13 is a child client: the date the wheel was left on (12) is the child's own, kept; a client who isn't a child yet is asked first (v374-child.test.js)");
  assert.deepStrictEqual(P.q6, { asked: true, wheel: false, birthday: null }, "Q-6: the date gone while the question was up: Delete closes the wheel");
});

test("v373 (check round 3, Q-2): a date entered again replaces a year kept for a teen: the model, the coach's own entry", () => {
  const r = { birthday: "1990-05-01", minorUntil: Y + 3 }; keepTeenYear(r, null, [`${Y}-06-15`]); assert.strictEqual(r.minorUntil, undefined, "a date set: the date decides");
  app.reset();
  try {
    app.set({ signedIn: true, clientMode: false, view: { name: "client", id: "c1" } });
    maps.clients.set("c1", { id: "c1", name: "Tom Lee", unit: "lb", birthday: `${Y - 15}-03-01`, dobAt: "2026-12-10T10:00:00.000Z", choices: { health: { state: "agreed", at: "2026-12-01T10:00:00.000Z", by: "client" } } });
    fns.setProfile("c1", "birthday", null); assert.strictEqual(maps.clients.get("c1").minorUntil, Y + 3, "his Delete of a teen date keeps the year");
    fns.setProfile("c1", "birthday", "1990-05-01"); assert.strictEqual(maps.clients.get("c1").minorUntil, undefined, "his real date entered again: the year goes");
  } finally { app.reset(); }
  assert.ok(cons.includes("if coalesce(new.data ->> 'birthday', '') <> '' and new.data ? 'minorUntil' and (tg_op = 'INSERT' or coalesce(old.data ->> 'birthday', '') <> coalesce(new.data ->> 'birthday', '')) then"), "the server's guard too (checked on PGlite)");
});

test("v373 (check round 3, Q-3, Q-7): the policy's words for the year kept; the form's box turned off checks what turning it on checks", () => {
  assert.ok(pp.includes("If your date of birth is deleted while you're under 18 (or one saved before December 11, 2026 is deleted with your health details), we keep only the year you turn 18 (not your date of birth), so the app still asks a parent or guardian until that year ends or a date of birth is entered again."));
  assert.ok(cons.includes("raise exception 'answered in the app'; end if;   -- (check round 3, Q-7) the form's box turned off never over the person's own answer") && cons.includes("raise exception 'stopped on request'; end if;   -- nor over a stop recorded on request"));
  assert.ok(src.includes("let dobPend = null;") && src.includes("    commitDob(); stopWheels();") && src.includes('dobPend = { id, v, key: screenKey() }; show(fmtBirthday(v)); addDel(); };'), "the wheel's date saved as it closes");
});
