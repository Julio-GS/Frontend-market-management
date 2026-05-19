import type { UsuarioAuth } from '@/src/lib/api/auth-api';

interface LegacyUserLike {
  id?: unknown;
  username?: unknown;
  rol?: unknown;
  nombre_completo?: unknown;
}

export interface RefreshFailureSessionAction {
  shouldInvalidateSession: boolean;
  redirectTo: '/login';
}

function isCanonicalRol(role: unknown): role is UsuarioAuth['rol'] {
  return role === 'admin' || role === 'encargado' || role === 'cajero';
}

export function hydrateUsuarioFromStorage(
  token: string | null,
  storedUser: string | null
): UsuarioAuth | null {
  if (!token || !storedUser) return null;

  try {
    const raw = JSON.parse(storedUser) as LegacyUserLike;

    if (typeof raw.id !== 'string' || typeof raw.username !== 'string') {
      return null;
    }

    if (!isCanonicalRol(raw.rol)) {
      return null;
    }

    return {
      id: raw.id,
      username: raw.username,
      nombre_completo: typeof raw.nombre_completo === 'string' ? raw.nombre_completo : null,
      rol: raw.rol,
      activo: true,
      created_at: new Date(),
      updated_at: new Date(),
    };
  } catch {
    return null;
  }
}

export function resolveRefreshFailureSessionAction(_error: unknown): RefreshFailureSessionAction {
  return {
    shouldInvalidateSession: true,
    redirectTo: '/login',
  };
}
