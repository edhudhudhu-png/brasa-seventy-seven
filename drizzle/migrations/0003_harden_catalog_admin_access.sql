-- Security hardening for the shared Padilhas catalog.
-- Admin status is based only on a server-managed role row for auth.uid().
-- No email address, user metadata, or caller-supplied user ID grants privileges.

DROP POLICY IF EXISTS category_insert ON public.catalog_categories;
DROP POLICY IF EXISTS category_update ON public.catalog_categories;
DROP POLICY IF EXISTS category_delete ON public.catalog_categories;
DROP POLICY IF EXISTS product_insert ON public.catalog_products;
DROP POLICY IF EXISTS product_update ON public.catalog_products;
DROP POLICY IF EXISTS product_delete ON public.catalog_products;
DROP POLICY IF EXISTS catalog_photo_insert ON storage.objects;
DROP POLICY IF EXISTS catalog_photo_delete ON storage.objects;
DROP POLICY IF EXISTS catalog_photo_admin_read ON storage.objects;
DROP POLICY IF EXISTS catalog_photo_read ON storage.objects;

REVOKE ALL ON TABLE public.user_roles FROM anon, authenticated;
GRANT SELECT ON TABLE public.user_roles TO authenticated;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS own_roles ON public.user_roles;
CREATE POLICY own_roles ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP FUNCTION IF EXISTS public.has_role(uuid, public.app_role);
CREATE OR REPLACE FUNCTION public.has_role(_role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
      AND role = _role
  );
$$;
REVOKE ALL ON FUNCTION public.has_role(public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(public.app_role) TO authenticated;

CREATE POLICY category_insert ON public.catalog_categories
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_role('admin'::public.app_role)));
CREATE POLICY category_update ON public.catalog_categories
  FOR UPDATE TO authenticated
  USING ((SELECT public.has_role('admin'::public.app_role)))
  WITH CHECK ((SELECT public.has_role('admin'::public.app_role)));
CREATE POLICY category_delete ON public.catalog_categories
  FOR DELETE TO authenticated
  USING ((SELECT public.has_role('admin'::public.app_role)));

CREATE POLICY product_insert ON public.catalog_products
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_role('admin'::public.app_role)));
CREATE POLICY product_update ON public.catalog_products
  FOR UPDATE TO authenticated
  USING ((SELECT public.has_role('admin'::public.app_role)))
  WITH CHECK ((SELECT public.has_role('admin'::public.app_role)));
CREATE POLICY product_delete ON public.catalog_products
  FOR DELETE TO authenticated
  USING ((SELECT public.has_role('admin'::public.app_role)));

CREATE POLICY catalog_photo_admin_read ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'catalog-images' AND (SELECT public.has_role('admin'::public.app_role)));
CREATE POLICY catalog_photo_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'catalog-images' AND (SELECT public.has_role('admin'::public.app_role)));
CREATE POLICY catalog_photo_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'catalog-images' AND (SELECT public.has_role('admin'::public.app_role)));

-- Keep metadata public for the customer-facing menu; only images are private.
