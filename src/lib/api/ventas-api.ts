import type { components } from './generated/openapi-types';
import { parseApiResponse } from './api-error';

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

export interface FindAllVentasParams {
  page?: number;
  limit?: number;
  incluir_anuladas?: boolean;
}

async function parseResponseOrThrow<T>(response: Response, fallback: string): Promise<T> {
  return parseApiResponse<T>(response, fallback);
}

function toQueryString(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') search.set(key, value);
  });
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

function toVentas(payload: unknown): Venta[] {
  if (Array.isArray(payload)) {
    return payload.map(toVenta);
  }

  if (payload && typeof payload === 'object' && 'data' in payload) {
    const data = (payload as { data?: unknown }).data;
    return Array.isArray(data) ? data.map(toVenta) : [];
  }

  return [];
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

    async findAll(params: FindAllVentasParams = {}): Promise<Venta[]> {
      const query = toQueryString({
        page: params.page !== undefined ? String(params.page) : undefined,
        limit: params.limit !== undefined ? String(params.limit) : undefined,
        incluir_anuladas:
          params.incluir_anuladas !== undefined ? String(params.incluir_anuladas) : undefined,
      });

      const response = await client.request(`/ventas${query}`, { method: 'GET' });
      const payload = await parseResponseOrThrow<unknown>(response, 'Error al listar ventas');
      return toVentas(payload);
    },

    async findByTicket(numeroTicket: string): Promise<Venta | null> {
      const response = await client.request(`/ventas/ticket/${encodeURIComponent(numeroTicket)}`, {
        method: 'GET',
      });

      if (response.status === 404) {
        return null;
      }

      const payload = await parseResponseOrThrow<unknown>(response, 'Error al obtener venta por ticket');
      return toVenta(payload);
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
