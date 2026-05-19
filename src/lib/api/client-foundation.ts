import { browserTokenDriver } from './browser-token-driver';
import { createAuthApi } from './auth-api';
import { createApiHttpClient } from './http-client';
import { createInventarioApi } from './inventario-api';
import { createPricingApi } from './pricing-api';
import { createProductosApi } from './productos-api';
import { createReportsApi } from './reports-api';
import { createVentasApi } from './ventas-api';
import { createBearerTokenStore } from './token-storage';

export const tokenStore = createBearerTokenStore(browserTokenDriver);

export const apiHttpClient = createApiHttpClient({
  baseUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1',
  getAccessToken: async () => tokenStore.getAccessToken(),
  getRefreshToken: async () => tokenStore.getRefreshToken(),
  setTokens: async (accessToken: string, refreshToken?: string) => {
    const nextRefreshToken = refreshToken ?? tokenStore.getRefreshToken();
    if (!nextRefreshToken) {
      return;
    }

    tokenStore.setTokens(accessToken, nextRefreshToken);
  },
  clearTokens: async () => {
    tokenStore.clear();
  },
});

export const authApi = createAuthApi(apiHttpClient);
export const productosApi = createProductosApi(apiHttpClient);
export const inventarioApi = createInventarioApi(apiHttpClient);
export const pricingApi = createPricingApi(apiHttpClient);
export const ventasApi = createVentasApi(apiHttpClient);
export const reportsApi = createReportsApi(apiHttpClient);

export const apiClients = {
  auth: authApi,
  productos: productosApi,
  inventario: inventarioApi,
  pricing: pricingApi,
  ventas: ventasApi,
  reports: reportsApi,
};
