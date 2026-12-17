import { baseConfig } from "@hireline/oxlint-config/base";
import pluginQuery from "@tanstack/eslint-plugin-query";
import { defineConfig } from "oxlint";

// oxlint-disable-next-line import/no-default-export
export default defineConfig({
  env: { browser: true },
  extends: [baseConfig],
  ignorePatterns: ["node_modules/**", "dist/**", ".turbo/**", "src/routeTree.gen.ts"],
  jsPlugins: ["@tanstack/eslint-plugin-query"],
  plugins: [
    "eslint",
    "typescript",
    "unicorn",
    "oxc",
    "import",
    "node",
    "promise",
    "vitest",
    "react",
    "react-perf",
  ],
  rules: {
    ...pluginQuery.configs.recommended.rules,
    "import/extensions": [
      "error",
      "ignorePackages",
      {
        decorator: "always",
        ts: "never",
        tsx: "never",
      },
    ],
    "react/react-in-jsx-scope": "off",
  },
});
