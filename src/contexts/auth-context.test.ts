import { describe, expect, it } from 'vitest';
import {
  createLoginSessionSnapshot,
  hydrateUsuarioFromStorage,
  resolveRefreshFailureSessionAction,
} from './auth-context.utils';

describe('hydrateUsuarioFromStorage', () => {
  it('devuelve null cuando no hay token o usuario serializado', () => {
    expect(hydrateUsuarioFromStorage(null, null)).toBeNull();
    expect(hydrateUsuarioFromStorage('token', null)).toBeNull();
    expect(hydrateUsuarioFromStorage(null, '{}')).toBeNull();
  });

  it('parsea usuario válido en formato español', () => {
    const user = hydrateUsuarioFromStorage(
      'token',
      JSON.stringify({
        id: 'u1',
        username: 'cajero',
        nombre_completo: 'Juan Perez',
        rol: 'cajero',
      })
    );

    expect(user).not.toBeNull();
    expect(user?.username).toBe('cajero');
    expect(user?.nombre_completo).toBe('Juan Perez');
    expect(user?.rol).toBe('cajero');
  });

  it('rechaza usuario legacy en inglés fuera del boundary api-client', () => {
    const user = hydrateUsuarioFromStorage(
      'token',
      JSON.stringify({
        id: 'u2',
        username: 'manager.one',
        firstName: 'Ada',
        lastName: 'Lovelace',
        role: 'manager',
      })
    );

    expect(user).toBeNull();
  });

  it('rechaza roles no canónicos para evitar casts implícitos', () => {
    const user = hydrateUsuarioFromStorage(
      'token',
      JSON.stringify({
        id: 'u3',
        username: 'legacy',
        nombre_completo: 'Legacy User',
        rol: 'manager',
      })
    );

    expect(user).toBeNull();
  });

  it('devuelve null cuando el usuario serializado es inválido', () => {
    expect(hydrateUsuarioFromStorage('token', '{invalido')).toBeNull();
    expect(hydrateUsuarioFromStorage('token', JSON.stringify({ username: 'x' }))).toBeNull();
  });
});

describe('resolveRefreshFailureSessionAction', () => {
  it('invalida sesión y redirige a login cuando refresh falla', () => {
    expect(resolveRefreshFailureSessionAction(new Error('refresh inválido'))).toEqual({
      shouldInvalidateSession: true,
      redirectTo: '/login',
    });
  });
});

describe('createLoginSessionSnapshot', () => {
  it('prepara snapshot con tokens y usuario serializado para persistencia', () => {
    const result = createLoginSessionSnapshot({
      access_token: 'access-123',
      refresh_token: 'refresh-456',
      user: {
        id: 'u-auth',
        username: 'admin',
        nombre_completo: 'Admin User',
        rol: 'admin',
        activo: true,
        created_at: '2026-01-01T00:00:00.000Z',
        updated_at: '2026-01-01T00:00:00.000Z',
      },
    });

    expect(result.accessToken).toBe('access-123');
    expect(result.refreshToken).toBe('refresh-456');
    expect(result.persistedUserJson).toBe(
      JSON.stringify({
        id: 'u-auth',
        username: 'admin',
        nombre_completo: 'Admin User',
        rol: 'admin',
      })
    );
    expect(result.user.id).toBe('u-auth');
    expect(result.user.rol).toBe('admin');
  });
});
