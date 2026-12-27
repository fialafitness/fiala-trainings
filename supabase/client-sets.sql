-- Fiala Trainings — v395 (the owner's add-set design, 26 Dec 2026): a client adds sets of her own to an exercise of her workout (the round + beside her last
-- planned set, its glass card's +) or takes hers away again (its −, or a swipe on a finished card). Paste into Supabase SQL Editor → Run. Safe to re-run.
-- p_sets: the exercise's sets now, 1 to 20; p_extra: how many of them she added. His planned sets are the rest and never change here (sets − extra must stay
-- what it was: a refusal, P0001, otherwise). Numbers logged past the new count go (her phone asked her first); the log itself travels through client_log_set,
-- sent right after this. The app calls it once with no arguments to learn whether it is installed ('missing argument' says it is).
drop function if exists client_row_sets(uuid, text, int, int);
create or replace function client_row_sets(p_training uuid, p_row text, p_sets int, p_extra int)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_rows jsonb;
  v_new jsonb := '[]'::jsonb;
  v_found boolean := false;
  r jsonb;
  v_sets int;
  v_extra int;
  v_sd int;
  v_done boolean;
  v_data jsonb;
  v_since timestamptz;
begin
  if my_email() = '' then raise exception 'not signed in'; end if;
  if p_training is null or p_row is null or p_sets is null or p_extra is null then raise exception 'missing argument'; end if;
  if p_sets < 1 or p_sets > 20 or p_extra < 0 or p_extra >= p_sets then raise exception 'bad sets'; end if;
  if not exists (
    select 1 from ft_trainings t join ft_clients c on c.id = t.client_id
    where t.id = p_training and lower(coalesce(c.data ->> 'email', '')) = my_email()
  ) then raise exception 'not allowed'; end if;

  select data into v_data from ft_trainings where id = p_training for update;
  v_rows := coalesce(v_data -> 'rows', '[]'::jsonb);
  v_since := case when v_data ->> 'completedBy' = 'auto' and coalesce(v_data ->> 'autoAt', '') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T' then (v_data ->> 'autoAt')::timestamptz when coalesce(v_data ->> 'completedAt', '') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T' then (v_data ->> 'completedAt')::timestamptz end;   -- on a finished workout her 7 days to take an extra set away (as client_log_set's, a day's slack)
  if v_since is not null and coalesce(v_data ->> 'dayFrom', '') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T' and (v_data ->> 'dayFrom')::timestamptz < v_since then v_since := (v_data ->> 'dayFrom')::timestamptz; end if;   -- (check round 2, C12) from the finish as it was made: a day moved on restarts none of her 7 days
  if v_since is not null and v_since < now() - interval '8 days' then raise exception 'too late'; end if;
  for r in select * from jsonb_array_elements(v_rows) loop
    if r ->> 'id' = p_row then
      v_found := true;
      v_sets := case when coalesce(r ->> 'sets', '') ~ '^[0-9]{1,2}$' then greatest(1, least(20, (r ->> 'sets')::int)) else 4 end;   -- as the app reads it (model.js setsOf: 4 when there is none)
      v_extra := case when coalesce(r ->> 'extra', '') ~ '^[0-9]{1,2}$' then least((r ->> 'extra')::int, v_sets - 1) else 0 end;
      if p_sets - p_extra <> v_sets - v_extra then raise exception 'not allowed'; end if;   -- his planned sets stay his
      v_sd := case when jsonb_typeof(r -> 'setsDone') = 'number' then (r ->> 'setsDone')::int else null end;
      v_done := coalesce((r ->> 'done') = 'true', false);
      r := jsonb_set(r, '{sets}', to_jsonb(p_sets));
      r := case when p_extra > 0 then jsonb_set(r, '{extra}', to_jsonb(p_extra)) else r - 'extra' end;
      if jsonb_typeof(r -> 'weights') = 'array' and jsonb_array_length(r -> 'weights') > p_sets then
        r := jsonb_set(r, '{weights}', (select coalesce(jsonb_agg(e order by i), '[]'::jsonb) from jsonb_array_elements(r -> 'weights') with ordinality as x(e, i) where i <= p_sets));
      end if;
      if jsonb_typeof(r -> 'repsDone') = 'array' and jsonb_array_length(r -> 'repsDone') > p_sets then
        r := jsonb_set(r, '{repsDone}', (select coalesce(jsonb_agg(e order by i), '[]'::jsonb) from jsonb_array_elements(r -> 'repsDone') with ordinality as x(e, i) where i <= p_sets));
      end if;
      if v_sd is not null and v_sd > p_sets then r := jsonb_set(r, '{setsDone}', to_jsonb(p_sets)); v_sd := p_sets; end if;
      if p_sets > v_sets and v_done and coalesce(v_sd, 0) >= v_sets then r := jsonb_set(r - 'earlyReason', '{done}', 'false'::jsonb); end if;   -- given more after all of its sets: open again (the app's setsTo)
      if v_sd is not null and v_sd >= p_sets then r := jsonb_set(r, '{done}', 'true'::jsonb); end if;   -- its sets done reach the new count: done
    end if;
    v_new := v_new || jsonb_build_array(r);
  end loop;
  if not v_found then raise exception 'row not found'; end if;
  update ft_trainings set data = jsonb_set(data, '{rows}', v_new) where id = p_training;
end;
$$;
revoke execute on function client_row_sets(uuid, text, int, int) from public, anon;
grant execute on function client_row_sets(uuid, text, int, int) to authenticated;
select 'client-sets.sql applied' as status;
