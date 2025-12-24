import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "pdfjs-dist": "pdfjs-dist/legacy/build/pdf.mjs" } },
  test: { environment: "jsdom", globals: true, setupFiles: ["./tests/setup.ts"], watch: false, ui: false },
});
