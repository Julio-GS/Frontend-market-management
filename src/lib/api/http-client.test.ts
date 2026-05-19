import { describe, expect, it, vi } from 'vitest';

import { createApiHttpClient } from './http-client';

describe('createApiHttpClient', () => {
  it('inyecta Authorization bearer cuando hay token', async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    const client = createApiHttpClient({
      baseUrl: 'http://localhost:3001/api/v1',
      getAccessToken: async () => 'token-prueba',
      fetcher,
    });

    await client.request('/auth/profile');

    const [, init] = fetcher.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Record<string, string>;

    expect(headers.Authorization).toBe('Bearer token-prueba');
  });

  it('no inyecta Authorization cuando no hay token', async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    const client = createApiHttpClient({
      baseUrl: 'http://localhost:3001/api/v1',
      getAccessToken: async () => null,
      fetcher,
    });

    await client.request('/auth/profile');

    const [, init] = fetcher.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Record<string, string>;

    expect(headers.Authorization).toBeUndefined();
  });
});
