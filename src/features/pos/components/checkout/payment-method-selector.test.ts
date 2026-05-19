import { describe, expect, it } from 'vitest';
import {
  MEDIOS_PAGO,
  calculateSplitTotals,
  buildSinglePaymentSelection,
  canAppendSplitPayment,
} from './payment-method-selector.utils';

describe('payment-method-selector helpers', () => {
  it('crea selección simple con total completo', () => {
    const result = buildSinglePaymentSelection(MEDIOS_PAGO.DEBITO, 1500);

    expect(result).toEqual([{ medio_pago: MEDIOS_PAGO.DEBITO, monto: 1500 }]);
  });

  it('calcula total pagado y restante', () => {
    const result = calculateSplitTotals(100, [
      { medio_pago: MEDIOS_PAGO.EFECTIVO, monto: 60 },
      { medio_pago: MEDIOS_PAGO.DEBITO, monto: 40 },
    ]);

    expect(result.totalPaid).toBe(100);
    expect(result.remaining).toBe(0);
  });

  it('bloquea agregar pagos inválidos', () => {
    const current = [{ medio_pago: MEDIOS_PAGO.EFECTIVO, monto: 50 }];

    expect(canAppendSplitPayment(current, 0, 100)).toBe(false);
    expect(canAppendSplitPayment(current, -10, 100)).toBe(false);
    expect(canAppendSplitPayment(current, 51, 100)).toBe(false);
    expect(canAppendSplitPayment(current, 50, 100)).toBe(true);
  });
});
