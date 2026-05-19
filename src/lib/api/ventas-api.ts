import type { components } from './generated/openapi-types';

type RequestClient = {
  request: (path: string, init?: RequestInit) => Promise<Response>;
};

export type CreateVentaDto = components['schemas']['CreateVentaDto'];
export type AnularVentaDto = components['schemas']['AnularVentaDto'];
export type MedioPagoVenta = components['schemas']['MedioPagoDto'];
export type MedioPago = MedioPagoVenta['medio_pago'];

export const MEDIOS_PAGO: Record<string, MedioPago> = {
  EFECTIVO: 'efectivo',
  DEBITO: 'debito',
  CREDITO: 'credito',
  TRANSFERENCIA: 'transferencia',
  QR: 'qr',
};

export interface Venta {
  id: string;
  numero_ticket: string;
  updated_at: string;
}

async function parseResponse(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

async function parseResponseOrThrow<T>(response: Response, fallback: string): Promise<T> {
  const payload = await parseResponse(response);
  if (!response.ok) {
    const message =
      payload && typeof payload === 'object' && 'message' in payload
        ? (payload as { message?: string }).message
        : undefined;
    throw new Error(message ?? fallback);
  }
  return payload as T;
}

function toVenta(payload: unknown): Venta {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Respuesta inválida de venta');
  }

  const source = payload as Record<string, unknown>;
  const id = source.id;
  const numeroTicket = source.numero_ticket;
  const updatedAt = source.updated_at;

  if (typeof id !== 'string' || typeof numeroTicket !== 'string' || typeof updatedAt !== 'string') {
    throw new Error('Respuesta inválida de venta');
  }

  return {
    id,
    numero_ticket: numeroTicket,
    updated_at: updatedAt,
  };
}

export function createVentasApi(client: RequestClient) {
  return {
    async create(payload: CreateVentaDto): Promise<Venta> {
      const response = await client.request('/ventas', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      const data = await parseResponseOrThrow<unknown>(response, 'Error al crear la venta');
      return toVenta(data);
    },

    async anular(id: string, payload: AnularVentaDto): Promise<Venta> {
      const response = await client.request(`/ventas/${encodeURIComponent(id)}/anular`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      const data = await parseResponseOrThrow<unknown>(response, 'Error al anular la venta');
      return toVenta(data);
    },
  };
}
