type RequestClient = {
  request: (path: string, init?: RequestInit) => Promise<Response>;
};

import { parseApiResponse } from './api-error';

export interface Producto {
  id: string;
  codigo: string | null;
  codigo_barras: string | null;
  detalle: string;
  categoria_id?: string | null;
  categoria?: string | { codigo?: string | null; nombre?: string | null } | null;
  precio_venta: number;
  stock?: number;
  stock_minimo: number;
  maneja_stock?: boolean;
  activo: boolean;
  es_codigo_especial?: boolean;
  requiere_precio_manual?: boolean;
}

export interface FindAllProductosParams {
  search?: string;
  categoryId?: string;
  isActive?: boolean;
  page?: number;
  activo?: boolean;
  limit?: number;
}

export interface FindAllProductosResponse {
  items: Producto[];
  meta?: unknown;
}

export interface UpsertProductoDto {
  codigo?: string | null;
  codigo_barras?: string | null;
  detalle: string;
  categoria_id?: string | null;
  precio_venta: number;
  stock?: number;
  stock_minimo?: number;
  activo?: boolean;
  es_codigo_especial?: boolean;
  requiere_precio_manual?: boolean;
}

function toQueryString(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') search.set(key, value);
  });
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

function normalizeSearch(search?: string): string | undefined {
  const trimmed = search?.trim();
  return trimmed ? trimmed : undefined;
}

async function parseResponse(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function isProducto(value: unknown): value is Producto {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<Producto>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.detalle === 'string' &&
    typeof candidate.precio_venta === 'number' &&
    (candidate.stock === undefined || typeof candidate.stock === 'number') &&
    typeof candidate.stock_minimo === 'number' &&
    (candidate.maneja_stock === undefined || typeof candidate.maneja_stock === 'boolean') &&
    typeof candidate.activo === 'boolean'
  );
}

function normalizeProductos(payload: unknown): Producto[] {
  if (Array.isArray(payload)) {
    return payload.filter(isProducto);
  }

  if (payload && typeof payload === 'object' && 'items' in payload) {
    const items = (payload as { items?: unknown }).items;
    return Array.isArray(items) ? items.filter(isProducto) : [];
  }

  return [];
}

function normalizeMeta(payload: unknown): unknown {
  if (payload && typeof payload === 'object' && 'meta' in payload) {
    return (payload as { meta?: unknown }).meta;
  }

  return undefined;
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

export function createProductosApi(client: RequestClient) {
  return {
    async findAll(params: FindAllProductosParams = {}): Promise<FindAllProductosResponse> {
      const isActive = params.isActive ?? params.activo;
      const query = toQueryString({
        search: normalizeSearch(params.search),
        categoryId: params.categoryId,
        isActive: isActive !== undefined ? String(isActive) : undefined,
        page: params.page !== undefined ? String(params.page) : undefined,
        limit: params.limit !== undefined ? String(params.limit) : undefined,
      });

      const response = await client.request(`/products${query}`, { method: 'GET' });
      const payload = await parseApiResponse<unknown>(response, 'Error al listar productos');
      return { items: normalizeProductos(payload), meta: normalizeMeta(payload) };
    },

    async findByBarcode(barcode: string): Promise<Producto | null> {
      const response = await client.request(`/products/barcode/${encodeURIComponent(barcode)}`, {
        method: 'GET',
      });

      if (response.status === 404) {
        return null;
      }

      const payload = await parseResponseOrThrow<unknown>(response, 'Error al buscar producto por código de barras');
      return isProducto(payload) ? payload : null;
    },

    async create(payload: UpsertProductoDto): Promise<Producto> {
      const response = await client.request('/products', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      const data = await parseResponseOrThrow<unknown>(response, 'Error al crear producto');
      if (!isProducto(data)) {
        throw new Error('Respuesta inválida de producto');
      }
      return data;
    },

    async findById(id: string): Promise<Producto | null> {
      const response = await client.request(`/products/${encodeURIComponent(id)}`, { method: 'GET' });
      if (response.status === 404) {
        return null;
      }

      const data = await parseResponseOrThrow<unknown>(response, 'Error al obtener producto');
      return isProducto(data) ? data : null;
    },

    async update(id: string, payload: Partial<UpsertProductoDto>): Promise<Producto> {
      const response = await client.request(`/products/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });

      const data = await parseResponseOrThrow<unknown>(response, 'Error al actualizar producto');
      if (!isProducto(data)) {
        throw new Error('Respuesta inválida de producto');
      }
      return data;
    },

    async updateStock(id: string, stock: number): Promise<Producto> {
      const response = await client.request(`/products/${encodeURIComponent(id)}/stock`, {
        method: 'PATCH',
        body: JSON.stringify({ stock }),
      });

      const data = await parseResponseOrThrow<unknown>(response, 'Error al actualizar stock del producto');
      if (!isProducto(data)) {
        throw new Error('Respuesta inválida de producto');
      }
      return data;
    },

    async remove(id: string): Promise<void> {
      const response = await client.request(`/products/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      await parseResponseOrThrow(response, 'Error al eliminar producto');
    },
  };
}
