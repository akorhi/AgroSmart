const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api").replace(/\/$/, "");
const TOKEN_KEY = "agrosmart_token";
const REFRESH_TOKEN_KEY = "agrosmart_refresh_token";

export const authToken = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export const refreshToken = {
  get: () => localStorage.getItem(REFRESH_TOKEN_KEY),
  set: (token: string) => localStorage.setItem(REFRESH_TOKEN_KEY, token),
  clear: () => localStorage.removeItem(REFRESH_TOKEN_KEY),
};

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  auth?: boolean;
};

function withAltLoopback(url: string): string | null {
  if (url.includes("localhost")) return url.replace("localhost", "127.0.0.1");
  if (url.includes("127.0.0.1")) return url.replace("127.0.0.1", "localhost");
  return null;
}

let workingBaseUrl: string | null = null;

function unique(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean)));
}

function candidateBaseUrls(): string[] {
  const envBase = API_BASE_URL;
  const altEnvBase = withAltLoopback(envBase);
  return unique([
    workingBaseUrl || "",
    envBase,
    altEnvBase || "",
    "http://127.0.0.1:8000/api",
    "http://localhost:8000/api",
    "http://127.0.0.1:8001/api",
    "http://localhost:8001/api",
    "http://127.0.0.1:8002/api",
    "http://localhost:8002/api",
    "http://127.0.0.1:8003/api",
    "http://localhost:8003/api",
  ]);
}

async function fetchWithHeaders(url: string, method: string, headers: Record<string, string>, body: unknown) {
  return fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

let refreshInFlight: Promise<boolean> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    const currentRefreshToken = refreshToken.get();
    if (!currentRefreshToken) return false;
    try {
      const data = await request<{ token: string; refresh_token?: string }>("/auth/refresh", {
        method: "POST",
        body: { refresh_token: currentRefreshToken },
      });
      if (!data?.token) return false;
      authToken.set(data.token);
      if (data.refresh_token) refreshToken.set(data.refresh_token);
      return true;
    } catch {
      authToken.clear();
      refreshToken.clear();
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

async function request<T>(path: string, options: RequestOptions = {}, retried = false): Promise<T> {
  const { method = "GET", body, auth = false } = options;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (auth) {
    const token = authToken.get();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response: Response | null = null;
  let lastNetworkError: unknown = null;
  const bases = candidateBaseUrls();

  for (const base of bases) {
    const url = `${base}${path}`;
    try {
      response = await fetchWithHeaders(url, method, headers, body);
      workingBaseUrl = base;
      break;
    } catch (error) {
      lastNetworkError = error;
      continue;
    }
  }

  if (!response) {
    console.error("All backend base URLs failed:", bases, lastNetworkError);
    throw new Error("Cannot connect to backend API. Run `npm run dev:full` and keep backend running.");
  }

  if (!response.ok) {
    if (response.status === 401 && auth && !retried) {
      const refreshed = await refreshAccessToken();
      if (refreshed) {
        return request<T>(path, options, true);
      }
    }

    let message = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      message = data?.detail || data?.error || message;
    } catch {
      // Use default fallback message
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return {} as T;
  }
  return response.json() as Promise<T>;
}

export function apiGet<T>(path: string, auth = false): Promise<T> {
  return request<T>(path, { method: "GET", auth });
}

export function apiPost<T>(path: string, body: unknown, auth = false): Promise<T> {
  return request<T>(path, { method: "POST", body, auth });
}

export function apiPut<T>(path: string, body: unknown, auth = false): Promise<T> {
  return request<T>(path, { method: "PUT", body, auth });
}

export function apiPatch<T>(path: string, body: unknown = {}, auth = false): Promise<T> {
  return request<T>(path, { method: "PATCH", body, auth });
}

export function apiDelete<T>(path: string, auth = false): Promise<T> {
  return request<T>(path, { method: "DELETE", auth });
}

export function buildApiUrl(path: string): string {
  return `${workingBaseUrl || API_BASE_URL}${path}`;
}
