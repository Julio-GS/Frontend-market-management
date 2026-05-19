import { describe, expect, it } from 'vitest';
import {
  calculateDraftTotals,
  calculateLineDiscount,
  calculateLineSubtotal,
} from './pos-totals';

describe('pos totals boundary helpers', () => {
  it('calcula subtotal y descuento por línea sin depender de UI legacy', () => {
    expect(calculateLineSubtotal({ unitPrice: 100, quantity: 3 })).toBe(300);
    expect(calculateLineDiscount({ discount: 15, quantity: 2 })).toBe(30);
  });

  it('calcula totales del borrador consolidado para split/open tickets', () => {
    const result = calculateDraftTotals([
      { unitPrice: 100, quantity: 2, discount: 10 },
      { unitPrice: 200, quantity: 1, discount: 0 },
    ]);

    expect(result).toEqual({
      subtotal: 400,
      discounts: 20,
      taxable: 380,
      taxes: 79.8,
      total: 459.8,
    });
  });
});
