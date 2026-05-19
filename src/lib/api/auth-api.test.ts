import { describe, expect, it, vi } from 'vitest';

import { createAuthApi } from './auth-api';

describe('createAuthApi', () => {
  it('envía credenciales a /auth/login y devuelve auth payload', async () => {
    const request = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        access_token: 'access-token',
        refresh_token: 'refresh-token',
        user: {
          id: 'user-1',
          username: 'admin',
          nombre_completo: 'Admin User',
          rol: 'admin',
          activo: true,
          created_at: '2026-01-01T00:00:00.000Z',
          updated_at: '2026-01-01T00:00:00.000Z',
        },
      }),
    });

    const api = createAuthApi({ request });
    const payload = await api.login({ username: 'admin', password: 'Admin123!' });

    expect(request).toHaveBeenCalledWith('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username: 'admin', password: 'Admin123!' }),
    });
    expect(payload.access_token).toBe('access-token');
    expect(payload.user.username).toBe('admin');
  });

  it('envía refresh_token a /auth/refresh', async () => {
    const request = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ access_token: 'new-access-token' }),
    });

    const api = createAuthApi({ request });
    const payload = await api.refresh({ refresh_token: 'refresh-token' });

    expect(request).toHaveBeenCalledWith('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: 'refresh-token' }),
    });
    expect(payload.access_token).toBe('new-access-token');
  });

  it('lanza error con mensaje del backend cuando login falla', async () => {
    const request = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ message: 'Invalid credentials' }),
    });

    const api = createAuthApi({ request });

    await expect(api.login({ username: 'admin', password: 'bad' })).rejects.toThrow(
      'Invalid credentials'
    );
  });
});
