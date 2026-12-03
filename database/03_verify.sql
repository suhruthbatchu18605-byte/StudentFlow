-- ============================================================================
-- StudentFlow - Database Verification Queries
-- File: database/03_verify.sql
-- ============================================================================

-- 1. Verify all 4 tables exist with RLS enabled
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('profiles', 'subjects', 'assignments', 'tasks')
order by tablename;

-- 2. Verify all RLS policies
select schemaname, tablename, policyname, roles, cmd
from pg_policies
where schemaname = 'public'
  and tablename in ('profiles', 'subjects', 'assignments', 'tasks')
order by tablename, policyname;

-- 3. Verify indexes
select tablename, indexname
from pg_indexes
where schemaname = 'public'
  and tablename in ('profiles', 'subjects', 'assignments', 'tasks')
order by tablename, indexname;
