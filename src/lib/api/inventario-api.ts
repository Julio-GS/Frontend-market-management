import type { components } from './generated/openapi-types';
import type { Producto } from './productos-api';

type RequestClient = {
  request: (path: string, init?: RequestInit) => Promise<Response>;
};

export type CreateMovementDto = components['schemas']['CreateMovementDto'];
export type StockAdjustmentDto = components['schemas']['StockAdjustmentDto'];
export type BulkMovementDto = components['schemas']['BulkMovementDto'];

export interface InventoryMovement {
  id: string;
  type: 'ENTRY' | 'EXIT' | 'ADJUSTMENT';
  quantity: number;
  previousStock: number;
  newStock: number;
  reason?: string;
  reference?: string;
  createdAt: string;
}

export interface BulkMovementResult {
  success: boolean;
  processedCount: number;
  failedCount: number;
  results: unknown[];
  movements: unknown[];
  errors: Array<{ error: string; productId?: string }>;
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

function toMovement(input: unknown): InventoryMovement | null {
  if (!input || typeof input !== 'object') return null;
  const value = input as Record<string, unknown>;

  const type = value.type;
  const quantity = value.quantity;
  const createdAt = (value.createdAt as string | undefined) ?? (value.created_at as string | undefined);
  const previousStock =
    (value.previousStock as number | undefined) ?? (value.previous_stock as number | undefined);
  const newStock = (value.newStock as number | undefined) ?? (value.new_stock as number | undefined);

  if (
    typeof value.id !== 'string' ||
    (type !== 'ENTRY' && type !== 'EXIT' && type !== 'ADJUSTMENT') ||
    typeof quantity !== 'number' ||
    typeof previousStock !== 'number' ||
    typeof newStock !== 'number' ||
    typeof createdAt !== 'string'
  ) {
    return null;
  }

  return {
    id: value.id,
    type,
    quantity,
    previousStock,
    newStock,
    reason: typeof value.reason === 'string' ? value.reason : undefined,
    reference: typeof value.reference === 'string' ? value.reference : undefined,
    createdAt,
  };
}

function toQueryString(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') search.set(key, value);
  });
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

export function createInventarioApi(client: RequestClient) {
  return {
    async createMovement(payload: CreateMovementDto): Promise<void> {
      const response = await client.request('/inventory/movement', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await parseResponseOrThrow(response, 'Error al crear movimiento de inventario');
    },

    async adjustStock(payload: StockAdjustmentDto): Promise<void> {
      const response = await client.request('/inventory/adjust', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await parseResponseOrThrow(response, 'Error al ajustar stock');
    },

    async getMovements(
      productId: string,
      type?: 'ENTRY' | 'EXIT' | 'ADJUSTMENT',
      limit = 50
    ): Promise<InventoryMovement[]> {
      const query = toQueryString({ type, limit: String(limit) });
      const response = await client.request(`/inventory/movements/${encodeURIComponent(productId)}${query}`, {
        method: 'GET',
      });
      const payload = await parseResponseOrThrow<unknown>(response, 'Error al obtener movimientos');
      if (!Array.isArray(payload)) return [];
      return payload.map(toMovement).filter((m): m is InventoryMovement => m !== null);
    },

    async getLowStock(threshold?: number): Promise<Producto[]> {
      const query = toQueryString({ threshold: threshold !== undefined ? String(threshold) : undefined });
      const response = await client.request(`/inventory/low-stock${query}`, { method: 'GET' });
      const payload = await parseResponseOrThrow<unknown>(response, 'Error al obtener productos con stock bajo');
      if (Array.isArray(payload)) return payload as Producto[];

      if (payload && typeof payload === 'object' && 'items' in payload) {
        const items = (payload as { items?: unknown }).items;
        return Array.isArray(items) ? (items as Producto[]) : [];
      }

      return [];
    },

    async bulkMovement(payload: BulkMovementDto): Promise<BulkMovementResult> {
      const response = await client.request('/inventory/bulk-movement', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const data = await parseResponseOrThrow<unknown>(response, 'Error al crear movimiento masivo');

      const parsed = (data ?? {}) as Partial<BulkMovementResult>;
      const processedCount = typeof parsed.processedCount === 'number' ? parsed.processedCount : 0;
      const failedCount = typeof parsed.failedCount === 'number' ? parsed.failedCount : 0;
      const errors = Array.isArray(parsed.errors) ? parsed.errors : [];
      const results = Array.isArray(parsed.results) ? parsed.results : [];
      const movements = Array.isArray(parsed.movements) ? parsed.movements : [];
      const success =
        typeof parsed.success === 'boolean'
          ? parsed.success
          : failedCount === 0 && response.status !== 207;

      return {
        success,
        processedCount,
        failedCount,
        results,
        movements,
        errors: errors as Array<{ error: string; productId?: string }>,
      };
    },
  };
}
