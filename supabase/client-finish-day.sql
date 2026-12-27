-- Fiala Trainings — v395 (the owner's ask of 24 Dec 2026, revived 26 Dec: "on workouts that have not been in person, for 7 days I want me and the client to be
-- able to change the date of when the workout was actually finished"; his answers: day only, the time stays; the last 7 days counted from today; never a future
-- day): a client changes the day one of her own finished workouts was finished. Paste into Supabase SQL Editor → Run. Safe to re-run.
-- The day is read where it was finished (its completedZone; Los Angeles when it has none): the finish's own day and the new one must both be within the last
-- 7 days there, never later than today. The clock time stays; the workout's date follows; dayPicked marks a day picked by hand (a finish after Resume keeps
-- it), dayMovedAt and dayMovedBy make it news for the coach. A finished workout In person, a skipped one or another client's is refused (P0001).
-- Check round 2: the day is read on the clock her phone read it on (C2: its completedZone when stamped with this finish's time, else p_zone, the phone's
-- own, else Los Angeles), the finish is never moved to a moment still to come (C3: today keeps its clock time once it has passed), and the 7 days count
-- from the finish as it was made (C12: dayFrom, kept through later moves; a new finish ends it), so a day moved on restarts none of her windows.
drop function if exists client_set_finish_day(uuid, date);
drop function if exists client_set_finish_day(uuid, date, text);
create or replace function client_set_finish_day(p_training uuid, p_day date, p_zone text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_data jsonb;
  v_zone text;
  v_at timestamptz;
  v_today date;
  v_was date;
  v_new timestamptz;
  v_from timestamptz;
begin
  if my_email() = '' then raise exception 'not signed in'; end if;
  if p_training is null or p_day is null then raise exception 'missing argument'; end if;
  if not exists (
    select 1 from ft_trainings t join ft_clients c on c.id = t.client_id
    where t.id = p_training and lower(coalesce(c.data ->> 'email', '')) = my_email()
  ) then raise exception 'not allowed'; end if;
  select data into v_data from ft_trainings where id = p_training for update;
  if coalesce(v_data ->> 'completedAt', '') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T' or v_data ->> 'skippedAt' is not null then raise exception 'not finished'; end if;
  if coalesce(v_data ->> 'inPerson', '') = 'true' then raise exception 'in person'; end if;
  v_at := (v_data ->> 'completedAt')::timestamptz;
  v_zone := case when v_data -> 'completedZone' ->> 'at' = v_data ->> 'completedAt' or (coalesce(v_data -> 'completedZone' ->> 'at', '') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T' and (v_data -> 'completedZone' ->> 'at')::timestamptz = v_at) then v_data -> 'completedZone' ->> 'zone' end;   -- a stamp of this very finish
  if v_zone is null or not exists (select 1 from pg_timezone_names where name = v_zone) then v_zone := p_zone; end if;
  if v_zone is null or not exists (select 1 from pg_timezone_names where name = v_zone) then v_zone := 'America/Los_Angeles'; end if;
  v_from := v_at;
  if coalesce(v_data ->> 'dayFrom', '') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T' and (v_data ->> 'dayFrom')::timestamptz < v_at then v_from := (v_data ->> 'dayFrom')::timestamptz; end if;
  v_today := (now() at time zone v_zone)::date;
  v_was := (v_from at time zone v_zone)::date;
  if v_was < v_today - 6 or p_day < v_today - 6 or p_day > v_today then raise exception 'too late'; end if;
  v_new := least((p_day + (v_at at time zone v_zone)::time) at time zone v_zone, now());
  update ft_trainings
    set data = v_data || jsonb_build_object('completedAt', to_jsonb(v_new), 'date', to_jsonb(p_day::text), 'dayPicked', true, 'dayMovedAt', to_jsonb(now()), 'dayMovedBy', 'client', 'dayFrom', to_jsonb(v_from), 'completedZone', jsonb_build_object('zone', v_zone, 'at', to_jsonb(v_new)))
    where id = p_training;
end;
$$;
revoke execute on function client_set_finish_day(uuid, date, text) from public, anon;
grant execute on function client_set_finish_day(uuid, date, text) to authenticated;
select 'client-finish-day.sql applied' as status;
