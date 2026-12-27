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
-- p_resume (v395, the owner's add-set design, 26 Dec 2026): her Resume workout on a workout finished early. The finish it takes back is kept (wasDoneAt,
-- wasBy, wasZone) with the moment of the tap (resumedAt, p_age counted back as above) and no autoOff: the app finishes it again an hour after her last change
-- (or the tap), dated at that change, or puts the old finish back when nothing changed. Any finish since takes those marks away.
-- (v395 check round 2, C5) A finish of a resumed workout with nothing changed since the tap (no set logged, no number changed: loggedAt, editedAt) puts the
-- old finish back as it was, its maker (his has none), its zone and the app's own time (wasAutoAt), whatever the phone sends. (C12) A new finish or an Undo
-- ends a moved finish day's windows (dayFrom); Resume and the old finish put back keep them.
drop function if exists client_finish_training(uuid, boolean);
drop function if exists client_finish_training(uuid, boolean, timestamptz);
drop function if exists client_finish_training(uuid, boolean, timestamptz, text);   -- v357: the shape without p_auto and p_age (one function only, or the API cannot choose)
drop function if exists client_finish_training(uuid, boolean, timestamptz, text, boolean);
drop function if exists client_finish_training(uuid, boolean, timestamptz, text, boolean, int);   -- v395: the shape without p_resume
create or replace function client_finish_training(p_training uuid, p_finished boolean, p_at timestamptz default null, p_zone text default null, p_auto boolean default null, p_age int default null, p_resume boolean default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_at timestamptz := coalesce(least(p_at, now()), now());
  v_zone text := case when p_zone ~ '^[A-Za-z][A-Za-z0-9_+/-]{1,63}$' then p_zone end;
  v_auto boolean := coalesce(p_auto, false) and p_finished;
  v_resume boolean := coalesce(p_resume, false) and not coalesce(p_finished, true);
  v_data jsonb;
  v_back boolean := false;
begin
  if my_email() = '' then raise exception 'not signed in'; end if;
  if p_training is null or p_finished is null then raise exception 'missing argument'; end if;
  if not exists (
    select 1 from ft_trainings t join ft_clients c on c.id = t.client_id
    where t.id = p_training and lower(coalesce(c.data ->> 'email', '')) = my_email()
  ) then raise exception 'not allowed'; end if;
  select data into v_data from ft_trainings where id = p_training for update;
  if p_finished and coalesce(v_data ->> 'resumedAt', '') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T' and coalesce(v_data ->> 'wasDoneAt', '') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T' and v_data ->> 'completedAt' is null and v_data ->> 'skippedAt' is null then
    v_back := not exists (select 1 from jsonb_array_elements(case when jsonb_typeof(v_data -> 'rows') = 'array' then v_data -> 'rows' else '[]'::jsonb end) r
      where (coalesce(r ->> 'loggedAt', '') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T' and (r ->> 'loggedAt')::timestamptz > (v_data ->> 'resumedAt')::timestamptz)
         or (coalesce(r ->> 'editedAt', '') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T' and (r ->> 'editedAt')::timestamptz > (v_data ->> 'resumedAt')::timestamptz));
  end if;
  update ft_trainings
    set data = case when v_back then   -- v395 (check round 2, C5): nothing changed since Resume: the old finish back as it was
        (data - 'skippedAt' - 'skipReason' - 'completedZone' - 'completedBy' - 'autoAt' - 'resumedAt' - 'wasDoneAt' - 'wasBy' - 'wasZone' - 'wasAutoAt')
        || jsonb_build_object('completedAt', data -> 'wasDoneAt', 'missed', false)
        || (case when jsonb_typeof(data -> 'wasBy') = 'string' then jsonb_build_object('completedBy', data -> 'wasBy') else '{}'::jsonb end)
        || (case when jsonb_typeof(data -> 'wasZone') = 'object' then jsonb_build_object('completedZone', data -> 'wasZone') else '{}'::jsonb end)
        || (case when jsonb_typeof(data -> 'wasAutoAt') = 'string' then jsonb_build_object('autoAt', data -> 'wasAutoAt') else '{}'::jsonb end)
      when p_finished then
        (jsonb_set(jsonb_set(jsonb_set((data - 'skippedAt' - 'skipReason' - 'completedZone' - 'autoAt' - 'resumedAt' - 'wasDoneAt' - 'wasBy' - 'wasZone' - 'wasAutoAt' - 'dayFrom'), '{completedAt}', to_jsonb(v_at)), '{completedBy}', case when v_auto then '"auto"'::jsonb else '"client"'::jsonb end), '{missed}', 'false'::jsonb)
        || (case when v_zone is not null then jsonb_build_object('completedZone', jsonb_build_object('zone', v_zone, 'at', v_at)) when data -> 'completedZone' -> 'at' = to_jsonb(v_at) then jsonb_build_object('completedZone', data -> 'completedZone') else '{}'::jsonb end))
        || (case when v_auto then jsonb_build_object('autoAt', now()) else '{}'::jsonb end)
      when v_resume and data ->> 'completedAt' is not null then   -- v395: Resume workout: the finish kept for the next one, no autoOff
        (data - 'completedAt' - 'completedBy' - 'completedZone' - 'autoAt' - 'autoOff' - 'wasZone' - 'wasAutoAt')
        || jsonb_build_object('wasDoneAt', data -> 'completedAt', 'wasBy', coalesce(data -> 'completedBy', 'null'::jsonb), 'resumedAt', to_jsonb(now() - make_interval(secs => least(greatest(coalesce(p_age, 0), 0), 7776000))))
        || (case when data ? 'completedZone' then jsonb_build_object('wasZone', data -> 'completedZone') else '{}'::jsonb end)
        || (case when jsonb_typeof(data -> 'autoAt') = 'string' then jsonb_build_object('wasAutoAt', data -> 'autoAt') else '{}'::jsonb end)   -- (C5) the app's own time, put back with its finish
      when v_resume then data   -- nothing finished to resume (sent twice, or finished nowhere): no change
      else ((data - 'completedAt' - 'completedBy' - 'completedZone' - 'autoAt' - 'resumedAt' - 'wasDoneAt' - 'wasBy' - 'wasZone' - 'wasAutoAt' - 'dayFrom')
        || (case when data ->> 'completedAt' is not null or p_age is not null then jsonb_build_object('autoOff', case when p_age is not null then now() - make_interval(secs => least(greatest(p_age, 0), 7776000)) else v_at end) else '{}'::jsonb end))   -- (check rounds 2 and 3: an Undo whose finish never reached the server still holds; its own time, so sets logged before it with no signal stay before it)
      end   -- finished beats skipped and missed; completedBy: the coach's list can tell a client's own finish from one the coach logged, and (v357) from the app's own
    where id = p_training
      and not (v_auto and (data ->> 'completedAt' is not null or data ->> 'skippedAt' is not null));   -- v357: the app's own finish never lands on a workout finished or skipped meanwhile
end;
$$;
revoke execute on function client_finish_training(uuid, boolean, timestamptz, text, boolean, int, boolean) from public, anon;
grant execute on function client_finish_training(uuid, boolean, timestamptz, text, boolean, int, boolean) to authenticated;
select 'finish ready' as status;
