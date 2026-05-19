import { describe, expect, it } from 'vitest';
import { mapPickerProductsFromCanonical } from './product-picker.mapper';

describe('mapPickerProductsFromCanonical', () => {
  it('mapea productos canónicos para el picker', () => {
    const mapped = mapPickerProductsFromCanonical([
      {
        id: 'p-1',
        codigo: 'SKU-001',
        codigo_barras: '7791234567890',
        detalle: 'Yerba 1kg',
        categoria_id: null,
        costo: 1000,
        precio_venta: 1500,
        iva: 21,
        markup: 50,
        stock: 20,
        stock_minimo: 5,
        es_codigo_especial: false,
        requiere_precio_manual: false,
        maneja_stock: true,
        maneja_lotes: false,
        activo: true,
        created_at: new Date('2026-01-01T00:00:00.000Z'),
        updated_at: new Date('2026-01-01T00:00:00.000Z'),
      },
    ]);

    expect(mapped).toEqual([
      {
        id: 'p-1',
        codigo: 'SKU-001',
        codigo_barras: '7791234567890',
        detalle: 'Yerba 1kg',
        precio_venta: 1500,
        stock: 20,
        stock_minimo: 5,
        activo: true,
      },
    ]);
  });

  it('descarta resultados inválidos para evitar estado parcial/híbrido', () => {
    const mapped = mapPickerProductsFromCanonical([
      {
        id: 'ok',
        codigo: 'SKU-OK',
        codigo_barras: null,
        detalle: 'Producto válido',
        categoria_id: null,
        costo: 100,
        precio_venta: 120,
        iva: 21,
        markup: null,
        stock: 3,
        stock_minimo: 1,
        es_codigo_especial: false,
        requiere_precio_manual: false,
        maneja_stock: true,
        maneja_lotes: false,
        activo: true,
        created_at: new Date('2026-01-01T00:00:00.000Z'),
        updated_at: new Date('2026-01-01T00:00:00.000Z'),
      },
      {
        id: 'legacy',
        name: 'Legacy Name',
        sku: 'LEG-1',
      } as unknown as Parameters<typeof mapPickerProductsFromCanonical>[0][number],
      {
        id: 'invalid-number',
        codigo: 'SKU-BAD',
        codigo_barras: null,
        detalle: 'Sin precio válido',
        precio_venta: '120',
        stock: 3,
        stock_minimo: 1,
        activo: true,
      } as unknown as Parameters<typeof mapPickerProductsFromCanonical>[0][number],
    ]);

    expect(mapped).toHaveLength(1);
    expect(mapped[0]?.id).toBe('ok');
  });
});
