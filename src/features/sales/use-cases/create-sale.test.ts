import { describe, expect, it } from 'vitest';
import { createSale } from './create-sale';

describe('createSale use-case', () => {
  it('rechaza checkout sin items', () => {
    expect(() =>
      createSale({
        cajaId: 'caja-1',
        saleDraft: { lines: [] },
        checkoutDraft: {
          totalToCharge: 10,
          paymentAllocations: [{ method: 'efectivo', amount: 10 }],
        },
      })
    ).toThrowError('No se puede crear una venta sin items');
  });

  it('valida que suma de pagos coincida con total a cobrar', () => {
    expect(() =>
      createSale({
        cajaId: 'caja-1',
        saleDraft: {
          lines: [
            {
              productId: 'prod-1',
              quantity: 1,
              unitPrice: 100,
              manualPrice: undefined,
              requiresManualPrice: false,
            },
          ],
        },
        checkoutDraft: {
          totalToCharge: 100,
          paymentAllocations: [{ method: 'efectivo', amount: 90 }],
        },
      })
    ).toThrowError('La suma de medios de pago debe coincidir con el total a cobrar');
  });

  it('bloquea persistencia cuando hay tickets abiertos o divididos sin confirmar', () => {
    expect(() =>
      createSale({
        cajaId: 'caja-1',
        saleDraft: {
          lines: [
            {
              productId: 'prod-1',
              quantity: 1,
              unitPrice: 100,
              manualPrice: undefined,
              requiresManualPrice: false,
            },
          ],
          tickets: [
            { id: 'ticket-1', label: 'Ticket 1' },
            { id: 'ticket-2', label: 'Ticket 2' },
          ],
        },
        checkoutDraft: {
          totalToCharge: 100,
          paymentAllocations: [{ method: 'efectivo', amount: 100 }],
        },
      })
    ).toThrowError('No se puede persistir una venta con tickets abiertos o divididos');
  });

  it('rechaza pagos con montos no positivos aunque la suma coincida con el total', () => {
    expect(() =>
      createSale({
        cajaId: 'caja-1',
        saleDraft: {
          lines: [
            {
              productId: 'prod-1',
              quantity: 1,
              unitPrice: 100,
              manualPrice: undefined,
              requiresManualPrice: false,
            },
          ],
        },
        checkoutDraft: {
          totalToCharge: 100,
          paymentAllocations: [
            { method: 'efectivo', amount: 120 },
            { method: 'ajuste', amount: -20 },
          ],
        },
      })
    ).toThrowError('Todos los medios de pago deben tener montos mayores a cero');
  });

  it('rechaza items con cantidad no positiva antes de persistir venta', () => {
    expect(() =>
      createSale({
        cajaId: 'caja-1',
        saleDraft: {
          lines: [
            {
              productId: 'prod-1',
              quantity: 0,
              unitPrice: 100,
              manualPrice: undefined,
              requiresManualPrice: false,
            },
          ],
        },
        checkoutDraft: {
          totalToCharge: 100,
          paymentAllocations: [{ method: 'efectivo', amount: 100 }],
        },
      })
    ).toThrowError('Todos los items deben tener cantidad mayor a cero');
  });
});
