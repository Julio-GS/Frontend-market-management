/**
 * Canonical backend error contract
 * 400 validation, 401 auth, 403 forbidden, 404 not found, 409 conflict, 503 service unavailable.
 *
 * This mapping is part of the integration boundary and must stay aligned with SDD spec/error scenarios.
 */
const STATUS_CODE_MAP = {
  400: 'validation_error',
  401: 'unauthorized',
  403: 'forbidden',
  404: 'not_found',
  409: 'conflict',
  503: 'service_unavailable',
} as const;

type KnownStatusCode = keyof typeof STATUS_CODE_MAP;

type ErrorPayload = {
  statusCode?: number;
  message?: string | string[];
  error?: string;
  details?: string[];
};

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly messages: string[];
  readonly raw?: unknown;

  constructor(options: { status: number; code: string; messages: string[]; raw?: unknown }) {
    super(options.messages[0] ?? 'Unexpected API error');
    this.name = 'ApiError';
    this.status = options.status;
    this.code = options.code;
    this.messages = options.messages;
    this.raw = options.raw;
  }
}

function normalizeMessages(payload: unknown, fallback: string): string[] {
  if (typeof payload === 'object' && payload !== null && 'details' in payload) {
    const details = (payload as ErrorPayload).details;
    if (Array.isArray(details)) {
      const filtered = details.filter((item): item is string => typeof item === 'string' && item.length > 0);
      if (filtered.length > 0) {
        return filtered;
      }
    }
  }

  if (typeof payload === 'object' && payload !== null && 'message' in payload) {
    const message = (payload as ErrorPayload).message;
    if (Array.isArray(message)) {
      const filtered = message.filter((item): item is string => typeof item === 'string' && item.length > 0);
      if (filtered.length > 0) {
        return filtered;
      }
    }

    if (typeof message === 'string' && message.length > 0) {
      return [message];
    }
  }

  return [fallback];
}

function statusToCode(status: number): string {
  return STATUS_CODE_MAP[status as KnownStatusCode] ?? 'unknown_error';
}

export function normalizeApiError(status: number, payload: unknown, fallback: string): ApiError {
  return new ApiError({
    status,
    code: statusToCode(status),
    messages: normalizeMessages(payload, fallback),
    raw: payload,
  });
}

export async function parseApiResponse<T>(response: Pick<Response, 'ok' | 'status' | 'json'>, fallback: string): Promise<T> {
  const payload = await response.json();

  if (!response.ok) {
    throw normalizeApiError(response.status, payload, fallback);
  }

  return payload as T;
}
