-- v338 (the owner's pick of 4 Dec 2026, "7 days from opening"): a client marks her first play of a video her coach sent her on an exercise
-- (one of rows[].answers with a video). Its 7 days start then: both apps' sweeps read rows[].played ({ <answer or post id>: when }); a video
-- nobody plays goes 30 days after it was sent. The coach's plays of her videos go on the row with his own saves. The first play stays: a second
-- call changes nothing and answers the time stored. It also raises a client's folder room to 240 files (video_room). Run after client-videos.sql. Safe to run again. Result line: "client-video-played.sql applied".
drop function if exists client_video_played(uuid, text, text);
create or replace function client_video_played(p_training uuid, p_row text, p_id text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_rows jsonb;
  v_new jsonb := '[]'::jsonb;
  v_found boolean := false;
  v_out text;
  r jsonb;
begin
  if my_email() = '' then raise exception 'not signed in'; end if;
  if p_training is null or p_row is null or p_id is null then raise exception 'missing argument'; end if;
  if p_id !~ '^[A-Za-z0-9-]{10,40}$' then raise exception 'bad id'; end if;
  if not exists (
    select 1 from ft_trainings t join ft_clients c on c.id = t.client_id
    where t.id = p_training and lower(coalesce(c.data ->> 'email', '')) = my_email()
  ) then raise exception 'not allowed'; end if;

  select coalesce(data -> 'rows', '[]'::jsonb) into v_rows from ft_trainings where id = p_training for update;
  if jsonb_typeof(v_rows) <> 'array' then raise exception 'row not found'; end if;
  for r in select * from jsonb_array_elements(v_rows) loop
    if jsonb_typeof(r) = 'object' and r ->> 'id' = p_row and not v_found then
      v_found := true;
      if not exists (
        select 1 from jsonb_array_elements(case when jsonb_typeof(r -> 'answers') = 'array' then r -> 'answers' else '[]'::jsonb end) a
        where jsonb_typeof(a) = 'object' and a ->> 'id' = p_id and jsonb_typeof(a -> 'video') = 'object'
      ) then raise exception 'no such video'; end if;   -- only a video her coach sent her: her own never starts its clock by her play
      if jsonb_typeof(r -> 'played') is distinct from 'object' then r := jsonb_set(r, '{played}', '{}'::jsonb); end if;
      v_out := r -> 'played' ->> p_id;
      if v_out is null then                                             -- the first play (a second one, or a resend after a lost answer, changes nothing)
        v_out := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
        r := jsonb_set(r, '{played}', (r -> 'played') || jsonb_build_object(p_id, v_out));
      end if;
    end if;
    v_new := v_new || jsonb_build_array(r);
  end loop;
  if not v_found then raise exception 'row not found'; end if;
  update ft_trainings set data = jsonb_set(data, '{rows}', v_new) where id = p_training;
  return v_out;
end;
$$;
revoke execute on function client_video_played(uuid, text, text) from public, anon;
grant execute on function client_video_played(uuid, text, text) to authenticated;

-- v338 (the owner's pick of 4 Dec 2026): room in a client's folder raised from 60 to 240 files, as unplayed videos can now stay 30 days
-- (the same function as in client-videos.sql, which says 240 too: either file run last leaves 240)
create or replace function video_room(p_name text)
returns boolean language sql stable security definer set search_path = public as $$
  select (select count(*) from storage.objects o
          where o.bucket_id = 'videos' and split_part(o.name, '/', 1) = split_part(p_name, '/', 1)) < 240
     and not exists (select 1 from ft_clients c where c.id::text = split_part(p_name, '/', 1) and coalesce(c.data ->> 'paused', '') = 'true');   -- a paused client sends nothing new
$$;
revoke execute on function video_room(text) from public, anon;
grant execute on function video_room(text) to authenticated;

select 'client-video-played.sql applied';
