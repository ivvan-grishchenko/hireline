/// <reference types="vite/client" />
import type {
  TanStackDevtoolsReactInit,
  TanStackDevtoolsReactPlugin,
} from "@tanstack/react-devtools";
import type { QueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { ThemeProvider } from "@components/theme-provider";
import { TanStackDevtools } from "@tanstack/react-devtools";
import { formDevtoolsPlugin } from "@tanstack/react-form-devtools";
import { ReactQueryDevtoolsPanel } from "@tanstack/react-query-devtools";
import { HeadContent, Outlet, Scripts, createRootRouteWithContext } from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import React from "react";

import appCss from "../styles/app.css?url";

const devtoolsConfig: TanStackDevtoolsReactInit["config"] = { position: "bottom-right" };
const devtoolsPlugins: TanStackDevtoolsReactPlugin[] = [
  { name: "Tanstack Router", render: <TanStackRouterDevtoolsPanel /> },
  { name: "Tanstack Query", render: <ReactQueryDevtoolsPanel /> },
  formDevtoolsPlugin(),
];

const RootDocument = ({ children }: Readonly<{ children: ReactNode }>) => {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <ThemeProvider defaultTheme="system" storageKey="theme">
          {children}
        </ThemeProvider>
        <TanStackDevtools config={devtoolsConfig} plugins={devtoolsPlugins} />
        <Scripts />
      </body>
    </html>
  );
};

const RootComponent = () => (
  <RootDocument>
    <Outlet />
  </RootDocument>
);

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootComponent,
  head: () => ({
    links: [{ href: appCss, rel: "stylesheet" }],
    meta: [
      { charSet: "utf-8" },
      { content: "width=device-width, initial-scale=1", name: "viewport" },
      { title: "Hireline" },
    ],
  }),
});
