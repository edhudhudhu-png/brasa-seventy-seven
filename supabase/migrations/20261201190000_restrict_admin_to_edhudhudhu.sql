-- Restrict Padilhas Burguer admin access to the explicitly authorized Google account.
-- The email comes from the verified Supabase JWT, never from client-provided input.
CREATE OR REPLACE FUNCTION public.has_role(_role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    _role = 'admin'::public.app_role
    AND lower(coalesce(auth.jwt() ->> 'email', '')) = 'edhudhudhu@gmail.com';
$$;
