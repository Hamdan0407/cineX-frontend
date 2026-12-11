import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";

declare module "axios" {
  export interface AxiosRequestConfig {
    skipAuth?: boolean;
    authRetry?: boolean;
  }
}

export const DEFAULT_PROD_API_BASE = "https://cinex-backend-rhjw.onrender.com";

/**
 * A localhost API URL is valid only during local development. If it is baked
 * into a deployed bundle, or if no API URL is set in a production browser environment,
 * use the production Render backend URL to prevent Vercel SPA html rewrites.
 */
export function getApiBaseUrl(
  configuredBaseUrl = import.meta.env.VITE_API_BASE_URL || "",
  hostname = typeof window === "undefined" ? "" : window.location.hostname,
): string {
  const baseUrl = (configuredBaseUrl || "").trim().replace(/\/$/, "");
  const isLocalBrowser = hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1" || !hostname;

  if (!baseUrl) {
    return isLocalBrowser ? "http://localhost:8081" : DEFAULT_PROD_API_BASE;
  }

  try {
    const apiHost = new URL(baseUrl).hostname;
    const isLocalApi = apiHost === "localhost" || apiHost === "127.0.0.1" || apiHost === "::1";
    if (isLocalApi && !isLocalBrowser) {
      return DEFAULT_PROD_API_BASE;
    }
    return baseUrl;
  } catch {
    return baseUrl;
  }
}

const API_BASE = getApiBaseUrl();
// Render's free backend can cold-start after inactivity. Give it enough time
// to wake up instead of showing a false "Unable to load" error at 15 seconds.
const API_REQUEST_TIMEOUT_MS = 90_000;

type TokenGetter = (options?: { skipCache?: boolean }) => Promise<string | null>;

let tokenGetter: TokenGetter | null = null;
let onUnauthorized: (() => void) | null = null;
let onForbidden: ((message: string) => void) | null = null;

export function configureApiAuth(options: {
  getToken: TokenGetter;
  onUnauthorized?: () => void;
  onForbidden?: (message: string) => void;
}) {
  tokenGetter = options.getToken;
  onUnauthorized = options.onUnauthorized ?? null;
  onForbidden = options.onForbidden ?? null;
}

export function clearApiAuth() {
  tokenGetter = null;
  onUnauthorized = null;
  onForbidden = null;
}

export const api = axios.create({
  baseURL: API_BASE,
  // Surface the existing error UI instead of loading indefinitely when the API is unavailable.
  timeout: API_REQUEST_TIMEOUT_MS,
});

api.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  if (config.skipAuth || !tokenGetter) {
    return config;
  }

  try {
    const token = await tokenGetter();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Clerk session not ready; public endpoints may still proceed without a token.
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string }>) => {
    const status = error.response?.status;
    const message = error.response?.data?.message;
    const skipAuth = error.config?.skipAuth === true;

    // Public endpoints opt out of global auth side-effects (e.g. "Session expired" toast).
    if (!skipAuth) {
      if (status === 401) {
        const originalConfig = error.config;
        // Clerk can briefly hand the API an old token after a production
        // instance change. Ask Clerk for a fresh token once, then replay the
        // request instead of immediately showing a misleading sign-in error.
        if (originalConfig && !originalConfig.authRetry && tokenGetter) {
          originalConfig.authRetry = true;
          return tokenGetter({ skipCache: true }).then((token) => {
            if (token) {
              originalConfig.headers = originalConfig.headers ?? {};
              originalConfig.headers.Authorization = `Bearer ${token}`;
            }
            return api.request(originalConfig);
          }).catch(() => Promise.reject(error));
        }
        onUnauthorized?.();
      } else if (status === 403 && message) {
        onForbidden?.(message);
      }
    }

    return Promise.reject(error);
  }
);

export async function downloadAuthenticatedFile(path: string, filename: string): Promise<void> {
  const response = await api.get(path, { responseType: "blob" });
  const url = window.URL.createObjectURL(response.data);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.URL.revokeObjectURL(url);
}

export async function fetchAuthenticatedBlobUrl(path: string): Promise<string> {
  const response = await api.get(path, { responseType: "blob" });
  return window.URL.createObjectURL(response.data);
}

export function getApiErrorMessage(error: unknown, fallback = "Request failed"): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string" && message.trim().length > 0) {
      return message;
    }
    if (error.response?.status === 429) {
      return "Too many requests right now. Please wait a moment and try again.";
    }
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      return "The service is taking longer than expected. Please retry in a moment.";
    }
    if (!error.response) {
      return "We could not reach CineX. Check your connection and try again.";
    }
  }
  return fallback;
}
