-- ============================================================
-- Fiala Trainings — a client's own goals (v335)
-- Paste into Supabase: SQL Editor → New query → Run. Safe to run more than once.
-- The owner's picks (2 Dec 2026): goals are shared; the client sees them and can change them, from Settings (Goals)
-- or their Progress, one field per call:
--   goalWeek   workouts a week, a whole number from 1 to 7
--   goals      the goals in the client's own words: text, 500 characters at most
-- A null value takes the field away (Not set). The coach changes the same fields on the client's card or in Coaching.
-- Goals are no health detail: no agreement is needed (client-consent.sql), and a paused client can still change them.
-- Needs cloud.sql and client-access.sql (my_email) to have been run before, as they were.
-- ============================================================

create or replace function client_set_goal(p_client uuid, p_key text, p_value jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_data jsonb;
  v_val jsonb := case when p_value is null or jsonb_typeof(p_value) = 'null' then null else p_value end;
begin
  if my_email() = '' then raise exception 'not signed in'; end if;
  if p_client is null or p_key is null then raise exception 'missing argument'; end if;

  -- what each field may hold (the app keeps to the same limits)
  if p_key = 'goalWeek' then
    if v_val is not null and not (
      jsonb_typeof(v_val) = 'number'
      and (v_val #>> '{}')::numeric = floor((v_val #>> '{}')::numeric)
      and (v_val #>> '{}')::numeric between 1 and 7
    ) then raise exception 'bad goal'; end if;
  elsif p_key = 'goals' then
    if v_val is not null and not (jsonb_typeof(v_val) = 'string' and length(v_val #>> '{}') <= 500) then raise exception 'bad text'; end if;
  else
    raise exception 'bad key';
  end if;

  -- the caller's own record only
  select c.data into v_data from ft_clients c
    where c.id = p_client and lower(coalesce(c.data ->> 'email', '')) = my_email()
    for update;
  if not found then raise exception 'not allowed'; end if;
  v_data := coalesce(v_data, '{}'::jsonb);

  -- write the whole value of the one field, so a resend is harmless
  if v_val is null then
    v_data := v_data - p_key;
  else
    v_data := jsonb_set(v_data, array[p_key], v_val);
  end if;

  update ft_clients set data = v_data where id = p_client;
end;
$$;
revoke execute on function client_set_goal(uuid, text, jsonb) from public, anon;
grant execute on function client_set_goal(uuid, text, jsonb) to authenticated;

select 'client-goals.sql applied' as result;
