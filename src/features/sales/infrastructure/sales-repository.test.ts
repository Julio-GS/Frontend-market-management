import { describe, expect, it, vi } from 'vitest';
import type { AnularVentaDto, CreateVentaDto, Venta } from '@/lib/api/ventas-api';
import { createSalesRepository, SalesRepositoryError } from './sales-repository';

describe('createSalesRepository', () => {
  it('delegates createSale to ventasApi.create with same payload', async () => {
    const venta: Venta = {
      id: 'sale-1',
      numero_ticket: 'A-0001-00000001',
      updated_at: '2026-05-08T03:00:00Z',
    };
    const create = vi.fn(async () => venta);
    const anular = vi.fn();
    const repository = createSalesRepository({ ventasApi: { create, anular } });

    const payload = { caja_id: 'caja-1', items: [], medios_pago: [] } as unknown as CreateVentaDto;

    await expect(repository.createSale(payload)).resolves.toEqual(venta);
    expect(create).toHaveBeenCalledWith(payload);
  });

  it('delegates cancelSale to ventasApi.anular with id and payload', async () => {
    const venta: Venta = {
      id: 'sale-2',
      numero_ticket: 'A-0001-00000002',
      updated_at: '2026-05-08T03:00:00Z',
    };
    const create = vi.fn();
    const anular = vi.fn(async () => venta);
    const repository = createSalesRepository({ ventasApi: { create, anular } });

    const payload = { motivo: 'error de carga' } as unknown as AnularVentaDto;
    await expect(repository.cancelSale('sale-2', payload)).resolves.toEqual(venta);
    expect(anular).toHaveBeenCalledWith('sale-2', payload);
  });

  it('maps 401 errors from /ventas to unauthorized repository errors', async () => {
    const create = vi.fn(async () => {
      throw Object.assign(new Error('No autorizado'), { status: 401 });
    });
    const anular = vi.fn();
    const repository = createSalesRepository({ ventasApi: { create, anular } });

    const payload = { caja_id: 'caja-1', items: [], medios_pago: [] } as unknown as CreateVentaDto;

    await expect(repository.createSale(payload)).rejects.toMatchObject({
      code: 'unauthorized',
      status: 401,
    });
    await expect(repository.createSale(payload)).rejects.toBeInstanceOf(SalesRepositoryError);
  });

  it('maps 403 errors from /ventas to forbidden repository errors', async () => {
    const create = vi.fn();
    const anular = vi.fn(async () => {
      throw Object.assign(new Error('Prohibido'), { response: { status: 403 } });
    });
    const repository = createSalesRepository({ ventasApi: { create, anular } });

    const payload = { motivo: 'sin permisos' } as unknown as AnularVentaDto;

    await expect(repository.cancelSale('sale-2', payload)).rejects.toMatchObject({
      code: 'forbidden',
      status: 403,
    });
  });

  it('maps timeout-like failures to unavailable repository errors', async () => {
    const create = vi.fn(async () => {
      throw Object.assign(new Error('timeout of 10000ms exceeded'), { code: 'ECONNABORTED' });
    });
    const anular = vi.fn();
    const repository = createSalesRepository({ ventasApi: { create, anular } });

    const payload = { caja_id: 'caja-1', items: [], medios_pago: [] } as unknown as CreateVentaDto;

    await expect(repository.createSale(payload)).rejects.toMatchObject({
      code: 'service-unavailable',
    });
  });

  it('maps network-like failures to unavailable repository errors', async () => {
    const create = vi.fn(async () => {
      throw new Error('Network Error');
    });
    const anular = vi.fn();
    const repository = createSalesRepository({ ventasApi: { create, anular } });

    const payload = { caja_id: 'caja-1', items: [], medios_pago: [] } as unknown as CreateVentaDto;

    await expect(repository.createSale(payload)).rejects.toMatchObject({
      code: 'service-unavailable',
    });
  });
});
