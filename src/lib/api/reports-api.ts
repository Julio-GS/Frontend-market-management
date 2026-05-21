import { normalizeApiError, parseApiResponse } from './api-error';

type RequestClient = {
  request: (path: string, init?: RequestInit) => Promise<Response>;
};

export interface ReportFilters {
  fecha_desde?: string;
  fecha_hasta?: string;
}

export type ReportType = 'stock_actual' | 'ventas_diarias';

export interface ExportReportPayload {
  reportType: ReportType;
  filters: ReportFilters;
}

export interface ReportExportResult {
  blob: Blob;
  fileName: string;
  extension: 'pdf' | 'xlsx';
  contentType: string;
  filters: ReportFilters;
}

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

function extractFileName(contentDisposition: string | null, fallback: string): string {
  if (!contentDisposition) return fallback;

  const match = contentDisposition.match(/filename="?([^";]+)"?/i);
  if (!match?.[1]) return fallback;

  return match[1].trim();
}

async function parseBinaryResponseOrThrow(
  response: Response,
  fallback: string,
  fallbackFileName: string,
  extension: 'pdf' | 'xlsx'
): Promise<{ blob: Blob; fileName: string; contentType: string; extension: 'pdf' | 'xlsx' }> {
  if (!response.ok) {
    const payload = await parseResponse(response);
    throw normalizeApiError(response.status, payload, fallback);
  }

  const contentType = response.headers.get('content-type') ?? 'application/octet-stream';
  const fileName = extractFileName(response.headers.get('content-disposition'), fallbackFileName);
  const blob = await response.blob();

  return { blob, fileName, contentType, extension };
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
    async getVentasDiarias(filters: ReportFilters = {}): Promise<VentasDiariasReporte[]> {
      const query = toQueryString({
        fecha_desde: filters.fecha_desde,
        fecha_hasta: filters.fecha_hasta,
      });

      const response = await client.request(`/reports/ventas-diarias${query}`, { method: 'GET' });
      const payload = await parseResponseOrThrow<unknown>(response, 'Error al obtener ventas diarias');
      return toVentasDiarias(payload);
    },

    async getStockActual(): Promise<DashboardLowStockItem[]> {
      const response = await client.request('/reports/stock-actual', { method: 'GET' });
      const payload = await parseResponseOrThrow<unknown>(response, 'Error al obtener stock actual');
      return toLowStockItems(payload);
    },

    async exportPdf(payload: ExportReportPayload): Promise<ReportExportResult> {
      const response = await client.request('/reports/export-pdf', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      const result = await parseBinaryResponseOrThrow(
        response,
        'Error al exportar reporte PDF',
        `${payload.reportType}.pdf`,
        'pdf'
      );

      return { ...result, filters: payload.filters };
    },

    async exportExcel(payload: ExportReportPayload): Promise<ReportExportResult> {
      const response = await client.request('/reports/export-excel', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      const result = await parseBinaryResponseOrThrow(
        response,
        'Error al exportar reporte Excel',
        `${payload.reportType}.xlsx`,
        'xlsx'
      );

      return { ...result, filters: payload.filters };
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
