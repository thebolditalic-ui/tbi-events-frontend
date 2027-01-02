-- What is in Supabase for the Frock Watch page, as it was made on 2027-01-01 (two migrations, put together here). For reading; it has run already.
-- Frock Watch, thebolditalic.com/frock-watch/: the looks and the parties live here, not in Ghost pages (Saul, Jan. 1, 2027).
-- Changing any row puts the page up to date by itself (edge function frock-watch). Notes: claude_runbook, row frock_watch.

create table public.frock_watch_looks (
  id bigint generated always as identity primary key,
  address text not null unique check (address ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  headline text not null check (length(btrim(headline)) between 1 and 160),
  posted_at timestamptz not null default now(),
  words text not null check (length(btrim(words)) between 1 and 4000),
  buttons jsonb not null default '[]' check (jsonb_typeof(buttons) = 'array'),
  photo text not null check (photo ~ '^https://[^[:space:]]+$'),
  photo_alt text not null check (length(btrim(photo_alt)) > 0),
  credit text not null,
  credit_on_right boolean not null default false,
  is_on boolean not null default true,
  removed_at timestamptz,
  added_at timestamptz not null default now(),
  changed_at timestamptz not null default now()
);
comment on table public.frock_watch_looks is 'The looks on thebolditalic.com/frock-watch/, one row each, newest posted_at first. Changing a row changes the page by itself within seconds.';
comment on column public.frock_watch_looks.address is 'What comes after the # in a link straight to this look: thebolditalic.com/frock-watch/#address. Left empty, it is made from the headline.';
comment on column public.frock_watch_looks.posted_at is 'The date shown above the headline, and the order. In the future: the look waits until then.';
comment on column public.frock_watch_looks.words is 'An empty line between paragraphs. **bold** for names, _italic_, [words](https://link).';
comment on column public.frock_watch_looks.buttons is '[{"label": "See the photos from Drew Altizer", "link": "https://..."}]. The photo opens what the first button opens.';
comment on column public.frock_watch_looks.photo is 'The address of the picture in Ghost''s files (.../content/images/...), cut 1440 by 2000.';
comment on column public.frock_watch_looks.credit_on_right is 'The white credit box sits bottom left. True puts it bottom right, for when a bag or a shoe is in that corner.';
comment on column public.frock_watch_looks.is_on is 'False hides the look and keeps it.';
comment on column public.frock_watch_looks.removed_at is 'Filled in when a look is taken off for good. Rows are kept, never deleted.';

create table public.frock_watch_parties (
  id bigint generated always as identity primary key,
  on_date date not null,
  name text not null check (length(btrim(name)) between 1 and 120),
  link text check (link ~ '^https://[^[:space:]]+$'),
  place text,
  words text,
  photo text not null check (photo ~ '^https://[^[:space:]]+$'),
  photo_alt text not null check (length(btrim(photo_alt)) > 0),
  is_on boolean not null default true,
  removed_at timestamptz,
  added_at timestamptz not null default now(),
  changed_at timestamptz not null default now()
);
comment on table public.frock_watch_parties is '"More fancy parties coming up" on thebolditalic.com/frock-watch/. In order of date. A party leaves the page by itself the day after its date.';
comment on column public.frock_watch_parties.words is 'One line about what somebody wore there before. **bold** for names.';
comment on column public.frock_watch_parties.photo is 'The address of the picture in Ghost''s files, cut 2 by 3 (600 by 900 or larger).';

create table public.frock_watch_page (
  id smallint primary key default 1 check (id = 1),
  parties_title text not null,
  parties_line text not null default '',
  parties_credit text not null default '',
  later jsonb not null default '[]' check (jsonb_typeof(later) = 'array'),
  changed_at timestamptz not null default now()
);
comment on table public.frock_watch_page is 'The words around the parties on thebolditalic.com/frock-watch/. One row.';
comment on column public.frock_watch_page.later is 'The sentences under the parties: [{"words": "...", "until": "2027-04-28"}]. Each leaves the day after its date.';

create table public.frock_watch_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  why text,
  ok boolean not null,
  revision bigint,
  looks int,
  parties int,
  note jsonb
);
comment on table public.frock_watch_log is 'Every time the Frock Watch page was brought up to date, and what went wrong if it was not.';

create sequence public.frock_watch_revision;

alter table public.frock_watch_looks enable row level security;
alter table public.frock_watch_parties enable row level security;
alter table public.frock_watch_page enable row level security;
alter table public.frock_watch_log enable row level security;
revoke all on public.frock_watch_looks, public.frock_watch_parties, public.frock_watch_page, public.frock_watch_log from anon, authenticated;
revoke all on sequence public.frock_watch_revision from anon, authenticated;

-- what belongs on the page right now
create function public.frock_watch_state() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'revision', (select last_value from public.frock_watch_revision),
    'looks', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'address', l.address, 'headline', l.headline, 'posted_at', l.posted_at, 'words', l.words, 'buttons', l.buttons, 'photo', l.photo, 'photo_alt', l.photo_alt, 'credit', l.credit, 'credit_on_right', l.credit_on_right) order by l.posted_at desc, l.id desc)
      from public.frock_watch_looks l where l.is_on and l.removed_at is null and l.posted_at <= now()), '[]'::jsonb),
    'parties', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'on_date', p.on_date, 'name', p.name, 'link', p.link, 'place', p.place, 'words', p.words, 'photo', p.photo, 'photo_alt', p.photo_alt) order by p.on_date, p.id)
      from public.frock_watch_parties p where p.is_on and p.removed_at is null and p.on_date >= (now() at time zone 'America/Los_Angeles')::date), '[]'::jsonb),
    'page', coalesce((select to_jsonb(w) - 'id' - 'changed_at' from public.frock_watch_page w where w.id = 1), '{"parties_title": "", "parties_line": "", "parties_credit": "", "later": []}'::jsonb));
$$;

-- The database calls the edge function with a secret of its own, so it doesn't depend on the older service key.
select vault.create_secret(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'frock_watch_key', 'The database shows this to the edge function frock-watch. Nothing else uses it.');
create function public.frock_watch_key_ok(k text) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(k = (select decrypted_secret from vault.decrypted_secrets where name = 'frock_watch_key'), false);
$$;
create function public.frock_watch_do(body jsonb) returns bigint language sql security definer set search_path = '' as $$
  select net.http_post(
    url := 'https://scawgrjcjgcmvsimvash.supabase.co/functions/v1/frock-watch',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-frock-key', (select decrypted_secret from vault.decrypted_secrets where name = 'frock_watch_key')),
    body := body,
    timeout_milliseconds := 90000);
$$;
-- bring the page up to date; the answer to the number it gives back is in select public.roundup_reply(number)
create function public.frock_watch_publish(why text default 'by hand') returns bigint language sql security definer set search_path = '' as $$
  select public.frock_watch_do(jsonb_build_object('action', 'publish', 'why', why));
$$;

create function public.frock_watch_ready() returns trigger language plpgsql set search_path = '' as $$
begin new.changed_at := now(); return new; end $$;
create function public.frock_watch_look_ready() returns trigger language plpgsql set search_path = '' as $$
declare base text; n int := 1;
begin
  new.changed_at := now();
  if coalesce(btrim(new.address), '') = '' then   -- made from the headline, like Ghost does
    base := regexp_replace(lower(regexp_replace(normalize(new.headline, NFKD), '[\u0300-\u036f''\u2019]', '', 'g')), '[^a-z0-9]+', '-', 'g');
    base := coalesce(nullif(trim(both '-' from left(trim(both '-' from base), 80)), ''), 'look'); new.address := base;
    while exists (select 1 from public.frock_watch_looks where address = new.address) loop n := n + 1; new.address := base || '-' || n; end loop;
  end if;
  return new;
end $$;
create function public.frock_watch_changed() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform nextval('public.frock_watch_revision');
  perform public.frock_watch_publish(lower(tg_op) || ' in ' || tg_table_name);
  return null;
end $$;
create trigger ready before insert or update on public.frock_watch_looks for each row execute function public.frock_watch_look_ready();
create trigger ready before update on public.frock_watch_parties for each row execute function public.frock_watch_ready();
create trigger ready before update on public.frock_watch_page for each row execute function public.frock_watch_ready();
create trigger changed after insert or update or delete on public.frock_watch_looks for each statement execute function public.frock_watch_changed();
create trigger changed after insert or update or delete on public.frock_watch_parties for each statement execute function public.frock_watch_changed();
create trigger changed after insert or update or delete on public.frock_watch_page for each statement execute function public.frock_watch_changed();

-- every 15 minutes, and almost always nothing to do: a look whose time has come, a party that's over, a save that failed
create function public.frock_watch_tick() returns text language plpgsql security definer set search_path = '' as $$
declare good timestamptz := (select max(at) from public.frock_watch_log where ok); fails int;
begin
  delete from public.frock_watch_log where at < now() - interval '180 days' and id < (select max(id) from public.frock_watch_log where ok);
  select count(*) into fails from public.frock_watch_log where not ok and at > coalesce(good, '-infinity');
  if fails >= 6 and exists (select 1 from public.frock_watch_log where not ok and at > now() - interval '6 hours') then return 'it keeps failing, so every six hours now; see frock_watch_log'; end if;
  if good is null or fails > 0
     or exists (select 1 from public.frock_watch_looks where is_on and removed_at is null and posted_at > good and posted_at <= now())
     or (now() at time zone 'America/Los_Angeles')::date > (good at time zone 'America/Los_Angeles')::date
  then perform public.frock_watch_publish('timer'); return 'sent'; end if;
  return 'nothing to do';
end $$;

revoke execute on function public.frock_watch_state(), public.frock_watch_key_ok(text), public.frock_watch_do(jsonb), public.frock_watch_publish(text), public.frock_watch_ready(), public.frock_watch_look_ready(), public.frock_watch_changed(), public.frock_watch_tick() from public, anon, authenticated;
grant execute on function public.frock_watch_state(), public.frock_watch_key_ok(text), public.frock_watch_do(jsonb), public.frock_watch_publish(text), public.frock_watch_tick() to service_role;

select cron.schedule('frock-watch', '*/15 * * * *', 'select public.frock_watch_tick()');
