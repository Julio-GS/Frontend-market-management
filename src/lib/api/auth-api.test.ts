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

  it('envía register payload a /auth/register', async () => {
    const request = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        access_token: 'register-access-token',
        refresh_token: 'register-refresh-token',
        user: {
          id: 'user-2',
          username: 'johndoe',
          nombre_completo: 'John Doe',
          rol: 'cajero',
          activo: true,
          created_at: '2026-01-01T00:00:00.000Z',
          updated_at: '2026-01-01T00:00:00.000Z',
        },
      }),
    });

    const api = createAuthApi({ request });
    const payload = await api.register({
      username: 'johndoe',
      email: 'john.doe@omnia.com',
      password: 'SecurePassword123!',
      firstName: 'John',
      lastName: 'Doe',
      role: 'cajero',
    });

    expect(request).toHaveBeenCalledWith('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username: 'johndoe',
        email: 'john.doe@omnia.com',
        password: 'SecurePassword123!',
        firstName: 'John',
        lastName: 'Doe',
        role: 'cajero',
      }),
    });
    expect(payload.access_token).toBe('register-access-token');
  });

  it('hidrata sesión invocando /auth/me luego de login', async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          access_token: 'access-token',
          refresh_token: 'refresh-token',
          user: {
            id: 'stale-user',
            username: 'admin',
            nombre_completo: 'Stale Admin',
            rol: 'admin',
            activo: true,
            created_at: '2026-01-01T00:00:00.000Z',
            updated_at: '2026-01-01T00:00:00.000Z',
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'hydrated-user',
          username: 'admin',
          nombre_completo: 'Hydrated Admin',
          rol: 'admin',
          activo: true,
          created_at: '2026-01-01T00:00:00.000Z',
          updated_at: '2026-01-01T00:00:00.000Z',
        }),
      });

    const api = createAuthApi({ request });
    const payload = await api.loginAndHydrateSession({ username: 'admin', password: 'Admin123!' });

    expect(request).toHaveBeenNthCalledWith(1, '/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username: 'admin', password: 'Admin123!' }),
    });
    expect(request).toHaveBeenNthCalledWith(2, '/auth/me', { method: 'GET' });
    expect(payload.user.id).toBe('hydrated-user');
    expect(payload.user.nombre_completo).toBe('Hydrated Admin');
    expect(payload.access_token).toBe('access-token');
    expect(payload.refresh_token).toBe('refresh-token');
  });

  it('mantiene usuario de login si /auth/me falla durante la hidratación', async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          access_token: 'access-token',
          refresh_token: 'refresh-token',
          user: {
            id: 'login-user',
            username: 'admin',
            nombre_completo: 'Login Admin',
            rol: 'admin',
            activo: true,
            created_at: '2026-01-01T00:00:00.000Z',
            updated_at: '2026-01-01T00:00:00.000Z',
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({ message: 'Hydration unavailable' }),
      });

    const api = createAuthApi({ request });
    const payload = await api.loginAndHydrateSession({ username: 'admin', password: 'Admin123!' });

    expect(request).toHaveBeenNthCalledWith(2, '/auth/me', { method: 'GET' });
    expect(payload.user.id).toBe('login-user');
    expect(payload.user.nombre_completo).toBe('Login Admin');
    expect(payload.access_token).toBe('access-token');
  });
});
