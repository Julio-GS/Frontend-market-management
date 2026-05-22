import { beforeEach, describe, expect, it, vi } from 'vitest';

const tokenStoreMock = {
  getAccessToken: vi.fn(() => 'access-token'),
  getRefreshToken: vi.fn(() => 'refresh-token'),
  setTokens: vi.fn(),
  clear: vi.fn(),
};

const httpClientMock = { request: vi.fn() };
const authApiMock = { login: vi.fn() };
const productosApiMock = { findAll: vi.fn() };
const inventarioApiMock = { findAll: vi.fn() };
const pricingApiMock = { getByProductId: vi.fn() };
const ventasApiMock = { create: vi.fn() };
const reportsApiMock = { dailySales: vi.fn() };

type HttpClientOptions = {
  getAccessToken: () => Promise<string | null>;
  getRefreshToken: () => Promise<string | null>;
  setTokens: (accessToken: string, refreshToken?: string) => Promise<void>;
  clearTokens: () => Promise<void>;
};

const createApiHttpClientMock = vi.fn((options: HttpClientOptions) => {
  void options;
  return httpClientMock;
});

vi.mock('./browser-token-driver', () => ({
  browserTokenDriver: {},
}));

vi.mock('./token-storage', () => ({
  createBearerTokenStore: vi.fn(() => tokenStoreMock),
}));

vi.mock('./http-client', () => ({
  createApiHttpClient: createApiHttpClientMock,
}));

vi.mock('./auth-api', () => ({
  createAuthApi: vi.fn(() => authApiMock),
}));

vi.mock('./productos-api', () => ({
  createProductosApi: vi.fn(() => productosApiMock),
}));

vi.mock('./inventario-api', () => ({
  createInventarioApi: vi.fn(() => inventarioApiMock),
}));

vi.mock('./pricing-api', () => ({
  createPricingApi: vi.fn(() => pricingApiMock),
}));

vi.mock('./ventas-api', () => ({
  createVentasApi: vi.fn(() => ventasApiMock),
}));

vi.mock('./reports-api', () => ({
  createReportsApi: vi.fn(() => reportsApiMock),
}));

describe('client-foundation', () => {
  beforeEach(() => {
    vi.resetModules();
    createApiHttpClientMock.mockClear();
  });

  it('wires token callbacks into createApiHttpClient', async () => {
    await import('./client-foundation');

    const firstCall = createApiHttpClientMock.mock.calls[0];
    expect(firstCall).toBeDefined();
    if (!firstCall) {
      throw new Error('Expected createApiHttpClient to be called');
    }

    const [options] = firstCall;
    await expect(options.getAccessToken()).resolves.toBe('access-token');
    await expect(options.getRefreshToken()).resolves.toBe('refresh-token');

    await options.setTokens('next-access', 'next-refresh');
    expect(tokenStoreMock.setTokens).toHaveBeenCalledWith('next-access', 'next-refresh');

    await options.clearTokens();
    expect(tokenStoreMock.clear).toHaveBeenCalledTimes(1);
  });

  it('exports normalized api client surface', async () => {
    const module = await import('./client-foundation');

    expect(module.apiClients.auth).toBe(module.authApi);
    expect(module.apiClients.productos).toBe(module.productosApi);
    expect(module.apiClients.inventario).toBe(module.inventarioApi);
    expect(module.apiClients.pricing).toBe(module.pricingApi);
    expect(module.apiClients.ventas).toBe(module.ventasApi);
    expect(module.apiClients.reports).toBe(module.reportsApi);
  });
});
