import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, FileImage, LoaderCircle, Plus, Save, Trash2, Upload, X } from "lucide-react";

export const Route = createFileRoute("/central")({
  head: () => ({ meta: [{ title: "Central de controle — Padilhas Burguer" }] }),
  component: CatalogControl,
});

type DraftItem = { id: string; name: string; description: string; price: string; category: string };
type StoredItem = { name: string; desc: string; price: string; img?: string; category?: string };
declare global { interface Window { Tesseract?: { recognize: (image: File, language: string, options?: object) => Promise<{ data: { text: string } }> } } }

const STORAGE_KEY = "padilhas-catalog-v1";
const DEFAULT_CATEGORIES = ["Burgers", "Combos", "Acompanhamentos", "Bebidas", "Sobremesas"];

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
    const nameOnLine = lines[i].replace(/(?:R\$\s*)?\d{1,3}(?:[.,]\d{2})/g, "").replace(/[•|–—-]/g, " ").trim();
    const previous = lines[i - 1] ?? "";
    const name = (nameOnLine.length >= 3 ? nameOnLine : previous).replace(/\s{2,}/g, " ").trim();
    if (!name || name.length < 3 || /^\d+$/.test(name)) continue;
    if (found.some((item) => item.name.toLowerCase() === name.toLowerCase() && item.price === price)) continue;
    found.push({ id: crypto.randomUUID(), name, description: "", price, category });
  }
  return found;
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
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [newCategory, setNewCategory] = useState("");
  const [drafts, setDrafts] = useState<DraftItem[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [message, setMessage] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const total = useMemo(() => drafts.length, [drafts]);

  const updateDraft = (id: string, patch: Partial<DraftItem>) => setDrafts((items) => items.map((item) => item.id === id ? { ...item, ...patch } : item));
  const addCategory = () => {
    const name = newCategory.trim();
    if (!name) return;
    if (!categories.some((item) => item.toLowerCase() === name.toLowerCase())) setCategories((items) => [...items, name]);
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
  const addManual = () => setDrafts((items) => [...items, { id: crypto.randomUUID(), name: "", description: "", price: "", category }]);
  const save = () => {
    const valid = drafts.filter((item) => item.name.trim() && item.price.trim());
    if (!valid.length) { setMessage("Preencha pelo menos o nome e o preço de um produto."); return; }
    let existing: Record<string, StoredItem[]> = {};
    try { existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); } catch { existing = {}; }
    for (const item of valid) {
      const list = existing[item.category] ?? [];
      const product: StoredItem = { name: item.name.trim(), desc: item.description.trim(), price: item.price.startsWith("R$") ? item.price : `R$ ${item.price}` };
      const duplicate = list.findIndex((saved) => saved.name.toLowerCase() === product.name.toLowerCase());
      if (duplicate >= 0) list[duplicate] = { ...list[duplicate], ...product };
      else list.push(product);
      existing[item.category] = list;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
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
          <p className="mt-1 text-sm text-muted-foreground">Pode selecionar várias imagens de uma vez ou adicionar mais prints depois. As imagens são lidas no navegador e não viram fotos dos produtos.</p>
          <button onClick={() => inputRef.current?.click()} className="mt-5 flex min-h-36 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-background p-6 text-center transition hover:border-primary"><Upload className="h-8 w-8 text-brand" /><span className="font-bold">Selecionar prints em lote</span><span className="text-xs text-muted-foreground">PNG, JPG ou WEBP · múltiplos arquivos</span></button>
          <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={(event) => chooseFiles(event.target.files)} />
          {files.length > 0 && <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><span className="text-sm font-semibold">{files.length} imagem(ns) selecionada(s)</span><button onClick={() => setFiles([])} className="text-sm text-muted-foreground underline">Limpar seleção</button></div>}
          {files.length > 0 && <div className="mt-4 flex flex-wrap gap-3">{files.map((file, index) => <div key={file.name + index} className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs"><FileImage className="h-4 w-4 text-brand" /><span className="max-w-48 truncate">{file.name}</span></div>)}</div>}
          <button disabled={!files.length || busy} onClick={readPrints} className="mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold uppercase text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">{busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <FileImage className="h-4 w-4" />}{busy ? progress : "Ler prints e identificar produtos"}</button>
          {message && <p className="mt-4 rounded-lg bg-secondary px-4 py-3 text-sm">{message}</p>}
        </section>

        <section className="mt-5 rounded-2xl border border-border bg-card p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-extrabold">3. Revise os produtos</h2><p className="mt-1 text-sm text-muted-foreground">Confira a leitura automática. Você pode corrigir qualquer informação.</p></div><button onClick={addManual} className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-bold"><Plus className="h-4 w-4" /> Adicionar manualmente</button></div>
          {drafts.length === 0 ? <div className="mt-5 rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">Seus produtos identificados aparecerão aqui.</div> : <div className="mt-5 space-y-4">{drafts.map((item, index) => <article key={item.id} className="rounded-xl border border-border bg-background p-4"><div className="mb-3 flex items-center justify-between"><span className="text-xs font-bold uppercase text-brand">Produto {index + 1}</span><button onClick={() => setDrafts((items) => items.filter((entry) => entry.id !== item.id))} aria-label="Remover produto" className="rounded-full p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 className="h-4 w-4" /></button></div><div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-bold uppercase text-muted-foreground">Nome<input value={item.name} onChange={(event) => updateDraft(item.id, { name: event.target.value })} placeholder="Nome do produto" className="mt-1 w-full rounded-lg border border-border bg-card px-3 py-3 text-sm font-normal normal-case text-foreground outline-none focus:border-primary" /></label><label className="text-xs font-bold uppercase text-muted-foreground">Preço<input value={item.price} onChange={(event) => updateDraft(item.id, { price: event.target.value })} placeholder="Ex.: 29,90" className="mt-1 w-full rounded-lg border border-border bg-card px-3 py-3 text-sm font-normal normal-case text-foreground outline-none focus:border-primary" /></label><label className="text-xs font-bold uppercase text-muted-foreground">Categoria<select value={item.category} onChange={(event) => updateDraft(item.id, { category: event.target.value })} className="mt-1 w-full rounded-lg border border-border bg-card px-3 py-3 text-sm font-normal normal-case text-foreground">{categories.map((cat) => <option key={cat}>{cat}</option>)}</select></label><label className="text-xs font-bold uppercase text-muted-foreground">Descrição (opcional)<input value={item.description} onChange={(event) => updateDraft(item.id, { description: event.target.value })} placeholder="Ingredientes e detalhes" className="mt-1 w-full rounded-lg border border-border bg-card px-3 py-3 text-sm font-normal normal-case text-foreground outline-none focus:border-primary" /></label></div></article>)}</div>}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><span className="text-xs text-muted-foreground">As fotos dos produtos ficam em branco para você adicionar depois.</span><button onClick={save} disabled={!drafts.length} className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold uppercase text-primary-foreground disabled:opacity-50"><Save className="h-4 w-4" /> Salvar produtos</button></div>
        </section>

        <div className="mt-5 flex gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm text-muted-foreground"><X className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" /><p><strong className="text-foreground">Importante:</strong> esta versão guarda os cadastros somente neste navegador (armazenamento local). Para que os produtos apareçam para todos os visitantes e em outros dispositivos, é necessário conectar um banco de dados compartilhado. A central está sem senha, como você pediu.</p></div>
      </div>
    </main>
  );
}
