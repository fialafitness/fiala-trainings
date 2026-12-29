-- The coach's own phone alerts (step 2 of phone alerts: the owner's asks of 21-23 Dec 2026, designed in pictures on 23 Dec, and his "Build
-- mine first" of 28 Dec 2026). What a client does becomes an alert on each device the coach allowed alerts on (ft_push in push.sql): a
-- workout finished, skipped or moved, a note, a video or a picture sent, Health & Safety changed. Whoever makes a change never gets an
-- alert about it: nothing here answers to the coach's own sign-in, nor to a change made by hand in this editor.
--
-- How it goes. A client's change reaches the server through her own rules (the client-*.sql files), as before. A trigger on the two tables
-- notes the news in ft_alerts, with the moment it is due: a note at once; a finish, a skip or a move after a minute, so one she takes back
-- at once is no news; Health & Safety two minutes after her last field. Once a minute (and at once for a note) the database asks the push
-- function (supabase/functions/push) to send what is due, handing it a key that works once and for a few minutes. With that key the
-- function reads what is due and the coach's devices (push_take), sends, and says how it went (push_done). Nothing about a client is kept
-- here but the ids (and, while a Health & Safety alert waits, a mark of what stood there before): the words are read as the alert goes, so
-- one that is no longer true is never sent.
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
create index if not exists ft_alerts_due on ft_alerts (due) where sent_at is null;
alter table ft_alerts enable row level security;
revoke all on ft_alerts from public, anon, authenticated;

-- the keys the database hands the push function, each for one call
create table if not exists ft_push_calls (
  key text primary key,
  made_at timestamptz not null default now(),
  used boolean not null default false
);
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

-- the devices the coach allowed alerts on. One whose sign-in has ended (a lost phone, once he has changed his password) gets none
create or replace function coach_devices() returns setof ft_push
language sql stable security definer set search_path = public as $$
  select p.* from ft_push p join auth.users u on u.id = p.user_id
  where u.email_confirmed_at is not null and exists (select 1 from trainers t where t.email = lower(coalesce(u.email, '')))
    and (p.session_id is null or exists (select 1 from auth.sessions s where s.id = p.session_id))
$$;
revoke execute on function coach_devices() from public, anon, authenticated;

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

-- what one alert says, read as it goes: null when it is no longer true (taken back, deleted, done meanwhile) or not wanted (its switch off,
-- the client paused). p_on: the coach's switches, on his Templates record; none kept, on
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

-- the push function, with a key the database has just handed it: what is due, in facts, and the coach's devices. Each key works once. A
-- client's skips (or moves) made in one go wait for the last of them, so they come as one alert
create or replace function push_take(p_key text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_key text; v_on jsonb; v_out jsonb := '[]'::jsonb; v_devs jsonb; v jsonb; a ft_alerts;
begin
  update ft_push_calls set used = true where key = p_key and not used and made_at > now() - interval '10 minutes' returning key into v_key;
  if v_key is null then raise exception 'not allowed'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('endpoint', endpoint, 'p256dh', p256dh, 'auth', auth)), '[]'::jsonb) into v_devs from coach_devices();
  select data -> 'alerts' into v_on from ft_clients where id = '00000000-0000-4000-8000-0000000000f1';
  for a in
    select * from ft_alerts f
      where f.sent_at is null and f.due <= now() and (f.taken_at is null or f.taken_at < now() - interval '2 minutes')
        and not (f.kind in ('skip', 'move') and exists (select 1 from ft_alerts g where g.kind = f.kind and g.client_id = f.client_id and g.sent_at is null and g.due > now() and g.tries = 0))
      order by f.made_at limit 40 for update skip locked
  loop
    v := null;
    if a.todo is not null then a.todo := a.todo || array(select d.endpoint from coach_devices() d where d.created_at > a.made_at and d.endpoint <> all (a.todo)); end if;   -- waiting for a device whose push service was down: one that allowed alerts since is owed it too (alerts turned off and on there, it has a new address)
    if a.tries < 5 and a.made_at > now() - interval '1 day' and jsonb_array_length(v_devs) > 0 then
      begin v := alert_facts(a, v_on); exception when others then v := null; raise warning 'alerts: one could not be read (%)', sqlstate; end;   -- a record in an odd shape costs its own alert, never the others
    end if;
    if v is null then delete from ft_alerts where tag = a.tag;          -- no longer true, not wanted, or tried long enough
    else
      update ft_alerts set taken = v_key, taken_at = now(), tries = tries + 1 where tag = a.tag;
      v_out := v_out || jsonb_build_array(v);
    end if;
  end loop;
  return jsonb_build_object('alerts', v_out, 'devices', v_devs);
end;
$$;
revoke execute on function push_take(text) from public, authenticated;
grant execute on function push_take(text) to anon;

-- how it went, from the call that took them: p_sent [{ event, again: [addresses a push service was too busy for] }], p_gone the addresses
-- the push services no longer know. Only what that very key took is touched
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
  if jsonb_typeof(p_gone) = 'array' then delete from ft_push where endpoint in (select jsonb_array_elements_text(p_gone)) and endpoint in (select endpoint from coach_devices()); end if;
end;
$$;
revoke execute on function push_done(text, jsonb, jsonb) from public, authenticated;
grant execute on function push_done(text, jsonb, jsonb) to anon;

-- once a minute: ask for what is due, and clear away what is old (an alert sent is remembered for two weeks, as is the number of a move told, one
-- never sent for a day, a key for an hour, the clock's own log for a week)
create or replace function alerts_sweep() returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from ft_push_calls where made_at < now() - interval '1 hour';
  delete from ft_alerts where made_at < now() - interval '14 days' or (sent_at is null and made_at < now() - interval '1 day');
  delete from ft_told where made_at < now() - interval '14 days';
  if extract(minute from now()) = 7 then
    begin delete from cron.job_run_details where end_time < now() - interval '7 days'; exception when others then raise warning 'alerts: the clock''s log not cleared (%)', sqlstate; end;
  end if;
  if exists (select 1 from ft_alerts where sent_at is null and due <= now() and (taken_at is null or taken_at < now() - interval '2 minutes')) then perform alerts_call(); end if;
end;
$$;
revoke execute on function alerts_sweep() from public, anon, authenticated;
select cron.schedule('fiala-alerts', '* * * * *', 'select public.alerts_sweep()');

select 'alerts.sql applied' as result, (select count(*) from coach_devices()) as devices;
