export type TokenStorageDriver = {
  readAccessToken: () => string | null;
  readRefreshToken: () => string | null;
  writeTokens: (accessToken: string, refreshToken: string) => void;
  clearTokens: () => void;
};

export type BearerTokenStore = {
  getAccessToken: () => string | null;
  getRefreshToken: () => string | null;
  setTokens: (accessToken: string, refreshToken: string) => void;
  clear: () => void;
};

export function createBearerTokenStore(driver: TokenStorageDriver): BearerTokenStore {
  return {
    getAccessToken: () => driver.readAccessToken(),
    getRefreshToken: () => driver.readRefreshToken(),
    setTokens: (accessToken: string, refreshToken: string) => {
      driver.writeTokens(accessToken, refreshToken);
    },
    clear: () => {
      driver.clearTokens();
    },
  };
}
