import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Menu, X, MessageCircle, ArrowRight, Beef, Wheat, Sparkles, Flame, ShoppingBag, Star } from "lucide-react";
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
  head: () => ({
    meta: [
      { title: "Padilhas Burguer — Hambúrgueres artesanais" },
      { name: "description", content: "Carne na brasa, ingredientes de verdade e sabor que fica na memória." },
    ],
  }),
  component: Index,
});

const WA = "https://wa.me/5511987654321?text=";
const wa = (t: string) => WA + encodeURIComponent(t);
const orderLink = wa("Olá! Quero fazer um pedido na Padilhas Burguer.");

type Item = { name: string; desc: string; price: string; img?: string; tag?: string; ingredients?: string; accompaniments?: string };
const CATALOG_STORAGE_KEY = "padilhas-catalog-v1";
const CATEGORIES_KEY = "padilhas-categories-v1";
const HIDDEN_CATEGORIES_KEY = "padilhas-hidden-categories-v1";
const HIDDEN_PRODUCTS_KEY = "padilhas-hidden-products-v1";
const menu: Record<string, Item[]> = {
  Burgers: [
    { name: "Padilhas Burguer", desc: "Blend artesanal 160g, cheddar, bacon crocante, cebola roxa e molho especial da casa.", price: "R$ 32,90", img: hero, tag: "Mais pedido" },
    { name: "Cheddar Bacon", desc: "Blend artesanal 160g, cheddar duplo, bacon crocante e maionese defumada.", price: "R$ 36,90", img: bacon },
    { name: "BBQ Onion", desc: "Blend 160g, cheddar, bacon, cebola caramelizada e molho barbecue.", price: "R$ 34,90", img: bbq },
    { name: "Mushroom Burger", desc: "Blend artesanal, queijo prato, cogumelos salteados e molho especial.", price: "R$ 39,90", img: mushroom },
    { name: "Spicy Burger", desc: "Blend 160g, cheddar, pimenta, jalapeño e molho picante da casa.", price: "R$ 34,90", img: spicy, tag: "Novo" },
  ],
  Acompanhamentos: [
    { name: "Batata na Brasa", desc: "Batata rústica crocante com sal e alecrim.", price: "R$ 18,90", img: fries },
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
  { icon: Beef, t: "Carne artesanal", d: "Selecionada e preparada na brasa." },
  { icon: Wheat, t: "Pão fresco", d: "Produzido diariamente para mais sabor." },
  { icon: Sparkles, t: "Ingredientes selecionados", d: "Qualidade em cada detalhe." },
  { icon: Flame, t: "Feito na brasa", d: "O verdadeiro sabor do fogo." },
];
const reviews = [
  "O hambúrguer é absurdo de bom! A carne tem muito sabor e o bacon é crocante na medida.",
  "Ambiente muito bonito, atendimento excelente e o lanche chegou perfeito.",
  "O cheddar e o molho da casa fazem muita diferença em cada mordida.",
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

function Card({ i }: { i: Item }) {
  return (
    <article className="group overflow-hidden rounded-xl border border-border bg-card">
      <div className="relative aspect-[4/3] overflow-hidden">
        {i.img ? <img src={i.img} alt={`${i.name}, imagem conceitual`} loading="lazy" width={800} height={600} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" /> : <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-secondary/70 text-muted-foreground"><ShoppingBag className="h-9 w-9 opacity-40" /><span className="text-xs font-bold uppercase tracking-widest">Foto em breve</span></div>}
        {i.tag && <span className="absolute left-3 top-3 rounded-full bg-primary px-3 py-1 text-xs font-bold uppercase text-primary-foreground">{i.tag}</span>}
      </div>
      <div className="p-5">
        <h3 className="font-display text-2xl font-extrabold uppercase">{i.name}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{i.desc}</p>
        {i.ingredients && <p className="mt-2 text-xs text-muted-foreground"><strong className="text-foreground">Ingredientes:</strong> {i.ingredients}</p>}
        {i.accompaniments && <p className="mt-1 text-xs text-muted-foreground"><strong className="text-foreground">Acompanha:</strong> {i.accompaniments}</p>
        <div className="mt-4 flex items-center justify-between">
          <strong className="text-lg text-brand">{i.price}</strong>
          <a href={wa(`Olá! Quero pedir ${i.name}.`)} target="_blank" rel="noreferrer" className="rounded-full border border-border px-5 py-3 text-xs font-bold uppercase hover:bg-primary hover:text-primary-foreground">Adicionar</a>
        </div>
      </div>
    </article>
  );
}

function Index() {
  const [tab, setTab] = useState("Burgers");
  const [open, setOpen] = useState(false);
  const [catalog, setCatalog] = useState<Record<string, Item[]>>({ ...menu, Combos: combos });
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CATALOG_STORAGE_KEY) || "{}") as Record<string, { name: string; desc?: string; ingredients?: string; accompaniments?: string; price: string }[]>;
      const extraCategories = JSON.parse(localStorage.getItem(CATEGORIES_KEY) || "[]") as string[];
      const hiddenCategories = JSON.parse(localStorage.getItem(HIDDEN_CATEGORIES_KEY) || "[]") as string[];
      const hiddenProducts = JSON.parse(localStorage.getItem(HIDDEN_PRODUCTS_KEY) || "[]") as string[];
      if (Object.keys(saved).length || extraCategories.length || hiddenCategories.length || hiddenProducts.length) {
        setCatalog((current) => {
          const next = { ...current };
          for (const category of extraCategories) if (!next[category]) next[category] = [];
          for (const [category, items] of Object.entries(saved)) {
            next[category] = [...(next[category] || [])];
            for (const item of items) {
              const existingIndex = next[category].findIndex((current) => current.name.toLowerCase() === item.name.toLowerCase());
              const updated: Item = { name: item.name, desc: item.desc || "", ingredients: item.ingredients, accompaniments: item.accompaniments, price: item.price, img: item.img };
              if (existingIndex >= 0) next[category][existingIndex] = { ...next[category][existingIndex], ...updated, img: item.img || next[category][existingIndex].img };
              else next[category].push(updated);
            }
          }
          for (const category of hiddenCategories) delete next[category];
          for (const [category, items] of Object.entries(next)) next[category] = items.filter((item) => !hiddenProducts.includes(`${category}::${item.name}`));
          return next;
        });
      }
    } catch (error) { console.error("Não foi possível carregar o cardápio salvo.", error); }
  }, []);
  useEffect(() => {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); }
    }), { threshold: 0.12 });
    document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  const links = [["Início", "inicio"], ["Cardápio", "cardapio"], ["Sobre", "historia"], ["Galeria", "galeria"], ["Contato", "contato"]];
  return (
    <div className="min-h-screen overflow-x-hidden bg-background">
      <header className="sticky top-3 z-50 mx-3 mt-3 flex max-w-6xl flex-wrap items-center justify-between rounded-3xl border border-border bg-background/90 px-4 py-2 backdrop-blur-md sm:px-6 sm:py-3 xl:mx-auto">
        <a href="#inicio" aria-label="Padilhas Burguer — início" className="flex shrink-0 items-center">
          <img src={logo} alt="Logo Padilhas Burguer" width={64} height={64} className="h-12 w-12 object-contain sm:h-14 sm:w-14" />
        </a>
        <nav className="hidden gap-8 text-xs font-bold uppercase text-muted-foreground md:flex">
          {links.map(([l, id]) => (
            <a key={id} href={`#${id}`} className="hover:text-brand">{l}</a>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-4">
          <ShoppingBag className="hidden h-5 w-5 sm:block" />
          <a href={orderLink} target="_blank" rel="noreferrer" className={`${btn} bg-primary px-4 py-2 text-xs text-primary-foreground hover:bg-primary/90 sm:px-6 sm:text-sm`}>Fazer pedido <ArrowRight className="hidden h-4 w-4 sm:block" /></a>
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

      <section id="inicio" className="relative" style={{ backgroundImage: "var(--glow)" }}>
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-20 md:grid-cols-2 md:py-28">
          <div className="hero-copy-in">
            <Eyebrow>Hambúrgueres artesanais</Eyebrow>
            <h1 className={`${display} mt-4 text-7xl md:text-9xl`}>Padilhas <span className="text-brand">Burguer</span></h1>
            <h2 className="font-display mt-2 text-4xl font-extrabold uppercase leading-none md:text-5xl">O hambúrguer que merece sua fome.</h2>
            <p className="mt-6 max-w-md text-lg text-muted-foreground">Carne na brasa, ingredientes de verdade e sabor que fica na memória.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="#cardapio" className={`${btn} justify-center bg-primary text-primary-foreground hover:bg-primary/90`}>Ver cardápio <ArrowRight className="h-4 w-4" /></a>
              <a href={orderLink} target="_blank" rel="noreferrer" className={`${btn} justify-center border border-border hover:bg-accent`}>Fazer pedido <ArrowRight className="h-4 w-4" /></a>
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
            {Object.keys(catalog).filter((k) => k !== "Combos").map((k) => (
              <button key={k} onClick={() => setTab(k)} className={`shrink-0 rounded-full px-4 py-2.5 sm:rounded-none sm:px-0 sm:pb-3 ${tab === k ? "bg-primary text-primary-foreground sm:border-b-2 sm:border-primary sm:bg-transparent sm:text-brand" : "border border-border text-muted-foreground sm:border-0"}`}>{k}</button>
            ))}
          </div>
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{(catalog[tab] ?? []).map((i) => <Card key={i.name} i={i} />)}</div>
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
          <img src={grill} alt="Carne na brasa, imagem conceitual" loading="lazy" width={1600} height={900} className="h-full w-full object-cover opacity-40" />
        </div>
        <Embers count={9} />
        <div className="relative mx-auto max-w-6xl px-6 py-32">
          <Eyebrow>Nossa brasa</Eyebrow>
          <h2 className={`${display} max-w-2xl text-6xl`}>Mais que uma hamburgueria, uma paixão.</h2>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">Na Padilhas Burguer, o fogo encontra ingredientes selecionados para criar camadas de sabor. Uma experiência direta, intensa e preparada com cuidado.</p>
        </div>
      </section>

      <section data-reveal className="mx-auto max-w-6xl px-6 py-16">
        <Eyebrow>Combos especiais</Eyebrow>
        <h2 className={`${display} text-6xl`}>Escolha o seu favorito</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">{(catalog.Combos ?? combos).map((i) => <Card key={i.name} i={i} />)}</div>
      </section>

      <section id="contato" data-reveal className="relative mx-6 my-16 overflow-hidden rounded-2xl lg:mx-auto lg:max-w-6xl">
        <img src={fries} alt="Batatas e brasas, imagem conceitual" loading="lazy" width={1600} height={700} className="absolute inset-0 h-full w-full object-cover opacity-50" />
        <div className="relative px-6 py-16 sm:px-10 sm:py-20">
          <h2 className={`${display} text-6xl`}>Bateu a fome?</h2>
          <p className="mt-3 text-lg">Seu próximo burger está a poucos cliques.</p>
          <a href={orderLink} target="_blank" rel="noreferrer" className={`${btn} mt-8 bg-primary text-primary-foreground hover:bg-primary/90`}>Pedir agora <ArrowRight className="h-4 w-4" /></a>
        </div>
      </section>

      <section id="galeria" data-reveal className="mx-auto max-w-6xl px-6 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><Eyebrow>Galeria</Eyebrow><h2 className={`${display} max-w-xl text-5xl`}>Momentos que valem a pena compartilhar.</h2></div>
          <a href="https://instagram.com/brasa77burger" target="_blank" rel="noreferrer" className={`${btn} border border-border hover:bg-accent`}>Ver galeria <ArrowRight className="h-4 w-4" /></a>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
          {[hero, bacon, grill, spicy].map((src, n) => (
            <img key={n} src={src} alt={`Galeria Padilhas Burguer ${n + 1}, imagem conceitual`} loading="lazy" width={600} height={600} className="aspect-square w-full rounded-xl object-cover" />
          ))}
        </div>
      </section>

      <section data-reveal className="mx-auto max-w-6xl px-6 py-16">
        <Eyebrow>Depoimentos demonstrativos</Eyebrow>
        <h2 className={`${display} text-5xl`}>O que nossos clientes poderiam dizer</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {reviews.map((r) => (
            <blockquote key={r} className="rounded-xl border border-border bg-card p-6">
              <div className="flex gap-1 text-brand">{Array.from({ length: 5 }).map((_, k) => <Star key={k} className="h-4 w-4 fill-current" />)}</div>
              <p className="mt-4 text-muted-foreground">“{r}”</p>
            </blockquote>
          ))}
        </div>
      </section>

      <footer className="border-t border-border pb-28 pt-10 md:pb-10 text-center text-sm text-muted-foreground">
        <p className="font-display text-2xl font-black italic text-foreground">PADILHAS <span className="text-brand">BURGUER</span></p>
        <p className="mt-2">© {new Date().getFullYear()} Padilhas Burguer. Hambúrgueres artesanais.</p>
        <a href="/central" className="mt-6 inline-flex items-center justify-center gap-3 rounded-full border border-primary bg-primary px-7 py-3.5 text-sm font-extrabold uppercase tracking-wider text-primary-foreground shadow-lg shadow-primary/20 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">Acessar central de controle <ArrowRight className="h-4 w-4" /></a>
      </footer>

      <a href={orderLink} target="_blank" rel="noreferrer" className="fixed inset-x-4 bottom-4 z-50 flex items-center justify-center gap-2 rounded-full bg-primary py-4 text-sm font-bold uppercase text-primary-foreground shadow-2xl md:hidden">
        <MessageCircle className="h-5 w-5" /> Pedir pelo WhatsApp
      </a>
    </div>
  );
}
