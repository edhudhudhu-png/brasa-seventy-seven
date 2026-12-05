import { describe, expect, it } from 'vitest';
import { checkoutSchema, customerOrderLink, customerSchema } from '@/lib/order';

describe('Dados obrigatórios para o pedido', () => {
  it('exige o nome do cliente, inclusive ao gerar o link', () => {
    expect(customerSchema.safeParse({ name: '  ', phone: '44999999999' }).success).toBe(false);
    expect(() => customerOrderLink({ name: '', phone: '44999999999' }, 'Pedido')).toThrow();
  });
  it('exige telefone válido com DDD', () => {
    for (const phone of ['', '99999-9999', 'abc44999999999']) expect(customerSchema.safeParse({ name: 'Maria', phone }).success).toBe(false);
    expect(customerSchema.parse({ name: 'Maria', phone: '(44) 99999-9999' }).phone).toBe('44999999999');
  });
  it('inclui os dados do cliente na mensagem codificada do WhatsApp', () => {
    const url = new URL(customerOrderLink({ name: 'João da Silva', phone: '(44) 99999-9999' }, 'Pedido: 1x Burger'));
    expect(url.searchParams.get('text')).toBe('Pedido: 1x Burger\n\nNome do cliente: João da Silva\nTelefone do cliente: 44999999999');
  });
  it('mantém o endereço obrigatório para a entrega do carrinho', () => {
    expect(checkoutSchema.safeParse({ name: 'Maria', phone: '44999999999', address: ' ' }).success).toBe(false);
    expect(checkoutSchema.safeParse({ name: 'Maria', phone: '44999999999', address: 'Rua Brasil, 123' }).success).toBe(true);
  });
});