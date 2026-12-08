import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { getDailyOrders } from '@/lib/orders.functions';

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
const money = (v: number) => `R$ ${v.toFixed(2).replace('.', ',')}`;

export function OrdersDashboard() {
  const [date, setDate] = useState(today);
  const load = useServerFn(getDailyOrders);
  const q = useQuery({ queryKey: ['orders', date], queryFn: () => load({ data: { date } }), refetchInterval: 60000 });
  return <section className="mt-8 border-t border-border py-7">
    <div className="flex flex-wrap items-end justify-between gap-3"><h2 className="text-xl font-bold">Pedidos do dia</h2>
      <label className="text-xs font-bold text-muted-foreground">Dia<input type="date" value={date} onChange={e => e.target.value && setDate(e.target.value)} className="mt-1 block rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground" /></label></div>
    {q.isPending ? <p className="mt-4 text-sm">Carregando pedidos…</p> : q.error ? <p className="mt-4 text-sm text-destructive">Não foi possível carregar os pedidos.</p> : <>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-md border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Pedidos finalizados</p><p className="mt-1 text-3xl font-black">{q.data.count}</p></div>
        <div className="rounded-md border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Total vendido</p><p className="mt-1 text-3xl font-black text-brand">{money(q.data.revenue)}</p></div>
      </div>
      {q.data.orders.length === 0 ? <p className="mt-5 text-sm text-muted-foreground">Nenhum pedido neste dia.</p> :
        <ul className="mt-5 divide-y divide-border">{q.data.orders.map(o => <li key={o.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-3">
          <div className="min-w-0"><p className="font-semibold break-words">{o.customer_name}{o.customer_phone && <span className="font-normal text-muted-foreground"> · {o.customer_phone}</span>}</p>
            <p className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' })} · {o.payment_method} · {o.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}</p></div>
          <p className="shrink-0 font-bold">{money(o.total)}</p></li>)}</ul>}
    </>}
  </section>;
}
