import type { components } from './generated/openapi-types';

type RequestClient = {
  request: (path: string, init?: RequestInit) => Promise<Response>;
};

type CalculatePriceDto = components['schemas']['CalculatePriceDto'];
type PriceCalculationResultDto = components['schemas']['PriceCalculationResultDto'];
type UpdateGlobalMarkupDto = components['schemas']['UpdateGlobalMarkupDto'];

export type PrecioCalculado = PriceCalculationResultDto;

export interface ActualizarMarkupGlobalResponse {
  message?: string;
  percentage?: number;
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

export function createPricingApi(client: RequestClient) {
  return {
    async calculatePrice(params: CalculatePriceDto): Promise<PrecioCalculado> {
      const response = await client.request('/pricing/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });

      return parseResponseOrThrow<PrecioCalculado>(response, 'Error al calcular precio');
    },

    async updateGlobalMarkup(markup: UpdateGlobalMarkupDto): Promise<ActualizarMarkupGlobalResponse> {
      const response = await client.request('/pricing/global-markup', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(markup),
      });

      return parseResponseOrThrow<ActualizarMarkupGlobalResponse>(
        response,
        'Error al actualizar markup global',
      );
    },

    async getPriceHistory(productId: string, limit?: number): Promise<unknown> {
      const query = toQueryString({ limit: limit !== undefined ? String(limit) : undefined });
      const response = await client.request(
        `/pricing/historia/producto/${encodeURIComponent(productId)}${query}`,
        { method: 'GET' },
      );

      return parseResponseOrThrow<unknown>(response, 'Error al obtener historial de precios');
    },
  };
}
