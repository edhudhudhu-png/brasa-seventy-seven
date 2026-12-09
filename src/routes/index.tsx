import { useSuspenseQuery } from "@tanstack/react-query";
import { catalogQuery, resolvePhoto } from "@/lib/catalog";
import { Button } from "@/components/ui/button";
import { CustomerFields } from "@/components/CustomerFields";
import { PaymentField } from "@/components/PaymentField";
import { WhatsAppOrderButton } from "@/components/WhatsAppOrderButton";
import { checkoutSchema, customerOrderLink } from "@/lib/order";
import { recordOrder } from "@/lib/orders.functions";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CatalogError, CatalogNotFound } from "@/components/CatalogPageState";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Menu, X, MessageCircle, ArrowRight, Beef, Wheat, Sparkles, Flame, ShoppingBag, Plus, Minus, Trash2 } from "lucide-react";
import burgerClosed from "../assets/brasa-burger-closed.png";
import layers from "../assets/brasa-burger-layers.png";
import hero from "../assets/brasa-hero.jpg";
import bacon from "../assets/burger-bacon.jpg";
import bbq from "../assets/burger-bbq.jpg";
import mushroom from "../assets/burger-mushroom.jpg";
import spicy from "../assets/burger-spicy.jpg";
import grill from "../assets/brasa-grill.jpg";
import fries from "../assets/brasa-fries.jpg";
import logo from "../assets/padilhas-logo.webp";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery),
  head: () => ({
    meta: [
      { title: "Padilhas Burguer — Hambúrgueres e lanches" },
      { name: "description", content: "Carne na chapa, ingredientes de verdade e sabor que fica na memória." },
      { property: "og:title", content: "Padilhas Burguer — Cardápio" },
      { property: "og:description", content: "Confira nossos hambúrgueres, acompanhamentos e combos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
  errorComponent: CatalogError,
  notFoundComponent: CatalogNotFound,
});

const orderMessage = "Olá! Quero fazer um pedido na Padilhas Burguer.";

type Item = { id?: string; name: string; desc: string; price: string; img?: string; tag?: string; ingredients?: string; accompaniments?: string };
const CATALOG_STORAGE_KEY = "padilhas-catalog-v1";
const CATEGORIES_KEY = "padilhas-categories-v1";
const HIDDEN_CATEGORIES_KEY = "padilhas-hidden-categories-v1";
const HIDDEN_PRODUCTS_KEY = "padilhas-hidden-products-v1";
const menu: Record<string, Item[]> = {
  Burgers: [
    { name: "Padilhas Burguer", desc: "Hambúrguer 160g, cheddar, bacon crocante, cebola roxa e molho especial da casa.", price: "R$ 32,90", img: hero, tag: "Mais pedido" },
    { name: "Cheddar Bacon", desc: "Hambúrguer 160g, cheddar duplo, bacon crocante e maionese defumada.", price: "R$ 36,90", img: bacon },
    { name: "BBQ Onion", desc: "Blend 160g, cheddar, bacon, cebola caramelizada e molho barbecue.", price: "R$ 34,90", img: bbq },
    { name: "Mushroom Burger", desc: "Hambúrguer, queijo prato, cogumelos salteados e molho especial.", price: "R$ 39,90", img: mushroom },
    { name: "Spicy Burger", desc: "Blend 160g, cheddar, pimenta, jalapeño e molho picante da casa.", price: "R$ 34,90", img: spicy, tag: "Novo" },
  ],
  Acompanhamentos: [
    { name: "Batata na Chapa", desc: "Batata rústica crocante com sal e alecrim.", price: "R$ 18,90", img: fries },
  ],
  Bebidas: [
    { name: "Refrigerante lata", desc: "350ml, consulte os sabores.", price: "R$ 7,90", img: fries },
  ],
};
const combos: Item[] = [
  { name: "Combo Clássico", desc: "1 hambúrguer + batata frita + refrigerante", price: "R$ 49,90", img: hero },
  { name: "Combo Duplo", desc: "2 hambúrgueres + batata frita + 2 refrigerantes", price: "R$ 59,90", img: bacon },
  { name: "Combo Família", desc: "4 hambúrgueres + 4 batatas + 4 refrigerantes", price: "R$ 129,90", img: bbq },
];
export { menu, combos };
const features = [
  { icon: Beef, t: "Sabor de verdade", d: "Combinações preparadas para matar sua fome." },
  { icon: Wheat, t: "Pão fresco", d: "Produzido diariamente para mais sabor." },
  { icon: Sparkles, t: "Ingredientes selecionados", d: "Qualidade em cada detalhe." },
  { icon: Flame, t: "Feito na chapa", d: "O verdadeiro sabor do fogo." },
];
const display = "font-display font-black italic uppercase leading-[0.9] tracking-tight";
const btn = "inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold uppercase transition-colors";

const slices = [
  { top: 0, bottom: 27, closedY: 172, depth: 24 },
  { top: 25, bottom: 42, closedY: 100, depth: 18 },
  { top: 39, bottom: 53, closedY: 55, depth: 12 },
  { top: 50, bottom: 63, closedY: 10, depth: 8 },
  { top: 60, bottom: 74, closedY: -34, depth: 12 },
  { top: 71, bottom: 88, closedY: -84, depth: 18 },
  { top: 85, bottom: 100, closedY: -150, depth: 24 },
];

function Embers({ count = 12 }: { count?: number }) {
  return (
    <div className="embers" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => <i key={i} style={{ "--i": i + 1 } as CSSProperties} />)}
    </div>
  );
}

// Burger opens into layers as the page scrolls (eased toward the scroll target each frame).
function BurgerStage() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const mobile = window.matchMedia("(max-width: 767px)");
    let raf = 0, cur = 0, target = 0;
    const tick = () => {
      cur += (target - cur) * (mobile.matches ? 0.22 : 0.14);
      if (Math.abs(target - cur) < 0.001) cur = target;
      el.style.setProperty("--burger-progress", cur.toFixed(4));
      raf = Math.abs(target - cur) > 0.001 ? requestAnimationFrame(tick) : 0;
    };
    const onScroll = () => {
      target = Math.min(1, Math.max(0, window.scrollY / (mobile.matches ? 390 : 620)));
      if (!raf) raf = requestAnimationFrame(tick);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <div ref={ref} className="burger-stage" aria-label="Hambúrguer Padilhas Burguer abrindo suas camadas conforme a rolagem">
      <div className="burger-brand" aria-hidden="true">PADILHAS <span>BURGUER</span></div>
      <div className="burger-glow" />
      <img src={burgerClosed} alt="Hambúrguer Padilhas Burguer completo" width={768} height={768} fetchPriority="high" className="burger-closed" />
      <div className="burger-slices" aria-hidden="true">
        {slices.map((sl, i) => (
          <div key={i} className="burger-slice" style={{ clipPath: `inset(${sl.top}% 0 ${100 - sl.bottom}% 0)`, "--closed-y": `${sl.closedY}px`, "--depth": `${sl.depth}px`, "--slice-index": i } as CSSProperties}>
            <img src={layers} alt="" />
          </div>
        ))}
      </div>
      <Embers />
    </div>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="font-display text-sm font-extrabold italic uppercase text-brand">{children}</p>;
}

function Card({ i, onAdd }: { i: Item; onAdd: (item: Item) => void }) {
  return (
    <article className="group overflow-hidden rounded-xl border border-border bg-card">
      <div className="relative aspect-[4/3] overflow-hidden">
        {i.id && <Link to="/lanche/$id" params={{ id: i.id }} aria-label={`Ver ${i.name}`} className="absolute inset-0 z-10 focus-visible:ring-2 focus-visible:ring-ring" />}
        {i.img ? <img src={i.img} alt={`${i.name}, imagem conceitual`} loading="lazy" width={800} height={600} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" /> : <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-secondary/70 text-muted-foreground"><ShoppingBag className="h-9 w-9 opacity-40" /><span className="text-xs font-bold uppercase tracking-widest">Foto em breve</span></div>}
        {i.tag && <span className="absolute left-3 top-3 rounded-full bg-primary px-3 py-1 text-xs font-bold uppercase text-primary-foreground">{i.tag}</span>}
      </div>
      <div className="p-5">
        <h3 className="font-display text-2xl font-extrabold uppercase">{i.id ? <Link to="/lanche/$id" params={{ id: i.id }} className="hover:text-brand">{i.name}</Link> : i.name}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{i.desc}</p>
        {i.ingredients && <p className="mt-2 text-xs text-muted-foreground"><strong className="text-foreground">Ingredientes:</strong> {i.ingredients}</p>}
        {i.accompaniments && <p className="mt-1 text-xs text-muted-foreground"><strong className="text-foreground">Acompanha:</strong> {i.accompaniments}</p>}
        {i.id && <Button asChild variant="link" className="mt-2 h-11 px-0"><Link to="/lanche/$id" params={{ id: i.id }}>Ver detalhes <ArrowRight /></Link></Button>}
        <div className="mt-4 flex items-center justify-between">
          <strong className="text-lg text-brand">{i.price}</strong>
          <button type="button" onClick={() => onAdd(i)} className="rounded-full bg-primary px-5 py-3 text-xs font-bold uppercase text-primary-foreground transition hover:bg-primary/90">Adicionar ao carrinho</button>
        </div>
      </div>
    </article>
  );
}

function Index() {
  const [tab, setTab] = useState("Burgers");
  const [open, setOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<{ name: string; price: number; quantity: number }[]>([]);
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [recordingOrder, setRecordingOrder] = useState(false);
  const [orderError, setOrderError] = useState("");
  const checkout = checkoutSchema.safeParse({ name: customerName, phone: customerPhone, address: deliveryAddress, paymentMethod });
  const addToCart = (item: Item) => {
    const price = Number(item.price.replace(/[^0-9,]/g, "").replace(",", "."));
    setCart(current => {
      const found = current.find(line => line.name === item.name);
      return found
        ? current.map(line => line.name === item.name ? { ...line, quantity: line.quantity + 1 } : line)
        : [...current, { name: item.name, price, quantity: 1 }];
    });
  };
  const changeQuantity = (name: string, delta: number) => setCart(current =>
    current.map(line => line.name === name ? { ...line, quantity: line.quantity + delta } : line).filter(line => line.quantity > 0)
  );
  const subtotal = cart.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const deliveryFee = cart.length ? 4 : 0;
  const total = subtotal + deliveryFee;
  const money = (value: number) => `R$ ${value.toFixed(2).replace(".", ",")}`;
  const finishOrder = () => {
    const lines = cart.map(line => `• ${line.quantity}x ${line.name} — ${money(line.price * line.quantity)}`).join("\n");
    if (!checkout.success || cart.length === 0) return;
    const message = `Olá! Quero finalizar meu pedido na Padilhas Burguer:\n\nEndereço de entrega: ${deliveryAddress.trim()}\n\n${lines}\n\nSubtotal: ${money(subtotal)}\nTaxa de entrega: ${money(deliveryFee)}\nTOTAL: ${money(total)}`;
    window.open(customerOrderLink(checkout.data, message), "_blank", "noopener,noreferrer");
    void recordOrder({ data: { name: customerName, phone: customerPhone, paymentMethod: checkout.data.paymentMethod, items: cart.map(l => ({ name: l.name, quantity: l.quantity, price: l.price })), total } }).catch(() => undefined);
  };
  const { data } = useSuspenseQuery(catalogQuery);
  const catalog: Record<string, Item[]> = Object.fromEntries(data.categories.map(cat => [cat.name, data.products.filter(p=>p.category_id===cat.id).map(p=>({id:p.id,name:p.name,desc:p.description,ingredients:p.ingredients,accompaniments:p.accompaniments,price:`R$ ${(Number(p.price) - (p.name.trim().toLowerCase().includes("combo gg") ? 4 : 0)).toFixed(2).replace('.',',')}`, ...(p.tag?{tag:p.tag}:{}), ...(resolvePhoto(p.image_path,data.images)?{img:resolvePhoto(p.image_path,data.images) ?? ""}:{})}))]));
  const visibleTab = catalog[tab] ? tab : Object.keys(catalog)[0] ?? "";
  const galleryPhotos = [
    { id: "padilhas", name: "Padilhas Burguer", src: hero },
    { id: "cheddar-bacon", name: "Cheddar Bacon", src: bacon },
    { id: "bbq-onion", name: "BBQ Onion", src: bbq },
    { id: "mushroom", name: "Mushroom Burger", src: mushroom },
  ];
  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      elements.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const io = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
      }
    }), {
      threshold: 0.01,
      rootMargin: "0px 0px 100px 0px",
    });

    document.documentElement.classList.add("reveal-ready");
    elements.forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      document.documentElement.classList.remove("reveal-ready");
    };
  }, []);
  const links = [["Início", "inicio"], ["Cardápio", "cardapio"], ["Sobre", "historia"], ["Galeria", "galeria"], ["Contato", "contato"]];
  return (
    <div className="min-h-screen overflow-x-hidden bg-background">
      <header className="fixed left-3 right-3 top-3 z-50 mx-auto flex w-[calc(100%-1.5rem)] max-w-6xl flex-wrap items-center justify-between rounded-3xl border border-border bg-background/95 px-4 py-2 shadow-lg backdrop-blur-md sm:px-6 sm:py-3">
        <a href="#inicio" aria-label="Padilhas Burguer — início" className="flex shrink-0 items-center">
          <img src={logo} alt="Logo Padilhas Burguer" width={64} height={64} className="h-12 w-12 object-contain sm:h-14 sm:w-14" />
        </a>
        <nav className="hidden gap-8 text-xs font-bold uppercase text-muted-foreground md:flex">
          {links.map(([l, id]) => (
            <a key={id} href={`#${id}`} className="hover:text-brand">{l}</a>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-4">
          <button type="button" onClick={() => setCartOpen(true)} aria-label={`Abrir carrinho com ${cart.reduce((n, line) => n + line.quantity, 0)} itens`} className="relative flex items-center gap-2 rounded-full border border-border px-3 py-2 text-xs font-bold uppercase"><ShoppingBag className="h-5 w-5" /><span className="hidden sm:inline">Carrinho</span>{cart.reduce((n, line) => n + line.quantity, 0) > 0 && <span className="absolute -right-1 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] text-primary-foreground">{cart.reduce((n, line) => n + line.quantity, 0)}</span>}</button>
          <a href="#cardapio" className={`${btn} bg-primary px-4 py-2 text-xs text-primary-foreground hover:bg-primary/90 sm:px-6 sm:text-sm`}>Fazer pedido <ArrowRight className="hidden h-4 w-4 sm:block" /></a>
          <button type="button" aria-label={open ? "Fechar menu" : "Abrir menu"} aria-expanded={open} onClick={() => setOpen(!open)} className="flex h-11 w-11 items-center justify-center rounded-full border border-border md:hidden">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {open && (
          <nav className="flex w-full flex-col py-2 md:hidden">
            {links.map(([l, id]) => (
              <a key={id} href={`#${id}`} onClick={() => setOpen(false)} className="border-t border-border py-3 text-sm font-bold uppercase hover:text-brand">{l}</a>
            ))}
          </nav>
        )}
      </header>
      <div aria-hidden="true" className="h-20 md:h-24" />

      <section id="inicio" className="relative" style={{ backgroundImage: "var(--glow)" }}>
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-20 md:grid-cols-2 md:py-28">
          <div className="hero-copy-in">
            <Eyebrow>Hambúrgueres cheios de sabor</Eyebrow>
            <h1 className={`${display} mt-4 text-7xl md:text-9xl`}>Padilhas <span className="text-brand">Burguer</span></h1>
            <h2 className="font-display mt-2 text-4xl font-extrabold uppercase leading-none md:text-5xl">O hambúrguer que merece sua fome.</h2>
            <p className="mt-6 max-w-md text-lg text-muted-foreground">Carne na chapa, ingredientes de verdade e sabor que fica na memória.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="#cardapio" className={`${btn} justify-center bg-primary text-primary-foreground hover:bg-primary/90`}>Ver cardápio <ArrowRight className="h-4 w-4" /></a>
              <WhatsAppOrderButton message={orderMessage} className={`${btn} h-auto justify-center border border-border bg-background text-foreground hover:bg-accent`}>Fazer pedido <ArrowRight className="h-4 w-4" /></WhatsAppOrderButton>
            </div>
          </div>
          <div className="hero-image-in relative -mx-6 h-[390px] md:mx-0 md:h-[600px]">
            <BurgerStage />
            <p className={`${display} ember-float absolute right-4 top-4 z-10 text-3xl text-brand sm:text-4xl md:text-5xl`}>Sabor<br />em cada<br />camada!</p>
          </div>
        </div>
        <div data-reveal className="mx-6 grid max-w-6xl grid-cols-1 overflow-hidden rounded-xl border border-border bg-card sm:grid-cols-2 lg:grid-cols-4 xl:mx-auto">
          {features.map(({ icon: Icon, t, d }) => (
            <div key={t} className="flex items-center gap-4 border-border p-6 lg:border-r last:border-r-0">
              <Icon className="h-9 w-9 shrink-0 text-brand" />
              <div><h3 className="text-sm font-bold uppercase">{t}</h3><p className="text-xs text-muted-foreground">{d}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section id="cardapio" data-reveal className="mx-auto max-w-6xl px-6 py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div><Eyebrow>Destaques do nosso</Eyebrow><h2 className={`${display} text-6xl sm:text-7xl`}>Cardápio</h2></div>
          <div className="-mx-6 flex w-[calc(100%+3rem)] gap-2 overflow-x-auto px-6 text-xs font-bold uppercase sm:mx-0 sm:w-auto sm:gap-6 sm:border-b sm:border-border sm:px-0">
            {Object.keys(catalog).map((k) => (
              <button key={k} onClick={() => setTab(k)} className={`shrink-0 rounded-full px-4 py-2.5 sm:rounded-none sm:px-0 sm:pb-3 ${visibleTab === k ? "bg-primary text-primary-foreground sm:border-b-2 sm:border-primary sm:bg-transparent sm:text-brand" : "border border-border text-muted-foreground sm:border-0"}`}>{k}</button>
            ))}
          </div>
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{(catalog[visibleTab] ?? []).map((i) => <Card key={i.name} i={i} onAdd={addToCart} />)}</div>
      </section>

      <section data-reveal className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 md:grid-cols-2">
        <img src={hero} alt="Hambúrguer Padilhas Burguer, imagem conceitual" loading="lazy" width={800} height={800} className="aspect-square w-full rounded-xl object-cover" />
        <div>
          <Eyebrow>Uma verdadeira</Eyebrow>
          <h2 className={`${display} text-6xl`}>Experiência</h2>
          <p className="mt-6 text-lg text-muted-foreground">Aqui, cada ingrediente tem um propósito. Da seleção da carne ao toque final do molho, tudo é pensado para entregar o melhor sabor em cada mordida.</p>
          <a href="#historia" className={`${btn} mt-8 border border-border hover:bg-accent`}>Conheça nossa história <ArrowRight className="h-4 w-4" /></a>
        </div>
      </section>

      <section id="historia" data-reveal className="relative my-16 overflow-hidden">
        <div className="grill-reveal">
          <img src={grill} alt="Carne na chapa, imagem conceitual" loading="lazy" width={1600} height={900} className="h-full w-full object-cover opacity-40" />
        </div>
        <Embers count={9} />
        <div className="relative mx-auto max-w-6xl px-6 py-32">
          <Eyebrow>Nossa chapa</Eyebrow>
          <h2 className={`${display} max-w-2xl text-6xl`}>Mais que uma hamburgueria, uma paixão.</h2>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">Na Padilhas Burguer, o fogo encontra ingredientes selecionados para criar camadas de sabor. Uma experiência direta, intensa e preparada com cuidado.</p>
        </div>
      </section>

      <section id="contato" data-reveal className="relative mx-6 my-16 overflow-hidden rounded-2xl lg:mx-auto lg:max-w-6xl">
        <img src={fries} alt="Batatas douradas, imagem conceitual" loading="lazy" width={1600} height={700} className="absolute inset-0 h-full w-full object-cover opacity-50" />
        <div className="relative px-6 py-16 sm:px-10 sm:py-20">
          <h2 className={`${display} text-6xl`}>Bateu a fome?</h2>
          <p className="mt-3 text-lg">Seu próximo burger está a poucos cliques.</p>
          <WhatsAppOrderButton message={orderMessage} className={`${btn} mt-8 h-auto bg-primary text-primary-foreground hover:bg-primary/90`}>Pedir agora <ArrowRight className="h-4 w-4" /></WhatsAppOrderButton>
        </div>
      </section>

      <section id="galeria" data-reveal className="mx-auto max-w-6xl px-6 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><Eyebrow>Galeria</Eyebrow><h2 className={`${display} max-w-xl text-5xl`}>Momentos que valem a pena compartilhar.</h2></div>
          <Button asChild variant="outline" className={`${btn} h-auto`}><a href="https://www.instagram.com/padilhasburguer/" target="_blank" rel="noopener noreferrer">Ver galeria <ArrowRight className="h-4 w-4" /></a></Button>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
          {galleryPhotos.map(photo => (
            <img key={photo.id} src={photo.src} alt={photo.name} loading="lazy" width={600} height={600} className="aspect-square w-full rounded-xl object-cover" />
          ))}
        </div>
      </section>

      {cartOpen && <div className="fixed inset-0 z-[80] bg-black/60" role="presentation" onClick={() => setCartOpen(false)}>
        <aside role="dialog" aria-modal="true" aria-label="Carrinho de compras" onClick={event => event.stopPropagation()} className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col overflow-y-auto bg-background p-5 shadow-2xl sm:p-7">
          <div className="flex items-center justify-between border-b border-border pb-5"><div><p className="text-xs font-bold uppercase tracking-widest text-brand">Seu pedido</p><h2 className="font-display text-3xl font-black uppercase">Carrinho</h2></div><button type="button" onClick={() => setCartOpen(false)} aria-label="Fechar carrinho" className="rounded-full border border-border p-3"><X className="h-5 w-5" /></button></div>
          {cart.length === 0 ? <div className="flex flex-1 flex-col items-center justify-center text-center"><ShoppingBag className="h-12 w-12 text-muted-foreground" /><p className="mt-4 font-bold uppercase">Seu carrinho está vazio</p><p className="mt-2 text-sm text-muted-foreground">Adicione seus hambúrgueres favoritos para começar.</p><button type="button" onClick={() => setCartOpen(false)} className="mt-6 rounded-full bg-primary px-6 py-3 text-sm font-bold uppercase text-primary-foreground">Ver cardápio</button></div> : <>
            <div className="shrink-0 space-y-4 py-5">{cart.map(line => <div key={line.name} className="flex items-center justify-between gap-3 border-b border-border pb-4"><div className="min-w-0"><p className="font-bold">{line.name}</p><p className="mt-1 text-sm text-brand">{money(line.price)} cada</p><p className="mt-1 text-sm font-semibold">{money(line.price * line.quantity)}</p></div><div className="flex shrink-0 items-center gap-2"><button type="button" aria-label={`Diminuir ${line.name}`} onClick={() => changeQuantity(line.name, -1)} className="rounded-full border border-border p-2"><Minus className="h-4 w-4" /></button><span className="w-5 text-center text-sm font-bold">{line.quantity}</span><button type="button" aria-label={`Aumentar ${line.name}`} onClick={() => changeQuantity(line.name, 1)} className="rounded-full border border-border p-2"><Plus className="h-4 w-4" /></button><button type="button" aria-label={`Remover ${line.name}`} onClick={() => setCart(current => current.filter(item => item.name !== line.name))} className="ml-1 rounded-full p-2 text-destructive"><Trash2 className="h-4 w-4" /></button></div></div>)}</div>
            <form onSubmit={event => { event.preventDefault(); finishOrder(); }} className="space-y-3 border-t border-border pt-5"><CustomerFields name={customerName} phone={customerPhone} onNameChange={setCustomerName} onPhoneChange={setCustomerPhone} /><PaymentField value={paymentMethod} onChange={setPaymentMethod} />{customerPhone && !checkoutSchema.shape.phone.safeParse(customerPhone).success && <p role="status" className="text-sm text-destructive">Informe um telefone válido com DDD.</p>}<div className="space-y-2"><label htmlFor="delivery-address" className="text-sm font-bold">Endereço de entrega <span className="text-destructive">*</span></label><textarea id="delivery-address" required maxLength={500} value={deliveryAddress} onChange={event => setDeliveryAddress(event.target.value)} placeholder="Rua, número, bairro, complemento e ponto de referência" rows={3} className="w-full resize-none rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20" /><p className="text-xs text-muted-foreground">Obrigatório para enviar seu pedido.</p></div><div className="flex justify-between text-sm"><span className="text-muted-foreground">Subtotal</span><span>{money(subtotal)}</span></div><div className="flex justify-between text-sm"><span className="text-muted-foreground">Taxa de entrega</span><span>{money(deliveryFee)}</span></div><div className="flex justify-between border-t border-border pt-3 text-lg font-black"><span>Total</span><span className="text-brand">{money(total)}</span></div><Button type="submit" disabled={!checkout.success} className="flex h-auto min-h-12 w-full items-center justify-center gap-2 whitespace-normal rounded-full bg-primary px-6 py-4 text-sm font-extrabold uppercase text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"><MessageCircle className="h-5 w-5" />Finalizar pelo WhatsApp</Button><p className="text-center text-xs text-muted-foreground">O pedido completo e o total serão enviados para o WhatsApp da empresa.</p></form>
          </>}
        </aside>
      </div>}

      <footer className="border-t border-border pb-28 pt-10 md:pb-10 text-center text-sm text-muted-foreground">
        <p className="font-display text-2xl font-black italic text-foreground">PADILHAS <span className="text-brand">BURGUER</span></p>
        <p className="mt-2">© {new Date().getFullYear()} Padilhas Burguer. Hambúrgueres e muito sabor<Link to="/central" aria-label="Área restrita" className="cursor-default text-muted-foreground no-underline">.</Link></p>
      </footer>

    </div>
  );
}
