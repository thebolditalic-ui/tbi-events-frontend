-- For the Frock Flock page in the admin (the tables keep the page's first name, Frock Watch). Saul, Jan. 1, 2027: "I think it belongs in Content Creation next to Audit".

-- How every row stood before each change, whoever made it, so an old version can always be brought back.
create table public.frock_watch_history (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  what text not null,
  row_id bigint not null,
  before jsonb not null
);
create index frock_watch_history_row on public.frock_watch_history (what, row_id, id desc);
comment on table public.frock_watch_history is 'How a look, a party or the words around the parties stood before each change, whoever made it: the admin''s Frock Flock page or SQL. The admin page offers them as earlier versions. Nothing clears this.';
comment on column public.frock_watch_history.what is 'The table the row is in.';
alter table public.frock_watch_history enable row level security;
revoke all on public.frock_watch_history from anon, authenticated;

create function public.frock_watch_remember() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' or (to_jsonb(old) - 'changed_at') is distinct from (to_jsonb(new) - 'changed_at') then
    insert into public.frock_watch_history (what, row_id, before) values (tg_table_name, old.id, to_jsonb(old));
  end if;
  return null;
end $$;
revoke execute on function public.frock_watch_remember() from public, anon, authenticated;
create trigger remember after update or delete on public.frock_watch_looks for each row execute function public.frock_watch_remember();
create trigger remember after update or delete on public.frock_watch_parties for each row execute function public.frock_watch_remember();
create trigger remember after update or delete on public.frock_watch_page for each row execute function public.frock_watch_remember();

-- The admin page saves through the edge function, which brings the page up to date itself and waits for the answer. It says so with a
-- header, so the same change isn't published twice. Every other change goes the old way.
create or replace function public.frock_watch_changed() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform nextval('public.frock_watch_revision');
  if coalesce(nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-frock-quiet', '') <> '1' then
    perform public.frock_watch_publish(lower(tg_op) || ' in ' || tg_table_name);
  end if;
  return null;
end $$;

-- The timer also catches a change that never made it to the page.
create or replace function public.frock_watch_tick() returns text language plpgsql security definer set search_path = '' as $$
declare good timestamptz; drawn bigint; fails int;
begin
  select l.at, l.revision into good, drawn from public.frock_watch_log l where l.ok order by l.id desc limit 1;
  delete from public.frock_watch_log where at < now() - interval '180 days' and id < (select max(id) from public.frock_watch_log where ok);
  select count(*) into fails from public.frock_watch_log where not ok and at > coalesce(good, '-infinity');
  if fails >= 6 and exists (select 1 from public.frock_watch_log where not ok and at > now() - interval '6 hours') then return 'it keeps failing, so every six hours now; see frock_watch_log'; end if;
  if good is null or fails > 0
     or (select last_value from public.frock_watch_revision) > coalesce(drawn, 0)
     or exists (select 1 from public.frock_watch_looks where is_on and removed_at is null and posted_at > good and posted_at <= now())
     or (now() at time zone 'America/Los_Angeles')::date > (good at time zone 'America/Los_Angeles')::date
  then perform public.frock_watch_publish('timer'); return 'sent'; end if;
  return 'nothing to do';
end $$;
