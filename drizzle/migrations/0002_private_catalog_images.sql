-- Keep catalog images private. Public visitors can read product metadata,
-- but only the server (using a Supabase secret/service-role key) may mint
-- temporary signed URLs for images.
DROP POLICY IF EXISTS catalog_photo_read ON storage.objects;

CREATE POLICY catalog_photo_admin_read
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'catalog-images'
  AND (select public.has_role((select auth.uid()), 'admin'))
);
