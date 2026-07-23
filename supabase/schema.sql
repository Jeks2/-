-- FrameForge Supabase schema
-- IMPORTANT: replace every occurrence of REPLACE_WITH_YOUR_EMAIL before running.
create extension if not exists pgcrypto;

create or replace function public.is_frameforge_owner()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select auth.jwt()->>'email') = 'REPLACE_WITH_YOUR_EMAIL', false)
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.canvases (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null unique references public.projects(id) on delete cascade,
  nodes_json jsonb not null default '[]'::jsonb,
  edges_json jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  canvas_id uuid references public.canvases(id) on delete set null,
  status text not null check (status in ('queued','running','completed','failed','blocked','cancelled')),
  input_json jsonb not null default '{}'::jsonb,
  output_json jsonb not null default '{}'::jsonb,
  total_estimated_cost numeric(12,6) not null default 0 check (total_estimated_cost >= 0),
  total_actual_cost numeric(12,6) check (total_actual_cost is null or total_actual_cost >= 0),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists public.model_calls (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.runs(id) on delete cascade,
  provider text not null,
  model text not null,
  input_json jsonb not null default '{}'::jsonb,
  output_json jsonb not null default '{}'::jsonb,
  estimated_cost numeric(12,6) not null default 0 check (estimated_cost >= 0),
  actual_cost numeric(12,6) check (actual_cost is null or actual_cost >= 0),
  status text not null check (status in ('queued','running','completed','failed','blocked','cancelled')),
  error_message text,
  created_at timestamptz not null default now()
);

create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  type text not null check (type in ('image','video','audio','document','other')),
  storage_path text not null unique,
  url text,
  metadata_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists projects_user_id_updated_at_idx on public.projects(user_id, updated_at desc);
create index if not exists runs_user_id_created_at_idx on public.runs(user_id, created_at desc);
create index if not exists runs_project_id_created_at_idx on public.runs(project_id, created_at desc);
create index if not exists model_calls_run_id_created_at_idx on public.model_calls(run_id, created_at desc);
create index if not exists model_calls_created_at_idx on public.model_calls(created_at desc);
create index if not exists assets_project_id_created_at_idx on public.assets(project_id, created_at desc);

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$ begin new.updated_at = now(); return new; end $$;
drop trigger if exists projects_touch_updated_at on public.projects;
create trigger projects_touch_updated_at before update on public.projects for each row execute function public.touch_updated_at();
drop trigger if exists canvases_touch_updated_at on public.canvases;
create trigger canvases_touch_updated_at before update on public.canvases for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if lower(new.email) <> lower('REPLACE_WITH_YOUR_EMAIL') then
    raise exception 'This account is not allowed';
  end if;
  insert into public.profiles(id, email) values (new.id, new.email) on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Backfill the owner profile when the Auth user existed before this schema ran.
insert into public.profiles (id, email)
select id, email
from auth.users
where email is not null
  and lower(email) = lower('REPLACE_WITH_YOUR_EMAIL')
on conflict (id) do update set email = excluded.email;

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.canvases enable row level security;
alter table public.runs enable row level security;
alter table public.model_calls enable row level security;
alter table public.assets enable row level security;

create policy "owner_profile" on public.profiles for all using ((select public.is_frameforge_owner()) and id = (select auth.uid())) with check ((select public.is_frameforge_owner()) and id = (select auth.uid()));
create policy "owner_projects" on public.projects for all using ((select public.is_frameforge_owner()) and user_id = (select auth.uid())) with check ((select public.is_frameforge_owner()) and user_id = (select auth.uid()));
create policy "owner_canvases" on public.canvases for all using ((select public.is_frameforge_owner()) and exists (select 1 from public.projects p where p.id = project_id and p.user_id = (select auth.uid()))) with check ((select public.is_frameforge_owner()) and exists (select 1 from public.projects p where p.id = project_id and p.user_id = (select auth.uid())));
create policy "owner_runs" on public.runs for all using ((select public.is_frameforge_owner()) and user_id = (select auth.uid())) with check ((select public.is_frameforge_owner()) and user_id = (select auth.uid()));
create policy "owner_model_calls" on public.model_calls for all using ((select public.is_frameforge_owner()) and exists (select 1 from public.runs r where r.id = run_id and r.user_id = (select auth.uid()))) with check ((select public.is_frameforge_owner()) and exists (select 1 from public.runs r where r.id = run_id and r.user_id = (select auth.uid())));
create policy "owner_assets" on public.assets for all using ((select public.is_frameforge_owner()) and exists (select 1 from public.projects p where p.id = project_id and p.user_id = (select auth.uid()))) with check ((select public.is_frameforge_owner()) and exists (select 1 from public.projects p where p.id = project_id and p.user_id = (select auth.uid())));

-- Private bucket. Store objects under: <auth.uid()>/<project-id>/<filename>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('frameforge-assets', 'frameforge-assets', false, 524288000, array['image/png','image/jpeg','image/webp','video/mp4','video/webm'])
on conflict (id) do update set public = false;

create policy "owner_storage_read" on storage.objects for select using (bucket_id = 'frameforge-assets' and (select public.is_frameforge_owner()) and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "owner_storage_insert" on storage.objects for insert with check (bucket_id = 'frameforge-assets' and (select public.is_frameforge_owner()) and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "owner_storage_update" on storage.objects for update using (bucket_id = 'frameforge-assets' and (select public.is_frameforge_owner()) and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "owner_storage_delete" on storage.objects for delete using (bucket_id = 'frameforge-assets' and (select public.is_frameforge_owner()) and (storage.foldername(name))[1] = (select auth.uid())::text);

revoke all on function public.is_frameforge_owner() from public;
grant execute on function public.is_frameforge_owner() to authenticated, service_role;
