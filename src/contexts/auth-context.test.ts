import { describe, expect, it } from 'vitest';
import { hydrateUsuarioFromStorage, resolveRefreshFailureSessionAction } from './auth-context.utils';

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
