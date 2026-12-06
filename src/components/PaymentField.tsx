import { useId } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { paymentMethods } from '@/lib/order';

export function PaymentField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const id = useId();
  return <div className="space-y-2">
    <label htmlFor={id} className="text-sm font-bold">Forma de pagamento <span className="text-destructive">*</span></label>
    <Select name="paymentMethod" required value={value} onValueChange={onChange}>
      <SelectTrigger id={id} className="h-11"><SelectValue placeholder="Selecione a forma de pagamento" /></SelectTrigger>
      <SelectContent className="z-[100]">{paymentMethods.map(method => <SelectItem key={method} value={method}>{method}</SelectItem>)}</SelectContent>
    </Select>
  </div>;
}