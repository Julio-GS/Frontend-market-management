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

  it('crea producto con payload backend-aligned (codigo, detalle, precio_venta)', async () => {
    const request = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({
        id: 'p-2',
        codigo: 'SKU-002',
        codigo_barras: '7790002',
        detalle: 'Azucar',
        categoria_id: 'cat-1',
        precio_venta: 1500,
        stock: 12,
        stock_minimo: 4,
        activo: true,
      }),
    });

    const api = createProductosApi({ request });
    const created = await api.create({
      codigo: 'SKU-002',
      codigo_barras: '7790002',
      detalle: 'Azucar',
      categoria_id: 'cat-1',
      precio_venta: 1500,
      stock: 12,
      stock_minimo: 4,
      activo: true,
    });

    expect(request).toHaveBeenCalledWith('/products', {
      method: 'POST',
      body: JSON.stringify({
        codigo: 'SKU-002',
        codigo_barras: '7790002',
        detalle: 'Azucar',
        categoria_id: 'cat-1',
        precio_venta: 1500,
        stock: 12,
        stock_minimo: 4,
        activo: true,
      }),
    });
    expect(created).toMatchObject({ id: 'p-2', detalle: 'Azucar', precio_venta: 1500 });
  });

  it('obtiene, actualiza, ajusta stock y elimina un producto por id', async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          id: 'p-3',
          codigo: 'SKU-003',
          codigo_barras: '7790003',
          detalle: 'Harina',
          precio_venta: 1800,
          stock: 9,
          stock_minimo: 2,
          activo: true,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          id: 'p-3',
          codigo: 'SKU-003',
          codigo_barras: '7790003',
          detalle: 'Harina 000',
          precio_venta: 1950,
          stock: 9,
          stock_minimo: 2,
          activo: true,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          id: 'p-3',
          codigo: 'SKU-003',
          codigo_barras: '7790003',
          detalle: 'Harina 000',
          precio_venta: 1950,
          stock: 15,
          stock_minimo: 2,
          activo: true,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 204,
        json: async () => null,
      });

    const api = createProductosApi({ request });

    const byId = await api.findById('p-3');
    const updated = await api.update('p-3', { detalle: 'Harina 000', precio_venta: 1950 });
    const withStock = await api.updateStock('p-3', 15);
    await api.remove('p-3');

    expect(request).toHaveBeenNthCalledWith(1, '/products/p-3', { method: 'GET' });
    expect(request).toHaveBeenNthCalledWith(2, '/products/p-3', {
      method: 'PATCH',
      body: JSON.stringify({ detalle: 'Harina 000', precio_venta: 1950 }),
    });
    expect(request).toHaveBeenNthCalledWith(3, '/products/p-3/stock', {
      method: 'PATCH',
      body: JSON.stringify({ stock: 15 }),
    });
    expect(request).toHaveBeenNthCalledWith(4, '/products/p-3', { method: 'DELETE' });

    expect(byId?.detalle).toBe('Harina');
    expect(updated.precio_venta).toBe(1950);
    expect(withStock.stock).toBe(15);
  });
});
