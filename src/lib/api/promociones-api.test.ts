import { describe, expect, it, vi } from 'vitest';

import { createPromocionesApi } from './promociones-api';

describe('createPromocionesApi', () => {
  it('consulta /promociones con filtros backend-aligned', async () => {
    const request = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [
        {
          id: 'promo-1',
          nombre: '2x1 Galletitas',
          tipo: '2x1',
          fecha_inicio: '2026-05-01',
          fecha_fin: '2026-05-31',
          activo: true,
        },
      ],
    });

    const api = createPromocionesApi({ request });
    const result = await api.findAll({ activo: true, solo_vigentes: true, tipo: '2x1', page: 2, limit: 25 });

    expect(request).toHaveBeenCalledWith('/promociones?activo=true&solo_vigentes=true&tipo=2x1&page=2&limit=25', {
      method: 'GET',
    });
    expect(result).toHaveLength(1);
    expect(result[0]?.nombre).toBe('2x1 Galletitas');
  });

  it('crea promocion y asigna productos por /promociones/:id/productos', async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({
          id: 'promo-2',
          nombre: 'Descuento limpieza',
          tipo: 'descuento_porcentaje',
          valor_descuento: 20,
          fecha_inicio: '2026-06-01',
          fecha_fin: '2026-06-30',
          activo: true,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({ success: true }),
      });

    const api = createPromocionesApi({ request });
    const created = await api.create({
      nombre: 'Descuento limpieza',
      tipo: 'descuento_porcentaje',
      valor_descuento: 20,
      fecha_inicio: '2026-06-01',
      fecha_fin: '2026-06-30',
      productos_ids: ['prod-1', 'prod-2'],
    });

    await api.addProductos('promo-2', ['prod-1', 'prod-2']);

    expect(request).toHaveBeenNthCalledWith(1, '/promociones', {
      method: 'POST',
      body: JSON.stringify({
        nombre: 'Descuento limpieza',
        tipo: 'descuento_porcentaje',
        valor_descuento: 20,
        fecha_inicio: '2026-06-01',
        fecha_fin: '2026-06-30',
        productos_ids: ['prod-1', 'prod-2'],
      }),
    });
    expect(request).toHaveBeenNthCalledWith(2, '/promociones/promo-2/productos', {
      method: 'POST',
      body: JSON.stringify({ productos_ids: ['prod-1', 'prod-2'] }),
    });
    expect(created).toMatchObject({ id: 'promo-2', nombre: 'Descuento limpieza' });
  });

  it('consulta promociones vigentes por endpoint dedicado', async () => {
    const request = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        items: [
          {
            id: 'promo-3',
            nombre: 'Promo vigente',
            tipo: 'precio_especial',
            fecha_inicio: '2026-05-20',
            fecha_fin: '2026-05-21',
            activo: true,
          },
        ],
      }),
    });

    const api = createPromocionesApi({ request });
    const result = await api.findVigentes();

    expect(request).toHaveBeenCalledWith('/promociones/vigentes', { method: 'GET' });
    expect(result).toHaveLength(1);
    expect(result[0]?.id).toBe('promo-3');
  });
});
