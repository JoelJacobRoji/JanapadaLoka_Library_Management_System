-- Librarian account management
-- Run this once in the Supabase SQL editor, after supabase_auth.sql.

-- 1. Accounts can be deactivated without deleting them, so past loans
--    keep pointing at the librarian who issued them.
ALTER TABLE public.admins ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

-- 2. The seed row was inserted with an explicit admin_id, which leaves the
--    id sequence behind. Move it past the highest id so new rows don't clash.
SELECT setval(
  pg_get_serial_sequence('public.admins', 'admin_id'),
  GREATEST((SELECT COALESCE(MAX(admin_id), 0) FROM public.admins), 1)
);

-- 3. Only active staff count as staff.
CREATE OR REPLACE FUNCTION public.is_library_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admins
    WHERE lower(email) = lower(auth.jwt() ->> 'email')
      AND is_active
  );
$$;

-- 4. The manage-librarians Edge Function works through the service_role.
--    Some projects don't grant it table access by default, which shows up as
--    "permission denied for table admins".
GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
