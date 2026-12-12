import { beforeEach, describe, expect, it, vi } from "vitest";
import type { InternalAxiosRequestConfig } from "axios";
import { api, clearApiAuth, configureApiAuth } from "./apiClient";

const unauthorized = (config: InternalAxiosRequestConfig) => Promise.reject({
  isAxiosError: true, config, response: { status: 401, data: {} },
});
const success = (config: InternalAxiosRequestConfig) => ({ data: {}, status: 200, statusText: "OK", headers: {}, config });

describe("API credential security", () => {
  beforeEach(() => clearApiAuth());

  it("replays exactly once with the fresh token without consulting the stale cache", async () => {
    const getToken = vi.fn(async (options?: { skipCache?: boolean }) => options?.skipCache ? "fresh" : "stale");
    configureApiAuth({ getToken });
    const headers: unknown[] = [];
    api.defaults.adapter = async config => {
      headers.push(config.headers.Authorization);
      return config.authRetry ? success(config) : unauthorized(config);
    };
    await api.get("/api/bookings");
    expect(headers).toEqual(["Bearer stale", "Bearer fresh"]);
    expect(getToken.mock.calls).toEqual([[], [{ skipCache: true }]]);
  });

  it.each([null, "reject"])("does not replay when refresh fails: %s", async result => {
    const onUnauthorized = vi.fn();
    configureApiAuth({
      getToken: async options => {
        if (!options?.skipCache) return "stale";
        if (result === "reject") throw new Error("refresh failed");
        return null;
      }, onUnauthorized,
    });
    const adapter = vi.fn(unauthorized);
    api.defaults.adapter = adapter;
    await expect(api.get("/api/bookings")).rejects.toBeTruthy();
    expect(adapter).toHaveBeenCalledTimes(1);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it("shares a refresh across simultaneous 401 responses", async () => {
    const getToken = vi.fn(async (options?: { skipCache?: boolean }) => {
      if (options?.skipCache) {
        await new Promise(resolve => setTimeout(resolve, 10));
        return "fresh";
      }
      return "stale";
    });
    configureApiAuth({ getToken });
    api.defaults.adapter = async config => config.authRetry ? success(config) : unauthorized(config);
    await Promise.all([api.get("/api/bookings"), api.get("/api/wallet")]);
    expect(getToken.mock.calls.filter(([options]) => options?.skipCache)).toHaveLength(1);
  });

  it("does not replay a refreshed credential after logout", async () => {
    let finish!: (token: string) => void;
    let started!: () => void;
    const refreshing = new Promise<void>(resolve => { started = resolve; });
    configureApiAuth({ getToken: async options => {
      if (!options?.skipCache) return "stale";
      started();
      return new Promise<string>(resolve => { finish = resolve; });
    } });
    const adapter = vi.fn(unauthorized);
    api.defaults.adapter = adapter;
    const request = api.get("/api/bookings");
    const rejected = expect(request).rejects.toBeTruthy();
    await refreshing;
    clearApiAuth();
    finish("old-user-fresh");
    await rejected;
    expect(adapter).toHaveBeenCalledTimes(1);
  });

  it("cancels an initial token acquisition if the account changes", async () => {
    let finish!: (token: string) => void;
    let started!: () => void;
    const acquiring = new Promise<void>(resolve => { started = resolve; });
    configureApiAuth({ getToken: () => { started(); return new Promise(resolve => { finish = resolve; }); } });
    const adapter = vi.fn(async config => success(config));
    api.defaults.adapter = adapter;
    const request = api.get("/api/bookings");
    const rejected = expect(request).rejects.toThrow("Authentication changed");
    await acquiring;
    configureApiAuth({ getToken: async () => "new-user" });
    finish("old-user");
    await rejected;
    expect(adapter).not.toHaveBeenCalled();
  });

  it.each(["https://untrusted.example/collect", "//untrusted.example/collect"])("blocks credential egress to %s", async url => {
    const getToken = vi.fn(async () => "credential");
    configureApiAuth({ getToken });
    const adapter = vi.fn(async config => success(config));
    api.defaults.adapter = adapter;
    await expect(api.get(url)).rejects.toThrow("configured API origin");
    expect(getToken).not.toHaveBeenCalled();
    expect(adapter).not.toHaveBeenCalled();
  });

  it("removes caller-supplied Authorization from public requests", async () => {
    const adapter = vi.fn(async config => success(config));
    api.defaults.adapter = adapter;
    await api.get("/api/movies", { skipAuth: true, headers: { Authorization: "Bearer stale" } });
    expect(adapter.mock.calls[0][0].headers.Authorization).toBeUndefined();
  });
});
