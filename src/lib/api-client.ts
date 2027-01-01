import axios from "axios";
import { useAuthStore } from "@/stores/auth-store";
import { useAccountStore } from "@/stores/account-store";
import { safeStorage } from "@/lib/storage";

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || "https://finwise-miniapp-be-wc86.onrender.com/api/v1";
const apiBaseUrl = API_BASE_URL;

// Create an Axios instance
export const apiClient = axios.create({
  baseURL: apiBaseUrl,
  timeout: 25000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// A separate instance for refreshing tokens to avoid interceptor loops
const refreshClient = axios.create({
  baseURL: apiBaseUrl,
  timeout: 15000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

import { handleGuestRequest } from "@/lib/guest-mock";

const PREWARM_COOLDOWN_MS = 180_000;
let lastPrewarmAt = 0;

/**
 * Quietly wakes up the backend (e.g. Render free/restarting instance) before the user submits login.
 */
export function prewarmBackend(): void {
  if (typeof window === "undefined") return;
  if (useAuthStore.getState().isGuest) return;
  if (API_BASE_URL.startsWith("/")) return;

  const now = Date.now();
  if (now - lastPrewarmAt < PREWARM_COOLDOWN_MS) return;
  lastPrewarmAt = now;

  fetch(`${API_BASE_URL}/health`, {
    method: "GET",
    cache: "no-store",
  }).catch(() => undefined);
}

// Request interceptor to attach bearer token
apiClient.interceptors.request.use(
  (config) => {
    // If in Guest Mode and not an auth endpoint, serve rich sample data
    const isGuest = useAuthStore.getState().isGuest;
    const isAuthEndpoint =
      config.url?.includes("/auth/login") ||
      config.url?.includes("/auth/register") ||
      config.url?.includes("/auth/zalo-login") ||
      config.url?.includes("/auth/forgot-password") ||
      config.url?.includes("/auth/reset-password") ||
      config.url?.includes("/auth/switch");

    if (isGuest && !isAuthEndpoint) {
      config.adapter = async () => handleGuestRequest(config);
      return config;
    }

    const accessToken = useAuthStore.getState().accessToken || safeStorage.getItem("accessToken");
    if (accessToken && config.headers) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle token refresh
interface QueuedRequest {
  resolve: (token: string | null) => void;
  reject: (error: unknown) => void;
}

let isRefreshing = false;
let failedQueue: QueuedRequest[] = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    const isAuthEndpoint =
      originalRequest.url?.includes('/auth/login') ||
      originalRequest.url?.includes('/auth/register') ||
      originalRequest.url?.includes('/auth/refresh') ||
      originalRequest.url?.includes('/auth/forgot-password') ||
      originalRequest.url?.includes('/auth/reset-password') ||
      originalRequest.url?.includes('/auth/zalo-login') ||
      originalRequest.url?.includes('/auth/switch') ||
      originalRequest.url?.includes('/auth/logout');

    // Check if the error is 401, not an auth endpoint, and the request hasn't been retried yet
    if (error.response?.status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      if (isRefreshing) {
        // If already refreshing, wait for it to finish and then retry
        return new Promise((resolve, reject) => {
          failedQueue.push({
            resolve: (token: string | null) => {
              originalRequest._retry = true;
              if (token) {
                originalRequest.headers.Authorization = `Bearer ${token}`;
              }
              resolve(apiClient(originalRequest));
            },
            reject: (err: unknown) => {
              reject(err);
            },
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const storedRefreshToken = useAuthStore.getState().refreshToken || safeStorage.getItem("refreshToken");
        // Try refreshing the token (cookies will be sent automatically, body as fallback for mobile webviews)
        const response = await refreshClient.post("/auth/refresh", {
          refreshToken: storedRefreshToken || undefined,
        });

        if (response.data?.success) {
          const newData = response.data?.data;
          let newAccessToken: string | null = null;

          if (newData && typeof newData.accessToken === "string") {
            const tokenStr = newData.accessToken;
            newAccessToken = tokenStr;
            useAuthStore.getState().setAuth(
              useAuthStore.getState().user,
              tokenStr,
              newData.refreshToken || ""
            );
            if (newData.refreshToken) {
              useAccountStore.getState().updateActiveRefreshToken(newData.refreshToken);
            }
            originalRequest.headers.Authorization = `Bearer ${tokenStr}`;
          }

          processQueue(null, newAccessToken);
          isRefreshing = false;
          return apiClient(originalRequest);
        } else {
          throw new Error("Refresh failed");
        }
      } catch (refreshError) {
        processQueue(refreshError, null);
        isRefreshing = false;
        useAuthStore.getState().clearAuth();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);
