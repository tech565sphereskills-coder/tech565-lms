import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

/**
 * Axios client pre-configured for Django REST Framework (DRF) + SimpleJWT integration.
 * Replace VITE_API_BASE_URL in .env when connecting to Django REST Framework.
 */
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

export const USE_MOCK_API =
  import.meta.env.MODE === 'test'
    ? true
    : import.meta.env.VITE_USE_MOCK_API !== 'false';
export const DEMO_MODE =
  import.meta.env.MODE === 'test'
    ? true
    : import.meta.env.VITE_DEMO_MODE !== 'false';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

const TOKEN_STORAGE_KEY = 'tech565_access_token';
const REFRESH_STORAGE_KEY = 'tech565_refresh_token';

export const tokenStorage = {
  getAccess: () => localStorage.getItem(TOKEN_STORAGE_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_STORAGE_KEY),
  setTokens: (access: string, refresh?: string) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, access);
    if (refresh) localStorage.setItem(REFRESH_STORAGE_KEY, refresh);
  },
  clear: () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(REFRESH_STORAGE_KEY);
  },
};

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenStorage.getAccess();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let isRefreshing = false;
let pendingQueue: Array<{
  resolve: (token: string | null) => void;
  reject: (err: unknown) => void;
}> = [];

function flushQueue(error: unknown, token: string | null) {
  pendingQueue.forEach((p) => {
    if (error) p.reject(error);
    else p.resolve(token);
  });
  pendingQueue = [];
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const reqUrl = originalRequest?.url ?? '';
    const isAuthEndpoint =
      reqUrl.includes('/auth/login/') ||
      reqUrl.includes('/auth/token/') ||
      reqUrl.includes('/auth/register/');

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthEndpoint &&
      !USE_MOCK_API
    ) {
      const refresh = tokenStorage.getRefresh();
      if (!refresh) {
        tokenStorage.clear();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingQueue.push({
            resolve: (newToken) => {
              if (newToken && originalRequest.headers) {
                originalRequest.headers.Authorization = `Bearer ${newToken}`;
              }
              resolve(apiClient(originalRequest));
            },
            reject,
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { data } = await axios.post<{
          access: string;
          refresh?: string;
          data?: { access: string; refresh?: string };
        }>(`${API_BASE_URL}/auth/token/refresh/`, { refresh });
        const access = data.data?.access ?? data.access;
        const newRefresh = data.data?.refresh ?? data.refresh;
        tokenStorage.setTokens(access, newRefresh);
        flushQueue(null, access);
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${access}`;
        }
        return apiClient(originalRequest);
      } catch (refreshError) {
        flushQueue(refreshError, null);
        tokenStorage.clear();
        window.dispatchEvent(new Event('tech565:auth-expired'));
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

/**
 * Standard DRF paginated response contract
 */
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
  errors?: unknown;
}

/** Unwraps Section 27 `{ success, message, data }` envelopes or returns raw payloads. */
export function unwrapApiData<T>(payload: unknown): T {
  if (
    payload &&
    typeof payload === 'object' &&
    'data' in payload &&
    (payload as { data?: unknown }).data !== undefined
  ) {
    return (payload as ApiEnvelope<T>).data;
  }
  return payload as T;
}

/** Normalizes DRF paginated payloads, wrapped results, or flat arrays into `T[]`. */
export function unwrapPaginated<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === 'object') {
    if ('results' in payload && Array.isArray((payload as PaginatedResponse<T>).results)) {
      return (payload as PaginatedResponse<T>).results;
    }
    if ('data' in payload) {
      return unwrapPaginated<T>((payload as ApiEnvelope<unknown>).data);
    }
  }
  return [];
}
