'use client';

import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { Badge } from '@/shared/components/ui/badge';
import { RadioGroup, RadioGroupItem } from '@/shared/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select';
import { formatARS } from '@/features/pos/utils/format-currency';
import {
  MEDIOS_PAGO,
  type MedioPago,
  type MedioPagoVenta,
  buildSinglePaymentSelection,
  calculateSplitTotals,
  canAppendSplitPayment,
} from './payment-method-selector.utils';

interface PaymentMethodSelectorProps {
  total: number;
  onChange: (medios: MedioPagoVenta[]) => void;
}

const METHOD_OPTIONS: Array<{ value: MedioPago; label: string }> = [
  { value: MEDIOS_PAGO.EFECTIVO, label: 'Efectivo' },
  { value: MEDIOS_PAGO.DEBITO, label: 'Débito' },
  { value: MEDIOS_PAGO.CREDITO, label: 'Crédito' },
  { value: MEDIOS_PAGO.TRANSFERENCIA, label: 'Transferencia' },
  { value: MEDIOS_PAGO.QR, label: 'QR' },
];

export function PaymentMethodSelector({ total, onChange }: PaymentMethodSelectorProps) {
  const [mode, setMode] = useState<'single' | 'split'>('single');
  const [singleMethod, setSingleMethod] = useState<MedioPago>(MEDIOS_PAGO.EFECTIVO);
  const [splitPayments, setSplitPayments] = useState<MedioPagoVenta[]>([]);
  const [currentMethod, setCurrentMethod] = useState<MedioPago>(MEDIOS_PAGO.EFECTIVO);
  const [currentAmount, setCurrentAmount] = useState('');

  useEffect(() => {
    onChange(buildSinglePaymentSelection(singleMethod, total));
  }, [singleMethod, total, onChange]);

  const { remaining } = calculateSplitTotals(total, splitPayments);

  const addPayment = () => {
    const parsed = Number.parseFloat(currentAmount);
    if (!canAppendSplitPayment(splitPayments, parsed, total)) return;

    const updated = [...splitPayments, { medio_pago: currentMethod, monto: parsed }];
    setSplitPayments(updated);
    onChange(updated);
    setCurrentAmount('');
  };

  const removePayment = (index: number) => {
    const updated = splitPayments.filter((_, i) => i !== index);
    setSplitPayments(updated);
    onChange(updated);
  };

  const switchToSplit = () => {
    setMode('split');
    setSplitPayments([]);
    onChange([]);
  };

  const switchToSingle = () => {
    setMode('single');
    setSplitPayments([]);
    onChange(buildSinglePaymentSelection(singleMethod, total));
  };

  if (mode === 'single') {
    return (
      <div className="space-y-4">
        <RadioGroup value={singleMethod} onValueChange={(value) => setSingleMethod(value as MedioPago)}>
          {METHOD_OPTIONS.map((method) => (
            <div key={method.value} className="flex items-center space-x-2">
              <RadioGroupItem value={method.value} id={`single-${method.value}`} />
              <Label htmlFor={`single-${method.value}`}>{method.label}</Label>
            </div>
          ))}
        </RadioGroup>

        <Button type="button" variant="outline" size="sm" onClick={switchToSplit}>
          <Plus className="mr-2 h-4 w-4" />
          Agregar medio de pago
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {splitPayments.length > 0 && (
        <div className="space-y-2">
          {splitPayments.map((payment, index) => (
            <div key={`${payment.medio_pago}-${index}`} className="flex items-center justify-between rounded border p-2">
              <span className="text-sm capitalize">{payment.medio_pago}</span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm">{formatARS(payment.monto)}</span>
                <Button type="button" variant="ghost" size="sm" onClick={() => removePayment(index)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Badge variant={remaining > 0 ? 'destructive' : 'default'}>Restante: {formatARS(remaining)}</Badge>

      {splitPayments.length < 3 && remaining > 0 && (
        <div className="space-y-2">
          <Select value={currentMethod} onValueChange={(value) => setCurrentMethod(value as MedioPago)}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {METHOD_OPTIONS.map((method) => (
                <SelectItem key={method.value} value={method.value}>
                  {method.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex gap-2">
            <Input
              type="number"
              placeholder="Monto"
              value={currentAmount}
              onChange={(e) => setCurrentAmount(e.target.value)}
              max={remaining}
              step="0.01"
            />
            <Button type="button" onClick={addPayment}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <Button type="button" variant="outline" size="sm" onClick={switchToSingle}>
        Usar un solo medio de pago
      </Button>
    </div>
  );
}
