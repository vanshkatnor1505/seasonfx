
import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

export default defineConfig({
  test: {
    environment: "jsdom"
  },

  build: {
    lib: {
      entry: fileURLToPath(
        new URL("./src/index.js", import.meta.url)
      ),
      formats: ["es", "cjs"],
      fileName: (format) =>
        format === "es" ? "seasonfx.js" : "seasonfx.cjs"
    },

    rollupOptions: {
      external: [
        "react",
        "react-dom",
        "react/jsx-runtime"
      ]
    }
  }
});
