import { describe, expect, it, vi } from 'vitest';

import { createReportsApi } from './reports-api';

describe('createReportsApi', () => {
  it('envia filtros de fecha en ventas diarias', async () => {
    const request = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [],
    });

    const api = createReportsApi({ request });
    await api.getVentasDiarias({ fecha_desde: '2026-01-01', fecha_hasta: '2026-01-31' });

    expect(request).toHaveBeenCalledWith(
      '/reports/ventas-diarias?fecha_desde=2026-01-01&fecha_hasta=2026-01-31',
      { method: 'GET' }
    );
  });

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

  it('consulta reporte stock actual', async () => {
    const request = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        { id: 'p1', nombre: 'Yerba', stock_actual: 2, stock_minimo: 5 },
      ],
    });

    const api = createReportsApi({ request });
    const result = await api.getStockActual();

    expect(request).toHaveBeenCalledWith('/reports/stock-actual', { method: 'GET' });
    expect(result).toEqual([{ id: 'p1', name: 'Yerba', currentStock: 2, minStock: 5 }]);
  });

  it('exporta PDF y conserva contexto de filtros', async () => {
    const blob = new Blob(['pdf'], { type: 'application/pdf' });
    const request = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: {
        get: (name: string) => {
          if (name.toLowerCase() === 'content-type') return 'application/pdf';
          if (name.toLowerCase() === 'content-disposition') {
            return 'attachment; filename="stock-actual.pdf"';
          }
          return null;
        },
      },
      blob: async () => blob,
      json: async () => ({})
    });

    const api = createReportsApi({ request });
    const filters = { fecha_desde: '2026-01-01', fecha_hasta: '2026-01-31' };
    const result = await api.exportPdf({ reportType: 'stock_actual', filters });

    expect(request).toHaveBeenCalledWith('/reports/export-pdf', {
      method: 'POST',
      body: JSON.stringify({ reportType: 'stock_actual', filters }),
    });
    expect(result.fileName).toBe('stock-actual.pdf');
    expect(result.extension).toBe('pdf');
    expect(result.filters).toEqual(filters);
    expect(result.blob).toBe(blob);
  });

  it('exporta Excel con nombre por defecto si backend no lo envia', async () => {
    const blob = new Blob(['xlsx'], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const request = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: {
        get: (name: string) => {
          if (name.toLowerCase() === 'content-type') {
            return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
          }
          return null;
        },
      },
      blob: async () => blob,
      json: async () => ({})
    });

    const api = createReportsApi({ request });
    const result = await api.exportExcel({ reportType: 'ventas_diarias', filters: {} });

    expect(request).toHaveBeenCalledWith('/reports/export-excel', {
      method: 'POST',
      body: JSON.stringify({ reportType: 'ventas_diarias', filters: {} }),
    });
    expect(result.fileName).toBe('ventas_diarias.xlsx');
    expect(result.extension).toBe('xlsx');
    expect(result.blob).toBe(blob);
  });
});
