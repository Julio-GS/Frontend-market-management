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
    const result = await api.findAll({ search: 'yerba', isActive: true, page: 1, limit: 10 });

    expect(request).toHaveBeenCalledWith('/products?search=yerba&isActive=true&page=1&limit=10', { method: 'GET' });
    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.detalle).toBe('Yerba');
  });

  it('acepta array backend de productos sin stock explícito', async () => {
    const request = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [
        {
          id: 'p-barcode',
          codigo: '779123',
          codigo_barras: '779123',
          detalle: 'Gaseosa Cola 2L',
          precio_venta: 2500,
          stock_minimo: 0,
          maneja_stock: true,
          activo: true,
        },
      ],
    });

    const api = createProductosApi({ request });
    const result = await api.findAll({ search: '779123', isActive: true });

    expect(result.items).toEqual([
      expect.objectContaining({
        id: 'p-barcode',
        codigo: '779123',
        codigo_barras: '779123',
        detalle: 'Gaseosa Cola 2L',
        precio_venta: 2500,
        stock_minimo: 0,
        maneja_stock: true,
        activo: true,
      }),
    ]);
  });

  it('preserva flags backend para producto manual/especial con precio cero', async () => {
    const request = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        items: [
          {
            id: 'prod-fiambreria',
            codigo: 'F',
            codigo_barras: 'F',
            detalle: 'FIAMBRERÍA (precio manual)',
            categoria_id: null,
            precio_venta: 0,
            stock: 1,
            stock_minimo: 0,
            activo: true,
            es_codigo_especial: true,
            requiere_precio_manual: true,
          },
        ],
      }),
    });

    const api = createProductosApi({ request });
    const result = await api.findAll({ search: 'F', isActive: true });

    expect(result.items[0]).toMatchObject({
      codigo: 'F',
      codigo_barras: 'F',
      precio_venta: 0,
      es_codigo_especial: true,
      requiere_precio_manual: true,
    });
  });

  it('omite search vacío y conserva meta en la respuesta', async () => {
    const request = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        items: [],
        meta: { page: 1, limit: 10, total: 0, totalPages: 0 },
      }),
    });

    const api = createProductosApi({ request });
    const result = await api.findAll({ search: '   ', isActive: true, page: 1, limit: 10 });

    expect(request).toHaveBeenCalledWith('/products?isActive=true&page=1&limit=10', { method: 'GET' });
    expect(result.meta).toEqual({ page: 1, limit: 10, total: 0, totalPages: 0 });
  });

  it('normaliza errores 400 con details[] en el mensaje', async () => {
    const request = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({
        message: 'Validation failed',
        details: ['search must be at least 2 chars', 'limit must be <= 50'],
      }),
    });

    const api = createProductosApi({ request });

    await expect(api.findAll({ search: 'a', isActive: true, page: 1, limit: 10 })).rejects.toMatchObject({
      status: 400,
      messages: ['search must be at least 2 chars', 'limit must be <= 50'],
    });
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
