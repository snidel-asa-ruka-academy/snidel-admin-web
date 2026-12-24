import { getStaffAccessToken } from "@/lib/staffSession";
import { ApiError, type ProblemDetail } from "@/types/problemDetail";

const DEFAULT_API_BASE_URL = "https://snidel-store-api.onrender.com";

export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  return DEFAULT_API_BASE_URL;
}

type UnauthorizedHandler = () => Promise<void> | void;
type AccountLockedHandler = (detail: string) => Promise<void> | void;

let onUnauthorizedHandler: UnauthorizedHandler | null = null;
let onAccountLockedHandler: AccountLockedHandler | null = null;

export function setApiClientHandlers(handlers: {
  onUnauthorized?: UnauthorizedHandler;
  onAccountLocked?: AccountLockedHandler;
}) {
  onUnauthorizedHandler = handlers.onUnauthorized ?? null;
  onAccountLockedHandler = handlers.onAccountLocked ?? null;
}

export interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  auth?: boolean;
  query?: Record<string, string | number | boolean | null | undefined>;
}

function buildUrl(
  path: string,
  query?: Record<string, string | number | boolean | null | undefined>,
): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${getApiBaseUrl()}${cleanPath}`);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

async function parseProblem(response: Response): Promise<ProblemDetail> {
  try {
    const data = (await response.json()) as Partial<ProblemDetail>;
    return {
      title: data.title ?? "Lỗi hệ thống",
      status: data.status ?? response.status,
      detail: data.detail ?? `Yêu cầu thất bại (HTTP ${response.status}).`,
      code: data.code,
      field: data.field,
      errors: data.errors,
      retryAfterSeconds: data.retryAfterSeconds,
    };
  } catch {
    return {
      title: "Lỗi kết nối",
      status: response.status,
      detail: `Máy chủ trả về mã lỗi HTTP ${response.status}.`,
    };
  }
}

async function sendRequest<T>(
  path: string,
  options: RequestOptions,
): Promise<{ ok: true; data: T } | { ok: false; status: number; problem: ProblemDetail }> {
  const headers = new Headers(options.headers);
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  let bodyToSend: BodyInit | undefined;
  if (options.body !== undefined) {
    if (typeof FormData !== "undefined" && options.body instanceof FormData) {
      bodyToSend = options.body;
    } else {
      if (!headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }
      bodyToSend = typeof options.body === "string" ? options.body : JSON.stringify(options.body);
    }
  }

  if (options.auth !== false) {
    const accessToken = getStaffAccessToken();
    if (accessToken) {
      headers.set("Authorization", `Bearer ${accessToken}`);
    }
  }

  const response = await fetch(buildUrl(path, options.query), {
    ...options,
    headers,
    body: bodyToSend,
  });

  if (!response.ok) {
    const problem = await parseProblem(response);
    return { ok: false, status: response.status, problem };
  }

  if (response.status === 204) {
    return { ok: true, data: undefined as T };
  }

  const text = await response.text();
  if (!text) {
    return { ok: true, data: undefined as T };
  }

  return { ok: true, data: JSON.parse(text) as T };
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const attempt = await sendRequest<T>(path, options);

  if (attempt.ok) {
    return attempt.data;
  }

  const requiresAuth = options.auth !== false;
  if (requiresAuth && attempt.status === 401) {
    if (onUnauthorizedHandler) {
      await onUnauthorizedHandler();
    }
  } else if (
    requiresAuth &&
    (attempt.status === 423 || attempt.problem.code === "ACCOUNT_LOCKED")
  ) {
    if (onAccountLockedHandler) {
      await onAccountLockedHandler(attempt.problem.detail);
    }
  }

  throw new ApiError(attempt.problem);
}
