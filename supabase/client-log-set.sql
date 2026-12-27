-- Set-by-set logging for clients: weight AND reps per set, how many sets are done, and the row's done flag.
-- Run once in the Supabase SQL Editor. Safe to run more than once.

drop function if exists client_log_set(uuid, text, jsonb, jsonb, int, boolean);         -- the signatures without the unit and without the number: one function only, or the API cannot choose
drop function if exists client_log_set(uuid, text, jsonb, jsonb, int, boolean, text);
drop function if exists client_log_set(uuid, text, jsonb, jsonb, int, boolean, text, int);   -- an earlier shape of this one, which answered nothing; (v357) and the shape without p_age
drop function if exists client_log_set(uuid, text, jsonb, jsonb, int, boolean, text, int, int);   -- v395: the shape without p_edit_age
-- p_age (v357, auto-finish): how many seconds ago the set was completed, by the phone's own clock (a set logged with no signal uploads later); the server
-- counts back from its own time, so a phone clock set wrong never decides; null = now; 0 to 90 days.
create or replace function client_log_set(p_training uuid, p_row text, p_weights jsonb, p_reps jsonb, p_sets_done int, p_done boolean, p_unit text default null, p_seq int default null, p_age int default null, p_edit_age int default null)
returns int language plpgsql security definer set search_path = public as $$
declare
  v_rows jsonb;
  v_new jsonb := '[]'::jsonb;
  v_found boolean := false;
  v_stale boolean := false;
  v_held int := null;
  r jsonb;
  v_data jsonb;
  v_since timestamptz;
  v_old_sd int;
begin
  if my_email() = '' then raise exception 'not signed in'; end if;
  if p_training is null or p_row is null or p_weights is null or p_reps is null then raise exception 'missing argument'; end if;
  if jsonb_typeof(p_weights) <> 'array' or jsonb_array_length(p_weights) > 20 then raise exception 'bad weights'; end if;
  if jsonb_typeof(p_reps) <> 'array' or jsonb_array_length(p_reps) > 20 then raise exception 'bad reps'; end if;
  if exists (select 1 from jsonb_array_elements(p_weights) e
             where jsonb_typeof(e) not in ('string', 'number') or length(e #>> '{}') > 16) then
    raise exception 'bad weights';
  end if;
  if exists (select 1 from jsonb_array_elements(p_reps) e
             where jsonb_typeof(e) not in ('string', 'number') or length(e #>> '{}') > 16) then
    raise exception 'bad reps';
  end if;
  if p_sets_done is null or p_sets_done < 0 or p_sets_done > 20 then raise exception 'bad sets'; end if;
  if not exists (
    select 1 from ft_trainings t join ft_clients c on c.id = t.client_id
    where t.id = p_training and lower(coalesce(c.data ->> 'email', '')) = my_email()
  ) then raise exception 'not allowed'; end if;

  select data into v_data from ft_trainings where id = p_training for update;
  v_rows := coalesce(v_data -> 'rows', '[]'::jsonb);
  v_since := case when v_data ->> 'completedBy' = 'auto' and coalesce(v_data ->> 'autoAt', '') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T' then (v_data ->> 'autoAt')::timestamptz when coalesce(v_data ->> 'completedAt', '') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T' then (v_data ->> 'completedAt')::timestamptz end;   -- v395 (his pick, 26 Dec 2026, "2 also 7 days"): her fixes on a finished workout last 7 days from its finish (the app's own: from when it finished it), a day's slack for a change made offline
  if v_since is not null and coalesce(v_data ->> 'dayFrom', '') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T' and (v_data ->> 'dayFrom')::timestamptz < v_since then v_since := (v_data ->> 'dayFrom')::timestamptz; end if;   -- (check round 2, C12) from the finish as it was made: a day moved on restarts none of her 7 days
  if v_since is not null and v_since < now() - interval '8 days' then raise exception 'too late'; end if;
  for r in select * from jsonb_array_elements(v_rows) loop
    if r ->> 'id' = p_row then
      v_found := true;
      if jsonb_typeof(r -> 'logSeq') = 'number' then v_held := (r ->> 'logSeq')::int; end if;
      if p_seq is not null and coalesce(v_held, 0) > p_seq then v_stale := true; end if;   -- an older request landing late (it timed out on the phone and a newer one got through, or another device is ahead): the newer result stands, and the answer says which number it holds
      if not v_stale then
      v_old_sd := case when jsonb_typeof(r -> 'setsDone') = 'number' then (r ->> 'setsDone')::int else 0 end;
      if p_edit_age is not null and ((r -> 'weights') is distinct from p_weights or (r -> 'repsDone') is distinct from p_reps or v_old_sd <> p_sets_done) then r := jsonb_set(r, '{editedAt}', to_jsonb(now() - make_interval(secs => least(greatest(p_edit_age, 0), 7776000)))); end if;   -- v395: her last change after Resume workout (her phone sends its age, as p_age; check round 1, A3: the upload's time dated it wrongly offline), by the server's clock less that age: it dates the next finish
      r := jsonb_set(r, '{weights}', p_weights);
      r := jsonb_set(r, '{repsDone}', p_reps);
      if p_sets_done > coalesce(case when jsonb_typeof(r -> 'setsDone') = 'number' then (r ->> 'setsDone')::int end, 0) then r := jsonb_set(r, '{loggedAt}', to_jsonb(now() - make_interval(secs => least(greatest(coalesce(p_age, 0), 0), 7776000)))); end if;   -- v357 (auto-finish): when a set was completed, by the server's clock; 24 hours after a workout's last set, with one exercise or superset fully logged, the app finishes it, dated at that set
      r := jsonb_set(r, '{setsDone}', to_jsonb(p_sets_done));
      r := jsonb_set(r, '{done}', to_jsonb(coalesce(p_done, false)));
      if p_unit in ('lb', 'kg') then r := jsonb_set(r, '{unit}', to_jsonb(p_unit)); end if;   -- the unit the set was logged in: the coach's app reads it back as such
      if p_seq is not null then r := jsonb_set(r, '{logSeq}', to_jsonb(p_seq)); end if;    -- the number this result carries: the phone counts up from it
      end if;
    end if;
    v_new := v_new || jsonb_build_array(r);
  end loop;
  if not v_found then raise exception 'row not found'; end if;
  if v_stale then return v_held; end if;
  update ft_trainings set data = jsonb_set(data, '{rows}', v_new) where id = p_training;
  return p_seq;   -- applied: the number this result carries (null for an older app that sends none)
end;
$$;
revoke execute on function client_log_set(uuid, text, jsonb, jsonb, int, boolean, text, int, int, int) from public, anon;
grant execute on function client_log_set(uuid, text, jsonb, jsonb, int, boolean, text, int, int, int) to authenticated;

select 'client-log-set.sql applied' as result;
