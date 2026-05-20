export type ApiHttpClientOptions = {
  baseUrl: string;
  getAccessToken: () => Promise<string | null>;
  getRefreshToken?: () => Promise<string | null>;
  setTokens?: (accessToken: string, refreshToken?: string) => void | Promise<void>;
  clearTokens?: () => void | Promise<void>;
  refreshPath?: string;
  fetcher?: typeof fetch;
};

function normalizeUrl(baseUrl: string, path: string): string {
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${normalizedBase}${normalizedPath}`;
}

export function createApiHttpClient(options: ApiHttpClientOptions) {
  const fetcher = options.fetcher ?? fetch;
  const refreshPath = options.refreshPath ?? '/auth/refresh';
  let refreshInFlight: Promise<boolean> | null = null;

  async function parseRefreshPayload(response: Response): Promise<{ accessToken?: string; refreshToken?: string }> {
    if (!response.ok) {
      return {};
    }

    const payload = (await response.json()) as { access_token?: string; refresh_token?: string };
    return {
      accessToken: payload.access_token,
      refreshToken: payload.refresh_token,
    };
  }

  async function refreshAccessToken(): Promise<boolean> {
    if (!options.getRefreshToken || !options.setTokens) {
      return false;
    }

    const refreshToken = await options.getRefreshToken();
    if (!refreshToken) {
      await options.clearTokens?.();
      return false;
    }

    const response = await fetcher(normalizeUrl(options.baseUrl, refreshPath), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });

    const tokens = await parseRefreshPayload(response);
    if (!tokens.accessToken) {
      await options.clearTokens?.();
      return false;
    }

    await options.setTokens(tokens.accessToken, tokens.refreshToken);
    return true;
  }

  async function runRefreshSingleFlight(): Promise<boolean> {
    if (!refreshInFlight) {
      refreshInFlight = refreshAccessToken().finally(() => {
        refreshInFlight = null;
      });
    }

    return refreshInFlight;
  }

  async function performRequest(path: string, init: RequestInit = {}): Promise<Response> {
    const token = await options.getAccessToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(init.headers as Record<string, string> | undefined),
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    return fetcher(normalizeUrl(options.baseUrl, path), {
      ...init,
      headers,
    });
  }

  return {
    async request(path: string, init: RequestInit = {}): Promise<Response> {
      const response = await performRequest(path, init);

      if (response.status !== 401 || path === refreshPath) {
        return response;
      }

      const refreshed = await runRefreshSingleFlight();
      if (!refreshed) {
        return response;
      }

      return performRequest(path, init);
    },
  };
}
