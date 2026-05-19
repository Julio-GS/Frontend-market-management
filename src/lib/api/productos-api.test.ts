import { describe, expect, it, vi } from 'vitest';

import { createProductosApi } from './productos-api';

describe('createProductosApi', () => {
  it('consulta /products con query backend-aligned y normaliza items', async () => {
    const request = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        items: [
          {
            id: 'p-1',
            codigo: 'SKU-001',
            detalle: 'Yerba',
            precio_venta: 1200,
            stock: 10,
            stock_minimo: 3,
            maneja_stock: true,
            activo: true,
          },
        ],
      }),
    });

    const api = createProductosApi({ request });
    const result = await api.findAll({ search: 'yerba', activo: true, limit: 10 });

    expect(request).toHaveBeenCalledWith('/products?search=yerba&isActive=true', { method: 'GET' });
    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.detalle).toBe('Yerba');
  });

  it('devuelve null en findByBarcode cuando backend responde 404', async () => {
    const request = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      json: async () => ({ message: 'Product not found' }),
    });

    const api = createProductosApi({ request });
    const result = await api.findByBarcode('779123');

    expect(result).toBeNull();
  });
});
