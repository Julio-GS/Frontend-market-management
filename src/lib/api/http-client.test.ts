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

  it('hace refresh y reintenta una vez cuando recibe 401', async () => {
    const setTokens = vi.fn();
    const clearTokens = vi.fn();
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({}) })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ access_token: 'nuevo-access', refresh_token: 'nuevo-refresh' }),
      })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ ok: true }) });

    const client = createApiHttpClient({
      baseUrl: 'http://localhost:3001/api/v1',
      getAccessToken: async () => 'access-viejo',
      getRefreshToken: async () => 'refresh-viejo',
      setTokens,
      clearTokens,
      refreshPath: '/auth/refresh',
      fetcher,
    });

    const response = await client.request('/products', { method: 'GET' });

    expect(response.ok).toBe(true);
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(fetcher.mock.calls[1]?.[0]).toContain('/auth/refresh');
    expect(fetcher.mock.calls[2]?.[0]).toContain('/products');
    expect(setTokens).toHaveBeenCalledWith('nuevo-access', 'nuevo-refresh');
    expect(clearTokens).not.toHaveBeenCalled();
  });

  it('limpia tokens si refresh falla tras 401', async () => {
    const clearTokens = vi.fn();
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({}) })
      .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({}) });

    const client = createApiHttpClient({
      baseUrl: 'http://localhost:3001/api/v1',
      getAccessToken: async () => 'access-viejo',
      getRefreshToken: async () => 'refresh-viejo',
      setTokens: vi.fn(),
      clearTokens,
      refreshPath: '/auth/refresh',
      fetcher,
    });

    const response = await client.request('/products', { method: 'GET' });

    expect(response.status).toBe(401);
    expect(clearTokens).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('limpia tokens cuando no hay refresh token disponible tras 401', async () => {
    const clearTokens = vi.fn();
    const fetcher = vi.fn().mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({}) });

    const client = createApiHttpClient({
      baseUrl: 'http://localhost:3001/api/v1',
      getAccessToken: async () => 'access-viejo',
      getRefreshToken: async () => null,
      setTokens: vi.fn(),
      clearTokens,
      refreshPath: '/auth/refresh',
      fetcher,
    });

    const response = await client.request('/products', { method: 'GET' });

    expect(response.status).toBe(401);
    expect(clearTokens).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('usa single-flight: dos 401 paralelos disparan un solo refresh', async () => {
    const setTokens = vi.fn();
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/auth/refresh')) {
        return { ok: true, status: 200, json: async () => ({ access_token: 'nuevo-access' }) };
      }

      if (url.includes('/products')) {
        const retryHeader = String((fetcher.mock.calls.length > 2));
        return retryHeader === 'true'
          ? { ok: true, status: 200, json: async () => ({ ok: true }) }
          : { ok: false, status: 401, json: async () => ({}) };
      }

      return { ok: true, status: 200, json: async () => ({}) };
    });

    const client = createApiHttpClient({
      baseUrl: 'http://localhost:3001/api/v1',
      getAccessToken: async () => 'access-viejo',
      getRefreshToken: async () => 'refresh-viejo',
      setTokens,
      clearTokens: vi.fn(),
      refreshPath: '/auth/refresh',
      fetcher: fetcher as unknown as typeof fetch,
    });

    const [a, b] = await Promise.all([
      client.request('/products', { method: 'GET' }),
      client.request('/products', { method: 'GET' }),
    ]);

    expect(a.ok).toBe(true);
    expect(b.ok).toBe(true);
    const refreshCalls = fetcher.mock.calls.filter(([url]) => String(url).includes('/auth/refresh'));
    expect(refreshCalls).toHaveLength(1);
    expect(setTokens).toHaveBeenCalledWith('nuevo-access', undefined);
  });
});
