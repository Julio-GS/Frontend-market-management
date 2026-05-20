import { describe, expect, it, vi } from 'vitest';

import { createInventarioApi } from './inventario-api';

describe('createInventarioApi', () => {
  it('normaliza historial de movimientos con claves snake_case/camelCase', async () => {
    const request = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [
        {
          id: 'm-1',
          type: 'ENTRY',
          quantity: 5,
          previous_stock: 10,
          new_stock: 15,
          created_at: '2026-05-01T10:00:00.000Z',
          reason: 'Recepción',
        },
      ],
    });

    const api = createInventarioApi({ request });
    const movements = await api.getMovements('p-1', 'ENTRY', 20);

    expect(request).toHaveBeenCalledWith('/inventory/movements/p-1?type=ENTRY&limit=20', { method: 'GET' });
    expect(movements[0]).toMatchObject({
      id: 'm-1',
      previousStock: 10,
      newStock: 15,
      createdAt: '2026-05-01T10:00:00.000Z',
    });
  });

  it('normaliza respuesta de bulk movement para UI', async () => {
    const request = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ processedCount: 2, failedCount: 1, errors: [{ error: 'Stock insuficiente' }] }),
    });

    const api = createInventarioApi({ request });
    const result = await api.bulkMovement({
      items: [{ productId: 'p-1', stockQuantity: 5, enabled: true }],
      continueOnError: true,
    });

    expect(result).toEqual({
      success: false,
      processedCount: 2,
      failedCount: 1,
      errors: [{ error: 'Stock insuficiente' }],
      results: [],
      movements: [],
    });
  });

  it('envia ajustes de stock a /inventory/adjust', async () => {
    const request = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({}),
    });

    const api = createInventarioApi({ request });
    await api.adjustStock({
      productId: 'p-1',
      newStock: 25,
      reason: 'Physical inventory count',
    });

    expect(request).toHaveBeenCalledWith('/inventory/adjust', {
      method: 'POST',
      body: JSON.stringify({
        productId: 'p-1',
        newStock: 25,
        reason: 'Physical inventory count',
      }),
    });
  });

  it('preserva detalles de respuesta 207 en bulk movement', async () => {
    const request = vi.fn().mockResolvedValue({
      ok: true,
      status: 207,
      json: async () => ({
        processedCount: 1,
        failedCount: 1,
        results: [{ productId: 'p-1', success: true }],
        movements: [{ id: 'm-1' }],
        errors: [{ error: 'Producto no encontrado', productId: 'p-2' }],
      }),
    });

    const api = createInventarioApi({ request });
    const result = await api.bulkMovement({
      items: [{ productId: 'p-1', stockQuantity: 1, enabled: true }],
      continueOnError: true,
    });

    expect(result).toEqual({
      success: false,
      processedCount: 1,
      failedCount: 1,
      results: [{ productId: 'p-1', success: true }],
      movements: [{ id: 'm-1' }],
      errors: [{ error: 'Producto no encontrado', productId: 'p-2' }],
    });
  });
});
