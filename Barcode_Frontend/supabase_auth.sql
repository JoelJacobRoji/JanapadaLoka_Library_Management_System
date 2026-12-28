-- Circulation desk sign-in
-- Run this once in the Supabase SQL editor, after supabase_setup.sql.
-- Passwords are handled by Supabase Auth; this file only adds usernames
-- and restricts the library data to signed-in staff.

-- 1. Usernames for library staff
ALTER TABLE public.admins ADD COLUMN IF NOT EXISTS username TEXT UNIQUE;

UPDATE public.admins
SET username = 'librarian'
WHERE email = 'librarian@janapadaloka.in' AND username IS NULL;

-- 2. Turn a username into the email Supabase Auth signs in with.
--    Runs with owner rights so the sign-in page can call it before login.
CREATE OR REPLACE FUNCTION public.staff_login_email(p_username TEXT)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT email FROM public.admins
  WHERE lower(username) = lower(trim(p_username))
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.staff_login_email(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.staff_login_email(TEXT) TO anon, authenticated;

-- 3. True only for a signed-in user whose email is on the staff list.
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
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_library_staff() TO authenticated;

-- 4. Replace the open "Public" policies with staff-only access.
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['books', 'book_copies', 'members', 'admins', 'borrowing_records']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Public select %1$s" ON public.%1$I', t);
    EXECUTE format('DROP POLICY IF EXISTS "Public modify %1$s" ON public.%1$I', t);
    EXECUTE format('DROP POLICY IF EXISTS "Staff access %1$s" ON public.%1$I', t);
    EXECUTE format(
      'CREATE POLICY "Staff access %1$s" ON public.%1$I FOR ALL TO authenticated
         USING (public.is_library_staff()) WITH CHECK (public.is_library_staff())',
      t
    );
  END LOOP;
END $$;
