import type { components } from './generated/openapi-types';

type RequestClient = {
  request: (path: string, init?: RequestInit) => Promise<Response>;
};

export type CreatePromocionDto = components['schemas']['CreatePromocionDto'];
export type AddProductsToPromocionDto = components['schemas']['AddProductsToPromocionDto'];
export type PromocionTipo = CreatePromocionDto['tipo'];

export interface Promocion {
  id: string;
  nombre: string;
  descripcion?: string;
  tipo: PromocionTipo;
  valor_descuento?: number;
  fecha_inicio: string;
  fecha_fin: string;
  activo: boolean;
}

export interface FindAllPromocionesParams {
  activo?: boolean;
  solo_vigentes?: boolean;
  tipo?: PromocionTipo;
  page?: number;
  limit?: number;
}

function toQueryString(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') search.set(key, value);
  });
  const qs = search.toString();
  return qs ? `?${qs}` : '';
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

function isPromocion(value: unknown): value is Promocion {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<Promocion>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.nombre === 'string' &&
    typeof candidate.tipo === 'string' &&
    typeof candidate.fecha_inicio === 'string' &&
    typeof candidate.fecha_fin === 'string' &&
    typeof candidate.activo === 'boolean'
  );
}

function normalizePromociones(payload: unknown): Promocion[] {
  if (Array.isArray(payload)) {
    return payload.filter(isPromocion);
  }

  if (payload && typeof payload === 'object' && 'items' in payload) {
    const items = (payload as { items?: unknown }).items;
    return Array.isArray(items) ? items.filter(isPromocion) : [];
  }

  return [];
}

export function createPromocionesApi(client: RequestClient) {
  return {
    async findAll(params: FindAllPromocionesParams = {}): Promise<Promocion[]> {
      const query = toQueryString({
        activo: params.activo !== undefined ? String(params.activo) : undefined,
        solo_vigentes: params.solo_vigentes !== undefined ? String(params.solo_vigentes) : undefined,
        tipo: params.tipo,
        page: params.page !== undefined ? String(params.page) : undefined,
        limit: params.limit !== undefined ? String(params.limit) : undefined,
      });

      const response = await client.request(`/promociones${query}`, { method: 'GET' });
      const payload = await parseResponseOrThrow<unknown>(response, 'Error al listar promociones');
      return normalizePromociones(payload);
    },

    async findVigentes(): Promise<Promocion[]> {
      const response = await client.request('/promociones/vigentes', { method: 'GET' });
      const payload = await parseResponseOrThrow<unknown>(response, 'Error al obtener promociones vigentes');
      return normalizePromociones(payload);
    },

    async create(payload: CreatePromocionDto): Promise<Promocion> {
      const response = await client.request('/promociones', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      const data = await parseResponseOrThrow<unknown>(response, 'Error al crear promoción');
      if (!isPromocion(data)) {
        throw new Error('Respuesta inválida de promoción');
      }
      return data;
    },

    async addProductos(id: string, productos_ids: string[]): Promise<void> {
      const payload: AddProductsToPromocionDto = { productos_ids };
      const response = await client.request(`/promociones/${encodeURIComponent(id)}/productos`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      await parseResponseOrThrow(response, 'Error al asignar productos a la promoción');
    },
  };
}
