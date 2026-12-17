import { defineConfig } from "oxfmt";

// oxlint-disable-next-line import/no-default-export
export default defineConfig({
  ignorePatterns: ["node_modules/**", "dist/**", ".turbo/**", "src/routeTree.gen.ts"],
});
