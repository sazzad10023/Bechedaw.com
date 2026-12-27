import { API_BASE_URL } from "@/constants/app";
import { authClient } from "@/lib/auth-client";
import type { ApiResponse } from "@/types";

/** Error carrying the HTTP status so callers can branch (e.g. 503 = payments not configured). */
export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  try {
    const tokenResult = await authClient.token();
    const token = tokenResult.data?.token;
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  } catch {
    // Public requests may proceed without a JWT
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const payload = (await response.json().catch(() => ({}))) as ApiResponse<T>;
  if (!response.ok) {
    throw new ApiError(payload.message || "Request failed", response.status);
  }

  return payload;
}
