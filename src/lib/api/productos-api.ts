type RequestClient = {
  request: (path: string, init?: RequestInit) => Promise<Response>;
};

export interface Producto {
  id: string;
  codigo: string | null;
  codigo_barras: string | null;
  detalle: string;
  categoria_id?: string | null;
  precio_venta: number;
  stock: number;
  stock_minimo: number;
  activo: boolean;
}

export interface FindAllProductosParams {
  search?: string;
  activo?: boolean;
  limit?: number;
}

export interface FindAllProductosResponse {
  items: Producto[];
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

function isProducto(value: unknown): value is Producto {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<Producto>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.detalle === 'string' &&
    typeof candidate.precio_venta === 'number' &&
    typeof candidate.stock === 'number' &&
    typeof candidate.stock_minimo === 'number' &&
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
      const query = toQueryString({
        search: params.search,
        isActive: params.activo !== undefined ? String(params.activo) : undefined,
      });

      const response = await client.request(`/products${query}`, { method: 'GET' });
      const payload = await parseResponseOrThrow<unknown>(response, 'Error al listar productos');
      return { items: normalizeProductos(payload) };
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
  };
}
