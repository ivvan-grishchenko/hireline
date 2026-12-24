import type { ApiPath } from "@constants/endpoints";
import type { Exception, ExceptionDetail } from "@hireline/contracts/error";

import { exceptionSchema } from "@hireline/contracts/error";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";

const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

class ApiError extends Error {
  constructor(
    public readonly status: number,
    /** Parsed error body, or null if the response didn't match exceptionSchema (proxy error, HTML page, etc.) */
    public readonly exception: Exception | null,
    /** Raw response body, kept for debugging */
    public readonly data: unknown,
  ) {
    super(exception?.message ?? `Request failed with status ${status}`);
    this.name = ApiError.prototype.name;
  }

  get details(): ExceptionDetail[] {
    return this.exception?.details ?? [];
  }

  get errorCode(): string | undefined {
    return this.exception?.errorCode;
  }

  /** First message per field path, e.g. { email: "Invalid email address", "address.street": "..." } */
  fieldErrors(): Record<string, string> {
    const errors: Record<string, string> = {};

    for (const { path, message } of this.details) errors[path] ??= message;

    return errors;
  }
}

/**
 * Browsers attach cookies themselves (credentials: "include"), but a fetch made
 * on the server during SSR has no cookies. Forward the incoming request's
 * Cookie header so the backend sees the same session.
 */
const forwardHeaders = createIsomorphicFn()
  .server((): Record<string, string> => {
    const cookie = getRequestHeaders().get("cookie");
    return cookie ? { cookie } : {};
  })
  .client((): Record<string, string> => ({}));

type Params = Record<string, string | number | boolean | null | undefined>;
type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
interface RequestOptions extends Omit<RequestInit, "body" | "method" | "headers"> {
  body?: unknown; // plain objects are JSON-encoded, FormData is passed through
  headers?: Record<string, string>;
  params?: Params; // query string
}

const buildUrl = (path: string, params?: Params): string => {
  const url = new URL(BASE_URL + path);

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value != null) url.searchParams.set(key, String(value));
    }
  }

  return url.toString();
};

const request = async <T>(
  method: Method,
  path: ApiPath,
  { params, body, headers, ...init }: RequestOptions = {},
): Promise<T> => {
  const isForm = body instanceof FormData;

  const res = await fetch(buildUrl(path, params), {
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    credentials: "include",
    ...init,
    headers: {
      Accept: "application/json",
      ...(body !== undefined && !isForm ? { "Content-Type": "application/json" } : {}),
      ...forwardHeaders(),
      ...headers,
    },
    method,
  });

  // fetch doesn't reject on 4xx/5xx, so parse first and throw ourselves.
  // Read as text first: empty-body successes (204, or a 202 with no payload)
  // must not reach res.json(), which throws on an empty string.
  const isJson = res.headers.get("content-type")?.includes("application/json");
  const text = res.status === 204 ? "" : await res.text();

  let data: unknown = text ? text : undefined;

  if (text && isJson) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const parsed = exceptionSchema.safeParse(data);
    throw new ApiError(res.status, parsed.success ? parsed.data : null, data);
  }

  return data as T;
};

const api = {
  delete: <T = void>(path: ApiPath, opts?: RequestOptions) => request<T>("DELETE", path, opts),
  get: <T>(path: ApiPath, opts?: RequestOptions) => request<T>("GET", path, opts),
  patch: <T>(path: ApiPath, body?: unknown, opts?: RequestOptions) =>
    request<T>("PATCH", path, { ...opts, body }),
  post: <T>(path: ApiPath, body?: unknown, opts?: RequestOptions) =>
    request<T>("POST", path, { ...opts, body }),
  put: <T>(path: ApiPath, body?: unknown, opts?: RequestOptions) =>
    request<T>("PUT", path, { ...opts, body }),
};

export { ApiError, request, api };
