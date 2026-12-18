-- =========================================================================
-- DrowsiGuard — Authentication & RBAC Hardening Migration
-- =========================================================================
-- Execute in Supabase SQL Editor:
-- https://supabase.com/dashboard/project/pvexzbtrstcjpdnimhga/sql/new

-- 1. Safe non-recursive manager role check (SECURITY DEFINER)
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

-- 2. Harden handle_new_user() trigger so Google OAuth & Email Signups
--    always get a valid sanitized role ('driver' or 'manager') and display name
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requested_role TEXT;
  resolved_name TEXT;
BEGIN
  requested_role := COALESCE(NEW.raw_user_meta_data->>'role', 'driver');
  IF requested_role NOT IN ('driver', 'manager') THEN
    requested_role := 'driver';
  END IF;

  resolved_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data->>'name'), ''),
    NULLIF(SPLIT_PART(COALESCE(NEW.email, ''), '@', 1), ''),
    'DrowsiGuard User'
  );

  INSERT INTO public.profiles (id, full_name, role)
  VALUES (NEW.id, resolved_name, requested_role)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE PROCEDURE public.handle_new_user();

-- 3. Prevent self-escalation of role via direct profile updates
--    (Role updates from an already-established profile are blocked for non-managers)
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Allow initial grace-window assignment (< 60s after signup) for OAuth role selection
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF (NOW() - OLD.created_at) > INTERVAL '60 seconds' AND NOT public.is_manager() THEN
      RAISE EXCEPTION 'Only administrators or initial registration can modify user role.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE PROCEDURE public.prevent_role_escalation();

-- 4. Sync any existing auth.users who don't yet have a profiles row
INSERT INTO public.profiles (id, full_name, role)
SELECT
  u.id,
  COALESCE(
    NULLIF(TRIM(u.raw_user_meta_data->>'full_name'), ''),
    NULLIF(TRIM(u.raw_user_meta_data->>'name'), ''),
    NULLIF(SPLIT_PART(COALESCE(u.email, ''), '@', 1), ''),
    'DrowsiGuard User'
  ),
  CASE
    WHEN (u.raw_user_meta_data->>'role') IN ('driver', 'manager') THEN (u.raw_user_meta_data->>'role')
    ELSE 'driver'
  END
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL;
