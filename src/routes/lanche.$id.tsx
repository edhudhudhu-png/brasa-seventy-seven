import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { ArrowLeft, MessageCircle, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CatalogError, CatalogNotFound } from '@/components/CatalogPageState';
import { catalogQuery, resolvePhoto } from '@/lib/catalog';
import logo from '@/assets/padilhas-logo.webp';
import { WhatsAppOrderButton } from '@/components/WhatsAppOrderButton';

export const Route = createFileRoute('/lanche/$id')({
  loader: async ({ context, params }) => {
    const catalog = await context.queryClient.ensureQueryData(catalogQuery);
    const product = catalog.products.find(item => item.id === params.id);
    if (!product) throw notFound();
    return product;
  },
  head: ({ loaderData, params }) => {
    const title = loaderData ? `${loaderData.name} — Padilhas Burguer` : 'Lanche indisponível — Padilhas Burguer';
    const description = loaderData ? [loaderData.description, loaderData.ingredients, loaderData.accompaniments].filter(Boolean).join(' · ') || `Confira ${loaderData.name} no cardápio da Padilhas Burguer.` : 'Este lanche não está disponível no cardápio da Padilhas Burguer.';
    const url = `https://brasa-seventy-seven.lovable.app/lanche/${encodeURIComponent(params.id)}`;
    return {
      meta: [
        { title }, { name: 'description', content: description },
        { property: 'og:title', content: title }, { property: 'og:description', content: description },
        { property: 'og:type', content: 'website' }, { property: 'og:url', content: url },
        { name: 'twitter:card', content: 'summary_large_image' },
        ...(!loaderData ? [{ name: 'robots', content: 'noindex' }] : []),
      ],
      links: [{ rel: 'canonical', href: url }],
    };
  },
  component: ProductPage,
  errorComponent: CatalogError,
  notFoundComponent: CatalogNotFound,
});

function ProductPage() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(catalogQuery);
  const product = data.products.find(item => item.id === id);
  if (!product) return <CatalogNotFound />;
  const photo = resolvePhoto(product.image_path, data.images);
  const category = data.categories.find(item => item.id === product.category_id);
  const price = product.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const order = `Olá! Quero pedir ${product.name} (${price}) na Padilhas Burguer.`;
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <Link to="/" aria-label="Padilhas Burguer — início"><img src={logo} alt="Padilhas Burguer" width={64} height={64} className="h-16 w-16 object-contain" /></Link>
          <Button asChild variant="outline" className="h-11"><Link to="/" hash="cardapio"><ArrowLeft />Cardápio</Link></Button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-8 sm:py-14">
        <p className="mb-6 text-sm font-bold uppercase text-brand">Padilhas Burguer / {category?.name ?? 'Cardápio'}</p>
        <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-14">
          {photo ? <img src={photo} alt={product.name} width={1000} height={1000} fetchPriority="high" className="aspect-square w-full bg-secondary object-contain" /> : <div className="flex aspect-square items-center justify-center bg-secondary text-muted-foreground"><ShoppingBag className="h-16 w-16" aria-label="Sem foto cadastrada" /></div>}
          <div className="min-w-0">
            {product.tag && <p className="mb-3 text-sm font-bold uppercase text-brand">{product.tag}</p>}
            <h1 className="break-words font-display text-4xl font-black uppercase leading-tight sm:text-5xl">{product.name}</h1>
            <p className="mt-5 text-3xl font-bold text-brand">{price}</p>
            <div className="mt-8 space-y-7 border-t border-border pt-7">
              {product.description && <section><h2 className="font-display text-2xl font-bold uppercase">Descrição</h2><p className="mt-3 whitespace-pre-line break-words text-base leading-relaxed text-muted-foreground">{product.description}</p></section>}
              {product.ingredients && <section><h2 className="font-display text-2xl font-bold uppercase">Ingredientes</h2><p className="mt-3 whitespace-pre-line break-words leading-relaxed text-muted-foreground">{product.ingredients}</p></section>}
              {product.accompaniments && <section><h2 className="font-display text-2xl font-bold uppercase">Acompanha</h2><p className="mt-3 whitespace-pre-line break-words leading-relaxed text-muted-foreground">{product.accompaniments}</p></section>}
            </div>
            <WhatsAppOrderButton message={order} order={{ items: [{ name: product.name, quantity: 1, price: Number(product.price) }], total: Number(product.price) }} className="mt-8 h-auto min-h-12 w-full whitespace-normal py-4 text-base font-bold"><MessageCircle />Pedir pelo WhatsApp</WhatsAppOrderButton>
          </div>
        </div>
      </main>
    </div>
  );
}