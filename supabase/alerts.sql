-- The phone alerts the server sends by itself: the coach's own (the owner's asks of 21-23 Dec 2026, designed in pictures on 23 Dec, and the
-- "Build mine first" of 28 Dec 2026), and the clients' (the "Build them" of 29 Dec 2026). What a client does becomes an alert on each device
-- the coach allowed alerts on (ft_push in push.sql): a workout finished, skipped or moved, a note, a video or a picture sent, Health & Safety
-- changed. What the coach does becomes one on that client's own devices: workouts added, one moved, a note, a video or a picture; and by the
-- clock a client gets a reminder before a workout that has a time, one when the package is running out, and "Did you finish?" an hour after the
-- last set of a workout they left open. Whoever makes a change never gets an alert about it, and a change made by hand in this editor is nobody's.
--
-- How it goes. A client's change reaches the server through her own rules (the client-*.sql files), the coach's as whole records, as before.
-- Triggers on the two tables note the news in ft_alerts, with the moment it is due: a note at once; a client's finish, skip or move after a
-- minute, so one taken back at once is no news; Health & Safety two minutes after the last field; the coach's new workouts five minutes after
-- the last of them, a moved one two; "Did you finish?" an hour after a set, each set more putting it off. Once a minute (and at once for a
-- note) the database looks for the reminders whose time has come (alerts_due) and asks the push function (supabase/functions/push) to send what
-- is due, handing it a key that works once and for a few minutes. With that key the function reads what is due and the devices it goes to
-- (push_take2), sends, and says how it went (push_done). Nothing of an alert is kept here but the ids, the day and time a workout had when it
-- was noted, the moment of its last set, what the coach's app said of a package, and, while a Health & Safety alert waits, a mark of what stood
-- there before: the words are read as the alert goes, so one that is no longer true is never sent. Whose devices an alert goes to is worked out
-- here too, and handed over with it.
--
-- Run after push.sql and the client-*.sql files, in the Supabase SQL Editor. Safe to run more than once.

create extension if not exists pg_net with schema extensions;          -- the database's own requests (it makes its schema "net")
create extension if not exists pg_cron with schema pg_catalog;         -- the database's own clock (it makes its schema "cron")

-- what is to be sent: one row for each finish, skip and move of a workout, each note, and each client's Health & Safety
create table if not exists ft_alerts (
  tag text primary key,                                                -- what it is about: "done/<workout>", "note/<workout>/<exercise>/<post>" (no post: the note on the exercise itself), "health/<client>"
  kind text not null,                                                  -- done, skip, move, note, health: the coach's switches, by the same names
  client_id uuid not null,
  training_id uuid,
  row_id text,
  post_id text,
  event uuid not null default gen_random_uuid(),                       -- this very piece of news: the alert's own name on the phone, so one sent twice shows once
  made_at timestamptz not null default now(),
  due timestamptz not null,
  taken text,                                                          -- the call sending it, and since when
  taken_at timestamptz,
  tries int not null default 0,                                        -- the calls that took it and never said how it went
  sent_at timestamptz,
  todo text[],                                                         -- the devices still to get it, when a push service was too busy for some; none: all
  was text                                                             -- Health & Safety: the mark (md5) of what stood there before her first change not told yet
);
alter table ft_alerts add column if not exists her boolean not null default false;   -- to the client it is about, not to the coach. Its kinds, the client's switches by the same names: soon (the reminder before a workout), left (a workout they left open), new (workouts added; and "shift", the ones moved, under the same switch), say (a note, a video or a picture of the coach's), pack (the package). And "was", which is no alert: a workout whose only name or exercise was taken out a while ago, one they know (ft_alert_her)
alter table ft_alerts add column if not exists bag jsonb;               -- to a client: the workouts it is about, each with the day and time it stood at before ("new", "shift", "was"); the day and time it reminds of ("soon"); the last set, and the day the workout was on then ("left"); what the coach's app said of the package ("pack")
alter table ft_alerts add column if not exists ends timestamptz;        -- no longer worth sending after this (a reminder, once the workout has begun; "Did you finish?", the client's midnight); none: a day after it was made
alter table ft_alerts add column if not exists tried timestamptz;       -- when a call last took it: a device that allowed alerts after that is still to get it
create index if not exists ft_alerts_due on ft_alerts (due) where sent_at is null;
alter table ft_alerts enable row level security;
revoke all on ft_alerts from public, anon, authenticated;

-- the keys the database hands the push function, each for one call
create table if not exists ft_push_calls (
  key text primary key,
  made_at timestamptz not null default now(),
  used boolean not null default false
);
alter table ft_push_calls add column if not exists gave text[];         -- the addresses that call was given: the only ones it may say are gone
alter table ft_push_calls enable row level security;
revoke all on ft_push_calls from public, anon, authenticated;

-- the moves her phone has said already, by the number of each telling (client_moved, below): one said again, its answer lost on the way, is no
-- second move, whatever has become of the workout since
create table if not exists ft_told (
  id text primary key,                                                 -- "<workout>/<the telling's number>"
  made_at timestamptz not null default now()
);
alter table ft_told enable row level security;
revoke all on ft_told from public, anon, authenticated;

-- each client's switches, on their Notifications page in the app (client_alerts, below): a switch never touched is on, "lead" is how many
-- minutes before a workout the reminder comes. And the time zone of the phone they last had the app open on, by which that moment is worked
-- out: kept only while one of their devices gets alerts, never shown to the coach
create table if not exists ft_alert_prefs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  prefs jsonb not null default '{}'::jsonb,
  zone text not null default '',
  at timestamptz not null default now()
);
alter table ft_alert_prefs enable row level security;
revoke all on ft_alert_prefs from public, anon, authenticated;

-- what the coach's app says of each client's package (coach_packages, below): the app alone counts sessions and days. held: every session of it
-- is used and the client's app shows no workouts; next: the reminder that is due, or the day it will be; told: the ones sent already
create table if not exists ft_alert_packs (
  client_id uuid primary key,
  held boolean not null default false,
  next jsonb,
  told text[] not null default '{}'
);
alter table ft_alert_packs enable row level security;
revoke all on ft_alert_packs from public, anon, authenticated;

-- the sign-ins, of those with a device or with switches here, that are neither the coach's nor any client's, and since when: a client deleted,
-- or an email on a client's card that is only being put right, letter by letter. What they have here goes once that has lasted a day
create table if not exists ft_alert_lone (
  user_id uuid primary key references auth.users (id) on delete cascade,
  at timestamptz not null default now()
);
alter table ft_alert_lone enable row level security;
revoke all on ft_alert_lone from public, anon, authenticated;

-- the last minute whose reminders have been looked for (one row)
create table if not exists ft_alert_clock (
  one boolean primary key default true check (one),
  at timestamptz not null default now()
);
alter table ft_alert_clock enable row level security;
revoke all on ft_alert_clock from public, anon, authenticated;

-- the workouts that have a time, by day: the minute's look for reminders reads these alone
create index if not exists ft_trainings_timed on ft_trainings (client_id, (data ->> 'date')) where coalesce(data ->> 'time', '') <> '';

-- the devices the coach allowed alerts on. One whose sign-in has ended (a lost phone, once he has changed his password) gets none
create or replace function coach_devices() returns setof ft_push
language sql stable security definer set search_path = public as $$
  select p.* from ft_push p join auth.users u on u.id = p.user_id
  where u.email_confirmed_at is not null and exists (select 1 from trainers t where t.email = lower(coalesce(u.email, '')))
    and (p.session_id is null or exists (select 1 from auth.sessions s where s.id = p.session_id))
$$;
revoke execute on function coach_devices() from public, anon, authenticated;

-- the devices one client allowed alerts on: those of the sign-in whose confirmed email is the one on the client's record, and no one else's.
-- One whose sign-in has ended gets none, nor does the coach's own
create or replace function client_devices(p_client uuid) returns setof ft_push
language sql stable security definer set search_path = public as $$
  select p.* from ft_clients c join auth.users u on lower(coalesce(u.email, '')) = lower(c.data ->> 'email') join ft_push p on p.user_id = u.id
  where c.id = p_client and coalesce(c.data ->> 'email', '') <> '' and u.email_confirmed_at is not null
    and not exists (select 1 from trainers t where t.email = lower(coalesce(u.email, '')))
    and (p.session_id is null or exists (select 1 from auth.sessions s where s.id = p.session_id))
$$;
revoke execute on function client_devices(uuid) from public, anon, authenticated;

-- whether a client sees any workouts in the app now: as client_my_data (client-plan.sql) sends them, and as the app shows a package whose
-- every session is used. No alert speaks of what they can't open
create or replace function client_open(p_client uuid, c jsonb) returns boolean
language sql stable security definer set search_path = public as $$
  select c is not null and coalesce(c ->> 'email', '') <> '' and coalesce(c ->> 'paused', '') <> 'true'
    and (coalesce(c #>> '{plan,kind}', '') <> 'monthly'
         or ((coalesce(c #>> '{plan,until}', '') = '' or (c #>> '{plan,until}') >= to_char(now() at time zone 'America/Los_Angeles', 'YYYY-MM-DD'))
             and (coalesce(c #>> '{plan,startedOn}', '') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or (c #>> '{plan,startedOn}') <= to_char(now() at time zone 'America/Los_Angeles', 'YYYY-MM-DD'))))
    and not exists (select 1 from ft_alert_packs k where k.client_id = p_client and k.held)
$$;
revoke execute on function client_open(uuid, jsonb) from public, anon, authenticated;

-- one client's switches (all on, the reminder an hour before, until they say otherwise), and the time zone they are in (none known, or one
-- this database does not know: Los Angeles)
create or replace function client_prefs(p_client uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('soon', true, 'lead', 60, 'left', true, 'new', true, 'say', true, 'pack', true) || coalesce((
    select s.prefs from ft_clients c join auth.users u on lower(coalesce(u.email, '')) = lower(c.data ->> 'email') join ft_alert_prefs s on s.user_id = u.id
      where c.id = p_client and coalesce(c.data ->> 'email', '') <> ''), '{}'::jsonb)
$$;
revoke execute on function client_prefs(uuid) from public, anon, authenticated;
create or replace function client_clock(p_client uuid) returns text
language plpgsql stable security definer set search_path = public as $$
declare v_zone text;
begin
  select s.zone into v_zone from ft_clients c join auth.users u on lower(coalesce(u.email, '')) = lower(c.data ->> 'email') join ft_alert_prefs s on s.user_id = u.id
    where c.id = p_client and coalesce(c.data ->> 'email', '') <> '';
  if coalesce(v_zone, '') <> '' then
    begin perform now() at time zone v_zone; return v_zone; exception when others then null; end;
  end if;
  return 'America/Los_Angeles';
end;
$$;
revoke execute on function client_clock(uuid) from public, anon, authenticated;

-- what is left of a client's package by now, as the coach's app told it (coach_packages): sessions as they were, days a day less for each one
-- gone since, by Los Angeles's clock or the client's own, whichever is further on, as the card in their app counts them (check round 1, QB-11: a
-- client in Tokyo read "4 days left" over a card with 3). None left: it is over, or the next one has begun, and there is nothing to remind of
create or replace function pack_left(p jsonb, p_client uuid) returns int
language sql stable security definer set search_path = public as $$
  select (p ->> 'n')::int - case when p ->> 'k' = 'd' then greatest(0, greatest((now() at time zone 'America/Los_Angeles')::date, (now() at time zone client_clock(p_client))::date) - (p ->> 'on')::date) else 0 end
$$;
revoke execute on function pack_left(jsonb, uuid) from public, anon, authenticated;

-- the moment a workout's day and time are, on the client's clock (null: no day, no time, or a day that is none)
create or replace function alert_moment(p_date text, p_time text, p_zone text) returns timestamptz
language plpgsql stable set search_path = public as $$
begin
  if coalesce(p_date, '') !~ '^\d{4}-\d{2}-\d{2}$' or coalesce(p_time, '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then return null; end if;
  return (p_date || ' ' || p_time)::timestamp at time zone p_zone;
exception when others then return null;
end;
$$;
revoke execute on function alert_moment(text, text, text) from public, anon, authenticated;

-- a workout with something planned in it: a name, an exercise, or an in-person session with its time. An empty one just made is no news
create or replace function workout_planned(d jsonb) returns boolean
language sql immutable set search_path = public as $$
  select coalesce(d ->> 'kind', '') <> 'gym' and (btrim(coalesce(d ->> 'title', '')) <> ''
    or (coalesce(d ->> 'inPerson', '') = 'true' and coalesce(d ->> 'time', '') <> '')
    or exists (select 1 from jsonb_array_elements(case when jsonb_typeof(d -> 'rows') = 'array' then d -> 'rows' else '[]'::jsonb end) r where btrim(coalesce(r ->> 'name', '')) <> ''))
$$;
revoke execute on function workout_planned(jsonb) from public, anon, authenticated;

-- a workout still to do: not finished, skipped or missed, nothing logged on it
create or replace function workout_waits(d jsonb) returns boolean
language sql immutable set search_path = public as $$
  select coalesce(d ->> 'completedAt', '') = '' and coalesce(d ->> 'skippedAt', '') = '' and coalesce(d ->> 'missed', '') <> 'true'
    and not exists (select 1 from jsonb_array_elements(case when jsonb_typeof(d -> 'rows') = 'array' then d -> 'rows' else '[]'::jsonb end) r where coalesce(r ->> 'done', '') = 'true' or coalesce(r ->> 'setsDone', '') ~ '^[1-9]')
$$;
revoke execute on function workout_waits(jsonb) from public, anon, authenticated;

-- a workout's sets as the app counts them (setsCount and lastSetAt in app/model.js: every exercise's, a warm-up's and the added ones too; one with no
-- number has 4): did, of how many (total), and the moment the last one was completed (loggedAt, client-log-set.sql)
create or replace function workout_sets(d jsonb, out did int, out total int, out last_at timestamptz)
language sql stable set search_path = public as $$
  select coalesce(sum(least(z.did, z.sets)), 0)::int, coalesce(sum(z.sets), 0)::int, max(z.at)
    from jsonb_array_elements(case when jsonb_typeof(d -> 'rows') = 'array' then d -> 'rows' else '[]'::jsonb end) r,
      lateral (select substring(r ->> 'sets' from '^\s*([+-]?[0-9]+)')::numeric as s, substring(r ->> 'setsDone' from '^\s*([+-]?[0-9]+)')::numeric as n) q,
      lateral (select least(20, greatest(1, coalesce(nullif(q.s, 0), 4))) as sets,
        case when q.n is not null then least(20, greatest(0, q.n)) when coalesce(r -> 'done', 'null'::jsonb) in ('null'::jsonb, 'false'::jsonb, '0'::jsonb, '""'::jsonb) then 0 else 20 end as did,   -- (no count: a row from before there was one)
        case when r ->> 'loggedAt' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T' then (r ->> 'loggedAt')::timestamptz end as at) z
    where jsonb_typeof(r) = 'object'
$$;
revoke execute on function workout_sets(jsonb) from public, anon, authenticated;

-- ask the push function to send what is due. The address and the publishable key are the app's own (app/main.js); the request goes out once
-- this change is saved, never for one that is not
create or replace function alerts_call() returns void
language plpgsql security definer set search_path = public as $$
declare v_key text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  insert into ft_push_calls (key) values (v_key);
  perform net.http_post(
    url := 'https://umurkxqswcjmubeucrzw.supabase.co/functions/v1/push',
    body := jsonb_build_object('kind', 'deliver', 'key', v_key),
    headers := jsonb_build_object('Content-Type', 'application/json', 'apikey', 'sb_publishable__OG8G0RdJkERDqwV8xKN2Q_uwL1zY4p'),
    timeout_milliseconds := 5000);
end;
$$;
revoke execute on function alerts_call() from public, anon, authenticated;

-- news of a client's: noted, or, for the same workout again, noted anew (the same note written anew within a minute waits for that minute: one
-- alert, never a stream of them). p_keep: news already sent stays as it is
create or replace function alert_note(p_tag text, p_kind text, p_client uuid, p_training uuid, p_row text, p_post text, p_wait interval, p_keep boolean, p_was text default null)
returns void language sql security definer set search_path = public as $$
  insert into ft_alerts as a (tag, kind, client_id, training_id, row_id, post_id, due, was)
    values (p_tag, p_kind, p_client, p_training, p_row, p_post, now() + p_wait, p_was)
    on conflict (tag) do update set event = gen_random_uuid(), made_at = now(), due = greatest(excluded.due, a.made_at + interval '1 minute'), taken = null, taken_at = null, tries = 0, sent_at = null, todo = null,
        was = case when a.sent_at is null then a.was else excluded.was end
      where a.sent_at is null or not p_keep
$$;
revoke execute on function alert_note(text, text, uuid, uuid, text, text, interval, boolean, text) from public, anon, authenticated;

-- a client changed one of her workouts
create or replace function ft_alert_training() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  o jsonb := old.data;
  n jsonb := new.data;
  v_gym boolean;
  v_any boolean := false;
  x record;
begin
  begin
    if coalesce(my_email(), '') = '' or is_trainer() then return null; end if;   -- the coach's own change, or one made by hand
    if not exists (select 1 from coach_devices()) then return null; end if;      -- no device to tell
    v_gym := coalesce(n ->> 'kind', '') = 'gym';
    if not v_gym then
      -- finished by the client; finished again after Resume workout, no second news
      if n ->> 'completedBy' = 'client' and coalesce(n ->> 'completedAt', '') <> ''
         and not (coalesce(o ->> 'completedBy', '') = 'client' and coalesce(o ->> 'completedAt', '') <> '') then
        perform alert_note('done/' || new.id, 'done', new.client_id, new.id, null, null, interval '1 minute', coalesce(o ->> 'resumedAt', '') <> '');
      end if;
      -- skipped by the client; "missed" is the app's own mark for a day gone by, no skip of hers
      if coalesce(n ->> 'skippedAt', '') <> '' and coalesce(n ->> 'missed', '') <> 'true'
         and not (coalesce(o ->> 'skippedAt', '') <> '' and coalesce(o ->> 'missed', '') <> 'true') then
        perform alert_note('skip/' || new.id, 'skip', new.client_id, new.id, null, null, interval '1 minute', false);
      end if;
      -- moved to another day or time by the client (client_moved, below)
      if n ->> 'movedBy' = 'client' and coalesce(n ->> 'movedAt', '') <> '' and n ->> 'movedAt' is distinct from o ->> 'movedAt' then
        perform alert_note('move/' || new.id, 'move', new.client_id, new.id, null, null, interval '1 minute', false);
      end if;
    end if;
    -- a note on an exercise, or a post there (words, a video, a picture), new since this change
    if n -> 'rows' is distinct from o -> 'rows' and jsonb_typeof(n -> 'rows') = 'array' then
      for x in
        with was as (select r from jsonb_array_elements(case when jsonb_typeof(o -> 'rows') = 'array' then o -> 'rows' else '[]'::jsonb end) r),
             now_ as (select r from jsonb_array_elements(n -> 'rows') r where coalesce(r ->> 'id', '') <> ''),
             had as materialized (select b.r ->> 'id' as row_id, q ->> 'id' as post_id from was b, jsonb_array_elements(case when jsonb_typeof(b.r -> 'posts') = 'array' then b.r -> 'posts' else '[]'::jsonb end) q)
        select a.r ->> 'id' as row_id, null::text as post_id
          from now_ a                                                  -- (by its words: the same ones sent again, an answer lost on the way, are no news, though the server gives them a new time)
          where a.r ->> 'clientNoteBy' = 'client' and coalesce(a.r ->> 'clientNote', '') <> ''
            and not exists (select 1 from was b where b.r ->> 'id' = a.r ->> 'id' and b.r ->> 'clientNoteBy' = 'client' and b.r ->> 'clientNote' = a.r ->> 'clientNote')
        union all
        select a.r ->> 'id', p ->> 'id'
          from now_ a, jsonb_array_elements(case when jsonb_typeof(a.r -> 'posts') = 'array' then a.r -> 'posts' else '[]'::jsonb end) p
          where p ->> 'by' = 'client' and coalesce(p ->> 'id', '') <> ''
            and not exists (select 1 from had h where h.row_id = a.r ->> 'id' and h.post_id = p ->> 'id')
      loop
        perform alert_note('note/' || new.id || '/' || x.row_id || '/' || coalesce(x.post_id, ''), 'note', new.client_id, new.id, x.row_id, x.post_id, interval '0', false);
        v_any := true;
      end loop;
    end if;
    if v_any then
      begin perform alerts_call(); exception when others then raise warning 'alerts: not asked for (%)', sqlstate; end;   -- a note goes at once; should the asking fail, the minute's round below sends it
    end if;
  exception when others then raise warning 'alerts: a workout''s news not noted (%)', sqlstate;   -- a fault here never costs the client her change
  end;
  return null;
end;
$$;
revoke execute on function ft_alert_training() from public, anon, authenticated;
drop trigger if exists ft_trainings_alert on ft_trainings;
create trigger ft_trainings_alert after update on ft_trainings for each row when (old.data is distinct from new.data) execute function ft_alert_training();

-- news for a client about the coach's workouts for them: one alert however many, which waits while the coach goes on (p_wait after the last
-- change, an hour after the first at most). A workout in it already keeps the day and time it stood at first. Once a call has taken it, it has a
-- name of its own (alerts_take) and nothing joins it any more: what comes after begins the next one, whatever became of that call
create or replace function her_note(p_kind text, p_client uuid, p_training uuid, p_was text, p_wait interval) returns void
language sql security definer set search_path = public as $$
  insert into ft_alerts as a (tag, kind, her, client_id, due, bag)
    values (p_kind || '/' || p_client, p_kind, true, p_client, now() + p_wait, jsonb_build_object(p_training::text, p_was))
    on conflict (tag) do update set bag = excluded.bag || a.bag, due = least(excluded.due, greatest(now(), a.made_at + interval '1 hour'))
$$;
revoke execute on function her_note(text, uuid, uuid, text, interval) from public, anon, authenticated;

-- the client completed a set of a workout still open: should that one stay the last, "Did you finish?" goes to them an hour after it (the owner's
-- pick of 29 Dec 2026). Each set more puts it off, so it comes once each time they stop; never after their midnight, when the app's own rules take
-- over (openState, autoFinishAt in app/model.js). None for a workout they resumed, which the app finishes by itself an hour on. Sets that a phone
-- with no signal sends hours later wait ten minutes: the rest of them, or the finish, may be on the way behind them. A finish (or a skip) tapped by
-- mistake and taken back with no signal reaches the server after the sets done since: they count as completed the moment it is taken back
create or replace function left_note(p_id uuid, p_client uuid, o jsonb, n jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare v_at timestamptz; v_had timestamptz; v_due timestamptz; v_ends timestamptz; v_zone text;
  v_shut text := coalesce(nullif(o ->> 'completedAt', ''), nullif(o ->> 'skippedAt', ''));   -- finished or skipped until this change
begin
  if (n -> 'rows' is not distinct from o -> 'rows' and v_shut is null) or coalesce(n ->> 'kind', '') = 'gym' or coalesce(n ->> 'completedAt', '') <> '' or coalesce(n ->> 'skippedAt', '') <> '' or coalesce(n ->> 'resumedAt', '') <> '' then return; end if;
  select w.last_at into v_at from workout_sets(n) w;
  if v_shut is null then select w.last_at into v_had from workout_sets(o) w; else v_had := v_shut::timestamptz + interval '1 second'; end if;   -- (the app's own finish is dated at the last set, to the millisecond)
  if v_at is null or v_at <= v_had then return; end if;                -- a set taken back, a number put right, a note: no set completed
  if not exists (select 1 from client_devices(p_client)) then return; end if;
  v_zone := client_clock(p_client);
  v_due := greatest(v_at + interval '1 hour', now() + interval '10 minutes');
  v_ends := ((v_at at time zone v_zone)::date + 1)::timestamp at time zone v_zone;
  if v_due >= v_ends then delete from ft_alerts where tag = 'left/' || p_id; return; end if;   -- (the one a set before it had left waiting goes with it)
  insert into ft_alerts as a (tag, kind, her, client_id, training_id, due, ends, bag)
    values ('left/' || p_id, 'left', true, p_client, p_id, v_due, v_ends, jsonb_build_object('at', v_at, 'day', coalesce(n ->> 'date', '')))
    on conflict (tag) do update set event = gen_random_uuid(), made_at = now(), due = excluded.due, ends = excluded.ends, bag = excluded.bag, taken = null, taken_at = null, tries = 0, sent_at = null, todo = null;
end;
$$;
revoke execute on function left_note(uuid, uuid, jsonb, jsonb) from public, anon, authenticated;

-- the coach made or changed one of a client's workouts (or the client did: a set completed)
create or replace function ft_alert_her() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  o jsonb := '{}'::jsonb;
  n jsonb := new.data;
  v_new boolean := false;
  v_any boolean := false;
  v_was text;
  x record;
begin
  begin
    if coalesce(my_email(), '') = '' then return null; end if;         -- a change made by hand
    if not is_trainer() then                                           -- the client's own
      if tg_op = 'UPDATE' then perform left_note(new.id, new.client_id, old.data, n); end if;
      return null;
    end if;
    if new.client_id = '00000000-0000-4000-8000-0000000000f1' then return null; end if;   -- a template
    if not exists (select 1 from client_devices(new.client_id)) then return null; end if;
    if tg_op = 'UPDATE' then o := old.data; end if;
    if workout_planned(n) then
      -- added a moment ago and not told of it yet: it waits while the coach goes on (one a call takes this very moment is told, and this is news after it)
      update ft_alerts a set due = least(now() + interval '5 minutes', greatest(now(), a.made_at + interval '1 hour')) where a.tag = 'new/' || new.client_id and a.bag ? new.id::text;
      if found then null;
      elsif not workout_planned(o) then
        -- new to them: made with something in it, or filled in now. One a backup puts back was made long ago; one emptied a moment ago (below) they know
        if tg_op = 'UPDATE' then
          delete from ft_alerts a where a.tag = 'was/' || new.id returning coalesce(a.bag ->> new.id::text, '') into v_was;
          v_new := not found;
          if not v_new then perform her_note('shift', new.client_id, new.id, v_was, interval '2 minutes'); end if;   -- on another day, or at another time, than the one they know: a move (check round 2, RA-1). As it was: her_facts leaves it out
        else v_new := coalesce(n ->> 'createdAt', '') !~ '^\d{4}-\d{2}-\d{2}T' or n ->> 'createdAt' > to_char((now() - interval '2 days') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS'); end if;
        if v_new then perform her_note('new', new.client_id, new.id, '', interval '5 minutes'); end if;
      elsif coalesce(o ->> 'completedAt', '') = ''                      -- (a finish taken back puts its day back: no move)
            and (coalesce(o ->> 'date', '') <> coalesce(n ->> 'date', '') or coalesce(o ->> 'time', '') <> coalesce(n ->> 'time', '')) then
        -- a first time is noted too, though it is no move (the owner's word of 21 Dec 2026): the time's wheel saves the next whole hour at once and
        -- then each turn, all one change from no time, which her_facts leaves out as it goes. So with one moved while skipped, then taken back
        perform her_note('shift', new.client_id, new.id, coalesce(o ->> 'date', '') || ' ' || coalesce(o ->> 'time', ''), interval '2 minutes');
      end if;
    elsif workout_planned(o) and not exists (select 1 from ft_alerts a where a.tag = 'new/' || new.client_id and a.bag ? new.id::text) then
      -- its only name or exercise taken out, most often to put another in: they know this one, so filling it in again is no news. With it, the day
      -- and time they know it at: the ones a move not told yet began from, else the ones it has now
      insert into ft_alerts as a (tag, kind, her, client_id, training_id, due, sent_at, bag) values ('was/' || new.id, 'was', true, new.client_id, new.id, now(), now(),
          jsonb_build_object(new.id::text, coalesce((select b.bag ->> new.id::text from ft_alerts b where b.tag = 'shift/' || new.client_id), coalesce(o ->> 'date', '') || ' ' || coalesce(o ->> 'time', ''))))
        on conflict (tag) do update set made_at = now(), bag = excluded.bag;
    end if;
    -- a note of the coach's on an exercise, or an answer there (words, a video, a picture), new since this change and written lately
    if n -> 'rows' is distinct from o -> 'rows' and jsonb_typeof(n -> 'rows') = 'array' then
      for x in
        with was as (select r from jsonb_array_elements(case when jsonb_typeof(o -> 'rows') = 'array' then o -> 'rows' else '[]'::jsonb end) r),
             now_ as (select r from jsonb_array_elements(n -> 'rows') r where coalesce(r ->> 'id', '') <> ''),
             had as materialized (select b.r ->> 'id' as row_id, q ->> 'id' as post_id from was b, jsonb_array_elements(case when jsonb_typeof(b.r -> 'answers') = 'array' then b.r -> 'answers' else '[]'::jsonb end) q),
             late as (select to_char((now() - interval '1 day') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS') as at)
        select a.r ->> 'id' as row_id, null::text as post_id
          from now_ a, late
          where a.r ->> 'clientNoteBy' = 'coach' and btrim(coalesce(a.r ->> 'clientNote', '')) <> '' and coalesce(a.r ->> 'clientNoteAt', '') > late.at
            and not exists (select 1 from was b where b.r ->> 'id' = a.r ->> 'id' and b.r ->> 'clientNoteBy' = 'coach' and b.r ->> 'clientNote' = a.r ->> 'clientNote')
        union all
        select a.r ->> 'id', p ->> 'id'
          from now_ a, late, jsonb_array_elements(case when jsonb_typeof(a.r -> 'answers') = 'array' then a.r -> 'answers' else '[]'::jsonb end) p
          where coalesce(p ->> 'id', '') <> '' and coalesce(p ->> 'at', '') > late.at
            and not exists (select 1 from had h where h.row_id = a.r ->> 'id' and h.post_id = p ->> 'id')
      loop
        insert into ft_alerts as a (tag, kind, her, client_id, training_id, row_id, post_id, due)
          values ('say/' || new.id || '/' || x.row_id || '/' || coalesce(x.post_id, ''), 'say', true, new.client_id, new.id, x.row_id, x.post_id, now())
          on conflict (tag) do update set event = gen_random_uuid(), made_at = now(), due = greatest(now(), a.made_at + interval '1 minute'), taken = null, taken_at = null, tries = 0, sent_at = null, todo = null
            where a.post_id is null or a.sent_at is null;            -- the note on a card written anew is news again; an answer is sent once, though a second device of the coach's puts it back
        v_any := true;
      end loop;
    end if;
    if v_any then
      begin perform alerts_call(); exception when others then raise warning 'alerts: not asked for (%)', sqlstate; end;
    end if;
  exception when others then raise warning 'alerts: news for a client not noted (%)', sqlstate;   -- a fault here never costs the coach the change
  end;
  return null;
end;
$$;
revoke execute on function ft_alert_her() from public, anon, authenticated;
drop trigger if exists ft_trainings_alert_made on ft_trainings;
create trigger ft_trainings_alert_made after insert on ft_trainings for each row execute function ft_alert_her();
drop trigger if exists ft_trainings_alert_her on ft_trainings;
create trigger ft_trainings_alert_her after update on ft_trainings for each row when (old.data is distinct from new.data) execute function ft_alert_her();

-- whether anything stands in a record's Health & Safety
create or replace function health_any(d jsonb) returns boolean
language sql immutable set search_path = public as $$
  select exists (select 1 from jsonb_each(case when jsonb_typeof(d -> 'health') = 'object' then d -> 'health' else '{}'::jsonb end) e
    where e.key in ('limits', 'conditions', 'medications', 'allergies', 'emergency', 'doctor', 'pregnant') and e.value not in ('null'::jsonb, '""'::jsonb, 'false'::jsonb))
$$;
revoke execute on function health_any(jsonb) from public, anon, authenticated;

-- a client changed her Health & Safety: one alert for all she changes in one go. One that leaves nothing there is none (an agreement taken
-- back empties it), nor is one that leaves it as it was (a word typed and taken out again)
create or replace function ft_alert_client() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  begin
    if coalesce(my_email(), '') = '' or is_trainer() then return null; end if;
    if not exists (select 1 from coach_devices()) then return null; end if;
    perform alert_note('health/' || new.id, 'health', new.id, null, null, null, interval '2 minutes', false, md5(coalesce((old.data -> 'health')::text, '')));
  exception when others then raise warning 'alerts: a profile''s news not noted (%)', sqlstate;
  end;
  return null;
end;
$$;
revoke execute on function ft_alert_client() from public, anon, authenticated;
drop trigger if exists ft_clients_alert on ft_clients;
create trigger ft_clients_alert after update on ft_clients for each row when (old.data -> 'health' is distinct from new.data -> 'health') execute function ft_alert_client();

-- whether a move a client told is still news, part by part: the day, or the time, is as she put it and not as it was before. So a part the coach
-- has changed himself never hides the other (she moves the day, he sets the time: he hears of the day), and what stands as it stood before is
-- no news. A first time is no move (the owner's word of 21 Dec 2026); her time taken off, any time set since goes with it. The app's
-- movedStands (app/main.js) asks the same for the Inbox
create or replace function move_stands(d jsonb) returns boolean
language sql immutable set search_path = public as $$
  select (n.day <> f.day and n.day = split_part(f.put, ' ', 1)) or (f.at <> '' and n.at <> f.at and split_part(f.put, ' ', 2) in (n.at, ''))
    from (select coalesce(d ->> 'date', '') as day, coalesce(d ->> 'time', '') as at) n,
         (select coalesce(d #>> '{movedFrom,date}', '') as day, coalesce(d #>> '{movedFrom,time}', '') as at, coalesce(d #>> '{movedFrom,to}', '') as put) f
$$;
revoke execute on function move_stands(jsonb) from public, anon, authenticated;

-- a client says that she has just moved one of her own workouts to another day or time herself: what they were, what she made them, the number of
-- this telling, and whether one before it had no answer (p_again: it may have got here). (Her app moves one by itself too, as she takes a finish
-- back: that says nothing here.) The day and the time themselves are saved by client_move_training and client_set_time as before; this only
-- marks the move for the coach: movedAt (the server's clock), movedBy, movedFrom (the day and time he knew, and 'to', where she put it: news
-- only while some of it stands there, move_stands). Her phone can say it late, so nothing is marked when none of it stands: the coach has moved
-- it on himself, or she has, and says so apart. Changed again before he is told, it is one move, from where it stood first; put back there, none
create or replace function client_moved(p_training uuid, p_date text, p_time text, p_to_date text, p_to_time text, p_id text, p_again boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  d jsonb; m jsonb; v_same boolean := false;
  v_day text := coalesce(p_date, ''); v_at text := coalesce(p_time, ''); v_day2 text := coalesce(p_to_date, ''); v_at2 text := coalesce(p_to_time, '');   -- as she says it: from, to
  m_day text; m_at text;                                               -- where the one before this one put it
begin
  if my_email() = '' then raise exception 'not signed in'; end if;
  if p_training is null or coalesce(p_id, '') = '' or length(p_id) > 60 then raise exception 'missing argument'; end if;
  if (coalesce(p_date, '') <> '' and p_date !~ '^\d{4}-\d{2}-\d{2}$') or (coalesce(p_to_date, '') <> '' and p_to_date !~ '^\d{4}-\d{2}-\d{2}$') then raise exception 'bad date'; end if;
  if (coalesce(p_time, '') <> '' and p_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$') or (coalesce(p_to_time, '') <> '' and p_to_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$') then raise exception 'bad time'; end if;
  select t.data into d from ft_trainings t join ft_clients c on c.id = t.client_id
    where t.id = p_training and lower(coalesce(c.data ->> 'email', '')) = my_email() for update of t;
  if d is null then raise exception 'not allowed'; end if;
  insert into ft_told (id) values (p_training::text || '/' || p_id) on conflict do nothing;
  if not found then return; end if;                                    -- told already
  if coalesce(d ->> 'completedAt', '') <> '' then return; end if;      -- finished meanwhile: no news of where it stood
  m := d -> 'movedFrom';
  if d ->> 'movedBy' = 'client' and jsonb_typeof(m) = 'object' and coalesce(d ->> 'movedAt', '') ~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}' then
    v_same := (d ->> 'movedAt')::timestamptz > now() - interval '1 minute'
      or exists (select 1 from ft_alerts where tag = 'move/' || p_training and sent_at is null and taken is null and (todo is null or cardinality(todo) >= (select count(*) from coach_devices())));   -- (on none of his devices yet: one that waits for a second device has told him on the first)
    m_day := split_part(coalesce(m ->> 'to', ''), ' ', 1); m_at := split_part(coalesce(m ->> 'to', ''), ' ', 2);
    if v_same then                                                     -- he has not been told of that one yet: one move with it, each part from where it stood first; one he has changed in between: from where he put it; one that no longer stands where this telling put it (changed again since, on another device of hers): as that one says
      if v_day2 <> coalesce(d ->> 'date', '') then v_day := coalesce(m ->> 'date', ''); v_day2 := m_day; elsif p_again or v_day = m_day then v_day := coalesce(m ->> 'date', ''); end if;
      if v_at2 not in (coalesce(d ->> 'time', ''), '') then v_at := coalesce(m ->> 'time', ''); v_at2 := m_at; elsif p_again or m_at in (v_at, '') then v_at := coalesce(m ->> 'time', ''); end if;
    elsif p_again then v_day := m_day; v_at := m_at; end if;           -- he was told of that one, though her phone never heard so: from where he believes it stands
  end if;
  d := d || jsonb_build_object('movedAt', now(), 'movedBy', 'client', 'movedFrom', jsonb_build_object('date', v_day, 'time', v_at, 'to', v_day2 || ' ' || v_at2));
  if move_stands(d) then update ft_trainings set data = d where id = p_training;
  elsif v_same then update ft_trainings set data = data - 'movedAt' - 'movedBy' - 'movedFrom' where id = p_training; end if;   -- put back before he heard of it
end;
$$;
revoke execute on function client_moved(uuid, text, text, text, text, text, boolean) from public, anon;
grant execute on function client_moved(uuid, text, text, text, text, text, boolean) to authenticated;

-- a client's own switches for the alerts (their Notifications page in the app): what p_set names is changed ({ "soon": false }, { "lead": 30 });
-- all of them are answered. p_zone: the time zone of the phone in hand, said again when it changes; kept only while a device of theirs gets
-- alerts (the sweep below lets it go after)
create or replace function client_alerts(p_set jsonb default null, p_zone text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_set jsonb := '{}'::jsonb; v_zone text; k text; v jsonb;
begin
  if coalesce(my_email(), '') = '' or uid is null then raise exception 'not signed in'; end if;
  if is_trainer() then raise exception 'not allowed'; end if;          -- the coach's switches are kept on the Templates record
  if jsonb_typeof(p_set) = 'object' then
    foreach k in array array['soon', 'left', 'new', 'say', 'pack'] loop
      if jsonb_typeof(p_set -> k) = 'boolean' then v_set := v_set || jsonb_build_object(k, p_set -> k); end if;
    end loop;
    if p_set ->> 'lead' in ('0', '5', '10', '15', '30', '60', '120', '1440') then v_set := v_set || jsonb_build_object('lead', (p_set ->> 'lead')::int); end if;
  end if;
  if p_zone ~ '^[A-Za-z][A-Za-z0-9_+/-]{1,63}$' and exists (select 1 from ft_push where user_id = uid) then
    begin perform now() at time zone p_zone; v_zone := p_zone; exception when others then v_zone := null; end;   -- one this database does not know: the one before stays
  end if;
  if v_set <> '{}'::jsonb or v_zone is not null then
    insert into ft_alert_prefs as p (user_id, prefs, zone) values (uid, v_set, coalesce(v_zone, ''))
      on conflict (user_id) do update set prefs = p.prefs || excluded.prefs, zone = coalesce(v_zone, p.zone), at = now()
        where p.prefs || excluded.prefs <> p.prefs or coalesce(v_zone, p.zone) <> p.zone;
  end if;
  select prefs into v from ft_alert_prefs where user_id = uid;
  return jsonb_build_object('soon', true, 'lead', 60, 'left', true, 'new', true, 'say', true, 'pack', true) || coalesce(v, '{}'::jsonb);
end;
$$;
revoke execute on function client_alerts(jsonb, text) from public, anon;
grant execute on function client_alerts(jsonb, text) to authenticated;

-- the coach's app says how its clients' packages stand, whenever that changes: [{ c: the client, held, k: 's' sessions or 'd' days left, n: how
-- many (of days: on the day "on"), on: the first day the reminder is due, renew, mark: that package or stretch of it }]. A client not named has
-- no package that needs one. The app counts, this only keeps it: one place that knows what a session is
create or replace function coach_packages(p_list jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare x jsonb; v_id uuid; v_ids uuid[] := '{}'; v_next jsonb;
begin
  if coalesce(my_email(), '') = '' or not is_trainer() then raise exception 'not allowed'; end if;
  if jsonb_typeof(p_list) is distinct from 'array' then raise exception 'missing argument'; end if;
  for x in select * from jsonb_array_elements(p_list) loop
    if coalesce(x ->> 'c', '') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then continue; end if;
    v_id := (x ->> 'c')::uuid; v_next := null;
    if coalesce(x ->> 'k', '') in ('s', 'd') and coalesce(x ->> 'mark', '') <> '' and length(x ->> 'mark') <= 200 and coalesce(x ->> 'n', '') ~ '^[0-9]{1,3}$' and alert_moment(x ->> 'on', '12:00', 'UTC') is not null then
      v_next := jsonb_build_object('k', x ->> 'k', 'n', (x ->> 'n')::int, 'on', x ->> 'on', 'renew', coalesce(x ->> 'renew', '') = 'true', 'mark', x ->> 'mark');
    end if;
    insert into ft_alert_packs as k (client_id, held, next) values (v_id, coalesce(x ->> 'held', '') = 'true', v_next)
      on conflict (client_id) do update set held = excluded.held, next = excluded.next where k.held <> excluded.held or k.next is distinct from excluded.next;
    v_ids := v_ids || v_id;
  end loop;
  update ft_alert_packs set held = false, next = null where client_id <> all (v_ids) and (held or next is not null);
  delete from ft_alert_packs k where not exists (select 1 from ft_clients c where c.id = k.client_id);
end;
$$;
revoke execute on function coach_packages(jsonb) from public, anon;
grant execute on function coach_packages(jsonb) to authenticated;

-- what the clock brings a client, looked for once a minute: the reminder of each workout with a time whose moment has come since the last look
-- (a time set when that moment is past gives none, as in Apple's Calendar), and the package's, from nine in the morning to nine at night
create or replace function alerts_due() returns void
language plpgsql security definer set search_path = public as $$
declare
  v_from timestamptz;
  v_on jsonb; v_zone text; v_lead int; v_at timestamptz; v_due timestamptz; v_day text;
  c record; t record; k ft_alert_packs;
begin
  insert into ft_alert_clock (one, at) values (true, now() - interval '1 minute') on conflict (one) do nothing;
  select at into v_from from ft_alert_clock where one for update;
  update ft_alert_clock set at = now() where one;
  v_from := greatest(v_from, now() - interval '15 minutes');           -- the clock stood still for a while: what it missed just now still goes, with the time that is really left
  for c in select x.id, x.data from ft_clients x join auth.users u on lower(coalesce(u.email, '')) = lower(x.data ->> 'email')
    where coalesce(x.data ->> 'email', '') <> '' and exists (select 1 from ft_push p where p.user_id = u.id)
  loop
    begin                                                              -- one client's odd record never costs the others theirs
      if not client_open(c.id, c.data) or not exists (select 1 from client_devices(c.id)) then continue; end if;
      v_on := client_prefs(c.id); v_zone := client_clock(c.id); v_lead := (v_on ->> 'lead')::int;
      if v_on ->> 'soon' = 'true' then
        for t in select w.id, w.data ->> 'date' as day, w.data ->> 'time' as at, w.updated_at as saved from ft_trainings w
          where w.client_id = c.id and coalesce(w.data ->> 'time', '') <> ''
            and w.data ->> 'date' between to_char(now() - interval '2 days', 'YYYY-MM-DD') and to_char(now() + interval '3 days', 'YYYY-MM-DD')
            and workout_waits(w.data) and workout_planned(w.data)
        loop
          v_at := alert_moment(t.day, t.at, v_zone);
          if v_at is null then continue; end if;
          v_due := v_at - make_interval(mins => v_lead);
          if v_lead = 1440 then v_due := coalesce(alert_moment(to_char(t.day::date - 1, 'YYYY-MM-DD'), t.at, v_zone), v_due); end if;   -- the same time the day before, whatever the clocks do that night
          if v_due > v_from and v_due <= now() and greatest(v_at, v_due + interval '10 minutes') > now() then   -- (one saved this moment waits for the next look: the time's wheel may still be turning)
            insert into ft_alerts (tag, kind, her, client_id, training_id, due, ends, bag)
              values ('soon/' || t.id || '/' || t.day || ' ' || t.at || '/' || v_lead, 'soon', true, c.id, t.id, greatest(now(), t.saved + interval '45 seconds'), greatest(v_at, v_due + interval '10 minutes'), jsonb_build_object('at', t.day || ' ' || t.at, 'lead', v_lead))
              on conflict (tag) do nothing;
          end if;
        end loop;
      end if;
      select * into k from ft_alert_packs where client_id = c.id;
      if found and k.next is not null and v_on ->> 'pack' = 'true' and not (k.next ->> 'mark' = any (k.told)) then
        v_day := to_char(now() at time zone v_zone, 'YYYY-MM-DD');
        if v_day >= k.next ->> 'on' and pack_left(k.next, k.client_id) > 0 and extract(hour from now() at time zone v_zone) between 9 and 20 then
          insert into ft_alerts (tag, kind, her, client_id, due, bag) values ('pack/' || c.id || '/' || (k.next ->> 'mark'), 'pack', true, c.id, now() + interval '2 minutes', k.next) on conflict (tag) do nothing;   -- (two minutes for a finish made by mistake to be taken back)
          update ft_alert_packs set told = (array[k.next ->> 'mark'] || told)[1:20] where client_id = c.id;
        end if;
      end if;
    exception when others then raise warning 'alerts: one client''s reminders not looked for (%)', sqlstate;
    end;
  end loop;
end;
$$;
revoke execute on function alerts_due() from public, anon, authenticated;

-- what one alert to a client says, read as it goes: null when it is no longer true, not wanted (its switch off), or about what they can't open
create or replace function her_facts(a ft_alerts) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c jsonb; t jsonb; r jsonb; p jsonb; v jsonb; v_on jsonb; v_zone text; v_today text; v_at timestamptz; x record;
begin
  select data into c from ft_clients where id = a.client_id;
  if c is null or not client_open(a.client_id, c) then return null; end if;
  v_on := client_prefs(a.client_id);
  if v_on ->> replace(a.kind, 'shift', 'new') = 'false' then return null; end if;
  v_zone := client_clock(a.client_id); v_today := to_char(now() at time zone v_zone, 'YYYY-MM-DD');
  v := jsonb_build_object('event', a.event, 'kind', a.kind, 'client', a.client_id, 'todo', to_jsonb(a.todo), 'today', v_today);
  if a.kind = 'pack' then
    select k.next into p from ft_alert_packs k where k.client_id = a.client_id and k.next ->> 'mark' = a.bag ->> 'mark';   -- as it stands now
    if p is null or v_today < p ->> 'on' or pack_left(p, a.client_id) < 1 then return null; end if;   -- over, bought anew, or its count changed, meanwhile; or due later again (a finish taken back: check round 2, RA-2)
    return v || jsonb_build_object('k', p ->> 'k', 'renew', p -> 'renew', 'n', pack_left(p, a.client_id));
  end if;
  if a.kind in ('new', 'shift') then
    -- the ones still to do, today or later; for "new" not a session of today with no time, or under way (the coach makes it as it begins); for "shift" only what is not back where it stood
    select count(*) as n, min(w.day) as d1, max(w.day) as d2, (array_agg(w.id order by w.day, w.at, w.made))[1] as id,
        (array_agg(w.title order by w.day, w.at, w.made))[1] as title, (array_agg(w.at order by w.day, w.at, w.made))[1] as at, (array_agg(w.was order by w.day, w.at, w.made))[1] as was
      into x
      from (select q.id, q.data ->> 'date' as day, coalesce(q.data ->> 'time', '') as at, coalesce(q.data ->> 'title', '') as title, coalesce(q.data ->> 'createdAt', '') as made, b.value as was, q.data as d
              from jsonb_each_text(a.bag) b join ft_trainings q on q.id::text = b.key and q.client_id = a.client_id) w
      where workout_planned(w.d) and workout_waits(w.d) and coalesce(w.day, '') >= v_today
        and (a.kind <> 'new' or w.day > v_today or coalesce(w.d ->> 'inPerson', '') <> 'true' or alert_moment(w.day, w.at, v_zone) > now() + interval '30 minutes')
        and (a.kind <> 'shift' or w.day <> split_part(w.was, ' ', 1) or (split_part(w.was, ' ', 2) <> '' and w.at <> split_part(w.was, ' ', 2)));
    if x.n = 0 then return null; end if;
    return v || jsonb_build_object('n', x.n, 'training', x.id, 'title', left(x.title, 120), 'date', x.d1, 'last', x.d2, 'time', x.at, 'had', split_part(coalesce(x.was, ''), ' ', 2));
  end if;
  select data into t from ft_trainings where id = a.training_id and client_id = a.client_id;
  if t is null then return null; end if;
  v := v || jsonb_build_object('training', a.training_id, 'title', left(coalesce(t ->> 'title', ''), 120));
  if a.kind = 'soon' then
    if not workout_waits(t) or coalesce(t ->> 'date', '') || ' ' || coalesce(t ->> 'time', '') <> a.bag ->> 'at' then return null; end if;   -- begun, done, or moved: a new day or time has its own reminder
    v_at := alert_moment(t ->> 'date', t ->> 'time', v_zone);
    if v_at is null then return null; end if;
    return v || jsonb_build_object('date', t ->> 'date', 'time', t ->> 'time', 'lead', a.bag -> 'lead', 'left', round(extract(epoch from v_at - now()) / 60), 'starts', round(extract(epoch from v_at) * 1000),
      'person', coalesce(t ->> 'inPerson', '') = 'true', 'virtual', coalesce(c #>> '{plan,sessionType}', '') = 'virtual');
  end if;
  if a.kind = 'left' then
    select * into x from workout_sets(t);
    if coalesce(t ->> 'completedAt', '') <> '' or coalesce(t ->> 'skippedAt', '') <> '' or coalesce(t ->> 'missed', '') = 'true' or coalesce(t ->> 'resumedAt', '') <> '' or x.did = 0   -- finished (by them, the coach or the app), or nothing left done on it
       or x.last_at > (a.bag ->> 'at')::timestamptz                    -- the coach has gone on with it since: theirs to finish
       or (coalesce(t ->> 'date', '') <> a.bag ->> 'day' and coalesce(t ->> 'date', '') <> v_today) then return null; end if;   -- moved to another day, for the rest of it
    return v || jsonb_build_object('n', x.did, 'of', x.total);
  end if;
  if a.kind = 'say' then
    select q into r from jsonb_array_elements(case when jsonb_typeof(t -> 'rows') = 'array' then t -> 'rows' else '[]'::jsonb end) q where q ->> 'id' = a.row_id limit 1;
    if r is null then return null; end if;
    v := v || jsonb_build_object('row', a.row_id, 'post', a.post_id, 'gym', coalesce(t ->> 'kind', '') = 'gym', 'exercise', left(coalesce(r ->> 'name', ''), 120));
    if a.post_id is null then
      if coalesce(r ->> 'clientNoteBy', '') <> 'coach' or btrim(coalesce(r ->> 'clientNote', '')) = '' then return null; end if;   -- deleted meanwhile
      return v || jsonb_build_object('text', left(r ->> 'clientNote', 500));
    end if;
    select q into p from jsonb_array_elements(case when jsonb_typeof(r -> 'answers') = 'array' then r -> 'answers' else '[]'::jsonb end) q where q ->> 'id' = a.post_id limit 1;
    if p is null then return null; end if;
    return v || jsonb_build_object('text', left(coalesce(p ->> 'text', ''), 500), 'media', coalesce(p #>> '{video,type}', ''));
  end if;
  return null;
end;
$$;
revoke execute on function her_facts(ft_alerts) from public, anon, authenticated;

-- what one alert to the coach says, read as it goes: null when it is no longer true (taken back, deleted, done meanwhile) or not wanted (its
-- switch off, the client paused). p_on: the coach's switches, on his Templates record; none kept, on
create or replace function alert_facts(a ft_alerts, p_on jsonb) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c jsonb; t jsonb; r jsonb; p jsonb; v jsonb;
begin
  if coalesce(p_on ->> a.kind, '') = 'false' then return null; end if;
  select data into c from ft_clients where id = a.client_id;
  if c is null or coalesce(c ->> 'email', '') = '' or coalesce(c ->> 'paused', '') = 'true' then return null; end if;
  v := jsonb_build_object('event', a.event, 'kind', a.kind, 'client', a.client_id, 'name', left(coalesce(c ->> 'name', ''), 80), 'todo', to_jsonb(a.todo));
  if a.kind = 'health' then
    if not health_any(c) or a.was = md5(coalesce((c -> 'health')::text, '')) then return null; end if;
    return v;
  end if;
  select data into t from ft_trainings where id = a.training_id;
  if t is null then return null; end if;
  v := v || jsonb_build_object('training', a.training_id, 'title', left(coalesce(t ->> 'title', ''), 120));
  if a.kind = 'done' then
    if coalesce(t ->> 'completedAt', '') = '' or coalesce(t ->> 'completedBy', '') <> 'client' then return null; end if;
    return v || jsonb_build_object('rows', coalesce((select jsonb_agg(jsonb_build_object('done', q -> 'done', 'setsDone', q -> 'setsDone', 'repsDone', q -> 'repsDone') order by i)
      from jsonb_array_elements(case when jsonb_typeof(t -> 'rows') = 'array' then t -> 'rows' else '[]'::jsonb end) with ordinality as z(q, i) where jsonb_typeof(q) = 'object'), '[]'::jsonb));
  end if;
  if a.kind = 'skip' then
    if coalesce(t ->> 'completedAt', '') <> '' or coalesce(t ->> 'skippedAt', '') = '' or coalesce(t ->> 'missed', '') = 'true' then return null; end if;
    return v || jsonb_build_object('reason', left(coalesce(t ->> 'skipReason', ''), 80));
  end if;
  if a.kind = 'move' then
    if coalesce(t ->> 'completedAt', '') <> '' or coalesce(t ->> 'skippedAt', '') <> '' or coalesce(t ->> 'missed', '') = 'true' or coalesce(t ->> 'movedBy', '') <> 'client' or coalesce(t ->> 'movedAt', '') = '' then return null; end if;
    if not move_stands(t) then return null; end if;                    -- moved on since, by the coach, or back where it stood
    if btrim(coalesce(t ->> 'title', '')) = '' and (jsonb_typeof(t -> 'rows') is distinct from 'array' or jsonb_array_length(t -> 'rows') = 0) then return null; end if;   -- nothing planned in it yet
    if coalesce(t ->> 'date', '') < to_char((now() at time zone 'America/Los_Angeles') - interval '1 day', 'YYYY-MM-DD') then return null; end if;   -- a move that reached the server days late, its day gone by: the app lists it as missed
    return v || jsonb_build_object('date', t ->> 'date', 'time', coalesce(t ->> 'time', ''), 'had', coalesce(t #>> '{movedFrom,time}', ''));
  end if;
  if a.kind = 'note' then
    select q into r from jsonb_array_elements(case when jsonb_typeof(t -> 'rows') = 'array' then t -> 'rows' else '[]'::jsonb end) q where q ->> 'id' = a.row_id limit 1;
    if r is null then return null; end if;
    v := v || jsonb_build_object('row', a.row_id, 'post', a.post_id, 'gym', coalesce(t ->> 'kind', '') = 'gym', 'exercise', left(coalesce(r ->> 'name', ''), 120));
    if a.post_id is null then
      if coalesce(r ->> 'clientNoteBy', '') <> 'client' or coalesce(r ->> 'clientNote', '') = '' then return null; end if;   -- deleted meanwhile
      return v || jsonb_build_object('text', left(r ->> 'clientNote', 500));
    end if;
    select q into p from jsonb_array_elements(case when jsonb_typeof(r -> 'posts') = 'array' then r -> 'posts' else '[]'::jsonb end) q where q ->> 'id' = a.post_id limit 1;
    if p is null then return null; end if;
    return v || jsonb_build_object('text', left(coalesce(p ->> 'text', ''), 500), 'media', coalesce(p #>> '{video,type}', ''));
  end if;
  return null;
end;
$$;
revoke execute on function alert_facts(ft_alerts, jsonb) from public, anon, authenticated;

-- what is due, for a key the database has just handed the push function: each alert in facts. Each key works once. A client's skips (or moves)
-- made in one go wait for the last of them, so they come as one alert. p_all false: the coach's alone, with the coach's devices, as the copy
-- of the function from before the clients' alerts asks for them (it sends every alert to every device it is given); p_all: the clients' too,
-- each with the addresses it goes to ("to") and for how many seconds it is worth showing ("ttl")
create or replace function alerts_take(p_key text, p_all boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_key text; v_on jsonb; v_out jsonb := '[]'::jsonb; v_devs jsonb := '{}'::jsonb; v_coach jsonb; v_own jsonb; v jsonb; a ft_alerts;
begin
  update ft_push_calls set used = true where key = p_key and not used and made_at > now() - interval '10 minutes' returning key into v_key;
  if v_key is null then raise exception 'not allowed'; end if;
  select coalesce(jsonb_object_agg(d.endpoint, jsonb_build_object('endpoint', d.endpoint, 'p256dh', d.p256dh, 'auth', d.auth)), '{}'::jsonb) into v_coach from coach_devices() d;
  if not p_all then v_devs := v_coach; end if;
  select data -> 'alerts' into v_on from ft_clients where id = '00000000-0000-4000-8000-0000000000f1';
  for a in
    select * from ft_alerts f
      where f.sent_at is null and f.due <= now() and (f.taken_at is null or f.taken_at < now() - interval '2 minutes') and (p_all or not f.her)
        and not (f.kind in ('skip', 'move') and exists (select 1 from ft_alerts g where g.kind = f.kind and g.client_id = f.client_id and g.sent_at is null and g.due > now() and g.tries = 0))
      order by f.made_at limit 40 for update skip locked
  loop
    v := null; v_own := v_coach;
    if a.her then select coalesce(jsonb_object_agg(d.endpoint, jsonb_build_object('endpoint', d.endpoint, 'p256dh', d.p256dh, 'auth', d.auth)), '{}'::jsonb) into v_own from client_devices(a.client_id) d; end if;
    if a.todo is not null then a.todo := a.todo || array(select f.endpoint from ft_push f where v_own ? f.endpoint and f.created_at > greatest(a.made_at, a.tried) and f.endpoint <> all (a.todo)); end if;   -- waiting for a device whose push service was down: one that allowed alerts since is owed it too (alerts turned off and on there, it has a new address)
    if a.tries < 5 and now() < coalesce(a.ends, a.made_at + interval '1 day') and v_own <> '{}'::jsonb then
      begin
        if a.her then v := her_facts(a); else v := alert_facts(a, v_on); end if;
      exception when others then v := null; raise warning 'alerts: one could not be read (%)', sqlstate;   -- a record in an odd shape costs its own alert, never the others
      end;
    end if;
    if v is null and a.kind = 'say' and a.tries = 0 and now() < a.made_at + interval '5 minutes' and exists (select 1 from ft_alert_packs k where k.client_id = a.client_id and k.held) then
      update ft_alerts set due = now() + interval '1 minute' where tag = a.tag;   -- a note to one whose package is used up: the next one may be on its way with it (both made with no signal), so it is asked about again, for five minutes
    elsif v is null then                                               -- no longer true, not wanted, or tried long enough
      delete from ft_alerts where tag = a.tag;
      if a.kind = 'pack' and a.tries = 0 then update ft_alert_packs set told = array_remove(told, a.bag ->> 'mark') where client_id = a.client_id; end if;   -- never told of it: once it is true again, it is news
    else
      update ft_alerts set taken = v_key, taken_at = now(), tried = now(), todo = a.todo, tries = tries + 1, tag = case when a.tag = a.kind || '/' || a.client_id and a.kind in ('new', 'shift') then a.tag || '/' || a.event else a.tag end where tag = a.tag;   -- (her_note)
      if p_all then
        if v ->> 'k' = 'd' then a.ends := ((v ->> 'today')::date + 1)::timestamp at time zone client_clock(a.client_id); end if;   -- "3 days left" is wrong the morning after: a phone that is off gets it until its midnight (check round 2, RA-3)
        v := v || jsonb_build_object('to', (select jsonb_agg(e) from jsonb_object_keys(v_own) e), 'ttl', least(86400, greatest(60, ceil(extract(epoch from coalesce(a.ends, now() + interval '1 day') - now())))));
        v_devs := v_devs || v_own;
      end if;
      v_out := v_out || jsonb_build_array(v);
    end if;
  end loop;
  update ft_push_calls set gave = array(select jsonb_object_keys(v_devs)) where key = v_key;
  return jsonb_build_object('alerts', v_out, 'devices', (select coalesce(jsonb_agg(e.value), '[]'::jsonb) from jsonb_each(v_devs) e));
end;
$$;
revoke execute on function alerts_take(text, boolean) from public, anon, authenticated;
create or replace function push_take(p_key text) returns jsonb language sql security definer set search_path = public as $$ select alerts_take(p_key, false) $$;
revoke execute on function push_take(text) from public, authenticated;
grant execute on function push_take(text) to anon;
create or replace function push_take2(p_key text) returns jsonb language sql security definer set search_path = public as $$ select alerts_take(p_key, true) $$;
revoke execute on function push_take2(text) from public, authenticated;
grant execute on function push_take2(text) to anon;

-- how it went, from the call that took them: p_sent [{ event, again: [addresses a push service was too busy for] }], p_gone the addresses
-- the push services no longer know. Only what that very key took, and the devices it was given, are touched
create or replace function push_done(p_key text, p_sent jsonb, p_gone jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare x jsonb; v_again text[];
begin
  if not exists (select 1 from ft_push_calls where key = p_key and used and made_at > now() - interval '15 minutes') then raise exception 'not allowed'; end if;
  if jsonb_typeof(p_sent) = 'array' then
    for x in select * from jsonb_array_elements(p_sent) loop
      v_again := array(select jsonb_array_elements_text(case when jsonb_typeof(x -> 'again') = 'array' then x -> 'again' else '[]'::jsonb end));
      if cardinality(v_again) = 0 then update ft_alerts set sent_at = now(), taken = null, taken_at = null, todo = null, was = null where taken = p_key and event::text = x ->> 'event';
      else update ft_alerts set due = now() + greatest(interval '1 minute', least(interval '1 hour', (now() - made_at) / 2)), taken = null, taken_at = null, tries = 1, todo = v_again   -- again after half its age, an hour at most, till it is a day old: a push service can be down for hours
        where taken = p_key and event::text = x ->> 'event'; end if;
    end loop;
  end if;
  if jsonb_typeof(p_gone) = 'array' then delete from ft_push where endpoint in (select jsonb_array_elements_text(p_gone)) and endpoint in (select unnest(gave) from ft_push_calls where key = p_key); end if;
end;
$$;
revoke execute on function push_done(text, jsonb, jsonb) from public, authenticated;
grant execute on function push_done(text, jsonb, jsonb) to anon;

-- whether a sign-in is anyone's here: the coach's, or that of a client on the coach's list
create or replace function alert_known(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from auth.users u where u.id = p_user and coalesce(u.email, '') <> ''
    and (exists (select 1 from trainers t where t.email = lower(u.email)) or exists (select 1 from ft_clients c where lower(c.data ->> 'email') = lower(u.email))))
$$;
revoke execute on function alert_known(uuid) from public, anon, authenticated;

-- once a minute: look for what the clock brings, ask for what is due, and clear away what is old (an alert sent is remembered for two weeks, as
-- is the number of a move told, one never sent for a day or until it is worth nothing, a key for an hour, the clock's own log for a week, a
-- device's address no longer than its sign-in lasts there, a time zone no longer than its owner has a device that gets alerts, and nothing of
-- a client who is no longer here: their devices and switches a day after, so one whose email is only being put right keeps them)
create or replace function alerts_sweep() returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from ft_push_calls where made_at < now() - interval '1 hour';
  delete from ft_push p where p.session_id is not null and not exists (select 1 from auth.sessions x where x.id = p.session_id);   -- signed out there: it gets nothing any more, and says its address anew if it is allowed again
  delete from ft_alert_lone l where alert_known(l.user_id) or not exists (select 1 from ft_push p where p.user_id = l.user_id union all select 1 from ft_alert_prefs s where s.user_id = l.user_id);
  insert into ft_alert_lone (user_id) select w.user_id from (select user_id from ft_push union select user_id from ft_alert_prefs) w where not alert_known(w.user_id) on conflict (user_id) do nothing;
  delete from ft_push p using ft_alert_lone l where l.user_id = p.user_id and l.at < now() - interval '1 day';
  delete from ft_alert_prefs s using ft_alert_lone l where l.user_id = s.user_id and l.at < now() - interval '1 day';
  update ft_alert_packs k set told = array_remove(k.told, a.bag ->> 'mark') from ft_alerts a where a.kind = 'pack' and a.client_id = k.client_id and a.sent_at is null and a.tries = 0 and a.made_at < now() - interval '1 day';   -- a package's reminder no call ever took in that day (the push function out of reach): it may be said again (check round 2, RA-5)
  delete from ft_alerts a where a.made_at < now() - interval '14 days' or (a.sent_at is null and coalesce(a.ends, a.made_at + interval '1 day') < now()) or not exists (select 1 from ft_clients c where c.id = a.client_id);
  delete from ft_alert_packs k where not exists (select 1 from ft_clients c where c.id = k.client_id);
  update ft_alert_prefs s set zone = '' where s.zone <> '' and not exists (select 1 from ft_push p where p.user_id = s.user_id);
  delete from ft_told where made_at < now() - interval '14 days';
  if extract(minute from now()) = 7 then
    begin delete from cron.job_run_details where end_time < now() - interval '7 days'; exception when others then raise warning 'alerts: the clock''s log not cleared (%)', sqlstate; end;
  end if;
  begin perform alerts_due(); exception when others then raise warning 'alerts: the clock''s own not looked for (%)', sqlstate; end;
  if exists (select 1 from ft_alerts where sent_at is null and due <= now() and (taken_at is null or taken_at < now() - interval '2 minutes')) then perform alerts_call(); end if;
end;
$$;
revoke execute on function alerts_sweep() from public, anon, authenticated;
select cron.schedule('fiala-alerts', '* * * * *', 'select public.alerts_sweep()');

-- the answer: the coach's devices; the alerts sent so far that had to wait for the database's own clock (kept two weeks); those that should have gone
-- more than five minutes ago (0, or the clock, the function or its secret does not answer)
select 'alerts.sql applied' as result, (select count(*) from coach_devices()) as devices,
  (select count(*) from ft_alerts where sent_at is not null and due > made_at + interval '30 seconds') as clock,
  (select count(*) from ft_alerts where sent_at is null and due < now() - interval '5 minutes') as late;
