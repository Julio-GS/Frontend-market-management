import { describe, expect, it, vi } from 'vitest';
import { createVentasApi, MEDIOS_PAGO, type CreateVentaDto } from './ventas-api';

describe('ventas-api', () => {
  it('crea venta usando contrato backend en español', async () => {
    const request = vi.fn(async () =>
      new Response(
        JSON.stringify({
          id: 'venta-1',
          numero_ticket: 'A-0001-00001234',
          updated_at: '2026-05-01T10:00:00.000Z',
        }),
        { status: 201 }
      )
    );
    const api = createVentasApi({ request });
    const payload: CreateVentaDto = {
      caja_id: '550e8400-e29b-41d4-a716-446655440000',
      items: [{ producto_id: 'prod-1', cantidad: 2, precio_manual: 120 }],
      medios_pago: [{ medio_pago: MEDIOS_PAGO.EFECTIVO, monto: 240 }],
      observaciones: 'Venta test',
    };

    const venta = await api.create(payload);

    expect(request).toHaveBeenCalledWith('/ventas', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    expect(venta).toEqual({
      id: 'venta-1',
      numero_ticket: 'A-0001-00001234',
      updated_at: '2026-05-01T10:00:00.000Z',
    });
  });

  it('anula venta con motivo_anulacion', async () => {
    const request = vi.fn(async () =>
      new Response(
        JSON.stringify({
          id: 'venta-1',
          numero_ticket: 'A-0001-00001234',
          updated_at: '2026-05-01T10:30:00.000Z',
        }),
        { status: 200 }
      )
    );
    const api = createVentasApi({ request });

    const venta = await api.anular('venta-1', { motivo_anulacion: 'Error de carga' });

    expect(request).toHaveBeenCalledWith('/ventas/venta-1/anular', {
      method: 'POST',
      body: JSON.stringify({ motivo_anulacion: 'Error de carga' }),
    });
    expect(venta.updated_at).toBe('2026-05-01T10:30:00.000Z');
  });

  it('lista ventas con query params del contrato backend', async () => {
    const request = vi.fn(async () =>
      new Response(
        JSON.stringify({
          data: [
            {
              id: 'venta-1',
              numero_ticket: 'A-0001-00001234',
              updated_at: '2026-05-01T10:00:00.000Z',
            },
          ],
        }),
        { status: 200 }
      )
    );
    const api = createVentasApi({ request });

    const ventas = await api.findAll({ page: 2, limit: 10, incluir_anuladas: true });

    expect(request).toHaveBeenCalledWith('/ventas?page=2&limit=10&incluir_anuladas=true', {
      method: 'GET',
    });
    expect(ventas).toHaveLength(1);
    expect(ventas[0]?.id).toBe('venta-1');
  });

  it('obtiene venta por numero de ticket', async () => {
    const request = vi.fn(async () =>
      new Response(
        JSON.stringify({
          id: 'venta-2',
          numero_ticket: 'A-0001-00004567',
          updated_at: '2026-05-01T11:00:00.000Z',
        }),
        { status: 200 }
      )
    );
    const api = createVentasApi({ request });

    const venta = await api.findByTicket('A-0001-00004567');

    expect(request).toHaveBeenCalledWith('/ventas/ticket/A-0001-00004567', { method: 'GET' });
    expect(venta?.numero_ticket).toBe('A-0001-00004567');
  });

  it('devuelve null cuando no existe ticket', async () => {
    const request = vi.fn(async () => new Response(JSON.stringify({ message: 'No encontrado' }), { status: 404 }));
    const api = createVentasApi({ request });

    const venta = await api.findByTicket('A-0001-00000000');

    expect(venta).toBeNull();
  });

  it('normaliza errores de contrato backend al listar ventas', async () => {
    const request = vi.fn(async () =>
      new Response(
        JSON.stringify({ statusCode: 409, message: ['Conflicto de caja abierta'], error: 'Conflict' }),
        { status: 409 }
      )
    );
    const api = createVentasApi({ request });

    await expect(api.findAll()).rejects.toMatchObject({
      status: 409,
      code: 'conflict',
      messages: ['Conflicto de caja abierta'],
    });
  });
});
