import { describe, expect, it, vi } from 'vitest';

import type { ReportExportResult } from '@/src/lib/api/reports-api';

import { buildReportExportPayload, triggerBrowserReportDownload } from './report-export.utils';

describe('buildReportExportPayload', () => {
  it('construye payload de exportación semanal con rango de 7 días', () => {
    const fixedNow = new Date('2026-05-21T12:00:00.000Z');

    const result = buildReportExportPayload('week', fixedNow);

    expect(result).toEqual({
      reportType: 'ventas_diarias',
      filters: {
        fecha_desde: '2026-05-15',
        fecha_hasta: '2026-05-21',
      },
    });
  });

  it('triangula período mensual y diario con filtros distintos', () => {
    const fixedNow = new Date('2026-05-21T12:00:00.000Z');

    const monthPayload = buildReportExportPayload('month', fixedNow);
    const todayPayload = buildReportExportPayload('today', fixedNow);

    expect(monthPayload.filters).toEqual({
      fecha_desde: '2026-04-22',
      fecha_hasta: '2026-05-21',
    });
    expect(todayPayload.filters).toEqual({
      fecha_desde: '2026-05-21',
      fecha_hasta: '2026-05-21',
    });
  });
});

describe('triggerBrowserReportDownload', () => {
  it('dispara descarga binaria con filename y libera object URL', () => {
    const blob = new Blob(['pdf-content'], { type: 'application/pdf' });
    const exportResult: ReportExportResult = {
      blob,
      fileName: 'ventas_diarias.pdf',
      extension: 'pdf',
      contentType: 'application/pdf',
      filters: { fecha_desde: '2026-05-15', fecha_hasta: '2026-05-21' },
    };

    const click = vi.fn();
    const remove = vi.fn();
    const link = {
      href: '',
      download: '',
      click,
      remove,
    } as unknown as HTMLAnchorElement;

    const appendChild = vi.fn();
    const createElement = vi.fn().mockReturnValue(link);
    const createObjectURL = vi.fn().mockReturnValue('blob:download-url');
    const revokeObjectURL = vi.fn();

    triggerBrowserReportDownload(exportResult, {
      createElement,
      appendChild,
      createObjectURL,
      revokeObjectURL,
    });

    expect(createElement).toHaveBeenCalledWith('a');
    expect(appendChild).toHaveBeenCalledWith(link);
    expect(link.href).toBe('blob:download-url');
    expect(link.download).toBe('ventas_diarias.pdf');
    expect(click).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:download-url');
  });
});
