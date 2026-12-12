/* global process */

import { tokenStorage } from "./tokenStorage";

const configuredUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
const apiBaseUrl = configuredUrl
  ?.replace(/\/+$/, "")
  .replace(/\/api\/v1$/i, "");
const requestTimeoutMs = 60000;
let refreshInProgress;
let unauthorizedHandler;

export class ApiError extends Error {
  constructor(message, { status, code } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

async function clearUnauthorizedSession() {
  try {
    await tokenStorage.clear();
  } finally {
    unauthorizedHandler?.();
  }
}

function urlFor(path) {
  if (!apiBaseUrl) {
    throw new ApiError("Configure EXPO_PUBLIC_API_URL before connecting to the backend.");
  }
  return `${apiBaseUrl}/api/v1${path.startsWith("/") ? path : `/${path}`}`;
}

function mobileMessageFor(error) {
  if (error.code === "CSRF_VALIDATION_FAILED" ||
      error.message === "Refresh the page and try again.") {
    return "We couldn't verify this request. Please sign in again and retry.";
  }
  if (error.status === 401 && error.code === "UNAUTHENTICATED") {
    return "Your session expired. Sign in again to continue.";
  }
  if ([502, 503, 504].includes(error.status)) {
    return "The server is starting or temporarily unavailable. Please wait a moment and try again.";
  }
  return error.message;
}

async function fetchJson(path, { method = "GET", body, headers = {}, signal } = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), requestTimeoutMs);
  if (signal) signal.addEventListener("abort", () => controller.abort(), { once: true });

  try {
    const response = await fetch(urlFor(path), {
      method,
      headers: {
        Accept: "application/json",
        "X-Client-Type": "mobile",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      signal: controller.signal,
    });
    const data = response.status === 204 ? null : await response.json().catch(() => null);
    if (!response.ok) {
      const error = {
        status: response.status,
        code: data?.error?.code,
        message: data?.error?.message || `Request failed with status ${response.status}.`,
      };
      throw new ApiError(mobileMessageFor(error), { status: error.status, code: error.code });
    }
    return data;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new ApiError(
        "The server took too long to respond. It may be waking up—please try again in a moment.",
        { code: "REQUEST_TIMEOUT" }
      );
    }
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      "Could not connect to the server. Check your internet connection and try again.",
      { code: "NETWORK_ERROR" }
    );
  } finally {
    clearTimeout(timeout);
  }
}

async function refreshSession() {
  if (!refreshInProgress) {
    refreshInProgress = (async () => {
      const refreshToken = await tokenStorage.getRefreshToken();
      if (!refreshToken) {
        throw new ApiError("Your session has expired. Please sign in again.", {
          status: 401,
          code: "UNAUTHENTICATED",
        });
      }
      const result = await fetchJson("/auth/refresh", {
        method: "POST",
        body: { refreshToken },
      });
      if (!result?.accessToken || !result?.refreshToken) {
        throw new ApiError("The server returned an invalid session response.");
      }
      await tokenStorage.setTokens(result);
      return result.accessToken;
    })().finally(() => {
      refreshInProgress = undefined;
    });
  }
  return refreshInProgress;
}

export async function apiRequest(path, options = {}) {
  const { authenticated = true, retryUnauthorized = true, ...requestOptions } = options;
  let accessToken = authenticated ? await tokenStorage.getAccessToken() : null;
  if (authenticated && !accessToken && (await tokenStorage.getRefreshToken())) {
    try {
      accessToken = await refreshSession();
    } catch (error) {
      if (error.status === 401) await clearUnauthorizedSession();
      throw error;
    }
  }
  const headers = {
    ...requestOptions.headers,
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
  };

  try {
    return await fetchJson(path, { ...requestOptions, headers });
  } catch (error) {
    if (error.status !== 401 || !accessToken || !retryUnauthorized) throw error;
    try {
      const newAccessToken = await refreshSession();
      return await fetchJson(path, {
        ...requestOptions,
        headers: { ...requestOptions.headers, Authorization: `Bearer ${newAccessToken}` },
      });
    } catch (refreshError) {
      if (refreshError.status === 401) await clearUnauthorizedSession();
      throw refreshError;
    }
  }
}
