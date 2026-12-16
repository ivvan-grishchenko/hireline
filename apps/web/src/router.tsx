import type { ReactNode } from "react";

import { ApiError } from "@lib/request";
import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";

import { routeTree } from "./routeTree.gen";

// Session expired or missing: send the user to login (browser only)
const handleAuthError = (error: unknown) => {
  if (typeof window === "undefined") return;

  if (!(error instanceof ApiError) || error.status !== 401) return;
  // A 401 from /auth/* itself (wrong password, wrong MFA code) is a form error,
  // not an expired session. `exception.path` is the path the server saw.
  if (error.exception?.path.includes("/auth/")) return;

  window.location.assign("/login");
};

declare module "@tanstack/react-router" {
  interface StaticDataRouteOption {
    authLeftSlot?: () => ReactNode;
    authRightSlot?: () => ReactNode;
  }
}

export const getRouter = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        // Don't retry client errors (4xx); retry network/5xx errors twice
        retry: (failureCount, error) =>
          error instanceof ApiError && error.status >= 400 && error.status < 500
            ? false
            : failureCount < 2,
        staleTime: 30_000,
      },
    },
    mutationCache: new MutationCache({ onError: handleAuthError }),
    queryCache: new QueryCache({ onError: handleAuthError }),
  });

  const router = createRouter({
    context: { queryClient },
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
    routeTree,
    scrollRestoration: true,
  });

  setupRouterSsrQueryIntegration({ queryClient, router });
  return router;
};
