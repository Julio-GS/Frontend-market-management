import { describe, expect, it } from 'vitest';
import {
  getInventoryStatus,
  mapLowStockProduct,
  mapProductToInventoryItem,
  normalizeProductListResponse,
} from './inventory.adapters';

describe('inventory.adapters', () => {
  it('maps product to canonical inventory view model', () => {
    const mapped = mapProductToInventoryItem({
      id: 'p-1',
      detalle: 'Yerba',
      codigo: null,
      categoria_id: null,
      stock: 2,
      stock_minimo: 10,
      precio_venta: 1200,
    } as any);

    expect(mapped).toEqual({
      id: 'p-1',
      name: 'Yerba',
      sku: 'N/A',
      category: 'Sin Categoría',
      stock: 2,
      minStock: 10,
      price: 1200,
      status: 'critical',
    });
  });

  it('triangulates status calculation for low and ok stock', () => {
    expect(getInventoryStatus(8, 10)).toBe('low');
    expect(getInventoryStatus(11, 10)).toBe('ok');
  });

  it('normalizes product list and maps low stock view model', () => {
    const products = normalizeProductListResponse({
      items: [{ id: 'p-2', detalle: 'Azucar', stock: 5, stock_minimo: 8 } as any],
    });

    expect(products).toHaveLength(1);
    expect(mapLowStockProduct(products[0], 'unid.')).toEqual({
      id: 'p-2',
      name: 'Azucar',
      currentStock: 5,
      minStock: 8,
      unit: 'unid.',
    });
  });

  it('returns empty list when response shape is invalid', () => {
    const products = normalizeProductListResponse({ items: null as any });
    expect(products).toEqual([]);
  });
});
