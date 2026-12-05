import { Link, useRouter, type ErrorComponentProps } from '@tanstack/react-router';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function CatalogNotFound() {
  return <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-6 px-6 text-center"><h1 className="font-display text-4xl font-bold uppercase">Lanche não encontrado</h1><p className="text-muted-foreground">Este item não está disponível no cardápio.</p><Button asChild><Link to="/" hash="cardapio"><ArrowLeft />Voltar ao cardápio</Link></Button></main>;
}

export function CatalogError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-6 px-6 text-center"><h1 className="font-display text-4xl font-bold uppercase">Cardápio indisponível</h1><p className="text-muted-foreground">Não foi possível carregar os lanches agora.</p><Button onClick={async () => { await router.invalidate(); reset(); }}><RotateCcw />Tentar novamente</Button><Button asChild variant="outline"><Link to="/">Voltar ao início</Link></Button></main>;
}