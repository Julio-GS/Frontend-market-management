export type ApiHttpClientOptions = {
  baseUrl: string;
  getAccessToken: () => Promise<string | null>;
  fetcher?: typeof fetch;
};

function normalizeUrl(baseUrl: string, path: string): string {
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${normalizedBase}${normalizedPath}`;
}

export function createApiHttpClient(options: ApiHttpClientOptions) {
  const fetcher = options.fetcher ?? fetch;

  return {
    async request(path: string, init: RequestInit = {}): Promise<Response> {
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
    },
  };
}
