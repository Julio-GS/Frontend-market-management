import { ventasApi } from '../../../lib/api/client-foundation';
import type { AnularVentaDto, CreateVentaDto, Venta } from '../../../lib/api/ventas-api';

export type SalesRepositoryErrorCode = 'unauthorized' | 'forbidden' | 'service-unavailable' | 'unknown';

type ErrorLike = {
  status?: number;
  code?: string;
  message?: string;
  response?: {
    status?: number;
  };
};

export class SalesRepositoryError extends Error {
  readonly code: SalesRepositoryErrorCode;
  readonly status?: number;

  constructor(params: {
    code: SalesRepositoryErrorCode;
    message: string;
    status?: number;
    cause?: unknown;
  }) {
    super(params.message);
    this.name = 'SalesRepositoryError';
    this.code = params.code;
    this.status = params.status;
    this.cause = params.cause;
  }
}

function resolveStatus(error: ErrorLike): number | undefined {
  return error.status ?? error.response?.status;
}

function mapVentasError(error: unknown): SalesRepositoryError {
  const source = (error ?? {}) as ErrorLike;
  const status = resolveStatus(source);
  const message = source.message ?? 'Error inesperado en ventas';

  if (status === 401) {
    return new SalesRepositoryError({ code: 'unauthorized', status, message, cause: error });
  }

  if (status === 403) {
    return new SalesRepositoryError({ code: 'forbidden', status, message, cause: error });
  }

  if (source.code === 'ECONNABORTED' || message.toLowerCase().includes('timeout') || message === 'Network Error') {
    return new SalesRepositoryError({
      code: 'service-unavailable',
      status,
      message,
      cause: error,
    });
  }

  return new SalesRepositoryError({ code: 'unknown', status, message, cause: error });
}

interface VentasApiContract {
  create(payload: CreateVentaDto): Promise<Venta>;
  anular(id: string, payload: AnularVentaDto): Promise<Venta>;
}

export interface SalesRepository {
  createSale(payload: CreateVentaDto): Promise<Venta>;
  cancelSale(id: string, payload: AnularVentaDto): Promise<Venta>;
}

export function createSalesRepository({
  ventasApi: sourceVentasApi,
}: {
  ventasApi: VentasApiContract;
}): SalesRepository {
  return {
    async createSale(payload) {
      try {
        return await sourceVentasApi.create(payload);
      } catch (error) {
        throw mapVentasError(error);
      }
    },
    async cancelSale(id, payload) {
      try {
        return await sourceVentasApi.anular(id, payload);
      } catch (error) {
        throw mapVentasError(error);
      }
    },
  };
}

export const salesRepository = createSalesRepository({ ventasApi });
