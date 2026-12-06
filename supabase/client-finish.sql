-- Fiala Trainings — clients can finish (and un-finish) their own workout. Paste into Supabase SQL Editor → Run. Safe to re-run.
-- p_at: when the phone says it was finished (a workout done offline on Monday and uploaded on Wednesday is Monday's); null = now; never later than now (a phone clock set ahead).
-- p_zone (v315): the phone's time zone when it was finished ("Europe/Paris"). It is kept as completedZone = { zone, at }, stamped with the very time written
-- as completedAt, so every device files the workout under the day it was where it was done (a Tuesday workout done at 8 am in Paris stays Tuesday's in
-- Los Angeles), and a stamp left from another finish is never read. Anything that is not shaped as a time zone's name is left out.
-- p_auto (v357, the owner's ask of 6 Dec 2026): the app's own finish, 24 hours after the last set of a workout with one exercise or superset fully logged,
-- dated at that set (p_at): completedBy 'auto' and autoAt, when it was finished (her Undo counts its 24 hours from it). It finishes only a workout still
-- open (not finished or skipped meanwhile). An Undo of a finish (the app's own or hers) leaves autoOff, its own time: p_age, how many seconds ago it was
-- tapped by the phone's clock, counted back from the server's (0 to 90 days; null, an older app: now); kept too when the finish it takes back never
-- reached the server (no signal), which only a v357 app's Undo says by sending its age. The app finishes it again only after a set logged since.
drop function if exists client_finish_training(uuid, boolean);
drop function if exists client_finish_training(uuid, boolean, timestamptz);
drop function if exists client_finish_training(uuid, boolean, timestamptz, text);   -- v357: the shape without p_auto and p_age (one function only, or the API cannot choose)
drop function if exists client_finish_training(uuid, boolean, timestamptz, text, boolean);
create or replace function client_finish_training(p_training uuid, p_finished boolean, p_at timestamptz default null, p_zone text default null, p_auto boolean default null, p_age int default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_at timestamptz := coalesce(least(p_at, now()), now());
  v_zone text := case when p_zone ~ '^[A-Za-z][A-Za-z0-9_+/-]{1,63}$' then p_zone end;
  v_auto boolean := coalesce(p_auto, false) and p_finished;
begin
  if my_email() = '' then raise exception 'not signed in'; end if;
  if p_training is null or p_finished is null then raise exception 'missing argument'; end if;
  if not exists (
    select 1 from ft_trainings t join ft_clients c on c.id = t.client_id
    where t.id = p_training and lower(coalesce(c.data ->> 'email', '')) = my_email()
  ) then raise exception 'not allowed'; end if;
  update ft_trainings
    set data = case when p_finished then
        jsonb_set(jsonb_set(jsonb_set((data - 'skippedAt' - 'skipReason' - 'completedZone' - 'autoAt'), '{completedAt}', to_jsonb(v_at)), '{completedBy}', case when v_auto then '"auto"'::jsonb else '"client"'::jsonb end), '{missed}', 'false'::jsonb)
        || (case when v_zone is not null then jsonb_build_object('completedZone', jsonb_build_object('zone', v_zone, 'at', v_at)) when data -> 'completedZone' -> 'at' = to_jsonb(v_at) then jsonb_build_object('completedZone', data -> 'completedZone') else '{}'::jsonb end)
        || (case when v_auto then jsonb_build_object('autoAt', now()) else '{}'::jsonb end)
      else (data - 'completedAt' - 'completedBy' - 'completedZone' - 'autoAt')
        || (case when data ->> 'completedAt' is not null or p_age is not null then jsonb_build_object('autoOff', case when p_age is not null then now() - make_interval(secs => least(greatest(p_age, 0), 7776000)) else v_at end) else '{}'::jsonb end)   -- (check rounds 2 and 3: an Undo whose finish never reached the server still holds; its own time, so sets logged before it with no signal stay before it)
      end   -- finished beats skipped and missed; completedBy: the coach's list can tell a client's own finish from one the coach logged, and (v357) from the app's own
    where id = p_training
      and not (v_auto and (data ->> 'completedAt' is not null or data ->> 'skippedAt' is not null));   -- v357: the app's own finish never lands on a workout finished or skipped meanwhile
end;
$$;
revoke execute on function client_finish_training(uuid, boolean, timestamptz, text, boolean, int) from public, anon;
grant execute on function client_finish_training(uuid, boolean, timestamptz, text, boolean, int) to authenticated;
select 'finish ready' as status;
