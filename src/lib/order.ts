import { z } from 'zod';

export const customerSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome (mínimo de 2 letras).').max(100, 'O nome deve ter até 100 caracteres.').regex(/^[\p{L}\p{M}][\p{L}\p{M} '\-]*$/u, 'Informe um nome válido.'),
  phone: z.string().trim().max(25).refine(value => value === '' || /^[+\d\s().-]+$/.test(value), 'Informe um telefone válido com DDD.').refine(value => value === '' || /^(?:55)?[1-9]\d\d{8,9}$/.test(value.replace(/\D/g, '')), 'Informe um telefone válido com DDD.').transform(value => value.replace(/\D/g, '')),
});

export const paymentMethods = ['Pix', 'Dinheiro', 'Cartão de crédito', 'Cartão de débito'] as const;

export const orderSchema = customerSchema.extend({
  paymentMethod: z.enum(paymentMethods, { error: 'Selecione a forma de pagamento.' }),
});

export const checkoutSchema = orderSchema.extend({
  address: z.string().trim().min(1, 'Informe o endereço de entrega.').max(500, 'O endereço deve ter até 500 caracteres.'),
});

export function customerOrderLink(customer: unknown, message: string) {
  const { name, phone, paymentMethod } = orderSchema.parse(customer);
  const customerDetails = [`Nome do cliente: ${name}`, phone ? `Telefone do cliente: ${phone}` : null, `Forma de pagamento: ${paymentMethod}`].filter(Boolean).join('\n');
  return `https://wa.me/554498784150?text=${encodeURIComponent(`${message}\n\n${customerDetails}`)}`;
}