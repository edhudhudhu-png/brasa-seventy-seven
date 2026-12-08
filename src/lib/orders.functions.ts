import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { Database } from '@/integrations/supabase/types';
import { z } from 'zod';
import { orderSchema } from './order';

const recordSchema = orderSchema.extend({
  items: z.array(z.object({ name: z.string().trim().min(1).max(150), quantity: z.number().int().min(1).max(99), price: z.number().min(0).max(10000) })).min(1).max(100),
  total: z.number().min(0).max(100000),
});

export const recordOrder = createServerFn({ method: 'POST' }).inputValidator(recordSchema).handler(async ({ data }) => {
  const url = process.env['SUPABASE_URL']; const key = process.env['SUPABASE_SECRET_KEY'] || process.env['SUPABASE_SERVICE_ROLE_KEY'];
  if (!url || !key) return { ok: false };
  const db = createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (input, init) => { const h = new Headers(init?.headers); if (h.get('Authorization') === `Bearer ${key}` && key.startsWith('sb_')) h.delete('Authorization'); h.set('apikey', key); return fetch(input, { ...init, headers: h }); } } });
  const r = await db.from('orders').insert({ customer_name: data.name, customer_phone: data.phone, payment_method: data.paymentMethod, items: data.items, total: data.total });
  if (r.error) console.error('Falha ao registrar pedido', r.error.message);
  return { ok: !r.error };
});

export const getDailyOrders = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) })).handler(async ({ data, context }) => {
  const start = new Date(`${data.date}T00:00:00-03:00`); const end = new Date(start.getTime() + 86400000);
  const r = await context.supabase.from('orders').select('id,customer_name,customer_phone,payment_method,items,total,created_at').gte('created_at', start.toISOString()).lt('created_at', end.toISOString()).order('created_at', { ascending: false }).limit(1000);
  if (r.error) throw new Error('Sem permissão para ver os pedidos.');
  const orders = r.data.map(o => ({ ...o, total: Number(o.total), items: z.array(z.object({ name: z.string(), quantity: z.number() })).catch([]).parse(o.items) }));
  return { orders, count: orders.length, revenue: orders.reduce((s, o) => s + o.total, 0) };
});
