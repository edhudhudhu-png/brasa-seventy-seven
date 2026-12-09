import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { CustomerFields } from '@/components/CustomerFields';
import { PaymentField } from '@/components/PaymentField';
import { customerOrderLink, customerSchema, orderSchema } from '@/lib/order';
import { recordOrder } from '@/lib/orders.functions';

type OrderDetails = {
  items: { name: string; quantity: number; price: number }[];
  total: number;
};

export function WhatsAppOrderButton({ message, children, className, order }: { message: string; children: React.ReactNode; className?: string; order?: OrderDetails }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState('');
  const valid = orderSchema.safeParse({ name, phone, paymentMethod }).success;

  const finishOrder = async () => {
    const customer = orderSchema.safeParse({ name, phone, paymentMethod });
    if (!customer.success || recording) return;
    setRecording(true);
    setError('');
    try {
      const result = await recordOrder({ data: {
        ...customer.data,
        items: order?.items ?? [{ name: 'Pedido pelo WhatsApp (itens a combinar)', quantity: 1, price: 0 }],
        total: order?.total ?? 0,
      } });
      if (!result.ok) throw new Error('Pedido não registrado');
      const link = customerOrderLink(customer.data, message);
      const whatsapp = window.open(link, '_blank', 'noopener,noreferrer');
      if (!whatsapp) window.location.assign(link);
    } catch {
      setError('Não foi possível registrar seu pedido. Tente novamente antes de abrir o WhatsApp.');
    } finally {
      setRecording(false);
    }
  };

  return <Dialog>
    <DialogTrigger asChild><Button className={className}>{children}</Button></DialogTrigger>
    <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg">
      <DialogHeader><DialogTitle>Finalizar pedido</DialogTitle><DialogDescription>Seus dados serão enviados junto com o pedido pelo WhatsApp.</DialogDescription></DialogHeader>
      <form className="space-y-5" onSubmit={event => { event.preventDefault(); void finishOrder(); }}>
        <CustomerFields name={name} phone={phone} onNameChange={setName} onPhoneChange={setPhone} />
        <PaymentField value={paymentMethod} onChange={setPaymentMethod} />
        {phone && !customerSchema.shape.phone.safeParse(phone).success && <p role="status" className="text-sm text-destructive">Informe um telefone válido com DDD.</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={!valid || recording} className="h-auto min-h-12 w-full whitespace-normal py-3"><MessageCircle />{recording ? 'Registrando pedido…' : 'Finalizar pelo WhatsApp'}</Button>
      </form>
    </DialogContent>
  </Dialog>;
}
