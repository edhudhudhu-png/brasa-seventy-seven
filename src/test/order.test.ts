import { describe, expect, it } from 'vitest';
import { checkoutSchema, customerOrderLink, customerSchema, orderSchema } from '@/lib/order';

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
    const url = new URL(customerOrderLink({ name: 'João da Silva', phone: '(44) 99999-9999', paymentMethod: 'Pix' }, 'Pedido: 1x Burger'));
    expect(url.searchParams.get('text')).toBe('Pedido: 1x Burger\n\nNome do cliente: João da Silva\nTelefone do cliente: 44999999999\nForma de pagamento: Pix');
  });
  it('mantém o endereço obrigatório para a entrega do carrinho', () => {
    expect(checkoutSchema.safeParse({ name: 'Maria', phone: '44999999999', paymentMethod: 'Pix', address: ' ' }).success).toBe(false);
    expect(checkoutSchema.safeParse({ name: 'Maria', phone: '44999999999', paymentMethod: 'Pix', address: 'Rua Brasil, 123' }).success).toBe(true);
  });
  it('exige selecionar pagamento em qualquer finalização e antes de gerar o link', () => {
    const customer = { name: 'Maria', phone: '44999999999' };
    for (const paymentMethod of [undefined, '', 'Outra forma']) {
      expect(orderSchema.safeParse({ ...customer, paymentMethod }).success).toBe(false);
      expect(checkoutSchema.safeParse({ ...customer, address: 'Rua Brasil, 123', paymentMethod }).success).toBe(false);
      expect(() => customerOrderLink({ ...customer, paymentMethod }, 'Pedido')).toThrow();
    }
  });
  it('envia a forma selecionada na mensagem do WhatsApp', () => {
    for (const paymentMethod of ['Pix', 'Dinheiro', 'Cartão de crédito', 'Cartão de débito']) {
      const url = new URL(customerOrderLink({ name: 'Maria', phone: '44999999999', paymentMethod }, 'Pedido'));
      expect(url.searchParams.get('text')).toContain(`Forma de pagamento: ${paymentMethod}`);
    }
  });
});