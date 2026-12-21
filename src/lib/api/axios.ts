import axios, { type AxiosResponse } from "axios";
import { REFRESH } from "../types";
import { toast } from "sonner";
import { queryClient } from "../queryClient";

export type ApiResult<T> =
  | { data: T; error: null }
  | { data: null; error: string };

const api = axios.create({
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

const refreshApi = axios.create({
  timeout: 10000,
  withCredentials: true,
});

// Refresh must not trigger itself when a 401 comes from login or refresh.
function isAuthEndpoint(url: string | undefined): boolean {
  if (!url) return false;
  return url.includes("/auth/login") || url.includes("/api/token");
}

function extractErrorMessage(error: any): string {
  const data = error.response?.data;
  if (data?.errors) {
    return Array.isArray(data.errors)
      ? data.errors
          .map((e: { message?: string }) => e?.message)
          .filter(Boolean)
          .join(", ") || "Terjadi kesalahan"
      : String(data.errors);
  }
  return error.message || "Terjadi kesalahan";
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Handle 401: token invalid/expired
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthEndpoint(originalRequest.url)
    ) {
      originalRequest._retry = true;

      try {
        await refreshApi.post(REFRESH);
        return api(originalRequest);
      } catch {
        queryClient.setQueryData(["auth_user"], null);
        toast.error("Sesi Anda telah berakhir. Silakan login kembali.");
        if (window.location.pathname !== "/login") {
          window.location.assign("/login");
        }
        return Promise.reject(new Error("Unauthorized"));
      }
    }

    return Promise.reject(new Error(extractErrorMessage(error)));
  },
);

async function unwrap<T>(request: Promise<AxiosResponse<T>>): Promise<T> {
  const response = await request;
  return response.data;
}

export async function safeRequest<T>(
  request: Promise<T>,
): Promise<ApiResult<T>> {
  try {
    const data = await request;
    return {
      data,
      error: null,
    };
  } catch (err: any) {
    return {
      data: null,
      error: err.message || "Unknown error",
    };
  }
}

export const apiSafe = {
  get: <T>(url: string) => safeRequest(unwrap(api.get<T>(url))),

  post: <T>(url: string, data: any) =>
    safeRequest(unwrap(api.post<T>(url, data))),

  put: <T>(url: string, data: any) =>
    safeRequest(unwrap(api.put<T>(url, data))),

  patch: <T>(url: string, data: any) =>
    safeRequest(unwrap(api.patch<T>(url, data))),

  delete: <T>(url: string) => safeRequest(unwrap(api.delete<T>(url))),
};

export default api;
