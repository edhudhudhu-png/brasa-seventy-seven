import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { ArrowLeft, FileImage, LoaderCircle, Plus, Save, Trash2, Upload, X, List, Tags } from "lucide-react";
import { menu, combos } from "./index";

export const Route = createFileRoute("/central")({
  head: () => ({ meta: [{ title: "Central de controle — Padilhas Burguer" }] }),
  component: CatalogControl,
});

type DraftItem = { id: string; name: string; description: string; ingredients: string; accompaniments: string; price: string; category: string; img?: string };
type StoredItem = { name: string; desc: string; ingredients?: string; accompaniments?: string; price: string; img?: string; category?: string };
type CatalogMap = Record<string, StoredItem[]>;
declare global { interface Window { Tesseract?: { recognize: (image: File, language: string, options?: object) => Promise<{ data: { text: string } }> } } }

const STORAGE_KEY = "padilhas-catalog-v1";
const CATEGORIES_KEY = "padilhas-categories-v1";
const HIDDEN_CATEGORIES_KEY = "padilhas-hidden-categories-v1";
const HIDDEN_PRODUCTS_KEY = "padilhas-hidden-products-v1";
const DEFAULT_CATEGORIES = [...Object.keys(menu), "Combos", "Sobremesas"];

function parsePrice(line: string) {
  const match = line.match(/(?:R\$\s*)?\d{1,3}(?:[.,]\d{2})/);
  return match?.[0]?.replace(/R\$\s*/, "").replace(",", ".") ?? "";
}
function parseItems(text: string, category: string): DraftItem[] {
  const lines = text.split(/\r?\n/).map((line) => line.replace(/\s+/g, " ").trim()).filter(Boolean);
  const found: DraftItem[] = [];
  for (let i = 0; i < lines.length; i++) {
    const price = parsePrice(lines[i]);
    if (!price) continue;
    const inlineName = lines[i].replace(/(?:R\$\s*)?\d{1,3}(?:[.,]\d{2})/g, "").replace(/[•|–—-]/g, " ").trim();
    const previous = lines[i - 1] ?? "";
    const name = (inlineName.length >= 3 ? inlineName : previous).replace(/\s{2,}/g, " ").trim();
    if (!name || name.length < 3 || /^\d+$/.test(name)) continue;
    const details = lines.slice(Math.max(0, i - 4), i).filter((line) => line !== name && !parsePrice(line));
    const ingredientLines = details.filter((line) => /ingrediente|blend|queijo|bacon| cheddar|alface|tomate|molho|cebola|p[aã]o|carne|frango|calabresa|presunto/i.test(line));
    const accompanimentLines = details.filter((line) => /acompanha|acompanhamento|batata|fritas|anel de cebola|porção|porcao|molho extra|bebida/i.test(line));
    const ingredients = ingredientLines.join(", ");
    const accompaniments = accompanimentLines.join(", ");
    const description = details.filter((line) => !ingredientLines.includes(line) && !accompanimentLines.includes(line)).join(" ");
    if (found.some((item) => item.name.toLowerCase() === name.toLowerCase() && item.price === price)) continue;
    found.push({ id: crypto.randomUUID(), name, description, ingredients, accompaniments, price, category });
  }
  return found;
}

async function compressProductImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Selecione um arquivo de imagem válido.");
  const source = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(source.width, source.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(source.width * scale);
  canvas.height = Math.round(source.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Não foi possível processar a foto.");
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  source.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}

async function loadOcr() {
  if (window.Tesseract) return window.Tesseract;
  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-tesseract="true"]');
    if (existing) { existing.addEventListener("load", () => resolve(), { once: true }); existing.addEventListener("error", () => reject(new Error("Não foi possível carregar o leitor de imagens.")), { once: true }); return; }
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
    script.async = true;
    script.dataset.tesseract = "true";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Não foi possível carregar o leitor de imagens."));
    document.head.appendChild(script);
  });
  if (!window.Tesseract) throw new Error("Leitor de imagens indisponível.");
  return window.Tesseract;
}

function CatalogControl() {
  const [category, setCategory] = useState("Burgers");
  const [categories, setCategories] = useState<string[]>(() => { try { return [...new Set([...DEFAULT_CATEGORIES, ...JSON.parse(localStorage.getItem(CATEGORIES_KEY) || "[]")])]; } catch { return DEFAULT_CATEGORIES; } });
  const [savedCatalog, setSavedCatalog] = useState<CatalogMap>(() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); } catch { return {}; } });
  const [hiddenCategories, setHiddenCategories] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(HIDDEN_CATEGORIES_KEY) || "[]"); } catch { return []; } });
  const [hiddenProducts, setHiddenProducts] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(HIDDEN_PRODUCTS_KEY) || "[]"); } catch { return []; } });
  const [newCategory, setNewCategory] = useState("");
  const [drafts, setDrafts] = useState<DraftItem[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [message, setMessage] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const total = useMemo(() => drafts.length, [drafts]);
  const existingProducts = useMemo(() => {
    const base: CatalogMap = { ...menu, Combos: combos };
    for (const [key, items] of Object.entries(savedCatalog)) base[key] = [...(base[key] || []), ...items.filter((item) => !(base[key] || []).some((old) => old.name.toLowerCase() === item.name.toLowerCase()))];
    return Object.entries(base).filter(([cat]) => !hiddenCategories.includes(cat)).flatMap(([cat, items]) => items.filter((item) => !hiddenProducts.includes(`${cat}::${item.name}`)).map((item) => ({ ...item, category: cat })));
  }, [savedCatalog, hiddenCategories, hiddenProducts]);
  const removeProduct = (cat: string, name: string) => {
    const key = `${cat}::${name}`; const nextHidden = [...new Set([...hiddenProducts, key])];
    setHiddenProducts(nextHidden); localStorage.setItem(HIDDEN_PRODUCTS_KEY, JSON.stringify(nextHidden));
    const nextSaved = { ...savedCatalog, [cat]: (savedCatalog[cat] || []).filter((item) => item.name !== name) };
    setSavedCatalog(nextSaved); localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSaved));
  };
  const removeCategory = (cat: string) => {
    if (!window.confirm(`Excluir a categoria “${cat}” e ocultar todos os produtos dela?`)) return;
    const nextHidden = [...new Set([...hiddenCategories, cat])]; setHiddenCategories(nextHidden); localStorage.setItem(HIDDEN_CATEGORIES_KEY, JSON.stringify(nextHidden));
    const nextSaved = { ...savedCatalog }; delete nextSaved[cat]; setSavedCatalog(nextSaved); localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSaved));
    const nextCategories = categories.filter((item) => item !== cat); setCategories(nextCategories); localStorage.setItem(CATEGORIES_KEY, JSON.stringify(nextCategories.filter((item) => !DEFAULT_CATEGORIES.includes(item))));
    if (category === cat) setCategory(nextCategories.find((item) => !nextHidden.includes(item)) || "Burgers");
  };

  const updateDraft = (id: string, patch: Partial<DraftItem>) => setDrafts((items) => items.map((item) => item.id === id ? { ...item, ...patch } : item));
  const addCategory = () => {
    const name = newCategory.trim();
    if (!name) return;
    if (!categories.some((item) => item.toLowerCase() === name.toLowerCase())) {
      const next = [...categories, name]; setCategories(next);
      localStorage.setItem(CATEGORIES_KEY, JSON.stringify(next.filter((item) => !DEFAULT_CATEGORIES.includes(item))));
    }
    setHiddenCategories((items) => { const next = items.filter((item) => item !== name); localStorage.setItem(HIDDEN_CATEGORIES_KEY, JSON.stringify(next)); return next; });
    setCategory(name);
    setNewCategory("");
  };
  const chooseFiles = (selected: FileList | null) => {
    if (!selected) return;
    setFiles((items) => [...items, ...Array.from(selected).filter((file) => file.type.startsWith("image/"))]);
    setMessage("");
  };
  const readPrints = async () => {
    if (!files.length) return;
    setBusy(true); setMessage("");
    try {
      const ocr = await loadOcr();
      const extracted: DraftItem[] = [];
      for (let index = 0; index < files.length; index++) {
        setProgress(`Lendo print ${index + 1} de ${files.length}…`);
        const result = await ocr.recognize(files[index], "por+eng");
        extracted.push(...parseItems(result.data.text, category));
      }
      setDrafts((items) => [...items, ...extracted]);
      setFiles([]);
      if (inputRef.current) inputRef.current.value = "";
      setProgress("");
      setMessage(extracted.length ? `${extracted.length} produto(s) identificado(s). Confira nomes e preços antes de salvar.` : "Não encontrei produtos com preços legíveis. Você pode adicionar manualmente abaixo.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Falha ao ler os prints.");
      setProgress("");
    } finally { setBusy(false); }
  };
  const addManual = () => setDrafts((items) => [...items, { id: crypto.randomUUID(), name: "", description: "", ingredients: "", accompaniments: "", price: "", category }]);
  const setExistingPhoto = async (cat: string, name: string, file?: File) => {
    if (!file) return;
    try {
      const img = await compressProductImage(file);
      const next = { ...savedCatalog, [cat]: [...(savedCatalog[cat] || [])] };
      const index = next[cat].findIndex((item) => item.name === name);
      const current = existingProducts.find((item) => item.category === cat && item.name === name);
      const updated = { name, desc: current?.desc || "", price: current?.price || "", ...next[cat][index], img };
      if (index >= 0) next[cat][index] = updated; else next[cat].push(updated);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setSavedCatalog(next);
      setMessage("Foto atualizada com sucesso neste navegador.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Não foi possível salvar a foto."); }
  };
  const save = () => {
    const valid = drafts.filter((item) => item.name.trim() && item.price.trim());
    if (!valid.length) { setMessage("Preencha pelo menos o nome e o preço de um produto."); return; }
    let existing: Record<string, StoredItem[]> = {};
    try { existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); } catch { existing = {}; }
    for (const item of valid) {
      const list = existing[item.category] ?? [];
      const product: StoredItem = { name: item.name.trim(), desc: item.description.trim(), ingredients: item.ingredients.trim(), accompaniments: item.accompaniments.trim(), price: item.price.startsWith("R$") ? item.price : `R$ ${item.price}`, img: item.img };
      const duplicate = list.findIndex((saved) => saved.name.toLowerCase() === product.name.toLowerCase());
      if (duplicate >= 0) list[duplicate] = { ...list[duplicate], ...product, img: product.img ?? list[duplicate].img };
      else list.push(product);
      existing[item.category] = list;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
    setSavedCatalog(existing);
    setDrafts([]);
    setMessage(`${valid.length} produto(s) salvo(s) neste navegador. A prévia do cardápio será atualizada ao abrir a página inicial.`);
  };

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6">
      <div className="mx-auto max-w-5xl">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground transition hover:text-brand"><ArrowLeft className="h-4 w-4" /> Voltar ao site</Link>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-sm font-extrabold uppercase tracking-widest text-brand">Padilhas Burguer</p><h1 className="mt-2 font-display text-5xl font-black uppercase italic sm:text-6xl">Central de controle</h1><p className="mt-3 max-w-xl text-muted-foreground">Cadastre vários produtos de uma vez usando prints do catálogo ou adicione manualmente.</p></div>
          <div className="rounded-xl border border-border bg-card px-5 py-3"><p className="text-xs uppercase text-muted-foreground">Produtos para revisar</p><p className="text-3xl font-black tabular-nums">{total}</p></div>
        </div>

        <section className="mt-8 rounded-2xl border border-border bg-card p-5 sm:p-7">
          <h2 className="text-xl font-extrabold">1. Escolha a categoria</h2>
          <div className="mt-4 flex flex-wrap gap-2">{categories.map((item) => <button key={item} onClick={() => setCategory(item)} className={`rounded-full border px-4 py-2 text-sm font-bold transition ${category === item ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary"}`}>{item}</button>)}</div>
          <div className="mt-4 flex max-w-md gap-2"><input value={newCategory} onChange={(event) => setNewCategory(event.target.value)} onKeyDown={(event) => event.key === "Enter" && addCategory()} placeholder="Criar nova categoria" className="min-w-0 flex-1 rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary" /><button onClick={addCategory} className="inline-flex items-center gap-2 rounded-lg bg-secondary px-4 py-3 text-sm font-bold"><Plus className="h-4 w-4" /> Criar</button></div>
        </section>

        <section className="mt-5 rounded-2xl border border-border bg-card p-5 sm:p-7">
          <h2 className="text-xl font-extrabold">2. Envie os prints</h2>
          <p className="mt-1 text-sm text-muted-foreground">Envie um print por vez ou selecione vários de uma vez, inclusive em lotes separados. Os prints são usados somente para ler nomes, descrições e preços: as imagens não são cadastradas como fotos dos produtos. Se quiser, adicione fotos manualmente na revisão.</p>
          <button onClick={() => inputRef.current?.click()} className="mt-5 flex min-h-36 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-background p-6 text-center transition hover:border-primary"><Upload className="h-8 w-8 text-brand" /><span className="font-bold">Selecionar prints em lote</span><span className="text-xs text-muted-foreground">PNG, JPG ou WEBP · múltiplos arquivos</span></button>
          <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={(event) => chooseFiles(event.target.files)} />
          {files.length > 0 && <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><span className="text-sm font-semibold">{files.length} imagem(ns) selecionada(s)</span><button onClick={() => setFiles([])} className="text-sm text-muted-foreground underline">Limpar seleção</button></div>}
          {files.length > 0 && <div className="mt-4 flex flex-wrap gap-3">{files.map((file, index) => <div key={file.name + index} className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs"><FileImage className="h-4 w-4 text-brand" /><span className="max-w-48 truncate">{file.name}</span></div>)}</div>}
          <button disabled={!files.length || busy} onClick={readPrints} className="mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold uppercase text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">{busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <FileImage className="h-4 w-4" />}{busy ? progress : "Ler prints e identificar produtos"}</button>
          {message && <p className="mt-4 rounded-lg bg-secondary px-4 py-3 text-sm">{message}</p>}
        </section>

        <section className="mt-5 rounded-2xl border border-border bg-card p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-extrabold">3. Revise os produtos</h2><p className="mt-1 text-sm text-muted-foreground">Confira a leitura automática. Você pode corrigir qualquer informação.</p></div><button onClick={addManual} className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-bold"><Plus className="h-4 w-4" /> Adicionar manualmente</button></div>
          {drafts.length === 0 ? <div className="mt-5 rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">Seus produtos identificados aparecerão aqui.</div> : <div className="mt-5 space-y-4">{drafts.map((item, index) => <article key={item.id} className="rounded-xl border border-border bg-background p-4"><div className="mb-3 flex items-center justify-between"><span className="text-xs font-bold uppercase text-brand">Produto {index + 1}</span><button onClick={() => setDrafts((items) => items.filter((entry) => entry.id !== item.id))} aria-label="Remover produto" className="rounded-full p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 className="h-4 w-4" /></button></div><div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-bold uppercase text-muted-foreground">Foto do produto<input type="file" accept="image/*" onChange={async (event) => { const file = event.target.files?.[0]; if (file) { try { updateDraft(item.id, { img: await compressProductImage(file) }); } catch (error) { setMessage(error instanceof Error ? error.message : "Falha ao carregar foto."); } } }} className="mt-1 block w-full text-xs normal-case" />{item.img && <img src={item.img} alt={item.name || "Prévia do produto"} className="mt-2 h-24 w-32 rounded-lg object-cover" />}</label><label className="text-xs font-bold uppercase text-muted-foreground">Nome<input value={item.name} onChange={(event) => updateDraft(item.id, { name: event.target.value })} placeholder="Nome do produto" className="mt-1 w-full rounded-lg border border-border bg-card px-3 py-3 text-sm font-normal normal-case text-foreground outline-none focus:border-primary" /></label><label className="text-xs font-bold uppercase text-muted-foreground">Preço<input value={item.price} onChange={(event) => updateDraft(item.id, { price: event.target.value })} placeholder="Ex.: 29,90" className="mt-1 w-full rounded-lg border border-border bg-card px-3 py-3 text-sm font-normal normal-case text-foreground outline-none focus:border-primary" /></label><label className="text-xs font-bold uppercase text-muted-foreground">Ingredientes<input value={item.ingredients} onChange={(event) => updateDraft(item.id, { ingredients: event.target.value })} placeholder="Ex.: blend 160g, cheddar, bacon" className="mt-1 w-full rounded-lg border border-border bg-card px-3 py-3 text-sm font-normal normal-case text-foreground outline-none focus:border-primary" /></label><label className="text-xs font-bold uppercase text-muted-foreground">Acompanhamentos<input value={item.accompaniments} onChange={(event) => updateDraft(item.id, { accompaniments: event.target.value })} placeholder="Ex.: batata frita e molho da casa" className="mt-1 w-full rounded-lg border border-border bg-card px-3 py-3 text-sm font-normal normal-case text-foreground outline-none focus:border-primary" /></label><label className="text-xs font-bold uppercase text-muted-foreground">Categoria<select value={item.category} onChange={(event) => updateDraft(item.id, { category: event.target.value })} className="mt-1 w-full rounded-lg border border-border bg-card px-3 py-3 text-sm font-normal normal-case text-foreground">{categories.map((cat) => <option key={cat}>{cat}</option>)}</select></label><label className="text-xs font-bold uppercase text-muted-foreground">Descrição (opcional)<input value={item.description} onChange={(event) => updateDraft(item.id, { description: event.target.value })} placeholder="Ingredientes e detalhes" className="mt-1 w-full rounded-lg border border-border bg-card px-3 py-3 text-sm font-normal normal-case text-foreground outline-none focus:border-primary" /></label></div></article>)}</div>}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><span className="text-xs text-muted-foreground">Adicione uma foto agora ou deixe para trocar quando quiser na seção de gerenciamento.</span><button onClick={save} disabled={!drafts.length} className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold uppercase text-primary-foreground disabled:opacity-50"><Save className="h-4 w-4" /> Salvar produtos</button></div>
        </section>

        <section className="mt-5 rounded-2xl border border-border bg-card p-5 sm:p-7">
          <div className="flex items-center gap-2"><List className="h-5 w-5 text-brand" /><h2 className="text-xl font-extrabold">4. Gerenciar cardápio existente</h2></div>
          <p className="mt-1 text-sm text-muted-foreground">Exclua produtos que já aparecem no site ou remova categorias inteiras. A exclusão fica registrada neste navegador.</p>
          <div className="mt-5 space-y-5">
            {categories.filter((cat) => !hiddenCategories.includes(cat)).map((cat) => <div key={cat} className="rounded-xl border border-border p-4">
              <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><Tags className="h-4 w-4 text-brand" /><h3 className="font-extrabold">{cat}</h3><span className="text-xs text-muted-foreground">{existingProducts.filter((p) => p.category === cat).length} produto(s)</span></div><button onClick={() => removeCategory(cat)} className="inline-flex items-center gap-1 rounded-full border border-destructive/30 px-3 py-2 text-xs font-bold text-destructive"><Trash2 className="h-3.5 w-3.5" /> Excluir categoria</button></div>
              <div className="mt-3 divide-y divide-border">{existingProducts.filter((p) => p.category === cat).map((product) => <div key={product.name} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="flex items-center gap-3">{product.img && <img src={product.img} alt="" className="h-14 w-14 rounded-lg object-cover" />}<div><p className="font-semibold">{product.name}</p><p className="text-xs text-muted-foreground">{product.price}</p><label className="mt-1 inline-block cursor-pointer text-xs font-bold text-brand underline">Alterar foto<input type="file" accept="image/*" className="hidden" onChange={(event) => setExistingPhoto(cat, product.name, event.target.files?.[0])} /></label></div></div><button onClick={() => removeProduct(cat, product.name)} className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-bold text-destructive hover:bg-destructive/10"><Trash2 className="h-3.5 w-3.5" /> Excluir</button></div>)}</div>
            </div>)}
          </div>
        </section>

        <div className="mt-5 flex gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm text-muted-foreground"><X className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" /><p><strong className="text-foreground">Importante:</strong> esta versão guarda os cadastros somente neste navegador (armazenamento local). Para que os produtos apareçam para todos os visitantes e em outros dispositivos, é necessário conectar um banco de dados compartilhado. A central está sem senha, como você pediu.</p></div>
      </div>
    </main>
  );
}
