// Trusted-device token: only decides whether the "new login" email alert is
// sent. It never replaces the password or the second factor. Never log it.
export const DEVICE_TOKEN_KEY = "aegis_device_token";

export const getDeviceToken = (): string | null => {
  try {
    return localStorage.getItem(DEVICE_TOKEN_KEY) || null;
  } catch {
    return null;
  }
};

export const setDeviceToken = (token: string): void => {
  try {
    localStorage.setItem(DEVICE_TOKEN_KEY, token);
  } catch {
    // Storage missing or blocked: the next login simply looks like a new device.
  }
};

// Adds `device_token` to a login body only when one is stored.
export const withDeviceToken = <T extends object>(
  body: T,
): T & { device_token?: string } => {
  const token = getDeviceToken();
  return token ? { ...body, device_token: token } : body;
};

// Saves the token returned by a login response, if it is a non-empty string.
export const saveDeviceTokenFrom = (data: unknown): void => {
  const token = (data as { device_token?: unknown } | null | undefined)
    ?.device_token;
  if (typeof token === "string" && token !== "") setDeviceToken(token);
};
