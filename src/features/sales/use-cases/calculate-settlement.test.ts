import { describe, expect, it } from 'vitest';
import { calculateSettlement } from './calculate-settlement';

describe('calculateSettlement use-case', () => {
  it('calcula diferencia a cobrar cuando medios de pago no alcanzan total', () => {
    const settlement = calculateSettlement({
      cartTotal: 200,
      paymentAllocations: [
        { method: 'efectivo', amount: 60 },
        { method: 'debito', amount: 100 },
      ],
    });

    expect(settlement.amountDue).toBe(40);
    expect(settlement.refundDue).toBe(0);
    expect(settlement.carryOverCredit).toBe(0);
  });

  it('calcula reintegro cuando pagos superan total', () => {
    const settlement = calculateSettlement({
      cartTotal: 150,
      paymentAllocations: [
        { method: 'efectivo', amount: 100 },
        { method: 'qr', amount: 100 },
      ],
    });

    expect(settlement.amountDue).toBe(0);
    expect(settlement.refundDue).toBe(50);
    expect(settlement.carryOverCredit).toBe(0);
  });

  it('deriva sobrepago a saldo a favor cuando la preferencia es carry-over-credit', () => {
    const settlement = calculateSettlement({
      cartTotal: 80,
      paymentAllocations: [
        { method: 'efectivo', amount: 100 },
      ],
      overpaymentDestination: 'carry-over-credit',
    });

    expect(settlement.amountDue).toBe(0);
    expect(settlement.refundDue).toBe(0);
    expect(settlement.carryOverCredit).toBe(20);
  });

  it('redondea diferencias monetarias para evitar drift de decimales', () => {
    const settlement = calculateSettlement({
      cartTotal: 100.2,
      paymentAllocations: [
        { method: 'debito', amount: 100.1 },
      ],
    });

    expect(settlement.amountDue).toBe(0.1);
    expect(settlement.refundDue).toBe(0);
    expect(settlement.carryOverCredit).toBe(0);
  });
});
