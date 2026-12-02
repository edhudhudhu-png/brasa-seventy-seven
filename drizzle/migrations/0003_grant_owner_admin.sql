CREATE OR REPLACE FUNCTION public.grant_owner_admin()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF lower(coalesce(NEW.email,'')) = 'edhudhudhu@gmail.com'
     AND NEW.email_confirmed_at IS NOT NULL
     AND coalesce(NEW.raw_app_meta_data->'providers','[]'::jsonb) ? 'google' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.grant_owner_admin() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_owner_admin ON auth.users;
CREATE TRIGGER on_auth_user_owner_admin
AFTER INSERT OR UPDATE OF email_confirmed_at, raw_app_meta_data ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.grant_owner_admin();

INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::public.app_role FROM auth.users
WHERE lower(coalesce(email,'')) = 'edhudhudhu@gmail.com'
  AND email_confirmed_at IS NOT NULL
  AND coalesce(raw_app_meta_data->'providers','[]'::jsonb) ? 'google'
ON CONFLICT (user_id, role) DO NOTHING;