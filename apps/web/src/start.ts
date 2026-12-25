import type { Exception } from "@hireline/contracts/error";

import { ApiError } from "@lib/request";
import { createSerializationAdapter } from "@tanstack/react-router";
import { createCsrfMiddleware, createStart } from "@tanstack/react-start";

// Server functions run `api.*` on the server, where failures are ApiErrors.
// TanStack only preserves the message across the wire, so without this adapter
// every `instanceof ApiError` check on the client (status branching) breaks.
const apiErrorAdapter = createSerializationAdapter({
  fromSerializable: ({ exception, status }: { exception: Exception | null; status: number }) =>
    new ApiError(status, exception, null),
  key: "ApiError",
  test: (value): value is ApiError => value instanceof ApiError,
  toSerializable: (error: ApiError) => ({ exception: error.exception, status: error.status }),
});

// Defining src/start.ts opts out of Start's automatic CSRF protection, so
// install it explicitly — same serverFn-only filter as the default.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
});

export const startInstance = createStart(() => ({
  requestMiddleware: [csrfMiddleware],
  serializationAdapters: [apiErrorAdapter],
}));
