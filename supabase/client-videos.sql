-- ============================================================
-- Fiala Trainings — a client's notes and form videos on an exercise ("Note or video" on the card)
-- Paste into Supabase: SQL Editor → New query → Run. Safe to run more than once.
-- Needs cloud.sql (is_trainer), client-access.sql (my_email) and client-photos.sql (photo_is_mine) to have been run before, as they were.
--
-- What it adds:
--   * the private "videos" folder (bucket) in Supabase Storage: a client's own folder "<her client id>/…" holds what she sent,
--     each video (.mp4, or .webm from a phone that can't make mp4) with a small picture of it (.jpg); 50 MB at most a file
--     (the app sends about 2 Mbit/s at 720 lines: a 2-minute video is about 32 MB);
--   * who may touch what in it: the coach every file; a client only the files in her own folder, named the way the app names them;
--   * client_row_post: a client adds one note or video (words, a video, or both) to an exercise of her own workout;
--     the server stamps when, so it can't be dated back; sending the same post again changes nothing;
--   * client_row_post_del: a client deletes one of her own; it can't come back (a late copy of the same post is refused).
--   * v351: Record your gym (the owner's ask, 5 Dec 2026: "for when clients travel or maybe when I have a new client so they can send me what
--     they have available"): each client has one workout of its own for it, shown in no workout list, "Gym & equipment" (kind "gym", one row "gym"), whose id is
--     ft_gym_id(<client id>); a client's first gym note or video makes it (client_row_post), and it holds up to 300 of them (an exercise, 20).
-- The posts ride on the exercise row (rows[].posts); the coach's app only reads them.
-- The apps remove a video's files 7 days after it was first played by the person it was sent to, or 30 days after it was sent if nobody
-- played it (v338: client-video-played.sql; the client's app and the coach's app, whichever is opened first).
-- ============================================================

-- the folder: private, videos and their pictures only
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('videos', 'videos', false, 52428800, array['video/mp4', 'video/webm', 'image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- room in a client's folder: up to 240 files (a video and its picture make two; v338: 240, as videos can stay 30 days unplayed)
create or replace function video_room(p_name text)
returns boolean language sql stable security definer set search_path = public as $$
  select (select count(*) from storage.objects o
          where o.bucket_id = 'videos' and split_part(o.name, '/', 1) = split_part(p_name, '/', 1)) < 240
     and not exists (select 1 from ft_clients c where c.id::text = split_part(p_name, '/', 1) and coalesce(c.data ->> 'paused', '') = 'true');   -- a paused client sends nothing new
$$;
revoke execute on function video_room(text) from public, anon;
grant execute on function video_room(text) to authenticated;

-- the coach: every file; a client: her own folder only (photo_is_mine reads the first part of the name, her client id)
drop policy if exists videos_trainer on storage.objects;
create policy videos_trainer on storage.objects for all to authenticated
  using (bucket_id = 'videos' and public.is_trainer())
  with check (bucket_id = 'videos' and public.is_trainer());
drop policy if exists videos_client_read on storage.objects;
create policy videos_client_read on storage.objects for select to authenticated
  using (bucket_id = 'videos' and public.photo_is_mine(name));
drop policy if exists videos_client_add on storage.objects;
create policy videos_client_add on storage.objects for insert to authenticated
  with check (bucket_id = 'videos' and public.photo_is_mine(name)
              and name ~ '^[0-9a-f-]{36}/[a-z0-9]{10,32}\.(mp4|webm|jpg)$' and public.video_room(name));
drop policy if exists videos_client_remove on storage.objects;
create policy videos_client_remove on storage.objects for delete to authenticated
  using (bucket_id = 'videos' and public.photo_is_mine(name));

-- v351: the id of a client's gym workout: "67796d00" ("gym") over the first eight digits of the client's id (the app reckons it the same way)
create or replace function ft_gym_id(p_client uuid)
returns uuid language sql immutable set search_path = public as $$
  select ('67796d00' || substr(p_client::text, 9))::uuid
$$;
revoke execute on function ft_gym_id(uuid) from public, anon;
grant execute on function ft_gym_id(uuid) to authenticated;

-- a client adds one post to an exercise of her own workout
--   p_post: { "id": "a1b2c3d4e5", "text": "…" (500 characters at most), "video": { "secs": 9.4, "w": 406, "h": 720, "type": "mp4" } }
--   (v351: a picture is a "video" of type "jpg" with "secs": 0, one file "<her client id>/<id>.jpg")
--   words, a video, or both; at most 20 posts on one exercise (300 on her gym's). Answers the post as stored (with the server's "at").
--   v351: on her gym workout (ft_gym_id, row "gym") the first one makes that workout, unless she is paused.
drop function if exists client_row_post(uuid, text, jsonb);
create or replace function client_row_post(p_training uuid, p_row text, p_post jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_rows jsonb;
  v_new jsonb := '[]'::jsonb;
  v_found boolean := false;
  v_out jsonb;
  v_id text;
  v_text text;
  v_video jsonb;
  v_paused boolean;
  v_client uuid;
  v_gym boolean;
  v_cap int;
  r jsonb;
begin
  if my_email() = '' then raise exception 'not signed in'; end if;
  if p_training is null or p_row is null or p_post is null or jsonb_typeof(p_post) <> 'object' then raise exception 'missing argument'; end if;
  v_id := p_post ->> 'id';
  if v_id is null or v_id !~ '^[a-z0-9]{10,32}$' then raise exception 'bad id'; end if;
  if p_post ? 'text' and jsonb_typeof(p_post -> 'text') not in ('string', 'null') then raise exception 'bad text'; end if;
  v_text := nullif(btrim(coalesce(p_post ->> 'text', '')), '');
  if v_text is not null and char_length(v_text) > 500 then raise exception 'note too long'; end if;
  v_video := p_post -> 'video';
  if v_video is not null and jsonb_typeof(v_video) = 'null' then v_video := null; end if;
  if v_video is not null then
    if jsonb_typeof(v_video) <> 'object'
       or jsonb_typeof(v_video -> 'secs') is distinct from 'number' or jsonb_typeof(v_video -> 'w') is distinct from 'number' or jsonb_typeof(v_video -> 'h') is distinct from 'number'
       or coalesce(v_video ->> 'type', '') not in ('mp4', 'webm', 'jpg')
    then raise exception 'bad video'; end if;   -- the kinds first, the numbers after (no cast of a word); v351: 'jpg' is a picture
    if ((v_video ->> 'type') = 'jpg' and (v_video ->> 'secs')::numeric <> 0)
       or ((v_video ->> 'type') <> 'jpg' and ((v_video ->> 'secs')::numeric <= 0 or (v_video ->> 'secs')::numeric > 125))
       or (v_video ->> 'w')::numeric not between 1 and 4096 or (v_video ->> 'h')::numeric not between 1 and 4096
    then raise exception 'bad video'; end if;
    v_video := jsonb_build_object('secs', round((v_video ->> 'secs')::numeric, 1), 'w', round((v_video ->> 'w')::numeric), 'h', round((v_video ->> 'h')::numeric), 'type', v_video ->> 'type');
  end if;
  if v_text is null and v_video is null then raise exception 'empty post'; end if;
  if p_row = 'gym' and not exists (select 1 from ft_trainings where id = p_training) then   -- v351: her first gym note or video makes her gym workout
    select c.id, coalesce(c.data ->> 'paused', '') = 'true' into v_client, v_paused
      from ft_clients c where lower(coalesce(c.data ->> 'email', '')) = my_email() limit 1;
    if v_client is not null and p_training = ft_gym_id(v_client) then
      if v_paused then raise exception 'paused'; end if;
      insert into ft_trainings (id, client_id, data)
      values (p_training, v_client, jsonb_build_object('id', p_training, 'clientId', v_client, 'kind', 'gym', 'title', 'Gym & equipment', 'date', '',
              'createdAt', to_jsonb(now()), 'rows', jsonb_build_array(jsonb_build_object('id', 'gym', 'label', '', 'name', 'Gym & equipment', 'sets', 0))))
      on conflict (id) do nothing;
    end if;
  end if;
  if not exists (
    select 1 from ft_trainings t join ft_clients c on c.id = t.client_id
    where t.id = p_training and lower(coalesce(c.data ->> 'email', '')) = my_email()
  ) then raise exception 'not allowed'; end if;
  select exists (
    select 1 from ft_trainings t join ft_clients c on c.id = t.client_id
    where t.id = p_training and coalesce(c.data ->> 'paused', '') = 'true'
  ) into v_paused;   -- a paused client sends nothing new (her own Delete still goes); a post already here is answered as stored (a resend after a lost answer)

  select coalesce(data -> 'rows', '[]'::jsonb), coalesce(data ->> 'kind', '') = 'gym' into v_rows, v_gym from ft_trainings where id = p_training for update;
  v_cap := 20; if v_gym then v_cap := 300; end if;   -- v351: her gym holds 300
  if jsonb_typeof(v_rows) <> 'array' then raise exception 'row not found'; end if;
  for r in select * from jsonb_array_elements(v_rows) loop
    if jsonb_typeof(r) = 'object' and r ->> 'id' = p_row and not v_found then
      v_found := true;
      if jsonb_typeof(r -> 'posts') is distinct from 'array' then r := jsonb_set(r, '{posts}', '[]'::jsonb); end if;
      if jsonb_typeof(r -> 'postsGone') is distinct from 'array' then r := r - 'postsGone'; end if;
      select p into v_out from jsonb_array_elements(r -> 'posts') p where p ->> 'id' = v_id limit 1;
      if v_out is null then                                             -- new here (a resend of one already here changes nothing)
        if v_paused then raise exception 'paused'; end if;
        if coalesce(r -> 'postsGone', '[]'::jsonb) ? v_id then raise exception 'post deleted'; end if;   -- deleted since: a late copy never brings it back
        if jsonb_array_length(r -> 'posts') >= v_cap then raise exception 'too many posts'; end if;
        v_out := jsonb_build_object('id', v_id, 'at', to_jsonb(now()), 'by', 'client');
        if v_text is not null then v_out := v_out || jsonb_build_object('text', v_text); end if;
        if v_video is not null then v_out := v_out || jsonb_build_object('video', v_video); end if;
        r := jsonb_set(r, '{posts}', (r -> 'posts') || jsonb_build_array(v_out));
      end if;
    end if;
    v_new := v_new || jsonb_build_array(r);
  end loop;
  if not v_found then raise exception 'row not found'; end if;
  update ft_trainings set data = jsonb_set(data, '{rows}', v_new) where id = p_training;
  return v_out;
end;
$$;
revoke execute on function client_row_post(uuid, text, jsonb) from public, anon;
grant execute on function client_row_post(uuid, text, jsonb) to authenticated;

-- a client deletes one of her own posts (words and video); its id is kept (postsGone, the last 100) so a late copy can't bring it back
drop function if exists client_row_post_del(uuid, text, text);
create or replace function client_row_post_del(p_training uuid, p_row text, p_id text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_rows jsonb;
  v_new jsonb := '[]'::jsonb;
  v_found boolean := false;
  v_gone jsonb;
  v_kid text;
  v_notes jsonb;
  r jsonb;
begin
  if my_email() = '' then raise exception 'not signed in'; end if;
  if p_training is null or p_row is null or p_id is null then raise exception 'missing argument'; end if;
  if p_id !~ '^[a-z0-9]{10,32}$' then raise exception 'bad id'; end if;
  if not exists (select 1 from ft_trainings where id = p_training) then   -- the coach deleted the workout: the words he kept of it ("post/<workout>/<exercise>/<post>" in her record's notes.kept) go instead
    if char_length(p_row) > 64 then raise exception 'bad row'; end if;   -- check round 5 (R5-1): the row's id is kept below (keptGone), so only an id the app makes (36 characters) is taken: a made-up call can't grow her record
    v_kid := 'post/' || p_training::text || '/' || p_row || '/' || p_id;   -- check round 4 (R4-1): and its id stays in notes.keptGone (the last 100), so a copy of his that still holds the words (his save of them not landed yet, or landed with its answer lost) never writes them back
    select c.data -> 'notes' into v_notes from ft_clients c where lower(coalesce(c.data ->> 'email', '')) = my_email() for update;
    if found and (v_notes is null or jsonb_typeof(v_notes) in ('object', 'null')) then   -- (notes in an old shape, a list or the single note, hold no kept words)
      v_notes := case when jsonb_typeof(v_notes) = 'object' then v_notes else '{}'::jsonb end;
      if jsonb_typeof(v_notes -> 'kept') = 'array' then
        v_notes := jsonb_set(v_notes, '{kept}', coalesce((select jsonb_agg(k order by n) from jsonb_array_elements(v_notes -> 'kept') with ordinality as x(k, n) where k ->> 'id' is distinct from v_kid), '[]'::jsonb));
      end if;
      v_gone := (case when jsonb_typeof(v_notes -> 'keptGone') = 'array' then (v_notes -> 'keptGone') - v_kid else '[]'::jsonb end) || jsonb_build_array(v_kid);
      if jsonb_array_length(v_gone) > 100 then v_gone := (select coalesce(jsonb_agg(g order by n), '[]'::jsonb) from jsonb_array_elements(v_gone) with ordinality as x(g, n) where n > jsonb_array_length(v_gone) - 100); end if;
      update ft_clients c set data = jsonb_set(c.data, '{notes}', jsonb_set(v_notes, '{keptGone}', v_gone)) where lower(coalesce(c.data ->> 'email', '')) = my_email();
    end if;
    return;
  end if;
  if not exists (
    select 1 from ft_trainings t join ft_clients c on c.id = t.client_id
    where t.id = p_training and lower(coalesce(c.data ->> 'email', '')) = my_email()
  ) then raise exception 'not allowed'; end if;

  select coalesce(data -> 'rows', '[]'::jsonb) into v_rows from ft_trainings where id = p_training for update;
  if jsonb_typeof(v_rows) <> 'array' then raise exception 'row not found'; end if;
  for r in select * from jsonb_array_elements(v_rows) loop
    if jsonb_typeof(r) = 'object' and r ->> 'id' = p_row and not v_found then
      v_found := true;
      v_gone := case when jsonb_typeof(r -> 'postsGone') = 'array' then r -> 'postsGone' else '[]'::jsonb end;
      if not v_gone ? p_id then
        v_gone := v_gone || jsonb_build_array(p_id);
        if jsonb_array_length(v_gone) > 100 then v_gone := (select coalesce(jsonb_agg(g order by n), '[]'::jsonb) from jsonb_array_elements(v_gone) with ordinality as x(g, n) where n > jsonb_array_length(v_gone) - 100); end if;
      end if;
      r := jsonb_set(r, '{postsGone}', v_gone);
      if jsonb_typeof(r -> 'posts') = 'array' then
        r := jsonb_set(r, '{posts}', (select coalesce(jsonb_agg(p order by n), '[]'::jsonb) from jsonb_array_elements(r -> 'posts') with ordinality as x(p, n) where p ->> 'id' is distinct from p_id));
      end if;
    end if;
    v_new := v_new || jsonb_build_array(r);
  end loop;
  if not v_found then raise exception 'row not found'; end if;
  update ft_trainings set data = jsonb_set(data, '{rows}', v_new) where id = p_training;
end;
$$;
revoke execute on function client_row_post_del(uuid, text, text) from public, anon;
grant execute on function client_row_post_del(uuid, text, text) to authenticated;

select 'client-videos.sql applied' as result;
