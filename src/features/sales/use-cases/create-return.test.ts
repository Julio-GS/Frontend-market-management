import { describe, expect, it } from 'vitest';
import { createReturn } from './create-return';

describe('createReturn use-case', () => {
  it('crea devolución total validando venta origen y balance de reintegro', () => {
    const result = createReturn({
      sale: {
        id: 'sale-100',
        lines: [
          {
            lineId: 'line-a',
            productId: 'prod-a',
            quantity: 2,
            unitPrice: 50,
            discountTotal: 10,
            taxTotal: 21,
          },
        ],
      },
      mode: 'full',
      refundMethods: [
        { method: 'efectivo', amount: 111 },
      ],
    });

    expect(result.type).toBe('full');
    expect(result.refundTotal).toBe(111);
    expect(result.cashImpact).toBe(-111);
    expect(result.lines).toEqual([
      {
        lineId: 'line-a',
        quantityReturned: 2,
        subtotal: 100,
        proratedDiscount: 10,
        proratedTax: 21,
        lineTotal: 111,
      },
    ]);
  });

  it('calcula devolución parcial por línea/cantidad con prorrateo de descuento e impuesto', () => {
    const result = createReturn({
      sale: {
        id: 'sale-200',
        lines: [
          {
            lineId: 'line-a',
            productId: 'prod-a',
            quantity: 4,
            unitPrice: 20,
            discountTotal: 8,
            taxTotal: 14,
          },
          {
            lineId: 'line-b',
            productId: 'prod-b',
            quantity: 1,
            unitPrice: 10,
            discountTotal: 0,
            taxTotal: 2.1,
          },
        ],
      },
      mode: 'partial',
      selectedLines: [
        { lineId: 'line-a', quantity: 2 },
      ],
      refundMethods: [
        { method: 'debito', amount: 43 },
      ],
    });

    expect(result.type).toBe('partial');
    expect(result.refundTotal).toBe(43);
    expect(result.lines).toHaveLength(1);
    expect(result.lines[0]).toEqual({
      lineId: 'line-a',
      quantityReturned: 2,
      subtotal: 40,
      proratedDiscount: 4,
      proratedTax: 7,
      lineTotal: 43,
    });
  });

  it('rechaza cuando la suma de reintegros no coincide con el total de devolución', () => {
    expect(() =>
      createReturn({
        sale: {
          id: 'sale-300',
          lines: [
            {
              lineId: 'line-z',
              productId: 'prod-z',
              quantity: 1,
              unitPrice: 100,
              discountTotal: 0,
              taxTotal: 21,
            },
          ],
        },
        mode: 'full',
        refundMethods: [
          { method: 'efectivo', amount: 100 },
        ],
      })
    ).toThrowError('La suma de medios de reintegro debe coincidir con el total a devolver');
  });

  it('rechaza devolución cuando la venta origen no tiene líneas válidas', () => {
    expect(() =>
      createReturn({
        sale: {
          id: 'sale-empty',
          lines: [],
        },
        mode: 'full',
        refundMethods: [{ method: 'efectivo', amount: 0 }],
      })
    ).toThrowError('La venta origen es inválida para procesar devolución');
  });

  it('rechaza devolución parcial sin líneas seleccionadas', () => {
    expect(() =>
      createReturn({
        sale: {
          id: 'sale-partial-empty',
          lines: [
            {
              lineId: 'line-a',
              productId: 'prod-a',
              quantity: 1,
              unitPrice: 100,
              discountTotal: 0,
              taxTotal: 21,
            },
          ],
        },
        mode: 'partial',
        selectedLines: [],
        refundMethods: [{ method: 'efectivo', amount: 121 }],
      })
    ).toThrowError('La devolución parcial requiere líneas seleccionadas');
  });

  it('rechaza cuando la cantidad devuelta supera la cantidad original de la línea', () => {
    expect(() =>
      createReturn({
        sale: {
          id: 'sale-over-qty',
          lines: [
            {
              lineId: 'line-a',
              productId: 'prod-a',
              quantity: 1,
              unitPrice: 100,
              discountTotal: 0,
              taxTotal: 21,
            },
          ],
        },
        mode: 'partial',
        selectedLines: [{ lineId: 'line-a', quantity: 2 }],
        refundMethods: [{ method: 'efectivo', amount: 121 }],
      })
    ).toThrowError('Cantidad inválida para la línea line-a');
  });
});
