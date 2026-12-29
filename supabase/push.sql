-- Phone alerts (v398, the owner's asks of 21-23 Dec 2026: "Can my app actually have alerts? Even if the app is not open client would get a
-- notification?", then "Yes" to step 1 after the pictures in .claude/mockups/alerts-settings/). Each device that allows alerts keeps its push
-- address here: the address its browser's push service gave it (Apple's, Google's, Mozilla's or Microsoft's) and the two keys that lock an
-- alert for that device alone (Web Push: the push service carries an alert it cannot read). One row a device; a sign-in reads and changes
-- only its own, through the three rules below (the table itself is closed to every role the app signs in with). The push function
-- (supabase/functions/push) reads a sign-in's own rows, with that sign-in's own token, to send its test alert.
-- Run once in the Supabase SQL Editor. Safe to run more than once.

create table if not exists ft_push (
  endpoint text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  device text not null default '',
  created_at timestamptz not null default now(),
  seen_at timestamptz not null default now()
);
create index if not exists ft_push_user on ft_push (user_id);
-- the sign-in's session on that device (v398's rows have none until the app says the address again, at its next open): the alerts the server
-- sends by itself (alerts.sql) go only to a device whose session still stands, so a lost phone gets none once the password is changed
alter table ft_push add column if not exists session_id uuid;
alter table ft_push enable row level security;
revoke all on ft_push from public, anon, authenticated;

-- when each sign-in last had the push function read its devices (push_mine): one test alert in 5 seconds at most, so no sign-in can make
-- the function send again and again in the app's name (check round 1, A4)
create table if not exists ft_push_pace (
  user_id uuid primary key references auth.users (id) on delete cascade,
  at timestamptz not null default now()
);
alter table ft_push_pace enable row level security;
revoke all on ft_push_pace from public, anon, authenticated;

-- an address of a push service the app knows (https, 600 characters at most; the function sends nowhere else), and its two keys in
-- base64url: the device's public key (65 bytes, 87 characters) and its secret (16 bytes, 22 characters)
create or replace function push_ok(p_endpoint text, p_p256dh text, p_auth text) returns boolean
language sql immutable set search_path = public as $$
  select coalesce(length(p_endpoint) <= 600
    and p_endpoint ~ '^https://([a-z0-9-]+\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)/[!-~]+$'
    and p_p256dh ~ '^[A-Za-z0-9_-]{86,88}$' and p_auth ~ '^[A-Za-z0-9_-]{21,24}$', false)
$$;
revoke execute on function push_ok(text, text, text) from public, anon, authenticated;

-- this device allows alerts for this sign-in (or says so again at each open: the address can change): kept, or taken over from the
-- sign-in it belonged to before (a device signed in to another account); ten devices a sign-in at most, the longest unseen going
create or replace function push_save(p_endpoint text, p_p256dh text, p_auth text, p_device text)
returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); sid text := auth.jwt() ->> 'session_id';
begin
  if coalesce(my_email(), '') = '' or uid is null then raise exception 'not signed in'; end if;
  if not push_ok(p_endpoint, p_p256dh, p_auth) then raise exception 'bad address'; end if;
  insert into ft_push (endpoint, user_id, p256dh, auth, device, session_id)
    values (p_endpoint, uid, p_p256dh, p_auth, left(coalesce(p_device, ''), 40),
      case when sid ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then sid::uuid end)
    on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth,
      device = excluded.device, session_id = excluded.session_id, seen_at = now();
  delete from ft_push where user_id = uid and endpoint in
    (select f.endpoint from ft_push f where f.user_id = uid order by f.seen_at desc, f.created_at desc offset 10);
end;
$$;
revoke execute on function push_save(text, text, text, text) from public, anon;
grant execute on function push_save(text, text, text, text) to authenticated;

-- this device no longer gets this sign-in's alerts (Allow Notifications turned off, a sign-out, or the push service saying the address is
-- gone); another sign-in's row is never touched
create or replace function push_drop(p_endpoint text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if coalesce(my_email(), '') = '' or auth.uid() is null then raise exception 'not signed in'; end if;
  delete from ft_push where endpoint = p_endpoint and user_id = auth.uid();
end;
$$;
revoke execute on function push_drop(text) from public, anon;
grant execute on function push_drop(text) to authenticated;

-- this sign-in's own devices, newest first: what the push function sends a test alert to; once in 5 seconds ('too soon' before that)
create or replace function push_mine()
returns table (endpoint text, p256dh text, auth text)
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); paced boolean;
begin
  if coalesce(my_email(), '') = '' or uid is null then raise exception 'not signed in'; end if;
  insert into ft_push_pace as p (user_id, at) values (uid, now())
    on conflict (user_id) do update set at = now() where p.at < now() - interval '5 seconds'
    returning true into paced;
  if paced is null then raise exception 'too soon'; end if;
  return query select f.endpoint, f.p256dh, f.auth from ft_push f where f.user_id = uid order by f.seen_at desc limit 10;
end;
$$;
revoke execute on function push_mine() from public, anon;
grant execute on function push_mine() to authenticated;

select 'push.sql applied' as result;
