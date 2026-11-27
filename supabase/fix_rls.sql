-- =========================================================================
-- DrowsiGuard — Hotfix for PostgreSQL RLS Infinite Recursion (Error 42P17)
-- =========================================================================
-- Run this in your Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)
-- to resolve the "infinite recursion detected in policy for relation 'profiles'".

-- 1. Create SECURITY DEFINER role check function (bypasses RLS loop)
CREATE OR REPLACE FUNCTION public.is_manager()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'manager'
  );
$$;

-- 2. Drop existing recursive policies
DROP POLICY IF EXISTS "Managers read all profiles" ON profiles;
DROP POLICY IF EXISTS "Managers read all shifts" ON shifts;
DROP POLICY IF EXISTS "Managers read all fatigue events" ON fatigue_events;

-- 3. Re-create with non-recursive security function
CREATE POLICY "Managers read all profiles" ON profiles
  FOR SELECT USING (public.is_manager());

CREATE POLICY "Managers read all shifts" ON shifts
  FOR SELECT USING (public.is_manager());

CREATE POLICY "Managers read all fatigue events" ON fatigue_events
  FOR SELECT USING (public.is_manager());
