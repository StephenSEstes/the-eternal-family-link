import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

export default {
  resolve: { alias: {
    "@": fileURLToPath(new URL("./src", import.meta.url)),
    "server-only": createRequire(import.meta.url).resolve("next/dist/compiled/server-only/empty.js"),
  } },
  test: { include: ["tests/access/**/*.test.mjs"], clearMocks: true },
};
