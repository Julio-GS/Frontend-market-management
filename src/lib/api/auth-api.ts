import type { components } from './generated/openapi-types';

export type LoginDto = components['schemas']['LoginDto'];
export type RefreshTokenDto = components['schemas']['RefreshTokenDto'];

export type Rol = components['schemas']['RegisterDto']['role'];

export interface UsuarioAuth {
  id: string;
  username: string;
  email?: string | null;
  nombre_completo: string | null;
  rol: Rol;
  activo: boolean;
  created_at: string | Date | null;
  updated_at: string | Date | null;
}

export interface AuthLoginResponse {
  access_token: string;
  refresh_token: string;
  user: UsuarioAuth;
}

export interface AuthRefreshResponse {
  access_token: string;
}

type RequestClient = {
  request: (path: string, init?: RequestInit) => Promise<Response>;
};

async function parseResponseOrThrow<T>(response: Response): Promise<T> {
  const payload = (await response.json()) as T | { message?: string };

  if (!response.ok) {
    const message =
      typeof payload === 'object' && payload !== null && 'message' in payload
        ? payload.message
        : undefined;
    throw new Error(message ?? 'Error de autenticación');
  }

  return payload as T;
}

export function createAuthApi(client: RequestClient) {
  return {
    async login(credentials: LoginDto): Promise<AuthLoginResponse> {
      const response = await client.request('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials),
      });

      return parseResponseOrThrow<AuthLoginResponse>(response);
    },

    async refresh(payload: RefreshTokenDto): Promise<AuthRefreshResponse> {
      const response = await client.request('/auth/refresh', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      return parseResponseOrThrow<AuthRefreshResponse>(response);
    },

    async me(): Promise<UsuarioAuth> {
      const response = await client.request('/auth/me', { method: 'GET' });
      return parseResponseOrThrow<UsuarioAuth>(response);
    },

    async logout(): Promise<void> {
      return Promise.resolve();
    },
  };
}
