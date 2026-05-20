import type { components } from './generated/openapi-types';

export type LoginDto = components['schemas']['LoginDto'];
export type RegisterDto = components['schemas']['RegisterDto'];
export type RefreshTokenDto = components['schemas']['RefreshTokenDto'];

export type Rol = components['schemas']['RegisterDto']['role'];

export interface UsuarioAuth {
  id: string;
  username: string;
  email?: string | null;
  nombre_completo: string | null;
  role?: Rol;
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
  refresh_token?: string;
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

function normalizeUsuarioAuth(user: UsuarioAuth & { role?: Rol }): UsuarioAuth {
  return {
    ...user,
    rol: user.rol ?? user.role ?? 'cajero',
    role: user.role ?? user.rol,
  };
}

export function createAuthApi(client: RequestClient) {
  return {
    async login(credentials: LoginDto): Promise<AuthLoginResponse> {
      const response = await client.request('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials),
      });

      const payload = await parseResponseOrThrow<AuthLoginResponse>(response);
      return {
        ...payload,
        user: normalizeUsuarioAuth(payload.user),
      };
    },

    async register(payload: RegisterDto): Promise<AuthLoginResponse> {
      const response = await client.request('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      const registerPayload = await parseResponseOrThrow<AuthLoginResponse>(response);
      return {
        ...registerPayload,
        user: normalizeUsuarioAuth(registerPayload.user),
      };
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
      const user = await parseResponseOrThrow<UsuarioAuth & { role?: Rol }>(response);
      return normalizeUsuarioAuth(user);
    },

    async loginAndHydrateSession(credentials: LoginDto): Promise<AuthLoginResponse> {
      const loginPayload = await this.login(credentials);
      let hydratedUser: UsuarioAuth;
      try {
        hydratedUser = await this.me();
      } catch {
        hydratedUser = loginPayload.user;
      }

      return {
        ...loginPayload,
        user: hydratedUser,
      };
    },

    async logout(): Promise<void> {
      return Promise.resolve();
    },
  };
}
