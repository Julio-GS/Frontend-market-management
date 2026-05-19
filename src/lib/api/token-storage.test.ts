import { describe, expect, it, vi, beforeEach } from 'vitest';

import { createBearerTokenStore } from './token-storage';

describe('createBearerTokenStore', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('retorna null cuando no hay token disponible', () => {
    const store = createBearerTokenStore({
      readAccessToken: () => null,
      readRefreshToken: () => null,
      writeTokens: vi.fn(),
      clearTokens: vi.fn(),
    });

    expect(store.getAccessToken()).toBeNull();
  });

  it('delegá escritura y limpieza de tokens en el storage driver', () => {
    const writeTokens = vi.fn();
    const clearTokens = vi.fn();

    const store = createBearerTokenStore({
      readAccessToken: () => 'a',
      readRefreshToken: () => 'r',
      writeTokens,
      clearTokens,
    });

    store.setTokens('access-123', 'refresh-456');
    store.clear();

    expect(writeTokens).toHaveBeenCalledWith('access-123', 'refresh-456');
    expect(clearTokens).toHaveBeenCalledTimes(1);
  });
});
