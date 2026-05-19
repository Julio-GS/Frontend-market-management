import { describe, expect, it } from 'vitest';
import { createExchange } from './create-exchange';

describe('createExchange use-case', () => {
  it('calcula diferencia a cobrar cuando el nuevo carrito supera el monto devuelto', () => {
    const result = createExchange({
      saleId: 'sale-100',
      returnAmount: 80,
      newItemsTotal: 130,
      settlementPreference: 'cash-refund',
    });

    expect(result.saleId).toBe('sale-100');
    expect(result.settlement).toEqual({
      amountDue: 50,
      refundDue: 0,
      carryOverCredit: 0,
    });
    expect(result.receiptAction).toBe('equivalent-receipt');
  });

  it('calcula saldo a favor cuando se prefiere crédito en cuenta', () => {
    const result = createExchange({
      saleId: 'sale-200',
      returnAmount: 100,
      newItemsTotal: 70,
      settlementPreference: 'store-credit',
    });

    expect(result.settlement).toEqual({
      amountDue: 0,
      refundDue: 0,
      carryOverCredit: 30,
    });
    expect(result.receiptAction).toBe('credit-note');
  });

  it('calcula reintegro cuando el monto devuelto supera el nuevo carrito y no se pide crédito', () => {
    const result = createExchange({
      saleId: 'sale-201',
      returnAmount: 100,
      newItemsTotal: 70,
      settlementPreference: 'cash-refund',
    });

    expect(result.settlement).toEqual({
      amountDue: 0,
      refundDue: 30,
      carryOverCredit: 0,
    });
    expect(result.receiptAction).toBe('equivalent-receipt');
  });

  it('rechaza montos negativos o venta origen inválida', () => {
    expect(() =>
      createExchange({
        saleId: '',
        returnAmount: 50,
        newItemsTotal: 20,
      })
    ).toThrowError('La venta origen es inválida para procesar cambio');

    expect(() =>
      createExchange({
        saleId: 'sale-300',
        returnAmount: -1,
        newItemsTotal: 20,
      })
    ).toThrowError('Los montos del cambio deben ser mayores o iguales a cero');
  });
});
