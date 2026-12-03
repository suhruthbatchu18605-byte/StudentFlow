-- ============================================================================
-- StudentFlow - Row Level Security (RLS) Policies
-- File: database/02_rls_policies.sql
-- Description: Enables RLS on all tables and enforces strict per-student
--              isolation using TO authenticated and (select auth.uid()).
-- ============================================================================

-- Grant schema and table access to authenticated role (and revoke from anon)
grant usage on schema public to authenticated;
revoke all on public.profiles, public.subjects, public.assignments, public.tasks from anon;
grant select, insert, update, delete on public.profiles, public.subjects, public.assignments, public.tasks to authenticated;

-- Enable Row Level Security on all tables
alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.assignments enable row level security;
alter table public.tasks enable row level security;

-- ----------------------------------------------------------------------------
-- 1. Profiles Policies (id = auth.uid())
-- ----------------------------------------------------------------------------
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own"
  on public.profiles
  for delete
  to authenticated
  using ((select auth.uid()) = id);

-- ----------------------------------------------------------------------------
-- 2. Subjects Policies (user_id = auth.uid())
-- ----------------------------------------------------------------------------
drop policy if exists "subjects_select_own" on public.subjects;
create policy "subjects_select_own"
  on public.subjects
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "subjects_insert_own" on public.subjects;
create policy "subjects_insert_own"
  on public.subjects
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "subjects_update_own" on public.subjects;
create policy "subjects_update_own"
  on public.subjects
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "subjects_delete_own" on public.subjects;
create policy "subjects_delete_own"
  on public.subjects
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 3. Assignments Policies (user_id = auth.uid())
-- ----------------------------------------------------------------------------
drop policy if exists "assignments_select_own" on public.assignments;
create policy "assignments_select_own"
  on public.assignments
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "assignments_insert_own" on public.assignments;
create policy "assignments_insert_own"
  on public.assignments
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "assignments_update_own" on public.assignments;
create policy "assignments_update_own"
  on public.assignments
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "assignments_delete_own" on public.assignments;
create policy "assignments_delete_own"
  on public.assignments
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 4. Tasks Policies (user_id = auth.uid())
-- ----------------------------------------------------------------------------
drop policy if exists "tasks_select_own" on public.tasks;
create policy "tasks_select_own"
  on public.tasks
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "tasks_insert_own" on public.tasks;
create policy "tasks_insert_own"
  on public.tasks
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "tasks_update_own" on public.tasks;
create policy "tasks_update_own"
  on public.tasks
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "tasks_delete_own" on public.tasks;
create policy "tasks_delete_own"
  on public.tasks
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
