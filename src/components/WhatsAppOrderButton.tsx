import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { CustomerFields } from '@/components/CustomerFields';
import { PaymentField } from '@/components/PaymentField';
import { customerOrderLink, customerSchema, orderSchema } from '@/lib/order';

export function WhatsAppOrderButton({ message, children, className }: { message: string; children: React.ReactNode; className?: string }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const valid = orderSchema.safeParse({ name, phone, paymentMethod }).success;
  return <Dialog>
    <DialogTrigger asChild><Button className={className}>{children}</Button></DialogTrigger>
    <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg">
      <DialogHeader><DialogTitle>Finalizar pedido</DialogTitle><DialogDescription>Seus dados serão enviados junto com o pedido pelo WhatsApp.</DialogDescription></DialogHeader>
      <form className="space-y-5" onSubmit={event => { event.preventDefault(); if (!valid) return; window.open(customerOrderLink({ name, phone, paymentMethod }, message), '_blank', 'noopener,noreferrer'); }}>
        <CustomerFields name={name} phone={phone} onNameChange={setName} onPhoneChange={setPhone} />
        <PaymentField value={paymentMethod} onChange={setPaymentMethod} />
        {phone && !customerSchema.shape.phone.safeParse(phone).success && <p role="status" className="text-sm text-destructive">Informe um telefone válido com DDD.</p>}
        <Button type="submit" disabled={!valid} className="h-auto min-h-12 w-full whitespace-normal py-3"><MessageCircle />Finalizar pelo WhatsApp</Button>
      </form>
    </DialogContent>
  </Dialog>;
}