// v374, clients under 13 (his asks of 11 Dec 2026: "Yes I want to be able to legally track clients under 13 workouts ... sometimes I have clients who want me
// to train their children"; "Can it be in the app instead os separate paper ?"; "for children under 13 I can only collect their name and dob ... phone number
// and email will be the parents one"; the approved pictures .claude/mockups/clients-top/Child-*.jpg and CHILD-SPEC.md). A child never signs in; the coach keeps
// the name and date of birth, the parent link, and the workouts, sessions and packages he plans and logs, once a parent or guardian agrees in the app (their own,
// or his phone). Every test here fails on v373 (no child mode: model.js has none of these, New Client refused a date under 13, no parent's question).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { isChild, parentOf, childState, childReady, kidsOf, kidAnswer, applyChoice, youngRec } from "../app/model.js";
const sql = fs.readFileSync(new URL("../supabase/client-child.sql", import.meta.url), "utf8");
const src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8");
const app = await load();
const { fns, maps } = app;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const Y = new Date().getFullYear(), DAY = Y + "-06-15", AT = "2026-12-11T10:00:00.000Z";
const clientOn = (sb, extra) => { app.reset(); fns.leaveSettings(); app.set({ sb, signedIn: true, clientMode: true, myClientId: "c1", backend: fns.clientBackend, sessionEmail: "jane@x.com", view: { name: "client", id: "c1" } }); maps.clients.set("c1", { id: "c1", name: "Jane Doe", unit: "lb", email: "jane@x.com", ...(extra || {}) }); };

test("v374 model: a child is a client under 13 by the date of birth (or the year kept); the parent link; the parent's answer; planning waits for an agreement", () => {
  const kid = { birthday: (Y - 9) + "-05-02", parent: { id: "p1" } };
  assert.deepStrictEqual([isChild(kid, DAY), isChild({ birthday: (Y - 13) + "-01-01" }, DAY), isChild({ birthday: (Y - 30) + "-01-01" }, DAY), isChild(null, DAY)], [true, false, false, false], "under 13 on the day (13 on the day itself is not)");
  assert.strictEqual(isChild({ minorUntil: Y + 9 }, DAY), youngRec({ minorUntil: Y + 9 }, DAY), "the year kept after a child's date was deleted still says so, as youngRec");
  assert.deepStrictEqual([parentOf(kid), parentOf({ parent: { name: "Chris Lee", phone: "1" } }), parentOf({ parent: { name: "  " } }), parentOf({ parent: [] }), parentOf({})], [{ id: "p1" }, { name: "Chris Lee", phone: "1" }, null, null, null], "one of his clients ({ id }) or someone else ({ name, ... }); nothing else");
  assert.deepStrictEqual([childState({}), childState({ choices: { child: { state: "agreed" } } }), childState({ choices: { child: { state: "declined" } } }), childState({ choices: { child: { state: "x" } } })], ["", "agreed", "declined", ""]);
  assert.deepStrictEqual([childReady(kid, DAY), childReady({ ...kid, choices: { child: { state: "agreed", at: AT } } }, DAY), childReady({ ...kid, choices: { child: { state: "declined", at: AT } } }, DAY), childReady({ birthday: "1990-01-01" }, DAY)], [false, true, false, true], "a child's workouts wait for a parent's Agree; anyone else's never wait");
  const mom = { kids: [{ id: "k1", first: "Mia" }, { first: "x" }, null], choices: { kids: { k1: { state: "agreed", at: AT, via: "app" }, k2: { state: "maybe" } } } };
  assert.deepStrictEqual([kidsOf(mom), kidAnswer(mom, "k1"), kidAnswer(mom, "k2"), kidAnswer(mom, "k3")], [[{ id: "k1", first: "Mia" }], { state: "agreed", at: AT, via: "app" }, null, null]);
  const r = applyChoice({ choices: { zone: { state: "deny", at: AT }, kids: { k0: { state: "agreed", at: AT, via: "coach" } } } }, "kid:k1", "decline", "Jane Doe", AT, DAY, "parent", "a1");
  assert.deepStrictEqual(r.choices, { zone: { state: "deny", at: AT }, kids: { k0: { state: "agreed", at: AT, via: "coach" }, k1: { state: "declined", at: AT, via: "app", id: "a1" } } }, "her answer about a child shown at once beside the others, as client_set_child marks it on her record");
});

test("v374: the parent's answer in her own app goes through client_set_child (her name, how long ago, its id), kept on the phone until it lands", async () => {
  const sb = makeSupabase(), sent = [];
  sb.rpcs.client_set_child = async (a) => { sent.push(a); return "ok"; };
  clientOn(sb, { kids: [{ id: "k1", first: "Mia" }] });
  assert.strictEqual(fns.setChoice("kid:k1", "agree", "Jane Doe", "parent"), true);
  { const k = maps.clients.get("c1").choices.kids.k1, a = maps.pendingChoices.get("c1").get("kid:k1"); assert.deepStrictEqual(k, { state: "agreed", at: k.at, via: "app", id: a.id }, "shown at once"); assert.ok(a && a.parent === "Jane Doe", "kept on the phone with her name"); }
  await settle();
  assert.strictEqual(sent.length, 1, JSON.stringify(sent));
  { const a = sent[0]; assert.deepStrictEqual([a.p_child, a.p_answer, a.p_name, Number.isInteger(a.p_age) && a.p_age >= 0 && a.p_age < 60, typeof a.p_id === "string" && a.p_id.length > 8], ["k1", "agree", "Jane Doe", true, true]); }
  assert.ok(!maps.pendingChoices.has("c1"), "landed: off the phone's queue");
  app.reset();
});

test("v374: client-child.sql not run yet: her answer about a child waits on the phone (S.childMissing) while her other answers still go; refused for good: off the phone, the answer it replaced back", async () => {
  { const sb = makeSupabase(), sent = [];
    sb.rpcs.client_set_choice = async (a) => { sent.push(a.p_kind); return "ok"; };   // client_set_child not there: PGRST202
    clientOn(sb, { kids: [{ id: "k1", first: "Mia" }] });
    fns.setChoice("kid:k1", "decline", "Jane Doe", "parent"); fns.setChoice("zone", "deny");
    await settle();
    assert.deepStrictEqual([app.get().childMissing, sent, maps.pendingChoices.get("c1") && maps.pendingChoices.get("c1").has("kid:k1"), maps.pendingChoices.get("c1") && maps.pendingChoices.get("c1").has("zone")], [true, ["zone"], true, false], "the time zone's Don't Allow went; the child's answer waits (no rule yet)");
    app.reset(); }
  { const sb = makeSupabase();
    sb.rpcs.client_set_child = async () => { const e = new Error("not allowed"); e.code = "P0001"; throw e; };   // the coach linked another parent meanwhile
    clientOn(sb, { kids: [{ id: "k1", first: "Mia" }] });
    fns.setChoice("kid:k1", "agree", "Jane Doe", "parent");
    await settle();
    const c = maps.clients.get("c1");
    assert.deepStrictEqual([c.choices.kids && c.choices.kids.k1, maps.pendingChoices.has("c1") && maps.pendingChoices.get("c1").has("kid:k1")], [undefined, false], "refused: off the phone, and her copy no longer says she answered");
    app.reset(); }
});

test("v374: the restore rules for a child: the parent's answer and the parent link stay as here, and a backup never gives a child an email, phone, notes or videos of her own", () => {
  const C = "1b4e28ba-2fa1-41d2-883f-0016d3cca427", W = "2b4e28ba-2fa1-41d2-883f-0016d3cca427", P = "3b4e28ba-2fa1-41d2-883f-0016d3cca427";
  const here = { id: C, name: "Mia Smith", first: "Mia", last: "Smith", unit: "lb", birthday: (Y - 9) + "-05-02", dobAt: AT, parent: { id: P }, choices: { child: { state: "agreed", at: AT, by: "parent", name: "Jane Smith", via: "app" } } };
  const row = (x) => ({ id: "r1", label: "1", name: "Squat", sets: 3, reps: "10", weights: [], repsDone: [], setsDone: 0, done: false, alts: [], ...x });
  app.reset(); app.set({ signedIn: true, clientMode: false, backend: fns.cloudBackend });
  maps.clients.set(P, { id: P, name: "Jane Smith", unit: "lb", email: "jane@example.com" });
  maps.clients.set(C, JSON.parse(JSON.stringify(here))); maps.seenAt.set("clients/" + C, "S1");
  maps.trainings.set(W, { id: W, clientId: C, date: "2026-12-01", createdAt: AT, title: "Fun circuit", rows: [row()] }); maps.seenAt.set("trainings/" + W, "S1");
  /* a backup from before she was found to be under 13: an adult's copy with her own email, phone, photo, answers and posts */
  const file = { app: "fiala-trainings", format: 1, clients: { [P]: maps.clients.get(P), [C]: { id: C, name: "Mia Smith", first: "Mia", last: "Smith", unit: "lb", email: "mia@example.com", phone: "+1 555 0177", birthday: "1990-12-10", dobAt: AT, photo: "v1", choices: { health: { state: "agreed", at: AT } } } },
    trainings: { [W]: { id: W, clientId: C, date: "2026-12-01", createdAt: AT, title: "Fun circuit v1", rows: [row({ posts: [{ id: "p1", text: "hurts", by: "client" }], answers: [{ id: "a1", text: "rest it" }], clientNote: "felt ok", clientNoteBy: "client", clientNoteAt: AT })] } } };
  const plan = fns.planRestore(JSON.parse(JSON.stringify(file)));
  const c = plan.cs.find((x) => x.id === C) || maps.clients.get(C), t = plan.ts.find((x) => x.id === W) || maps.trainings.get(W);
  assert.deepStrictEqual([c.parent, c.email, c.phone, c.photo, c.birthday, c.choices], [{ id: P }, undefined, undefined, undefined, here.birthday, here.choices], "the child stays a child: the parent link, date and answer as here; no email, phone or photo of her own");
  assert.ok(!!t && t.title === "Fun circuit v1", "the workout is in the plan (the coach's title changed)");
  fns.applyRestore(plan);
  const c2 = maps.clients.get(C), t2 = maps.trainings.get(W);
  assert.deepStrictEqual([c2.parent, c2.email, c2.phone, c2.choices], [{ id: P }, undefined, undefined, here.choices], "and as Restore is tapped");
  assert.deepStrictEqual([t2.rows[0].posts, t2.rows[0].answers, t2.rows[0].clientNote, t2.title], [undefined, undefined, undefined, "Fun circuit v1"], "her notes and videos (and the answers to them) never come back; what the coach planned does");
  /* a child the app no longer has (deleted) comes back with no answer (the parent is asked again) and no sign-in */
  app.reset(); app.set({ signedIn: true, clientMode: false, backend: fns.cloudBackend }); maps.clients.set(P, { id: P, name: "Jane Smith", unit: "lb", email: "jane@example.com" });
  const back = fns.planRestore({ app: "fiala-trainings", format: 1, clients: { [C]: { ...here, email: "x@example.com", phone: "1", kids: [{ id: "z", first: "Z" }] } }, trainings: {} });
  { const b = back.cs.find((x) => x.id === C); assert.deepStrictEqual([b.choices, b.email, b.phone, b.kids, b.parent], [undefined, undefined, undefined, undefined, { id: P }], "a child back in the app: no answers, nothing of a sign-in"); }
  app.reset();
});

test("v374: supabase/client-child.sql: the guard strips what a child never has, keeps the parent link, never reads null as true; the rules' checks", () => {
  for (const k of ["email", "phone", "photo", "goals", "goalWeek", "zone", "kids", "sex", "height", "bodyWeight", "heightUnit", "bodyUnit", "health"]) assert.ok(new RegExp("- '" + k + "'").test(sql.slice(sql.indexOf("create or replace function ft_child_guard"), sql.indexOf("create trigger ft_clients_young"))), "the guard strips " + k);
  assert.ok(/coalesce\(jsonb_typeof\(d -> 'parent'\) = 'object', false\)\s+and \(coalesce\(ft_under13\(d\), false\) or \(coalesce\(ft_young\(d\), false\) and coalesce\(d ->> 'email', ''\) = ''\)\)/.test(sql) && /select coalesce\(ft_age\(d\) < 13, false\)/.test(sql), "ft_child: true or false, never null (ft_young answers null for an adult: the PGlite check found a NOT read it as a child and stripped a parent's own record)");
  assert.ok(/if not \(coalesce\(ft_child\(new\.data\), false\) or \(tg_op = 'UPDATE' and coalesce\(ft_child\(old\.data\), false\)/.test(sql) && /if not \(coalesce\(ft_under13\(v_new\), false\) or \(p_birthday is null and coalesce\(ft_child\(v_data\), false\)\)\)/.test(sql) && /or coalesce\(ft_young\(v_par\), false\)/.test(sql) && /if not coalesce\(ft_child\(v_data\), false\) then raise exception 'not a child'/.test(sql), "every read of ft_young or ft_child is coalesced");
  assert.ok(sql.includes("drop trigger if exists ft_clients_young on ft_clients;") && sql.includes("create trigger ft_clients_young before insert or update on ft_clients for each row execute function ft_child_guard();"), "the trigger sorts after ft_clients_consent (triggers run by name), so the consent guard's restored choices are stripped after it");
  assert.ok(/if tg_op = 'UPDATE' and jsonb_typeof\(old\.data -> 'parent'\) = 'object' and jsonb_typeof\(new\.data -> 'parent'\) is distinct from 'object' and coalesce\(ft_young\(new\.data\), false\) then\s+new\.data := jsonb_set\(new\.data, '\{parent\}', old\.data -> 'parent'\);/.test(sql), "a child's parent link stays against a copy without it");
  for (const [f, sig] of [["client_set_child", "uuid, text, text, integer, text"], ["coach_child_agree", "uuid, text, text"], ["coach_make_child", "uuid, text, jsonb"]]) assert.ok(sql.includes("revoke execute on function " + f + "(" + sig + ") from public, anon;") && sql.includes("grant execute on function " + f + "(" + sig + ") to authenticated;"), f + ": signed-in users only");
  assert.ok(/if my_email\(\) = '' then raise exception 'not signed in'; end if;/.test(sql) && /<> v_me::text then raise exception 'not allowed'/.test(sql), "client_set_child: only the parent the coach linked");
  assert.ok((sql.match(/if not is_trainer\(\) then raise exception 'not allowed'; end if;/g) || []).length === 2, "the coach's two rules: the coach only");
  assert.ok(/not exists \(select 1 from trainers tr where lower\(tr\.email\) = v_email\)/.test(sql) && /exception when others then v_sign := 'kept';/.test(sql), "a sign-in deleted only when it is not the coach's, and a refusal by Supabase is told ('kept'), never an error");
  { const mk = sql.slice(sql.indexOf("create or replace function coach_make_child"), sql.indexOf("revoke execute on function coach_make_child")); assert.ok((mk.match(/logSeq/g) || []).length === (mk.match(/jsonb_typeof\(rr -> 'logSeq'\) = 'number'/g) || []).length, "his pick B: the conversion keeps the sets her own app logged (since check round 10 it only reads whether she logged since she was last made a child)"); }
  assert.strictEqual((sql.match(/if v_state = 'declined' then perform ft_child_clear\(p_child\); end if;/g) || []).length, 2, "a parent's Don't Allow, in their app or on the coach's phone, clears what she logged in her own app");
  assert.ok(sql.includes("revoke execute on function ft_child_clear(uuid) from public, anon, authenticated;"), "ft_child_clear: only the rules call it");
  assert.ok(sql.trim().endsWith("select 'client-child.sql applied' as result;"), "the result line his step names");
  assert.ok(!/function client_my_data/.test(sql), "client_my_data stays as it is, in its four files (a child has no email, so it never serves one)");
  assert.ok(/p_age: Math\.max\(0, Math\.round\(\(Date\.now\(\) - \(Date\.parse\(a\.at\) \|\| Date\.now\(\)\)\) \/ 1000\)\), p_id: a\.id \|\| null \}\) : rpc\("client_set_choice"/.test(fs.readFileSync(new URL("../app/sync.js", import.meta.url), "utf8")), "the app sends a parent's answer through client_set_child with its age and id");
  assert.ok(src.includes('maxlength="80"') || fs.readFileSync(new URL("../index.html", import.meta.url), "utf8").includes('id="ncPName" type="text" placeholder="Parent&rsquo;s name" maxlength="80"'), "the parent's name: 80 characters, as the rules");
});

test("v374: in the real page (v374-child-probe.mjs, headless Chrome): New Client, the waiting page, the card, Personal Details, Privacy, Agree on This Phone, someone else, a Don't Allow, 13 now, a date entered later, the parent's own app", () => {
  const r = JSON.parse(execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "v374-child-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
  assert.ok(!r.error, r.error); assert.deepStrictEqual(r.errors, [], "no error in the page");
  assert.deepStrictEqual([r.a1.phone, r.a1.email, r.a1.parent, r.a1.val, r.a1.ok, r.a1.err, / \(9\)$/.test(r.a1.dob)], [false, false, true, "Choose", false, null, true], "a date under 13 (Child-adding.jpg 1): Phone and Email go, Parent or guardian comes, the check waits");
  assert.strictEqual(r.a1.foot, "Mia is under 13, so Mia doesn’t sign in to the app. Mia’s parent or guardian agrees, and their phone and email are the ones used for Mia.");
  assert.deepStrictEqual([r.a2.open, r.a2.title, r.a2.rows[0], r.a2.rows.slice(1).sort(), r.a2.brand, r.a2.onTop], [true, "Parent or Guardian", "Someone else", ["Alex Moreno", "Jane Smith"], true, true], "the list over the sheet, taking taps (it opened under the sheet's inert first): Someone else in purple, then his clients");
  assert.deepStrictEqual([r.a3.val, r.a3.phone, r.a3.email, r.a3.ok], ["Jane Smith", "+1 555 0100", "jane@example.com", true], "Jane chosen: her own phone and email, read from her card");
  assert.strictEqual(r.a3.foot, "Mia doesn’t sign in. Jane’s phone and email are the ones used for Mia. Jane is asked to agree in the app, or on your phone.");
  assert.deepStrictEqual([r.a4.parent, r.a4.email, r.a4.phone, r.a4.dobAt, r.a4.onPage, r.a4.dirty, r.a4.kids.length, r.a4.kids[0].first], [{ id: "c1" }, true, true, true, true, true, 1, "Mia"], "saved: the link, never a phone or email of the child's; Jane's record lists Mia (her app asks once); Mia's page opens");
  assert.deepStrictEqual([r.a5.card, r.a5.title, r.a5.btn, r.a5.gym, r.a5.notesTab, r.a5.plusOff, r.a5.sub, r.a5.dot], [true, "Waiting for Jane to agree", "Agree on This Phone", false, false, true, "9 years old · Jane Smith’s child", false], "the waiting page (Child-adding.jpg 4): the card, the + off, no Record your gym, no Coaching, the line under the name");
  assert.deepStrictEqual([r.a6.made, r.a6.alert, r.a6.view], [0, "Waiting for a parent or guardian", "client"], "nothing planned until a parent agrees");
  assert.deepStrictEqual([r.a6b.days, r.a6b.alert], [false, "Waiting for a parent or guardian"], "(round 1, A-1) no day picker for a waiting child (Use for client, a week, Copy workout): said why first");
  assert.deepStrictEqual([r.a7.health, r.a7.safety, r.a7.goals, r.a7.units, r.a7.plan, r.a7.privacy, r.a7.personal, r.a7.del, r.a7.addPhoto, r.a7.line], [false, false, false, true, true, true, true, true, false, "9 years old · Jane Smith’s child"], "the card (Child-under-13.jpg 3): Personal Details, Units, Plan & Access, Privacy, Delete Client; no photo");
  assert.deepStrictEqual([r.a8.email, r.a8.phone, r.a8.dob, r.a8.parent, r.a8.val, r.a8.pphone, r.a8.pemail, r.a8.typed, r.a8.teen], [false, false, true, true, "Jane Smith", "+1 555 0100", "jane@example.com", false, false], "Personal Details (Child-every-step.jpg 8): her name and date of birth; Jane's phone and email");
  assert.strictEqual(r.a8.foot, "Mia’s texts go to Jane’s phone. Jane’s phone and email are changed on Jane’s card.");
  assert.deepStrictEqual([r.a8.change, r.a8c.onJane, r.a8c.back], [true, true, true], "(round 1, A-8) Change Parent or Guardian; (A-9) the parent's page, and Back one step to Mia's Personal Details");
  assert.strictEqual(r.a8b.first, "Mya", "a child renamed: Jane's list of children follows, so her app asks with the new name");
  assert.deepStrictEqual([r.a9.list, r.a9.val, r.a9.agree, r.a9.choose, r.a9.del, r.a9.consent, r.a9.intro], [true, "Waiting for Jane", true, false, false, false, false], "Privacy (Child-parent-agrees.jpg): Parent's agreement, Agree on This Phone");
  assert.deepStrictEqual([r.b1.title, r.b1.sub, r.b1.kinds, r.b1.policy, r.b1.href, r.b1.field, r.b1.btns, r.b1.agreeOff], ["Keep Mia’s training records?", "For Mia’s parent or guardian, here on the coach’s phone. Mia is under 13 and doesn’t use the app.", ["Mia’s name and date of birth", "The workouts and sessions from Mia’s training"], "Privacy Policy", "privacy.html", "Your name", ["Don’t Allow", "Agree"], true], "Agree on This Phone (B): the question, the Privacy Policy, her name before Agree");
  assert.deepStrictEqual([r.b2.call, r.b2.state, /^Jane Smith · [A-Z][a-z]{2} \d{1,2}$/.test(r.b2.val), r.b2.agree], [[{ p_child: r.b2.call[0] && r.b2.call[0].p_child, p_name: "Jane Smith", p_answer: "agree" }], "agreed", true, false], "her answer through coach_child_agree, her name tidied; Privacy then says who and when");
  assert.ok(/^Jane agreed on your phone on [A-Z][a-z]{2} \d{1,2}, \d{4}\. Mia doesn’t sign in\. You keep only Mia’s name, date of birth, workouts and sessions\. Jane can ask you to see, correct or delete them at any time\.$/.test(r.b2.foot), r.b2.foot);
  assert.deepStrictEqual([r.b3.card, r.b3.plusOff, r.b3.canPlan, r.b4.made, r.b4.view], [false, false, true, 1, "training"], "agreed: the page is ready, a workout is added as for anyone");
  assert.ok(r.b6.items.length > 2 && !r.b6.items.includes("Add Note") && r.b6.items.includes("Copy workout"), "(round 1, A-19) no private note on a child's workout (nothing shows a child's notes): " + JSON.stringify(r.b6.items));
  assert.deepStrictEqual([r.b5.childOff, r.b5.tplOff, r.b5.card], [true, false, false], "the + off on a waiting child's page only: the Templates page's + right after it is not dimmed");
  assert.deepStrictEqual([r.c1.val, r.c1.typed, r.c1.clientRows, r.c1.ok, r.c1.focus], ["Someone else", [true, true, true], false, false, true], "someone else (Child-parent-not-client.jpg): name, phone and email typed here, the name first");
  assert.deepStrictEqual([r.c2.ok, r.c2.foot, r.c3.err, r.c3.open], [true, "Leo doesn’t sign in. Chris’s phone and email are the ones used for Leo. Chris agrees on your phone.", "That email doesn’t look complete.", true]);
  assert.deepStrictEqual([r.c4.parent, r.c4.email, r.c4.phone], [{ name: "Chris Lee", phone: "+1 555 0142", email: "chris@example.com" }, true, true], "kept for the child: the parent's name, phone and email");
  assert.deepStrictEqual([r.c5.title, r.c5.text, r.c5.msg, r.c5.label], ["Waiting for Chris to agree", "Chris doesn’t use the app, so Chris agrees here, on your phone. Until then, you can’t add Leo’s workouts.", "sms:+15550142", "Message Chris"], "the Messages circle texts the parent's phone");
  assert.deepStrictEqual([r.c6.val, r.c6.name, r.c6.typed, r.c6.foot], ["Someone else", "Chris Lee", [true, true, true], "Chris isn’t your client: Chris’s name, phone and email are kept here, for Leo. Leo’s texts go to Chris’s phone."], "Personal Details: changed here");
  assert.deepStrictEqual([r.c7.parent, r.c7.dirty], [{ name: "Chris Lee", phone: "+1 555 0199", email: "chris@example.com" }, true], "a new phone kept; an emptied name keeps the name kept (required)");
  assert.deepStrictEqual([r.d1.card, r.d1.title, r.d1.btn, r.d1.red, r.d2.card, r.d2.up, r.d2.title, r.d2.yes], [true, "Alex didn’t agree", "Delete Client", true, false, true, "Delete Ava Smith?", "Delete Client"], "a parent's Don't Allow: Delete Client asks over this very page (29 Dec 2026; until then it opened her card, whose own question stood in the button's place)");
  assert.deepStrictEqual([r.d1.val, r.d3.words], ["Alex didn’t agree", "All of Alex’s workouts are deleted too. They can’t be brought back. Ava stays, with no parent or guardian until you choose one on Ava’s card."], "(round 1, A-15) the plan's words; (A-17) Delete Client of a parent names the child left with no parent");
  assert.deepStrictEqual([r.e1.card, r.e1.gym, r.e1.notesTab, r.e2.health, r.e2.goals, r.e3.email, r.e3.phone, r.e3.parent, r.e3.val, r.e3.foot, r.e3.change], [false, true, true, true, true, true, false, true, "Alex Moreno", false, false], "13 now (Child-every-step.jpg 10): a client as any teen, her own Sign-in email offered, the parent's rows kept");
  assert.strictEqual(r.e3.teen, "Mia is 13 now. To give Mia the app, add Mia’s own email as Sign-in email: Mia agrees in the app, then a parent, as for every teen.");
  assert.deepStrictEqual([r.f1.title, r.f1.yes, r.f1.shown, r.f1.birthday, r.f1.wheel, / \((\d|1[0-2])\)$/.test(r.f1.row)], ["Lia is under 13", "Choose Parent or Guardian", true, "1990-12-10", true, true], "a date entered later (Child-date-later.jpg 1): asked first over the open wheel and its date, nothing kept yet (asked once: the wheel reports a stop twice)");
  assert.deepStrictEqual([r.f2.birthday, r.f2.wheel, r.f2.row], ["1990-12-10", false, "Dec 10, 1990 (" + (new Date().getMonth() === 11 && new Date().getDate() >= 10 ? Y - 1990 : Y - 1991) + ")"], "Cancel: the date as it was");
  assert.deepStrictEqual([r.f3.pick, r.f3.rows], [true, ["Someone else", "Alex Moreno"]], "the parent's list (never the client herself)");
  assert.deepStrictEqual([r.f4.call.length, r.f4.call[0] && r.f4.call[0].p_client, r.f4.call[0] && r.f4.call[0].p_parent, r.f4.email, r.f4.photo, r.f4.parent, r.f4.kids, r.f4.wheel, r.f4.parentList, r.f4.val, r.f4.emailRow], [1, "c1", { id: "c2" }, true, true, { id: "c2" }, [{ id: "c1", first: "Lia", logged: true }], false, true, "Alex Moreno", false], "Choose: coach_make_child with the date and the parent; the record as the server returns it (no email, no photo); the parent's list of children");
  assert.strictEqual(r.f4.call[0].p_birthday, (Y - 9) + "-12-10", "the date the wheel ended on (9 years old), the one the row showed under the question, never its first stop under 13 (12)");
  assert.strictEqual(r.f1.text, "A child under 13 doesn’t sign in to the app. To keep training Lia, choose a parent or guardian, who then agrees. Lia’s sign-in email and phone are removed, and so are Lia’s notes, videos, photo, health details and goals, and your private notes about Lia. The workouts Lia logged stay only if the parent or guardian agrees.", "his pick B of 11 Dec 2026: her logged workouts stay for the parent to decide");
  assert.deepStrictEqual([r.f5.set, r.f5.finished, r.f5.logged, r.f5.kid], [2, true, true, { id: "c1", first: "Lia", logged: true }], "her own set and finish kept (his pick B); the parent's list says she logged in the app, so their question names it");
  assert.deepStrictEqual(r.f6, { sub: "For Lia’s parent or guardian, here on the coach’s phone. Lia is under 13 and doesn’t use the app. If you don’t allow this, the workouts Lia logged in the app are deleted.", kinds: ["Lia’s name and date of birth", "The workouts and sessions from Lia’s training", "The workouts Lia logged in the app so far"] }, "the question says her workouts logged so far are kept, and what a Don't Allow does");
  assert.deepStrictEqual([r.g1.chips, r.g1.canPlan, r.g2.view, r.g2.alert], [0, false, "client", "Waiting for a parent or guardian"], "a waiting child's workout stays shut (no chips; opened from anywhere: said why)");
  assert.deepStrictEqual([r.g4.today, r.g4.news, r.g5.overview, r.g5.tab, r.g6.report, r.g6.alert], [null, { done: 0, notes: [], workouts: [], others: [] }, false, "profile", false, "Waiting for a parent or guardian"], "his pick B: nothing of a waiting child's is used: no Today circle, no Notifications, no Progress, no report");
  assert.deepStrictEqual([r.g7.planCard, r.g7.agreed], [false, true], "nor the sessions card (it counts the workouts she finished herself), until a parent agrees");
  assert.deepStrictEqual([r.g3.opened, r.g3.sheet, r.g3.alert], [false, false, "Waiting for a parent or guardian"], "its preview sheet too (the Today circles, a chip)");
  assert.deepStrictEqual([r.h1.title, r.h1.sub, r.h1.kinds, r.h1.policy, r.h1.href, r.h1.field], ["Keep Mia’s training records?", "Mia is under 13 and doesn’t use the app, so a parent or guardian agrees.", ["Mia’s name and date of birth", "The workouts and sessions from Mia’s training"], "Privacy Policy", "privacy.html", ""], "the parent's own app (Child-parent-agrees.jpg A): her name is never offered for her");
  assert.deepStrictEqual([r.h2.kid && r.h2.kid.state, r.h2.kid && r.h2.kid.via, r.h2.queued, r.h3.again], ["agreed", "app", true, false], "her Agree shown at once and kept on the phone until it lands; not asked again");
  assert.deepStrictEqual([r.h4.asked, r.h5.kid, r.h5.queued, r.h6.again, r.h7.nextOpen], ["Keep Ava’s training records?", null, false, false, true], "Not now: nothing kept; not asked again this session; asked again at the next open");
  assert.strictEqual(r.h8.asked, "Keep Kit’s training records?", "(round 1, A-16) a parent whose own access is paused is asked too (nothing of hers is stored)");
  assert.deepStrictEqual([r.g8.ask, r.g8.title, r.g8.btn], [false, "Zed is under 13", "Choose Parent or Guardian"], "(round 1, A-17) a child whose parent's record was deleted: no conversion question; the card asks to choose another");
});
