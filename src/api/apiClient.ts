import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";

declare module "axios" {
  export interface AxiosRequestConfig {
    skipAuth?: boolean;
    authRetry?: boolean;
    authGeneration?: number;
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

let authGeneration = 0;
let refreshPromise: Promise<string | null> | null = null;
let tokenGetter: TokenGetter | null = null;
let onUnauthorized: (() => void) | null = null;
let onForbidden: ((message: string) => void) | null = null;

export function configureApiAuth(options: {
  getToken: TokenGetter;
  onUnauthorized?: () => void;
  onForbidden?: (message: string) => void;
}) {
  authGeneration++;
  refreshPromise = null;
  tokenGetter = options.getToken;
  onUnauthorized = options.onUnauthorized ?? null;
  onForbidden = options.onForbidden ?? null;
}

export function clearApiAuth() {
  authGeneration++;
  refreshPromise = null;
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
  if (config.skipAuth) {
    config.headers.delete("Authorization");
    return config;
  }
  // Never send a Clerk credential to a caller-supplied absolute origin.
  const base = new URL(API_BASE, window.location.origin);
  const target = new URL(api.getUri(config), base);
  if (target.origin !== base.origin) {
    throw new axios.CanceledError("Authenticated API requests must use the configured API origin");
  }
  if (config.authRetry) {
    if (config.authGeneration !== authGeneration || !tokenGetter) {
      throw new axios.CanceledError("Authentication changed before retry");
    }
    return config; // Keep the refreshed token rather than reading the cache again.
  }
  const getter = tokenGetter;
  const generation = authGeneration;
  config.authGeneration = generation;
  config.headers.delete("Authorization");
  if (getter) {
    let token: string | null = null;
    try {
      token = await getter();
    } catch {
      // Public endpoints may proceed while Clerk restores the session.
    }
    if (generation !== authGeneration) {
      throw new axios.CanceledError("Authentication changed while acquiring token");
    }
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ message?: string }>) => {
    const status = error.response?.status;
    const message = error.response?.data?.message;
    const original = error.config;
    if (!original?.skipAuth && original?.authGeneration === authGeneration) {
      if (status === 401) {
        if (!original.authRetry && tokenGetter) {
          const generation = authGeneration;
          const getter = tokenGetter;
          original.authRetry = true;
          const pending = refreshPromise ??= Promise.resolve().then(() => getter({ skipCache: true }));
          let token: string | null = null;
          try {
            token = await pending;
          } catch {
            // Reject the original 401 and notify below when refresh fails.
          } finally {
            if (refreshPromise === pending) refreshPromise = null;
          }
          if (generation !== authGeneration) throw error;
          if (token) {
            original.headers.Authorization = `Bearer ${token}`;
            return api.request(original);
          }
        }
        onUnauthorized?.();
      } else if (status === 403 && typeof message === "string" && message) {
        onForbidden?.(message);
      }
    }
    throw error;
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
