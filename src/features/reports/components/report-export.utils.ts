import type { ExportReportPayload, ReportExportResult } from '@/src/lib/api/reports-api';

type ReportPeriod = 'today' | 'week' | 'month' | 'quarter';

type DownloadDocumentDependencies = {
  createElement: (tagName: 'a') => HTMLAnchorElement;
  appendChild: (node: HTMLAnchorElement) => void;
  createObjectURL: (blob: Blob) => string;
  revokeObjectURL: (url: string) => void;
};

function toDateOnly(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function minusDays(base: Date, days: number): Date {
  const next = new Date(base);
  next.setUTCDate(next.getUTCDate() - days);
  return next;
}

export function buildReportExportPayload(period: ReportPeriod, now: Date = new Date()): ExportReportPayload {
  const fecha_hasta = toDateOnly(now);

  const rangeDaysByPeriod: Record<ReportPeriod, number> = {
    today: 0,
    week: 6,
    month: 29,
    quarter: 89,
  };

  const fecha_desde = toDateOnly(minusDays(now, rangeDaysByPeriod[period]));

  return {
    reportType: 'ventas_diarias',
    filters: {
      fecha_desde,
      fecha_hasta,
    },
  };
}

export function triggerBrowserReportDownload(
  result: ReportExportResult,
  deps?: DownloadDocumentDependencies
): void {
  const dependencies: DownloadDocumentDependencies =
    deps ?? {
      createElement: (tagName) => document.createElement(tagName),
      appendChild: (node) => document.body.appendChild(node),
      createObjectURL: (blob) => URL.createObjectURL(blob),
      revokeObjectURL: (url) => URL.revokeObjectURL(url),
    };

  const link = dependencies.createElement('a');
  const blobUrl = dependencies.createObjectURL(result.blob);

  link.href = blobUrl;
  link.download = result.fileName;

  dependencies.appendChild(link);
  link.click();
  link.remove();
  dependencies.revokeObjectURL(blobUrl);
}
