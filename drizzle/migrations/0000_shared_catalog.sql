CREATE TYPE public.app_role AS ENUM ('admin');
CREATE TABLE public.user_roles (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, role public.app_role NOT NULL, UNIQUE(user_id,role));
GRANT SELECT ON public.user_roles TO authenticated; GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_roles ON public.user_roles FOR SELECT TO authenticated USING (user_id=(select auth.uid()));
CREATE FUNCTION public.has_role(_user_id uuid,_role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role) $$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid,public.app_role) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid,public.app_role) TO authenticated,service_role;
CREATE TABLE public.catalog_categories (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL UNIQUE CHECK(length(name) BETWEEN 1 AND 80), position integer NOT NULL DEFAULT 0);
GRANT SELECT ON public.catalog_categories TO anon; GRANT SELECT,INSERT,UPDATE,DELETE ON public.catalog_categories TO authenticated; GRANT ALL ON public.catalog_categories TO service_role;
ALTER TABLE public.catalog_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY category_read ON public.catalog_categories FOR SELECT TO anon,authenticated USING(true);
CREATE POLICY category_insert ON public.catalog_categories FOR INSERT TO authenticated WITH CHECK((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY category_update ON public.catalog_categories FOR UPDATE TO authenticated USING((select public.has_role((select auth.uid()),'admin'))) WITH CHECK((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY category_delete ON public.catalog_categories FOR DELETE TO authenticated USING((select public.has_role((select auth.uid()),'admin')));
CREATE TABLE public.catalog_products (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), category_id uuid NOT NULL REFERENCES public.catalog_categories(id) ON DELETE CASCADE, name text NOT NULL CHECK(length(name) BETWEEN 1 AND 150), description text NOT NULL DEFAULT '', ingredients text NOT NULL DEFAULT '', accompaniments text NOT NULL DEFAULT '', price numeric(10,2) NOT NULL CHECK(price>=0), image_path text, tag text, position integer NOT NULL DEFAULT 0, UNIQUE(category_id,name));
CREATE INDEX catalog_products_category_idx ON public.catalog_products(category_id,position);
GRANT SELECT ON public.catalog_products TO anon; GRANT SELECT,INSERT,UPDATE,DELETE ON public.catalog_products TO authenticated; GRANT ALL ON public.catalog_products TO service_role;
ALTER TABLE public.catalog_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY product_read ON public.catalog_products FOR SELECT TO anon,authenticated USING(true);
CREATE POLICY product_insert ON public.catalog_products FOR INSERT TO authenticated WITH CHECK((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY product_update ON public.catalog_products FOR UPDATE TO authenticated USING((select public.has_role((select auth.uid()),'admin'))) WITH CHECK((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY product_delete ON public.catalog_products FOR DELETE TO authenticated USING((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY catalog_photo_read ON storage.objects FOR SELECT TO anon,authenticated USING(bucket_id='catalog-images');
CREATE POLICY catalog_photo_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK(bucket_id='catalog-images' AND (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY catalog_photo_delete ON storage.objects FOR DELETE TO authenticated USING(bucket_id='catalog-images' AND (select public.has_role((select auth.uid()),'admin')));
INSERT INTO public.catalog_categories(name,position) VALUES('Burgers',0),('Acompanhamentos',1),('Bebidas',2),('Combos',3),('Sobremesas',4);
INSERT INTO public.catalog_products(category_id,name,description,price,image_path,tag,position) SELECT c.id,v.name,v.description,v.price,v.image_path,v.tag,v.position FROM public.catalog_categories c JOIN (VALUES
('Burgers','Padilhas Burguer','Blend artesanal 160g, cheddar, bacon crocante, cebola roxa e molho especial da casa.',32.90,'asset:hero','Mais pedido',0),
('Burgers','Cheddar Bacon','Blend artesanal 160g, cheddar duplo, bacon crocante e maionese defumada.',36.90,'asset:bacon',null,1),
('Burgers','BBQ Onion','Blend 160g, cheddar, bacon, cebola caramelizada e molho barbecue.',34.90,'asset:bbq',null,2),
('Burgers','Mushroom Burger','Blend artesanal, queijo prato, cogumelos salteados e molho especial.',39.90,'asset:mushroom',null,3),
('Burgers','Spicy Burger','Blend 160g, cheddar, pimenta, jalapeño e molho picante da casa.',34.90,'asset:spicy','Novo',4),
('Acompanhamentos','Batata na Brasa','Batata rústica crocante com sal e alecrim.',18.90,'asset:fries',null,0),
('Bebidas','Refrigerante lata','350ml, consulte os sabores.',7.90,'asset:fries',null,0),
('Combos','Combo Clássico','1 hambúrguer + batata frita + refrigerante',49.90,'asset:hero',null,0),
('Combos','Combo Duplo','2 hambúrgueres + batata frita + 2 refrigerantes',59.90,'asset:bacon',null,1),
('Combos','Combo Família','4 hambúrgueres + 4 batatas + 4 refrigerantes',129.90,'asset:bbq',null,2)
) AS v(category,name,description,price,image_path,tag,position) ON c.name=v.category;