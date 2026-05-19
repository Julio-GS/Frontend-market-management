type RequestClient = {
  request: (path: string, init?: RequestInit) => Promise<Response>;
};

export interface DashboardLowStockItem {
  id: string;
  name: string;
  currentStock: number;
  minStock: number;
}

export interface DashboardMetrics {
  totalSales: number;
  transactionCount: number;
  changeVsYesterday: number;
  lowStockCount: number;
  lowStockItems: DashboardLowStockItem[];
  inventoryValue: number;
  inventoryChange: number;
}

export interface VentasDiariasReporte {
  fecha: string;
  ventas: number;
  transacciones: number;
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

function getNumber(source: Record<string, unknown>, ...keys: string[]): number {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return 0;
}

function getString(source: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === 'string' && value.trim().length > 0) return value;
  }
  return '';
}

function toLowStockItems(payload: unknown): DashboardLowStockItem[] {
  if (!Array.isArray(payload)) return [];

  return payload
    .map((entry, index) => {
      if (!entry || typeof entry !== 'object') return null;
      const source = entry as Record<string, unknown>;
      const id = getString(source, 'id', 'producto_id') || `low-stock-${index}`;
      const name = getString(source, 'nombre', 'name', 'producto_nombre') || 'Producto';
      return {
        id,
        name,
        currentStock: getNumber(source, 'stock_actual', 'currentStock', 'stock'),
        minStock: getNumber(source, 'stock_minimo', 'minStock'),
      };
    })
    .filter((item): item is DashboardLowStockItem => item !== null);
}

function toSalesRows(payload: unknown): Array<{ totalSales: number; transactionCount: number }> {
  if (!Array.isArray(payload)) return [];

  return payload
    .map((entry) => {
      if (!entry || typeof entry !== 'object') return null;
      const source = entry as Record<string, unknown>;
      return {
        totalSales: getNumber(source, 'total_ventas', 'totalSales', 'ventas'),
        transactionCount: getNumber(source, 'cantidad_ventas', 'transactionCount', 'transacciones'),
      };
    })
    .filter((row): row is { totalSales: number; transactionCount: number } => row !== null);
}

function toVentasDiarias(payload: unknown): VentasDiariasReporte[] {
  if (!Array.isArray(payload)) return [];

  return payload
    .map((entry, index) => {
      if (!entry || typeof entry !== 'object') return null;
      const source = entry as Record<string, unknown>;
      const fecha = getString(source, 'fecha', 'date') || `fila-${index}`;
      return {
        fecha,
        ventas: getNumber(source, 'total_ventas', 'totalSales', 'ventas'),
        transacciones: getNumber(source, 'cantidad_ventas', 'transactionCount', 'transacciones'),
      };
    })
    .filter((row): row is VentasDiariasReporte => row !== null);
}

function toInventoryValue(payload: unknown): number {
  if (!payload || typeof payload !== 'object') return 0;
  const source = payload as Record<string, unknown>;
  return getNumber(source, 'total_value', 'totalValue', 'valor_total');
}

function toDashboardMetrics(salesPayload: unknown, lowStockPayload: unknown, totalValuePayload: unknown): DashboardMetrics {
  const salesRows = toSalesRows(salesPayload);
  const lowStockItems = toLowStockItems(lowStockPayload);
  const inventoryValue = toInventoryValue(totalValuePayload);

  const today = salesRows.at(-1) ?? { totalSales: 0, transactionCount: 0 };
  const yesterday = salesRows.at(-2) ?? { totalSales: 0, transactionCount: 0 };

  const changeVsYesterday =
    yesterday.totalSales > 0
      ? ((today.totalSales - yesterday.totalSales) / yesterday.totalSales) * 100
      : 0;

  return {
    totalSales: today.totalSales,
    transactionCount: today.transactionCount,
    changeVsYesterday,
    lowStockCount: lowStockItems.length,
    lowStockItems,
    inventoryValue,
    inventoryChange: 0,
  };
}

export function createReportsApi(client: RequestClient) {
  return {
    async getVentasDiarias(): Promise<VentasDiariasReporte[]> {
      const response = await client.request('/reports/ventas-diarias', { method: 'GET' });
      const payload = await parseResponseOrThrow<unknown>(response, 'Error al obtener ventas diarias');
      return toVentasDiarias(payload);
    },

    async getDashboardMetrics(): Promise<DashboardMetrics> {
      const [salesResponse, lowStockResponse, totalValueResponse] = await Promise.all([
        client.request('/reports/ventas-diarias', { method: 'GET' }),
        client.request('/inventory/low-stock', { method: 'GET' }),
        client.request('/products/total-value', { method: 'GET' }),
      ]);

      const salesPayload = await parseResponseOrThrow<unknown>(
        salesResponse,
        'Error al obtener ventas diarias'
      );
      const lowStockPayload = await parseResponseOrThrow<unknown>(
        lowStockResponse,
        'Error al obtener productos con stock bajo'
      );
      const totalValuePayload = await parseResponseOrThrow<unknown>(
        totalValueResponse,
        'Error al obtener valor de inventario'
      );

      return toDashboardMetrics(salesPayload, lowStockPayload, totalValuePayload);
    },
  };
}
