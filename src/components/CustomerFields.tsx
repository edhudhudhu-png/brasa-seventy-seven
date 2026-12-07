import { useId } from 'react';
import { Input } from '@/components/ui/input';

export function CustomerFields({ name, phone, onNameChange, onPhoneChange }: {
  name: string; phone: string; onNameChange: (value: string) => void; onPhoneChange: (value: string) => void;
}) {
  const id = useId();
  return <div className="space-y-3">
    <p className="text-sm text-muted-foreground">Informe seu nome para identificar o pedido. O telefone é opcional.</p>
    <div className="space-y-2"><label htmlFor={`${id}-name`} className="text-sm font-bold">Seu nome <span className="text-destructive">*</span></label><Input id={`${id}-name`} name="name" autoComplete="name" required minLength={2} maxLength={100} value={name} onChange={event => onNameChange(event.target.value)} placeholder="Seu nome" className="h-11" /></div>
    <div className="space-y-2"><label htmlFor={`${id}-phone`} className="text-sm font-bold">Telefone com DDD <span className="text-muted-foreground font-normal">(opcional)</span></label><Input id={`${id}-phone`} name="tel" type="tel" inputMode="tel" autoComplete="tel" maxLength={25} value={phone} onChange={event => onPhoneChange(event.target.value)} placeholder="(44) 99999-9999" className="h-11" /></div>
  </div>;
}