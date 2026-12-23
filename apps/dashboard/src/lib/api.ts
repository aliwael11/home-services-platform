import "server-only";
import { config } from "./config";

export class ApiError extends Error {
  constructor(
    readonly code: string,
    readonly status?: number,
    /** The API's ID for this request, to find it in its logs. */
    readonly requestId?: string,
  ) {
    super(code);
  }
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface AdminUser {
  id: string;
  role: "ADMIN" | "CUSTOMER";
  email: string | null;
  fullName: string | null;
}

/** Calls the API from the server. Throws [ApiError] with the Problem Details `code`. */
export async function api<T>(
  path: string,
  init: { method?: string; body?: unknown; accessToken?: string; clientIp?: string | null } = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${config.API_URL}${path}`, {
      method: init.method ?? "GET",
      headers: {
        "content-type": "application/json",
        ...(init.accessToken && { authorization: `Bearer ${init.accessToken}` }),
        // The browser's IP chain, so the API's per-IP limits apply per admin, not to this server.
        ...(init.clientIp && { "x-forwarded-for": init.clientIp }),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
    });
  } catch {
    throw new ApiError("NETWORK_ERROR");
  }
  if (!res.ok) {
    const problem = (await res.json().catch(() => ({}))) as {
      code?: string;
      requestId?: string;
    };
    throw new ApiError(problem.code ?? "UNKNOWN_ERROR", res.status, problem.requestId);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}
