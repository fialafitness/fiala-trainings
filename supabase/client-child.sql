-- ============================================================
-- Fiala Trainings — clients under 13, trained with a parent's or guardian's agreement (v374)
-- Paste into Supabase: SQL Editor → New query → Run. Safe to run more than once.
-- The owner's asks of 11 Dec 2026: "Yes I want to be able to legally track clients under 13 workouts ... sometimes I have clients who
-- want me to train their children"; the parent agrees in the app ("Can it be in the app instead os separate paper ?"); his rule "for
-- children under 13 I can only collect their name and dob ... phone number and email will be the parents one"; the pictures approved
-- ("Yes I like that", "Looks good", "Sounds good").
-- A child under 13 never signs in to the app. Nothing is collected from the child: the coach enters what the parent tells him, and the
-- parent agrees in the app (COPPA covers what is collected online from a child; an electronic signature: ESIGN 15 U.S.C. 7006, and
-- Washington's RCW 19.373.010 "written consent provided by electronic means"; Canada: a parent consents for a child under 13).
-- A child's record (one under 13 by ft_young, with a parent or guardian linked) keeps, and nothing else:
--   first and last name and date of birth;
--   parent = { id }: one of the coach's clients (their phone and email are read from that client's own record, never copied), or
--            { name, phone, email }: someone who isn't a client (kept here, for the child; they agree on the coach's phone);
--   choices.child = { state: 'agreed' | 'declined', at, by: 'parent', name, via: 'app' | 'coach' }: the parent's answer to "Keep
--            <first>'s training records?", with the name they typed (server-owned as the other answers: client-consent.sql's guard keeps
--            choices exactly as the server has them for every other write), and in choices.log;
--   the workouts and sessions the coach plans and logs, packages, the units, Plan & Access and Messages via.
-- A parent who is one of the coach's clients: their own record lists the children linked to them (kids = [{ id, first }], written by
-- the coach's app), and holds their answers (choices.kids = { <child id>: { state, at, via } }), so their app asks once per child.
-- Needs cloud.sql (is_trainer), client-access.sql (my_email) and client-consent.sql (ft_young, ft_date, ft_time, ft_log) to have been
-- run before, as they were. Run it after client-consent.sql.
-- ============================================================

-- under 13 for certain: a date of birth under 13, or, with no date, the year kept (the birth year + 18) before the year they turn 13 (in that
-- year itself the year can't tell 12 from 13: check round 1, A-11, A-12)
create or replace function ft_under13(d jsonb) returns boolean language sql stable as $$
  select coalesce(ft_age(d) < 13, false)
    or (coalesce(d ->> 'birthday', '') = '' and jsonb_typeof(d -> 'minorUntil') = 'number'
        and extract(year from (now() at time zone 'America/Los_Angeles'))::numeric < (d ->> 'minorUntil')::numeric - 5)
$$;
-- a child's record: a parent or guardian linked and under 13; in the year a child with no date turns 13, one with no sign-in email of their own
-- (a client of 13 who signs in and deletes her date of birth stays a client: check round 1, A-12). True or false, never null: ft_young
-- answers null for a record with no year kept, which a NOT would read as true.
create or replace function ft_child(d jsonb) returns boolean language sql stable as $$
  select coalesce(jsonb_typeof(d -> 'parent') = 'object', false)
    and (coalesce(ft_under13(d), false) or (coalesce(ft_young(d), false) and coalesce(d ->> 'email', '') = ''))
$$;

-- the guard for a child's record (fires before every insert or update of a client's record, after client-consent.sql's guard: the
-- triggers of one table run in the order of their names, and ft_clients_young sorts after ft_clients_consent): a child never signs in,
-- so no email or phone of their own (the parent's are read from the parent's record, or kept in parent), and nothing only a person who
-- uses the app gives: no health details, Health & safety, photo, goals, time zone or answers of their own (a parent's answer stays)
create or replace function ft_child_guard() returns trigger language plpgsql as $$
begin
  if new.data is null or jsonb_typeof(new.data) <> 'object' then return new; end if;
  if tg_op = 'UPDATE' and jsonb_typeof(old.data -> 'parent') = 'object' and jsonb_typeof(new.data -> 'parent') is distinct from 'object' and coalesce(ft_young(new.data), false) then
    new.data := jsonb_set(new.data, '{parent}', old.data -> 'parent');   -- a child's parent link stays while they are under 13: an old copy, or a backup from before, never makes them a client with a sign-in of their own again
  end if;
  if not (coalesce(ft_child(new.data), false) or (tg_op = 'UPDATE' and coalesce(ft_child(old.data), false) and jsonb_typeof(new.data -> 'parent') = 'object' and coalesce(ft_young(new.data), false))) then return new; end if;   -- (a child stays one while the year kept may say under 13: an email added in the year they turn 13 still goes)
  new.data := new.data - 'email' - 'phone' - 'photo' - 'goals' - 'goalWeek' - 'zone' - 'kids'
    - 'sex' - 'height' - 'bodyWeight' - 'heightUnit' - 'bodyUnit' - 'health';
  if jsonb_typeof(new.data -> 'choices') = 'object' then
    new.data := jsonb_set(new.data, '{choices}', ((new.data -> 'choices') - 'zone' - 'health' - 'share' - 'kids' - 'log')
      || jsonb_build_object('log', coalesce((select jsonb_agg(e) from jsonb_array_elements(case when jsonb_typeof(new.data #> '{choices,log}') = 'array' then new.data #> '{choices,log}' else '[]'::jsonb end) e
                                             where e ->> 'kind' = 'child'), '[]'::jsonb)));
  end if;
  if not exists (select 1 from jsonb_array_elements(case when jsonb_typeof(new.data #> '{choices,log}') = 'array' then new.data #> '{choices,log}' else '[]'::jsonb end) e where e ->> 'kind' = 'child' and e ->> 'answer' = 'made') then   -- (check round 8, H-2) every child's record says when the server first held it as a child's (New Client's insert, a restore written anew; coach_make_child logs its own): what her own app logged after that, she logged at 13 or older (a child never signs in)
    if jsonb_typeof(new.data -> 'choices') is distinct from 'object' then new.data := jsonb_set(new.data, '{choices}', '{}'::jsonb); end if;
    new.data := ft_log(new.data, jsonb_build_object('kind', 'child', 'answer', 'made', 'at', now(), 'by', case when is_trainer() then 'coach' else 'server' end));
  end if;
  return new;
end; $$;
drop trigger if exists ft_clients_young on ft_clients;
create trigger ft_clients_young before insert or update on ft_clients for each row execute function ft_child_guard();

-- a parent or guardian as the coach's app sends it: one of his clients ({ id }: never the child, a child or the templates' record),
-- or someone else ({ name, phone, email }: a name, 80 characters at most; a phone, 30; an email, 120); answers it as it is kept
create or replace function ft_parent_ok(p jsonb, p_child uuid) returns jsonb language plpgsql stable set search_path = public as $$
declare
  v_id text := p ->> 'id';
  v_name text := nullif(btrim(regexp_replace(coalesce(p ->> 'name', ''), '\s+', ' ', 'g')), '');
  v_phone text := nullif(btrim(coalesce(p ->> 'phone', '')), '');
  v_email text := nullif(lower(btrim(coalesce(p ->> 'email', ''))), '');
  v_par jsonb;
begin
  if p is null or jsonb_typeof(p) <> 'object' then raise exception 'bad parent'; end if;
  if v_id is not null then
    if v_id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' or v_id = p_child::text then raise exception 'bad parent'; end if;
    select c.data into v_par from ft_clients c where c.id = v_id::uuid;
    if not found or coalesce(v_par ->> 'kind', '') = 'templates' or coalesce(ft_young(v_par), false) or coalesce(ft_minor(v_par), false) then raise exception 'bad parent'; end if;   -- (check round 1, A-14: never a child nor a client under 18: a parent's or guardian's agreement)
    return jsonb_build_object('id', v_id);
  end if;
  if v_name is null or length(v_name) > 80 or length(coalesce(v_phone, '')) > 30 or length(coalesce(v_email, '')) > 120 then raise exception 'bad parent'; end if;
  return jsonb_build_object('name', v_name) || case when v_phone is not null then jsonb_build_object('phone', v_phone) else '{}'::jsonb end
    || case when v_email is not null then jsonb_build_object('email', v_email) else '{}'::jsonb end;
end; $$;
revoke execute on function ft_parent_ok(jsonb, uuid) from public, anon;

-- a parent's answer marked on their own record, so their app asks no more (choices.kids, beside their other answers)
create or replace function ft_kid_answer(d jsonb, p_child uuid, p_state text, p_at timestamptz, p_via text) returns jsonb language sql stable as $$
  select jsonb_set(d, '{choices}', (case when jsonb_typeof(d -> 'choices') = 'object' then d -> 'choices' else '{}'::jsonb end)
    || jsonb_build_object('kids', (case when jsonb_typeof(d #> '{choices,kids}') = 'object' then d #> '{choices,kids}' else '{}'::jsonb end)
         || jsonb_build_object(p_child::text, jsonb_build_object('state', p_state, 'at', p_at, 'via', p_via))))
$$;

-- a parent's or guardian's Don't Allow (his pick of 11 Dec 2026): what a child logged in her own app before she was found to be under 13
-- goes: every exercise her app logged (only it numbers an exercise's results; it can't tell one person's set from another's, so an exercise
-- logged by both goes whole) and the workouts she finished herself. Called only by the rules below.
create or replace function ft_child_clear(p_child uuid) returns void language plpgsql security definer set search_path = public as $$
declare
  t record;
  r jsonb;
  v_rows jsonb;
  v_changed boolean;
  v_td jsonb;
begin
  for t in select x.id, x.data from ft_trainings x where x.client_id = p_child for update loop
    v_rows := '[]'::jsonb; v_changed := false; v_td := t.data;
    for r in select * from jsonb_array_elements(case when jsonb_typeof(t.data -> 'rows') = 'array' then t.data -> 'rows' else '[]'::jsonb end) loop
      if jsonb_typeof(r) = 'object' and jsonb_typeof(r -> 'logSeq') = 'number' then
        r := (r - 'logSeq' - 'loggedAt' - 'unit' - 'earlyReason') || jsonb_build_object('weights', '[]'::jsonb, 'repsDone', '[]'::jsonb, 'setsDone', 0, 'done', false);
        v_changed := true;
      elsif jsonb_typeof(r) = 'object' and r ? 'earlyReason' then   -- (check round 1, A-3) a reason for cutting an exercise short: no one can tell hers from the coach's (one with no set carries no number), so every one goes
        r := r - 'earlyReason'; if coalesce(r ->> 'setsDone', '0') in ('0', '') then r := jsonb_set(r, '{done}', 'false'::jsonb); end if;
        v_changed := true;
      end if;
      v_rows := v_rows || jsonb_build_array(r);
    end loop;
    if v_changed then v_td := jsonb_set(v_td, '{rows}', v_rows); end if;
    if v_td ? 'skipReason' then v_td := v_td - 'skipReason'; v_changed := true; end if;   -- (A-3) a reason for a skip ("Sick", "Injury"): likewise
    if coalesce(v_td ->> 'completedBy', '') = 'client'   -- her own finish
       or (coalesce(v_td ->> 'completedBy', '') = 'auto' and not exists (select 1 from jsonb_array_elements(case when jsonb_typeof(v_td -> 'rows') = 'array' then v_td -> 'rows' else '[]'::jsonb end) x
                                                                        where jsonb_typeof(x) = 'object' and coalesce(x ->> 'setsDone', '0') not in ('0', ''))) then   -- (A-3) one the app made from sets now cleared
      v_td := v_td - 'completedAt' - 'completedBy' - 'completedZone' - 'autoAt'; v_changed := true;
    end if;
    if v_changed then update ft_trainings set data = v_td where id = t.id; end if;
  end loop;
end; $$;
revoke execute on function ft_child_clear(uuid) from public, anon, authenticated;

-- the parent's or guardian's answer in their own app ("Keep Mia's training records?": Agree with the name they typed, or Don't Allow).
-- p_age: how many seconds ago they answered, by their phone's own clock (an answer given offline is sent later; a clock set wrong never
-- decides); p_id: the phone's own name for the answer (a resend writes nothing). Answers 'ok', 'same' (nothing to write) or 'stale'
-- (given before the answer on record: kept in the log only). Only the parent the coach linked may answer.
create or replace function client_set_child(p_child uuid, p_answer text, p_name text, p_age integer default null, p_id text default null)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_me uuid;
  v_mine jsonb;
  v_data jsonb;
  v_now timestamptz := now();
  v_at timestamptz := now() - make_interval(secs => greatest(0, least(coalesce(p_age, 0), 31536000)));   -- when it was given (a year at most)
  v_name text := nullif(btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')), '');
  v_state text;
  v_cur jsonb;
  v_seen jsonb;
  v_entry jsonb;
begin
  if my_email() = '' then raise exception 'not signed in'; end if;
  if p_child is null or p_answer is null then raise exception 'missing argument'; end if;
  if p_answer not in ('agree', 'decline') then raise exception 'bad answer'; end if;
  if v_name is null or length(v_name) > 80 then raise exception 'bad name'; end if;   -- their name is their signature (the app asks for it before either answer)
  if p_id is not null and length(p_id) > 64 then raise exception 'bad answer'; end if;
  select c.id into v_me from ft_clients c where my_email() <> '' and lower(coalesce(c.data ->> 'email', '')) = my_email() order by c.updated_at desc limit 1;   -- the caller's own record, as client_my_data finds it
  if v_me is null then raise exception 'not allowed'; end if;
  select c.data into v_data from ft_clients c where c.id = p_child for update;   -- (check round 15) the child's record first, then the parent's, as coach_child_agree locks them: two answers at once never wait on each other
  if not found or coalesce(v_data #>> '{parent,id}', '') <> v_me::text then raise exception 'not allowed'; end if;   -- only the parent or guardian the coach linked
  select c.data into v_mine from ft_clients c where c.id = v_me for update;
  if coalesce(ft_young(v_mine), false) or coalesce(ft_minor(v_mine), false) then raise exception 'not allowed'; end if;   -- (check round 17, Q-5) a parent known since to be under 18: never their answer, as ft_parent_ok never chooses one
  v_data := coalesce(v_data, '{}'::jsonb);
  if not coalesce(ft_child(v_data), false) then   -- (check round 1, A-4) 13 now: their answer changes nothing of a teen's (a late Don't Allow wiped what she logged since); their app asks no more
    perform set_config('ft.consent', 'on', true);
    update ft_clients set data = ft_kid_answer(coalesce(v_mine, '{}'::jsonb), p_child, 'gone', now(), 'app') where id = v_me;
    if coalesce(case when ft_date(v_data ->> 'birthday') is not null then extract(year from age((v_at at time zone 'America/Los_Angeles')::date, ft_date(v_data ->> 'birthday'))) < 13
                     when jsonb_typeof(v_data -> 'minorUntil') = 'number' then extract(year from (v_at at time zone 'America/Los_Angeles'))::numeric < (v_data ->> 'minorUntil')::numeric - 4
                     else false end, false)   -- (check round 8, H-1) only an answer given while she was under 13, by Los Angeles's day as ft_age counts it (with only the year kept, before the year she turns 13 has ended): one given at 13 answers for nothing
       and not exists (select 1 from jsonb_array_elements(case when jsonb_typeof(v_data #> '{choices,log}') = 'array' then v_data #> '{choices,log}' else '[]'::jsonb end) e where p_id is not null and e ->> 'id' = p_id) then   -- (check rounds 6 and 7, F-3, G-2) an answer given while she was a child that lands after: logged, so what was logged before is answered for (an Agree) or still refused (a Don't Allow); nothing of a teen's is cleared
      if jsonb_typeof(v_data -> 'choices') is distinct from 'object' then v_data := jsonb_set(v_data, '{choices}', '{}'::jsonb); end if;
      update ft_clients set data = ft_log(v_data, jsonb_build_object('kind', 'child', 'answer', p_answer, 'at', v_at, 'got', v_now, 'by', 'parent', 'name', v_name, 'via', 'app', 'late', true) || case when p_id is not null then jsonb_build_object('id', p_id) else '{}'::jsonb end) where id = p_child;
    end if;
    return 'same';
  end if;
  if jsonb_typeof(v_data -> 'choices') is distinct from 'object' then v_data := jsonb_set(v_data, '{choices}', '{}'::jsonb); end if;
  if p_id is not null then   -- this very answer arrived before (a resend after a lost reply, or a second page): answered as it was, nothing written
    select e into v_seen from jsonb_array_elements(coalesce(v_data #> '{choices,log}', '[]'::jsonb)) e where e ->> 'id' = p_id limit 1;
    if v_seen is not null then return case when coalesce(v_seen ->> 'stale', '') = 'true' then 'stale' else 'same' end; end if;
  end if;
  v_state := case when p_answer = 'agree' then 'agreed' else 'declined' end;
  v_cur := v_data #> '{choices,child}';
  v_entry := jsonb_build_object('kind', 'child', 'answer', p_answer, 'at', v_at, 'got', v_now, 'by', 'parent', 'name', v_name, 'via', 'app')
    || case when p_id is not null then jsonb_build_object('id', p_id) else '{}'::jsonb end;
  perform set_config('ft.consent', 'on', true);   -- this rule's own write: the answers as set here (client-consent.sql's guard)
  if ft_time(v_cur ->> 'at') > v_at + interval '2 seconds' then   -- given before the answer on record (the coach's phone answered since): kept in the log only, the newer answer stands
    update ft_clients set data = ft_log(v_data, v_entry || jsonb_build_object('stale', true)) where id = p_child;
    return 'stale';
  end if;
  if v_cur ->> 'state' = v_state and coalesce(v_cur ->> 'name', '') = v_name and coalesce(v_at <= ft_time(v_cur ->> 'at') + interval '2 seconds', true) then return 'same'; end if;   -- the same answer again within 2 s
  v_data := jsonb_set(v_data, '{choices,child}', jsonb_build_object('state', v_state, 'at', v_at, 'by', 'parent', 'name', v_name, 'via', 'app'));
  update ft_clients set data = ft_log(v_data, v_entry) where id = p_child;
  if v_state = 'declined' then perform ft_child_clear(p_child); end if;   -- what she logged in her own app goes
  update ft_clients set data = ft_kid_answer(coalesce(v_mine, '{}'::jsonb), p_child, v_state, v_at, 'app') where id = v_me;   -- their app asks no more
  return 'ok';
end; $$;
revoke execute on function client_set_child(uuid, text, text, integer, text) from public, anon;
grant execute on function client_set_child(uuid, text, text, integer, text) to authenticated;

-- the coach: Agree on This Phone, the parent or guardian answering on his device (one who isn't his client, or one who is there with
-- him). The same answer as in their own app, with the name they typed; a parent who is his client is then not asked in their app.
-- Answers { choices, minor, minorUntil } as they now stand on the child's record.
create or replace function coach_child_agree(p_child uuid, p_name text, p_answer text default 'agree')
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_data jsonb;
  v_par jsonb;
  v_now timestamptz := now();
  v_name text := nullif(btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')), '');
  v_state text;
  v_pid text;
begin
  if not is_trainer() then raise exception 'not allowed'; end if;
  if p_child is null then raise exception 'missing argument'; end if;
  if coalesce(p_answer, '') not in ('agree', 'decline') then raise exception 'bad answer'; end if;
  if v_name is null or length(v_name) > 80 then raise exception 'bad name'; end if;
  select c.data into v_data from ft_clients c where c.id = p_child for update;
  if not found then raise exception 'not allowed'; end if;
  v_data := coalesce(v_data, '{}'::jsonb);
  if jsonb_typeof(v_data -> 'parent') is distinct from 'object' then raise exception 'no parent'; end if;   -- a parent or guardian is chosen first
  if (v_data #>> '{parent,id}') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    select c.data into v_par from ft_clients c where c.id = (v_data #>> '{parent,id}')::uuid;
    if found and (coalesce(ft_young(v_par), false) or coalesce(ft_minor(v_par), false)) then raise exception 'bad parent'; end if;   -- (check round 17, Q-5) a client parent known since to be under 18: chosen again first
  end if;
  if not coalesce(ft_child(v_data), false) then raise exception 'not a child'; end if;   -- (check round 1, A-4) 13 now: a teen agrees in the app herself, then a parent
  if jsonb_typeof(v_data -> 'choices') is distinct from 'object' then v_data := jsonb_set(v_data, '{choices}', '{}'::jsonb); end if;
  v_state := case when p_answer = 'agree' then 'agreed' else 'declined' end;
  v_data := jsonb_set(v_data, '{choices,child}', jsonb_build_object('state', v_state, 'at', v_now, 'by', 'parent', 'name', v_name, 'via', 'coach'));
  v_data := ft_log(v_data, jsonb_build_object('kind', 'child', 'answer', p_answer, 'at', v_now, 'got', v_now, 'by', 'parent', 'name', v_name, 'via', 'coach'));
  perform set_config('ft.consent', 'on', true);
  update ft_clients set data = v_data where id = p_child;
  if v_state = 'declined' then perform ft_child_clear(p_child); end if;   -- what she logged in her own app goes
  v_pid := v_data #>> '{parent,id}';
  if v_pid ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    select c.data into v_par from ft_clients c where c.id = v_pid::uuid for update;
    if found then update ft_clients set data = ft_kid_answer(coalesce(v_par, '{}'::jsonb), p_child, v_state, v_now, 'coach') where id = v_pid::uuid; end if;
  end if;
  return (select jsonb_build_object('choices', c.data -> 'choices', 'minor', c.data -> 'minor', 'minorUntil', c.data -> 'minorUntil') from ft_clients c where c.id = p_child);   -- as the consent rules answer (the app lays it on the card: takeAnswer)
end; $$;
revoke execute on function coach_child_agree(uuid, text, text) from public, anon;
grant execute on function coach_child_agree(uuid, text, text) to authenticated;

-- the coach: a client turns out to be under 13 (a date of birth entered later, or one stored before; his question of 11 Dec 2026, the
-- approved picture Child-date-later.jpg) and he has chosen the parent or guardian. In one go: the date and the parent; the client's own
-- email and phone go (the guard), and with them everything the client entered in the app (COPPA: once an operator learns a user is
-- under 13; his policy: "we'll pause their access and delete the information collected from them"): their notes and videos on
-- exercises (and the coach's answers to them), their gym workout, the private notes and the notes kept from deleted workouts (nothing shows
-- a child's: check round 1, A-19), their health details, Health & safety, photo, goals, answers, time zone (their own, and the one saved with
-- each finished workout: A-6); and their sign-in (the auth user with that email; never the coach's). A new parent or guardian is asked again
-- (A-8: a parent chosen by mistake). Their photo and video
-- files are removed by the coach's app (Storage removes files only through its own requests). The workouts they logged and finished in
-- their own app stay (his pick of 11 Dec 2026: "If it's not illegal we can keep her sets"), used nowhere until the parent agrees, and the
-- parent's question says so; a parent's Don't Allow clears them (ft_child_clear). What the coach planned and logged himself stays. Answers { data, signIn: 'deleted' | 'kept' (Supabase refused it: the owner deletes it in
-- Authentication, Users) | 'none' (no sign-in) }.
create or replace function coach_make_child(p_client uuid, p_birthday text, p_parent jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_data jsonb;
  v_new jsonb;
  v_email text;
  v_sign text := 'none';
  v_kept jsonb;
  v_gone jsonb;
  t record;
  r jsonb;
  v_rows jsonb;
  v_changed boolean;
  v_td jsonb;
  v_again boolean;
  v_hers jsonb;
begin
  if not is_trainer() then raise exception 'not allowed'; end if;
  if p_client is null or p_parent is null then raise exception 'missing argument'; end if;
  if p_birthday is not null and (ft_date(p_birthday) is null or ft_date(p_birthday) > (now() at time zone 'America/Los_Angeles')::date) then raise exception 'bad birthday'; end if;
  select c.data into v_data from ft_clients c where c.id = p_client for update;
  if not found then raise exception 'not allowed'; end if;
  v_data := coalesce(v_data, '{}'::jsonb);
  if coalesce(v_data ->> 'kind', '') = 'templates' then raise exception 'not allowed'; end if;
  v_new := jsonb_set(v_data, '{parent}', ft_parent_ok(p_parent, p_client));
  if p_birthday is not null then v_new := jsonb_set(v_new, '{birthday}', to_jsonb(p_birthday)) - 'minorUntil'; end if;   -- the date decides
  if not (coalesce(ft_under13(v_new), false) or (p_birthday is null and coalesce(ft_child(v_data), false))) then raise exception 'not under 13'; end if;   -- (check round 1, A-11) for certain: in the year a client with no date turns 13, the coach enters the date first; (check round 2, B-12) a child's parent changed needs no proof of age
  if v_data -> 'parent' is distinct from v_new -> 'parent' and jsonb_typeof(v_new #> '{choices,child}') = 'object' then v_new := v_new #- '{choices,child}'; end if;   -- (A-8) another parent or guardian: they agree anew
  v_again := not coalesce(ft_child(v_data), false) and coalesce(btrim(v_data ->> 'email'), '') <> ''
    and exists (select 1 from jsonb_array_elements(case when jsonb_typeof(v_data #> '{choices,log}') = 'array' then v_data #> '{choices,log}' else '[]'::jsonb end) e where e ->> 'kind' = 'child' and e ->> 'answer' = 'made');   -- (check rounds 9 to 11, I-1, J-3, K-1) a client once a child, 13 or older by her date then, who has a sign-in of her own (he gave her the app), found to be under 13 after all: made a child again (a date slip put right before he gave her the app keeps the agreement; his own sets on her exercises write their time too, so no row's time decides)
  if v_again and jsonb_typeof(v_new #> '{choices,child}') = 'object' then v_new := v_new #- '{choices,child}'; end if;   -- a parent agrees anew, her own app's workouts since named (an agreement from before never covered them), the same parent too
  v_email := lower(btrim(coalesce(v_data ->> 'email', '')));
  -- (check round 1, A-19) the private notes and the notes kept from deleted workouts go: nothing shows a child's (the kept ones named in
  -- keptGone, so no copy of the coach's writes them back: notes.js mergeKept)
  if jsonb_typeof(v_new -> 'notes') = 'object' then v_new := jsonb_set(v_new, '{notes,log}', '[]'::jsonb); elsif jsonb_typeof(v_new -> 'notes') = 'string' then v_new := jsonb_set(v_new, '{notes}', '""'::jsonb); end if;
  if jsonb_typeof(v_new -> 'notes') = 'object' and jsonb_typeof(v_new #> '{notes,kept}') = 'array' then
    select '[]'::jsonb, coalesce(jsonb_agg(e -> 'id') filter (where jsonb_typeof(e -> 'id') = 'string'), '[]'::jsonb)
      into v_kept, v_gone from jsonb_array_elements(v_new #> '{notes,kept}') e;
    v_new := jsonb_set(v_new, '{notes,kept}', v_kept);
    if jsonb_array_length(v_gone) > 0 then
      v_new := jsonb_set(v_new, '{notes,keptGone}', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (select x from jsonb_array_elements(coalesce(case when jsonb_typeof(v_new #> '{notes,keptGone}') = 'array' then v_new #> '{notes,keptGone}' end, '[]'::jsonb) || v_gone) x offset greatest(0, jsonb_array_length(coalesce(case when jsonb_typeof(v_new #> '{notes,keptGone}') = 'array' then v_new #> '{notes,keptGone}' end, '[]'::jsonb) || v_gone) - 100)) s));
    end if;
  end if;
  if jsonb_typeof(v_new -> 'choices') = 'object' then v_new := jsonb_set(v_new, '{choices}', (v_new -> 'choices') - 'zone' - 'health' - 'share'); end if;   -- their answers (the guard keeps only a parent's)
  if jsonb_typeof(v_new -> 'choices') is distinct from 'object' then v_new := jsonb_set(v_new, '{choices}', '{}'::jsonb); end if;
  v_hers := coalesce((select jsonb_agg(tt.id::text || '/' || (rr ->> 'id')) from ft_trainings tt, jsonb_array_elements(case when jsonb_typeof(tt.data -> 'rows') = 'array' then tt.data -> 'rows' else '[]'::jsonb end) rr
                       where tt.client_id = p_client and jsonb_typeof(rr -> 'logSeq') = 'number' and coalesce(rr ->> 'id', '') <> ''), '[]'::jsonb);   -- (check round 17, Q-4) the exercises her own app had numbered at this moment: what she logged before, whatever she or he changes on them later (a row's time is no proof of whose it is)
  v_new := ft_log(v_new, jsonb_build_object('kind', 'child', 'answer', 'made', 'at', now(), 'by', 'coach', 'rows', v_hers) || case when v_again then jsonb_build_object('again', true) else '{}'::jsonb end);   -- (check round 6, F-2) when the server made this record a child's: what her own app logged before is what a parent answers for (the app reads the last of these; since check round 9 an Agree from before one marked again opens nothing)
  perform set_config('ft.consent', 'on', true);   -- this rule's own write: the answers as set here
  if coalesce(v_new ->> 'birthday', '') <> '' and not (v_data ? 'dobAt') and coalesce(v_data ->> 'birthday', '') = coalesce(v_new ->> 'birthday', '') then
    update ft_clients set data = v_new - 'birthday' where id = p_client;   -- (check round 1, A-7) a date saved before v373 (no stamp) is written anew, so the consent guard stamps it as the profile's: else, with no health agreement, it deleted the date and kept only the year
  end if;
  update ft_clients set data = v_new where id = p_client;
  -- their workouts: what they entered goes; what the coach planned and logged stays
  for t in select x.id, x.data from ft_trainings x where x.client_id = p_client for update loop
    if coalesce(t.data ->> 'kind', '') = 'gym' then delete from ft_trainings where id = t.id; continue; end if;   -- Record your gym: all theirs
    v_rows := '[]'::jsonb; v_changed := false; v_td := t.data;
    for r in select * from jsonb_array_elements(case when jsonb_typeof(t.data -> 'rows') = 'array' then t.data -> 'rows' else '[]'::jsonb end) loop
      if jsonb_typeof(r) = 'object' then
        if r ? 'posts' or r ? 'answers' or r ? 'played' then r := r - 'posts' - 'answers' - 'played'; v_changed := true; end if;   -- their notes and videos, and the coach's answers to them
        if coalesce(r ->> 'clientNoteBy', '') = 'client' then r := r - 'clientNote' - 'clientNoteBy' - 'clientNoteAt'; v_changed := true; end if;
      end if;
      v_rows := v_rows || jsonb_build_array(r);
    end loop;
    if v_changed then v_td := jsonb_set(v_td, '{rows}', v_rows); end if;
    if v_td ? 'completedZone' then v_td := v_td - 'completedZone'; v_changed := true; end if;   -- the time zone saved with a finish (check round 1, A-6: her own app's automatic finish too; a child's day is filed already)
    if v_changed then update ft_trainings set data = v_td where id = t.id; end if;
  end loop;
  -- their sign-in (never the coach's own)
  if v_email <> '' and not exists (select 1 from trainers tr where lower(tr.email) = v_email) then
    begin
      delete from auth.users u where lower(coalesce(u.email, '')) = v_email;
      if found then v_sign := 'deleted'; end if;
    exception when others then v_sign := 'kept';
    end;
  end if;
  return jsonb_build_object('data', (select c.data from ft_clients c where c.id = p_client), 'signIn', v_sign);
end; $$;
revoke execute on function coach_make_child(uuid, text, jsonb) from public, anon;
grant execute on function coach_make_child(uuid, text, jsonb) to authenticated;

select 'client-child.sql applied' as result;
