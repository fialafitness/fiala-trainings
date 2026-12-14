-- ============================================================
-- Fiala Trainings — has anything changed for this client? (v378)
-- Paste into Supabase: SQL Editor → New query → Run. Safe to run more than once.
-- A client's phone asks this once a minute before it downloads anything. The answer is a short fingerprint (32 letters
-- and digits) of everything the phone would download: what client_my_data sends the client (their own record, without
-- the coach's private notes, and their workouts, none while paused or outside their plan's days) and the four exercise
-- lists. Only when it differs from the fingerprint the phone holds does the phone download them (and every 15 minutes
-- regardless). It is worked out from client_my_data itself, so whatever that rule sends, and whatever changes what it
-- sends with no save at all (a monthly plan ending at midnight in Los Angeles, a package's first day), changes the
-- fingerprint too. Nothing but the fingerprint leaves the server.
-- Until this has been run, the app downloads everything every minute, as before.
-- Needs cloud.sql, client-access.sql (my_email, client_my_data) and the exercise*.sql files to have been run before, as they were.
-- ============================================================

create or replace function client_my_stamp()
returns text language plpgsql stable security definer set search_path = public as $$
declare
  v jsonb;
begin
  if coalesce(my_email(), '') = '' then raise exception 'not signed in'; end if;
  v := client_my_data();
  -- each list in a fixed order (by id, then by its text), so the same contents always give the same fingerprint
  return md5(
    coalesce((select string_agg(e::text, '|' order by e ->> 'id', e::text) from jsonb_array_elements(v -> 'clients') e), '') || '#' ||
    coalesce((select string_agg(e::text, '|' order by e ->> 'id', e::text) from jsonb_array_elements(v -> 'trainings') e), '') || '#' ||
    coalesce((select string_agg(x::text, '|' order by x::text) from ft_exercises x), '') || '#' ||
    coalesce((select string_agg(x::text, '|' order by x::text) from ft_exercise_videos x), '') || '#' ||
    coalesce((select string_agg(x::text, '|' order by x::text) from ft_exercise_hidden x), '') || '#' ||
    coalesce((select string_agg(x::text, '|' order by x::text) from ft_exercise_subtitles x), ''));
end;
$$;
revoke execute on function client_my_stamp() from public, anon;
grant execute on function client_my_stamp() to authenticated;
select 'stamp ready' as status;
