import { describe, expect, it, vi } from 'vitest';

import { createReportsApi } from './reports-api';

describe('createReportsApi', () => {
  it('normaliza ventas diarias del backend en español', async () => {
    const request = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        { fecha: '2026-05-05', total_ventas: 8000, cantidad_ventas: 4 },
        { fecha: '2026-05-06', total_ventas: 10000, cantidad_ventas: 5 },
      ],
    });

    const api = createReportsApi({ request });
    const result = await api.getVentasDiarias();

    expect(request).toHaveBeenCalledWith('/reports/ventas-diarias', { method: 'GET' });
    expect(result).toEqual([
      { fecha: '2026-05-05', ventas: 8000, transacciones: 4 },
      { fecha: '2026-05-06', ventas: 10000, transacciones: 5 },
    ]);
  });

  it('arma métricas de dashboard usando contrato backend real', async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [
          { fecha: '2026-05-05', total_ventas: 8000, cantidad_ventas: 4 },
          { fecha: '2026-05-06', total_ventas: 10000, cantidad_ventas: 5 },
        ],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [
          { id: 'p1', nombre: 'Yerba', stock_actual: 2, stock_minimo: 5 },
          { id: 'p2', nombre: 'Azucar', stock_actual: 1, stock_minimo: 4 },
        ],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ total_value: 750000 }),
      });

    const api = createReportsApi({ request });
    const result = await api.getDashboardMetrics();

    expect(request).toHaveBeenNthCalledWith(1, '/reports/ventas-diarias', { method: 'GET' });
    expect(request).toHaveBeenNthCalledWith(2, '/inventory/low-stock', { method: 'GET' });
    expect(request).toHaveBeenNthCalledWith(3, '/products/total-value', { method: 'GET' });

    expect(result).toEqual({
      totalSales: 10000,
      transactionCount: 5,
      changeVsYesterday: 25,
      lowStockCount: 2,
      lowStockItems: [
        { id: 'p1', name: 'Yerba', currentStock: 2, minStock: 5 },
        { id: 'p2', name: 'Azucar', currentStock: 1, minStock: 4 },
      ],
      inventoryValue: 750000,
      inventoryChange: 0,
    });
  });

  it('propaga error del backend cuando falla reportes', async () => {
    const request = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ message: 'No autorizado' }),
    });

    const api = createReportsApi({ request });

    await expect(api.getDashboardMetrics()).rejects.toThrow('No autorizado');
  });
});
