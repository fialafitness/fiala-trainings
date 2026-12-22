-- A workout's time (v390, the owner's ask of 21 Dec 2026: "so I can also or the client can also schedule a time"): the client sets or
-- removes the time of one of her own workouts still to do. The time is a clock time with no day and no time zone ("17:30", 24-hour),
-- as the workout's date is a day with no time zone: the same on every device. The coach writes it in the workout's own save.
-- Run once in the Supabase SQL Editor. Safe to run more than once.

create or replace function client_set_time(p_training uuid, p_time text)
returns void language plpgsql security definer set search_path = public as $$
declare v text := nullif(btrim(coalesce(p_time, '')), ''); d jsonb;
begin
  if my_email() = '' then raise exception 'not signed in'; end if;
  if p_training is null then raise exception 'missing argument'; end if;
  if v is not null and v !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'bad time'; end if;
  select t.data into d from ft_trainings t join ft_clients c on c.id = t.client_id
    where t.id = p_training and lower(coalesce(c.data ->> 'email', '')) = my_email() for update of t;
  if d is null then raise exception 'not allowed'; end if;
  -- a workout finished or skipped since is written too: her time set with no signal, then her finish, reach the server finish first (the app
  -- offers no time once a workout is done, so this is only ever a time set before it)
  if v is null then update ft_trainings set data = data - 'time' where id = p_training;
  else update ft_trainings set data = jsonb_set(data, '{time}', to_jsonb(v)) where id = p_training; end if;
end;
$$;
revoke execute on function client_set_time(uuid, text) from public, anon;
grant execute on function client_set_time(uuid, text) to authenticated;

select 'client-time.sql applied' as result;
