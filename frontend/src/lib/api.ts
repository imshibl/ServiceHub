export type ApiError = { error: { code: string; message: string } };

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
let refreshRequest: Promise<string | null> | null = null;

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("servicehub_token");
}

export function setToken(token: string): void {
  window.localStorage.setItem("servicehub_token", token);
}

export function clearToken(): void {
  window.localStorage.removeItem("servicehub_token");
}

async function refreshAccessToken(): Promise<string | null> {
  if (!refreshRequest) {
    refreshRequest = fetch(`${API_URL}/api/v1/auth/refresh`, {
      method: "POST",
      credentials: "include",
    })
      .then(async (response) => {
        if (!response.ok) return null;
        const result = await response.json() as { access_token: string };
        setToken(result.access_token);
        return result.access_token;
      })
      .catch(() => null)
      .finally(() => {
        refreshRequest = null;
      });
  }
  return refreshRequest;
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
  retryAfterRefresh = true,
): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });
  const isCredentialEndpoint = [
    "/api/v1/auth/login",
    "/api/v1/auth/register",
    "/api/v1/auth/refresh",
    "/api/v1/auth/logout",
  ].includes(path);
  if (response.status === 401 && retryAfterRefresh && !isCredentialEndpoint) {
    const refreshedToken = await refreshAccessToken();
    if (refreshedToken) return api<T>(path, options, false);
    clearToken();
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null) as ApiError | null;
    throw new Error(body?.error.message ?? `Request failed (${response.status})`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
